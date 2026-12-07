import { requirePermission } from "@/lib/users/access";
import { Suspense } from "react";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { notFound, redirect } from "next/navigation";
import { getQuoteById, getQuoteFormOptions } from "@/lib/quotes/queries";
import { formatQuoteNumber } from "@/lib/quotes/status";
import { QuoteForm, type EditableQuote } from "../../quote-form";

type EditQuotePageProps = { params: Promise<{ id: string }> };

export default function EditQuotePage({ params }: EditQuotePageProps) {
  return (
    <main className="admin-page-content quotes-page">
      <Suspense fallback={<SectionLoading label="formulario de cotización" variant="form" />}>
        <EditQuoteContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditQuoteContent({ params }: EditQuotePageProps) {
  await requirePermission("cotizaciones.editar");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [quote, options] = await Promise.all([getQuoteById(id), getQuoteFormOptions()]);
  if (!quote) notFound();
  // Solo se editan las pendientes; si ya se decidió, se vuelve al detalle.
  if (quote.status !== "pending") redirect(`/admin/quotes/${quote.id}`);

  const editable: EditableQuote = {
    id: quote.id,
    customerName: quote.customerName,
    customerDocument: quote.customerDocument,
    customerEmail: quote.customerEmail,
    customerPhone: quote.customerPhone,
    currency: quote.currency,
    validUntil: quote.validUntil.toLocaleDateString("en-CA", { timeZone: "America/Bogota" }),
    notes: quote.notes,
    items: quote.items.map((item) => ({
      // Si el producto se borró, la línea queda sin id y el servidor pedirá quitarla.
      productId: item.productId ?? "",
      sku: item.productSku,
      name: item.productName,
      quantity: String(item.quantity),
      unitPrice: item.unitPrice.replace(/\.00$/, ""),
    })),
  };

  return (
    <>
      <header className="quotes-header">
        <div>
          <h1>Editar {formatQuoteNumber(quote.number)}</h1>
          <p>Actualiza los datos o productos y vuelve a compartir la cotización.</p>
        </div>
      </header>
      <QuoteForm key={quote.id} products={options.products} currencies={options.currencies} defaultValidUntil={editable.validUntil} quote={editable} />
    </>
  );
}
