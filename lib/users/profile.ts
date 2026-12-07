export type AdministrativeProfile = { firstName: string; lastName: string; phone: string | null; name: string };

/** Valida los datos personales sin confundir teléfono de contacto con verificación de identidad. */
export function readAdministrativeProfile(form: FormData): AdministrativeProfile | null {
  const firstName = String(form.get("firstName") ?? "").trim();
  const lastName = String(form.get("lastName") ?? "").trim();
  const rawPhone = String(form.get("phone") ?? "").trim();
  const digits = rawPhone.replace(/[\s()+-]/g, "");
  const name = `${firstName} ${lastName}`;
  if (!firstName || !lastName || firstName.length > 100 || lastName.length > 100 || name.length > 200 || rawPhone.length > 40 || rawPhone && !/^\d{7,15}$/.test(digits)) return null;
  return { firstName, lastName, name, phone: rawPhone || null };
}

export type AccountVerification = "verified" | "not_sent" | "invited" | "expired" | "unverified";
export const VERIFICATION_LABELS: Record<AccountVerification, string> = {
  verified: "Correo verificado", not_sent: "Sin invitación", invited: "Invitación enviada", expired: "Invitación vencida", unverified: "Correo sin verificar",
};

/** Deriva el estado real de verificación sin exponer el token de invitación. */
export function accountVerification({ emailVerified, invitationReady, invitationExpiresAt }: { emailVerified: boolean | null; invitationReady: boolean; invitationExpiresAt: Date | null }, now = new Date()): AccountVerification {
  if (emailVerified) return "verified";
  if (invitationReady && invitationExpiresAt) return invitationExpiresAt > now ? "invited" : "expired";
  return emailVerified === false ? "unverified" : "not_sent";
}
