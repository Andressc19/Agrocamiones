import "dotenv/config";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { account, administrativeMembers, administrativeRoles, session, user } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { activateAdministrativeAccount } from "@/app/activar-cuenta/actions";

const database = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost", "127.0.0.1"].includes(database.hostname) || !database.pathname.startsWith("/agrocamiones_review_")) throw Error("Esta prueba solo admite una base local de revisión.");
const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://localhost:3003");
if (!["localhost", "127.0.0.1"].includes(origin.hostname)) throw Error("El servidor de prueba debe ser local.");
const [owner] = await db.select({ id: user.id }).from(user).where(eq(user.role, "admin")).limit(1);
if (!owner) throw Error("Se requiere un administrador local existente.");
const roleId = randomUUID(), memberIds: string[] = [], createdUsers: string[] = [];
const label = `test-activation-${randomUUID()}`;
const password = randomBytes(24).toString("base64url");

async function fixture(status: "pending" | "blocked", expiresAt: Date) {
  const id = randomUUID(), token = randomBytes(32).toString("base64url");
  const email = `${label}-${memberIds.length}@example.test`;
  await db.insert(administrativeMembers).values({ id, email, name: "Prueba Activación", firstName: "Prueba", lastName: "Activación", phone: "+57 300 000 0000", roleId, createdBy: owner.id, status, invitationHash: createHash("sha256").update(token).digest("hex"), invitationExpiresAt: expiresAt });
  memberIds.push(id);
  const form = new FormData();
  form.set("token", token); form.set("password", password); form.set("confirmPassword", password);
  return { id, email, form };
}

try {
  await db.insert(administrativeRoles).values({ id: roleId, name: label, permissions: ["productos.ver"] });
  const valid = await fixture("pending", new Date(Date.now() + 60000));
  const results = await Promise.all([activateAdministrativeAccount({}, valid.form), activateAdministrativeAccount({}, valid.form)]);
  assert.equal(results.filter((result) => result.success).length, 1, "La invitación debe consumirse exactamente una vez incluso en concurrencia");
  const [activated] = await db.select().from(administrativeMembers).where(eq(administrativeMembers.id, valid.id));
  assert.ok(activated.userId); createdUsers.push(activated.userId);
  assert.equal(activated.invitationHash, null); assert.equal(activated.status, "active");
  const [identity] = await db.select().from(user).where(eq(user.id, activated.userId));
  assert.equal(identity.firstName, "Prueba"); assert.equal(identity.lastName, "Activación"); assert.equal(identity.phone, "+57 300 000 0000"); assert.equal(identity.emailVerified, true);
  assert.ok((await activateAdministrativeAccount({}, valid.form)).error, "No se permite reutilizar la invitación");
  const expired = await fixture("pending", new Date(Date.now() - 1000));
  const blocked = await fixture("blocked", new Date(Date.now() + 60000));
  assert.ok((await activateAdministrativeAccount({}, expired.form)).error);
  assert.ok((await activateAdministrativeAccount({}, blocked.form)).error);
  const login = await auth.api.signInEmail({ body: { email: valid.email, password }, headers: new Headers({ origin: origin.origin }), asResponse: true });
  assert.ok(login.ok, "La contraseña activada debe ser compatible con Better Auth");
  const cookies = login.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  assert.ok(cookies);
  const privilegedApi = await fetch(new URL("/api/auth/admin/list-users", origin), { headers: { cookie: cookies }, redirect: "manual" });
  assert.equal(privilegedApi.status, 403, "El perfil del equipo no puede acceder a las APIs de administración de identidades");
  const authorized = await fetch(new URL("/admin/products", origin), { headers: { cookie: cookies }, redirect: "manual" });
  const authorizedBody = await authorized.text();
  assert.equal(authorized.status, 200);
  assert.ok(!authorizedBody.includes("/login?access=denied"), "El perfil del equipo debe entrar al módulo permitido");
  const denied = await fetch(new URL("/admin/quotes", origin), { headers: { cookie: cookies }, redirect: "manual" });
  const deniedBody = await denied.text();
  assert.ok((denied.headers.get("location") ?? "").includes("access=denied") || deniedBody.includes("access=denied"), "Una URL directa de otro módulo debe rechazarse");
  const writeDenied = await fetch(new URL("/admin/products/new", origin), { headers: { cookie: cookies }, redirect: "manual" });
  const writeBody = await writeDenied.text();
  assert.ok((writeDenied.headers.get("location") ?? "").includes("access=denied") || writeBody.includes("access=denied"), "Consultar productos no permite abrir el formulario de creación");
  await db.update(user).set({ emailVerified: false }).where(eq(user.id, activated.userId));
  const unverified = await fetch(new URL("/admin/products", origin), { headers: { cookie: cookies }, redirect: "manual" });
  const unverifiedBody = await unverified.text();
  assert.ok((unverified.headers.get("location") ?? "").includes("/login") || unverifiedBody.includes("NEXT_REDIRECT;replace;/login"), "El equipo debe tener el correo verificado para acceder");
  // Simula solo el transporte de correo; valida el token real emitido por Better Auth.
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.RESEND_API_KEY, originalFrom = process.env.INVITATION_EMAIL_FROM;
  let verificationUrl = "";
  try {
    process.env.RESEND_API_KEY = "local-test-no-network";
    process.env.INVITATION_EMAIL_FROM = "pruebas@example.test";
    globalThis.fetch = async (input, init) => {
      if (String(input) === "https://api.resend.com/emails") {
        const payload = JSON.parse(String(init?.body));
        assert.deepEqual(payload.to, [valid.email]);
        verificationUrl = String(payload.text).split("\n").find((line) => line.startsWith(origin.origin)) ?? "";
        return new Response(JSON.stringify({ id: "test-only" }), { status: 200 });
      }
      return originalFetch(input, init);
    };
    await auth.api.sendVerificationEmail({ body: { email: valid.email, callbackURL: "/admin/users" }, headers: new Headers({ origin: origin.origin, cookie: cookies }) });
    const verificationToken = new URL(verificationUrl).searchParams.get("token");
    assert.ok(verificationToken, "El proveedor debe recibir un enlace real de verificación");
    await auth.api.verifyEmail({ query: { token: verificationToken }, headers: new Headers({ origin: origin.origin, cookie: cookies }), asResponse: true });
    const [verified] = await db.select({ verified: user.emailVerified }).from(user).where(eq(user.id, activated.userId));
    assert.equal(verified.verified, true, "Solo un token de correo válido debe confirmar la cuenta");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = originalKey;
    if (originalFrom === undefined) delete process.env.INVITATION_EMAIL_FROM; else process.env.INVITATION_EMAIL_FROM = originalFrom;
  }
  await db.update(administrativeMembers).set({ status: "blocked" }).where(eq(administrativeMembers.id, valid.id));
  const rejected = await fetch(new URL("/admin/products", origin), { headers: { cookie: cookies }, redirect: "manual" });
  const rejectedBody = await rejected.text();
  assert.ok((rejected.headers.get("location") ?? "").includes("/login") || rejectedBody.includes("NEXT_REDIRECT;replace;/login"), "Una sesión previa no puede superar el bloqueo de acceso");
  console.log("PASS: activación única, perfil personal, tokens vencidos/bloqueados, correo sin verificar rechazado, verificación por enlace con correo simulado, permisos por URL/API y bloqueo de sesión previa.");
} finally {
  const members = memberIds.length ? await db.select({ userId: administrativeMembers.userId }).from(administrativeMembers).where(inArray(administrativeMembers.id, memberIds)) : [];
  const ids = [...new Set([...createdUsers, ...members.flatMap((member) => member.userId ? [member.userId] : [])])];
  if (memberIds.length) await db.delete(administrativeMembers).where(and(inArray(administrativeMembers.id, memberIds), eq(administrativeMembers.roleId, roleId)));
  if (ids.length) {
    await db.delete(session).where(inArray(session.userId, ids));
    await db.delete(account).where(inArray(account.userId, ids));
    await db.delete(user).where(inArray(user.id, ids));
  }
  await db.delete(administrativeRoles).where(eq(administrativeRoles.id, roleId));
  await db.$client.end();
}
