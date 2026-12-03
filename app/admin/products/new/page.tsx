import Link from "next/link";
import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { ProductForm } from "./product-form";
import { db } from "@/lib/db";
import { categories, currencies } from "@/lib/db/schema";

export default function NewProductPage() {
  return (
    <main className="admin-page-content new-product-page">
      <Link className="back-link" href="/admin/products"><span aria-hidden="true">←</span>Volver a productos</Link>
      <section className="new-product-heading">
        <div>
          <span className="new-product-kicker">CATÁLOGO DE REPUESTOS</span>
          <h1>Agregar producto</h1>
          <p className="page-subtitle">Completa los datos por partes. Puedes volver a los pasos anteriores antes de guardar.</p>
        </div>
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
  const [activeCategories, activeCurrencies] = await Promise.all([
    db.select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ code: currencies.code, name: currencies.name })
      .from(currencies)
      .where(eq(currencies.isActive, true))
      .orderBy(asc(currencies.sortOrder), asc(currencies.code)),
  ]);

  return <ProductForm categories={activeCategories} currencies={activeCurrencies} />;
}
