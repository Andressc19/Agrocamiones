import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "../catalog-geist.module.css";

export function StoreFooter() {
  return (
    <footer className={`${styles.frame} ${styles.footer}`} id="contacto">
      <strong>Agrocamiones<span>Repuestos. Asesoría. Soluciones.</span></strong>
      <div><Link href="/">Inicio</Link><Link href="/tienda">Tienda</Link><Link href="/#referencias">Cómo cotizar</Link><Link href="/cotizacion?identificar">Ayuda con una pieza <ArrowUpRight aria-hidden="true" /></Link></div>
    </footer>
  );
}
