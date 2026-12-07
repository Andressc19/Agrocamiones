import { and, asc, count, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { PUBLIC_CATALOG_SORT, type PublicCatalogSort } from "./public-urls";
import { db } from "@/lib/db";
import { brands, categories, productAttributes, productCategories, productIdentifiers, productImages, products } from "@/lib/db/schema";
import { sanitizeRichTextHtml } from "@/lib/utils/rich-text";

const PAGE_SIZE = 16;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lee la ficha pública de un producto publicado, sin consultar precios internos ni datos administrativos. */
export async function getPublicProduct(id: string) {
  if (!UUID.test(id)) return null;
  const [product] = await db.select({ id: products.id, name: products.name, sku: products.sku, description: products.description, brand: brands.name, brandId: brands.id })
    .from(products)
    .leftJoin(brands, and(eq(brands.id, products.brandId), eq(brands.isActive, true)))
    .where(and(eq(products.id, id), eq(products.isPublished, true))).limit(1);
  if (!product) return null;
  const [images, identifiers, attributes, productCategoryOptions] = await Promise.all([
    db.select({ id: productImages.id, url: productImages.url, alt: productImages.altText }).from(productImages)
      .where(eq(productImages.productId, id)).orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder), asc(productImages.createdAt), asc(productImages.id)),
    db.select({ id: productIdentifiers.id, value: productIdentifiers.value }).from(productIdentifiers)
      .where(and(eq(productIdentifiers.productId, id), eq(productIdentifiers.identifierType, "reference"))).orderBy(asc(productIdentifiers.createdAt), asc(productIdentifiers.id)),
    db.select({ id: productAttributes.id, name: productAttributes.name, value: productAttributes.value, unit: productAttributes.unit }).from(productAttributes)
      .where(eq(productAttributes.productId, id)).orderBy(asc(productAttributes.sortOrder), asc(productAttributes.id)),
    db.select({ id: categories.id, name: categories.name, icon: categories.icon }).from(productCategories)
      .innerJoin(categories, eq(categories.id, productCategories.categoryId))
      .where(and(eq(productCategories.productId, id), eq(categories.isActive, true))).orderBy(asc(categories.sortOrder), asc(categories.name)),
  ]);
  return { ...product, description: sanitizeRichTextHtml(product.description ?? ""), images, references: identifiers, attributes, categories: productCategoryOptions,
    image: images[0]?.url ?? null, reference: identifiers[0]?.value ?? null,
    category: productCategoryOptions[0]?.name ?? null, categoryId: productCategoryOptions[0]?.id ?? null };
}

type PublicCatalogFilters = {
  query: string;
  categoryId: string;
  brandId: string;
  brandIds?: string[];
  page: number;
  sort?: PublicCatalogSort;
};

/** Devuelve productos publicados, categorías activas con productos y marcas visibles para la tienda. */
export async function getPublicCatalog({ query, categoryId, brandId, brandIds, page, sort = PUBLIC_CATALOG_SORT.name }: PublicCatalogFilters) {
  const categoryFilter = UUID.test(categoryId)
    ? exists(
        db.select({ id: productCategories.categoryId })
          .from(productCategories)
          .innerJoin(categories, eq(categories.id, productCategories.categoryId))
          .where(and(
            eq(productCategories.productId, products.id),
            eq(categories.id, categoryId),
            eq(categories.isActive, true),
          )),
      )
    : undefined;
  const selectedBrands = (brandIds ?? [brandId]).filter((id) => UUID.test(id)).slice(0, 50);
  const brandFilter = selectedBrands.length ? inArray(products.brandId, selectedBrands) : undefined;
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const searchFilter = query
    ? or(
        ilike(products.name, pattern),
        ilike(products.sku, pattern),
        ilike(brands.name, pattern),
        exists(
          db.select({ id: productIdentifiers.id })
            .from(productIdentifiers)
            .where(and(
              eq(productIdentifiers.productId, products.id),
              eq(productIdentifiers.identifierType, "reference"),
              ilike(productIdentifiers.value, pattern),
            )),
        ),
      )
    : undefined;
  const reference = db.select({ value: productIdentifiers.value })
    .from(productIdentifiers)
    .where(and(
      eq(productIdentifiers.productId, products.id),
      eq(productIdentifiers.identifierType, "reference"),
    ))
    .orderBy(asc(productIdentifiers.createdAt), asc(productIdentifiers.id))
    .limit(1);
  const categoryIdForProduct = db.select({ categoryId: productCategories.categoryId })
    .from(productCategories)
    .innerJoin(categories, eq(categories.id, productCategories.categoryId))
    .where(and(eq(productCategories.productId, products.id), eq(categories.isActive, true)))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .limit(1);
  const categoryNameForProduct = db.select({ name: categories.name })
    .from(productCategories)
    .innerJoin(categories, eq(categories.id, productCategories.categoryId))
    .where(and(eq(productCategories.productId, products.id), eq(categories.isActive, true)))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .limit(1);
  const primaryImage = db.select({ url: productImages.url })
    .from(productImages)
    .where(eq(productImages.productId, products.id))
    .orderBy(desc(productImages.isPrimary), asc(productImages.sortOrder), asc(productImages.createdAt))
    .limit(1);

  const [rows, categoryOptions, brandOptions, totals] = await Promise.all([
    db.select({
      id: products.id,
      name: products.name,
      sku: products.sku,
      brand: brands.name,
      brandId: brands.id,
      reference: sql<string | null>`(${reference})`,
      categoryId: sql<string | null>`(${categoryIdForProduct})`,
      category: sql<string | null>`(${categoryNameForProduct})`,
      image: sql<string | null>`(${primaryImage})`,
    })
      .from(products)
      .leftJoin(brands, and(eq(brands.id, products.brandId), eq(brands.isActive, true)))
      .where(and(eq(products.isPublished, true), categoryFilter, brandFilter, searchFilter))
      .orderBy(...(sort === PUBLIC_CATALOG_SORT.recent ? [desc(products.createdAt), asc(products.id)] : [asc(products.name), asc(products.sku)]))
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ id: categories.id, name: categories.name, icon: categories.icon })
      .from(categories)
      .where(and(
        eq(categories.isActive, true),
        exists(
          db.select({ id: productCategories.productId })
            .from(productCategories)
            .innerJoin(products, eq(products.id, productCategories.productId))
            .where(and(eq(productCategories.categoryId, categories.id), eq(products.isPublished, true))),
        ),
      ))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ id: brands.id, name: brands.name })
      .from(brands)
      .where(and(
        eq(brands.isActive, true),
        exists(
          db.select({ id: products.id })
            .from(products)
            .where(and(eq(products.brandId, brands.id), eq(products.isPublished, true))),
        ),
      ))
      .orderBy(asc(brands.name)),
    db.select({ total: count() })
      .from(products)
      .leftJoin(brands, and(eq(brands.id, products.brandId), eq(brands.isActive, true)))
      .where(and(eq(products.isPublished, true), categoryFilter, brandFilter, searchFilter)),
  ]);

  return {
    products: rows.slice(0, PAGE_SIZE),
    hasNextPage: rows.length > PAGE_SIZE,
    categories: categoryOptions,
    brands: brandOptions,
    total: totals[0]?.total ?? 0,
  };
}
