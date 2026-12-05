"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Clock, Eye, Pencil, Settings2, Tag } from "lucide-react";

type ProductDetail = {
  id: string;
  sku: string;
  name: string;
  brand: { name: string } | null;
  description: string | null;
  isPublished: boolean;
  images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
  categories: Array<{ categoryId: string; category: { name: string } }>;
  identifiers: Array<{ identifierType: string; value: string }>;
  attributes: Array<{ name: string; value: string }>;
};

function descriptionSummary(description: string | null) {
  return description?.replace(/<br\s*\/?\s*>/gi, " ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() || "Sin descripción";
}

/** Resumen de solo lectura del producto elegido; los cambios se hacen en la pantalla "Editar producto". */
export function ProductDetailPanel({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
  const productCategories = product.categories.map((item) => item.category.name);
  const references = product.identifiers.filter((item) => item.identifierType === "reference").map((item) => item.value);
  const attributes = product.attributes.map((item) => `${item.name}: ${item.value}`);
  const sections = [
    { icon: Tag, title: "Información básica", text: `SKU: ${product.sku}${product.brand ? ` · ${product.brand.name}` : ""}` },
    { icon: Box, title: "Categorías", text: productCategories.length ? productCategories.join(", ") : "Sin categoría asignada" },
    { icon: Eye, title: "Descripción", text: descriptionSummary(product.description) },
    { icon: Clock, title: "Referencias", text: references.length ? references.join(", ") : "Sin referencias adicionales" },
    { icon: Settings2, title: "Características", text: attributes.length ? attributes.join(" · ") : "Sin características" },
  ];

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const params = new URLSearchParams(window.location.search);
      if (!params.has("selected")) return;
      event.preventDefault();
      params.delete("selected");
      const query = params.toString();
      router.replace(`/admin/products${query ? `?${query}` : ""}`, { scroll: false });
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [router]);

  return (
    <aside className="product-detail-panel quick-edit-panel" aria-labelledby="product-detail-heading">
      <div className="quick-edit-form">
        <div className="detail-heading"><h2 id="product-detail-heading">Detalle del producto</h2></div>
        <div className="detail-product-card">
          <div className="detail-product-top"><strong>{product.name}</strong><span className={product.isPublished ? "detail-status-published" : "detail-status-draft"}>{product.isPublished ? "Publicado" : "No publicado"}</span></div>
          <div className="detail-product-visual">{image ? <Image src={image.url} alt={image.altText ?? product.name} fill sizes="260px" unoptimized /> : <div className="product-placeholder"><Box aria-hidden="true" /></div>}</div>
        </div>

        <div className="detail-sections quick-edit-sections">
          {sections.map(({ icon: Icon, title, text }) => (
            <section className="detail-section" key={title}>
              <span className="detail-section-icon"><Icon aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </section>
          ))}
        </div>

        <div className="quick-edit-footer"><Link className="primary-button" href={`/admin/products/${product.id}/edit`}><Pencil aria-hidden="true" />Editar producto</Link></div>
      </div>
    </aside>
  );
}
