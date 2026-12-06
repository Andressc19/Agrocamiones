import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicCatalog } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import { StoreShell } from "./components/templates/store-shell";
import { StoreHomeContent } from "./components/organisms/store-home-content";

type StorefrontPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function PublishedStorefront({ searchParams }: StorefrontPageProps) {
  await connection();
  const filters = parsePublicCatalogFilters(await searchParams);
  const catalog = await getPublicCatalog(filters);
  return <StoreShell currentPage="home" categories={catalog.categories} brands={catalog.brands}><StoreHomeContent /></StoreShell>;
}

export default function StorefrontHome(props: StorefrontPageProps) {
  return (
    <Suspense fallback={<StoreShell currentPage="home" categories={[]} brands={[]}><StoreHomeContent /></StoreShell>}>
      <PublishedStorefront {...props} />
    </Suspense>
  );
}
