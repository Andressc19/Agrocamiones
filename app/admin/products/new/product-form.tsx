"use client";
import styles from "./product-editor.module.css";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { createProduct, updateProduct } from "./actions";
import type { ProductFormField } from "./types";
import { FieldHelp } from "../field-help";
import { CategoryPicker } from "./category-picker";
import { BrandPicker } from "../brand-picker";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ProductImageGallery, type SavedProductImage } from "./product-image-gallery";

type CategoryOption = { id: string; name: string };
type BrandOption = { id: string; name: string };
type FieldErrors = Partial<Record<ProductFormField, string>>;
/** Datos guardados de un producto para abrir el formulario en modo edición. */
export type EditableProduct = {
  id: string;
  sku: string;
  name: string;
  brandId: string | null;
  brandName: string | null;
  description: string | null;
  isPublished: boolean;
  categories: CategoryOption[];
  images: SavedProductImage[];
  references: string[];
  attributes: string[];
};

const PRODUCT_TABS = [
  { id: "general", label: "General" },
  { id: "advanced", label: "Avanzado" },
] as const;
type ProductTab = (typeof PRODUCT_TABS)[number]["id"];

/**
 * Pestaña en la que aparece cada campo, en el orden en que se muestran.
 * `null` indica que el campo está en la columna lateral, visible en todas las pestañas.
 */
const FIELD_TAB = {
  name: "general",
  sku: "general",
  brand: "general",
  description: "general",
  price: "general",
  currency: "general",
  references: "advanced",
  attributes: "advanced",
  images: null,
  categories: null,
} as const satisfies Record<ProductFormField, ProductTab | null>;
const FIELD_ORDER = Object.keys(FIELD_TAB).filter(isProductFormField);

const SKU_PREFIX_LENGTH = 3;
const SKU_MAX_LENGTH = 80;
const SKU_CODE_MAX_LENGTH = SKU_MAX_LENGTH - SKU_PREFIX_LENGTH - 1;
/** Campos que reciben el foco al mostrar un error; los botones (como el icono de ayuda) solo si no hay ninguno. */
const FOCUSABLE_SELECTOR = "input:not([type=hidden]), select, textarea, [contenteditable=true]";

/** Separa un SKU guardado como "LIC-123" en prefijo y resto; si tiene otro formato, queda todo en el segundo campo. */
function splitSku(sku: string) {
  const match = sku.match(/^([0-9A-Za-z]{3})-(.+)$/);
  return match ? { prefix: match[1].toUpperCase(), code: match[2] } : { prefix: "", code: sku };
}

function isProductFormField(value: string | undefined): value is ProductFormField {
  return value !== undefined && Object.hasOwn(FIELD_TAB, value);
}

function formText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function formLines(formData: FormData, name: string) {
  return formText(formData, name).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function validateProductForm(formData: FormData, { checkSku }: { checkSku: boolean }): FieldErrors {
  const errors: FieldErrors = {};

  if (!formText(formData, "name")) errors.name = "Escribe el nombre del producto.";
  const hasNewImage = formData.getAll("productImages").some((file) => file instanceof File && file.size > 0);
  if (!hasNewImage && !formData.getAll("keptImageIds").length) errors.images = "Agrega al menos una imagen del producto.";
  if (!checkSku) {
    // Al editar sin tocar el SKU se conserva el guardado, aunque tenga un formato antiguo.
  } else if (formText(formData, "skuPrefix").length !== SKU_PREFIX_LENGTH) errors.sku = "El prefijo del SKU debe tener 3 letras o números.";
  else if (!formText(formData, "skuCode")) errors.sku = "Completa el resto del SKU después del prefijo.";

  const references = formLines(formData, "references");
  if (references.length > 20 || references.some((reference) => reference.length > 160)) {
    errors.references = "Puedes agregar hasta 20 referencias, de máximo 160 caracteres cada una.";
  }
  const attributes = formLines(formData, "attributes");
  const invalidAttribute = attributes.find((line) => {
    const separator = line.indexOf(":");
    return separator <= 0 || !line.slice(separator + 1).trim();
  });
  if (invalidAttribute) errors.attributes = `Revisa “${invalidAttribute}”: escribe cada característica como “Dato: valor”.`;
  else if (attributes.length > 20) errors.attributes = "Puedes agregar hasta 20 características.";

  return errors;
}

function FieldError({ field, message }: { field: ProductFormField; message?: string }) {
  if (!message) return null;
  return <span className="form-field-error" id={`product-${field}-error`} role="alert"><TriangleAlert aria-hidden="true" />{message}</span>;
}

function ProductCard({ title, description, help, children, field, className = "", required = false }: {
  title: string;
  required?: boolean;
  description?: string;
  help?: string;
  children: ReactNode;
  field?: ProductFormField;
  className?: string;
}) {
  const titleId = `product-card-${title.toLocaleLowerCase().replaceAll(" ", "-")}`;
  return (
    <section className={`product-card ${className}`.trim()} aria-labelledby={titleId} data-field={field}>
      <div className="product-card-heading">
        <h2 id={titleId}>{title}{required && " *"}</h2>
        {help && <FieldHelp id={`${titleId}-help`} label={title.toLocaleLowerCase()}>{help}</FieldHelp>}
      </div>
      {description && <p className="product-card-description">{description}</p>}
      {children}
    </section>
  );
}

export function ProductForm({ categories, brands, product }: { categories: CategoryOption[]; brands: BrandOption[]; product?: EditableProduct }) {
  const isEditing = Boolean(product);
  const [tab, setTab] = useState<ProductTab>("general");
  const [skuPrefix, setSkuPrefix] = useState(() => splitSku(product?.sku ?? "").prefix);
  const [skuCode, setSkuCode] = useState(() => splitSku(product?.sku ?? "").code);
  const [skuEdited, setSkuEdited] = useState(!product);
  const [isPublished, setIsPublished] = useState(product?.isPublished ?? false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const skuPrefixRef = useRef<HTMLInputElement>(null);
  const skuCodeRef = useRef<HTMLInputElement>(null);

  function errorProps(field: ProductFormField) {
    return fieldErrors[field]
      ? { "aria-invalid": true, "aria-describedby": `product-${field}-error` }
      : {};
  }

  function clearFieldError(field: ProductFormField) {
    if (!fieldErrors[field]) return;
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function focusField(field: ProductFormField) {
    window.requestAnimationFrame(() => {
      if (field === "sku") {
        const prefixComplete = skuPrefixRef.current?.value.length === SKU_PREFIX_LENGTH;
        (prefixComplete ? skuCodeRef.current : skuPrefixRef.current)?.focus();
        return;
      }
      const container = formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`);
      const target = field === "images" ? container?.querySelector<HTMLElement>(".product-image-gallery button") : (container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? container?.querySelector<HTMLElement>("button:not(.field-help-trigger)"));
      target?.focus();
    });
  }

  /** Muestra los errores, abre la pestaña del primer campo con error y lo enfoca. */
  function revealErrors(errors: FieldErrors) {
    setFieldErrors(errors);
    const firstField = FIELD_ORDER.find((field) => errors[field]);
    if (!firstField) return;
    const fieldTab = FIELD_TAB[firstField];
    if (fieldTab) setTab(fieldTab);
    focusField(firstField);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Se envía manualmente para que React no limpie el formulario si el servidor devuelve un error.
    event.preventDefault();
    if (pending) return;

    setFormError("");
    const formData = new FormData(event.currentTarget);
    const errors = validateProductForm(formData, { checkSku: skuEdited });
    if (FIELD_ORDER.some((field) => errors[field])) {
      revealErrors(errors);
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      const result = await (isEditing ? updateProduct : createProduct)({}, formData);
      if (!result.error) return;
      if (result.field) revealErrors({ [result.field]: result.error });
      else setFormError(result.error);
    });
  }

  function handleFieldChange(event: FormEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLElement)) return;
    const field = event.target.closest<HTMLElement>("[data-field]")?.dataset.field;
    if (isProductFormField(field)) clearFieldError(field);
  }

  function handleSkuPrefixChange(value: string) {
    setSkuEdited(true);
    // Si pegan el SKU completo (por ejemplo "FIL-2041"), se reparte entre los dos campos.
    const pastedSku = value.trim().match(/^([0-9a-z]{3})-?(.+)$/i);
    if (pastedSku) {
      setSkuPrefix(pastedSku[1].toUpperCase());
      setSkuCode(pastedSku[2].replace(/^-+/, "").slice(0, SKU_CODE_MAX_LENGTH));
      skuCodeRef.current?.focus();
      return;
    }
    setSkuPrefix(value.replace(/[^0-9a-z]/gi, "").toUpperCase().slice(0, SKU_PREFIX_LENGTH));
  }

  function handleSkuPrefixKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    skuCodeRef.current?.focus();
  }

  function handleSkuCodeKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Backspace" || event.currentTarget.value) return;
    event.preventDefault();
    skuPrefixRef.current?.focus();
  }

  function handleFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    // Enter en un campo de texto no guarda el producto; solo el botón "Guardar producto" lo hace.
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.type !== "submit") event.preventDefault();
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = PRODUCT_TABS.findIndex((item) => item.id === tab);
    const next = PRODUCT_TABS[(index + (event.key === "ArrowRight" ? 1 : -1) + PRODUCT_TABS.length) % PRODUCT_TABS.length];
    setTab(next.id);
    document.getElementById(`product-tab-${next.id}`)?.focus();
  }

  const composedSku = skuPrefix && skuCode.trim() ? `${skuPrefix}-${skuCode.trim()}` : "";
  const sku = skuEdited ? composedSku : (product?.sku ?? "");
  const title = isEditing ? "Editar producto" : "Nuevo producto";
  const cancelHref = product ? `/admin/products?selected=${product.id}` : "/admin/products";
  const tabsWithErrors = new Set(FIELD_ORDER.filter((field) => fieldErrors[field]).map((field) => FIELD_TAB[field]));

  return (
    <form ref={formRef} className={`product-form product-editor ${styles.editor}`} noValidate onSubmit={handleSubmit} onChange={handleFieldChange} onKeyDown={handleFormKeyDown}>
      <header className="product-editor-header">
        <h1>{title}</h1>
        <nav className="product-editor-breadcrumb" aria-label="Ruta">
          <Link href="/admin/products">Productos</Link>
          <span aria-hidden="true">/</span>
          <span className="product-editor-breadcrumb-current" aria-current="page">{title}</span>
        </nav>
      </header>

      {product && <input type="hidden" name="productId" value={product.id} />}
      {formError && <div className="form-alert" role="alert">{formError}</div>}

      <div className="product-editor-tabs" role="tablist" aria-label="Secciones del producto">
        {PRODUCT_TABS.map((item) => {
          const hasErrors = tabsWithErrors.has(item.id);
          return (
            <button
              key={item.id}
              id={`product-tab-${item.id}`}
              type="button"
              role="tab"
              className="product-editor-tab"
              aria-label={hasErrors ? `${item.label}, tiene errores` : item.label}
              aria-selected={tab === item.id}
              aria-controls={`product-panel-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={handleTabKeyDown}
            >
              {item.label}
              {hasErrors && <><span className="product-editor-tab-alert" aria-hidden="true" /><span className="product-editor-tab-tooltip" role="tooltip">Esta sección tiene campos por corregir.</span></>}
            </button>
          );
        })}
      </div>

      <div className="product-editor-layout">
        <div className="product-editor-main">
          <div id="product-panel-general" role="tabpanel" aria-labelledby="product-tab-general" className="product-editor-panel" hidden={tab !== "general"}>
            <ProductCard title="General" description="Los campos con * son obligatorios.">
              <div className="product-card-fields">
                <div className="form-field form-field-wide" data-field="name">
                  <div className="form-field-label-row">
                    <label htmlFor="product-name">Nombre del producto *</label>
                    <FieldHelp id="product-name" label="nombre del producto" placement="start">Es el nombre con el que el equipo y los clientes reconocen el repuesto, por ejemplo “Filtro de aceite”.</FieldHelp>
                  </div>
                  <input id="product-name" name="name" defaultValue={product?.name} required maxLength={200} placeholder="Ej. Filtro de aceite" {...errorProps("name")} />
                  <FieldError field="name" message={fieldErrors.name} />
                </div>
                <div className="form-field" data-field="sku">
                  <div className="form-field-label-row">
                    <label htmlFor="product-sku-prefix">SKU *</label>
                    <FieldHelp id="product-sku" label="SKU" placement="start">Es el código único que Agrocamiones usa para identificar y buscar este repuesto. Escribe el prefijo de 3 letras o números, pulsa Enter o Tab y completa el resto. El guion se agrega solo.</FieldHelp>
                  </div>
                  <div className="sku-fields">
                    <input
                      id="product-sku-prefix"
                      ref={skuPrefixRef}
                      name="skuPrefix"
                      className="sku-prefix-input"
                      value={skuPrefix}
                      onChange={(event) => handleSkuPrefixChange(event.currentTarget.value)}
                      onKeyDown={handleSkuPrefixKeyDown}
                      required
                      placeholder="FIL"
                      aria-label="Prefijo del SKU, 3 letras o números"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      {...errorProps("sku")}
                    />
                    <span className="sku-separator" aria-hidden="true">-</span>
                    <input
                      id="product-sku-code"
                      ref={skuCodeRef}
                      name="skuCode"
                      value={skuCode}
                      onChange={(event) => { setSkuEdited(true); setSkuCode(event.currentTarget.value.replace(/^-+/, "")); }}
                      onKeyDown={handleSkuCodeKeyDown}
                      required
                      maxLength={SKU_CODE_MAX_LENGTH}
                      placeholder="2041"
                      aria-label="Resto del SKU"
                      autoComplete="off"
                      spellCheck={false}
                      {...errorProps("sku")}
                    />
                  </div>
                  <input type="hidden" name="sku" value={sku} />
                  <FieldError field="sku" message={fieldErrors.sku} />
                </div>
                <div className="form-field" data-field="brand">
                  <div className="form-field-label-row">
                    <span>Marca</span>
                    <FieldHelp id="product-brand" label="marca">Busca la marca del fabricante. Si no aparece, un administrador puede agregarla en Configuración.</FieldHelp>
                  </div>
                  <BrandPicker brands={brands} selectedBrandId={product?.brandId} selectedBrandName={product?.brandName} />
                  <FieldError field="brand" message={fieldErrors.brand} />
                </div>
                <div className="form-field form-field-wide" data-field="description">
                  <div className="form-field-label-row">
                    <span>Descripción</span>
                    <FieldHelp id="product-description" label="descripción" placement="start">Detalles que ayudan a identificar el repuesto: uso, compatibilidad o diferencias con otros similares. Máximo 4000 caracteres.</FieldHelp>
                  </div>
                  <RichTextEditor name="description" initialValue={product?.description} ariaLabel="Descripción del repuesto" placeholder="Describe el repuesto para que el equipo pueda identificarlo." onChange={() => clearFieldError("description")} />
                  <FieldError field="description" message={fieldErrors.description} />
                </div>
              </div>
            </ProductCard>
          </div>

          <div id="product-panel-advanced" role="tabpanel" aria-labelledby="product-tab-advanced" className="product-editor-panel" hidden={tab !== "advanced"}>
            <ProductCard title="Referencias y características" description="Ayudan al equipo a reconocer el repuesto correcto." className="product-card-grow">
              <div className="product-card-fields">
                <div className="form-field form-field-wide" data-field="references">
                  <div className="form-field-label-row">
                    <label htmlFor="product-references">Otras referencias o códigos</label>
                    <FieldHelp id="product-references" label="otras referencias o códigos">Puedes agregar varias; escribe una por línea.</FieldHelp>
                  </div>
                  <textarea id="product-references" name="references" defaultValue={product?.references.join("\n")} rows={4} placeholder={"Una referencia por línea\nEj. OEM 3943374"} {...errorProps("references")} />
                  <FieldError field="references" message={fieldErrors.references} />
                </div>
                <div className="form-field form-field-wide" data-field="attributes">
                  <div className="form-field-label-row">
                    <label htmlFor="product-attributes">Características</label>
                    <FieldHelp id="product-attributes" label="características">Escribe cada dato como “Característica: valor”.</FieldHelp>
                  </div>
                  <textarea id="product-attributes" name="attributes" defaultValue={product?.attributes.join("\n")} rows={5} placeholder={"Una característica por línea\nMotor: Cummins ISF 3.8\nMedida: 12 pulgadas"} {...errorProps("attributes")} />
                  <FieldError field="attributes" message={fieldErrors.attributes} />
                </div>
              </div>
            </ProductCard>
          </div>
        </div>

        <aside className="product-editor-aside" aria-label="Imágenes, estado y categorías">
          <ProductCard title="Imágenes" required field="images" className="product-image-field" help="Puedes agregar hasta 8 imágenes JPG, PNG o WebP. El tamaño total combinado no debe superar 4 MB.">
            <ProductImageGallery savedImages={product?.images} />
            <FieldError field="images" message={fieldErrors.images} />
          </ProductCard>

          <section className="product-card" aria-labelledby="product-card-estado">
            <div className="product-card-heading">
              <h2 id="product-card-estado">Estado</h2>
              <span className={`product-status-dot${isPublished ? " is-published" : ""}`} aria-hidden="true" />
            </div>
            <Label className="product-status-option">
              <Switch name="isPublished" checked={isPublished} onCheckedChange={(checked) => setIsPublished(checked)} />
              <span className="product-status-label">Mostrar en el catálogo público</span>
              <FieldHelp id="product-publication" label="publicación del producto">Si lo activas, los clientes podrán ver la ficha del producto. El precio interno seguirá oculto.</FieldHelp>
            </Label>
            <p className="product-status-caption">{isPublished ? "Visible para los clientes." : "Oculto para los clientes."}</p>
          </section>

          <ProductCard title="Detalles del producto" field="categories">
            <div className="form-field">
              <div className="form-field-label-row">
                <span>Categorías</span>
                <FieldHelp id="product-categories" label="categorías" placement="start">Agrupan el producto en el catálogo. Puedes elegir varias. Si una no aparece, un administrador puede agregarla en Configuración.</FieldHelp>
              </div>
              <CategoryPicker categories={categories} initialSelected={product?.categories} />
              <FieldError field="categories" message={fieldErrors.categories} />
            </div>
          </ProductCard>
        </aside>
      </div>

      <div className="form-actions">
        <Link className="secondary-button" href={cancelHref}>Cancelar</Link>
        <button className="primary-button" type="submit" disabled={pending}>{pending ? "Guardando…" : isEditing ? "Guardar cambios" : "Guardar producto"}</button>
      </div>
    </form>
  );
}
