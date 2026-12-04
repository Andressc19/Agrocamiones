# Agrocamiones

Aplicación web para administrar el catálogo de repuestos. Está construida con **Next.js, TypeScript, PostgreSQL, Drizzle ORM y Better Auth**. Next.js sirve la interfaz y el backend; no hay un servicio separado.

## Estado

Funcionan el acceso de administrador, el inicio del panel y el catálogo: listar, buscar, crear y editar productos, con imágenes, marcas, categorías, precios y monedas. El resto de módulos (inventario, ventas, cotizaciones, pedidos y pagos) está pendiente. Las imágenes se guardan localmente; antes de desplegar habrá que conectarlas a Vercel Blob.

## Inicio rápido (Windows)

Requisitos: Node.js 22 LTS, npm y Docker Desktop.

Desde PowerShell, en esta carpeta:

```powershell
npm ci
Copy-Item .env.example .env
```

En `.env`, reemplaza `BETTER_AUTH_SECRET` por un valor aleatorio de al menos 32 caracteres. Luego inicia y prepara la base de datos:

```powershell
npm run db:up
npm run db:migrate
```

Crea una cuenta administradora (el comando pedirá la contraseña):

```powershell
npx.cmd --yes auth@1.7.29 create-admin --config ./lib/auth.ts --email tu-correo@empresa.com --name "Tu nombre" --role admin
```

Inicia la aplicación y abre [localhost:3000/login](http://localhost:3000/login):

```powershell
npm run dev
```

## Comandos útiles

- `npm run lint` y `npx tsc --noEmit`: revisar lint y tipos.
- `npm run db:down`: detener PostgreSQL sin borrar los datos.
- `npm run db:studio`: abrir Drizzle Studio.
- `npm run db:generate`: generar una migración después de cambiar `lib/db/schema.ts`.
- `npm run db:migrate`: aplicar migraciones.

Para explorar la base visualmente, conecta DBeaver a `localhost:5432`; los datos de conexión están en `.env.example`. No cambies el esquema manualmente desde DBeaver.

## Para continuar el desarrollo

- [`../documentacion/ESTADO-PROYECTO.md`](../documentacion/ESTADO-PROYECTO.md): estado y próximos pasos.
- [`../documentacion/hu_source/sections/decisions.md`](../documentacion/hu_source/sections/decisions.md): decisiones funcionales.
- [`../documentacion/hu_source/hus/`](../documentacion/hu_source/hus/): historias de usuario editables.
- [`DATABASE.md`](DATABASE.md): configuración y modelo de la base de datos.
- [`AGENTS.md`](AGENTS.md): instrucciones del proyecto para desarrollo con IA.

Antes de cambiar una regla del negocio, revisa las historias y decisiones. Protege cada operación del servidor según el rol y no expongas precios internos al cliente. Usa commits pequeños con Conventional Commits, por ejemplo `feat(catalog): manage categories`.

La base local usa Docker Compose. `.env` y las imágenes locales están excluidos de Git; cada desarrollador configura su propio `.env`. Vercel todavía no está conectado.
