import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./pagination.module.css";

/** Navega por páginas numeradas, conservando extremos y páginas cercanas a la actual. */
export function Pagination({ page, pageCount, hrefForPage, label = "Paginación" }: { page: number; pageCount: number; hrefForPage(page: number): string; label?: string }) {
  if (pageCount <= 1) return null;
  const visible = new Set([1, pageCount]);
  if (pageCount <= 7) {
    for (let number = 1; number <= pageCount; number++) visible.add(number);
  } else {
    const start = Math.max(2, Math.min(page - 1, pageCount - 4));
    const end = Math.min(pageCount - 1, Math.max(page + 1, 5));
    for (let number = start; number <= end; number++) visible.add(number);
  }
  const pages = [...visible].sort((a, b) => a - b);
  return <nav className={styles.pagination} aria-label={label}>
    {page > 1 ? <Link href={hrefForPage(page - 1)} aria-label="Página anterior"><ChevronLeft aria-hidden="true" /></Link> : <span className={styles.disabled} aria-disabled="true" aria-label="Página anterior"><ChevronLeft aria-hidden="true" /></span>}
    {pages.map((number, index) => <span className={styles.item} key={number}>
      {index > 0 && number - pages[index - 1] > 1 && <span className={styles.ellipsis} aria-hidden="true">…</span>}
      <Link href={hrefForPage(number)} aria-label={`Página ${number}`} aria-current={number === page ? "page" : undefined}>{number}</Link>
    </span>)}
    {page < pageCount ? <Link href={hrefForPage(page + 1)} aria-label="Página siguiente"><ChevronRight aria-hidden="true" /></Link> : <span className={styles.disabled} aria-disabled="true" aria-label="Página siguiente"><ChevronRight aria-hidden="true" /></span>}
  </nav>;
}
