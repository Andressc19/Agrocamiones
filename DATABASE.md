# Base de datos de desarrollo

## Decisión

Usamos PostgreSQL en desarrollo local y conservamos PostgreSQL como motor para el despliegue. Neon u otro PostgreSQL administrado podrá sustituir al servidor local cambiando `DATABASE_URL`; las tablas y migraciones de Drizzle serán las mismas. No se usará una API propietaria del proveedor para las operaciones del negocio.

Los esquemas se definen en `lib/db/schema.ts` y se aplican con migraciones de Drizzle. La base local contiene cuatro tablas de autenticación y siete del catálogo. DBeaver se usará para consultar tablas, registros y relaciones; no crear cambios manuales de esquema allí. El borrador funcional del catálogo está en `../documentacion/MODELO-CATALOGO-V0.md`.

## Preparar el entorno local

1. Instalar e iniciar Docker Desktop.
2. Copiar `.env.example` como `.env` en esta carpeta.
3. Ejecutar `npm run db:up`.
4. Conectar DBeaver a PostgreSQL con:
   - Host: `localhost`
   - Puerto: `5432`
   - Base de datos: `agrocamiones`
   - Usuario: `agrocamiones_dev`
   - Contraseña: `agrocamiones_local_only`
5. Generar y aplicar migraciones con `npm run db:generate` y `npm run db:migrate`.

Para abrir Drizzle Studio en el navegador: `npm run db:studio`.

## Crear la primera cuenta administradora

El registro público está desactivado. Desde `proyecto`, ejecuta:

```powershell
npx.cmd --yes auth@1.7.29 create-admin --config ./lib/auth.ts --email tu-correo@empresa.com --name "Tu nombre" --role admin
```

Better Auth pedirá la contraseña en el terminal. Usa una contraseña de al menos 12 caracteres. Luego inicia Next.js con `npm run dev` y entra en `http://localhost:3000/login`.

## Conexión en un despliegue futuro

La base administrada debe ser PostgreSQL. En Vercel se configurará `DATABASE_URL` por entorno (Preview y Production, y Development solo si se decide usar la nube en local). No copiar la URL de producción al `.env` local. Los cambios de estructura se llevan mediante migraciones versionadas.

El `.env` local está excluido de Git. `.env.example` solo contiene valores ficticios de desarrollo. `npm run db:down` detiene el contenedor y conserva sus datos; no uses `docker compose down -v` salvo que quieras borrar la base local completa.
