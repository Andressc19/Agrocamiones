"use server";

import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { products, quoteRequests } from "@/lib/db/schema";
import { productImageStorage, type StoredProductImage } from "@/lib/storage/product-images";
import { getRequestDestination } from "@/lib/quote-requests/destinations";
import { absoluteAppUrl } from "@/lib/utils/app-url";

/** Guarda una solicitud pública validada; nunca acepta nombres ni precios del navegador. */
export async function submitQuoteRequest(form: FormData): Promise<{ error?: string; code?: string; path?: string; phone?: string }> {
  const saved: StoredProductImage[] = [];
  try {
    const text = (key: string, max: number) => { const value = String(form.get(key) ?? "").trim(); if (value.length > max) throw Error("Hay campos demasiado largos."); return value; };
    const firstName = text("firstName", 100);
    const lastName = text("lastName", 100);
    const name = `${firstName} ${lastName}`.trim();
    const phone = text("phone", 40).replace(/[\s()+-]/g, "");
    const submissionId = text("submissionId", 36);
    if (!firstName || !lastName || name.length > 200 || !/^\d{7,15}$/.test(phone) || !/^[0-9a-f-]{36}$/i.test(submissionId)) return { error: "Completa tu nombre, apellidos y un número de WhatsApp válido." };
    const destination = getRequestDestination();
    absoluteAppUrl("/");
    const needsIdentification = form.get("needsIdentification") === "on";
    const description = text("partDescription", 2000);
    const machineBrand = text("machineBrand", 200), machineModel = text("machineModel", 200), reference = text("reference", 200);
    const raw: unknown = JSON.parse(text("items", 15000));
    if (!Array.isArray(raw) || raw.length > 50) return { error: "Incluye máximo 50 productos." };
    const requested = raw.map((item: { productId?: unknown; quantity?: unknown }) => {
      if (!item || typeof item.productId !== "string" || !/^[0-9a-f-]{36}$/i.test(item.productId) || typeof item.quantity !== "number" || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) throw Error("Revisa los productos y sus cantidades.");
      return { productId: item.productId, quantity: item.quantity };
    });
    if (new Set(requested.map((item) => item.productId)).size !== requested.length) return { error: "Hay productos repetidos." };
    const photos = needsIdentification ? form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0) : [];
    if (photos.length > 5 || photos.reduce((sum, file) => sum + file.size, 0) > 4 * 1024 * 1024) return { error: "Adjunta máximo 5 fotos y 4 MB en total." };
    if (!requested.length && !needsIdentification) return { error: "Selecciona productos o solicita identificar una pieza." };
    if (needsIdentification && !description && !photos.length) return { error: "Describe la pieza o adjunta una foto." };
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${phone}))`);
      const [existing] = await tx.select().from(quoteRequests).where(eq(quoteRequests.submissionId, submissionId));
      if (existing) { if (existing.customerPhone !== phone) throw Error("No se pudo registrar la solicitud."); return existing; }
      const recent = await tx.select({ id: quoteRequests.id }).from(quoteRequests).where(and(eq(quoteRequests.customerPhone, phone), gt(quoteRequests.createdAt, new Date(Date.now() - 10 * 60 * 1000))));
      if (recent.length >= 3) throw Error("Ya recibimos varias solicitudes. Espera unos minutos antes de enviar otra.");
      const catalog = requested.length ? await tx.select({ id: products.id, name: products.name, sku: products.sku }).from(products).where(and(inArray(products.id, requested.map((item) => item.productId)), eq(products.isPublished, true))) : [];
      if (catalog.length !== requested.length) throw Error("Un producto ya no está publicado. Actualiza tu selección.");
      for (const photo of photos) saved.push(await productImageStorage.save(photo));
      const [created] = await tx.insert(quoteRequests).values({ submissionId, customerName: name, firstName, lastName, customerPhone: phone, destination: destination, needsIdentification, machineBrand: needsIdentification ? machineBrand : null, machineModel: needsIdentification ? machineModel : null, reference: needsIdentification ? reference : null, description: needsIdentification ? description : null, items: requested.map((item) => { const product = catalog.find((product) => product.id === item.productId)!; return { ...item, name: product.name, sku: product.sku }; }), photos: saved }).returning();
      return created;
    });
    return { code: `SOL-${String(result.number).padStart(6, "0")}`, path: absoluteAppUrl(`/admin/requests/${result.id}`), phone: destination };
  } catch (error) {
    await Promise.all(saved.map((photo) => productImageStorage.remove(photo.storageKey)));
    return { error: error instanceof Error && !("code" in error) ? error.message : "No pudimos guardar la solicitud. Intenta de nuevo." };
  }
}
