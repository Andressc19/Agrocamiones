import Link from "next/link";
import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { ProductForm } from "./product-form";
import { db } from "@/lib/db";
import { brands, categories, currencies } from "@/lib/db/schema";

export default function NewProductPage() {
  return (
    <main className="admin-page-content new-product-page">
      <Link className="back-link" href="/admin/products"><span aria-hidden="true">←</span>Volver a productos</Link>
      <section className="new-product-heading">
        <h1>Agregar producto</h1>
      </section>
      <Suspense fallback={<ProductFormFallback />}>
        <ProductFormContent />
      </Suspense>
    </main>
  );
}

function ProductFormFallback() {
  return <div className="panel product-form-loading" aria-label="Cargando formulario"><span /><span /><span /><span /></div>;
}

async function ProductFormContent() {
  const [activeCategories, activeCurrencies, activeBrands] = await Promise.all([
    db.select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ code: currencies.code, name: currencies.name })
      .from(currencies)
      .where(eq(currencies.isActive, true))
      .orderBy(asc(currencies.sortOrder), asc(currencies.code)),
    db.select({ id: brands.id, name: brands.name })
      .from(brands)
      .where(eq(brands.isActive, true))
      .orderBy(asc(brands.name)),
  ]);

  return <ProductForm categories={activeCategories} currencies={activeCurrencies} brands={activeBrands} />;
}
