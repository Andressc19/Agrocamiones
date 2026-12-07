"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { administrativeMembers, administrativeRoles, session, user } from "@/lib/db/schema";
import { requireOwner } from "@/lib/users/access";
import { invitationEmailConfigured, sendInvitationEmail } from "@/lib/users/invitation-email";
import { validatePermissions } from "@/lib/users/permissions";
import { readAdministrativeProfile } from "@/lib/users/profile";

export type UserActionState = { error?: string; success?: string };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Crea o actualiza un rol, validando permisos conocidos y dependencias de consulta. */
export async function saveAdministrativeRole(_state: UserActionState, form: FormData): Promise<UserActionState> {
  await requireOwner();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const permissions = validatePermissions(form.getAll("permissions").map(String));
  if (id && !uuid.test(id) || !name || name.length > 80 || !permissions) return { error: "Escribe el nombre y elige al menos un permiso. Para crear o editar, habilita también Consultar en ese módulo." };
  try {
    if (id) {
      const updated = await db.update(administrativeRoles).set({ name, permissions }).where(eq(administrativeRoles.id, id)).returning({ id: administrativeRoles.id });
      if (!updated.length) return { error: "El rol ya no está disponible." };
    } else await db.insert(administrativeRoles).values({ name, permissions });
    revalidatePath("/admin", "layout");
    return { success: id ? "Permisos del rol actualizados." : "Rol creado. Ya puedes asignarlo a una cuenta." };
  } catch { return { error: "No se pudo guardar. Comprueba que el nombre del rol no esté repetido." }; }
}

/** Prepara una cuenta pendiente; la persona establece su contraseña al activar la invitación. */
export async function createAdministrativeMember(_state: UserActionState, form: FormData): Promise<UserActionState> {
  const access = await requireOwner();
  const profile = readAdministrativeProfile(form);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const roleId = String(form.get("roleId") ?? "");
  if (!profile || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !uuid.test(roleId)) return { error: "Completa nombre, apellidos, correo y rol. Si indicas un teléfono, usa entre 7 y 15 dígitos." };
  const [role] = await db.select({ id: administrativeRoles.id }).from(administrativeRoles).where(eq(administrativeRoles.id, roleId));
  const [existing] = await db.select({ id: user.id }).from(user).where(sql`lower(${user.email}) = ${email}`);
  if (!role || existing) return { error: "El rol no está disponible o el correo ya tiene una cuenta." };
  try {
    await db.insert(administrativeMembers).values({ ...profile, email, roleId, createdBy: access.session.user.id });
    revalidatePath("/admin/users");
    return { success: "Cuenta creada. Revisa sus datos y envía la invitación para activarla." };
  } catch { return { error: "No se pudo crear la cuenta. Comprueba que el correo no esté registrado." }; }
}

/** Envía o renueva una invitación personal; limita los reenvíos y revoca el enlace anterior. */
export async function inviteAdministrativeMember(_state: UserActionState, form: FormData): Promise<UserActionState> {
  await requireOwner();
  if (!invitationEmailConfigured()) return { error: "El envío de invitaciones no está disponible. Contacta al administrador del sistema." };
  const id = String(form.get("id") ?? "");
  if (!uuid.test(id)) return { error: "Cuenta no válida." };
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  const member = await db.transaction(async (tx) => {
    const [current] = await tx.select().from(administrativeMembers).where(eq(administrativeMembers.id, id)).for("update");
    if (!current || current.status !== "pending" || current.lastSentAt && Date.now() - current.lastSentAt.getTime() < 60000) return null;
    await tx.update(administrativeMembers).set({ invitationHash: hash, invitationExpiresAt: new Date(Date.now() + 86400000), lastSentAt: new Date() }).where(eq(administrativeMembers.id, id));
    return current;
  });
  if (!member) return { error: "La cuenta ya está activa o debes esperar un minuto para reenviar." };
  try {
    await sendInvitationEmail(member.email, token);
    revalidatePath("/admin/users");
    return { success: "Invitación enviada. El enlace vence en 24 horas." };
  } catch {
    await db.update(administrativeMembers).set({ invitationHash: null, invitationExpiresAt: null }).where(and(eq(administrativeMembers.id, id), eq(administrativeMembers.invitationHash, hash)));
    return { error: "No se pudo enviar la invitación. Revisa el proveedor y el remitente de correo." };
  }
}

/** Cambia rol o bloqueo de una cuenta del equipo, sin permitir alterar administradores principales. */
export async function updateAdministrativeMember(_state: UserActionState, form: FormData): Promise<UserActionState> {
  await requireOwner();
  const id = String(form.get("id") ?? ""), roleId = String(form.get("roleId") ?? "");
  const profile = readAdministrativeProfile(form);
  const blocked = form.get("blocked") === "on";
  if (!uuid.test(id) || !uuid.test(roleId) || !profile) return { error: "Revisa nombre, apellidos, teléfono y rol." };
  try {
    const changed = await db.transaction(async (tx) => {
      const [member] = await tx.select().from(administrativeMembers).where(eq(administrativeMembers.id, id)).for("update");
      if (!member) return false;
      if (member.userId) {
        const [identity] = await tx.select({ role: user.role }).from(user).where(eq(user.id, member.userId)).for("update");
        if (identity?.role !== "staff") return false;
        await tx.update(user).set(profile).where(eq(user.id, member.userId));
        await tx.delete(session).where(eq(session.userId, member.userId));
      }
      await tx.update(administrativeMembers).set({ ...profile, roleId, status: blocked ? "blocked" : member.userId ? "active" : "pending", ...(blocked ? { invitationHash: null, invitationExpiresAt: null } : {}) }).where(eq(administrativeMembers.id, id));
      return true;
    });
    if (!changed) return { error: "La cuenta no se puede modificar desde este flujo." };
    revalidatePath("/admin", "layout");
    return { success: "Acceso actualizado. Las sesiones anteriores quedaron cerradas." };
  } catch { return { error: "No se pudo actualizar la cuenta. Revisa el rol seleccionado." }; }
}

/** Actualiza los datos personales de un administrador sin alterar correo, credenciales ni privilegios. */
export async function updatePrincipalProfile(_state: UserActionState, form: FormData): Promise<UserActionState> {
  const access = await requireOwner();
  const id = String(form.get("id") ?? "");
  if (id !== access.session.user.id) return { error: "Solo puedes editar tus propios datos de administrador." };
  const profile = readAdministrativeProfile(form);
  if (!id || id.length > 128 || !profile) return { error: "Revisa nombre, apellidos y teléfono." };
  const updated = await db.update(user).set(profile).where(and(eq(user.id, id), eq(user.role, "admin"))).returning({ id: user.id });
  if (!updated.length) return { error: "La cuenta no está disponible." };
  revalidatePath("/admin", "layout");
  return { success: "Datos del usuario actualizados." };
}

/** Solicita verificar el correo de la propia cuenta principal, sin marcarlo manualmente como verificado. */
export async function requestOwnEmailVerification(_state: UserActionState): Promise<UserActionState> {
  const access = await requireOwner();
  if (access.session.user.emailVerified) return { success: "Tu correo ya está verificado." };
  if (!invitationEmailConfigured()) return { error: "El envío de correo no está disponible. Contacta al administrador del sistema." };
  try {
    await auth.api.sendVerificationEmail({ headers: await headers(), body: { email: access.session.user.email, callbackURL: "/admin/users" } });
    return { success: "Te enviamos un enlace para verificar tu correo." };
  } catch { return { error: "No pudimos enviar el correo de verificación. Inténtalo de nuevo." }; }
}
