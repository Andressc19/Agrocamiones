import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicCatalog } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import { StoreQuote } from "../components/templates/store-quote";
import { StoreLoading } from "../components/templates/store-loading";

export const metadata: Metadata = {
  title: "Mi cotización | Agrocamiones",
  description: "Revisa tus repuestos y solicita ayuda para identificar una pieza antes de cotizar.",
};

type QuotePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function QuoteContent({ searchParams }: QuotePageProps) {
  await connection();
  const [params, catalog] = await Promise.all([searchParams, getPublicCatalog(parsePublicCatalogFilters({}))]);
  const needsIdentification = Object.hasOwn(params, "identificar");

  return (
    <StoreQuote
      key={needsIdentification ? "identification" : "quote"}
      initialIdentification={needsIdentification}
      categories={catalog.categories}
      brands={catalog.brands}
    />
  );
}

export default function QuotePage(props: QuotePageProps) {
  return (
    <Suspense fallback={<StoreLoading currentPage="quote" />}>
      <QuoteContent {...props} />
    </Suspense>
  );
}
