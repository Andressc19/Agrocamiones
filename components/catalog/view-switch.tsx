"use client";

import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/geist/button";
import styles from "@/app/(tienda)/components/catalog-geist.module.css";

export type CatalogView = "grid" | "list";

/** Alterna la presentación de productos con el mismo control en tienda y administración. */
export function CatalogViewSwitch({ view, onChange }: { view: CatalogView; onChange(view: CatalogView): void }) {
  return <div className={styles.viewSwitch} role="group" aria-label="Vista de los resultados">
    <Button variant="tertiary" compact aria-label="Ver cuadrícula" aria-pressed={view === "grid"} onClick={() => onChange("grid")}><LayoutGrid aria-hidden="true" /></Button>
    <Button variant="tertiary" compact aria-label="Ver lista" aria-pressed={view === "list"} onClick={() => onChange("list")}><List aria-hidden="true" /></Button>
  </div>;
}
