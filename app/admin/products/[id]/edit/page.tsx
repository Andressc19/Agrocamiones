import { requirePermission } from "@/lib/users/access";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductForm, type EditableProduct } from "../../new/product-form";
import { getProductCatalogOptions, getProductForEdit } from "@/lib/catalog/queries";

type EditProductPageProps = { params: Promise<{ id: string }> };

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    <main className="admin-page-content new-product-page">
      <Suspense fallback={<SectionLoading label="formulario de producto" variant="form" />}>
        <EditProductFormContent params={params} />
      </Suspense>
    </main>
  );
}

async function EditProductFormContent({ params }: EditProductPageProps) {
  await requirePermission("productos.editar");
  const { id } = await params;
  const [product, options] = await Promise.all([getProductForEdit(id), getProductCatalogOptions()]);
  if (!product) notFound();

  const editableProduct: EditableProduct = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    brandId: product.brandId,
    brandName: product.brand?.name ?? null,
    description: product.description,
    isPublished: product.isPublished,
    categories: product.categories.map((item) => ({ id: item.categoryId, name: item.category.name })),
    images: product.images.map((image) => ({ id: image.id, url: image.url, isPrimary: image.isPrimary })),
    references: product.identifiers.filter((item) => item.identifierType === "reference").map((item) => item.value),
    attributes: product.attributes.map((item) => `${item.name}: ${item.value}`),
  };

  // `key` reinicia el formulario si se navega de un producto a otro.
  return <ProductForm key={product.id} categories={options.categories} brands={options.brands} product={editableProduct} />;
}
