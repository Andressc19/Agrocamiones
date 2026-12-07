/** Lee el destino autorizado del servidor; nunca acepta destinos del cliente ni de la base. */
export function getRequestDestination() {
  const phone = process.env.QUOTE_REQUEST_WHATSAPP_PHONE?.trim();
  if (!phone || !/^[1-9]\d{7,14}$/.test(phone)) throw new Error("El canal de WhatsApp no está configurado. Intenta más tarde.");
  return phone;
}
