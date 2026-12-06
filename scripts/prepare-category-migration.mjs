import "dotenv/config";
import { randomUUID } from "node:crypto";
import { mkdir, open } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

/**
 * Consolida categorías legadas antes de 0004, en una transacción y con respaldo obligatorio.
 * Conserva la categoría activa más antigua y todas las asociaciones. Si ya existe normalized_name,
 * no modifica nada. El callback debe persistir el respaldo antes de que se cambien las filas.
 */
export async function prepareCategoryMigration(client, persistBackup) {
  await client.query("BEGIN");
  try {
    const { rows: [table] } = await client.query("SELECT to_regclass('categories') AS id");
    if (!table.id) {
      await client.query("COMMIT");
      return { merged: 0, renamed: 0 };
    }
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query("LOCK TABLE categories, product_categories IN ACCESS EXCLUSIVE MODE");
    const { rows: [column] } = await client.query("SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = 'categories'::regclass AND attname = 'normalized_name' AND NOT attisdropped) AS present");
    if (column.present) {
      await client.query("COMMIT");
      return { merged: 0, renamed: 0 };
    }

    const { rows: categories } = await client.query("SELECT * FROM categories ORDER BY is_active DESC, created_at ASC, id ASC");
    // La agrupación usa lower(normalize(...)) de PostgreSQL, igual que la migración 0004.
    const { rows: normalized } = await client.query(`
      SELECT id, clean_name, lower(clean_name) AS key
      FROM (SELECT id, btrim(regexp_replace(normalize(name, NFKC), '[[:space:]]+', ' ', 'g')) AS clean_name FROM categories) names
    `);
    const byId = new Map(normalized.map((category) => [category.id, category]));
    const keepers = new Map();
    const sourceIds = [];
    const targetIds = [];
    const renames = [];
    for (const category of categories) {
      const normalized = byId.get(category.id);
      if (!normalized.clean_name || normalized.clean_name.length > 120) {
        throw new Error(`La categoría ${category.id} necesita un nombre válido antes de migrar.`);
      }
      const keeper = keepers.get(normalized.key);
      if (keeper) {
        sourceIds.push(category.id);
        targetIds.push(keeper);
      } else {
        keepers.set(normalized.key, category.id);
        if (category.name !== normalized.clean_name) renames.push({ id: category.id, name: normalized.clean_name });
      }
    }

    if (sourceIds.length || renames.length) {
      const { rows: associations } = await client.query("SELECT * FROM product_categories ORDER BY product_id, category_id");
      await persistBackup({ version: 1, createdAt: new Date().toISOString(), categories, associations,
        merges: sourceIds.map((id, index) => ({ sourceId: id, targetId: targetIds[index] })), renames });
      if (sourceIds.length) {
        await client.query(`
          INSERT INTO product_categories (product_id, category_id, created_at)
          SELECT pc.product_id, mapping.target_id, min(pc.created_at)
          FROM product_categories pc
          JOIN unnest($1::uuid[], $2::uuid[]) AS mapping(source_id, target_id) ON mapping.source_id = pc.category_id
          GROUP BY pc.product_id, mapping.target_id
          ON CONFLICT (product_id, category_id) DO UPDATE
          SET created_at = least(product_categories.created_at, EXCLUDED.created_at)
        `, [sourceIds, targetIds]);
        await client.query("DELETE FROM product_categories WHERE category_id = ANY($1::uuid[])", [sourceIds]);
        await client.query("DELETE FROM categories WHERE id = ANY($1::uuid[])", [sourceIds]);
      }
      for (const rename of renames) {
        await client.query("UPDATE categories SET name = $1 WHERE id = $2", [rename.name, rename.id]);
      }
    }
    await client.query("COMMIT");
    return { merged: sourceIds.length, renamed: renames.length };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function run() {
  if (!process.env.DATABASE_URL) throw new Error("Falta configurar DATABASE_URL.");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const result = await prepareCategoryMigration(client, async (backup) => {
      const directory = path.resolve(".local-storage", "migration-backups");
      await mkdir(directory, { recursive: true });
      const filename = path.join(directory, `categories-before-0004-${randomUUID()}.json`);
      const file = await open(filename, "wx", 0o600);
      try {
        await file.writeFile(JSON.stringify(backup, null, 2), "utf8");
        await file.sync();
      } finally {
        await file.close();
      }
      console.log(`Respaldo de categorías: ${filename}`);
    });
    console.log(`Preparación de categorías: ${result.merged} duplicadas consolidadas, ${result.renamed} nombres normalizados.`);
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
