"use client";

import Link from "next/link";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { ImagePlus } from "lucide-react";
import { createProduct } from "./actions";
import type { CreateProductState } from "./types";
import { FieldHelp } from "../field-help";
import { CategoryPicker } from "./category-picker";
import { BrandPicker } from "../brand-picker";
import { RichTextEditor } from "../rich-text-editor";

type CategoryOption = { id: string; name: string };
type CurrencyOption = { code: string; name: string };
type BrandOption = { id: string; name: string };
const initialState: CreateProductState = {};

export function ProductForm({ categories, currencies, brands }: { categories: CategoryOption[]; currencies: CurrencyOption[]; brands: BrandOption[] }) {
  const [state, formAction, pending] = useActionState(createProduct, initialState);
  const [step, setStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  function continueToNextStep() {
    setStep((current) => Math.min(3, current + 1));
  }

  function validateBeforeSave(event: FormEvent<HTMLFormElement>) {
    const invalidField = formRef.current?.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[required]:invalid");
    if (!invalidField) return;

    event.preventDefault();
    const invalidStep = Number(invalidField.closest<HTMLElement>("[data-step-content]")?.dataset.stepContent ?? step);
    if (invalidStep !== step) {
      setStep(invalidStep);
      window.requestAnimationFrame(() => {
        invalidField.focus();
        invalidField.reportValidity();
      });
      return;
    }
    invalidField.reportValidity();
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      className="product-form"
      noValidate
      onSubmit={(event) => {
        if (step < 3) {
          event.preventDefault();
          continueToNextStep();
          return;
        }
        validateBeforeSave(event);
      }}
    >
      {state.error && <div className="form-alert" role="alert">{state.error}</div>}

      <nav className="wizard-progress" aria-label="Pasos para registrar el producto">
        {[
          "Información",
          "Precio y categorías",
          "Referencias y publicación",
        ].map((label, index) => {
          const number = index + 1;
          return (
            <button type="button" className={`wizard-step ${step === number ? "wizard-step-current" : ""} ${step > number ? "wizard-step-complete" : ""}`} aria-current={step === number ? "step" : undefined} onClick={() => setStep(number)} key={label}>
              <span className="wizard-step-number">{step > number ? "✓" : number}</span>
              <span className="wizard-step-label">{label}</span>
            </button>
          );
        })}
      </nav>
      <p className="wizard-step-caption" aria-live="polite">Paso {step} de 3</p>

      <section className="form-section" data-step-content="1" hidden={step !== 1}>
        <div className="form-step-layout form-step-layout-product">
          <section className="form-subcard form-basic-card" aria-labelledby="product-info-title">
            <div className="form-section-heading">
              <span className="form-step">1</span>
              <div><h2 id="product-info-title">Información del repuesto</h2><p>Los campos con * son obligatorios.</p></div>
            </div>
            <div className="form-basic-fields">
            <div className="form-field">
              <div className="form-field-label-row">
                <label htmlFor="product-sku">SKU *</label>
                <FieldHelp id="product-sku" label="SKU" placement="start">Es el código único que Agrocamiones usa para identificar y buscar este repuesto.</FieldHelp>
              </div>
              <input id="product-sku" name="sku" required maxLength={80} placeholder="Ej. FIL-2041" autoComplete="off" />
            </div>
            <label className="form-field">
              <span>Nombre del producto *</span>
              <input name="name" required maxLength={200} placeholder="Ej. Filtro de aceite" />
            </label>
            <div className="form-field"><span>Marca</span><BrandPicker brands={brands} /></div>
            <div className="form-field form-field-wide">
              <span>Descripción</span>
              <RichTextEditor name="description" placeholder="Describe el repuesto para que el equipo pueda identificarlo." />
            </div>
            </div>
          </section>
          <section className="form-subcard product-image-field" aria-labelledby="product-image-heading">
            <div className="product-image-field-heading"><h3 id="product-image-heading">Imagen del producto</h3><FieldHelp id="new-product-image" label="imagen del producto">Formatos JPG, PNG o WebP. Tamaño máximo: 4 MB.</FieldHelp></div>
            <label className={`product-image-dropzone${imagePreview ? " product-image-dropzone-preview" : ""}`}>
              <input className="product-image-input" type="file" name="productImage" accept="image/jpeg,image/png,image/webp" aria-label="Seleccionar imagen del producto" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                setImagePreview(file ? URL.createObjectURL(file) : null);
              }} />
              {imagePreview ? <Image src={imagePreview} alt="Vista previa de la imagen del producto" fill sizes="300px" unoptimized /> : <span className="product-image-empty"><ImagePlus aria-hidden="true" /><strong>Selecciona una imagen</strong><small>JPG, PNG o WebP · Hasta 4 MB</small></span>}
              {imagePreview && <span className="product-image-change">Cambiar imagen</span>}
            </label>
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
              <label className="form-field">
                <span>Moneda</span>
                <select name="priceCurrency" defaultValue="">
                  <option value="">Selecciona una moneda</option>
                  {currencies.map((currency) => <option key={currency.code} value={currency.code}>{currency.name} ({currency.code})</option>)}
                </select>
                {!currencies.length && <small>No hay monedas activas configuradas.</small>}
              </label>
              <label className="form-field">
                <span>Precio interno</span>
                <input name="internalPrice" type="number" min="0" step="0.01" inputMode="decimal" placeholder="Ej. 125.00" />
              </label>
            </div>
          </section>
          <fieldset className="form-subcard category-fieldset">
            <legend>Categorías</legend>
            <CategoryPicker categories={categories} />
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
              <div className="form-field">
                <div className="form-field-label-row">
                  <label htmlFor="product-references">Otras referencias o códigos</label>
                  <FieldHelp id="product-references" label="otras referencias o códigos">Puedes agregar varias; escribe una por línea.</FieldHelp>
                </div>
                <textarea id="product-references" name="references" rows={4} placeholder={"Una referencia por línea\nEj. OEM 3943374"} />
              </div>
              <div className="form-field">
                <div className="form-field-label-row">
                  <label htmlFor="product-attributes">Características</label>
                  <FieldHelp id="product-attributes" label="características">Escribe cada dato como “Característica: valor”.</FieldHelp>
                </div>
                <textarea id="product-attributes" name="attributes" rows={4} placeholder={"Una característica por línea\nMotor: Cummins ISF 3.8\nMedida: 12 pulgadas"} />
              </div>
            </div>
          </section>
          <section className="form-subcard form-publication-card" aria-labelledby="product-publication-title">
            <div className="form-subcard-heading">
              <h2 id="product-publication-title">Publicación</h2>
              <p>Elige si el producto aparecerá en el catálogo para clientes.</p>
            </div>
            <section className="publish-option">
              <label>
                <input type="checkbox" name="isPublished" />
                <span className="publish-check" aria-hidden="true" />
                <span className="publish-option-copy"><span className="publish-option-heading"><strong>Mostrar producto en el catálogo público</strong><FieldHelp id="product-publication" label="publicación del producto">Si lo activas, los clientes podrán ver la ficha del producto. El precio interno seguirá oculto.</FieldHelp></span></span>
              </label>
              <span className="internal-status">Por defecto, queda oculto</span>
            </section>
          </section>
        </div>
      </section>

      <div className="form-actions">
        <Link className="secondary-button" href="/admin/products">Cancelar</Link>
        <div className="wizard-actions">
          {step > 1 && <button className="secondary-button" type="button" onClick={() => setStep((current) => Math.max(1, current - 1))}>Volver</button>}
          {step < 3
            ? <button className="primary-button" type="button" onClick={continueToNextStep}>Continuar</button>
            : <button className="primary-button" type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar producto"}</button>}
        </div>
      </div>
    </form>
  );
}
