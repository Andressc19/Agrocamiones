"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Clock3, FileText, X } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import table from "@/components/ui/data-table.module.css";
import { formatMoney } from "@/lib/quotes/money";
import { formatQuoteNumber, QUOTE_STATUS_LABELS, type QuoteStatus } from "@/lib/quotes/status";
import { QuoteTableRow } from "./quote-table-row";
import styles from "./quotes-table.module.css";

export type QuoteListEntry = { id: string; number: number; customerName: string; total: string; currency: string; status: QuoteStatus; expired: boolean; validUntil: string; createdAt: string };

function date(value: string) {
  return new Date(value).toLocaleDateString("es-CO", { timeZone: "America/Bogota", dateStyle: "medium" });
}

export function QuotesDataTable({ quotes }: { quotes: QuoteListEntry[] }) {
  const [query, setQuery] = useState("");
  const filtered = quotes.filter((quote) => `${formatQuoteNumber(quote.number)} ${quote.customerName}`.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es")));
  return <DataTable label="Cotizaciones" searchLabel="Buscar cotización" placeholder="Número o nombre del cliente" searchHelp="Busca por el número de cotización o el nombre del cliente." query={query} onQueryChange={setQuery} count={filtered.length} countLabel={filtered.length === 1 ? "cotización" : "cotizaciones"} emptyTitle={quotes.length ? "No encontramos cotizaciones" : "Todavía no hay cotizaciones"} emptyDescription={quotes.length ? "Prueba con otro número o nombre de cliente." : "Las cotizaciones aparecerán aquí cuando se registren."}>
    <table><thead><tr><th scope="col">Cotización</th><th scope="col">Cliente</th><th scope="col" className={styles.amount}>Total</th><th scope="col">Estado</th><th scope="col">Válida hasta</th><th scope="col"><span className={styles.srOnly}>Detalle</span></th></tr></thead><tbody>
      {filtered.map((quote) => {
        const href = `/admin/quotes/${quote.id}`;
        const tone = quote.expired ? table.neutral : quote.status === "accepted" ? table.positive : quote.status === "rejected" ? table.negative : table.warning;
        const Icon = quote.status === "accepted" ? Check : quote.status === "rejected" ? X : Clock3;
        return <QuoteTableRow key={quote.id} href={href}>
          <td><Link className={styles.identity} href={href}><span className={styles.icon}><FileText aria-hidden="true" /></span><span><strong>{formatQuoteNumber(quote.number)}</strong><small>{date(quote.createdAt)}</small></span></Link></td>
          <td>{quote.customerName}</td><td className={styles.amount}><strong>{formatMoney(quote.total, quote.currency)}</strong></td>
          <td><span className={`${table.badge} ${tone}`}><Icon aria-hidden="true" />{quote.expired ? "Vencida" : QUOTE_STATUS_LABELS[quote.status]}</span></td>
          <td className={styles.date}>{date(quote.validUntil)}</td><td><Link className={styles.detail} href={href} aria-label={`Ver cotización ${formatQuoteNumber(quote.number)}`}><ChevronRight aria-hidden="true" /></Link></td>
        </QuoteTableRow>;
      })}
    </tbody></table>
  </DataTable>;
}
