# Cuentas administrativas, roles y activación

Decisión del 6 de diciembre de 2026: se adelantan los roles configurables administrativos de A-73, A-76, A-77, A-78 y A-79. Sustituye el aplazamiento de permisos configurables de D12 únicamente para el equipo administrativo. Los vendedores mantienen el perfil comercial separado; no se habilita su acceso con este incremento.

## Modelo y alcance

- El administrador principal existente conserva acceso completo; este flujo no puede crear otros administradores principales ni cambiar sus privilegios.
- Configuración → Roles permite crear y editar grupos de permisos conocidos. No se admiten claves inventadas. Usuarios y roles son exclusivos del administrador principal.
- Usuarios permite preparar cuentas con nombre, correo y rol, enviar o reenviar invitaciones, cambiar el rol y bloquear acceso. El bloqueo revoca invitaciones y cierra sesiones existentes. Al cambiar el rol también se cierran las sesiones de la cuenta.
- Productos: consultar, crear, editar/publicar. Cotizaciones y solicitudes: consultar; cotizaciones: crear, editar/rechazar. Configuración: consultar o modificar categorías y marcas.
- Cada acción de cambio requiere también consulta del mismo módulo. Las consultas y Server Actions comprueban los permisos actuales desde PostgreSQL; ocultar enlaces es solo presentación.
- Inventario, ventas y reportes siguen pendientes; no se ofrecen permisos que aparenten activar funciones inexistentes.

## Activación por correo

La cuenta queda pendiente sin identidad autenticable ni contraseña temporal. El administrador envía una invitación al correo registrado; la persona establece su contraseña de 12–128 caracteres y confirma su activación. No se inicia sesión automáticamente.

El token aleatorio de 256 bits vence a las 24 horas, solo se guarda su SHA-256 y se consume dentro de una transacción con bloqueo de fila. Un reenvío revoca el enlace anterior. Los reenvíos tienen una espera mínima de un minuto. La URL transporta el token en el fragmento y el formulario lo retira del historial visible, de modo que no se envía en la petición GET ni en el referente. Los accesos automáticos a enlaces de correo no consumen invitaciones: activarlas requiere enviar el formulario.

## Correo pendiente de configurar

Se preparó un adaptador de Resend, sin dependencias adicionales. Configurar `RESEND_API_KEY`, `INVITATION_EMAIL_FROM` con remitente verificado y `BETTER_AUTH_URL` con el origen autorizado (HTTPS en producción). Sin configuración se pueden preparar cuentas y roles, pero Enviar invitación permanece deshabilitado y el servidor rechaza envíos. No se generaron credenciales ni se enviaron correos durante la implementación.

## Base de datos

Las migraciones `0009_administrative_roles_and_invitations` y `0010_administrative_user_profile` agregan las tablas y los campos de perfil, conservando las cuentas existentes. Están aplicadas solo en la base local de revisión. Deben ejecutarse en el destino antes de desplegar este incremento.

## Datos y verificación de cuenta

Nombre y apellidos se capturan por separado; teléfono es opcional y no se considera un factor de autenticación. La tabla de usuarios permite buscar por nombre, correo o rol y consultar el detalle en un drawer. El detalle muestra permisos, fechas de creación, invitación y activación. Se pueden editar los datos personales; el correo permanece de solo lectura para no invalidar su verificación por un cambio administrativo.

Estado de acceso y verificación de correo son independientes: una invitación enviada no significa correo verificado. Se distinguen invitaciones sin enviar, enviadas y vencidas, y correos verificados o sin verificar. Las cuentas del equipo requieren tanto activación como correo verificado para acceder al panel. Las cuentas principales existentes conservan su acceso de arranque; el titular puede solicitar verificar su propio correo con el mecanismo de Better Auth. No se ofrece un interruptor administrativo para marcar correos como verificados.

La migración no intenta dividir automáticamente nombres históricos. Cuando faltan apellidos o teléfono, se muestra «Sin registrar» y pueden completarse desde el detalle.

Pruebas: `node --test scripts/administrative-permissions.test.mjs scripts/administrative-profile.test.mjs` valida permisos y datos/estados. `node --import tsx scripts/test-administrative-activation.mts` está restringido a la base local de revisión y comprueba activación concurrente, tokens vencidos/bloqueados, copia del perfil, APIs privilegiadas, URLs protegidas y rechazo de cuentas sin verificar. También consume un token de verificación real con el transporte de correo simulado; no envía mensajes ni deja cuentas de prueba.

## Revisión

Revisar permisos de cada rol antes de asignarlos. No se incorpora administración de vendedores, recuperación de contraseñas ni segundo factor en este incremento. El cambio de permisos de un rol se consulta en cada operación; si se retira un módulo, una sesión ya abierta pierde acceso a ese módulo.
