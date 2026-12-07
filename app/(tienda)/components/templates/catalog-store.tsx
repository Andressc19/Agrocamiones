"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, LayoutGrid, List, Search, SlidersHorizontal, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/geist/button";
import { Toast } from "@/components/ui/geist/toast";
import { SearchField } from "@/components/ui/geist/search-field";
import { publicCatalogHref, publicProductHref, PUBLIC_CATALOG_SORT, type parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import type { getPublicCatalog } from "@/lib/catalog/public-queries";
import { useQuoteCart, type QuoteProduct } from "../../design-system/catalogo-propuesto/quote-cart";
import { CatalogProductCard } from "../molecules/catalog-product-card";
import { CatalogFilterPanel } from "../organisms/catalog-filter-panel";
import { CatalogCategoryNavigation } from "../organisms/catalog-category-navigation";
import { StoreShell } from "./store-shell";
import ui from "@/components/ui/geist/geist.module.css";
import styles from "../catalog-geist.module.css";

type Filters = ReturnType<typeof parsePublicCatalogFilters>;
type Props = Awaited<ReturnType<typeof getPublicCatalog>> & { filters: Filters };
const CATALOG_VIEW = { grid: "grid", list: "list" } as const;
type CatalogView = typeof CATALOG_VIEW[keyof typeof CATALOG_VIEW];

export function CatalogStore({ products, categories, brands, hasNextPage, total, filters }: Props) {
  const [query, setQuery] = useState(filters.query);
  const [view, setView] = useState<CatalogView>(CATALOG_VIEW.grid);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notice, setNotice] = useState<{ key: number; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const { items, addProduct } = useQuoteCart();
  const router = useRouter();
  const dismissNotice = useCallback(() => setNotice(null), []);
  const selectedCategory = categories.find((item) => item.id === filters.categoryId);
  const selectedBrands = brands.filter((item) => filters.brandIds.includes(item.id));
  const hasFilters = Boolean(filters.query || filters.categoryId || filters.brandIds.length);

  function navigate(next: Partial<Filters>) {
    startTransition(() => router.push(publicCatalogHref({ ...filters, page: 1, ...next })));
  }

  function addToQuote(product: QuoteProduct) {
    if ((items.find((item) => item.product.id === product.id)?.quantity ?? 0) >= 99) {
      setNotice((current) => ({ key: (current?.key ?? 0) + 1, message: "Puedes incluir hasta 99 unidades de cada repuesto." }));
      return;
    }
    addProduct(product);
    setNotice((current) => ({ key: (current?.key ?? 0) + 1, message: `${product.name} agregado a tu cotización` }));
  }

  return (
    <StoreShell currentPage="catalog" categories={categories} brands={brands} query={query} onQueryChange={setQuery} onSearch={() => navigate({ query: query.trim() })}>
      <main className={styles.frame} id="contenido">
        <nav className={styles.breadcrumbs} aria-label="Ruta de navegación"><Link href="/">Inicio</Link><ChevronRight aria-hidden="true" /><span aria-current="page">Tienda</span></nav>
        <CatalogCategoryNavigation categories={categories} selected={filters.categoryId} hrefForCategory={(categoryId) => publicCatalogHref({ ...filters, categoryId, page: 1 })} />
        <div className={styles.workspace} id="catalogo" aria-busy={pending}>
          <aside id="catalog-filters" className={`${styles.sidebar} ${filtersOpen ? styles.sidebarOpen : ""}`} aria-label="Filtros del catálogo">
            <CatalogFilterPanel
              showCategories={false}
              categories={categories}
              selected={filters.categoryId}
              onSelect={(categoryId) => navigate({ categoryId })}
              onClose={() => setFiltersOpen(false)}
              brands={brands}
              selectedBrands={filters.brandIds}
              onBrandsChange={(brandIds) => navigate({ brandIds, brandId: "" })}
              search={
                <form className={styles.sidebarSearch} role="search" aria-label="Buscar dentro del catálogo" onSubmit={(event) => { event.preventDefault(); navigate({ query: query.trim() }); }}>
                  <span>Buscar producto</span>
                  <SearchField label="Buscar producto en los filtros" placeholder="Nombre del producto" value={query} onChange={setQuery} />
                </form>
              }
            />
          </aside>
          <section className={`${styles.results} ${pending ? styles.resultsPending : ""}`} aria-label="Resultados del catálogo">
            <div className={styles.toolbar}>
              <div className={styles.resultTitle}><h2>{selectedCategory?.name ?? "Todos los productos"}</h2><span role="status">{pending ? "Buscando…" : `${total.toString().padStart(2, "0")} ${total === 1 ? "coincidencia" : "coincidencias"}`}</span></div>
              <div className={styles.toolbarActions}>
                <Button compact variant="secondary" className={styles.mobileOnly} onClick={() => setFiltersOpen(!filtersOpen)} aria-controls="catalog-filters" aria-expanded={filtersOpen}><SlidersHorizontal aria-hidden="true" /> Filtros</Button>
                <label className={styles.sortLabel}><span>Ordenar por</span><select value={filters.sort} onChange={(event) => navigate({ sort: event.target.value === PUBLIC_CATALOG_SORT.recent ? PUBLIC_CATALOG_SORT.recent : PUBLIC_CATALOG_SORT.name })}><option value={PUBLIC_CATALOG_SORT.name}>Nombre: A–Z</option><option value={PUBLIC_CATALOG_SORT.recent}>Más recientes</option></select></label>
                <div className={styles.viewSwitch} role="group" aria-label="Vista de los resultados"><Button variant="tertiary" compact aria-label="Ver cuadrícula" aria-pressed={view === CATALOG_VIEW.grid} onClick={() => setView(CATALOG_VIEW.grid)}><LayoutGrid aria-hidden="true" /></Button><Button variant="tertiary" compact aria-label="Ver lista" aria-pressed={view === CATALOG_VIEW.list} onClick={() => setView(CATALOG_VIEW.list)}><List aria-hidden="true" /></Button></div>
              </div>
            </div>
            {hasFilters && <div className={styles.activeFilters}>
              {selectedCategory && <button type="button" onClick={() => navigate({ categoryId: "" })}>{selectedCategory.name}<X aria-hidden="true" /><span className={ui.srOnly}>Quitar categoría</span></button>}
              {selectedBrands.map((brand) => <button key={brand.id} type="button" onClick={() => navigate({ brandIds: filters.brandIds.filter((id) => id !== brand.id), brandId: "" })}>{brand.name}<X aria-hidden="true" /><span className={ui.srOnly}>Quitar marca</span></button>)}
              {filters.query && <button type="button" onClick={() => navigate({ query: "" })}>“{filters.query}”<X aria-hidden="true" /><span className={ui.srOnly}>Quitar búsqueda</span></button>}
              <Button variant="tertiary" compact onClick={() => navigate({ query: "", categoryId: "", brandId: "", brandIds: [] })}>Limpiar todo</Button>
            </div>}
            {products.length ? <ul className={`${styles.productGrid} ${view === CATALOG_VIEW.list ? styles.listView : ""}`}>
              {products.map((product) => <li key={product.id}><CatalogProductCard product={product} quantity={items.find((item) => item.product.id === product.id)?.quantity ?? 0} onAdd={() => addToQuote(product)} href={publicProductHref(product.id)} /></li>)}
            </ul> : <div className={styles.emptyState}><Search aria-hidden="true" /><h3>{hasFilters ? "No encontramos esa pieza" : "Pronto encontrarás repuestos aquí"}</h3><p>{hasFilters ? "Prueba con otra referencia o cuéntanos qué repuesto necesitas." : "Puedes pedir ayuda con una descripción o una foto de la pieza."}</p><div>{hasFilters && <Button onClick={() => navigate({ query: "", categoryId: "", brandId: "", brandIds: [] })}>Restablecer búsqueda</Button>}<ButtonLink variant="primary" href="/cotizacion?identificar">Pedir ayuda <ArrowUpRight aria-hidden="true" /></ButtonLink></div></div>}
            <div className={styles.resultsFootnote}><span>Precio y disponibilidad se confirman al cotizar.</span><span className={styles.mono}>AGROCAMIONES / CATÁLOGO</span></div>
            {(filters.page > 1 || hasNextPage) && <nav className={styles.pagination} aria-label="Páginas del catálogo">{filters.page > 1 ? <ButtonLink compact href={publicCatalogHref({ ...filters, page: filters.page - 1 })}><ArrowLeft aria-hidden="true" /> Anterior</ButtonLink> : <span />}<span>Página {filters.page}</span>{hasNextPage ? <ButtonLink compact href={publicCatalogHref({ ...filters, page: filters.page + 1 })}>Siguiente <ArrowRight aria-hidden="true" /></ButtonLink> : <span />}</nav>}
          </section>
        </div>
        <section className={styles.quoteBanner} aria-labelledby="banner-title"><div><h2 id="banner-title">¿Ya elegiste lo que necesitas?</h2><p>Revisa tus productos y consulta precio y disponibilidad con un asesor por WhatsApp.</p></div><ButtonLink variant="accent" href="/cotizacion">Revisar mi cotización <ArrowRight aria-hidden="true" /></ButtonLink></section>
      </main>
      {notice && <Toast key={notice.key} message={notice.message} onDismiss={dismissNotice} />}
    </StoreShell>
  );
}
