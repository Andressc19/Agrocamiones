import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";
import { StoreActionLink } from "../components/atoms/store-action-link";
import { StoreIconButton } from "../components/atoms/store-icon-button";
import { StoreSearch } from "../components/molecules/store-search";
import { StoreNavigation } from "../components/molecules/store-navigation";
import { StorefrontHeader } from "../components/organisms/storefront-header";
import styles from "./design-system.module.css";

const brandTokens = [
  { name: "Azul Agrocamiones", token: "--store-blue" },
  { name: "Verde búsqueda", token: "--store-green" },
  { name: "Amarillo activo", token: "--store-yellow" },
  { name: "Texto principal", token: "--store-ink" },
  { name: "Borde suave", token: "--store-line" },
];

/** Muestra las piezas visuales actuales de la tienda antes de extenderlas al catálogo. */
export default function StoreDesignSystemPage() {
  return (
    <>
      <StorefrontHeader query="" hasCategories hasBrands contactHref="#contacto" />
      <main className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>AGROCAMIONES · CATÁLOGO PÚBLICO</p>
          <h1>Sistema de diseño</h1>
          <p>Vista previa de las piezas de interfaz que componen la tienda.</p>
          <Link className={styles.backLink} href="/">Volver al catálogo</Link>
          <Link className={styles.backLink} href="/design-system/catalogo-propuesto">Revisar propuesta de catálogo →</Link>
          <Link className={styles.backLink} href="/design-system/tienda-geist">Revisar propuesta de tienda con Geist →</Link>
        </header>

        <section className={styles.section} aria-labelledby="tokens-title">
          <div className={styles.sectionTitle}><span>Fundamentos</span><h2 id="tokens-title">Tokens de marca</h2></div>
          <div className={styles.tokenGrid}>
            {brandTokens.map((token) => (
              <article className={styles.token} key={token.token}>
                <span className={styles.swatch} style={{ backgroundColor: `var(${token.token})` }} />
                <strong>{token.name}</strong>
                <code>var({token.token})</code>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="atoms-title">
          <div className={styles.sectionTitle}><span>Atomic Design · nivel 1</span><h2 id="atoms-title">Átomos</h2></div>
          <div className={styles.exampleGrid}>
            <article className={styles.example}>
              <h3>Enlace de acción</h3>
              <p>Acción principal sobre fondo claro.</p>
              <StoreActionLink href="/#productos">Explorar repuestos <ArrowRight aria-hidden="true" /></StoreActionLink>
            </article>
            <article className={styles.example}>
              <h3>Botón de icono</h3>
              <p>Acción compacta con nombre accesible.</p>
              <StoreIconButton type="button" aria-label="Buscar repuestos"><Search aria-hidden="true" /></StoreIconButton>
            </article>
          </div>
        </section>

        <section className={styles.section} id="referencias" aria-labelledby="molecules-title">
          <div className={styles.sectionTitle}><span>Atomic Design · nivel 2</span><h2 id="molecules-title">Moléculas</h2></div>
          <article className={`${styles.example} ${styles.searchExample}`}>
            <h3>Búsqueda de repuestos</h3>
            <p>Busca por nombre, marca, SKU o referencia.</p>
            <StoreSearch query="" />
          </article>
          <article className={styles.example} id="contacto">
            <h3>Enlaces de navegación</h3>
            <p>Secciones principales y acceso a referencias/contacto.</p>
            <div className={styles.navPreview}>
              <StoreNavigation hasCategories hasBrands contactHref="#contacto" />
            </div>
          </article>
        </section>

        <section className={styles.section} aria-labelledby="organisms-title">
          <div className={styles.sectionTitle}><span>Atomic Design · nivel 3</span><h2 id="organisms-title">Organismos</h2></div>
          <article className={styles.example}>
            <h3>Navbar completo</h3>
            <p>Identidad, búsqueda y navegación reunidas en la cabecera real de la tienda.</p>
            <div className={styles.headerPreview}>
              <StorefrontHeader query="" hasCategories hasBrands contactHref="#contacto" />
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
