import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./storefront.module.css";

export const metadata: Metadata = {
  title: "Agrocamiones | Repuestos para maquinaria agrícola",
  description: "Explora el catálogo de repuestos para maquinaria agrícola de Agrocamiones.",
};

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.storefront} id="inicio">
      {children}
      <footer className={styles.footer} id="contacto">
        <strong>Agrocamiones</strong>
        <Link href="/">Volver al inicio</Link>
      </footer>
    </div>
  );
}
