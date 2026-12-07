"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PRODUCT_VISIBILITY_FILTER as VISIBILITY, type ProductCatalogFilters } from "@/lib/catalog/filters";
import { buildProductFacetHref } from "@/lib/catalog/urls";
import { FieldHelp } from "./field-help";
import catalog from "@/app/(tienda)/components/catalog-geist.module.css";
import styles from "./product-browser.module.css";

/** Filtra la publicación con casillas independientes conservando búsqueda y categoría. */
export function ProductVisibility({ filters }: { filters: ProductCatalogFilters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = [
    { value: VISIBILITY.published, label: "Visible para clientes" },
    { value: VISIBILITY.draft, label: "No publicado" },
  ];
  const selected = options.filter((option) => filters.publication === VISIBILITY.all || filters.publication === option.value).map((option) => option.value);

  return <fieldset className={`${catalog.filterGroup} ${styles.visibility}`} disabled={pending} aria-busy={pending}>
    <legend>Visibilidad <FieldHelp id="admin-visibility" label="visibilidad" placement="start">Selecciona los estados de publicación que quieres consultar.</FieldHelp></legend>
    {options.map((option) => <label className={`${catalog.filterOption} ${selected.includes(option.value) ? styles.visibilitySelected : ""}`} key={option.value}>
      <input type="checkbox" checked={selected.includes(option.value)} onChange={(event) => {
        const next = event.currentTarget.checked ? [...selected, option.value] : selected.filter((value) => value !== option.value);
        const publication = next.length === 2 ? VISIBILITY.all : next[0] ?? VISIBILITY.none;
        startTransition(() => router.push(buildProductFacetHref(filters, { publication }), { scroll: false }));
      }} />
      <span>{option.label}</span>
    </label>)}
  </fieldset>;
}
