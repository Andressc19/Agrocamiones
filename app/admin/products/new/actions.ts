"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { productImageStorage } from "@/lib/storage/product-images";
import { PRODUCT_IMAGE_MAX_COUNT, PRODUCT_IMAGE_MAX_TOTAL_BYTES } from "@/lib/storage/product-image-limits";
import { getAdministrativeAccess } from "@/lib/users/access";
import { db } from "@/lib/db";
import { richTextToPlainText, sanitizeRichTextHtml } from "@/lib/utils/rich-text";
import {
  categories,
  brands,
  productAttributes,
  productCategories,
  productChangeLog,
  productIdentifiers,
  productImages,
  products,
} from "@/lib/db/schema";
import type { CreateProductState, ProductFormField } from "./types";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Drizzle envuelve el error de PostgreSQL en DrizzleQueryError; el código queda en `cause`.
function isUniqueViolation(error: unknown) {
  const pgError = error instanceof Error && error.cause ? error.cause : error;
  return typeof pgError === "object" && pgError !== null && "code" in pgError && pgError.code === "23505";
}

function textValue(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type ProductAttributeInput = { name: string; value: string };

/** Datos del formulario de producto ya limpios y validados (comunes a crear y editar). */
type ProductInput = {
  sku: string;
  name: string;
  brandId: string | null;
  description: string;
  categoryIds: string[];
  references: string[];
  attributes: ProductAttributeInput[];
  isPublished: boolean;
  imageFiles: File[];
};

type ValidationError = { error: string; field: ProductFormField };

function validationError(error: string, field: ProductFormField): ValidationError {
  return { error, field };
}

/** Lee y valida los campos que comparten los formularios de crear y editar producto. */
function parseProductInput(formData: FormData): ProductInput | ValidationError {
  const sku = textValue(formData, "sku");
  const name = textValue(formData, "name");
  const brandIdInput = textValue(formData, "brandId");
  const description = sanitizeRichTextHtml(textValue(formData, "description"));
  const categoryIds = [...new Set(formData.getAll("categoryIds").filter((value): value is string => typeof value === "string"))];
  const references = textValue(formData, "references").split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  const imageFiles = formData.getAll("productImages").filter((value): value is File => value instanceof File && value.size > 0);

  if (!sku || sku.length > 80) return validationError("Ingresa un código de hasta 80 caracteres.", "sku");
  if (!name || name.length > 200) return validationError("Ingresa el nombre del producto (máximo 200 caracteres).", "name");
  // Las marcas y categorías nuevas solo se crean en Configuración. Si llega un nombre nuevo
  // (formulario viejo en caché o petición manipulada), se rechaza en vez de ignorarlo en silencio.
  if (textValue(formData, "newBrandName")) return validationError("Elige una marca de la lista. Las marcas nuevas se agregan en Configuración.", "brand");
  if (formData.getAll("newCategoryNames").some((value) => typeof value === "string" && value.trim())) {
    return validationError("Elige categorías de la lista. Las categorías nuevas se agregan en Configuración.", "categories");
  }
  if (brandIdInput && !uuidPattern.test(brandIdInput)) return validationError("Selecciona una marca válida de la lista.", "brand");
  if (richTextToPlainText(description).length > 4000) return validationError("La descripción debe tener 4000 caracteres o menos.", "description");
  if (categoryIds.some((id) => !uuidPattern.test(id))) return validationError("Actualiza la página y vuelve a seleccionar las categorías.", "categories");
  if (categoryIds.length > 20) return validationError("Puedes elegir hasta 20 categorías.", "categories");
  if (references.length > 20 || references.some((value) => value.length > 160)) {
    return validationError("Puedes agregar hasta 20 referencias, de máximo 160 caracteres cada una.", "references");
  }

  const attributes = textValue(formData, "attributes").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const separator = line.indexOf(":");
    return separator > 0 ? { name: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() } : null;
  });
  const validAttributes = attributes.filter((attribute): attribute is ProductAttributeInput =>
    attribute !== null && Boolean(attribute.name) && Boolean(attribute.value) && attribute.name.length <= 100 && attribute.value.length <= 1000);
  if (validAttributes.length !== attributes.length) {
    return validationError("Escribe cada característica como “Dato: valor”, por ejemplo “Motor: Cummins ISF 3.8”.", "attributes");
  }
  if (validAttributes.length > 20) return validationError("Puedes agregar hasta 20 características por producto.", "attributes");
  if (imageFiles.reduce((total, file) => total + file.size, 0) > PRODUCT_IMAGE_MAX_TOTAL_BYTES) {
    return validationError("El tamaño total de las imágenes no puede superar 4 MB.", "images");
  }

  return {
    sku,
    name,
    brandId: brandIdInput || null,
    description,
    categoryIds,
    references,
    attributes: validAttributes,
    isPublished: formData.get("isPublished") === "on",
    imageFiles,
  };
}

/**
 * Comprueba que la marca elegida exista y esté activa; lanza INVALID_BRAND si no.
 * `currentBrandId` es la marca que el producto ya tenía: se puede conservar aunque se haya
 * desactivado después, para que editar otro campo no obligue a cambiar la marca.
 */
async function resolveBrand(tx: Transaction, brandId: string | null, currentBrandId: string | null = null) {
  if (!brandId) return { id: null, name: null };
  const [selectedBrand] = await tx.select({ id: brands.id, name: brands.name, isActive: brands.isActive }).from(brands)
    .where(eq(brands.id, brandId)).limit(1);
  if (!selectedBrand || (!selectedBrand.isActive && selectedBrand.id !== currentBrandId)) throw new Error("INVALID_BRAND");
  return { id: selectedBrand.id, name: selectedBrand.name };
}

/**
 * Comprueba que todas las categorías elegidas existan y estén activas; lanza INVALID_CATEGORIES si no.
 * Las que el producto ya tenía (`currentCategoryIds`) se aceptan aunque se hayan desactivado después.
 * Ya no crea categorías: eso solo se hace en Configuración.
 */
async function resolveCategoryIds(tx: Transaction, categoryIds: string[], currentCategoryIds: string[] = []) {
  if (!categoryIds.length) return [];
  const found = await tx.select({ id: categories.id, isActive: categories.isActive }).from(categories)
    .where(inArray(categories.id, categoryIds));
  const allowed = found.filter((category) => category.isActive || currentCategoryIds.includes(category.id));
  if (allowed.length !== categoryIds.length) throw new Error("INVALID_CATEGORIES");
  return categoryIds;
}

/** Sube las imágenes nuevas; si una falla, borra las que ya se habían subido. */
async function saveImageFiles(imageFiles: File[]) {
  const savedImages: Array<{ url: string; storageKey: string }> = [];
  try {
    for (const file of imageFiles) savedImages.push(await productImageStorage.save(file));
    return savedImages;
  } catch (error) {
    await removeStoredImages(savedImages);
    throw error;
  }
}

async function removeStoredImages(images: Array<{ storageKey: string | null }>) {
  const storageKeys = images.map((image) => image.storageKey).filter((key): key is string => Boolean(key));
  await Promise.all(storageKeys.map((key) => productImageStorage.remove(key).catch(() => undefined)));
}

/** Convierte los errores conocidos de la transacción en un mensaje para el formulario. */
function knownSaveError(error: unknown): CreateProductState | null {
  if (error instanceof Error && error.message === "INVALID_CATEGORIES") {
    return { error: "Una categoría seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo.", field: "categories" };
  }
  if (error instanceof Error && error.message === "INVALID_BRAND") {
    return { error: "La marca seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo.", field: "brand" };
  }
  if (error instanceof Error && error.message === "INVALID_IMAGES") {
    return { error: "Una imagen del producto ya no está disponible. Actualiza la página e inténtalo de nuevo.", field: "images" };
  }
  if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
    return { error: "Este producto ya no existe. Vuelve al catálogo." };
  }
  if (isUniqueViolation(error)) {
    return { error: "Ya existe un producto con ese SKU. Cambia el código e inténtalo de nuevo.", field: "sku" };
  }
  return null;
}

/** Reemplaza referencias y características del producto por las del formulario. */
async function saveProductDetails(tx: Transaction, productId: string, input: ProductInput, categoryIds: string[]) {
  await tx.delete(productCategories).where(eq(productCategories.productId, productId));
  if (categoryIds.length) await tx.insert(productCategories).values(categoryIds.map((categoryId) => ({ productId, categoryId })));

  await tx.delete(productIdentifiers).where(and(eq(productIdentifiers.productId, productId), eq(productIdentifiers.identifierType, "reference")));
  if (input.references.length) {
    await tx.insert(productIdentifiers).values(input.references.map((value) => ({ productId, identifierType: "reference", value })));
  }

  await tx.delete(productAttributes).where(eq(productAttributes.productId, productId));
  if (input.attributes.length) {
    await tx.insert(productAttributes).values(input.attributes.map((attribute, sortOrder) => ({ productId, ...attribute, sortOrder })));
  }
}

export async function createProduct(
  _previousState: CreateProductState,
  formData: FormData,
): Promise<CreateProductState> {
  const access = await getAdministrativeAccess();
  const session = access?.session;
  if (!session || !access?.permissions.includes("productos.crear")) {
    return { error: "Tu sesión no tiene permiso para registrar productos." };
  }

  const input = parseProductInput(formData);
  if ("error" in input) return input;
  const { imageFiles } = input;
  const primaryImageIndexText = textValue(formData, "primaryImageIndex");
  const primaryImageIndex = primaryImageIndexText ? Number.parseInt(primaryImageIndexText, 10) : 0;

  if (!imageFiles.length) return { error: "Agrega al menos una imagen del producto.", field: "images" };
  if (imageFiles.length > PRODUCT_IMAGE_MAX_COUNT) return { error: `Puedes agregar hasta ${PRODUCT_IMAGE_MAX_COUNT} imágenes por producto.`, field: "images" };
  if (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0 || primaryImageIndex >= imageFiles.length) {
    return { error: "Selecciona cuál imagen será la principal.", field: "images" };
  }

  let savedImages: Array<{ url: string; storageKey: string }>;
  try {
    savedImages = await saveImageFiles(imageFiles);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudieron guardar las imágenes.", field: "images" };
  }

  let newProductId = "";
  let transactionCommitted = false;
  try {
    await db.transaction(async (tx) => {
      const brand = await resolveBrand(tx, input.brandId);
      const productCategoryIds = await resolveCategoryIds(tx, input.categoryIds);

      const [product] = await tx
        .insert(products)
        .values({
          sku: input.sku,
          name: input.name,
          brandId: brand.id,
          description: input.description || null,
          isPublished: input.isPublished,
        })
        .returning({ id: products.id });
      newProductId = product.id;

      await tx.insert(productImages).values(savedImages.map((image, sortOrder) => ({
        productId: product.id,
        url: image.url,
        storageKey: image.storageKey,
        altText: input.name,
        isPrimary: sortOrder === primaryImageIndex,
        sortOrder,
      })));

      await saveProductDetails(tx, product.id, input, productCategoryIds);

      await tx.insert(productChangeLog).values({
        productId: product.id,
        changedByUserId: session.user.id,
        changedByName: session.user.name,
        action: "created",
        changes: {
          sku: input.sku,
          name: input.name,
          brandId: brand.id,
          brand: brand.name,
          description: input.description || null,
          categoryIds: productCategoryIds,
          references: input.references,
          attributes: input.attributes,
          isPublished: input.isPublished,
          imageUrl: savedImages[primaryImageIndex].url,
          images: savedImages.map((image, sortOrder) => ({ url: image.url, isPrimary: sortOrder === primaryImageIndex, sortOrder })),
        },
      });
    });
    transactionCommitted = true;

    revalidatePath("/admin");
    revalidatePath("/admin/products/new");
    revalidatePath("/admin/products");
    redirect(`/admin/products?created&selected=${newProductId}`);
  } catch (error) {
    if (!transactionCommitted) await removeStoredImages(savedImages);
    const knownError = knownSaveError(error);
    if (knownError) return knownError;
    throw error;
  }
}

export async function updateProduct(
  _previousState: CreateProductState,
  formData: FormData,
): Promise<CreateProductState> {
  const access = await getAdministrativeAccess();
  const session = access?.session;
  if (!session || !access?.permissions.includes("productos.editar")) {
    return { error: "Tu sesión no tiene permiso para editar productos." };
  }

  const productId = textValue(formData, "productId");
  if (!uuidPattern.test(productId)) return { error: "No se pudo identificar el producto. Vuelve al catálogo e inténtalo de nuevo." };

  const input = parseProductInput(formData);
  if ("error" in input) return input;
  const { imageFiles } = input;
  // Imágenes ya guardadas que el usuario dejó en la galería, en el orden en que se ven.
  const keptImageIds = [...new Set(formData.getAll("keptImageIds").filter((value): value is string => typeof value === "string"))];
  const primaryImageId = textValue(formData, "primaryImageId");
  const primaryImageIndexText = textValue(formData, "primaryImageIndex");
  const primaryImageIndex = primaryImageIndexText ? Number.parseInt(primaryImageIndexText, 10) : -1;
  const totalImages = keptImageIds.length + imageFiles.length;

  if (keptImageIds.some((id) => !uuidPattern.test(id)) || (primaryImageId && !keptImageIds.includes(primaryImageId))) {
    return { error: "Actualiza la página y vuelve a revisar las imágenes.", field: "images" };
  }
  if (!totalImages) return { error: "Agrega al menos una imagen del producto.", field: "images" };
  if (totalImages > PRODUCT_IMAGE_MAX_COUNT) return { error: `Puedes tener hasta ${PRODUCT_IMAGE_MAX_COUNT} imágenes por producto.`, field: "images" };
  if (!primaryImageId && (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0 || primaryImageIndex >= imageFiles.length)) {
    return { error: "Selecciona cuál imagen será la principal.", field: "images" };
  }

  let savedImages: Array<{ url: string; storageKey: string }>;
  try {
    savedImages = await saveImageFiles(imageFiles);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudieron guardar las imágenes.", field: "images" };
  }

  let removedImages: Array<{ id: string; storageKey: string | null }> = [];
  let transactionCommitted = false;
  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: products.id, brandId: products.brandId }).from(products).where(eq(products.id, productId)).limit(1);
      if (!existing) throw new Error("PRODUCT_NOT_FOUND");

      const currentImages = await tx.select({ id: productImages.id, url: productImages.url, storageKey: productImages.storageKey })
        .from(productImages).where(eq(productImages.productId, productId));
      const currentById = new Map(currentImages.map((image) => [image.id, image]));
      if (keptImageIds.some((id) => !currentById.has(id))) throw new Error("INVALID_IMAGES");
      removedImages = currentImages.filter((image) => !keptImageIds.includes(image.id));

      const currentCategoryIds = (await tx.select({ categoryId: productCategories.categoryId }).from(productCategories)
        .where(eq(productCategories.productId, productId))).map((row) => row.categoryId);
      const brand = await resolveBrand(tx, input.brandId, existing.brandId);
      const productCategoryIds = await resolveCategoryIds(tx, input.categoryIds, currentCategoryIds);

      // El precio interno no está en el formulario: se conserva el que ya tenía el producto.
      await tx.update(products).set({
        sku: input.sku,
        name: input.name,
        brandId: brand.id,
        description: input.description || null,
        isPublished: input.isPublished,
      }).where(eq(products.id, productId));

      if (removedImages.length) {
        await tx.delete(productImages).where(and(eq(productImages.productId, productId), inArray(productImages.id, removedImages.map((image) => image.id))));
      }
      for (const [sortOrder, id] of keptImageIds.entries()) {
        await tx.update(productImages).set({ sortOrder, isPrimary: id === primaryImageId, altText: input.name }).where(eq(productImages.id, id));
      }
      if (savedImages.length) {
        await tx.insert(productImages).values(savedImages.map((image, index) => ({
          productId,
          url: image.url,
          storageKey: image.storageKey,
          altText: input.name,
          isPrimary: !primaryImageId && index === primaryImageIndex,
          sortOrder: keptImageIds.length + index,
        })));
      }

      await saveProductDetails(tx, productId, input, productCategoryIds);

      const imageUrls = [...keptImageIds.map((id) => currentById.get(id)?.url ?? ""), ...savedImages.map((image) => image.url)];
      const primaryPosition = primaryImageId ? keptImageIds.indexOf(primaryImageId) : keptImageIds.length + primaryImageIndex;
      await tx.insert(productChangeLog).values({
        productId,
        changedByUserId: session.user.id,
        changedByName: session.user.name,
        action: "updated",
        changes: {
          sku: input.sku,
          name: input.name,
          brandId: brand.id,
          brand: brand.name,
          description: input.description || null,
          categoryIds: productCategoryIds,
          references: input.references,
          attributes: input.attributes,
          isPublished: input.isPublished,
          imageUrl: imageUrls[primaryPosition],
          images: imageUrls.map((url, sortOrder) => ({ url, isPrimary: sortOrder === primaryPosition, sortOrder })),
        },
      });
    });
    transactionCommitted = true;

    await removeStoredImages(removedImages);

    revalidatePath("/admin");
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${productId}/edit`);
    redirect(`/admin/products?selected=${productId}&updated`);
  } catch (error) {
    if (!transactionCommitted) await removeStoredImages(savedImages);
    const knownError = knownSaveError(error);
    if (knownError) return knownError;
    throw error;
  }
}
