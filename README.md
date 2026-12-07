# Agrocamiones

Aplicación web para administrar el catálogo de repuestos. Está construida con **Next.js, TypeScript, PostgreSQL, Drizzle ORM y Better Auth**. Next.js sirve la interfaz y el backend; no hay un servicio separado.

## Estado

Para el estado trazable de requisitos y dependencias, consultar [Observabilidad local con StrictDoc y dependency-cruiser](docs/observabilidad.md). Las HU completas actualizadas con el cliente son la fuente funcional; el PDF antiguo del MVP no es el alcance vigente.

Las [notas de reunión](docs/reuniones/2026-12-07.md) conservan preguntas pendientes sobre pagos y vencimiento de reservas. No asumir sus respuestas al implementar inventario.

Funcionan el catálogo público sin precios, la selección para cotizar, el registro de solicitudes con fotografías y la atención por WhatsApp. El panel permite administrar productos, categorías, marcas, usuarios y permisos, además de crear y consultar cotizaciones. El flujo de cotización es parcial: faltan vínculo con solicitudes, versiones y respuesta completa del cliente. Pedidos, pagos, inventario y representantes siguen pendientes. Las imágenes se guardan localmente; el almacenamiento persistente para producción sigue pendiente.

## Inicio rápido (Windows)

Requisitos: Node.js 22.12 o superior, npm y Docker Desktop.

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
- `npm run audit`: revisar código muerto, duplicados, tipos, lint y migraciones Drizzle.
- `audit:database` comprueba la consistencia de las migraciones con Drizzle; no requiere una conexión activa. El proyecto no usa Supabase.
- `npm run db:down`: detener PostgreSQL sin borrar los datos.
- `npm run db:studio`: abrir Drizzle Studio.
- `npm run db:generate`: generar una migración después de cambiar `lib/db/schema.ts`.
- `npm run db:migrate`: aplicar migraciones.
- `npm run db:seed:demo`: agregar tres productos e imágenes de muestra a PostgreSQL local para revisar `/tienda`.

## Base de datos

En desarrollo usamos PostgreSQL local con Docker y Drizzle. El esquema está en `lib/db/schema.ts`; los cambios se guardan en migraciones versionadas. No modifiques el esquema manualmente desde DBeaver.

`npm run db:migrate` ejecuta primero una preparación para bases anteriores a `0004_add_category_normalized_name`. Agrupa categorías equivalentes por mayúsculas, Unicode y espacios, conserva la categoría activa más antigua (o la más antigua si todas están inactivas) y reúne sus asociaciones con productos sin repetirlas. Antes de modificar filas guarda las categorías originales, sus metadatos, asociaciones y correspondencias de IDs en `.local-storage/migration-backups/`, excluido de Git. Si no puede guardar el respaldo, revierte la operación. Las descripciones de categorías consolidadas quedan en ese respaldo; la categoría conservada mantiene sus metadatos.

Esta preparación no modifica bases que ya tienen `normalized_name`, ni reescribe migraciones o el historial de Drizzle. Para actualizar una base anterior, detén las escrituras de la aplicación durante `npm run db:migrate` y conserva el respaldo. Usa este comando completo en lugar de ejecutar `drizzle-kit migrate` directamente: la preparación y la aplicación de migraciones son pasos consecutivos.

`npm run test:category-migration` verifica esta preparación y la migración original usando exclusivamente tablas temporales. Requiere `TEST_DATABASE_URL` apuntando a PostgreSQL en `localhost` o `127.0.0.1`; si no está definida, las pruebas se omiten. Nunca uses una conexión de producción para estas pruebas.

Para explorar las tablas, conecta DBeaver a `localhost:5432` con los valores de `.env.example`. `npm run db:down` detiene el contenedor y conserva los datos; no uses `docker compose down -v` salvo que quieras borrar la base local completa.

Vercel está conectado al repositorio: los cambios en `master` publican producción y los PR generan vistas previas. Configura `DATABASE_URL` de Neon, `APP_URL`, `BETTER_AUTH_URL` y `BETTER_AUTH_SECRET` por entorno en Vercel. No copies los secretos de producción al `.env` local.

`vercel.json` ejecuta `npm run deploy:build`: auditorías, pruebas de permisos y perfil, migraciones pendientes y compilación. Una migración fallida detiene la publicación. Las migraciones se serializan con un bloqueo de PostgreSQL y Drizzle registra las aplicadas para no repetirlas. No se cargan datos de ejemplo automáticamente.

Solo `VERCEL_ENV=production` ejecuta migraciones. Las vistas previas no modifican el esquema de producción: para probar un PR con migraciones configura una rama/base Neon independiente en el entorno Preview y aplícalas allí antes de probarlo. No uses la base de producción para experimentar con esquemas de ramas.

GitHub Actions ejecuta las auditorías, pruebas y compilación en los PR y en `master`; también aplica las migraciones dos veces en PostgreSQL desechable para comprobar la instalación y la repetición. No requiere secretos de producción. En GitHub se puede configurar `checks` como comprobación obligatoria antes de fusionar.

Las migraciones deben ser compatibles con la versión anterior, que permanece activa durante el build. Un build fallido después de migrar no revierte el esquema. Los cambios destructivos requieren una entrega separada y revisión. Para bases legadas, la preparación de categorías puede guardar un respaldo en el filesystem del build; ese almacenamiento no es persistente, por lo que debe hacerse un respaldo externo antes de consolidar datos importantes.

## Trabajo entre desarrolladores

No hace falta convertir todas las historias de usuario en tareas por adelantado. Cuando alguien vaya a tomar una, pídele a la IA que la resuma como un cambio pequeño: resultado esperado, alcance, archivos probables y cómo verificarlo. Comparte ese resumen con el otro desarrollador y acuerden en un mensaje quién se encarga y qué archivos tocará. Para el desarrollador junior, mantén los pasos pequeños y explícitos; coordina con alguien con más experiencia los cambios de esquema, migraciones o autenticación.

Cada desarrollador trabaja en su propio clon o worktree; no compartan un mismo directorio. Coordinen especialmente cambios en dependencias, estilos globales, esquema y migraciones.

En PowerShell, parte de `master` actualizado y crea una rama por tarea:

```powershell
git switch master
git pull --ff-only origin master
git switch -c feat/catalogo/busqueda-marcas
```

Haz commits pequeños con Conventional Commits y sube la rama para abrir un Pull Request:

```powershell
git push -u origin feat/catalogo/busqueda-marcas
```

Antes de integrar, actualiza tu rama desde `origin/master`, resuelve los conflictos allí y ejecuta `npm run audit` más las verificaciones relevantes. No hagas commits directamente en `master`, no fuerces el push de ramas compartidas ni uses `git reset --hard` para resolver conflictos. Si ambas tareas requieren cambios en la base de datos o dependencias, coordinen el orden antes de generarlos.

## Para continuar el desarrollo

- [`../documentacion/ESTADO-PROYECTO.md`](../documentacion/ESTADO-PROYECTO.md): estado y próximos pasos.
- [`../documentacion/hu_source/sections/decisions.md`](../documentacion/hu_source/sections/decisions.md): decisiones funcionales.
- [`../documentacion/hu_source/hus/`](../documentacion/hu_source/hus/): historias de usuario editables.
- [`AGENTS.md`](AGENTS.md): instrucciones del proyecto para desarrollo con IA.

Antes de cambiar una regla del negocio, revisa las historias y decisiones. Protege cada operación del servidor según el rol y no expongas precios internos al cliente. Usa commits pequeños con Conventional Commits, por ejemplo `feat(catalog): manage categories`.

Las imágenes subidas desde la aplicación se guardan localmente durante el desarrollo; para conservarlas en Vercel hay que conectarlas a almacenamiento persistente. Las imágenes de ejemplo incluidas en `public/tienda` sí forman parte del despliegue.

## Checkout de revisión

Los cambios actuales se trabajan en `worktrees/review-cotizaciones`. Abrir VS Code no cambia la carpeta de otra terminal. Desde PowerShell:

```powershell
Set-Location "C:\Users\joseb\Desktop\Agrocamiones\worktrees\review-cotizaciones"
npm run dev:review
```

Abrir <http://localhost:3003/tienda>. Si el puerto ya está ocupado por este servidor, abrir la URL sin iniciar otro. Esta configuración solo escucha en localhost; no usar la IP de red ni asumir que el checkout `proyecto` contiene los mismos cambios.
