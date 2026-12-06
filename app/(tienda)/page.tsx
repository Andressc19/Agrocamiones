import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicCatalog } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import CatalogProposal from "./design-system/catalogo-propuesto/catalog-proposal";

type StorefrontPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function PublishedStorefront({ searchParams }: StorefrontPageProps) {
  await connection();
  const filters = parsePublicCatalogFilters(await searchParams);
  const catalog = await getPublicCatalog(filters);
  return <CatalogProposal liveMode products={catalog.products} categories={catalog.categories} brands={catalog.brands} />;
}

export default function StorefrontHome(props: StorefrontPageProps) {
  return (
    <Suspense fallback={<p role="status">Cargando inicio…</p>}>
      <PublishedStorefront {...props} />
    </Suspense>
  );
}
