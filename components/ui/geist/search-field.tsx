"use client";

import { Search, X } from "lucide-react";
import { useId } from "react";
import styles from "./geist.module.css";

export function SearchField({ value, onChange, label, placeholder }: { value: string; onChange(value: string): void; label: string; placeholder: string }) {
  const id = useId();
  return (
    <div className={styles.searchField}>
      <label className={styles.srOnly} htmlFor={id}>{label}</label>
      <Search aria-hidden="true" />
      <input id={id} type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} autoComplete="off" />
      {value && <button type="button" onClick={() => onChange("")} aria-label="Limpiar búsqueda"><X aria-hidden="true" /></button>}
    </div>
  );
}
