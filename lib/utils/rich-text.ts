import "server-only";
import sanitizeHtml from "sanitize-html";

const richTextOptions: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "h2", "h3", "span", "a"],
  allowedAttributes: { a: ["href", "target", "rel"], p: ["style"], h2: ["style"], h3: ["style"], span: ["style"] },
  allowedStyles: {
    p: { "text-align": [/^(left|center|right)$/] },
    h2: { "text-align": [/^(left|center|right)$/] },
    h3: { "text-align": [/^(left|center|right)$/] },
    span: {
      color: [/^#[\da-f]{3,8}$/i],
      "font-family": [/^(Arial|Georgia|Verdana|Tahoma|Courier New), (sans-serif|serif|monospace)$/i],
      "font-size": [/^(12|14|16|18|24|32)px$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
};

/** Limpia el HTML del editor y limita sus etiquetas, atributos, estilos y esquemas permitidos. */
export function sanitizeRichTextHtml(value: string) {
  return sanitizeHtml(value, richTextOptions);
}

/** Convierte el HTML enriquecido en texto plano para validar límites de longitud. */
export function richTextToPlainText(value: string) {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim();
}
