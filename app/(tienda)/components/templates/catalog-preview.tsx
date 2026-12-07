"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, LayoutGrid, List, Minus, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/geist/badge";
import { Button, ButtonLink } from "@/components/ui/geist/button";
import { Dialog } from "@/components/ui/geist/dialog";
import { Toast } from "@/components/ui/geist/toast";
import ui from "@/components/ui/geist/geist.module.css";
import { CatalogProductCard } from "../molecules/catalog-product-card";
import { CatalogFilterPanel } from "../organisms/catalog-filter-panel";
import { StoreHeader } from "../organisms/store-header";
import { previewCategories, previewProducts, type CatalogPreviewProduct } from "../catalog-preview-data";
import styles from "../catalog-geist.module.css";

const CATALOG_VIEW = { grid: "grid", list: "list" } as const;
const CATALOG_SORT = { featured: "featured", name: "name" } as const;
type CatalogView = typeof CATALOG_VIEW[keyof typeof CATALOG_VIEW];
type CatalogSort = typeof CATALOG_SORT[keyof typeof CATALOG_SORT];

export function CatalogPreview() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [view, setView] = useState<CatalogView>(CATALOG_VIEW.grid);
  const [sort, setSort] = useState<CatalogSort>(CATALOG_SORT.featured);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [detail, setDetail] = useState<CatalogPreviewProduct | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<{ key: number; message: string } | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const quantity = Object.values(quantities).reduce((sum, count) => sum + count, 0);
  const categories = previewCategories.map((item) => ({ ...item, count: previewProducts.filter((product) => product.categoryId === item.id).length }));
  const selectedCategory = previewCategories.find((item) => item.id === category);
  const hasFilters = Boolean(query.trim() || category);

  const visible = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");
    const products = previewProducts.filter((product) => (!category || product.categoryId === category)
      && (!normalizedQuery || [product.name, product.sku, product.reference, product.category, product.brand].some((value) => value?.toLocaleLowerCase("es").includes(normalizedQuery))));
    return sort === CATALOG_SORT.name ? products.sort((a, b) => a.name.localeCompare(b.name, "es")) : products;
  }, [category, query, sort]);

  function addProduct(product: CatalogPreviewProduct) {
    const currentQuantity = quantities[product.id] ?? 0;
    if (currentQuantity >= 99) {
      setNotice((current) => ({ key: (current?.key ?? 0) + 1, message: "El máximo por repuesto en esta propuesta es 99 unidades." }));
      return;
    }
    setQuantities((current) => ({ ...current, [product.id]: Math.min((current[product.id] ?? 0) + 1, 99) }));
    setNotice((current) => ({ key: (current?.key ?? 0) + 1, message: `${product.name} agregado a la cotización` }));
  }

  function clearFilters() { setQuery(""); setCategory(""); }

  return (
    <div className={`${ui.theme} ${styles.page}`}>
      <a href="#repuestos" className={styles.skipLink}>Saltar al catálogo</a>
      <StoreHeader preview query={query} onSearch={setQuery} quantity={quantity} onOpenCart={() => setCartOpen(true)} />
      <main className={styles.frame} id="repuestos">
        <nav className={styles.breadcrumbs} aria-label="Ruta de navegación"><Link href="/">Inicio</Link><ChevronRight aria-hidden="true" /><span aria-current="page">Tienda</span></nav>
        <section className={styles.pageIntro} aria-labelledby="catalog-title">
          <div><span className={styles.eyebrow}><i aria-hidden="true" /> CATÁLOGO DE REPUESTOS</span><h1 id="catalog-title">El trabajo sigue.<br /><span>Encuentra tu repuesto.</span></h1><p>Explora, elige tus piezas y arma una cotización a tu medida.</p></div>
          <div className={styles.introAside}><span className={styles.asideMark} aria-hidden="true">AG /</span><p>Tu maquinaria.<br />Nuestra especialidad.</p><span>Asesoría para identificar lo que necesitas.</span></div>
        </section>
        <div className={styles.workspace}>
          <aside className={`${styles.sidebar} ${filtersOpen ? styles.sidebarOpen : ""}`} aria-label="Filtros del catálogo">
            <CatalogFilterPanel categories={categories} total={previewProducts.length} selected={category} onSelect={setCategory} onClose={() => setFiltersOpen(false)} />
          </aside>
          <section className={styles.results} aria-label="Resultados del catálogo">
            <div className={styles.toolbar}>
              <div className={styles.resultTitle}><h2>{selectedCategory?.name ?? "Todos los repuestos"}</h2><span aria-live="polite">{visible.length.toString().padStart(2, "0")} {visible.length === 1 ? "coincidencia" : "coincidencias"}</span></div>
              <div className={styles.toolbarActions}>
                <Button compact variant="secondary" className={styles.mobileOnly} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}><SlidersHorizontal aria-hidden="true" /> Filtros</Button>
                <label className={styles.sortLabel}><span>Ordenar por</span><select value={sort} onChange={(event) => setSort(event.target.value === CATALOG_SORT.name ? CATALOG_SORT.name : CATALOG_SORT.featured)}><option value={CATALOG_SORT.featured}>Relevancia</option><option value={CATALOG_SORT.name}>Nombre: A–Z</option></select></label>
                <div className={styles.viewSwitch} role="group" aria-label="Vista de los resultados"><Button variant="tertiary" compact aria-label="Ver cuadrícula" aria-pressed={view === CATALOG_VIEW.grid} onClick={() => setView(CATALOG_VIEW.grid)}><LayoutGrid aria-hidden="true" /></Button><Button variant="tertiary" compact aria-label="Ver lista" aria-pressed={view === CATALOG_VIEW.list} onClick={() => setView(CATALOG_VIEW.list)}><List aria-hidden="true" /></Button></div>
              </div>
            </div>
            {hasFilters && <div className={styles.activeFilters}>{selectedCategory && <button type="button" onClick={() => setCategory("")}>{selectedCategory.name}<X aria-hidden="true" /><span className={ui.srOnly}>Quitar categoría</span></button>}{query.trim() && <button type="button" onClick={() => setQuery("")}>“{query.trim()}”<X aria-hidden="true" /><span className={ui.srOnly}>Quitar búsqueda</span></button>}<Button variant="tertiary" compact onClick={clearFilters}>Limpiar todo</Button></div>}
            {visible.length ? <ul className={`${styles.productGrid} ${view === CATALOG_VIEW.list ? styles.listView : ""}`}>{visible.map((product) => <li key={product.id}><CatalogProductCard product={product} quantity={quantities[product.id] ?? 0} onAdd={() => addProduct(product)} onView={() => setDetail(product)} /></li>)}</ul> : <div className={styles.emptyState}><Search aria-hidden="true" /><h3>No encontramos esa pieza</h3><p>Prueba con otra referencia o cuéntanos qué repuesto necesitas.</p><div><Button onClick={clearFilters}>Restablecer búsqueda</Button><ButtonLink variant="primary" href="/cotizacion?identificar">Pedir ayuda <ArrowUpRight aria-hidden="true" /></ButtonLink></div></div>}
            <div className={styles.resultsFootnote}><span>Precio y disponibilidad se confirman al cotizar.</span><span className={styles.mono}>AGROCAMIONES / CATÁLOGO</span></div>
          </section>
        </div>
        <section className={styles.quoteBanner} aria-labelledby="banner-title"><div className={styles.bannerIcon}><Check aria-hidden="true" /></div><div><h2 id="banner-title">¿Ya elegiste lo que necesitas?</h2><p>Revisa tus productos y consulta precio y disponibilidad con un asesor por WhatsApp.</p></div><Button variant="accent" onClick={() => setCartOpen(true)}>Revisar mi cotización <ArrowRight aria-hidden="true" /></Button></section>
      </main>
      <footer className={`${styles.frame} ${styles.footer}`}><strong>Agrocamiones<span>Repuestos. Asesoría. Soluciones.</span></strong><div><Link href="/">Inicio</Link><Link href="/cotizacion?identificar">Ayuda con una pieza</Link><a href="https://vercel.com/geist/introduction" target="_blank" rel="noreferrer">Referencia: Geist <ArrowUpRight aria-hidden="true" /></a></div></footer>
      <Dialog open={cartOpen} onClose={() => setCartOpen(false)} title="Tu cotización de muestra">
        <p className={styles.dialogDescription}>Esta selección sirve para probar la propuesta visual. No se envía ni modifica tu cotización real.</p>
        {quantity ? <ul className={styles.cartList}>{previewProducts.filter((product) => quantities[product.id]).map((product) => <li key={product.id}><Image src={product.image!} alt="" width={64} height={64} /><div><strong>{product.name}</strong><small>{product.sku}</small><div className={styles.quantity}><Button compact onClick={() => setQuantities((current) => ({ ...current, [product.id]: Math.max(1, current[product.id] - 1) }))} disabled={quantities[product.id] <= 1} aria-label={`Restar unidad de ${product.name}`}><Minus aria-hidden="true" /></Button><span>{quantities[product.id]}</span><Button compact onClick={() => addProduct(product)} disabled={quantities[product.id] >= 99} aria-label={`Agregar unidad de ${product.name}`}><Plus aria-hidden="true" /></Button></div></div><Button compact variant="tertiary" aria-label={`Quitar ${product.name}`} onClick={() => setQuantities((current) => ({ ...current, [product.id]: 0 }))}><Trash2 aria-hidden="true" /></Button></li>)}</ul> : <p className={styles.cartEmpty}>Aún no agregas repuestos. Usa el botón “Agregar” de cualquier tarjeta.</p>}
        <Button variant="primary" onClick={() => setCartOpen(false)}>Seguir explorando <ArrowRight aria-hidden="true" /></Button>
      </Dialog>
      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.name ?? "Detalle del repuesto"}>
        {detail && <><Image className={styles.detailImage} src={detail.image!} alt={detail.name} width={600} height={400} /><Badge>{detail.category}</Badge><p className={styles.dialogDescription}>{detail.description}</p><dl className={styles.detailSpecs}><div><dt>SKU</dt><dd>{detail.sku}</dd></div><div><dt>Referencia</dt><dd>{detail.reference}</dd></div></dl><Button variant="primary" onClick={() => { addProduct(detail); setDetail(null); }}>Agregar a cotización <Plus aria-hidden="true" /></Button></>}
      </Dialog>
      {notice && <Toast key={notice.key} message={notice.message} onDismiss={dismissNotice} />}
    </div>
  );
}
