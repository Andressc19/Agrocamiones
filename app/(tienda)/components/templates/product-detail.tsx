"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Minus, Plus, ShoppingCart } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/geist/button";
import { Badge } from "@/components/ui/geist/badge";
import { Toast } from "@/components/ui/geist/toast";
import type { getPublicProduct } from "@/lib/catalog/public-queries";
import { publicCatalogHref } from "@/lib/catalog/public-urls";
import { useQuoteCart, type QuoteProduct } from "../../design-system/catalogo-propuesto/quote-cart";
import { ProductGallery } from "../organisms/product-gallery";
import { StoreShell } from "./store-shell";
import catalog from "../catalog-geist.module.css";
import styles from "../product-detail.module.css";

type Product = NonNullable<Awaited<ReturnType<typeof getPublicProduct>>>;
type Option = { id: string; name: string };

export function ProductDetail({ product, categories, brands }: { product: Product; categories: Option[]; brands: Option[] }) {
  const [quantity, setQuantity] = useState(1);
  const [notice, setNotice] = useState<{ key: number; message: string } | null>(null);
  const dismiss = useCallback(() => setNotice(null), []);
  const { items, addProduct } = useQuoteCart();
  const inCart = items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  const available = 99 - inCart;
  const requested = Math.min(quantity, available);

  function addToQuote() {
    if (requested < 1) return;
    // Guarda solo el resumen del producto; las fotos y la descripción completa permanecen en la ficha.
    const summary: QuoteProduct = { id: product.id, name: product.name, sku: product.sku, brand: product.brand, brandId: product.brandId, image: product.image, category: product.category, categoryId: product.categoryId, reference: product.reference };
    addProduct(summary, requested);
    setNotice((current) => ({ key: (current?.key ?? 0) + 1, message: `${requested} ${requested === 1 ? "unidad agregada" : "unidades agregadas"} de ${product.name} a tu cotización` }));
    setQuantity(1);
  }

  return <StoreShell currentPage="catalog" categories={categories} brands={brands}>
    <main id="contenido" className={`${catalog.frame} ${styles.detail}`}>
      <nav className={catalog.breadcrumbs} aria-label="Ruta de navegación"><Link href="/">Inicio</Link><ChevronRight aria-hidden="true" /><Link href="/tienda">Tienda</Link><ChevronRight aria-hidden="true" /><span aria-current="page">{product.name}</span></nav>
      <Link className={styles.back} href={publicCatalogHref({ categoryId: product.categoryId ?? "" })}><ArrowLeft aria-hidden="true" /> Volver al catálogo</Link>
      <div className={styles.productLayout}>
        <ProductGallery name={product.name} images={product.images} />
        <div className={styles.information}>
          <div className={styles.categories}>{product.categories.map((category) => <Link key={category.id} href={publicCatalogHref({ categoryId: category.id })}><Badge>{category.name}</Badge></Link>)}</div>
          {product.brand && <Link className={styles.brand} href={publicCatalogHref({ brandId: product.brandId ?? "" })}>{product.brand}</Link>}
          <h1>{product.name}</h1>
          <p className={styles.sku}>SKU <span>{product.sku}</span></p>
          <section className={styles.specification} aria-labelledby="identification-title"><h2 id="identification-title">Identificación del producto</h2>
            <dl><div><dt>Marca</dt><dd>{product.brand || "No registrada"}</dd></div><div><dt>Referencia{product.references.length > 1 ? "s" : ""}</dt><dd>{product.references.length ? product.references.map((reference) => <span className={styles.reference} key={reference.id}>{reference.value}</span>) : "No registrada"}</dd></div></dl>
          </section>
          {product.attributes.length > 0 && <section className={styles.specification} aria-labelledby="features-title"><h2 id="features-title">Características</h2><dl>{product.attributes.map((attribute) => <div key={attribute.id}><dt>{attribute.name}</dt><dd>{attribute.value}{attribute.unit ? ` ${attribute.unit}` : ""}</dd></div>)}</dl></section>}
        </div>
        <aside className={styles.quotePanel} aria-labelledby="quote-title">
          <span className={styles.eyebrow}>TU COTIZACIÓN</span><h2 id="quote-title">Cotiza este producto</h2>
          <p>El precio y la disponibilidad se confirman al preparar tu cotización.</p>
          {inCart > 0 && <div className={styles.inCart} role="status"><Check aria-hidden="true" />{inCart} {inCart === 1 ? "unidad en tu cotización" : "unidades en tu cotización"}</div>}
          <label className={styles.quantityLabel} htmlFor="product-quantity">Cantidad para agregar</label>
          <div className={styles.quantity}>
            <Button aria-label="Reducir cantidad" disabled={requested <= 1} onClick={() => setQuantity(Math.max(1, requested - 1))}><Minus aria-hidden="true" /></Button>
            <input id="product-quantity" type="number" inputMode="numeric" min={1} max={Math.max(1, available)} step={1} disabled={!available} value={Math.max(1, requested)} onChange={(event) => { const value = event.target.valueAsNumber; if (Number.isFinite(value)) setQuantity(Math.max(1, Math.min(Math.max(1, available), Math.trunc(value)))); }} />
            <Button aria-label="Aumentar cantidad" disabled={requested >= available} onClick={() => setQuantity(requested + 1)}><Plus aria-hidden="true" /></Button>
          </div>
          {!available && <p role="status">Alcanzaste el límite de 99 unidades de este producto por cotización.</p>}
          <Button variant="accent" disabled={!available} onClick={addToQuote}><ShoppingCart aria-hidden="true" /> Agregar a cotización</Button>
          <ButtonLink href="/cotizacion">Revisar mi cotización <ArrowRight aria-hidden="true" /></ButtonLink>
          <div className={styles.help}><h3>¿Necesitas identificar una pieza?</h3><p>Comparte los datos o fotos que tengas y pide ayuda a nuestro equipo.</p><Link href="/cotizacion?identificar">Solicitar ayuda <ArrowRight aria-hidden="true" /></Link></div>
        </aside>
        {product.description && <section className={styles.description} aria-labelledby="description-title"><h2 id="description-title">Descripción</h2><div className={styles.richText} dangerouslySetInnerHTML={{ __html: product.description }} /></section>}
      </div>
    </main>
    {notice && <Toast key={notice.key} message={notice.message} onDismiss={dismiss} />}
  </StoreShell>;
}
