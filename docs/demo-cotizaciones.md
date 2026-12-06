# Referencia del demo del cliente

Cuando se menciona el «demo», la referencia es https://github.com/agrocamionesas-crypto/agrocamiones-digital.
Revisión del checkout local, archivo `app/admin/index.html`.

## Datos que guardaba la cotización

| Dato | PR 4 actual |
| --- | --- |
| Solicitud vinculada (`request_id`) | Pendiente |
| Moneda | Implementado |
| Vigencia | Implementado |
| Envío / transporte (`shipping_amount`) | Pendiente |
| Condiciones de pago (`payment_terms`) | Pendiente |
| Observaciones | Implementado como notas |
| Artículos: descripción, cantidad, precio unitario | Implementado mediante productos del catálogo |
| IVA por artículo (`tax_rate`) | Pendiente |
| Cuentas autorizadas (`payment_account_ids`) | Pendiente |

El demo mostraba subtotal neto, IVA, envío y total. El PR actual calcula cantidad por precio y suma los artículos.
El formulario actual guarda además nombre, teléfono, documento y correo del cliente directamente.

## Flujo del demo

Solicitud → asignación → cotización → aceptación → cuenta oficial → pago → comprobante → validación → venta.
Solo permitía editar borradores; para ajustar una cotización enviada ofrecía una nueva revisión.
Estos campos pendientes requieren acordar su persistencia y cálculo antes de agregar controles que aparenten guardarlos.
