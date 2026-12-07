import { requirePermission } from "@/lib/users/access";
import { Suspense } from "react";
import { ProductForm } from "./product-form";
import { getProductCatalogOptions } from "@/lib/catalog/queries";

export default function NewProductPage() {
  return (
    <main className="admin-page-content new-product-page">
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
  await requirePermission("productos.crear");
  const options = await getProductCatalogOptions();
  return <ProductForm {...options} />;
}
