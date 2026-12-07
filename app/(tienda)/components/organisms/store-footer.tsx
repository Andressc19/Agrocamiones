import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "../store-footer.module.css";

export function StoreFooter() {
  return (
    <footer className={styles.footer} id="contacto">
      <div className={styles.main}>
        <div className={styles.brand}><Link href="/">Agrocamiones<span aria-hidden="true">.</span></Link><p>Productos y asesoría para que tu maquinaria siga trabajando.</p><span className={styles.tagline}>Repuestos. Asesoría. Soluciones.</span></div>
        <nav aria-label="Explorar"><h2>Explorar</h2><Link href="/">Inicio</Link><Link href="/tienda">Productos</Link><Link href="/cotizacion">Mi cotización</Link></nav>
        <nav aria-label="Ayuda para cotizar"><h2>Te acompañamos</h2><Link href="/#referencias">Cómo cotizar</Link><Link href="/cotizacion?identificar">Identificar una pieza <ArrowUpRight aria-hidden="true" /></Link><p>Comparte una referencia o fotos de lo que necesitas.</p></nav>
      </div>
      <div className={styles.bottom}><span>Agrocamiones</span><span>Tu maquinaria. Nuestra especialidad.</span><Link href="/admin">Administración <ArrowUpRight aria-hidden="true" /></Link></div>
    </footer>
  );
}
