"use server";

import { and, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { quotes } from "@/lib/db/schema";

export type AcceptQuoteState = { ok?: boolean; error?: string };

/**
 * El cliente acepta su cotización desde el link. No pide sesión: tener el código secreto del link es el permiso.
 * Solo funciona si sigue pendiente y no ha vencido; el WHERE lo comprueba en la misma operación,
 * así dos clics seguidos o una edición simultánea no la aceptan dos veces.
 */
export async function acceptQuote(_previous: AcceptQuoteState, formData: FormData): Promise<AcceptQuoteState> {
  const token = formData.get("token");
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) return { error: "Este link no es válido." };

  const now = new Date();
  const updated = await db.update(quotes).set({
    status: "accepted",
    decisionSource: "customer",
    decidedAt: now,
  }).where(and(eq(quotes.publicToken, token), eq(quotes.status, "pending"), gte(quotes.validUntil, now)))
    .returning({ id: quotes.id });

  if (!updated.length) return { error: "Esta cotización ya no se puede aceptar: puede que ya esté aceptada, rechazada o vencida." };

  revalidatePath(`/cotizacion/${token}`);
  revalidatePath("/admin/quotes");
  revalidatePath(`/admin/quotes/${updated[0].id}`);
  return { ok: true };
}
