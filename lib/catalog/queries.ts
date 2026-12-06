import { and, asc, count, desc, eq, exists, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { PRODUCT_VISIBILITY_FILTER, type ProductVisibilityFilter } from "@/lib/catalog/filters";
import {
  brands as brandsTable,
  categories as categoriesTable,
  currencies as currenciesTable,
  productCategories,
  productIdentifiers,
  products,
} from "@/lib/db/schema";

const PAGE_SIZE = 10;

/** Obtiene categorías, monedas y marcas activas ordenadas para el catálogo de productos. */
export async function getProductCatalogOptions() {
  const [categories, currencies, brands] = await Promise.all([
    db.select({ id: categoriesTable.id, name: categoriesTable.name })
      .from(categoriesTable)
      .where(eq(categoriesTable.isActive, true))
      .orderBy(asc(categoriesTable.sortOrder), asc(categoriesTable.name)),
    db.select({ code: currenciesTable.code, name: currenciesTable.name, symbol: currenciesTable.symbol })
      .from(currenciesTable)
      .where(eq(currenciesTable.isActive, true))
      .orderBy(asc(currenciesTable.sortOrder), asc(currenciesTable.code)),
    db.select({ id: brandsTable.id, name: brandsTable.name })
      .from(brandsTable)
      .where(eq(brandsTable.isActive, true))
      .orderBy(asc(brandsTable.name)),
  ]);

  return { categories, currencies, brands };
}

/** Obtiene los totales y los cuatro productos más recientes para el widget de inicio. */
export async function getProductWidgetData() {
  const [productCountRows, publishedCountRows, recentProducts] = await Promise.all([
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(products).where(eq(products.isPublished, true)),
    db.query.products.findMany({
      columns: { id: true, name: true, sku: true, isPublished: true },
      orderBy: [desc(products.createdAt)],
      limit: 4,
    }),
  ]);

  return {
    productCount: productCountRows[0]?.value ?? 0,
    publishedCount: publishedCountRows[0]?.value ?? 0,
    recentProducts,
  };
}

export type ProductListFilters = {
  query?: string;
  categoryId?: string;
  publication?: ProductVisibilityFilter;
  page?: number;
};

/** Busca y pagina productos; recorta la búsqueda y descarta identificadores de categoría inválidos. */
export async function getProductList(filters: ProductListFilters = {}) {
  const query = filters.query?.trim().slice(0, 100) ?? "";
  const rawCategoryId = filters.categoryId ?? "";
  const categoryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawCategoryId)
    ? rawCategoryId
    : "";
  const publication = filters.publication ?? PRODUCT_VISIBILITY_FILTER.all;
  const requestedPage = Math.max(1, filters.page ?? 1);
  const pattern = `%${query}%`;
  const conditions: SQL[] = [];

  if (query) {
    conditions.push(
      or(
        ilike(products.name, pattern),
        ilike(products.sku, pattern),
        exists(
          db
            .select({ id: brandsTable.id })
            .from(brandsTable)
            .where(and(eq(brandsTable.id, products.brandId), ilike(brandsTable.name, pattern))),
        ),
        exists(
          db
            .select({ id: productIdentifiers.id })
            .from(productIdentifiers)
            .where(
              and(
                eq(productIdentifiers.productId, products.id),
                ilike(productIdentifiers.value, pattern),
              ),
            ),
        ),
      )!,
    );
  }

  if (categoryId) {
    conditions.push(
      exists(
        db
          .select({ productId: productCategories.productId })
          .from(productCategories)
          .where(
            and(
              eq(productCategories.productId, products.id),
              eq(productCategories.categoryId, categoryId),
            ),
          ),
      ),
    );
  }

  if (publication === PRODUCT_VISIBILITY_FILTER.published) {
    conditions.push(eq(products.isPublished, true));
  } else if (publication === PRODUCT_VISIBILITY_FILTER.draft) {
    conditions.push(eq(products.isPublished, false));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const [totalRows, catalogOptions, allProductsRows, publishedRows] = await Promise.all([
    db.select({ value: count() }).from(products).where(where),
    getProductCatalogOptions(),
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(products).where(eq(products.isPublished, true)),
  ]);

  const total = totalRows[0]?.value ?? 0;
  const { categories: categoryOptions, currencies: currencyOptions, brands: brandOptions } = catalogOptions;
  const allProducts = allProductsRows[0]?.value ?? 0;
  const published = publishedRows[0]?.value ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const rows = await db.query.products.findMany({
    where,
    with: {
      brand: true,
      categories: { with: { category: true } },
      images: true,
      identifiers: true,
      attributes: true,
    },
    orderBy: [asc(products.name), asc(products.sku)],
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  return {
    products: rows,
    categories: categoryOptions,
    currencies: currencyOptions,
    brands: brandOptions,
    total,
    page,
    pageSize: PAGE_SIZE,
    pageCount,
    summary: {
      products: allProducts,
      published,
      unpublished: allProducts - published,
      activeCategories: categoryOptions.length,
    },
    filters: { query, categoryId, publication },
  };
}

/**
 * Obtiene un producto con marca, categorías, imágenes (en orden), referencias y características para editarlo.
 * Devuelve `null` si el identificador no es un UUID válido o el producto no existe.
 */
export async function getProductForEdit(productId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)) return null;
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
    with: {
      brand: true,
      categories: { with: { category: true } },
      images: { orderBy: (images, { asc: ascending }) => [ascending(images.sortOrder)] },
      identifiers: true,
      attributes: { orderBy: (attributes, { asc: ascending }) => [ascending(attributes.sortOrder)] },
    },
  });
  return product ?? null;
}

export type CatalogSettingsItem = { id: string; name: string; isActive: boolean; productCount: number; icon?: string | null; logoUrl?: string | null };

/**
 * Lista todas las categorías y marcas, también las desactivadas, con cuántos productos usan cada una.
 * Es para la página de Configuración; los formularios de producto siguen usando getProductCatalogOptions (solo activas).
 */
export async function getCatalogSettings() {
  const [categoryRows, brandRows] = await Promise.all([
    db.select({ id: categoriesTable.id, name: categoriesTable.name, icon: categoriesTable.icon, isActive: categoriesTable.isActive, productCount: count(productCategories.productId) })
      .from(categoriesTable)
      .leftJoin(productCategories, eq(productCategories.categoryId, categoriesTable.id))
      .groupBy(categoriesTable.id)
      .orderBy(desc(categoriesTable.isActive), asc(categoriesTable.sortOrder), asc(categoriesTable.name)),
    db.select({ id: brandsTable.id, name: brandsTable.name, logoUrl: brandsTable.logoUrl, isActive: brandsTable.isActive, productCount: count(products.id) })
      .from(brandsTable)
      .leftJoin(products, eq(products.brandId, brandsTable.id))
      .groupBy(brandsTable.id)
      .orderBy(desc(brandsTable.isActive), asc(brandsTable.name)),
  ]);
  return { categories: categoryRows satisfies CatalogSettingsItem[], brands: brandRows satisfies CatalogSettingsItem[] };
}
