import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import CatalogProposal from "../catalog-proposal";

export const metadata: Metadata = {
  title: "Tienda de muestra | Agrocamiones",
  description: "Prototipo visual del catálogo de repuestos Agrocamiones.",
};

type DemoCatalogProps = {
  searchParams: Promise<{ q?: string | string[]; category?: string | string[]; brand?: string | string[] }>;
};

async function DemoCatalogContent({ searchParams }: DemoCatalogProps) {
  await connection();
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const category = Array.isArray(params.category) ? params.category[0] ?? "Todo" : params.category ?? "Todo";
  const brand = Array.isArray(params.brand) ? params.brand[0] ?? "Todas" : params.brand ?? "Todas";

  return <CatalogProposal isCatalog initialQuery={query} initialCategory={category} initialBrand={brand} />;
}

export default function CatalogProposalStorePage(props: DemoCatalogProps) {
  return (
    <Suspense fallback={<p role="status">Cargando catálogo de muestra…</p>}>
      <DemoCatalogContent {...props} />
    </Suspense>
  );
}
