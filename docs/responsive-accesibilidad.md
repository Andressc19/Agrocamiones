# Responsive y accesibilidad de la tienda

Revisión: 6 de diciembre de 2026. Alcance: inicio, navegación, catálogo, detalle público, solicitud y footer. El administrador requiere una pasada específica posterior.

## Criterios y fuentes

No existe un tamaño WCAG obligatorio por modelo de dispositivo. La escala debe respetar preferencias de usuario, zoom, lectura y espacio disponible.

- [Reflow 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow): contenido ordinario adaptable a 320 píxeles CSS sin desplazamiento horizontal de toda la página.
- [Resize Text 1.4.4](https://www.w3.org/WAI/WCAG21/Understanding/resize-text): permitir ampliar el texto al 200 % sin pérdida de contenido o funcionalidad.
- [Text Spacing 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html): soportar ajustes de interlineado 1.5, espaciado entre párrafos 2em, letras .12em y palabras .16em, sin pérdida. No obliga a imponerlos como diseño predeterminado.
- [Target Size 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum): mínimo AA de 24 × 24 píxeles CSS o excepciones de espaciado. Objetivo propio: controles táctiles principales de 44 × 44.
- [web.dev: tipografía adaptable](https://web.dev/learn/design/typography): unidades relativas y mezcla de rem con viewport; evitar tamaño basado solamente en vw.

## Escala de diseño adoptada

Valores aproximados con tamaño raíz predeterminado de 16px; rem conserva la preferencia raíz del navegador.

| Uso | Tamaño | Pantallas pequeñas |
| --- | --- | --- |
| Texto y entradas | 1rem (16px) | Se conserva |
| Labels y ayuda | .875rem (14px) | Se conserva y permite envolver |
| Metadatos breves | .8125rem (13px) | Se conserva; no para instrucciones esenciales |
| Título de sección | 1.25rem (20px) | Se conserva |
| Hero | 2.125rem–3.5rem | Se limita el crecimiento, no el zoom |

Los breakpoints responden al contenido, no a modelos de teléfono. Catálogo y formularios colapsan columnas; el encabezado deja de ser sticky en móvil para no ocupar la pantalla al ampliar texto. Listas de selección tienen scroll local; en pantallas de poca altura se elimina ese límite para facilitar la navegación.

## Matriz de revisión visual pendiente

Anchos CSS: 320, 360, 390, 430, 768, 1024, 1440 y 1920. Incluir orientación horizontal (altura 320–480), zoom 200 % y 400 %, tamaño raíz 200 % y espaciado WCAG.

En cada caso: navegación y flyout, filtro móvil, productos con nombres largos, galería, campos de identificación, cinco fotografías, cantidades y lista larga, errores, foco de teclado y footer. No enviar mensajes reales de WhatsApp durante las pruebas visuales.

## Estado de verificación

Implementada una primera pasada CSS. La inspección visual automatizada está bloqueada: CUA informa «Local browser access is unavailable for this chat». No se declara conformidad WCAG ni matriz visual aprobada hasta completar las pruebas.
