type ProductSearchParams = Record<string, string | undefined>;

export const PRODUCT_VISIBILITY_FILTER = {
  all: "all",
  none: "none",
  published: "published",
  draft: "draft",
} as const;

export type ProductVisibilityFilter = (typeof PRODUCT_VISIBILITY_FILTER)[keyof typeof PRODUCT_VISIBILITY_FILTER];

export type ProductCatalogFilters = {
  query: string;
  categoryId: string;
  publication: ProductVisibilityFilter;
};

/** Normaliza los parámetros de URL del catálogo antes de consultar o renderizar productos. */
export function parseProductSearchParams(params: ProductSearchParams) {
  const rawPublication = params.publication;
  const rawPage = params.page;
  const parsedPage = Number.parseInt(rawPage ?? "1", 10);
  const publication: ProductVisibilityFilter = rawPublication === PRODUCT_VISIBILITY_FILTER.published || rawPublication === PRODUCT_VISIBILITY_FILTER.draft || rawPublication === PRODUCT_VISIBILITY_FILTER.none
    ? rawPublication
    : PRODUCT_VISIBILITY_FILTER.all;

  return {
    query: params.q,
    categoryId: params.category,
    publication,
    page: Number.isFinite(parsedPage) ? parsedPage : 1,
    selectedProductId: params.selected,
    created: params.created !== undefined,
    updated: params.updated !== undefined,
  };
}
