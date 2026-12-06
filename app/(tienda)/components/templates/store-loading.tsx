import { StoreShell } from "./store-shell";
import styles from "../catalog-geist.module.css";

export function StoreLoading({ currentPage }: { currentPage: "catalog" | "quote" }) {
  return (
    <StoreShell currentPage={currentPage} categories={[]} brands={[]}>
      <main id="contenido" className={styles.frame} aria-busy="true">
        <div className={styles.loadingHeading}><h1 role="status">{currentPage === "catalog" ? "Cargando catálogo…" : "Cargando cotización…"}</h1></div>
        <div className={styles.loadingGrid} aria-hidden="true"><div className={styles.loadingCard} /><div className={styles.loadingCard} /><div className={styles.loadingCard} /></div>
      </main>
    </StoreShell>
  );
}
