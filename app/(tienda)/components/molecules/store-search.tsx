import { Search } from "lucide-react";
import styles from "../../storefront.module.css";
import { StoreIconButton } from "../atoms/store-icon-button";

type StoreSearchProps = { query: string };

/** Búsqueda pública de repuestos por nombre, marca o referencia. */
export function StoreSearch({ query }: StoreSearchProps) {
  return (
    <form className={styles.search} role="search" action="/#productos">
      <Search aria-hidden="true" className={styles.searchIcon} />
      <input aria-label="Buscar por repuesto, marca, SKU o referencia" type="search" name="q" defaultValue={query} maxLength={100} placeholder="¿Qué repuesto o referencia buscas?" />
      <StoreIconButton type="submit" className={styles.searchButton} aria-label="Buscar repuestos">
        <span>Buscar</span>
        <Search aria-hidden="true" />
      </StoreIconButton>
    </form>
  );
}
