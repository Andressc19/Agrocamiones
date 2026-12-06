"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { acceptQuote, type AcceptQuoteState } from "./actions";

/** Botón para que el cliente acepte la cotización. Pide confirmar con un segundo clic para evitar aceptar por error. */
export function AcceptQuoteButton({ token }: { token: string }) {
  const [state, action, pending] = useActionState(acceptQuote, {} satisfies AcceptQuoteState);

  if (state.ok) return <p className="public-quote-message is-accepted">¡Listo! Aceptaste la cotización. Pronto te contactaremos.</p>;

  return (
    <form action={action} className="public-quote-accept">
      <input type="hidden" name="token" value={token} />
      <label className="public-quote-confirm">
        <input type="checkbox" required /> Revisé los productos y precios, y quiero aceptar esta cotización.
      </label>
      <button type="submit" className="primary-button" disabled={pending}><Check aria-hidden="true" /> {pending ? "Aceptando…" : "Aceptar cotización"}</button>
      {state.error && <p className="quote-field-error" role="alert">{state.error}</p>}
    </form>
  );
}
