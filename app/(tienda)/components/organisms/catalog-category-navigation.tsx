import Link from "next/link";
import { Check, CircleDot, Cog, Disc3, Droplets, Filter, LayoutGrid, Package, Wrench, Zap, type LucideIcon } from "lucide-react";
import styles from "../catalog-geist.module.css";

const categoryIcons: Record<string, LucideIcon> = {
  filtros: Filter,
  filtro: Filter,
  llantas: CircleDot,
  neumaticos: CircleDot,
  frenos: Disc3,
  motor: Cog,
  motores: Cog,
  transmision: Cog,
  electrico: Zap,
  lubricantes: Droplets,
  suspension: Wrench,
  herramientas: Wrench,
};

function categoryIcon(name: string) {
  const normalized = name.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("es");
  return categoryIcons[normalized] ?? Package;
}

export function CatalogCategoryNavigation({ categories, selected, hrefForCategory }: {
  categories: { id: string; name: string }[];
  selected: string;
  hrefForCategory(categoryId: string): string;
}) {
  const options = [{ id: "", name: "Todos los productos", icon: LayoutGrid }, ...categories.map((category) => ({ ...category, icon: categoryIcon(category.name) }))];

  return (
    <section className={styles.categorySection} aria-labelledby="catalog-title">
      <div className={styles.categoryIntro}>
        <span className={styles.eyebrow}>CATÁLOGO AGROCAMIONES</span>
        <h1 id="catalog-title">Productos</h1>
        <p>Repuestos e insumos para tu maquinaria.</p>
      </div>
      <nav className={styles.categoryNavigation} aria-label="Filtrar por categoría">
        <ul className={styles.categoryRail}>
          {options.map(({ id, name, icon: Icon }) => (
            <li key={id}>
              <Link href={hrefForCategory(id)} scroll={false} aria-current={selected === id ? "true" : undefined} className={styles.categoryLink}>
                <span className={styles.categoryIcon}><Icon aria-hidden="true" />{selected === id && <Check className={styles.categoryCheck} aria-hidden="true" />}</span>
                <span>{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
