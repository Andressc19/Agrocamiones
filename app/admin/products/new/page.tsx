import { requirePermission } from "@/lib/users/access";
import { Suspense } from "react";
import { ProductForm } from "./product-form";
import { SectionLoading } from "@/components/ui/loading/section-loading";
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
  return <SectionLoading label="formulario de producto" variant="form" />;
}

async function ProductFormContent() {
  await requirePermission("productos.crear");
  const options = await getProductCatalogOptions();
  return <ProductForm {...options} />;
}
