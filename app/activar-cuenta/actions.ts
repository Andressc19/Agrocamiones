"use server";

import { createHash, randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "@/lib/db";
import { account, administrativeMembers, user } from "@/lib/db/schema";

/** Consume una invitación de un solo uso y crea la identidad con una contraseña elegida por su titular. */
export async function activateAdministrativeAccount(_previous: { error?: string; success?: boolean }, form: FormData): Promise<{ error?: string; success?: boolean }> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { error: "La invitación no es válida. Solicita una nueva al administrador." };
  if (password.length < 12 || password.length > 128) return { error: "Usa una contraseña de entre 12 y 128 caracteres." };
  if (password !== form.get("confirmPassword")) return { error: "Las contraseñas no coinciden." };
  const hash = createHash("sha256").update(token).digest("hex");
  try {
    // Comprueba el token antes de realizar el cálculo costoso de la contraseña.
    const [candidate] = await db.select({ id: administrativeMembers.id }).from(administrativeMembers).where(eq(administrativeMembers.invitationHash, hash));
    if (!candidate) return { error: "La invitación venció, ya se utilizó o fue revocada. Solicita una nueva." };
    const passwordHash = await hashPassword(password);
    const activated = await db.transaction(async (tx) => {
      const [member] = await tx.select().from(administrativeMembers).where(eq(administrativeMembers.id, candidate.id)).for("update");
      if (!member || member.invitationHash !== hash || member.status !== "pending" || member.userId || !member.invitationExpiresAt || member.invitationExpiresAt <= new Date()) return false;
      // Coordina el correo con otras activaciones para no crear identidades duplicadas.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${member.email}))`);
      const id = randomUUID();
      await tx.insert(user).values({ id, name: member.name, firstName: member.firstName, lastName: member.lastName, phone: member.phone, email: member.email, emailVerified: true, role: "staff" });
      await tx.insert(account).values({ id: randomUUID(), userId: id, accountId: id, providerId: "credential", password: passwordHash });
      await tx.update(administrativeMembers).set({ userId: id, status: "active", activatedAt: new Date(), invitationHash: null, invitationExpiresAt: null }).where(eq(administrativeMembers.id, member.id));
      return true;
    });
    return activated ? { success: true } : { error: "La invitación venció, ya se utilizó o fue revocada. Solicita una nueva." };
  } catch { return { error: "No pudimos activar la cuenta. Solicita una nueva invitación al administrador." }; }
}
