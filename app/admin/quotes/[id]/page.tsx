import { Suspense } from "react";
import { PermissionGate } from "@/components/layout/admin-access";
import { absoluteAppUrl } from "@/lib/utils/app-url";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatMoney } from "@/lib/quotes/money";
import { getQuoteById } from "@/lib/quotes/queries";
import { formatQuoteNumber, isQuoteOpen, QUOTE_STATUS_LABELS } from "@/lib/quotes/status";
import { buildWhatsAppUrl } from "@/lib/quotes/whatsapp";
import { RejectQuoteForm } from "../reject-quote-form";
import { ShareQuoteBox } from "../share-quote-box";

type QuoteDetailPageProps = { params: Promise<{ id: string }> };

export default function QuoteDetailPage({ params }: QuoteDetailPageProps) {
  return (
    <main className="admin-page-content quotes-page">
      <Suspense fallback={<div className="panel product-form-loading" aria-label="Cargando cotización"><span /><span /><span /></div>}>
        <QuoteDetail params={params} />
      </Suspense>
    </main>
  );
}

const dateFormat: Intl.DateTimeFormatOptions = { timeZone: "America/Bogota", dateStyle: "medium" };

async function QuoteDetail({ params }: QuoteDetailPageProps) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const quote = await getQuoteById(id);
  if (!quote) notFound();

  const open = isQuoteOpen(quote);
  const expired = quote.status === "pending" && !open;
  const number = formatQuoteNumber(quote.number);
  const total = formatMoney(quote.total, quote.currency);

  const publicUrl = absoluteAppUrl(`/cotizacion/${quote.publicToken}`);
  const message = `Hola ${quote.customerName}, te comparto la cotización ${number} de Agrocamiones por ${total}. Puedes verla y aceptarla aquí: ${publicUrl}`;

  return (
    <>
      <header className="quotes-header">
        <div>
          <h1>{number}</h1>
          <p>
            <span className={`quote-status is-${expired ? "expired" : quote.status}`}>{expired ? "Vencida" : QUOTE_STATUS_LABELS[quote.status]}</span>
            {" "}· Válida hasta el {quote.validUntil.toLocaleDateString("es-CO", dateFormat)}
          </p>
        </div>
        <Link href="/admin/quotes" className="secondary-button">Volver a cotizaciones</Link>
      </header>

      {open && <ShareQuoteBox publicUrl={publicUrl} whatsappUrl={buildWhatsAppUrl(quote.customerPhone, message)} />}
      {expired && <p className="panel quote-notice">Esta cotización venció y el cliente ya no puede aceptarla.</p>}
      {quote.status === "accepted" && (
        <p className="panel quote-notice is-accepted">
          {quote.decisionSource === "customer" ? "El cliente la aceptó desde su link" : "Se marcó como aceptada"} el {quote.decidedAt?.toLocaleDateString("es-CO", dateFormat)}.
        </p>
      )}
      {quote.status === "rejected" && (
        <p className="panel quote-notice is-rejected">
          Rechazada el {quote.decidedAt?.toLocaleDateString("es-CO", dateFormat)}.{quote.rejectionReason ? ` Motivo: ${quote.rejectionReason}` : ""}
        </p>
      )}

      <section className="panel quote-detail">
        <h2>Cliente</h2>
        <dl className="quote-detail-grid">
          <div><dt>Nombre</dt><dd>{quote.customerName}</dd></div>
          <div><dt>Celular</dt><dd>{quote.customerPhone ?? "—"}</dd></div>
          <div><dt>Documento</dt><dd>{quote.customerDocument ?? "—"}</dd></div>
          <div><dt>Correo</dt><dd>{quote.customerEmail ?? "—"}</dd></div>
        </dl>

        <h2>Productos</h2>
        <div className="quote-table-scroll">
          <table className="quote-items-table is-readonly">
            <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Total</th></tr></thead>
            <tbody>
              {quote.items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.productSku}</strong><span className="quote-item-name">{item.productName}</span></td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(item.unitPrice, quote.currency)}</td>
                  <td className="quote-item-total">{formatMoney(item.lineTotal, quote.currency)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={3}>Total</td><td className="quote-item-total">{total}</td></tr></tfoot>
          </table>
        </div>
        {quote.notes && <p className="quote-notes"><strong>Notas:</strong> {quote.notes}</p>}
      </section>

      {quote.status === "pending" && <PermissionGate permission="cotizaciones.editar"><RejectQuoteForm quoteId={quote.id} /></PermissionGate>}
    </>
  );
}
