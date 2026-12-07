# P01 · Guardar solicitud antes de WhatsApp

Incremento del 6 de diciembre de 2026, rama `feat/quote-request-persistence`.

## Comportamiento

En `/cotizacion`, el visitante puede combinar productos publicados con una pieza por identificar. Al guardar, el servidor valida datos y cantidades, obtiene nombres y SKU desde PostgreSQL y guarda una copia de la solicitud con código `SOL-000001`.

Las fotografías admiten JPG, PNG o WebP: hasta cinco y 4 MB combinados. Se conservan mediante el adaptador local existente; no son imágenes públicas del catálogo y su ruta requiere sesión administrativa.

El botón «Continuar por WhatsApp» guarda la solicitud y abre WhatsApp con el mensaje preparado, el código y la URL interna `/admin/requests/[id]`. El cliente debe confirmar el envío en WhatsApp. La solicitud guardada no cambia si modifica ese mensaje. La URL interna requiere sesión de administrador; no es un enlace público de seguimiento del cliente. Nombre y apellidos se capturan por separado, con validación por campo.

La misma clave de envío devuelve la solicitud existente al reintentar. Cambiar campos o productos genera una nueva intención de envío. Se limita a tres solicitudes por teléfono declarado cada diez minutos. El teléfono aún no está verificado: este límite no sustituye una protección perimetral contra abuso antes de producción.

## Datos y despliegue

Migraciones generadas con Drizzle: `0007_add_quote_requests` y `0008_split_request_customer_name`. No modifican cotizaciones formales ni pedidos. Aplicadas solo en la base local de revisión; deben ejecutarse en el entorno de destino antes de usar el flujo.

El almacenamiento de imágenes sigue siendo local; requiere un adaptador persistente compartido para un despliegue serverless. El destino se obtiene exclusivamente de `QUOTE_REQUEST_WHATSAPP_PHONE` en el servidor. La columna destination conserva una referencia histórica y no autoriza el envío: incluso al reintentar se usa la configuración actual. Si falta el destino o no es válido, el envío queda deshabilitado. El número personal de pruebas está solo en el .env local ignorado por Git.

## Pendiente del siguiente incremento

- Bandeja de solicitudes, estados y seguimiento administrativo.
- Crear cotización formal desde solicitud y precargar sus datos.
- Acceso de representantes con asignación y permisos.
- Verificación del contacto, respuesta del cliente y control de versiones.

## Verificación

Auditoría completa y prueba local de solicitud mixta con foto, reintento idempotente y rechazo de datos vacíos. La prueba usa el registro `SOL-000001`, identificado como «Prueba local de solicitud».
