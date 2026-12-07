import { requirePermission } from "@/lib/users/access";
import { Suspense } from "react";
import { getQuoteFormOptions } from "@/lib/quotes/queries";
import { defaultQuoteValidUntil } from "@/lib/quotes/status";
import { QuoteForm } from "../quote-form";

export default function NewQuotePage() {
  return (
    <main className="admin-page-content quotes-page">
      <header className="quotes-header">
        <div>
          <h1>Nueva cotización</h1>
          <p>Agrega los productos, define la vigencia y comparte la propuesta con tu cliente.</p>
        </div>
      </header>
      <Suspense fallback={<div className="panel product-form-loading" aria-label="Cargando formulario"><span /><span /><span /></div>}>
        <NewQuoteForm />
      </Suspense>
    </main>
  );
}

async function NewQuoteForm() {
  await requirePermission("cotizaciones.crear");
  const options = await getQuoteFormOptions();
  return <QuoteForm products={options.products} currencies={options.currencies} defaultValidUntil={defaultQuoteValidUntil()} />;
}
