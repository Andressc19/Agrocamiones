import { and, asc, desc, eq, exists, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { brands, categories, productCategories, productIdentifiers, productImages, products } from "@/lib/db/schema";

const PAGE_SIZE = 16;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PublicCatalogFilters = {
  query: string;
  categoryId: string;
  brandId: string;
  page: number;
};

/** Devuelve repuestos publicados, categorías activas con productos y marcas visibles para la tienda. */
export async function getPublicCatalog({ query, categoryId, brandId, page }: PublicCatalogFilters) {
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
  const brandFilter = UUID.test(brandId) ? eq(products.brandId, brandId) : undefined;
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

  const [rows, categoryOptions, brandOptions] = await Promise.all([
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
      .orderBy(asc(products.name), asc(products.sku))
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ id: categories.id, name: categories.name })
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
  ]);

  return {
    products: rows.slice(0, PAGE_SIZE),
    hasNextPage: rows.length > PAGE_SIZE,
    categories: categoryOptions,
    brands: brandOptions,
  };
}
