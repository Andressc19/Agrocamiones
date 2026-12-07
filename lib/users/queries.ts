import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";

/** Lista datos administrativos básicos; no consulta credenciales ni sesiones. Requiere autorización del llamador. */
export async function getAdminUsers() {
  return db.select({ id: user.id, name: user.name, email: user.email, role: user.role, banned: user.banned, banExpires: user.banExpires }).from(user).orderBy(asc(user.name)).limit(200);
}
