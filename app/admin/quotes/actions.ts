"use server";

import { randomBytes } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdministrativeAccess } from "@/lib/users/access";
import type { StaffPermission } from "@/lib/users/permissions";
import { db } from "@/lib/db";
import { currencies, products, quoteItems, quotes } from "@/lib/db/schema";
import { centsToNumeric, parsePriceToCents, ZERO_CENTS } from "@/lib/quotes/money";
import type { QuoteFormState } from "./types";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ITEMS = 50;

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type ItemInput = { productId: string; quantity: number; unitPriceCents: bigint };
type QuoteInput = {
  customerName: string;
  customerDocument: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  currency: string;
  validUntil: Date;
  notes: string | null;
  items: ItemInput[];
};

function textValue(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Sesión del usuario si puede administrar cotizaciones; null si no. */
async function getQuoteManager(permission: StaffPermission) {
  const access = await getAdministrativeAccess();
  return access?.permissions.includes(permission) ? access.session : null;
}

/** Lee y valida el formulario de cotización. Los nombres y SKU no se leen del formulario: se copian del producto en el servidor. */
function parseQuoteInput(formData: FormData): QuoteInput | QuoteFormState {
  const customerName = textValue(formData, "customerName");
  const customerDocument = textValue(formData, "customerDocument");
  const customerEmail = textValue(formData, "customerEmail");
  const customerPhone = textValue(formData, "customerPhone");
  const currency = textValue(formData, "currency");
  const validUntilText = textValue(formData, "validUntil");
  const notes = textValue(formData, "notes");

  if (!customerName || customerName.length > 200) return { error: "Escribe el nombre del cliente (máximo 200 caracteres).", field: "customerName" };
  if (customerDocument.length > 40) return { error: "El documento debe tener 40 caracteres o menos.", field: "customerDocument" };
  if (customerEmail && (customerEmail.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))) {
    return { error: "Escribe un correo válido o déjalo vacío.", field: "customerEmail" };
  }
  if (customerPhone && !/^\+?[\d\s()-]{7,20}$/.test(customerPhone)) {
    return { error: "Escribe un celular válido, por ejemplo 300 123 4567.", field: "customerPhone" };
  }
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Elige una moneda.", field: "currency" };
  if (notes.length > 2000) return { error: "Las notas deben tener 2000 caracteres o menos.", field: "notes" };

  // La fecha llega como 2026-12-20; vence al final de ese día en hora de Colombia.
  if (!datePattern.test(validUntilText)) return { error: "Elige hasta qué fecha es válida la cotización.", field: "validUntil" };
  const validUntil = new Date(`${validUntilText}T23:59:59-05:00`);
  if (Number.isNaN(validUntil.getTime()) || validUntil.getTime() < Date.now()) {
    return { error: "La fecha de vigencia debe ser hoy o una fecha futura.", field: "validUntil" };
  }

  const productIds = formData.getAll("itemProductId");
  const quantities = formData.getAll("itemQuantity");
  const unitPrices = formData.getAll("itemUnitPrice");
  if (!productIds.length) return { error: "Agrega al menos un producto.", field: "items" };
  if (productIds.length > MAX_ITEMS) return { error: `Puedes agregar hasta ${MAX_ITEMS} productos.`, field: "items" };
  if (productIds.length !== quantities.length || productIds.length !== unitPrices.length) {
    return { error: "Actualiza la página y vuelve a agregar los productos.", field: "items" };
  }

  const items: ItemInput[] = [];
  for (const [index, rawId] of productIds.entries()) {
    const rawQuantity = quantities[index];
    const rawPrice = unitPrices[index];
    if (typeof rawId !== "string" || !uuidPattern.test(rawId)) return { error: "Actualiza la página y vuelve a agregar los productos.", field: "items" };
    const quantity = typeof rawQuantity === "string" && /^\d{1,6}$/.test(rawQuantity.trim()) ? Number(rawQuantity) : 0;
    if (quantity < 1) return { error: `Revisa la cantidad de la línea ${index + 1}: debe ser un número entero mayor que 0.`, field: "items" };
    const unitPriceCents = typeof rawPrice === "string" ? parsePriceToCents(rawPrice) : null;
    if (unitPriceCents === null) return { error: `Revisa el precio de la línea ${index + 1}: usa solo números, por ejemplo 450000 o 4500.50.`, field: "items" };
    items.push({ productId: rawId, quantity, unitPriceCents });
  }
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    return { error: "Hay un producto repetido. Suma las cantidades en una sola línea.", field: "items" };
  }

  return {
    customerName,
    customerDocument: customerDocument || null,
    customerEmail: customerEmail || null,
    customerPhone: customerPhone || null,
    currency,
    validUntil,
    notes: notes || null,
    items,
  };
}

/**
 * Guarda las líneas de la cotización copiando SKU y nombre del producto actual, y devuelve el total.
 * Lanza INVALID_PRODUCTS si algún producto ya no existe y INVALID_CURRENCY si la moneda no está activa.
 */
async function saveItems(tx: Transaction, quoteId: string, input: QuoteInput) {
  const [currency] = await tx.select({ code: currencies.code }).from(currencies)
    .where(and(eq(currencies.code, input.currency), eq(currencies.isActive, true))).limit(1);
  if (!currency) throw new Error("INVALID_CURRENCY");

  const found = await tx.select({ id: products.id, sku: products.sku, name: products.name }).from(products)
    .where(inArray(products.id, input.items.map((item) => item.productId)));
  const byId = new Map(found.map((product) => [product.id, product]));
  if (byId.size !== input.items.length) throw new Error("INVALID_PRODUCTS");

  let totalCents = ZERO_CENTS;
  const rows = input.items.map((item, sortOrder) => {
    const product = byId.get(item.productId);
    if (!product) throw new Error("INVALID_PRODUCTS");
    const lineCents = item.unitPriceCents * BigInt(item.quantity);
    totalCents += lineCents;
    return {
      quoteId,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      quantity: item.quantity,
      unitPrice: centsToNumeric(item.unitPriceCents),
      lineTotal: centsToNumeric(lineCents),
      sortOrder,
    };
  });

  await tx.delete(quoteItems).where(eq(quoteItems.quoteId, quoteId));
  await tx.insert(quoteItems).values(rows);
  return centsToNumeric(totalCents);
}

function knownSaveError(error: unknown): QuoteFormState | null {
  if (!(error instanceof Error)) return null;
  if (error.message === "INVALID_PRODUCTS") return { error: "Un producto de la lista ya no existe. Quítalo e inténtalo de nuevo.", field: "items" };
  if (error.message === "INVALID_CURRENCY") return { error: "Esa moneda ya no está disponible. Elige otra.", field: "currency" };
  if (error.message === "QUOTE_NOT_EDITABLE") return { error: "Esta cotización ya fue aceptada, rechazada o venció, y no se puede editar." };
  if (error.message === "QUOTE_NOT_FOUND") return { error: "Esta cotización ya no existe. Vuelve al listado." };
  return null;
}

/** Crea una cotización pendiente con su link secreto y redirige a su detalle. */
export async function createQuote(_previous: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const session = await getQuoteManager("cotizaciones.crear");
  if (!session) return { error: "Tu sesión no tiene permiso para crear cotizaciones." };
  const input = parseQuoteInput(formData);
  if (!("items" in input)) return input;

  let quoteId = "";
  try {
    await db.transaction(async (tx) => {
      const [quote] = await tx.insert(quotes).values({
        // 24 bytes aleatorios ≈ 32 caracteres: imposible de adivinar probando.
        publicToken: randomBytes(24).toString("base64url"),
        customerName: input.customerName,
        customerDocument: input.customerDocument,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        currency: input.currency,
        validUntil: input.validUntil,
        notes: input.notes,
        createdByUserId: session.user.id,
      }).returning({ id: quotes.id });
      quoteId = quote.id;
      const total = await saveItems(tx, quote.id, input);
      await tx.update(quotes).set({ total }).where(eq(quotes.id, quote.id));
    });
  } catch (error) {
    const known = knownSaveError(error);
    if (known) return known;
    throw error;
  }

  revalidatePath("/admin/quotes");
  redirect(`/admin/quotes/${quoteId}?created`);
}

/** Edita una cotización pendiente y vigente. El link del cliente no cambia. */
export async function updateQuote(_previous: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const session = await getQuoteManager("cotizaciones.editar");
  if (!session) return { error: "Tu sesión no tiene permiso para editar cotizaciones." };
  const quoteId = textValue(formData, "quoteId");
  if (!uuidPattern.test(quoteId)) return { error: "No se pudo identificar la cotización. Vuelve al listado." };
  const input = parseQuoteInput(formData);
  if (!("items" in input)) return input;

  try {
    await db.transaction(async (tx) => {
      // FOR UPDATE bloquea la fila: si el cliente acepta en este mismo instante, uno espera al otro.
      // Se permite editar una pendiente aunque haya vencido: así el vendedor puede renovar la fecha.
      const [current] = await tx.select({ status: quotes.status }).from(quotes)
        .where(eq(quotes.id, quoteId)).for("update").limit(1);
      if (!current) throw new Error("QUOTE_NOT_FOUND");
      if (current.status !== "pending") throw new Error("QUOTE_NOT_EDITABLE");

      const total = await saveItems(tx, quoteId, input);
      await tx.update(quotes).set({
        customerName: input.customerName,
        customerDocument: input.customerDocument,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        currency: input.currency,
        validUntil: input.validUntil,
        notes: input.notes,
        total,
      }).where(eq(quotes.id, quoteId));
    });
  } catch (error) {
    const known = knownSaveError(error);
    if (known) return known;
    throw error;
  }

  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${quoteId}`);
  redirect(`/admin/quotes/${quoteId}?updated`);
}

/** Marca una cotización pendiente como rechazada, con un motivo opcional. Lo hace alguien del equipo. */
export async function rejectQuote(_previous: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const session = await getQuoteManager("cotizaciones.editar");
  if (!session) return { error: "Tu sesión no tiene permiso para cambiar cotizaciones." };
  const quoteId = textValue(formData, "quoteId");
  const reason = textValue(formData, "rejectionReason");
  if (!uuidPattern.test(quoteId)) return { error: "No se pudo identificar la cotización." };
  if (reason.length > 1000) return { error: "El motivo debe tener 1000 caracteres o menos." };

  // El WHERE con status = 'pending' evita rechazar una que el cliente acaba de aceptar.
  const updated = await db.update(quotes).set({
    status: "rejected",
    rejectionReason: reason || null,
    decisionSource: "staff",
    decidedByUserId: session.user.id,
    decidedAt: new Date(),
  }).where(and(eq(quotes.id, quoteId), eq(quotes.status, "pending"))).returning({ id: quotes.id });
  if (!updated.length) return { error: "Esta cotización ya no está pendiente. Actualiza la página." };

  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${quoteId}`);
  return { ok: "La cotización quedó rechazada." };
}
