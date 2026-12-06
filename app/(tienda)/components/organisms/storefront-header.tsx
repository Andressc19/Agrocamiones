import Image from "next/image";
import styles from "../../storefront.module.css";
import { StoreSearch } from "../molecules/store-search";
import { StoreNavigation } from "../molecules/store-navigation";

type StorefrontHeaderProps = {
  query: string;
  hasCategories: boolean;
  hasBrands: boolean;
  contactHref?: string;
};

/** Cabecera pública que reúne identidad, búsqueda y navegación de la tienda. */
export function StorefrontHeader({ query, hasCategories, hasBrands, contactHref }: StorefrontHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={`${styles.frame} ${styles.headerInner}`}>
        <a href="#inicio" className={styles.brand}>
          <Image src="/tienda/logo-agrocamiones.png" alt="Agrocamiones, inicio" width={447} height={447} sizes="(max-width: 640px) 118px, 155px" />
        </a>
        <StoreSearch query={query} />
      </div>
      <div className={styles.navBar}>
        <StoreNavigation hasCategories={hasCategories} hasBrands={hasBrands} contactHref={contactHref} />
      </div>
    </header>
  );
}
