import { and, asc, count, desc, eq, exists, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  brands,
  categories,
  currencies,
  productCategories,
  productIdentifiers,
  products,
} from "@/lib/db/schema";

const PAGE_SIZE = 10;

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
  publication?: "published" | "draft" | "all";
  page?: number;
};

export async function getProductList(filters: ProductListFilters = {}) {
  const query = filters.query?.trim().slice(0, 100) ?? "";
  const rawCategoryId = filters.categoryId ?? "";
  const categoryId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(rawCategoryId)
    ? rawCategoryId
    : "";
  const publication = filters.publication ?? "all";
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
            .select({ id: brands.id })
            .from(brands)
            .where(and(eq(brands.id, products.brandId), ilike(brands.name, pattern))),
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

  if (publication === "published") {
    conditions.push(eq(products.isPublished, true));
  } else if (publication === "draft") {
    conditions.push(eq(products.isPublished, false));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const [totalRows, categoryOptions, currencyOptions, brandOptions, allProductsRows, publishedRows] = await Promise.all([
    db.select({ value: count() }).from(products).where(where),
    db.select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ code: currencies.code, name: currencies.name, symbol: currencies.symbol })
      .from(currencies)
      .where(eq(currencies.isActive, true))
      .orderBy(asc(currencies.sortOrder), asc(currencies.code)),
    db.select({ id: brands.id, name: brands.name }).from(brands)
      .where(eq(brands.isActive, true)).orderBy(asc(brands.name)),
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(products).where(eq(products.isPublished, true)),
  ]);

  const total = totalRows[0]?.value ?? 0;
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
