"use client";

import { useActionState } from "react";
import { rejectQuote } from "./actions";
import type { QuoteFormState } from "./types";

/** Formulario para que alguien del equipo marque la cotización como rechazada, con motivo opcional. */
export function RejectQuoteForm({ quoteId }: { quoteId: string }) {
  const [state, action, pending] = useActionState(rejectQuote, {} satisfies QuoteFormState);
  return (
    <details className="panel quote-reject">
      <summary>Marcar como rechazada</summary>
      <form action={action} className="quote-reject-form">
        <input type="hidden" name="quoteId" value={quoteId} />
        <label className="quote-field">
          <span>Motivo (opcional)</span>
          <textarea name="rejectionReason" rows={2} maxLength={1000} placeholder="Ej.: el cliente consiguió mejor precio." />
        </label>
        <button type="submit" className="secondary-button" disabled={pending}>{pending ? "Guardando…" : "Rechazar cotización"}</button>
        {state.error && <p className="quote-field-error" role="alert">{state.error}</p>}
      </form>
    </details>
  );
}
