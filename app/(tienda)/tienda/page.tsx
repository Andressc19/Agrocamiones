import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import CatalogProposal from "../design-system/catalogo-propuesto/catalog-proposal";
import { getPublicCatalog } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";

export const metadata: Metadata = {
  title: "Tienda de repuestos | Agrocamiones",
  description: "Encuentra repuestos agrícolas por categoría, marca, SKU o referencia.",
};

type StorePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function CatalogContent({ searchParams }: StorePageProps) {
  await connection();
  const filters = parsePublicCatalogFilters(await searchParams);
  const catalog = await getPublicCatalog(filters);

  return (
    <CatalogProposal
      isCatalog
      liveMode
      initialQuery={filters.query}
      initialCategory={filters.categoryId}
      initialBrand={filters.brandId}
      page={filters.page}
      hasNextPage={catalog.hasNextPage}
      products={catalog.products}
      categories={catalog.categories}
      brands={catalog.brands}
    />
  );
}

export default function StorePage(props: StorePageProps) {
  return (
    <Suspense fallback={<p role="status">Cargando catálogo…</p>}>
      <CatalogContent {...props} />
    </Suspense>
  );
}
