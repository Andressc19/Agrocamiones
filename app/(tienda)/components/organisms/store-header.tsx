import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ShoppingCart } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/geist/button";
import { SearchField } from "@/components/ui/geist/search-field";
import { publicCatalogHref } from "@/lib/catalog/public-urls";
import styles from "../catalog-geist.module.css";

type Option = { id: string; name: string };

export function StoreHeader({ query, onSearch, quantity, onOpenCart, onSubmitSearch, preview = false, currentPage = "catalog", brands = [], categories = [] }: {
  query: string; onSearch(value: string): void; quantity: number; onOpenCart?(): void;
  onSubmitSearch?(): void; preview?: boolean; currentPage?: "home" | "catalog" | "quote";
  brands?: Option[]; categories?: Option[];
}) {
  const cartContent = <><ShoppingCart aria-hidden="true" /><span>Mi cotización</span><span className={styles.cartCount} key={quantity}>{quantity}</span></>;
  return (
    <header className={styles.header}>
      <div className={styles.topline}><div className={styles.frame}>
        {preview ? <><span>Propuesta de tienda <span className={styles.toplineSeparator}>/</span> productos de muestra</span><Link href="/tienda">Ver tienda actual <ArrowUpRight aria-hidden="true" /></Link></> : <><span>Repuestos para el trabajo en el campo</span><div className={styles.topContacts}><a href="https://wa.me/573192202192" target="_blank" rel="noreferrer">Colombia · +57 319 220 2192</a><a href="https://wa.me/584147581812" target="_blank" rel="noreferrer">Venezuela · +58 414 758 1812</a></div></>}
      </div></div>
      <div className={`${styles.headerMain} ${styles.frame}`}>
        <Link href="/" className={styles.logo} aria-label="Agrocamiones, inicio"><Image src="/tienda/logo-agrocamiones.png" alt="Agrocamiones" width={100} height={100} priority /></Link>
        <nav aria-label="Navegación principal" className={styles.navigation}>
          <Link href="/" aria-current={currentPage === "home" ? "page" : undefined}>Inicio</Link>
          <Link href={preview ? "#repuestos" : "/tienda"} aria-current={currentPage === "catalog" ? "page" : undefined}>Tienda</Link>
          {!preview && <details className={styles.navFlyout} onPointerEnter={(event) => { if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = true; }} onPointerLeave={(event) => { if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = false; }}>
            <summary onClick={(event) => { if (window.matchMedia("(hover: hover)").matches && event.detail > 0) { event.preventDefault(); event.currentTarget.blur(); } }}>Marcas <ChevronDown aria-hidden="true" /></summary>
            <div className={styles.flyoutPanel}>
              <div><strong>Marcas</strong>{brands.map((item) => <Link key={item.id} href={publicCatalogHref({ brandId: item.id })}>{item.name}</Link>)}{!brands.length && <span>Próximamente</span>}</div>
              <div><strong>Categorías</strong>{categories.map((item) => <Link key={item.id} href={publicCatalogHref({ categoryId: item.id })}>{item.name}</Link>)}</div>
              <Link className={styles.flyoutLink} href="/tienda">Explorar todos los productos <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </details>}
          <Link href="/#referencias">Referencias</Link>
        </nav>
        <form className={styles.headerSearch} role="search" onSubmit={(event) => { event.preventDefault(); onSubmitSearch?.(); }}><SearchField label="Buscar productos" placeholder="¿Qué estás buscando?" value={query} onChange={onSearch} /></form>
        {onOpenCart ? <Button variant="accent" onClick={onOpenCart}>{cartContent}</Button> : <ButtonLink variant="accent" href="/cotizacion" aria-current={currentPage === "quote" ? "page" : undefined}>{cartContent}</ButtonLink>}
      </div>
    </header>
  );
}
