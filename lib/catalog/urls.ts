import { PRODUCT_VISIBILITY_FILTER, type ProductCatalogFilters } from "@/lib/catalog/filters";

const PRODUCT_CATALOG_PATH = "/admin/products";

function addProductFilters(params: URLSearchParams, filters: ProductCatalogFilters) {
  if (filters.query) params.set("q", filters.query);
  if (filters.categoryId) params.set("category", filters.categoryId);
  if (filters.publication !== PRODUCT_VISIBILITY_FILTER.all) {
    params.set("publication", filters.publication);
  }
}

function productCatalogHref(params: URLSearchParams) {
  const queryString = params.toString();
  return queryString ? `${PRODUCT_CATALOG_PATH}?${queryString}` : PRODUCT_CATALOG_PATH;
}

/** Construye el enlace a una página del catálogo y conserva los filtros activos. */
export function buildProductPageHref(page: number, filters: ProductCatalogFilters) {
  const params = new URLSearchParams();
  addProductFilters(params, filters);
  if (page > 1) params.set("page", String(page));
  return productCatalogHref(params);
}

/** Construye el enlace para seleccionar un producto sin perder página ni filtros activos. */
export function buildProductSelectionHref(productId: string, filters: ProductCatalogFilters, page: number) {
  const params = new URLSearchParams();
  addProductFilters(params, filters);
  if (page > 1) params.set("page", String(page));
  params.set("selected", productId);
  return productCatalogHref(params);
}

/** Construye el enlace al cambiar categoría o visibilidad conservando los demás filtros. */
export function buildProductFacetHref(filters: ProductCatalogFilters, next: Partial<ProductCatalogFilters>) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);

  const categoryId = next.categoryId ?? filters.categoryId;
  if (categoryId) params.set("category", categoryId);

  const publication = next.publication ?? filters.publication;
  if (publication !== PRODUCT_VISIBILITY_FILTER.all) params.set("publication", publication);

  return productCatalogHref(params);
}
