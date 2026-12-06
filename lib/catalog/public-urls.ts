type PublicSearchParams = Record<string, string | string[] | undefined>;

/** Lee y limita los filtros públicos del catálogo recibidos en la URL. */
export function parsePublicCatalogFilters(params: PublicSearchParams) {
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const categoryId = typeof params.categoria === "string" ? params.categoria.slice(0, 36) : "";
  const brandId = typeof params.marca === "string" ? params.marca.slice(0, 36) : "";
  const requestedPage = typeof params.pagina === "string" && /^\d+$/.test(params.pagina)
    ? Number(params.pagina)
    : 1;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100_000
    ? requestedPage
    : 1;

  return { query, categoryId, brandId, page };
}

/** Construye enlaces del catálogo conservando los filtros solicitados. */
export function publicCatalogHref({ query = "", categoryId = "", brandId = "", page = 1 } = {}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (categoryId) params.set("categoria", categoryId);
  if (brandId) params.set("marca", brandId);
  if (page > 1) params.set("pagina", String(page));
  return `/tienda${params.size ? `?${params}` : ""}#catalogo`;
}
