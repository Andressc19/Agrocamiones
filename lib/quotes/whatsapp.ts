/**
 * Arma el link de WhatsApp (wa.me) con el mensaje ya escrito.
 * Si hay celular, abre el chat de ese número; si no, WhatsApp deja elegir el contacto.
 * Un celular colombiano de 10 dígitos que empieza por 3 recibe el indicativo 57.
 */
export function buildWhatsAppUrl(phone: string | null, message: string) {
  const text = encodeURIComponent(message);
  const digits = phone?.replace(/\D/g, "") ?? "";
  if (!digits) return `https://wa.me/?text=${text}`;
  const withCountry = digits.length === 10 && digits.startsWith("3") ? `57${digits}` : digits;
  return `https://wa.me/${withCountry}?text=${text}`;
}
