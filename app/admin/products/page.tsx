import { Suspense } from "react";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { Pagination } from "@/components/ui/pagination";
import { PermissionGate } from "@/components/layout/admin-access";
import { PageHeading } from "@/components/layout/page-heading";
import { ProductResults } from "@/components/catalog/product-results";
import { CatalogProductCard } from "@/components/catalog/product-card";
import { CatalogCategoryNavigation } from "@/components/catalog/category-navigation";
import catalog from "@/app/(tienda)/components/catalog-geist.module.css";
import ui from "@/components/ui/geist/geist.module.css";
import { Badge } from "@/components/ui/geist/badge";
import { ButtonLink } from "@/components/ui/geist/button";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import styles from "./product-browser.module.css";
import { FieldHelp } from "./field-help";
import { ProductVisibility } from "./product-visibility";
import { ProductSearch } from "./product-search";
import { ProductDetailPanel } from "./product-detail-panel";
import { ProductToast } from "./product-toast";
import { getProductList } from "@/lib/catalog/queries";
import { parseProductSearchParams, PRODUCT_VISIBILITY_FILTER } from "@/lib/catalog/filters";
import { buildProductFacetHref, buildProductPageHref, buildProductSelectionHref } from "@/lib/catalog/urls";

type SearchParams = Promise<Record<string, string | undefined>>;

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className={`admin-page-content product-browser-page ${styles.page} ${ui.theme}`}>
      <PageHeading title="Productos" description="Consulta y organiza los productos de tu catálogo." action={<PermissionGate permission="productos.crear"><Link href="/admin/products/new"><span aria-hidden="true">＋</span>Agregar producto</Link></PermissionGate>} />
      <div className={styles.catalogPanel}>
        <Suspense fallback={<ProductBrowserFallback />}>
          <ProductBrowser searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

function ProductBrowserFallback() {
  return <SectionLoading label="productos" variant="catalog" />;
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
      <CatalogCategoryNavigation showIntro={false} categories={data.categories} selected={filters.categoryId} hrefForCategory={(categoryId) => buildProductFacetHref(filters, { categoryId })} />
      <section className={catalog.workspace} aria-label="Catálogo de productos">
        <aside className={`${catalog.sidebar} ${styles.adminFilters}`}>
          <div className={catalog.filterHeading}><h2><SlidersHorizontal aria-hidden="true" />Filtros</h2></div>
          <div className={styles.fieldLabel}><label htmlFor="product-search">Buscar producto</label><FieldHelp id="admin-product-search" label="buscar producto" placement="start">Busca por nombre o código. Los resultados se actualizan mientras escribes y conservan los filtros activos.</FieldHelp></div>
          <ProductSearch initialQuery={filters.query} />

          <ProductVisibility filters={filters} />

          {hasFilters && <ButtonLink className={styles.clearFilters} variant="tertiary" compact href="/admin/products">Limpiar filtros <X aria-hidden="true" /></ButtonLink>}
        </aside>

        <section className={catalog.results} aria-labelledby="product-results-heading">
          <ProductResults
            title={<div className={catalog.resultTitle}><h2 id="product-results-heading">{hasFilters ? "Resultados de búsqueda" : "Todos los productos"}</h2><span>{data.total === 1 ? "1 coincidencia" : `${data.total} coincidencias`}</span></div>}
            actions={<span className={styles.range}>{data.total ? `${start}–${end} de ${data.total}` : "0 resultados"}</span>}
            hasProducts={data.products.length > 0}
          >
          {data.products.length ? (
            <>
              {data.products.map((product) => {
                const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
                const href = buildProductSelectionHref(product.id, filters, data.page);
                return <li key={product.id}><CatalogProductCard
                  product={{ name: product.name, brand: product.brand?.name ?? null, sku: product.sku, reference: product.identifiers.find((item) => item.identifierType === "reference")?.value ?? null, category: product.categories[0]?.category.name ?? null, image: image?.url ?? null }}
                  href={href}
                  unoptimized
                  status={<Badge tone={product.isPublished ? "green" : undefined}>{product.isPublished ? "Publicado" : "No publicado"}</Badge>}
                  footer={<><span>Administrar producto</span><ButtonLink compact href={href}>Ver detalle ↗</ButtonLink></>}
                /></li>;
              })}
            </>
          ) : (
            <div className={catalog.emptyState}>
              <Search aria-hidden="true" />
              <h3>{hasFilters ? "No encontramos coincidencias" : "Todavía no hay productos"}</h3>
              <p>{hasFilters ? "Prueba con otro nombre o ajusta los filtros para encontrar lo que buscas." : "Agrega el primer producto para comenzar a organizar tu catálogo."}</p>
              <Link className={styles.emptyAction} href={hasFilters ? "/admin/products" : "/admin/products/new"}>{hasFilters ? "Limpiar filtros" : "Agregar producto"}</Link>
            </div>
          )}

          </ProductResults>

          <footer className={catalog.resultsFootnote}>
            <span>{data.total ? `Mostrando ${start}–${end} de ${data.total} productos` : "Sin productos para mostrar"}</span>
            <Pagination page={data.page} pageCount={data.pageCount} hrefForPage={(page) => buildProductPageHref(page, filters)} label="Paginación de productos" />
          </footer>
        </section>

        {selectedProduct && <ProductDetailPanel product={selectedProduct} />}
      </section>
    </>
  );
}
