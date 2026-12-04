"use server";

import { and, eq, inArray } from "drizzle-orm";
import sanitizeHtml from "sanitize-html";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { productImageStorage } from "@/lib/storage/product-images";
import { PRODUCT_IMAGE_MAX_COUNT, PRODUCT_IMAGE_MAX_TOTAL_BYTES } from "@/lib/storage/product-image-limits";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  categories,
  brands,
  currencies,
  productAttributes,
  productCategories,
  productChangeLog,
  productIdentifiers,
  productImages,
  products,
} from "@/lib/db/schema";
import type { CreateProductState } from "./types";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function textValue(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function sanitizeProductDescription(value: string) {
  return sanitizeHtml(value, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "h2", "h3", "span", "a"],
    allowedAttributes: { a: ["href", "target", "rel"], p: ["style"], h2: ["style"], h3: ["style"], span: ["style"] },
    allowedStyles: {
      p: { "text-align": [/^(left|center|right)$/] },
      h2: { "text-align": [/^(left|center|right)$/] },
      h3: { "text-align": [/^(left|center|right)$/] },
      span: {
        color: [/^#[\da-f]{3,8}$/i],
        "font-family": [/^(Arial|Georgia|Verdana|Tahoma|Courier New), (sans-serif|serif|monospace)$/i],
        "font-size": [/^(12|14|16|18|24|32)px$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
}

export async function createProduct(
  _previousState: CreateProductState,
  formData: FormData,
): Promise<CreateProductState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    return { error: "Tu sesión no tiene permiso para registrar productos." };
  }

  const sku = textValue(formData, "sku");
  const name = textValue(formData, "name");
  const brandIdInput = textValue(formData, "brandId");
  const newBrandName = textValue(formData, "newBrandName");
  const normalizedBrandName = newBrandName.normalize("NFKC").toLowerCase();
  const description = sanitizeProductDescription(textValue(formData, "description"));
  const descriptionPlainText = sanitizeHtml(description, { allowedTags: [], allowedAttributes: {} }).trim();
  const priceInput = textValue(formData, "internalPrice");
  const currencyInput = textValue(formData, "priceCurrency").toUpperCase();
  const categoryIds = [...new Set(formData.getAll("categoryIds").filter((value): value is string => typeof value === "string"))];
  const newCategoryNames = [...new Set(formData.getAll("newCategoryNames")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean))];
  const references = textValue(formData, "references")
    .split(/\r?\n/)
    .map((value) => value.trim())
    .filter(Boolean);
  const attributesInput = textValue(formData, "attributes");
  const isPublished = formData.get("isPublished") === "on";
  const imageFiles = formData.getAll("productImages").filter((value): value is File => value instanceof File && value.size > 0);
  const primaryImageIndexText = textValue(formData, "primaryImageIndex");
  const primaryImageIndex = primaryImageIndexText ? Number.parseInt(primaryImageIndexText, 10) : 0;

  if (!sku || sku.length > 80) return { error: "Ingresa un código de hasta 80 caracteres." };
  if (!name || name.length > 200) return { error: "Ingresa el nombre del producto (máximo 200 caracteres)." };
  if ((brandIdInput && !uuidPattern.test(brandIdInput)) || (brandIdInput && newBrandName)) return { error: "Selecciona una marca válida de la lista." };
  if (newBrandName.length > 120 || normalizedBrandName.length > 120) return { error: "La marca debe tener 120 caracteres o menos." };
  if (descriptionPlainText.length > 4000) return { error: "La descripción debe tener 4000 caracteres o menos." };

  const pricePattern = /^\d{1,12}(?:\.\d{1,2})?$/;
  if (priceInput && !pricePattern.test(priceInput)) {
    return { error: "El precio debe ser un importe positivo con hasta dos decimales." };
  }
  if (Boolean(priceInput) !== Boolean(currencyInput)) {
    return { error: "Para guardar el precio, completa también su moneda de tres letras (por ejemplo, COP)." };
  }
  if (currencyInput && !/^[A-Z]{3}$/.test(currencyInput)) {
    return { error: "La moneda debe tener un código de tres letras, por ejemplo COP." };
  }
  if (categoryIds.some((id) => !uuidPattern.test(id))) {
    return { error: "Actualiza la página y vuelve a seleccionar las categorías." };
  }
  if (newCategoryNames.length > 20 || newCategoryNames.some((categoryName) => categoryName.length > 120)) {
    return { error: "Puedes agregar hasta 20 categorías, de máximo 120 caracteres cada una." };
  }
  if (references.length > 20 || references.some((value) => value.length > 160)) {
    return { error: "Puedes agregar hasta 20 referencias, de máximo 160 caracteres cada una." };
  }

  const attributes = attributesInput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separator = line.indexOf(":");
      return separator > 0
        ? { name: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() }
        : null;
    });
  if (attributes.some((attribute) => !attribute || !attribute.name || !attribute.value || attribute.name.length > 100 || attribute.value.length > 1000)) {
    return { error: "Escribe cada característica como “Dato: valor”, por ejemplo “Motor: Cummins ISF 3.8”." };
  }
  if (attributes.length > 20) return { error: "Puedes agregar hasta 20 características por producto." };
  if (imageFiles.length > PRODUCT_IMAGE_MAX_COUNT) return { error: `Puedes agregar hasta ${PRODUCT_IMAGE_MAX_COUNT} imágenes por producto.` };
  if (imageFiles.reduce((total, file) => total + file.size, 0) > PRODUCT_IMAGE_MAX_TOTAL_BYTES) {
    return { error: "El tamaño total de las imágenes no puede superar 4 MB." };
  }
  if (imageFiles.length && (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0 || primaryImageIndex >= imageFiles.length)) {
    return { error: "Selecciona cuál imagen será la principal." };
  }

  const savedImages: Array<{ url: string; storageKey: string }> = [];
  try {
    for (const file of imageFiles) savedImages.push(await productImageStorage.save(file));
  } catch (error) {
    await Promise.all(savedImages.map((image) => productImageStorage.remove(image.storageKey).catch(() => undefined)));
    return { error: error instanceof Error ? error.message : "No se pudieron guardar las imágenes." };
  }

  let newProductId = "";
  let transactionCommitted = false;
  try {
    await db.transaction(async (tx) => {
      let brandId = brandIdInput || null;
      let brandName: string | null = null;
      if (brandId) {
        const [selectedBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
          .where(and(eq(brands.id, brandId), eq(brands.isActive, true))).limit(1);
        if (!selectedBrand) throw new Error("INVALID_BRAND");
        brandName = selectedBrand.name;
      } else if (newBrandName) {
        const normalizedName = normalizedBrandName;
        const [existingBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
          .where(eq(brands.normalizedName, normalizedName)).limit(1);
        if (existingBrand) {
          brandId = existingBrand.id;
          brandName = existingBrand.name;
          await tx.update(brands).set({ isActive: true }).where(eq(brands.id, existingBrand.id));
        } else {
          await tx.insert(brands).values({ name: newBrandName, normalizedName, isActive: true }).onConflictDoNothing({ target: brands.normalizedName });
          const [savedBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
            .where(eq(brands.normalizedName, normalizedName)).limit(1);
          if (!savedBrand) throw new Error("INVALID_BRAND");
          brandId = savedBrand.id;
          brandName = savedBrand.name;
        }
      }

      const selectedCategoryIds = [...categoryIds];
      if (categoryIds.length) {
        const validCategories = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(and(inArray(categories.id, categoryIds), eq(categories.isActive, true)));
        if (validCategories.length !== categoryIds.length) {
          throw new Error("INVALID_CATEGORIES");
        }
      }

      if (newCategoryNames.length) {
        const activeCategories = await tx
          .select({ id: categories.id, name: categories.name })
          .from(categories)
          .where(eq(categories.isActive, true));
        const activeByName = new Map(activeCategories.map((category) => [category.name.toLocaleLowerCase(), category.id]));
        const categoriesToCreate = newCategoryNames.filter((categoryName) => !activeByName.has(categoryName.toLocaleLowerCase()));

        if (categoriesToCreate.length) {
          await tx.insert(categories)
            .values(categoriesToCreate.map((categoryName) => ({ name: categoryName, isActive: true })))
            .onConflictDoNothing({ target: categories.name });
        }

        const savedCategories = await tx
          .select({ id: categories.id, name: categories.name })
          .from(categories)
          .where(eq(categories.isActive, true));
        const savedByName = new Map(savedCategories.map((category) => [category.name.toLocaleLowerCase(), category.id]));
        for (const categoryName of newCategoryNames) {
          const id = savedByName.get(categoryName.toLocaleLowerCase());
          if (!id) throw new Error("INVALID_CATEGORIES");
          selectedCategoryIds.push(id);
        }
      }
      const productCategoryIds = [...new Set(selectedCategoryIds)];

      if (currencyInput) {
        const [validCurrency] = await tx.select({ code: currencies.code }).from(currencies)
          .where(and(eq(currencies.code, currencyInput), eq(currencies.isActive, true))).limit(1);
        if (!validCurrency) throw new Error("INVALID_CURRENCY");
      }

      const [product] = await tx
        .insert(products)
        .values({
          sku,
          name,
          brandId,
          description: description || null,
          internalPrice: priceInput || null,
          priceCurrency: currencyInput || null,
          isPublished,
        })
        .returning({ id: products.id });
      newProductId = product.id;

      if (savedImages.length) {
        await tx.insert(productImages).values(savedImages.map((image, sortOrder) => ({
          productId: product.id,
          url: image.url,
          storageKey: image.storageKey,
          altText: name,
          isPrimary: sortOrder === primaryImageIndex,
          sortOrder,
        })));
      }

      if (productCategoryIds.length) {
        await tx.insert(productCategories).values(productCategoryIds.map((categoryId) => ({
          productId: product.id,
          categoryId,
        })));
      }

      if (references.length) {
        await tx.insert(productIdentifiers).values(references.map((value) => ({
          productId: product.id,
          identifierType: "reference",
          value,
        })));
      }

      const validAttributes = attributes.filter((attribute): attribute is { name: string; value: string } => attribute !== null);
      if (validAttributes.length) {
        await tx.insert(productAttributes).values(validAttributes.map((attribute, sortOrder) => ({
          productId: product.id,
          name: attribute.name,
          value: attribute.value,
          sortOrder,
        })));
      }

      await tx.insert(productChangeLog).values({
        productId: product.id,
        changedByUserId: session.user.id,
        changedByName: session.user.name,
        action: "created",
        changes: {
          sku,
          name,
          brandId,
          brand: brandName,
          description: description || null,
          internalPrice: priceInput || null,
          priceCurrency: currencyInput || null,
          categoryIds: productCategoryIds,
          references,
          attributes: validAttributes,
          isPublished,
          ...(savedImages.length ? {
            imageUrl: savedImages[primaryImageIndex].url,
            images: savedImages.map((image, sortOrder) => ({ url: image.url, isPrimary: sortOrder === primaryImageIndex, sortOrder })),
          } : {}),
        },
      });
    });
    transactionCommitted = true;

    revalidatePath("/admin");
    revalidatePath("/admin/products/new");
    revalidatePath("/admin/products");
    redirect(`/admin/products?created=1&selected=${newProductId}`);
  } catch (error) {
    if (!transactionCommitted) await Promise.all(savedImages.map((image) => productImageStorage.remove(image.storageKey).catch(() => undefined)));
    if (error instanceof Error && error.message === "INVALID_CATEGORIES") {
      return { error: "Una categoría seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo." };
    }
    if (error instanceof Error && error.message === "INVALID_BRAND") {
      return { error: "La marca seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo." };
    }
    if (error instanceof Error && error.message === "INVALID_CURRENCY") {
      return { error: "Selecciona una moneda activa de la lista." };
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return { error: "Ya existe un producto con ese código. Revisa el código e inténtalo de nuevo." };
    }
    throw error;
  }
}

export async function updateProduct(
  _previousState: CreateProductState,
  formData: FormData,
): Promise<CreateProductState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") {
    return { error: "Tu sesión no tiene permiso para editar productos." };
  }

  const productId = textValue(formData, "productId");
  if (!uuidPattern.test(productId)) return { error: "No se pudo identificar el producto. Vuelve al catálogo e inténtalo de nuevo." };

  const sku = textValue(formData, "sku");
  const name = textValue(formData, "name");
  const brandIdInput = textValue(formData, "brandId");
  const newBrandName = textValue(formData, "newBrandName");
  const normalizedBrandName = newBrandName.normalize("NFKC").toLowerCase();
  const description = sanitizeProductDescription(textValue(formData, "description"));
  const descriptionPlainText = sanitizeHtml(description, { allowedTags: [], allowedAttributes: {} }).trim();
  const priceInput = textValue(formData, "internalPrice");
  const currencyInput = textValue(formData, "priceCurrency").toUpperCase();
  const categoryIds = [...new Set(formData.getAll("categoryIds").filter((value): value is string => typeof value === "string"))];
  const references = textValue(formData, "references").split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  const attributesInput = textValue(formData, "attributes");
  const isPublished = formData.get("isPublished") === "on";
  const imageFile = formData.get("productImage");

  if (!sku || sku.length > 80) return { error: "Ingresa un código de hasta 80 caracteres." };
  if (!name || name.length > 200) return { error: "Ingresa el nombre del producto (máximo 200 caracteres)." };
  if ((brandIdInput && !uuidPattern.test(brandIdInput)) || (brandIdInput && newBrandName)) return { error: "Selecciona una marca válida de la lista." };
  if (newBrandName.length > 120 || normalizedBrandName.length > 120) return { error: "La marca debe tener 120 caracteres o menos." };
  if (descriptionPlainText.length > 4000) return { error: "La descripción debe tener 4000 caracteres o menos." };
  if (priceInput && !/^\d{1,12}(?:\.\d{1,2})?$/.test(priceInput)) return { error: "El precio debe ser un importe positivo con hasta dos decimales." };
  if (Boolean(priceInput) !== Boolean(currencyInput)) return { error: "Para guardar el precio, completa también su moneda de tres letras (por ejemplo, COP)." };
  if (currencyInput && !/^[A-Z]{3}$/.test(currencyInput)) return { error: "La moneda debe tener un código de tres letras, por ejemplo COP." };
  if (categoryIds.some((id) => !uuidPattern.test(id))) return { error: "Actualiza la página y vuelve a seleccionar las categorías." };
  if (references.length > 20 || references.some((value) => value.length > 160)) return { error: "Puedes agregar hasta 20 referencias, de máximo 160 caracteres cada una." };

  const attributes = attributesInput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const separator = line.indexOf(":");
    return separator > 0 ? { name: line.slice(0, separator).trim(), value: line.slice(separator + 1).trim() } : null;
  });
  if (attributes.some((attribute) => !attribute || !attribute.name || !attribute.value || attribute.name.length > 100 || attribute.value.length > 1000)) {
    return { error: "Escribe cada característica como “Dato: valor”, por ejemplo “Motor: Cummins ISF 3.8”." };
  }
  if (attributes.length > 20) return { error: "Puedes agregar hasta 20 características por producto." };

  const validAttributes = attributes.filter((attribute): attribute is { name: string; value: string } => attribute !== null);
  let savedImage: { url: string; storageKey: string } | null = null;
  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      savedImage = await productImageStorage.save(imageFile);
    } catch (error) {
      return { error: error instanceof Error ? error.message : "No se pudo guardar la imagen." };
    }
  }
  let previousImageKey: string | null = null;
  let transactionCommitted = false;
  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx.select({ id: products.id }).from(products).where(eq(products.id, productId)).limit(1);
      if (!existing) throw new Error("PRODUCT_NOT_FOUND");

      let brandId = brandIdInput || null;
      let brandName: string | null = null;
      if (brandId) {
        const [selectedBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
          .where(and(eq(brands.id, brandId), eq(brands.isActive, true))).limit(1);
        if (!selectedBrand) throw new Error("INVALID_BRAND");
        brandName = selectedBrand.name;
      } else if (newBrandName) {
        const normalizedName = normalizedBrandName;
        const [existingBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
          .where(eq(brands.normalizedName, normalizedName)).limit(1);
        if (existingBrand) {
          brandId = existingBrand.id;
          brandName = existingBrand.name;
          await tx.update(brands).set({ isActive: true }).where(eq(brands.id, existingBrand.id));
        } else {
          await tx.insert(brands).values({ name: newBrandName, normalizedName, isActive: true }).onConflictDoNothing({ target: brands.normalizedName });
          const [savedBrand] = await tx.select({ id: brands.id, name: brands.name }).from(brands)
            .where(eq(brands.normalizedName, normalizedName)).limit(1);
          if (!savedBrand) throw new Error("INVALID_BRAND");
          brandId = savedBrand.id;
          brandName = savedBrand.name;
        }
      }

      if (savedImage) {
        const [primaryImage] = await tx.select({ id: productImages.id, storageKey: productImages.storageKey })
          .from(productImages).where(and(eq(productImages.productId, productId), eq(productImages.isPrimary, true))).limit(1);
        previousImageKey = primaryImage?.storageKey ?? null;
      }

      if (categoryIds.length) {
        const validCategories = await tx.select({ id: categories.id }).from(categories)
          .where(and(inArray(categories.id, categoryIds), eq(categories.isActive, true)));
        if (validCategories.length !== categoryIds.length) throw new Error("INVALID_CATEGORIES");
      }

      if (currencyInput) {
        const [validCurrency] = await tx.select({ code: currencies.code }).from(currencies)
          .where(and(eq(currencies.code, currencyInput), eq(currencies.isActive, true))).limit(1);
        if (!validCurrency) throw new Error("INVALID_CURRENCY");
      }

      await tx.update(products).set({
        sku, name, brandId, description: description || null,
        internalPrice: priceInput || null, priceCurrency: currencyInput || null, isPublished,
      }).where(eq(products.id, productId));

      if (savedImage) {
        await tx.delete(productImages).where(and(eq(productImages.productId, productId), eq(productImages.isPrimary, true)));
        await tx.insert(productImages).values({
          productId,
          url: savedImage.url,
          storageKey: savedImage.storageKey,
          altText: name,
          isPrimary: true,
          sortOrder: 0,
        });
      }

      await tx.delete(productCategories).where(eq(productCategories.productId, productId));
      if (categoryIds.length) await tx.insert(productCategories).values(categoryIds.map((categoryId) => ({ productId, categoryId })));

      await tx.delete(productIdentifiers).where(and(eq(productIdentifiers.productId, productId), eq(productIdentifiers.identifierType, "reference")));
      if (references.length) await tx.insert(productIdentifiers).values(references.map((value) => ({ productId, identifierType: "reference", value })));

      await tx.delete(productAttributes).where(eq(productAttributes.productId, productId));
      if (validAttributes.length) await tx.insert(productAttributes).values(validAttributes.map((attribute, sortOrder) => ({ productId, ...attribute, sortOrder })));

      await tx.insert(productChangeLog).values({
        productId, changedByUserId: session.user.id, changedByName: session.user.name, action: "updated",
        changes: { sku, name, brandId, brand: brandName, description: description || null, internalPrice: priceInput || null, priceCurrency: currencyInput || null, categoryIds, references, attributes: validAttributes, isPublished, ...(savedImage ? { imageUrl: savedImage.url } : {}) },
      });
    });
    transactionCommitted = true;

    if (previousImageKey) await productImageStorage.remove(previousImageKey).catch(() => undefined);

    revalidatePath("/admin");
    revalidatePath("/admin/products");
    redirect(`/admin/products?selected=${productId}&updated=1`);
  } catch (error) {
    if (savedImage && !transactionCommitted) await productImageStorage.remove(savedImage.storageKey).catch(() => undefined);
    if (error instanceof Error && error.message === "INVALID_CATEGORIES") return { error: "Una categoría seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo." };
    if (error instanceof Error && error.message === "INVALID_BRAND") return { error: "La marca seleccionada ya no está disponible. Actualiza la página e inténtalo de nuevo." };
    if (error instanceof Error && error.message === "INVALID_CURRENCY") return { error: "Selecciona una moneda activa de la lista." };
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") return { error: "Este producto ya no existe. Vuelve al catálogo." };
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") return { error: "Ya existe un producto con ese código. Revisa el código e inténtalo de nuevo." };
    throw error;
  }
}
