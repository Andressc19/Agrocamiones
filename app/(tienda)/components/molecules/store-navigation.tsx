import styles from "../../storefront.module.css";

type StoreNavigationProps = {
  hasCategories: boolean;
  hasBrands: boolean;
  contactHref?: string;
};

/** Navegación por las secciones visibles del catálogo público. */
export function StoreNavigation({ hasCategories, hasBrands, contactHref }: StoreNavigationProps) {
  return (
    <nav className={`${styles.frame} ${styles.navigation}`} aria-label="Navegación principal">
      <a href="#inicio" aria-current="page">Inicio</a>
      <a href="#productos">Tienda</a>
      {hasCategories && <a href="#categorias">Categorías</a>}
      {hasBrands && <a href="#marcas">Marcas</a>}
      <a href="#referencias">Referencias</a>
      {contactHref && <a href={contactHref}>Contacto</a>}
    </nav>
  );
}
