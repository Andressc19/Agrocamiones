"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { createProduct } from "./actions";
import type { ProductFormField } from "./types";
import { FieldHelp } from "../field-help";
import { CategoryPicker } from "./category-picker";
import { BrandPicker } from "../brand-picker";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ProductImageGallery } from "./product-image-gallery";

type CategoryOption = { id: string; name: string };
type CurrencyOption = { code: string; name: string };
type BrandOption = { id: string; name: string };
type FieldErrors = Partial<Record<ProductFormField, string>>;

const STEP_LABELS = ["Información", "Precio y categorías", "Referencias y publicación"] as const;
const LAST_STEP = STEP_LABELS.length;

/** Paso del asistente en el que aparece cada campo, en el orden en que se muestran. */
const FIELD_STEP = {
  sku: 1,
  name: 1,
  brand: 1,
  description: 1,
  images: 1,
  price: 2,
  currency: 2,
  categories: 2,
  references: 3,
  attributes: 3,
} as const satisfies Record<ProductFormField, number>;
const FIELD_ORDER = Object.keys(FIELD_STEP).filter(isProductFormField);

const SKU_PREFIX_LENGTH = 3;
const SKU_MAX_LENGTH = 80;
const SKU_CODE_MAX_LENGTH = SKU_MAX_LENGTH - SKU_PREFIX_LENGTH - 1;
const PRICE_PATTERN = /^\d{1,12}(?:\.\d{1,2})?$/;
const FOCUSABLE_SELECTOR = "input:not([type=hidden]), select, textarea, [contenteditable=true], button";

function isProductFormField(value: string | undefined): value is ProductFormField {
  return value !== undefined && Object.hasOwn(FIELD_STEP, value);
}

function formText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function formLines(formData: FormData, name: string) {
  return formText(formData, name).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function hasErrors(errors: FieldErrors) {
  return FIELD_ORDER.some((field) => errors[field]);
}

function validateStep(step: number, formData: FormData): FieldErrors {
  const errors: FieldErrors = {};

  if (step === 1) {
    if (formText(formData, "skuPrefix").length !== SKU_PREFIX_LENGTH) errors.sku = "El prefijo del SKU debe tener 3 letras o números.";
    else if (!formText(formData, "skuCode")) errors.sku = "Completa el resto del SKU después del prefijo.";
    if (!formText(formData, "name")) errors.name = "Escribe el nombre del producto.";
  }

  if (step === 2) {
    const price = formText(formData, "internalPrice");
    const currency = formText(formData, "priceCurrency");
    if (price && !PRICE_PATTERN.test(price)) errors.price = "Escribe un precio positivo con máximo dos decimales, por ejemplo 125.00.";
    else if (price && !currency) errors.currency = "Elige la moneda del precio.";
    else if (currency && !price) errors.price = "Escribe el precio o deja la moneda sin seleccionar.";
  }

  if (step === 3) {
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
  }

  return errors;
}

function FieldError({ field, message }: { field: ProductFormField; message?: string }) {
  if (!message) return null;
  return <span className="form-field-error" id={`product-${field}-error`}>{message}</span>;
}

export function ProductForm({ categories, currencies, brands }: { categories: CategoryOption[]; currencies: CurrencyOption[]; brands: BrandOption[] }) {
  const [step, setStep] = useState(1);
  const [skuPrefix, setSkuPrefix] = useState("");
  const [skuCode, setSkuCode] = useState("");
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
      formRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    });
  }

  /** Muestra los errores, abre el paso del primer campo con error y lo enfoca. */
  function revealErrors(errors: FieldErrors) {
    setFieldErrors(errors);
    const firstField = FIELD_ORDER.find((field) => errors[field]);
    if (!firstField) return;
    setStep(FIELD_STEP[firstField]);
    focusField(firstField);
  }

  function validateSteps(from: number, to: number): FieldErrors {
    if (!formRef.current) return {};
    const formData = new FormData(formRef.current);
    let errors: FieldErrors = {};
    for (let current = from; current <= to; current += 1) errors = { ...errors, ...validateStep(current, formData) };
    return errors;
  }

  function goToStep(target: number) {
    if (target <= step) {
      setStep(target);
      return;
    }
    const errors = validateSteps(step, target - 1);
    if (hasErrors(errors)) {
      revealErrors(errors);
      return;
    }
    setFieldErrors({});
    setStep(target);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Se envía manualmente para que React no limpie el formulario si el servidor devuelve un error.
    event.preventDefault();
    if (pending) return;
    if (step < LAST_STEP) {
      goToStep(step + 1);
      return;
    }

    setFormError("");
    const errors = validateSteps(1, LAST_STEP);
    if (hasErrors(errors)) {
      revealErrors(errors);
      return;
    }
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await createProduct({}, formData);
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

  const sku = skuPrefix && skuCode.trim() ? `${skuPrefix}-${skuCode.trim()}` : "";

  return (
    <form ref={formRef} className="product-form" noValidate onSubmit={handleSubmit} onChange={handleFieldChange}>
      {formError && <div className="form-alert" role="alert">{formError}</div>}

      <nav className="wizard-progress" aria-label="Pasos para registrar el producto">
        {STEP_LABELS.map((label, index) => {
          const number = index + 1;
          return (
            <button type="button" className={`wizard-step ${step === number ? "wizard-step-current" : ""} ${step > number ? "wizard-step-complete" : ""}`} aria-current={step === number ? "step" : undefined} onClick={() => goToStep(number)} key={label}>
              <span className="wizard-step-number">{step > number ? "✓" : number}</span>
              <span className="wizard-step-label">{label}</span>
            </button>
          );
        })}
      </nav>
      <p className="wizard-step-caption" aria-live="polite">Paso {step} de {LAST_STEP}</p>

      <section className="form-section" data-step-content="1" hidden={step !== 1}>
        <div className="form-step-layout form-step-layout-product">
          <section className="form-subcard form-basic-card" aria-labelledby="product-info-title">
            <div className="form-section-heading">
              <span className="form-step">1</span>
              <div><h2 id="product-info-title">Información del repuesto</h2><p>Los campos con * son obligatorios.</p></div>
            </div>
            <div className="form-basic-fields">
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
                    onChange={(event) => setSkuCode(event.currentTarget.value.replace(/^-+/, ""))}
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
              <label className="form-field" data-field="name">
                <span>Nombre del producto *</span>
                <input id="product-name" name="name" required maxLength={200} placeholder="Ej. Filtro de aceite" {...errorProps("name")} />
                <FieldError field="name" message={fieldErrors.name} />
              </label>
              <div className="form-field" data-field="brand">
                <span>Marca</span>
                <BrandPicker brands={brands} />
                <FieldError field="brand" message={fieldErrors.brand} />
              </div>
              <div className="form-field form-field-wide" data-field="description">
                <span>Descripción</span>
                <RichTextEditor name="description" ariaLabel="Descripción del repuesto" placeholder="Describe el repuesto para que el equipo pueda identificarlo." onChange={() => clearFieldError("description")} />
                <FieldError field="description" message={fieldErrors.description} />
              </div>
            </div>
          </section>
          <section className="form-subcard product-image-field" aria-labelledby="product-image-heading" data-field="images">
            <div className="product-image-field-heading"><h3 id="product-image-heading">Imágenes del producto</h3><FieldHelp id="new-product-image" label="imágenes del producto">Puedes agregar hasta 8 imágenes JPG, PNG o WebP. El tamaño total combinado no debe superar 4 MB.</FieldHelp></div>
            <ProductImageGallery />
            <FieldError field="images" message={fieldErrors.images} />
          </section>
        </div>
      </section>

      <section className="form-section" data-step-content="2" hidden={step !== 2}>
        <div className="form-step-layout form-step-layout-price">
          <section className="form-subcard form-pricing-card" aria-labelledby="product-pricing-title">
            <div className="form-section-heading">
              <span className="form-step">2</span>
              <div><h2 id="product-pricing-title">Precio del repuesto</h2><p>El precio es interno y puedes agregarlo ahora o más adelante.</p></div>
            </div>
            <div className="form-grid form-grid-price">
              <label className="form-field" data-field="currency">
                <span>Moneda</span>
                <select id="product-currency" name="priceCurrency" defaultValue="" {...errorProps("currency")}>
                  <option value="">Selecciona una moneda</option>
                  {currencies.map((currency) => <option key={currency.code} value={currency.code}>{currency.name} ({currency.code})</option>)}
                </select>
                {!currencies.length && <small>No hay monedas activas configuradas.</small>}
                <FieldError field="currency" message={fieldErrors.currency} />
              </label>
              <label className="form-field" data-field="price">
                <span>Precio interno</span>
                <input id="product-price" name="internalPrice" type="number" min="0" step="0.01" inputMode="decimal" placeholder="Ej. 125.00" {...errorProps("price")} />
                <FieldError field="price" message={fieldErrors.price} />
              </label>
            </div>
          </section>
          <fieldset className="form-subcard category-fieldset" data-field="categories">
            <legend>Categorías</legend>
            <CategoryPicker categories={categories} />
            <FieldError field="categories" message={fieldErrors.categories} />
          </fieldset>
        </div>
      </section>

      <section className="form-section" data-step-content="3" hidden={step !== 3}>
        <div className="form-step-layout form-step-layout-details">
          <section className="form-subcard form-reference-card" aria-labelledby="product-references-title">
            <div className="form-section-heading">
              <span className="form-step">3</span>
              <div><h2 id="product-references-title">Referencias y características</h2><p>Ayudan al equipo a reconocer el repuesto correcto.</p></div>
            </div>
            <div className="form-grid">
              <div className="form-field" data-field="references">
                <div className="form-field-label-row">
                  <label htmlFor="product-references">Otras referencias o códigos</label>
                  <FieldHelp id="product-references" label="otras referencias o códigos">Puedes agregar varias; escribe una por línea.</FieldHelp>
                </div>
                <textarea id="product-references" name="references" rows={4} placeholder={"Una referencia por línea\nEj. OEM 3943374"} {...errorProps("references")} />
                <FieldError field="references" message={fieldErrors.references} />
              </div>
              <div className="form-field" data-field="attributes">
                <div className="form-field-label-row">
                  <label htmlFor="product-attributes">Características</label>
                  <FieldHelp id="product-attributes" label="características">Escribe cada dato como “Característica: valor”.</FieldHelp>
                </div>
                <textarea id="product-attributes" name="attributes" rows={4} placeholder={"Una característica por línea\nMotor: Cummins ISF 3.8\nMedida: 12 pulgadas"} {...errorProps("attributes")} />
                <FieldError field="attributes" message={fieldErrors.attributes} />
              </div>
            </div>
          </section>
          <section className="form-subcard form-publication-card" aria-labelledby="product-publication-title">
            <div className="form-subcard-heading">
              <h2 id="product-publication-title">Publicación</h2>
              <p>Elige si el producto aparecerá en el catálogo para clientes.</p>
            </div>
            <section className="publish-option">
              <Label>
                <Switch name="isPublished" />
                <span className="publish-option-copy"><span className="publish-option-heading"><strong>Mostrar producto en el catálogo público</strong><FieldHelp id="product-publication" label="publicación del producto">Si lo activas, los clientes podrán ver la ficha del producto. El precio interno seguirá oculto.</FieldHelp></span></span>
              </Label>
              <span className="internal-status">Por defecto, queda oculto</span>
            </section>
          </section>
        </div>
      </section>

      <div className="form-actions">
        <Link className="secondary-button" href="/admin/products">Cancelar</Link>
        <div className="wizard-actions">
          {step > 1 && <button className="secondary-button" type="button" onClick={() => goToStep(step - 1)}>Volver</button>}
          {step < LAST_STEP
            ? <button className="primary-button" type="button" onClick={() => goToStep(step + 1)}>Continuar</button>
            : <button className="primary-button" type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar producto"}</button>}
        </div>
      </div>
    </form>
  );
}
