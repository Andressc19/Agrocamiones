/** Formatea un importe con la moneda indicada y conserva un fallback para códigos inválidos. */
export function formatPrice(amount: string | null, currency: string | null) {
  if (amount === null || currency === null) return "Sin precio";

  try {
    return `${new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount))} ${currency}`;
  } catch {
    return `${currency} ${amount}`;
  }
}
