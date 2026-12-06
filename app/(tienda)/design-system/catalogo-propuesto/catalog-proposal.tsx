"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, ChevronDown, Package, Search, ShoppingCart, SlidersHorizontal, X } from "lucide-react";
import { publicCatalogHref } from "@/lib/catalog/public-urls";
import { useQuoteCart, type QuoteProduct } from "./quote-cart";
import { QuoteRequestPanel } from "./quote-request-panel";
import styles from "./catalog-proposal.module.css";

type Product = QuoteProduct;

type CatalogOption = { id: string; name: string };

const demoProducts: Product[] = [
  {
    id: "filter",
    name: "Filtro de combustible",
    brand: "Marca de ejemplo",
    brandId: null,
    sku: "DEMO-FIL-2041",
    reference: "REF-DEMO-01",
    category: "Filtros",
    categoryId: null,
    image: "/tienda/filtro-muestra.webp",
    fitment: "Confirma el modelo antes de cotizar",
  },
  {
    id: "tire",
    name: "Llanta agrícola",
    brand: "Marca de ejemplo",
    brandId: null,
    sku: "DEMO-LLA-1800",
    reference: "REF-DEMO-02",
    category: "Llantas",
    categoryId: null,
    image: "/tienda/llanta-muestra.webp",
    fitment: "Consulta medidas y aplicación",
  },
  {
    id: "brake",
    name: "Disco de freno",
    brand: "Marca de ejemplo",
    brandId: null,
    sku: "DEMO-FRE-5520",
    reference: "REF-DEMO-03",
    category: "Frenos",
    categoryId: null,
    image: "/tienda/disco-muestra.webp",
    fitment: "Verifica la referencia de la pieza",
  },
];

const demoCategories: CatalogOption[] = [
  { id: "Todo", name: "Todo" },
  { id: "Filtros", name: "Filtros" },
  { id: "Llantas", name: "Llantas" },
  { id: "Frenos", name: "Frenos" },
];
const demoBrands: CatalogOption[] = [{ id: "Todas", name: "Todas" }, { id: "Marca de ejemplo", name: "Marca de ejemplo" }];

const demoHomeHref = "/design-system/catalogo-propuesto";
const demoCatalogHref = `${demoHomeHref}/tienda`;

export default function CatalogProposal({
  isCatalog = false,
  isQuote = false,
  initialIdentification = false,
  liveMode = false,
  showHero = !isCatalog && !isQuote,
  initialQuery = "",
  initialCategory = "",
  initialBrand = "",
  products = demoProducts,
  categories = demoCategories.slice(1),
  brands = demoBrands.slice(1),
  hasNextPage = false,
  page = 1,
}: {
  isCatalog?: boolean;
  isQuote?: boolean;
  initialIdentification?: boolean;
  liveMode?: boolean;
  showHero?: boolean;
  initialQuery?: string;
  initialCategory?: string;
  initialBrand?: string;
  products?: Product[];
  categories?: CatalogOption[];
  brands?: CatalogOption[];
  hasNextPage?: boolean;
  page?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory || (liveMode ? "" : "Todo"));
  const [brand, setBrand] = useState(initialBrand || (liveMode ? "" : "Todas"));
  const [searchOpen, setSearchOpen] = useState(false);
  const [identificationMode, setIdentificationMode] = useState(initialIdentification);
  const [cartAnnouncement, setCartAnnouncement] = useState("");
  const [cartToastProduct, setCartToastProduct] = useState<Product | null>(null);
  const [recentlyAddedProductId, setRecentlyAddedProductId] = useState<string | null>(null);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const { items: quoteItems, totalQuantity, addProduct, setProductQuantity, removeProduct, clearCart } = useQuoteCart();
  const homeHref = liveMode ? "/" : demoHomeHref;
  const catalogHref = liveMode ? "/tienda" : demoCatalogHref;
  const quoteHref = "/cotizacion";
  const identificationHref = `${quoteHref}?identificar`;
  const referencesHref = `${homeHref}#referencias`;
  const categoryOptions = liveMode ? [{ id: "", name: "Todo" }, ...categories] : demoCategories;
  const brandOptions = liveMode ? [{ id: "", name: "Todas" }, ...brands] : demoBrands;

  useEffect(() => {
    if (!cartToastProduct) return;
    const toastTimer = window.setTimeout(() => setCartToastProduct(null), 3200);
    const buttonTimer = window.setTimeout(() => {
      setRecentlyAddedProductId((productId) => productId === cartToastProduct.id ? null : productId);
    }, 1600);
    return () => {
      window.clearTimeout(toastTimer);
      window.clearTimeout(buttonTimer);
    };
  }, [cartToastProduct]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesQuery = !normalizedQuery || [
        product.name,
        product.brand ?? "",
        product.sku,
        product.reference ?? "",
      ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
      const matchesCategory = !category || category === "Todo" || product.categoryId === category || product.category === category;
      const matchesBrand = !brand || brand === "Todas" || product.brandId === brand || product.brand === brand;
      return matchesQuery && matchesCategory && matchesBrand;
    });
  }, [brand, category, products, query]);

  const searchSuggestions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return [];
    return products.filter((product) => [product.name, product.brand ?? "", product.sku, product.reference ?? ""]
      .some((value) => value.toLocaleLowerCase().includes(normalizedQuery)));
  }, [products, query]);

  function matchLabel(product: Product) {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (product.sku.toLocaleLowerCase().includes(normalizedQuery)) return "Coincide en SKU";
    if (product.reference?.toLocaleLowerCase().includes(normalizedQuery)) return "Coincide en referencia";
    if (product.brand?.toLocaleLowerCase().includes(normalizedQuery)) return "Coincide en marca";
    return "Coincide en nombre";
  }

  function goToCatalog(searchTerm = query) {
    setSearchOpen(false);
    if (liveMode) {
      router.push(publicCatalogHref({ query: searchTerm.trim(), categoryId: category === "Todo" ? "" : category, brandId: brand === "Todas" ? "" : brand }));
      return;
    }
    if (!isCatalog) {
      router.push(`${catalogHref}${searchTerm.trim() ? `?q=${encodeURIComponent(searchTerm.trim())}` : ""}`);
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("catalogo")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  function filterHref(nextCategory = category, nextBrand = brand) {
    if (liveMode) {
      return publicCatalogHref({
        query: query.trim(),
        categoryId: nextCategory === "Todo" ? "" : nextCategory,
        brandId: nextBrand === "Todas" ? "" : nextBrand,
      });
    }
    const params = new URLSearchParams();
    if (nextCategory && nextCategory !== "Todo") params.set("category", nextCategory);
    if (nextBrand && nextBrand !== "Todas") params.set("brand", nextBrand);
    return `${catalogHref}${params.size ? `?${params}` : ""}`;
  }

  function chooseCategory(nextCategory: string) {
    if (liveMode) {
      setCategory(nextCategory);
      router.push(filterHref(nextCategory));
    }
    else setCategory(nextCategory);
  }

  function chooseBrand(nextBrand: string) {
    if (liveMode) {
      setBrand(nextBrand);
      router.push(filterHref(category, nextBrand));
    }
    else setBrand(nextBrand);
  }

  function addToQuote(product: Product) {
    addProduct(product);
    setCartAnnouncement(`${product.name} agregado a tu cotización.`);
    setCartToastProduct({ ...product });
    setRecentlyAddedProductId(product.id);
    setCartPulseKey((key) => key + 1);
  }

  return (
    <main className={styles.prototype}>
      <div className={styles.prototypeNotice}>
        <nav className={styles.noticeContacts} aria-label="Contacto por WhatsApp">
          <a href="https://wa.me/573192202192" target="_blank" rel="noreferrer">Colombia · +57 319 220 2192</a>
          <a href="https://wa.me/584147581812" target="_blank" rel="noreferrer">Venezuela · +58 414 758 1812</a>
        </nav>
      </div>

      <header className={styles.header}>
        <div className={styles.headerMain}>
          <Link href={homeHref} className={styles.logo} aria-label="Agrocamiones, inicio">
            <Image src="/tienda/logo-agrocamiones.png" alt="" width={447} height={447} priority />
          </Link>
          <form className={styles.search} role="search" onSubmit={(event) => { event.preventDefault(); goToCatalog(); }} onBlur={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setSearchOpen(false);
          }}>
            <Search aria-hidden="true" />
            <span className={styles.searchLabel}>REPUESTOS</span>
            <input
              aria-label="Buscar por nombre, marca, SKU o referencia"
              role="combobox"
              aria-autocomplete="list"
              placeholder="¿Qué repuesto estás buscando?"
              value={query}
              aria-expanded={searchOpen}
              aria-controls="catalog-search-suggestions"
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }}
              onChange={(event) => { setQuery(event.currentTarget.value); setSearchOpen(true); }}
            />
            {query && <button type="button" className={styles.clearSearch} aria-label="Limpiar búsqueda" onClick={() => { setQuery(""); setSearchOpen(true); }}><X aria-hidden="true" /></button>}
            <button className={styles.searchButton} type="submit"><span>Encontrar pieza</span><ArrowRight aria-hidden="true" /></button>
            {searchOpen && <div className={styles.searchPanel} id="catalog-search-suggestions">
              {query.trim() ? (
                <>
                  <div className={styles.searchPanelHeading}>{searchSuggestions.length ? (liveMode ? "REPUESTOS EN EL CATÁLOGO" : "COINCIDENCIAS DE MUESTRA") : "SIN COINCIDENCIAS"}<span>{searchSuggestions.length} resultados</span></div>
                  {searchSuggestions.length ? <ul className={styles.suggestionList} role="listbox" aria-label="Repuestos sugeridos">
                    {searchSuggestions.map((product) => <li key={product.id}>
                      <button type="button" className={styles.suggestion} role="option" aria-selected="false" aria-label={`${product.name}, ${matchLabel(product)}`} onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(product.name); goToCatalog(product.name); }}>
                        {product.image ? <Image src={product.image} alt="" width={48} height={48} /> : <Package aria-hidden="true" />}
                        <span className={styles.suggestionCopy}><strong>{product.name}</strong><small>{product.brand ? `${product.brand} · ` : ""}SKU {product.sku}{product.reference ? ` · Ref. ${product.reference}` : ""}</small></span>
                        <span className={styles.matchBadge}>{matchLabel(product)}</span>
                      </button>
                    </li>)}
                  </ul> : <p className={styles.noSuggestions}>Prueba con el SKU, la referencia, el nombre o la marca.</p>}
                  <Link className={styles.searchHelp} href={identificationHref} onMouseDown={(event) => event.preventDefault()} onClick={() => setSearchOpen(false)}>¿No tienes la referencia? Te ayudamos a identificarla <ArrowRight aria-hidden="true" /></Link>
                </>
              ) : (
                <>
                  <div className={styles.searchPanelHeading}>PUEDES BUSCAR POR<span>Catálogo de repuestos</span></div>
                  <div className={styles.searchHints}><span>Nombre de la pieza</span><span>SKU</span><span>Referencia</span><span>Marca</span></div>
                  <Link className={styles.searchHelp} href={identificationHref} onMouseDown={(event) => event.preventDefault()} onClick={() => setSearchOpen(false)}>¿No tienes la referencia? Te ayudamos a identificarla <ArrowRight aria-hidden="true" /></Link>
                </>
              )}
            </div>}
          </form>
          <div className={styles.headerUtility}>
            <Link className={styles.headerQuote} href={quoteHref}><ShoppingCart aria-hidden="true" /> Mi cotización <span key={cartPulseKey} className={styles.cartCount} aria-label={`${totalQuantity} unidades`}>{totalQuantity}</span></Link>
          </div>
        </div>
        <nav className={styles.navigation} aria-label="Navegación principal">
          <Link href={homeHref} aria-current={!isCatalog && !isQuote ? "page" : undefined}>Inicio</Link>
          <Link href={catalogHref} aria-current={isCatalog ? "page" : undefined}>Tienda</Link>
          <details className={styles.navigationMenuItem} onPointerEnter={(event) => {
            if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = true;
          }} onPointerLeave={(event) => {
            if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = false;
          }}>
            {/* En escritorio se abre por hover; en pantallas táctiles conserva el toggle nativo. */}
            {/* El foco de teclado también lo muestra mediante :focus-within. */}
            <summary className={styles.navigationMenuToggle} onClick={(event) => {
              if (!window.matchMedia("(hover: hover)").matches) return;
              event.preventDefault();
              if (event.detail > 0) event.currentTarget.blur();
            }}>Marcas <ChevronDown aria-hidden="true" /></summary>
            <div className={styles.brandsFlyout}>
              <div className={styles.flyoutGroup}>
                <span>Marcas</span>
                {brands.length ? brands.map((option) => <Link href={liveMode ? filterHref("", option.id) : filterHref("Todo", option.id)} key={option.id}>{option.name}</Link>) : <span className={styles.flyoutEmpty}>Próximamente</span>}
              </div>
              <div className={styles.flyoutGroup}>
                <span>Categorías</span>
                {categories.length ? categories.map((option) => <Link href={liveMode ? filterHref("", option.id) : filterHref(option.id, "Todas")} key={option.id}>{option.name}</Link>) : <span className={styles.flyoutEmpty}>Próximamente</span>}
              </div>
              <Link className={styles.flyoutFooter} href={catalogHref}>Ver repuestos por marca <ArrowRight aria-hidden="true" /></Link>
            </div>
          </details>
          <Link href={referencesHref}>Referencias</Link>
          <Link href={`${homeHref}#contacto`}>Contacto</Link>
        </nav>
      </header>

      {showHero && <section className={styles.hero} id="inicio">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>REPUESTOS PARA EL TRABAJO EN EL CAMPO</span>
          <h1>Encuentra la pieza correcta para tu maquinaria</h1>
          <p>Busca por marca, referencia o SKU. Si no tienes el número, te ayudamos a identificarla.</p>
          <div className={styles.heroActions}>
            <Link className={styles.primaryButton} href={liveMode ? `${catalogHref}#catalogo` : catalogHref}>Explorar repuestos <ArrowRight aria-hidden="true" /></Link>
            <Link className={styles.textButton} href={identificationHref}>¿No sabes la referencia?</Link>
          </div>
        </div>
        <div className={styles.heroProof}>
          <span>ASESORÍA POR REFERENCIA</span>
          <p>Confirma la pieza y su compatibilidad antes de continuar con la compra.</p>
        </div>
      </section>}

      {isCatalog && <section className={`${styles.catalog} ${styles.catalogPage}`} id="catalogo" aria-labelledby="catalog-title">
        <div className={styles.catalogHeading}>
          <div>
            <span className={styles.eyebrow}>CATÁLOGO DE REPUESTOS</span>
            <h1 id="catalog-title">Tienda de repuestos</h1>
            <p>Filtra por categoría o busca por nombre, marca, SKU y referencia.</p>
          </div>
          <div className={styles.resultCount} aria-live="polite">{visibleProducts.length} {visibleProducts.length === 1 ? "coincidencia" : "coincidencias"}</div>
        </div>

        <div className={styles.catalogLayout}>
          <aside className={styles.catalogFilters} aria-label="Filtros del catálogo">
            <div className={styles.catalogFilterHeading}><SlidersHorizontal aria-hidden="true" /><h2>Filtrar repuestos</h2></div>
            <fieldset className={styles.filterGroup}>
              <legend>Categoría</legend>
              <div className={styles.categoryFilters} role="group" aria-label="Filtrar por categoría">
                {categoryOptions.map((option) => <button key={option.id} type="button" className={category === option.id ? styles.filterActive : styles.filterButton} aria-pressed={category === option.id} onClick={() => chooseCategory(option.id)}>{option.name}</button>)}
              </div>
            </fieldset>
            <label className={`${styles.brandFilter} ${styles.brandFilterVertical}`}>
              <span>Marca</span>
              <span className={styles.brandSelect}><select value={brand} onChange={(event) => chooseBrand(event.currentTarget.value)}>{brandOptions.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}</select><ChevronDown aria-hidden="true" /></span>
            </label>
            {(category !== (liveMode ? "" : "Todo") || brand !== (liveMode ? "" : "Todas") || query) && <button type="button" className={styles.clearFilters} onClick={() => {
              if (liveMode) {
                setCategory("");
                setBrand("");
                setQuery("");
                router.push(publicCatalogHref());
              }
              else { setCategory("Todo"); setBrand("Todas"); setQuery(""); }
            }}>Limpiar filtros</button>}
          </aside>

          <div className={styles.catalogResults}>
          {visibleProducts.length ? (
          <ul className={styles.productGrid}>
            {visibleProducts.map((product) => (
              <li className={styles.productCard} key={product.id}>
                <div className={styles.productImage}>
                  {product.image ? <Image src={product.image} alt={product.name} width={358} height={358} sizes="(max-width: 720px) 90vw, (max-width: 1050px) 44vw, 30vw" /> : <Package className={styles.productPlaceholder} aria-label="Sin imagen" />}
                  {product.category && <span className={styles.productCategory}>{product.category}</span>}
                </div>
                <div className={styles.productInfo}>
                  <div className={styles.productBrand}>{product.brand || "Repuesto"}</div>
                  <h3>{product.name}</h3>
                  <dl className={styles.productCodes}>
                    <div><dt>SKU</dt><dd>{product.sku}</dd></div>
                    <div><dt>Referencia</dt><dd>{product.reference || "No registrada"}</dd></div>
                  </dl>
                  <p className={styles.priceNote}>Precio y disponibilidad se confirman al cotizar.</p>
                  <button className={`${styles.cardCta}${recentlyAddedProductId === product.id ? ` ${styles.cardCtaAdded}` : ""}`} type="button" onClick={() => addToQuote(product)}>
                    {recentlyAddedProductId === product.id ? <>Agregado a cotización <Check aria-hidden="true" /></> : <>Agregar a cotización <ShoppingCart aria-hidden="true" /></>}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}><Search aria-hidden="true" /></span>
            <h3>No encontramos repuestos para “{query || category}”</h3>
            <p>Eso no significa que no lo manejemos. Envíanos la marca y el modelo de la máquina o una foto de la pieza; te ayudamos a identificarla.</p>
            <Link className={styles.primaryButton} href={identificationHref}>Ayúdame a encontrarla <ArrowRight aria-hidden="true" /></Link>
          </div>
          )}
          {liveMode && (page > 1 || hasNextPage) && (
            <nav className={styles.catalogPagination} aria-label="Paginación del catálogo">
              {page > 1 ? <Link href={publicCatalogHref({ query, categoryId: category, brandId: brand, page: page - 1 })}>← Anterior</Link> : <span />}
              <span>Página {page}</span>
              {hasNextPage ? <Link href={publicCatalogHref({ query, categoryId: category, brandId: brand, page: page + 1 })}>Siguiente →</Link> : <span />}
            </nav>
          )}
          </div>
        </div>
      </section>}

      {!isCatalog && !isQuote && <section className={styles.helpBanner} id="referencias" aria-labelledby="help-title">
        <div className={styles.helpIntro}>
          <span className={styles.eyebrow}>TE AYUDAMOS A IDENTIFICARLA</span>
          <h2 id="help-title">¿No sabes la referencia exacta?</h2>
          <p>Cuéntanos la marca y el modelo de tu maquinaria, describe la pieza y comparte cualquier dato visible. Nuestro equipo te ayuda a identificarla antes de cotizar.</p>
          <Link className={styles.primaryButton} href={identificationHref}>Quiero ayuda para identificarla <ArrowRight aria-hidden="true" /></Link>
        </div>
        <ol className={styles.processSteps}>
          <li><span>1</span><div><strong>Cuéntanos qué buscas</strong><p>Marca, modelo, referencia o fotos claras de la pieza.</p></div></li>
          <li><span>2</span><div><strong>Validamos tu solicitud</strong><p>El equipo revisa la información y la compatibilidad.</p></div></li>
          <li><span>3</span><div><strong>Recibes tu cotización</strong><p>Te contactamos con la opción adecuada para tu maquinaria.</p></div></li>
        </ol>
      </section>}

      <p className={styles.srOnly} role="status" aria-live="polite">{cartAnnouncement}</p>
      {cartToastProduct && <div className={styles.quoteToast} aria-hidden="true"><span><Check aria-hidden="true" /></span><p><strong>{cartToastProduct.name}</strong><small>Se agregó a tu cotización.</small></p></div>}
      {isQuote && <QuoteRequestPanel
        items={quoteItems}
        totalQuantity={totalQuantity}
        catalogHref={catalogHref}
        identificationMode={identificationMode}
        onIdentificationModeChange={setIdentificationMode}
        onSetQuantity={setProductQuantity}
        onRemoveProduct={removeProduct}
        onClearCart={clearCart}
      />}

    </main>
  );
}
