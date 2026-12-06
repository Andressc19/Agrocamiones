import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CatalogStore } from "../components/templates/catalog-store";
import { StoreLoading } from "../components/templates/store-loading";
import { getPublicCatalog } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";

export const metadata: Metadata = {
  title: "Productos | Agrocamiones",
  description: "Encuentra productos, repuestos e insumos para tractores, maquinaria y camiones.",
};

type StorePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function CatalogContent({ searchParams }: StorePageProps) {
  await connection();
  const filters = parsePublicCatalogFilters(await searchParams);
  const catalog = await getPublicCatalog(filters);

  return (
    <CatalogStore key={JSON.stringify(filters)} {...catalog} filters={filters} />
  );
}

export default function StorePage(props: StorePageProps) {
  return (
    <Suspense fallback={<StoreLoading currentPage="catalog" />}>
      <CatalogContent {...props} />
    </Suspense>
  );
}
