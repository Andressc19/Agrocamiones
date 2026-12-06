import { Suspense } from "react";
import { getQuoteFormOptions } from "@/lib/quotes/queries";
import { defaultQuoteValidUntil } from "@/lib/quotes/status";
import { QuoteForm } from "../quote-form";

export default function NewQuotePage() {
  return (
    <main className="admin-page-content quotes-page">
      <header className="quotes-header"><h1>Nueva cotización</h1></header>
      <Suspense fallback={<div className="panel product-form-loading" aria-label="Cargando formulario"><span /><span /><span /></div>}>
        <NewQuoteForm />
      </Suspense>
    </main>
  );
}

async function NewQuoteForm() {
  const options = await getQuoteFormOptions();
  return <QuoteForm products={options.products} currencies={options.currencies} defaultValidUntil={defaultQuoteValidUntil()} />;
}
