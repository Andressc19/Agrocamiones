import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatMoney } from "@/lib/quotes/money";
import { getQuoteByToken } from "@/lib/quotes/queries";
import { formatQuoteNumber, isQuoteOpen } from "@/lib/quotes/status";
import { AcceptQuoteButton } from "./accept-quote-button";

// Que Google y otros buscadores no indexen ni sigan estos links: los precios son solo para el cliente.
export const metadata: Metadata = {
  title: "Cotización · Agrocamiones",
  robots: { index: false, follow: false, nocache: true },
};

type PublicQuotePageProps = { params: Promise<{ token: string }> };

export default function PublicQuotePage({ params }: PublicQuotePageProps) {
  return (
    <main className="public-quote">
      <Suspense fallback={<div className="public-quote-card">Cargando cotización…</div>}>
        <PublicQuote params={params} />
      </Suspense>
    </main>
  );
}

const dateFormat: Intl.DateTimeFormatOptions = { timeZone: "America/Bogota", dateStyle: "long" };

async function PublicQuote({ params }: PublicQuotePageProps) {
  const { token } = await params;
  const quote = await getQuoteByToken(token);
  if (!quote) notFound();

  const number = formatQuoteNumber(quote.number);
  const expired = quote.status === "pending" && !isQuoteOpen(quote);

  // Vencida: no se muestran los precios.
  if (expired) {
    return (
      <div className="public-quote-card">
        <p className="public-quote-brand">agro<span>camiones</span></p>
        <h1>Cotización {number}</h1>
        <p className="public-quote-message">Esta cotización venció el {quote.validUntil.toLocaleDateString("es-CO", dateFormat)}. Escríbenos para pedir una nueva.</p>
      </div>
    );
  }

  return (
    <div className="public-quote-card">
      <p className="public-quote-brand">agro<span>camiones</span></p>
      <h1>Cotización {number}</h1>
      <p className="public-quote-meta">Para {quote.customerName} · Válida hasta el {quote.validUntil.toLocaleDateString("es-CO", dateFormat)}</p>

      <div className="quote-table-scroll">
        <table className="quote-items-table is-readonly">
          <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Total</th></tr></thead>
          <tbody>
            {quote.items.map((item, index) => (
              <tr key={`${item.productSku}-${index}`}>
                <td><strong>{item.productSku}</strong><span className="quote-item-name">{item.productName}</span></td>
                <td>{item.quantity}</td>
                <td>{formatMoney(item.unitPrice, quote.currency)}</td>
                <td className="quote-item-total">{formatMoney(item.lineTotal, quote.currency)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3}>Total</td><td className="quote-item-total">{formatMoney(quote.total, quote.currency)}</td></tr></tfoot>
        </table>
      </div>
      {quote.notes && <p className="quote-notes">{quote.notes}</p>}

      {quote.status === "pending" && <AcceptQuoteButton token={token} />}
      {quote.status === "accepted" && <p className="public-quote-message is-accepted">Aceptaste esta cotización el {quote.decidedAt?.toLocaleDateString("es-CO", dateFormat)}. Pronto te contactaremos.</p>}
      {quote.status === "rejected" && <p className="public-quote-message">Esta cotización ya no está disponible. Escríbenos si quieres una nueva.</p>}
    </div>
  );
}
