import Link from "next/link";
import { Suspense } from "react";
import { getProductWidgetData } from "@/lib/catalog/queries";

export default function AdminHome() {
  return (
    <main className="admin-page-content dashboard-page">
      <section className="welcome-row">
        <div><h1>Inicio</h1></div>
      </section>
      <Suspense fallback={<ProductWidgetFallback />}>
        <ProductCatalogWidget />
      </Suspense>
    </main>
  );
}

function ProductWidgetFallback() {
  return <section className="product-widget product-widget-loading" aria-label="Cargando el catálogo"><span /><span /><span /></section>;
}

async function ProductCatalogWidget() {
  const catalog = await getProductWidgetData();

  return (
      <section className="product-widget" aria-labelledby="catalog-widget-title">
        <div className="product-widget-heading">
          <div className="product-widget-title">
            <span className="product-widget-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5M3 16l9 5 9-5M3 8v8m18-8v8M12 13v8" /></svg>
            </span>
            <div><h2 id="catalog-widget-title">Catálogo de productos</h2><span>Resumen del catálogo</span></div>
          </div>
          <Link className="widget-all-link" href="/admin/products">Ver todos los productos <span aria-hidden="true">→</span></Link>
        </div>

        <div className="product-widget-stats">
          <div><strong>{catalog.productCount}</strong><span>Productos registrados</span></div>
          <div><strong>{catalog.publishedCount}</strong><span>Visibles para clientes</span></div>
        </div>

        {catalog.recentProducts.length ? (
          <div className="widget-product-list" aria-label="Últimos productos agregados">
            {catalog.recentProducts.map((product) => (
              <div className="widget-product-row" key={product.id}>
                <span className="widget-product-mark" aria-hidden="true">▦</span>
                <span className="widget-product-meta"><strong>{product.name}</strong><small>{product.sku}</small></span>
                <span className={`widget-product-status${product.isPublished ? " is-published" : ""}`}>{product.isPublished ? "Publicado" : "Borrador"}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="product-widget-footer">
          {catalog.recentProducts.length > 0 && <span>Agregados recientemente</span>}
          <Link className="widget-add-link" href="/admin/products/new">＋ Agregar producto</Link>
        </div>
      </section>
  );
}
