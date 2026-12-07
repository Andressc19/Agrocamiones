import styles from "./section-loading.module.css";

/** Indicador accesible y reutilizable para cargas de secciones administrativas. */
export function SectionLoading({ label, variant = "content" }: { label: string; variant?: "content" | "form" | "catalog" }) {
  return (
    <div className={`${styles.loading} ${styles[variant]}`} role="status" aria-label={`Cargando ${label}`}>
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>Cargando {label}…</span>
      <span className={styles.skeleton} aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}
