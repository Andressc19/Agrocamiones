"use client";

import { useId, type ReactNode } from "react";
import { Search } from "lucide-react";
import { FieldHelp } from "./field-help";
import styles from "./data-table.module.css";

export function DataTable({ children, label, searchLabel, placeholder, searchHelp, query, onQueryChange, count, countLabel, emptyTitle, emptyDescription }: {
  children: ReactNode; label: string; searchLabel: string; placeholder: string; searchHelp: string;
  query: string; onQueryChange(value: string): void; count: number; countLabel: string; emptyTitle: string; emptyDescription: string;
}) {
  const id = useId();
  return <section className={styles.root} aria-label={label}>
    <div className={styles.toolbar}>
      <label className={styles.search}><span>{searchLabel} <FieldHelp id={id} label={searchLabel.toLowerCase()} placement="start">{searchHelp}</FieldHelp></span><div><Search aria-hidden="true" /><input type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder={placeholder} /></div></label>
      <span aria-live="polite">{count} {countLabel}</span>
    </div>
    <div className={styles.scroll} tabIndex={0} role="region" aria-label={`${label}, tabla desplazable horizontalmente`}>{children}</div>
    {!count && <div className={styles.empty}><Search aria-hidden="true" /><h2>{emptyTitle}</h2><p>{emptyDescription}</p></div>}
  </section>;
}
