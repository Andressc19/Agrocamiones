import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { prepareCategoryMigration } from "./prepare-category-migration.mjs";

const connectionString = process.env.TEST_DATABASE_URL;
const options = { skip: !connectionString };
const migration = await readFile(new URL("../lib/db/migrations/0004_add_category_normalized_name.sql", import.meta.url), "utf8");

async function fixture(t) {
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(connectionString).hostname), "Las pruebas solo permiten PostgreSQL local.");
  const client = new pg.Client({ connectionString });
  await client.connect();
  t.after(() => client.end());
  // Todas las lecturas y escrituras de la preparación y de 0004 quedan en tablas temporales.
  await client.query(`
    CREATE TEMP TABLE categories (
      id uuid PRIMARY KEY, name varchar(120) UNIQUE NOT NULL, description text,
      is_active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TEMP TABLE product_categories (
      product_id uuid NOT NULL, category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(product_id, category_id)
    )
  `);
  return client;
}

async function category(client, name, active = true, createdAt = "2020-01-01", description = null) {
  const id = randomUUID();
  await client.query("INSERT INTO categories(id,name,is_active,created_at,description) VALUES ($1,$2,$3,$4,$5)", [id, name, active, createdAt, description]);
  return id;
}

test("0004 migra variantes de mayúsculas y conserva todas las asociaciones y el respaldo", options, async (t) => {
  const client = await fixture(t);
  const inactive = await category(client, "filtros", false, "2019-01-01", "Descripción de la categoría antigua");
  const keeper = await category(client, "Filtros", true, "2020-01-01", "Descripción conservada");
  const duplicate = await category(client, "FILtros", true, "2021-01-01");
  const other = await category(client, "Llantas");
  const productA = randomUUID();
  const productB = randomUUID();
  await client.query("INSERT INTO product_categories(product_id,category_id) VALUES ($1,$3),($1,$4),($1,$5),($2,$5),($2,$6)", [productA, productB, inactive, keeper, duplicate, other]);
  let backup;
  assert.deepEqual(await prepareCategoryMigration(client, async (value) => { backup = value; }), { merged: 2, renamed: 0 });
  await client.query(migration);
  const { rows } = await client.query("SELECT id,name,normalized_name,description,is_active FROM categories ORDER BY name");
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { id: keeper, name: "Filtros", normalized_name: "filtros", description: "Descripción conservada", is_active: true });
  const { rows: links } = await client.query("SELECT product_id,category_id FROM product_categories");
  assert.equal(links.length, 3);
  assert.ok(links.some((link) => link.product_id === productA && link.category_id === keeper));
  assert.ok(links.some((link) => link.product_id === productB && link.category_id === keeper));
  assert.ok(links.some((link) => link.product_id === productB && link.category_id === other));
  assert.equal(backup.categories.length, 4);
  assert.equal(backup.associations.length, 5);
  assert.equal(backup.categories.find((row) => row.id === inactive).description, "Descripción de la categoría antigua");
  assert.deepEqual(new Set(backup.merges.map((row) => row.targetId)), new Set([keeper]));
  await assert.rejects(client.query("INSERT INTO categories(id,name,normalized_name) VALUES ($1,'FILtros','filtros')", [randomUUID()]), { code: "23505" });
});

test("normaliza espacios y Unicode antes de agrupar, sin reactivar grupos inactivos", options, async (t) => {
  const client = await fixture(t);
  const keeper = await category(client, "  Ｆｉｌｔｒｏｓ  de\taceite  ", false, "2019-01-01");
  await category(client, "FILTROS de aceite", false, "2020-01-01");
  let backup;
  assert.deepEqual(await prepareCategoryMigration(client, async (value) => { backup = value; }), { merged: 1, renamed: 1 });
  await client.query(migration);
  const { rows: [saved] } = await client.query("SELECT id,name,is_active,normalized_name FROM categories");
  assert.deepEqual(saved, { id: keeper, name: "Filtros de aceite", is_active: false, normalized_name: "filtros de aceite" });
  assert.equal(backup.renames[0].name, "Filtros de aceite");
});

test("no escribe respaldo ni modifica una base sin duplicados", options, async (t) => {
  const client = await fixture(t);
  const id = await category(client, "Motor");
  assert.deepEqual(await prepareCategoryMigration(client, async () => { assert.fail("No necesita respaldo"); }), { merged: 0, renamed: 0 });
  await client.query(migration);
  assert.equal((await client.query("SELECT id FROM categories")).rows[0].id, id);
});

test("si falla el respaldo, revierte la preparación y conserva las asociaciones", options, async (t) => {
  const client = await fixture(t);
  const a = await category(client, "Filtros");
  const b = await category(client, "FILTROS");
  const product = randomUUID();
  await client.query("INSERT INTO product_categories(product_id,category_id) VALUES ($1,$2),($1,$3)", [product, a, b]);
  await assert.rejects(prepareCategoryMigration(client, async () => { throw new Error("Disco lleno"); }), /Disco lleno/);
  assert.equal((await client.query("SELECT count(*)::int AS count FROM categories")).rows[0].count, 2);
  assert.equal((await client.query("SELECT count(*)::int AS count FROM product_categories")).rows[0].count, 2);
});

test("una segunda ejecución después de 0004 no toca categorías ni pide respaldo", options, async (t) => {
  const client = await fixture(t);
  const id = await category(client, "Filtros");
  await client.query(migration);
  assert.deepEqual(await prepareCategoryMigration(client, async () => { assert.fail("No debe preparar una base ya migrada"); }), { merged: 0, renamed: 0 });
  assert.deepEqual((await client.query("SELECT id,name,normalized_name FROM categories")).rows[0], { id, name: "Filtros", normalized_name: "filtros" });
});

test("un error de SQL después de trasladar asociaciones revierte todos los cambios", options, async (t) => {
  const client = await fixture(t);
  await category(client, "Filtros", true, "2019-01-01");
  const duplicate = await category(client, "FILTROS", true, "2020-01-01");
  const product = randomUUID();
  await client.query("INSERT INTO product_categories(product_id,category_id) VALUES ($1,$2)", [product, duplicate]);
  await client.query(`
    CREATE FUNCTION pg_temp.reject_category_removal() RETURNS trigger LANGUAGE plpgsql AS
    $$ BEGIN RAISE EXCEPTION 'Fallo de SQL simulado'; END $$;
    CREATE TRIGGER reject_removal BEFORE DELETE ON categories FOR EACH ROW EXECUTE FUNCTION pg_temp.reject_category_removal()
  `);
  await assert.rejects(prepareCategoryMigration(client, async () => {}), /Fallo de SQL simulado/);
  assert.equal((await client.query("SELECT count(*)::int AS count FROM categories")).rows[0].count, 2);
  assert.deepEqual((await client.query("SELECT product_id,category_id FROM product_categories")).rows, [{ product_id: product, category_id: duplicate }]);
});

test("una base vacía anterior a 0001 no necesita preparación", options, async (t) => {
  const client = new pg.Client({ connectionString });
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(connectionString).hostname));
  await client.connect();
  t.after(() => client.end());
  // Un esquema temporal sin tablas impide que to_regclass encuentre tablas públicas.
  await client.query("CREATE TEMP TABLE isolated_marker(id int); SET search_path TO pg_temp");
  assert.deepEqual(await prepareCategoryMigration(client, async () => { assert.fail("No necesita respaldo"); }), { merged: 0, renamed: 0 });
});
