import Image from "next/image";
import { ArrowRight, Package } from "lucide-react";
import Link from "next/link";
import type { getPublicCatalog } from "@/lib/catalog/public-queries";
import { publicCatalogHref, type parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import { StoreActionLink } from "./components/atoms/store-action-link";
import { StorefrontHeader } from "./components/organisms/storefront-header";
import styles from "./storefront.module.css";

const categoryImages = new Map([
  ["motor", "motor"],
  ["motores", "motor"],
  ["frenos", "frenos"],
  ["filtros", "filtros"],
  ["suspension", "suspension"],
  ["transmision", "transmision"],
  ["electrico", "electrico"],
  ["llantas", "llantas"],
  ["lubricantes", "lubricantes"],
]);

type StorefrontProps = Awaited<ReturnType<typeof getPublicCatalog>> & {
  filters: ReturnType<typeof parsePublicCatalogFilters>;
};

export default function Storefront({ products, categories, brands, hasNextPage, filters }: StorefrontProps) {
  const { query, categoryId, page } = filters;
  const categoryName = categories.find(({ id }) => id === categoryId)?.name;

  return (
    <>
      <StorefrontHeader query={query} hasCategories={categories.length > 0} hasBrands={brands.length > 0} />

      <main className={`${styles.frame} ${styles.content}`}>
        <section className={styles.hero} aria-labelledby="store-heading">
          <h1 id="store-heading">Repuestos agrícolas</h1>
          <p>Encuentra las piezas que tu maquinaria necesita.</p>
          <StoreActionLink href="#productos">
            Explorar repuestos <ArrowRight aria-hidden="true" />
          </StoreActionLink>
        </section>

        {categories.length > 0 && (
          <section id="categorias" className={styles.section} aria-labelledby="catalog-heading">
            <h2 id="catalog-heading">Categorías</h2>
            <ul className={styles.categories}>
              {categories.map(({ id, name }) => {
                const image = categoryImages.get(name.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, ""));
                return (
                  <li key={id}>
                    <Link className={styles.category} href={publicCatalogHref({ categoryId: id })} aria-current={id === categoryId ? "true" : undefined}>
                      <span className={styles.categoryPhoto}>
                        {image ? <Image src={`/tienda/${image}.webp`} alt="" fill sizes="(max-width: 900px) 120px, 12vw" /> : <Package aria-hidden="true" />}
                      </span>
                      <span className={styles.categoryLabel}>{name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section id="productos" className={styles.section} aria-labelledby="products-heading">
          <div className={styles.sectionHeading} id="referencias">
            <h2 id="products-heading">Repuestos</h2>
            {(categoryId || query || page > 1) && <Link href={publicCatalogHref()}>Ver todos</Link>}
          </div>
          {(categoryName || query) && <p className={styles.results}>{categoryName ? `Categoría: ${categoryName}` : `Resultados para «${query}»`}</p>}
          {products.length ? (
            <ul className={styles.products}>
              {products.map(({ id, name, sku, brand, reference }) => (
                <li className={styles.product} key={id}>
                  <span className={styles.productPhoto}><Package aria-hidden="true" /></span>
                  <strong>{name}</strong>
                  <span>{brand ? `${brand} · ` : ""}SKU {sku}</span>
                  {reference && <span className={styles.productReference}>Ref. {reference}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.results}>
              {categoryId || query || page > 1 ? "No encontramos repuestos para esta búsqueda." : "Aún no hay repuestos publicados."}
            </p>
          )}
          {(page > 1 || hasNextPage) && (
            <nav className={styles.pagination} aria-label="Páginas de repuestos">
              {page > 1 && <Link href={publicCatalogHref({ ...filters, page: page - 1 })}>Anterior</Link>}
              <span>Página {page}</span>
              {hasNextPage && <Link href={publicCatalogHref({ ...filters, page: page + 1 })}>Siguiente</Link>}
            </nav>
          )}
        </section>

        {brands.length > 0 && (
          <section id="marcas" className={styles.brands} aria-labelledby="brands-heading">
            <h2 id="brands-heading">Marcas del catálogo</h2>
            <ul>{brands.map(({ id, name }) => <li key={id}>{name}</li>)}</ul>
          </section>
        )}
      </main>
    </>
  );
}
