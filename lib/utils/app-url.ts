/** Valida el origen público configurado, sin aceptar rutas, credenciales ni protocolos inseguros. */
export function parseAppOrigin(value: string | undefined) {
  if (!value) throw Error("Falta configurar APP_URL.");
  const url = new URL(value);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash || url.protocol !== "https:" && !(url.protocol === "http:" && local)) throw Error("APP_URL debe ser un origen HTTPS, sin rutas ni credenciales (HTTP solo en localhost).");
  return url.origin;
}

/** Construye enlaces externos desde APP_URL en el servidor, nunca desde cabeceras del cliente. */
export function absoluteAppUrl(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) throw Error("Ruta de aplicación no válida.");
  return new URL(path, parseAppOrigin(process.env.APP_URL)).href;
}
