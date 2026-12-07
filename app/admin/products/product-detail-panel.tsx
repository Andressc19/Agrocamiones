"use client";

import { PermissionGate } from "@/components/layout/admin-access";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Clock, Eye, Pencil, Settings2, Tag, X } from "lucide-react";
import styles from "./product-drawer.module.css";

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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissing = useRef(false);
  function closeDrawer() {
    if (dismissing.current) return;
    dismissing.current = true;
    const params = new URLSearchParams(window.location.search);
    params.delete("selected");
    router.replace(`/admin/products${params.size ? `?${params}` : ""}`, { scroll: false });
  }
  const primaryImage = product.images.find((item) => item.isPrimary) ?? product.images[0];
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const image = product.images.find((item) => item.url === selectedImageUrl) ?? primaryImage;
  const gallery = primaryImage ? [primaryImage, ...product.images.filter((item) => item !== primaryImage)] : [];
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
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialogRef} className={styles.drawer} aria-labelledby="product-detail-heading" onCancel={(event) => { event.preventDefault(); closeDrawer(); }} onClick={(event) => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDrawer(); } }}>
      <div className={styles.content}>
        <div className={styles.heading}><h2 id="product-detail-heading">Detalle del producto</h2><button type="button" onClick={closeDrawer} aria-label="Cerrar detalle del producto" autoFocus><X aria-hidden="true" /></button></div>
        <div className={styles.product}>
          <div className={styles.productTitle}><strong>{product.name}</strong><span className={product.isPublished ? "detail-status-published" : "detail-status-draft"}>{product.isPublished ? "Publicado" : "No publicado"}</span></div>
          <div className={styles.gallery}>
            <div className={styles.media}>{image ? <Image src={image.url} alt={image.altText ?? product.name} fill sizes="(max-width: 480px) 90vw, 432px" unoptimized /> : <div className="product-placeholder"><Box aria-hidden="true" /></div>}</div>
            {gallery.length > 1 && <div className={styles.thumbnails} role="group" aria-label="Imágenes del producto">
              {gallery.map((photo, index) => <button key={photo.url} type="button" aria-label={`Ver imagen ${index + 1} de ${product.name}`} aria-pressed={photo.url === image?.url} onClick={() => setSelectedImageUrl(photo.url)}><Image src={photo.url} alt="" fill sizes="76px" unoptimized /></button>)}
            </div>}
          </div>
        </div>

        <div className={styles.sections}>
          {sections.map(({ icon: Icon, title, text }) => (
            <section className={styles.section} key={title}>
              <span className={styles.sectionIcon}><Icon aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </section>
          ))}
        </div>

        <PermissionGate permission="productos.editar"><div className={styles.footer}><Link className={styles.editButton} href={`/admin/products/${product.id}/edit`}><Pencil aria-hidden="true" />Editar producto</Link></div></PermissionGate>
      </div>
    </dialog>
  );
}
