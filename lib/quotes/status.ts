/** Estados posibles de una cotización. Úsalos en vez de escribir las cadenas a mano. */
export const QUOTE_STATUSES = ["pending", "accepted", "rejected"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

/** Quién tomó la decisión: el cliente desde su link o alguien del equipo desde el panel. */
export const QUOTE_DECISION_SOURCES = ["customer", "staff"] as const;
export type QuoteDecisionSource = (typeof QUOTE_DECISION_SOURCES)[number];

/** Etiquetas en español para mostrar cada estado en la interfaz. */
export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  pending: "Pendiente",
  accepted: "Aceptada",
  rejected: "Rechazada",
};

/** Días de vigencia que se proponen por defecto al crear una cotización. */
export const QUOTE_DEFAULT_VALID_DAYS = 15;

/** Fecha de vigencia por defecto (hoy + QUOTE_DEFAULT_VALID_DAYS) en hora de Colombia, como AAAA-MM-DD para un <input type="date">. */
export function defaultQuoteValidUntil(now = new Date()) {
  return new Date(now.getTime() + QUOTE_DEFAULT_VALID_DAYS * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
}

/** Roles que pueden crear y editar cotizaciones. Cuando exista el vendedor, se agrega "representative" aquí. */
export const QUOTE_MANAGER_ROLES = ["admin"] as const;

/** Indica si un rol puede administrar cotizaciones. */
export function canManageQuotes(role: string | null | undefined) {
  return QUOTE_MANAGER_ROLES.some((allowed) => allowed === role);
}

/** Indica si una cotización todavía se puede editar, aceptar o rechazar. */
export function isQuoteOpen(quote: { status: QuoteStatus; validUntil: Date }, now = new Date()) {
  return quote.status === "pending" && quote.validUntil.getTime() >= now.getTime();
}

/** Número legible de la cotización, por ejemplo COT-0012. */
export function formatQuoteNumber(number: number) {
  return `COT-${String(number).padStart(4, "0")}`;
}
