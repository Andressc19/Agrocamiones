import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getPublicCatalog, getPublicProduct } from "@/lib/catalog/public-queries";
import { parsePublicCatalogFilters } from "@/lib/catalog/public-urls";
import { ProductDetail } from "../../components/templates/product-detail";
import { StoreLoading } from "../../components/templates/store-loading";

export const metadata: Metadata = { title: "Detalle del producto | Agrocamiones", description: "Consulta imágenes, referencias y características del producto y agrégalo a tu cotización." };

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const product = await getPublicProduct(id);
  if (!product) notFound();
  const { categories, brands } = await getPublicCatalog(parsePublicCatalogFilters({}));
  return <ProductDetail key={product.id} product={product} categories={categories} brands={brands} />;
}

export default function ProductPage(props: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<StoreLoading currentPage="catalog" />}><ProductContent {...props} /></Suspense>;
}
