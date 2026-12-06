"use client";

import type { ReactNode, MouseEvent } from "react";
import { useRouter } from "next/navigation";

/** Abre el detalle desde la fila sin interceptar enlaces ni selecciones de texto. */
export function QuoteTableRow({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();

  function openQuote(event: MouseEvent<HTMLTableRowElement>) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if ((event.target as HTMLElement).closest("a, button, input, select, textarea")) return;
    if (window.getSelection()?.toString()) return;
    router.push(href);
  }

  return <tr className="quote-clickable-row" onClick={openQuote}>{children}</tr>;
}
