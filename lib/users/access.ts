import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { administrativeMembers, administrativeRoles } from "@/lib/db/schema";
import { ALL_STAFF_PERMISSIONS, type StaffPermission } from "./permissions";

/** Resuelve permisos actuales desde la base; no confía en permisos enviados por el cliente. */
export async function getAdministrativeAccess() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.banned && (!session.user.banExpires || new Date(session.user.banExpires) > new Date())) return null;
  if (session.user.role === "admin") return { session, isOwner: true, roleName: "Administrador", permissions: [...ALL_STAFF_PERMISSIONS] };
  if (session.user.role !== "staff" || !session.user.emailVerified) return null;
  const [member] = await db.select({ permissions: administrativeRoles.permissions, roleName: administrativeRoles.name }).from(administrativeMembers)
    .innerJoin(administrativeRoles, eq(administrativeMembers.roleId, administrativeRoles.id))
    .where(and(eq(administrativeMembers.userId, session.user.id), eq(administrativeMembers.status, "active")));
  return member ? { session, isOwner: false, ...member } : null;
}

/** Exige consulta o acción de un módulo; protege páginas y consultas directas. */
export async function requirePermission(permission: StaffPermission) {
  const access = await getAdministrativeAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes(permission)) redirect("/admin?access=denied");
  return access;
}

/** Reserva la administración de identidades y privilegios al administrador principal. */
export async function requireOwner() {
  const access = await getAdministrativeAccess();
  if (!access) redirect("/login");
  if (!access.isOwner) redirect("/admin?access=denied");
  return access;
}
