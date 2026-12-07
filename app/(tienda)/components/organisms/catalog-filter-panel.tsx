import { ArrowUpRight, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/geist/button";
import styles from "../catalog-geist.module.css";

type Category = { id: string; name: string; count?: number };

export function CatalogFilterPanel({ categories, selected, onSelect, onClose, total, brands = [], brand = "", onBrandChange, showCategories = true, search, selectedBrands = [], onBrandsChange }: { categories: Category[]; selected: string; onSelect(value: string): void; onClose(): void; total?: number; brands?: { id: string; name: string }[]; brand?: string; onBrandChange?(value: string): void; showCategories?: boolean; search?: ReactNode; selectedBrands?: string[]; onBrandsChange?(value: string[]): void }) {
  return (
    <>
      <div className={styles.filterHeading}><h2><SlidersHorizontal aria-hidden="true" /> Filtros</h2><Button variant="tertiary" compact onClick={onClose} className={styles.mobileOnly} aria-label="Cerrar filtros"><X aria-hidden="true" /></Button></div>
      {search}
      {showCategories && <fieldset className={styles.filterGroup}>
        <legend>Categorías <ChevronDown aria-hidden="true" /></legend>
        <label className={`${styles.filterOption} ${!selected ? styles.filterSelected : ""}`}><input type="radio" name="catalog-category" checked={!selected} onChange={() => onSelect("")} /><span>Todos los repuestos</span>{total !== undefined && <small>{total.toString().padStart(2, "0")}</small>}</label>
        {categories.map((category) => <label className={`${styles.filterOption} ${selected === category.id ? styles.filterSelected : ""}`} key={category.id}><input type="radio" name="catalog-category" checked={selected === category.id} onChange={() => onSelect(category.id)} /><span>{category.name}</span>{category.count !== undefined && <small>{category.count.toString().padStart(2, "0")}</small>}</label>)}
      </fieldset>}
      {showCategories && selected && <Button variant="tertiary" compact onClick={() => onSelect("")}>Limpiar categoría <X aria-hidden="true" /></Button>}
      {brands.length > 0 && onBrandsChange ? <fieldset className={styles.filterGroup}>
        <legend>Marcas</legend>
        {brands.map((item) => <label key={item.id} className={`${styles.filterOption} ${selectedBrands.includes(item.id) ? styles.filterSelected : ""}`}><input type="checkbox" checked={selectedBrands.includes(item.id)} onChange={(event) => onBrandsChange(event.currentTarget.checked ? [...selectedBrands, item.id] : selectedBrands.filter((id) => id !== item.id))} /><span>{item.name}</span></label>)}
        {selectedBrands.length > 0 && <Button variant="tertiary" compact onClick={() => onBrandsChange([])}>Limpiar marcas <X aria-hidden="true" /></Button>}
      </fieldset> : brands.length > 0 && onBrandChange && <label className={styles.brandField}>Marca<select value={brand} onChange={(event) => onBrandChange(event.target.value)}><option value="">Todas las marcas</option>{brands.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>}

      <div className={styles.filterHelp}>
        <span className={styles.helpEyebrow}>TE ASESORAMOS</span>
        <h3>¿No encuentras<br />la referencia?</h3>
        <p>Una foto de la pieza puede ser el punto de partida.</p>
        <ButtonLink href="/cotizacion?identificar" variant="tertiary" compact>Identificar mi repuesto <ArrowUpRight aria-hidden="true" /></ButtonLink>
      </div>
      <p className={styles.sideNote}>Las referencias se validan al preparar tu cotización.</p>
    </>
  );
}
