import { requirePermission } from "@/lib/users/access";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { currencies, products, quoteItems, quotes } from "@/lib/db/schema";

/** Lista las cotizaciones de la más reciente a la más antigua, para el panel. */
export async function listQuotes() {
  await requirePermission("cotizaciones.ver");
  return db.select({
    id: quotes.id,
    number: quotes.number,
    customerName: quotes.customerName,
    total: quotes.total,
    currency: quotes.currency,
    status: quotes.status,
    validUntil: quotes.validUntil,
    createdAt: quotes.createdAt,
  }).from(quotes).orderBy(desc(quotes.createdAt)).limit(200);
}

/** Busca una cotización con sus líneas por su id. Para el panel (incluye el token del link). */
export async function getQuoteById(id: string) {
  await requirePermission("cotizaciones.ver");
  return db.query.quotes.findFirst({
    where: eq(quotes.id, id),
    with: { items: { orderBy: [asc(quoteItems.sortOrder)] } },
  });
}

/**
 * Busca una cotización por el código de su link, para la vista pública del cliente.
 * Devuelve solo lo que el cliente puede ver: nada de quién la creó ni datos internos.
 */
export async function getQuoteByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return undefined;
  return db.query.quotes.findFirst({
    where: eq(quotes.publicToken, token),
    columns: {
      number: true,
      status: true,
      customerName: true,
      currency: true,
      total: true,
      notes: true,
      validUntil: true,
      decidedAt: true,
      createdAt: true,
    },
    with: {
      items: {
        columns: { productSku: true, productName: true, quantity: true, unitPrice: true, lineTotal: true },
        orderBy: [asc(quoteItems.sortOrder)],
      },
    },
  });
}

/**
 * Productos y monedas para armar una cotización. Incluye el precio interno para precargarlo;
 * esto solo se usa en el panel, nunca en páginas públicas.
 */
export async function getQuoteFormOptions() {
  await requirePermission("cotizaciones.ver");
  const [productOptions, currencyOptions] = await Promise.all([
    db.select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      internalPrice: products.internalPrice,
      priceCurrency: products.priceCurrency,
      imageUrl: sql<string | null>`(select url from product_images where product_id = ${products.id} order by is_primary desc, sort_order asc limit 1)`,
    }).from(products).orderBy(asc(products.name)).limit(1000),
    db.select({ code: currencies.code, name: currencies.name })
      .from(currencies)
      .where(eq(currencies.isActive, true))
      .orderBy(asc(currencies.sortOrder), asc(currencies.code)),
  ]);
  return { products: productOptions, currencies: currencyOptions };
}

export type QuoteProductOption = Awaited<ReturnType<typeof getQuoteFormOptions>>["products"][number];
