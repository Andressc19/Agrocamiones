/** Indica si existe configuración para enviar invitaciones por Resend. */
export function invitationEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.INVITATION_EMAIL_FROM && process.env.APP_URL && process.env.BETTER_AUTH_URL);
}

/** Envía únicamente al correo de la cuenta; no expone enlaces ni secretos al administrador. */
export async function sendInvitationEmail(email: string, token: string) {
  if (!invitationEmailConfigured()) throw Error("El envío de invitaciones está pendiente de configurar.");
  const link = new URL(absoluteAppUrl("/activar-cuenta"));
  link.hash = `token=${token}`;
  await deliverEmail(email, "Activa tu cuenta de Agrocamiones", `Te invitaron al equipo administrativo de Agrocamiones.\n\nEstablece tu contraseña para activar tu cuenta:\n${link.href}\n\nEste enlace es personal, de un solo uso y vence en 24 horas. Si no esperabas esta invitación, ignora este correo.`);
}

/** Entrega el enlace de verificación emitido por Better Auth al titular de una cuenta existente. */
export async function sendAccountVerificationEmail(email: string, url: string) {
  if (!invitationEmailConfigured()) throw Error("El envío de correo no está disponible.");
  const link = new URL(url);
  const origin = parseAppOrigin(process.env.BETTER_AUTH_URL);
  if (link.origin !== origin) throw Error("El enlace de verificación no es válido.");
  await deliverEmail(email, "Verifica tu correo de Agrocamiones", `Confirma que este correo te pertenece abriendo el siguiente enlace:\n\n${link.href}\n\nEl enlace vence en 24 horas. Si no solicitaste esta verificación, ignora el mensaje.`);
}

async function deliverEmail(email: string, subject: string, text: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.INVITATION_EMAIL_FROM, to: [email], subject, text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("No se pudo enviar la invitación. Revisa la configuración de correo y vuelve a intentarlo.");
}
import { absoluteAppUrl, parseAppOrigin } from "@/lib/utils/app-url";
