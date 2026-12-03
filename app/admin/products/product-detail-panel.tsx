"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronDown, Tag, Box, Eye, Clock, Settings2, Camera } from "lucide-react";
import { updateProduct } from "./new/actions";
import { FieldHelp } from "./field-help";
import { BrandPicker } from "./brand-picker";
import { RichTextEditor } from "./rich-text-editor";

type ProductDetail = {
  id: string;
  brandId: string | null;
  sku: string;
  name: string;
  brand: { name: string } | null;
  description: string | null;
  internalPrice: string | null;
  priceCurrency: string | null;
  isPublished: boolean;
  images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
  categories: Array<{ categoryId: string; category: { name: string } }>;
  identifiers: Array<{ identifierType: string; value: string }>;
  attributes: Array<{ name: string; value: string }>;
};

type CategoryOption = { id: string; name: string };
type CurrencyOption = { code: string; name: string };
type BrandOption = { id: string; name: string };
const initialState: { error?: string } = {};

function money(amount: string | null, currency: string | null) {
  if (amount === null || currency === null) return "Sin precio";
  try { return `${new Intl.NumberFormat("es-CO", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount))} ${currency}`; }
  catch { return `${currency} ${amount}`; }
}

function descriptionSummary(description: string | null) {
  return description?.replace(/<br\s*\/?\s*>/gi, " ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() || "Sin descripción";
}

export function ProductDetailPanel({ product, categories, currencies, brands }: { product: ProductDetail; categories: CategoryOption[]; currencies: CurrencyOption[]; brands: BrandOption[] }) {
  const [state, formAction, pending] = useActionState(updateProduct, initialState);
  const router = useRouter();
  const hasUnsavedChanges = useRef(false);
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const productCategories = product.categories.map((item) => item.category.name);
  const references = product.identifiers.filter((item) => item.identifierType === "reference").map((item) => item.value);
  const attributes = product.attributes.map((item) => `${item.name}: ${item.value}`);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || pending) return;
      const params = new URLSearchParams(window.location.search);
      if (!params.has("selected")) return;
      event.preventDefault();
      if (hasUnsavedChanges.current && !window.confirm("Hay cambios sin guardar. ¿Quieres cerrar el detalle y descartarlos?")) return;
      params.delete("selected");
      const query = params.toString();
      router.replace(`/admin/products${query ? `?${query}` : ""}`, { scroll: false });
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [pending, router]);

  return (
    <aside className="product-detail-panel quick-edit-panel" aria-labelledby="product-detail-heading">
      <form action={formAction} className="quick-edit-form" onChange={() => { hasUnsavedChanges.current = true; }}>
        <input type="hidden" name="productId" value={product.id} />
        <div className="detail-heading"><h2 id="product-detail-heading">Detalle del producto</h2></div>
        <div className="detail-product-card">
          <div className="detail-product-top"><strong>{product.name}</strong><span className={product.isPublished ? "detail-status-published" : "detail-status-draft"}>{product.isPublished ? "Publicado" : "No publicado"}</span></div>
          <div className="detail-product-visual">{previewUrl || image ? <Image src={previewUrl ?? image!.url} alt={image?.altText ?? product.name} fill sizes="260px" unoptimized /> : <div className="product-placeholder"><Box aria-hidden="true" /></div>}
            <label className="detail-image-picker" aria-label={previewUrl || image ? "Cambiar imagen del producto" : "Agregar imagen del producto"}>
              <input name="productImage" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                setPreviewUrl(file ? URL.createObjectURL(file) : null);
              }} />
              <span className="detail-image-camera"><Camera aria-hidden="true" /></span>
              <span className="sr-only">{previewUrl || image ? "Cambiar imagen del producto" : "Agregar imagen del producto"}</span>
            </label>
          </div>
          <div className="detail-product-price">{money(product.internalPrice, product.priceCurrency)}</div>
        </div>

        {state.error && <div className="form-alert quick-edit-alert" role="alert">{state.error}</div>}

        <div className="detail-sections quick-edit-sections">
          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Tag aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Información básica</strong><small>SKU: {product.sku}{product.brand ? ` · ${product.brand.name}` : ""}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields">
              <label className="quick-edit-field"><span>SKU</span><input name="sku" maxLength={80} required defaultValue={product.sku} /></label>
              <label className="quick-edit-field"><span>Nombre</span><input name="name" maxLength={200} required defaultValue={product.name} /></label>
              <div className="quick-edit-field"><span>Marca</span><BrandPicker brands={brands} selectedBrandId={product.brandId} selectedBrandName={product.brand?.name} compact /></div>
            </div></div>
          </details>

          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Box aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Categorías</strong><small>{productCategories.length ? productCategories.join(", ") : "Sin categoría asignada"}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields">
              {categories.length ? <div className="quick-edit-category-list">{categories.map((category) => <label key={category.id}><input type="checkbox" name="categoryIds" value={category.id} defaultChecked={product.categories.some((item) => item.categoryId === category.id)} /><span>{category.name}</span></label>)}</div> : <p className="quick-edit-hint">No hay categorías activas para asignar.</p>}
            </div></div>
          </details>

          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Eye aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Descripción</strong><small>{descriptionSummary(product.description)}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields"><div className="quick-edit-field"><span>Descripción</span><RichTextEditor key={product.id} name="description" initialValue={product.description} compact onChange={() => { hasUnsavedChanges.current = true; }} /></div></div></div>
          </details>

          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Clock aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Referencias</strong><small>{references.length ? references.join(", ") : "Sin referencias adicionales"}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields"><label className="quick-edit-field"><span>Una referencia por línea</span><textarea name="references" rows={4} maxLength={4000} defaultValue={references.join("\n")} /></label></div></div>
          </details>

          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Settings2 aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Características</strong><small>{attributes.length ? attributes.join(" · ") : "Sin características"}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields"><label className="quick-edit-field"><span>Una característica por línea (Dato: valor)</span><textarea name="attributes" rows={4} maxLength={24000} defaultValue={attributes.join("\n")} /></label></div></div>
          </details>

          <details className="detail-accordion">
            <summary><span className="detail-section-icon"><Tag aria-hidden="true" /></span><span className="detail-accordion-copy"><strong>Catálogo</strong><small>{money(product.internalPrice, product.priceCurrency)} · {product.isPublished ? "Publicado en catálogo público" : "Borrador interno"}</small></span><ChevronDown className="detail-chevron" aria-hidden="true" /></summary>
            <div className="detail-accordion-content"><div className="quick-edit-fields quick-edit-price-grid">
              <label className="quick-edit-field"><span>Moneda</span><select name="priceCurrency" defaultValue={product.priceCurrency ?? ""}><option value="">Selecciona</option>{currencies.map((currency) => <option key={currency.code} value={currency.code}>{currency.name} ({currency.code})</option>)}</select></label>
              <label className="quick-edit-field"><span>Precio interno</span><input name="internalPrice" type="number" min="0" step="0.01" defaultValue={product.internalPrice ?? ""} /></label>
              <label className="quick-edit-publish"><input type="checkbox" name="isPublished" defaultChecked={product.isPublished} /><span className="quick-edit-publish-copy"><span className="quick-edit-publish-heading"><strong>Mostrar producto en el catálogo público</strong><FieldHelp id={`edit-product-publication-${product.id}`} label="publicación del producto">Si lo activas, los clientes podrán ver la ficha del producto. El precio interno seguirá oculto.</FieldHelp></span></span></label>
            </div></div>
          </details>
        </div>

        <div className="quick-edit-footer"><button className={`primary-button${pending ? " quick-edit-saving" : ""}`} type="submit" disabled={pending}>{pending && <span className="quick-edit-spinner" aria-hidden="true" />}{pending ? "Guardando…" : "Guardar cambios"}</button></div>
      </form>
    </aside>
  );
}
