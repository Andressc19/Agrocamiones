# Agrocamiones

Aplicación web para administrar el catálogo de repuestos de Agrocamiones. Este README sirve para preparar el entorno de desarrollo y ubicar las decisiones importantes del proyecto.

> El proyecto está en desarrollo. Hoy funcionan el acceso de administrador y el flujo de catálogo descrito abajo; el resto de los módulos visibles en la navegación todavía no está implementado.

## Estado funcional

- Inicio de sesión con Better Auth; el registro público está desactivado.
- Inicio del panel con un resumen real del catálogo.
- Catálogo de productos: búsqueda y filtros, alta en tres pasos, edición rápida, categorías, marcas normalizadas, monedas, referencias y características.
- Descripción con editor enriquecido; el servidor limpia el HTML antes de guardarlo.
- Imagen principal de producto: se guarda localmente en `.local-storage/product-images` durante el desarrollo.
- Inventario, ventas, cotizaciones, pedidos, pagos, reportes y mantenimiento de categorías aún están pendientes.

## Tecnologías y arquitectura

- **Next.js 16 (App Router), React 19 y TypeScript** para la interfaz y las funciones del servidor. No hay un backend separado: las páginas de servidor y Server Actions viven en la misma aplicación.
- **PostgreSQL** para los datos, con **Drizzle ORM/Drizzle Kit** para esquema y migraciones.
- **Better Auth** para inicio de sesión y roles.
- **CSS global** en `app/globals.css`; Tailwind CSS está instalado en el proyecto.
- **Docker Compose** para ejecutar PostgreSQL localmente.
- **Vercel** es el destino previsto, pero el proyecto aún no está conectado ni listo para producción. Las imágenes todavía usan almacenamiento local y se debe migrar a Vercel Blob antes de desplegar esa funcionalidad.

## Requisitos

- Node.js LTS compatible con Next.js 16 (recomendado: Node.js 22 LTS).
- npm, incluido con Node.js.
- Docker Desktop iniciado.
- Git.

## Preparar el entorno en Windows

Abre PowerShell en la carpeta `proyecto`:

```powershell
cd C:\ruta\a\Agrocamiones\proyecto
npm ci
Copy-Item .env.example .env
```

Abre `.env` y reemplaza `BETTER_AUTH_SECRET` por un valor aleatorio de al menos 32 caracteres. Mantén las credenciales de PostgreSQL como valores locales de desarrollo. No copies secretos reales a Git ni uses credenciales locales en producción.

Inicia PostgreSQL y aplica las migraciones versionadas que ya están en el repositorio:

```powershell
npm run db:up
npm run db:migrate
```

`db:up` inicia el contenedor `agrocamiones-db` en el puerto `5432`. Si el puerto ya está ocupado, cambia el puerto publicado en `compose.yaml` y el host/puerto de `DATABASE_URL` en `.env`.

### Crear el primer administrador

El sistema no tiene registro abierto. Crea la cuenta administradora desde `proyecto`:

```powershell
npx.cmd --yes auth@1.7.29 create-admin --config ./lib/auth.ts --email tu-correo@empresa.com --name "Tu nombre" --role admin
```

El comando solicita la contraseña en la terminal. Después, levanta la aplicación:

```powershell
npm run dev
```

Abre [http://localhost:3000/login](http://localhost:3000/login) e inicia sesión. La raíz `/` redirige al panel `/admin`.

## Comandos disponibles

| Comando | Uso |
| --- | --- |
| `npm run dev` | Inicia Next.js en modo desarrollo. |
| `npm run build` | Genera una compilación de producción local. |
| `npm run start` | Sirve la compilación después de `npm run build`. |
| `npm run lint` | Ejecuta ESLint. |
| `npx tsc --noEmit` | Comprueba tipos de TypeScript. |
| `npm run db:up` | Inicia PostgreSQL con Docker Compose. |
| `npm run db:down` | Detiene los servicios sin borrar el volumen de datos. |
| `npm run db:migrate` | Aplica las migraciones existentes. |
| `npm run db:generate` | Genera una migración nueva a partir de cambios en `lib/db/schema.ts`. |
| `npm run db:studio` | Abre Drizzle Studio para inspeccionar la base. |

Para revisar tablas y relaciones visualmente, conecta DBeaver a `localhost:5432`; las credenciales locales están en `.env.example`. No modifiques el esquema manualmente desde DBeaver: actualiza `lib/db/schema.ts`, genera la migración y aplícala con Drizzle.

## Estructura del proyecto

```text
proyecto/
├── app/
│   ├── admin/                 # Panel y catálogo
│   ├── api/                   # Rutas HTTP de Better Auth e imágenes
│   ├── login/                 # Inicio de sesión
│   └── globals.css            # Estilos globales
├── lib/
│   ├── auth/                  # Permisos
│   ├── catalog/               # Consultas del catálogo
│   ├── db/                    # Conexión, esquema y migraciones
│   └── storage/               # Adaptador de imágenes
├── public/                    # Assets estáticos
├── DATABASE.md                # Preparación y conexión de la base de datos
├── AGENTS.md                  # Reglas e instrucciones para trabajar con IA
└── compose.yaml               # PostgreSQL local
```

La documentación funcional y las historias están en la carpeta hermana `../documentacion/`. Los archivos más útiles para incorporarse son:

1. [`../documentacion/ESTADO-PROYECTO.md`](../documentacion/ESTADO-PROYECTO.md): alcance implementado, decisiones y próximos pasos.
2. [`../documentacion/hu_source/sections/decisions.md`](../documentacion/hu_source/sections/decisions.md): decisiones funcionales confirmadas y pendientes.
3. [`../documentacion/hu_source/hus/`](../documentacion/hu_source/hus/): historias editables; `../documentacion/out/` contiene documentos generados y no debe editarse manualmente.
4. [`DATABASE.md`](DATABASE.md): explicación y conexión de PostgreSQL.
5. [`AGENTS.md`](AGENTS.md): contexto y convenciones específicas de este repositorio.

## Flujo de trabajo

- Antes de cambiar comportamiento, revisa la historia y las decisiones funcionales relacionadas. Si algo no está confirmado, no lo presentes como una decisión ya tomada.
- La persona propietaria del producto es también quien desarrolla; trabajamos con una tarea activa y revisamos cada incremento antes de continuar. La metodología está en [`../documentacion/METODOLOGIA-ITERATIVA-IA.md`](../documentacion/METODOLOGIA-ITERATIVA-IA.md).
- Usa commits pequeños con [Conventional Commits](https://www.conventionalcommits.org/), por ejemplo `feat(catalog): add product category management` o `fix(auth): protect admin actions`.
- Para cambios en Next.js, consulta primero la documentación instalada en `node_modules/next/dist/docs/`, tal como indica `AGENTS.md`.
- Cada Server Action debe comprobar su propia sesión y el rol requerido. No confíes únicamente en ocultar botones o proteger el layout.
- El catálogo de clientes nunca debe mostrar precios internos.
- Las imágenes de desarrollo se guardan en `.local-storage/`, excluido de Git. No se comparten al clonar el repositorio.
- Para borrar completamente la base local y sus datos, `docker compose down -v` elimina el volumen. No uses esa opción para detener el servicio normalmente.

## Base de datos y despliegue

El esquema vive en `lib/db/schema.ts`; las migraciones versionadas están en `lib/db/migrations/`. La app usa PostgreSQL y lee `DATABASE_URL`, por lo que puede conectarse a PostgreSQL local o a un PostgreSQL administrado configurado por entorno. No hay una base conectada en Vercel todavía. Consulta [`DATABASE.md`](DATABASE.md) antes de cambiar la configuración.

Antes de un despliegue real se debe configurar PostgreSQL administrado, secretos por entorno, almacenamiento de imágenes compatible con Vercel y una revisión de seguridad y permisos.
