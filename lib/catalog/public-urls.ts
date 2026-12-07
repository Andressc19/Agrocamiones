type PublicSearchParams = Record<string, string | string[] | undefined>;

/** Construye la URL de la ficha pública mediante el identificador estable del producto. */
export function publicProductHref(id: string) {
  return `/tienda/${encodeURIComponent(id)}`;
}

export const PUBLIC_CATALOG_SORT = { name: "name", recent: "recent" } as const;
export type PublicCatalogSort = typeof PUBLIC_CATALOG_SORT[keyof typeof PUBLIC_CATALOG_SORT];

/** Lee y limita los filtros públicos del catálogo recibidos en la URL. */
export function parsePublicCatalogFilters(params: PublicSearchParams) {
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const categoryId = typeof params.categoria === "string" ? params.categoria.slice(0, 36) : "";
  const brandId = typeof params.marca === "string" ? params.marca.slice(0, 36) : "";
  const brandIds = [...new Set((Array.isArray(params.marca) ? params.marca : brandId ? [brandId] : []).filter((id) => /^[0-9a-f-]{36}$/i.test(id)))].slice(0, 50);
  const requestedPage = typeof params.pagina === "string" && /^\d+$/.test(params.pagina)
    ? Number(params.pagina)
    : 1;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100_000
    ? requestedPage
    : 1;

  const sort = params.orden === PUBLIC_CATALOG_SORT.recent ? PUBLIC_CATALOG_SORT.recent : PUBLIC_CATALOG_SORT.name;
  return { query, categoryId, brandId, brandIds, page, sort };
}

/** Construye enlaces del catálogo conservando los filtros solicitados. */
export function publicCatalogHref({ query = "", categoryId = "", brandId = "", brandIds, page = 1, sort = PUBLIC_CATALOG_SORT.name }: { query?: string; categoryId?: string; brandId?: string; brandIds?: string[]; page?: number; sort?: PublicCatalogSort } = {}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (categoryId) params.set("categoria", categoryId);
  for (const id of [...new Set(brandIds ?? (brandId ? [brandId] : []))]) params.append("marca", id);
  if (page > 1) params.set("pagina", String(page));
  if (sort !== PUBLIC_CATALOG_SORT.name) params.set("orden", sort);
  return `/tienda${params.size ? `?${params}` : ""}#catalogo`;
}
