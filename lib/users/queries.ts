import { asc, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { administrativeMembers, administrativeRoles, user } from "@/lib/db/schema";
import { requireOwner } from "./access";
import { eq } from "drizzle-orm";

/** Lista datos administrativos básicos; no consulta credenciales ni sesiones. Requiere autorización del llamador. */
export async function getAdminUsers() {
  await requireOwner();
  return db.select({ id: user.id, name: user.name, firstName: user.firstName, lastName: user.lastName, phone: user.phone, email: user.email, emailVerified: user.emailVerified, createdAt: user.createdAt, role: user.role, banned: user.banned, banExpires: user.banExpires }).from(user).orderBy(asc(user.name)).limit(200);
}

/** Obtiene roles configurables y cuentas del equipo, incluidas las pendientes de activación. */
export async function getAdministrativeDirectory() {
  await requireOwner();
  const [roles, members] = await Promise.all([
    db.select().from(administrativeRoles).orderBy(asc(administrativeRoles.name)),
    db.select({ id: administrativeMembers.id, name: administrativeMembers.name, firstName: administrativeMembers.firstName, lastName: administrativeMembers.lastName, phone: administrativeMembers.phone, email: administrativeMembers.email, roleId: administrativeMembers.roleId, roleName: administrativeRoles.name, permissions: administrativeRoles.permissions, status: administrativeMembers.status, lastSentAt: administrativeMembers.lastSentAt, createdAt: administrativeMembers.createdAt, activatedAt: administrativeMembers.activatedAt, invitationExpiresAt: administrativeMembers.invitationExpiresAt, invitationReady: sql<boolean>`${administrativeMembers.invitationHash} is not null`, emailVerified: user.emailVerified }).from(administrativeMembers)
      .innerJoin(administrativeRoles, eq(administrativeMembers.roleId, administrativeRoles.id))
      .leftJoin(user, eq(administrativeMembers.userId, user.id)).orderBy(asc(administrativeMembers.name)),
  ]);
  return { roles, members };
}
