import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { prepareCategoryMigration } from "./prepare-category-migration.mjs";

const environment = process.env.VERCEL_ENV;
if (environment !== "production") {
  console.log("Las vistas previas no migran la base de producción. Configura una base separada para probar cambios de esquema.");
} else {
  // Migra la misma base que usa la aplicación, sin elegir variables de otra integración.
  const configuredUrl = process.env.DATABASE_URL;
  if (!configuredUrl) throw Error("Falta DATABASE_URL para migrar producción.");
  const migrationUrl = new URL(configuredUrl);
  // Neon usa el mismo endpoint sin -pooler para conexiones directas; los locks de sesión
  // no deben ejecutarse a través del pooler transaccional.
  if (migrationUrl.hostname.endsWith(".neon.tech")) migrationUrl.hostname = migrationUrl.hostname.replace("-pooler.", ".");
  const client = new pg.Client({ connectionString: migrationUrl.href, connectionTimeoutMillis: 15_000 });
  await client.connect();
  let locked = false;
  try {
    // Serializa las migraciones de builds concurrentes, incluso sin migraciones previas.
    await client.query("SET statement_timeout = '120s'");
    await client.query("SELECT pg_advisory_lock(hashtext('agrocamiones-deploy-migrations'))");
    locked = true;
    await client.query("SET statement_timeout = 0");
    await prepareCategoryMigration(client, async (backup) => {
      const directory = path.resolve(".local-storage/migration-backups");
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, `categories-before-0004-${randomUUID()}.json`), JSON.stringify(backup), { flag: "wx", mode: 0o600 });
    });
    await migrate(drizzle(client), { migrationsFolder: "./lib/db/migrations" });
    console.log("Migraciones de producción aplicadas. Continúa la compilación.");
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock(hashtext('agrocamiones-deploy-migrations'))").catch(() => {});
    await client.end();
  }
}
