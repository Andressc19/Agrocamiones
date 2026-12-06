import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Configura DATABASE_URL para cargar el catálogo de prueba.");
}

const databaseHost = new URL(connectionString).hostname.toLowerCase();
const allowedHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "db"]);
if (!allowedHosts.has(databaseHost)) {
  throw new Error(`El seed solo se permite en una base local; host recibido: ${databaseHost}`);
}

const demoBrand = {
  name: "Marca de ejemplo",
  normalizedName: "marca de ejemplo",
};

const demoProducts = [
  {
    sku: "DEMO-FIL-2041",
    name: "Filtro de combustible",
    reference: "REF-DEMO-01",
    category: "Filtros",
    image: "/tienda/filtro-muestra.webp",
    alt: "Filtro de combustible de muestra",
  },
  {
    sku: "DEMO-LLA-1800",
    name: "Llanta agrícola",
    reference: "REF-DEMO-02",
    category: "Llantas",
    image: "/tienda/llanta-muestra.webp",
    alt: "Llanta agrícola de muestra",
  },
  {
    sku: "DEMO-FRE-5520",
    name: "Disco de freno",
    reference: "REF-DEMO-03",
    category: "Frenos",
    image: "/tienda/disco-muestra.webp",
    alt: "Disco de freno de muestra",
  },
];

const pool = new Pool({ connectionString });

try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const brandResult = await client.query(
      `INSERT INTO brands (name, normalized_name, is_active)
       VALUES ($1, $2, true)
       ON CONFLICT (normalized_name) DO UPDATE
         SET name = EXCLUDED.name, is_active = true, updated_at = now()
       RETURNING id`,
      [demoBrand.name, demoBrand.normalizedName],
    );
    const brandId = brandResult.rows[0].id;

    for (const [index, fixture] of demoProducts.entries()) {
      const categoryResult = await client.query(
        `INSERT INTO categories (name, is_active, sort_order)
         VALUES ($1, true, $2)
         ON CONFLICT (name) DO UPDATE
           SET is_active = true, updated_at = now()
         RETURNING id`,
        [fixture.category, index + 1],
      );
      const categoryId = categoryResult.rows[0].id;

      const productResult = await client.query(
        `INSERT INTO products (sku, name, brand_id, description, is_published)
         VALUES ($1, $2, $3, 'Producto de muestra para validar el catálogo local.', true)
         ON CONFLICT (sku) DO UPDATE
           SET name = EXCLUDED.name, brand_id = EXCLUDED.brand_id,
               description = EXCLUDED.description, is_published = true, updated_at = now()
         RETURNING id`,
        [fixture.sku, fixture.name, brandId],
      );
      const productId = productResult.rows[0].id;

      await client.query("DELETE FROM product_categories WHERE product_id = $1", [productId]);
      await client.query("DELETE FROM product_identifiers WHERE product_id = $1 AND identifier_type = 'reference'", [productId]);
      await client.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
      await client.query("INSERT INTO product_categories (product_id, category_id) VALUES ($1, $2)", [productId, categoryId]);
      await client.query(
        "INSERT INTO product_identifiers (product_id, identifier_type, value) VALUES ($1, 'reference', $2)",
        [productId, fixture.reference],
      );
      await client.query(
        `INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
         VALUES ($1, $2, $3, 0, true)`,
        [productId, fixture.image, fixture.alt],
      );
    }

    await client.query("COMMIT");
    console.log(`Se cargaron ${demoProducts.length} productos de prueba con imágenes en la base local.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
