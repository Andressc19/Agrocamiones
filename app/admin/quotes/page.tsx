import { Suspense } from "react";
import { PermissionGate } from "@/components/layout/admin-access";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listQuotes } from "@/lib/quotes/queries";
import { isQuoteOpen } from "@/lib/quotes/status";
import { QuotesDataTable } from "./quotes-table";
import { PageHeading } from "@/components/layout/page-heading";
import styles from "./quotes-table.module.css";

export default function QuotesPage() {
  return (
    <main className={`admin-page-content quotes-page ${styles.page}`}>
      <PageHeading title="Cotizaciones" description="Consulta las propuestas y el estado de cada cotización." action={<PermissionGate permission="cotizaciones.crear"><Link href="/admin/quotes/new"><Plus aria-hidden="true" />Nueva cotización</Link></PermissionGate>} />
      <Suspense fallback={<SectionLoading label="cotizaciones" />}>
        <QuotesTable />
      </Suspense>
    </main>
  );
}

async function QuotesTable() {
  const quotes = await listQuotes();
  return <QuotesDataTable quotes={quotes.map((quote) => ({ ...quote, expired: quote.status === "pending" && !isQuoteOpen(quote), validUntil: quote.validUntil.toISOString(), createdAt: quote.createdAt.toISOString() }))} />;
}
