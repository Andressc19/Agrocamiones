import Link from "next/link";
import { Check, LayoutGrid } from "lucide-react";
import { getCategoryIcon } from "@/lib/catalog/category-icons";
import styles from "@/app/(tienda)/components/catalog-geist.module.css";

export function CatalogCategoryNavigation({ categories, selected, hrefForCategory, showIntro = true }: {
  categories: { id: string; name: string; icon?: string | null }[];
  showIntro?: boolean;
  selected: string;
  hrefForCategory(categoryId: string): string;
}) {
  const options = [{ id: "", name: "Todos los productos", icon: LayoutGrid }, ...categories.map((category) => ({ ...category, icon: getCategoryIcon(category.icon) }))];

  return (
    <section className={styles.categorySection} aria-label="Categorías de productos">
      {showIntro ? <div className={styles.categoryIntro}>
        <span className={styles.eyebrow}>CATÁLOGO AGROCAMIONES</span>
        <h1 id="catalog-title">Productos</h1>
        <p>Repuestos e insumos para tu maquinaria.</p>
      </div> : <div aria-hidden="true" />}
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
