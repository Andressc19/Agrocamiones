// Los precios se manejan en centavos con BigInt para no perder decimales:
// en JavaScript 0.1 + 0.2 no da exactamente 0.3, y la base de datos exige que
// cada línea cumpla total = cantidad × precio al centavo.

const pricePattern = /^\d{1,12}(\.\d{1,2})?$/;
// Se usa BigInt(100) en vez del literal 100n: el tsconfig del proyecto apunta a una versión de JavaScript sin literales BigInt.
const CENTS_PER_UNIT = BigInt(100);

/** Cero en centavos, para empezar sumas. */
export const ZERO_CENTS = BigInt(0);

/** Convierte "4500.5" en 450050 centavos. Devuelve null si el texto no es un precio válido. */
export function parsePriceToCents(value: string): bigint | null {
  const clean = value.trim().replace(",", ".");
  if (!pricePattern.test(clean)) return null;
  const [whole, decimals = ""] = clean.split(".");
  return BigInt(whole) * CENTS_PER_UNIT + BigInt(decimals.padEnd(2, "0"));
}

/** Convierte centavos al texto que espera una columna numeric(14,2), por ejemplo 450050 → "4500.50". */
export function centsToNumeric(cents: bigint) {
  const whole = cents / CENTS_PER_UNIT;
  const decimals = (cents % CENTS_PER_UNIT).toString().padStart(2, "0");
  return `${whole}.${decimals}`;
}

/** Muestra un valor numeric de la base como dinero, por ejemplo "4500000.00" con COP → "$ 4.500.000". */
export function formatMoney(value: string, currency: string) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}
