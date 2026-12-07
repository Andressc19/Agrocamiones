import { test } from "node:test";
import assert from "node:assert/strict";
import { accountVerification, readAdministrativeProfile } from "../lib/users/profile.ts";

test("los nombres se guardan por separado y el teléfono es opcional", () => {
  const form = new FormData();
  form.set("firstName", " María José "); form.set("lastName", " Pérez García ");
  assert.deepEqual(readAdministrativeProfile(form), { firstName: "María José", lastName: "Pérez García", name: "María José Pérez García", phone: null });
  form.set("phone", "+57 300 000 0000");
  assert.equal(readAdministrativeProfile(form)?.phone, "+57 300 000 0000");
  form.set("phone", "llámame mañana");
  assert.equal(readAdministrativeProfile(form), null);
  form.delete("lastName");
  assert.equal(readAdministrativeProfile(form), null);
});

test("distingue un correo confirmado de una invitación enviada, vencida o sin enviar", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  assert.equal(accountVerification({ emailVerified: true, invitationReady: false, invitationExpiresAt: null }, now), "verified");
  assert.equal(accountVerification({ emailVerified: null, invitationReady: false, invitationExpiresAt: null }, now), "not_sent");
  assert.equal(accountVerification({ emailVerified: false, invitationReady: false, invitationExpiresAt: null }, now), "unverified");
  assert.equal(accountVerification({ emailVerified: null, invitationReady: true, invitationExpiresAt: new Date("2026-12-07T12:00:00Z") }, now), "invited");
  assert.equal(accountVerification({ emailVerified: null, invitationReady: true, invitationExpiresAt: now }, now), "expired");
});
