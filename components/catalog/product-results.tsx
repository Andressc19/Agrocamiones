"use client";

import { useState, type ReactNode } from "react";
import { CatalogViewSwitch, type CatalogView } from "./view-switch";
import styles from "@/app/(tienda)/components/catalog-geist.module.css";

/** Cambia la distribución sin volver a consultar ni sustituir las tarjetas del servidor. */
export function ProductResults({ title, actions, hasProducts, children }: { title: ReactNode; actions?: ReactNode; hasProducts: boolean; children: ReactNode }) {
  const [view, setView] = useState<CatalogView>("grid");
  return <>
    <div className={styles.toolbar}>
      {title}
      <div className={styles.toolbarActions}>{actions}<CatalogViewSwitch view={view} onChange={setView} /></div>
    </div>
    {hasProducts ? <ul className={`${styles.productGrid} ${view === "list" ? styles.listView : ""}`}>{children}</ul> : children}
  </>;
}
