import Link from "next/link";
import { Suspense } from "react";
import { ProductForm } from "./product-form";
import { getProductCatalogOptions } from "@/lib/catalog/queries";

export default function NewProductPage() {
  return (
    <main className="admin-page-content new-product-page">
      <Link className="back-link" href="/admin/products"><span aria-hidden="true">←</span>Volver a productos</Link>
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
  const options = await getProductCatalogOptions();
  return <ProductForm {...options} />;
}
