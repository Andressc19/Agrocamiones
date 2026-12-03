import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/lib/db/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Falta configurar DATABASE_URL en el archivo .env");
}

const globalForPostgres = globalThis as typeof globalThis & {
  agrocamionesPool?: Pool;
};

const pool =
  globalForPostgres.agrocamionesPool ??
  new Pool({ connectionString });

if (process.env.NODE_ENV !== "production") {
  globalForPostgres.agrocamionesPool = pool;
}

export const db = drizzle(pool, { schema });
