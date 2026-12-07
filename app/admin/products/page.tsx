import { Suspense } from "react";
import { PermissionGate } from "@/components/layout/admin-access";
import { PageHeading } from "@/components/layout/page-heading";
import cardStyles from "@/components/ui/product-card.module.css";
import Link from "next/link";
import Image from "next/image";
import { Box, Search, LayoutGrid } from "lucide-react";
import { getCategoryIcon } from "@/lib/catalog/category-icons";
import styles from "./product-browser.module.css";
import { FieldHelp } from "./field-help";
import { ProductSearch } from "./product-search";
import { ProductDetailPanel } from "./product-detail-panel";
import { ProductToast } from "./product-toast";
import { getProductList } from "@/lib/catalog/queries";
import { parseProductSearchParams, PRODUCT_VISIBILITY_FILTER } from "@/lib/catalog/filters";
import { buildProductFacetHref, buildProductPageHref, buildProductSelectionHref } from "@/lib/catalog/urls";

type SearchParams = Promise<Record<string, string | undefined>>;

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className={`admin-page-content product-browser-page ${styles.page}`}>
      <PageHeading title="Productos" description="Consulta y organiza los productos de tu catálogo." action={<PermissionGate permission="productos.crear"><Link href="/admin/products/new"><span aria-hidden="true">＋</span>Agregar producto</Link></PermissionGate>} />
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
      <nav className={styles.categoryRail} aria-label="Filtrar productos por categoría">
        {[{ id: "", name: "Todos los productos", icon: null }, ...data.categories].map((category) => {
          const Icon = !category.id ? LayoutGrid : getCategoryIcon(category.icon);
          return <Link key={category.id} href={buildProductFacetHref(filters, { categoryId: category.id })} aria-current={filters.categoryId === category.id ? "true" : undefined}><Icon aria-hidden="true" /><span>{category.name}</span></Link>;
        })}
      </nav>
      <section className="product-browser product-browser-no-selection" aria-label="Catálogo de productos">
        <aside className="product-filters">
          <h2>Filtros</h2>
          <div className={styles.fieldLabel}><label htmlFor="product-search">Buscar producto</label><FieldHelp id="admin-product-search" label="buscar producto" placement="start">Busca por nombre o código. Los resultados se actualizan mientras escribes y conservan los filtros activos.</FieldHelp></div>
          <ProductSearch initialQuery={filters.query} />

          <section className="filter-group" aria-labelledby="visibility-filter-heading">
            <h3 id="visibility-filter-heading" className={styles.fieldLabel}>Visibilidad<FieldHelp id="admin-visibility" label="visibilidad" placement="start">Filtra los productos según estén publicados en la tienda o pendientes de publicación.</FieldHelp></h3>
            <div className="filter-options">
              {[{ id: PRODUCT_VISIBILITY_FILTER.all, label: "Todos" }, { id: PRODUCT_VISIBILITY_FILTER.published, label: "Visible para clientes" }, { id: PRODUCT_VISIBILITY_FILTER.draft, label: "No publicado" }].map((option) => (
                <Link className={`filter-option${filters.publication === option.id ? " filter-option-active" : ""}`} href={buildProductFacetHref(filters, { publication: option.id })} key={option.id} aria-current={filters.publication === option.id ? "true" : undefined}>
                  <span className="filter-radio" aria-hidden="true" />{option.label}
                </Link>
              ))}
            </div>
          </section>



          {hasFilters && <Link className="filter-reset" href="/admin/products">Limpiar filtros</Link>}
        </aside>

        <section className="product-results" aria-labelledby="product-results-heading">
          <div className="product-results-toolbar">
            <div><h2 id="product-results-heading">{hasFilters ? "Resultados de búsqueda" : "Todos los productos"}</h2><span>{data.total === 1 ? "1 coincidencia" : `${data.total} coincidencias`}</span></div>
            <span className="product-results-range">{data.total ? `${start}–${end} de ${data.total}` : "0 resultados"}</span>
          </div>

          {data.products.length ? (
            <div className="product-card-grid">
              {data.products.map((product) => {
                const categoryNames = product.categories.map((item) => item.category.name);
                const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
                const gallery = image ? [image, ...product.images.filter((item) => item !== image)] : [];
                const selected = selectedProduct?.id === product.id;
                return (
                  <Link className={`${cardStyles.card} inventory-product-card${selected ? " inventory-product-card-selected" : ""}`} href={buildProductSelectionHref(product.id, filters, data.page)} key={product.id} aria-current={selected ? "true" : undefined}>
                    <div className="product-card-visual">
                      {gallery.length > 1 ? (
                        <div className={styles.mosaic}>
                          {gallery.slice(0, 4).map((photo, index) => (
                            <div className={styles.mosaicTile} key={photo.url}>
                              <Image src={photo.url} alt={photo.altText ?? `${product.name}, imagen ${index + 1}`} fill sizes={index === 0 ? "240px" : "100px"} unoptimized />
                              {index === 3 && gallery.length > 4 && <span className={styles.moreImages}>+{gallery.length - 4}<span className={styles.srOnly}> imágenes más</span></span>}
                            </div>
                          ))}
                        </div>
                      ) : image ? <Image src={image.url} alt={image.altText ?? product.name} fill sizes="(max-width: 620px) 100vw, 280px" unoptimized /> : <div className="product-placeholder"><Box aria-hidden="true" /><span>AGROCAMIONES</span></div>}
                      <span className={`product-card-badge${product.isPublished ? " product-card-badge-published" : ""}`}>{product.isPublished ? "Publicado" : "No publicado"}</span>
                    </div>
                    <div className="product-card-content">
                      <p className={styles.brand}>{product.brand?.name ?? "Agrocamiones"}</p>
                      <div className="product-card-title"><strong>{product.name}</strong></div>
                      <dl className={styles.specs}><div><dt>SKU</dt><dd>{product.sku}</dd></div><div><dt>Estado</dt><dd>{product.isPublished ? "Publicado" : "No publicado"}</dd></div></dl>
                      {categoryNames.length ? <div className="product-card-categories">{categoryNames.slice(0, 2).map((name) => <span key={name}>{name}</span>)}</div> : <div className="product-card-categories"><span>Sin categoría</span></div>}
                      <div className={styles.cardAction}><span>Consultar producto</span><span>Ver detalle ↗</span></div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon}><Search aria-hidden="true" /></span>
              <h3>{hasFilters ? "No encontramos coincidencias" : "Todavía no hay productos"}</h3>
              <p>{hasFilters ? "Prueba con otro nombre o ajusta los filtros para encontrar lo que buscas." : "Agrega el primer producto para comenzar a organizar tu catálogo."}</p>
              <Link className={styles.emptyAction} href={hasFilters ? "/admin/products" : "/admin/products/new"}>{hasFilters ? "Limpiar filtros" : "Agregar producto"}</Link>
            </div>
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

        {selectedProduct && <ProductDetailPanel product={selectedProduct} />}
      </section>
    </>
  );
}
