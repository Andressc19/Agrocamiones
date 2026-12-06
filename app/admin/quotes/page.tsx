import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { QuoteTableRow } from "./quote-table-row";
import { formatMoney } from "@/lib/quotes/money";
import { listQuotes } from "@/lib/quotes/queries";
import { formatQuoteNumber, isQuoteOpen, QUOTE_STATUS_LABELS } from "@/lib/quotes/status";

export default function QuotesPage() {
  return (
    <main className="admin-page-content quotes-page">
      <header className="quotes-header">
        <div>
          <h1>Cotizaciones</h1>
          <p>Arma una cotización, envíale el link al cliente por WhatsApp y mira si la aceptó.</p>
        </div>
        <Link href="/admin/quotes/new" className="primary-button"><Plus aria-hidden="true" /> Nueva cotización</Link>
      </header>
      <Suspense fallback={<div className="panel product-form-loading" aria-label="Cargando cotizaciones"><span /><span /><span /></div>}>
        <QuotesTable />
      </Suspense>
    </main>
  );
}

async function QuotesTable() {
  const quotes = await listQuotes();
  if (!quotes.length) return <div className="panel quotes-empty">Todavía no hay cotizaciones. Crea la primera con “Nueva cotización”.</div>;

  return (
    <div className="panel quotes-table-wrap">
      <table className="quotes-table">
        <thead>
          <tr><th>Número</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Válida hasta</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {quotes.map((quote) => {
            const expired = quote.status === "pending" && !isQuoteOpen(quote);
            return (
              <QuoteTableRow key={quote.id} href={`/admin/quotes/${quote.id}`}>
                <td><Link href={`/admin/quotes/${quote.id}`}>{formatQuoteNumber(quote.number)}</Link></td>
                <td>{quote.customerName}</td>
                <td>{formatMoney(quote.total, quote.currency)}</td>
                <td><span className={`quote-status is-${expired ? "expired" : quote.status}`}>{expired ? "Vencida" : QUOTE_STATUS_LABELS[quote.status]}</span></td>
                <td>{quote.validUntil.toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}</td>
                <td><Link href={`/admin/quotes/${quote.id}`} aria-label={`Ver cotización ${formatQuoteNumber(quote.number)}`}>Ver cotización</Link></td>
              </QuoteTableRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
