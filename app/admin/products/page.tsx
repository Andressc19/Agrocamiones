import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ProductDetailPanel } from "./product-detail-panel";
import { SuccessToast } from "./success-toast";
import { getProductList } from "@/lib/catalog/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Filters = { query: string; categoryId: string; publication: string };

function Icon({ name }: { name: "box" | "search" | "eye" | "tag" | "clock" | "arrow" }) {
  const paths: Record<typeof name, ReactNode> = {
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 16l9 5 9-5M3 8v8m18-8v8M12 13v8" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    eye: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    tag: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1 0-2.8l7.2-7.2A2 2 0 0 1 12 2.8h7.2a2 2 0 0 1 2 2V12a2 2 0 0 1-.6 1.4Z" /><circle cx="16.5" cy="7.5" r="1" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
function formatPrice(amount: string | null, currency: string | null) {
  if (amount === null || currency === null) return "Sin precio";
  try {
    return `${new Intl.NumberFormat("es-CO", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount))} ${currency}`;
  } catch {
    return `${currency} ${amount}`;
  }
}

function pageHref(page: number, filters: Filters) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.categoryId) params.set("category", filters.categoryId);
  if (filters.publication !== "all") params.set("publication", filters.publication);
  if (page > 1) params.set("page", String(page));
  const queryString = params.toString();
  return queryString ? `/admin/products?${queryString}` : "/admin/products";
}

function productHref(productId: string, filters: Filters, page: number) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.categoryId) params.set("category", filters.categoryId);
  if (filters.publication !== "all") params.set("publication", filters.publication);
  if (page > 1) params.set("page", String(page));
  params.set("selected", productId);
  return `/admin/products?${params.toString()}`;
}

function facetHref(filters: Filters, next: Partial<Filters>) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (next.categoryId ?? filters.categoryId) params.set("category", next.categoryId ?? filters.categoryId);
  const publication = next.publication ?? filters.publication;
  if (publication !== "all") params.set("publication", publication);
  const queryString = params.toString();
  return queryString ? `/admin/products?${queryString}` : "/admin/products";
}

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="admin-page-content product-browser-page">
      <section className="welcome-row product-browser-heading">
        <div><h1>Productos</h1></div>
        <Link className="primary-button" href="/admin/products/new"><span aria-hidden="true">＋</span>Agregar producto</Link>
      </section>
      <Suspense fallback={<ProductBrowserFallback />}>
        <ProductBrowser searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function ProductBrowserFallback() {
  return <div className="product-browser-loading" aria-label="Cargando productos"><span /><span /><span /></div>;
}

async function ProductBrowser({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;
  const rawPublication = Array.isArray(params.publication) ? params.publication[0] : params.publication;
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;
  const rawSelected = Array.isArray(params.selected) ? params.selected[0] : params.selected;
  const rawCreated = Array.isArray(params.created) ? params.created[0] : params.created;
  const rawUpdated = Array.isArray(params.updated) ? params.updated[0] : params.updated;
  const publication = rawPublication === "published" || rawPublication === "draft" ? rawPublication : "all";
  const parsedPage = Number.parseInt(rawPage ?? "1", 10);
  const data = await getProductList({ query: rawQuery, categoryId: rawCategory, publication, page: Number.isFinite(parsedPage) ? parsedPage : 1 });
  const filters = data.filters;
  const selectedProduct = data.products.find((product) => product.id === rawSelected) ?? null;
  const start = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const end = Math.min(data.page * data.pageSize, data.total);
  const hasFilters = Boolean(filters.query || filters.categoryId || filters.publication !== "all");

  return (
    <>
      {rawCreated === "1" && <SuccessToast message="Producto agregado al catálogo." queryKey="created" />}
      {rawUpdated === "1" && <SuccessToast message="Cambios del producto guardados." queryKey="updated" />}
      <section className={`product-browser${selectedProduct ? "" : " product-browser-no-selection"}`} aria-label="Catálogo de productos">
        <aside className="product-filters">
          <h2>Filtros</h2>
          <form className="product-search-form" action="/admin/products" method="get">
            <label htmlFor="product-search">Buscar producto</label>
            <div className="product-search-control"><Icon name="search" /><input id="product-search" type="search" name="q" defaultValue={filters.query} placeholder="Nombre o código" />
              {filters.categoryId && <input type="hidden" name="category" value={filters.categoryId} />}
              {filters.publication !== "all" && <input type="hidden" name="publication" value={filters.publication} />}
            </div>
          </form>

          <section className="filter-group" aria-labelledby="visibility-filter-heading">
            <h3 id="visibility-filter-heading">Visibilidad</h3>
            <div className="filter-options">
              {[{ id: "all", label: "Todos" }, { id: "published", label: "Visible para clientes" }, { id: "draft", label: "No publicado" }].map((option) => (
                <Link className={`filter-option${filters.publication === option.id ? " filter-option-active" : ""}`} href={facetHref(filters, { publication: option.id })} key={option.id} aria-current={filters.publication === option.id ? "true" : undefined}>
                  <span className="filter-radio" aria-hidden="true" />{option.label}
                </Link>
              ))}
            </div>
          </section>

          {data.categories.length > 0 && <section className="filter-group" aria-labelledby="category-filter-heading">
            <h3 id="category-filter-heading">Categorías</h3>
            <div className="filter-options">
              <Link className={`filter-option${filters.categoryId === "" ? " filter-option-active" : ""}`} href={facetHref(filters, { categoryId: "" })} aria-current={!filters.categoryId ? "true" : undefined}>
                <span className="filter-checkbox" aria-hidden="true">{!filters.categoryId ? "✓" : ""}</span>Todas las categorías
              </Link>
              {data.categories.map((category) => (
                <Link className={`filter-option${filters.categoryId === category.id ? " filter-option-active" : ""}`} href={facetHref(filters, { categoryId: category.id })} key={category.id} aria-current={filters.categoryId === category.id ? "true" : undefined}>
                  <span className="filter-checkbox" aria-hidden="true">{filters.categoryId === category.id ? "✓" : ""}</span>{category.name}
                </Link>
              ))}
            </div>
          </section>}

          {hasFilters && <Link className="filter-reset" href="/admin/products">Limpiar filtros</Link>}
        </aside>

        <section className="product-results" aria-labelledby="product-results-heading">
          <div className="product-results-toolbar">
            <div><h2 id="product-results-heading">Todos los productos</h2><span>{data.total === 1 ? "1 producto" : `${data.total} productos`}</span></div>
            <span className="product-results-range">{data.total ? `${start}–${end} de ${data.total}` : "0 resultados"}</span>
          </div>

          {data.products.length ? (
            <div className="product-card-grid">
              {data.products.map((product) => {
                const categoryNames = product.categories.map((item) => item.category.name);
                const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
                const selected = selectedProduct?.id === product.id;
                return (
                  <Link className={`inventory-product-card${selected ? " inventory-product-card-selected" : ""}`} href={productHref(product.id, filters, data.page)} key={product.id} aria-current={selected ? "true" : undefined}>
                    <div className="product-card-visual">
                      {image ? <Image src={image.url} alt={image.altText ?? product.name} fill sizes="(max-width: 620px) 100vw, 280px" unoptimized /> : <div className="product-placeholder"><Icon name="box" /><span>AGROCAMIONES</span></div>}
                      <span className={`product-card-badge${product.isPublished ? " product-card-badge-published" : ""}`}>{product.isPublished ? "Publicado" : "No publicado"}</span>
                    </div>
                    <div className="product-card-content">
                      <div className="product-card-title"><strong>{product.name}</strong><span>{product.sku}</span></div>
                      {categoryNames.length ? <div className="product-card-categories">{categoryNames.slice(0, 2).map((name) => <span key={name}>{name}</span>)}</div> : <div className="product-card-categories"><span>Sin categoría</span></div>}
                      <div className="product-card-bottom"><strong>{formatPrice(product.internalPrice, product.priceCurrency)}</strong><span className={product.isPublished ? "product-visibility-on" : "product-visibility-off"}><i />{product.isPublished ? "Visible" : "No publicado"}</span></div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="product-grid-empty"><span className="empty-state-icon"><Icon name="box" /></span><strong>{data.total === 0 && !hasFilters ? "Todavía no hay productos" : "No encontramos productos"}</strong>{hasFilters && <span>Cambia la búsqueda o los filtros.</span>}</div>
          )}

          <footer className="product-grid-footer">
            <span>{data.total ? `Mostrando ${start}–${end} de ${data.total} productos` : "Sin productos para mostrar"}</span>
            {data.pageCount > 1 && <nav className="product-pagination" aria-label="Paginación de productos">
              {data.page > 1 ? <Link href={pageHref(data.page - 1, filters)} aria-label="Página anterior">‹</Link> : <span className="page-disabled">‹</span>}
              <span>Página {data.page} de {data.pageCount}</span>
              {data.page < data.pageCount ? <Link href={pageHref(data.page + 1, filters)} aria-label="Página siguiente">›</Link> : <span className="page-disabled">›</span>}
            </nav>}
          </footer>
        </section>

        {selectedProduct && <ProductDetailPanel product={selectedProduct} categories={data.categories} currencies={data.currencies} brands={data.brands} />}
      </section>
    </>
  );
}
