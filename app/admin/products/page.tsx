import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Box, Search } from "lucide-react";
import { ProductDetailPanel } from "./product-detail-panel";
import { ProductToast } from "./product-toast";
import { getProductList } from "@/lib/catalog/queries";
import { parseProductSearchParams, PRODUCT_VISIBILITY_FILTER } from "@/lib/catalog/filters";
import { buildProductFacetHref, buildProductPageHref, buildProductSelectionHref } from "@/lib/catalog/urls";
import { formatPrice } from "@/lib/utils/format-price";

type SearchParams = Promise<Record<string, string | undefined>>;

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
  const search = parseProductSearchParams(params);
  const data = await getProductList(search);
  const filters = data.filters;
  const selectedProduct = data.products.find((product) => product.id === search.selectedProductId) ?? null;
  const start = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const end = Math.min(data.page * data.pageSize, data.total);
  const hasFilters = Boolean(filters.query || filters.categoryId || filters.publication !== PRODUCT_VISIBILITY_FILTER.all);

  return (
    <>
      {search.created && <ProductToast message="Producto agregado al catálogo." queryKey="created" />}
      {search.updated && <ProductToast message="Cambios del producto guardados." queryKey="updated" />}
      <section className={`product-browser${selectedProduct ? "" : " product-browser-no-selection"}`} aria-label="Catálogo de productos">
        <aside className="product-filters">
          <h2>Filtros</h2>
          <form className="product-search-form" action="/admin/products" method="get">
            <label htmlFor="product-search">Buscar producto</label>
            <div className="product-search-control"><Search aria-hidden="true" /><input id="product-search" type="search" name="q" defaultValue={filters.query} placeholder="Nombre o código" />
              {filters.categoryId && <input type="hidden" name="category" value={filters.categoryId} />}
              {filters.publication !== PRODUCT_VISIBILITY_FILTER.all && <input type="hidden" name="publication" value={filters.publication} />}
            </div>
          </form>

          <section className="filter-group" aria-labelledby="visibility-filter-heading">
            <h3 id="visibility-filter-heading">Visibilidad</h3>
            <div className="filter-options">
              {[{ id: PRODUCT_VISIBILITY_FILTER.all, label: "Todos" }, { id: PRODUCT_VISIBILITY_FILTER.published, label: "Visible para clientes" }, { id: PRODUCT_VISIBILITY_FILTER.draft, label: "No publicado" }].map((option) => (
                <Link className={`filter-option${filters.publication === option.id ? " filter-option-active" : ""}`} href={buildProductFacetHref(filters, { publication: option.id })} key={option.id} aria-current={filters.publication === option.id ? "true" : undefined}>
                  <span className="filter-radio" aria-hidden="true" />{option.label}
                </Link>
              ))}
            </div>
          </section>

          {data.categories.length > 0 && <section className="filter-group" aria-labelledby="category-filter-heading">
            <h3 id="category-filter-heading">Categorías</h3>
            <div className="filter-options">
              <Link className={`filter-option${filters.categoryId === "" ? " filter-option-active" : ""}`} href={buildProductFacetHref(filters, { categoryId: "" })} aria-current={!filters.categoryId ? "true" : undefined}>
                <span className="filter-checkbox" aria-hidden="true">{!filters.categoryId ? "✓" : ""}</span>Todas las categorías
              </Link>
              {data.categories.map((category) => (
                <Link className={`filter-option${filters.categoryId === category.id ? " filter-option-active" : ""}`} href={buildProductFacetHref(filters, { categoryId: category.id })} key={category.id} aria-current={filters.categoryId === category.id ? "true" : undefined}>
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
                  <Link className={`inventory-product-card${selected ? " inventory-product-card-selected" : ""}`} href={buildProductSelectionHref(product.id, filters, data.page)} key={product.id} aria-current={selected ? "true" : undefined}>
                    <div className="product-card-visual">
                      {image ? <Image src={image.url} alt={image.altText ?? product.name} fill sizes="(max-width: 620px) 100vw, 280px" unoptimized /> : <div className="product-placeholder"><Box aria-hidden="true" /><span>AGROCAMIONES</span></div>}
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
            <div className="product-grid-empty"><span className="empty-state-icon"><Box aria-hidden="true" /></span><strong>{data.total === 0 && !hasFilters ? "Todavía no hay productos" : "No encontramos productos"}</strong>{hasFilters && <span>Cambia la búsqueda o los filtros.</span>}</div>
          )}

          <footer className="product-grid-footer">
            <span>{data.total ? `Mostrando ${start}–${end} de ${data.total} productos` : "Sin productos para mostrar"}</span>
            {data.pageCount > 1 && <nav className="product-pagination" aria-label="Paginación de productos">
              {data.page > 1 ? <Link href={buildProductPageHref(data.page - 1, filters)} aria-label="Página anterior">‹</Link> : <span className="page-disabled">‹</span>}
              <span>Página {data.page} de {data.pageCount}</span>
              {data.page < data.pageCount ? <Link href={buildProductPageHref(data.page + 1, filters)} aria-label="Página siguiente">›</Link> : <span className="page-disabled">›</span>}
            </nav>}
          </footer>
        </section>

        {selectedProduct && <ProductDetailPanel product={selectedProduct} categories={data.categories} currencies={data.currencies} brands={data.brands} />}
      </section>
    </>
  );
}
