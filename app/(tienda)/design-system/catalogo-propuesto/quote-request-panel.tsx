"use client";

import Image from "next/image";
import { FieldHelp } from "@/components/ui/field-help";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, Minus, Package, Plus, ShoppingCart, Trash2, Upload } from "lucide-react";
import type { QuoteCartItem } from "./quote-cart";
import styles from "./catalog-proposal.module.css";

import { submitQuoteRequest } from "../../cotizacion/actions";

type QuoteRequestPanelProps = {
  items: QuoteCartItem[];
  totalQuantity: number;
  catalogHref: string;
  identificationMode: boolean;
  onIdentificationModeChange(value: boolean): void;
  onSetQuantity(productId: string, quantity: number): void;
  onRemoveProduct(productId: string): void;
  onClearCart(): void;
};

function formatQuantity(quantity: number) {
  return `${quantity} ${quantity === 1 ? "unidad" : "unidades"}`;
}

export function QuoteRequestPanel({
  items,
  totalQuantity,
  catalogHref,
  identificationMode,
  onIdentificationModeChange,
  onSetQuantity,
  onRemoveProduct,
  onClearCart,
}: QuoteRequestPanelProps) {
  const [photoCount, setPhotoCount] = useState(0);
  const [photoError, setPhotoError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    setPhotoCount(selectedFiles.length);
    setPhotoError(selectedFiles.length > 5 ? "Selecciona máximo 5 fotos." : "");
    setRequestError("");
  }

  const [saving, setSaving] = useState(false);
  const [submissionId, setSubmissionId] = useState("");
  const [submissionKey, setSubmissionKey] = useState("");

  async function sendQuoteRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const errors: Record<string, string> = {};
    if (!String(formData.get("firstName") ?? "").trim()) errors.firstName = "Escribe tu nombre para identificar tu solicitud.";
    if (!String(formData.get("lastName") ?? "").trim()) errors.lastName = "Escribe tus apellidos.";
    const phone = String(formData.get("phone") ?? "").trim();
    if (!phone) errors.phone = "Escribe el número de WhatsApp donde podemos contactarte.";
    else if (!/^\d{7,15}$/.test(phone.replace(/[\s()+-]/g, "")) || phone.length > 40) errors.phone = "Revisa tu WhatsApp. Usa entre 7 y 15 dígitos, con el código de país si corresponde.";
    setFieldErrors(errors);
    const firstInvalidField = Object.keys(errors)[0];
    if (firstInvalidField) {
      const input = form.elements.namedItem(firstInvalidField);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }
    const hasIdentificationRequest = formData.get("needsIdentification") === "on";
    const description = String(formData.get("partDescription") ?? "").trim();
    const photos = formData.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);

    if (items.length === 0 && !hasIdentificationRequest) {
      setRequestError("Agrega repuestos del catálogo o activa la solicitud para identificar una pieza.");
      return;
    }
    if (hasIdentificationRequest && !description && photos.length === 0) {
      setRequestError("Describe la pieza o selecciona al menos una foto para identificarla.");
      return;
    }
    if (photos.length > 5) {
      setPhotoError("Selecciona máximo 5 fotos.");
      return;
    }

    if (saving) return;
    setSaving(true);
    try {
      const key = JSON.stringify({ fields: Array.from(formData.entries()).map(([name, value]) => [name, typeof value === "string" ? value : [value.name, value.size, value.lastModified]]), items: items.map(({ product, quantity }) => [product.id, quantity]) });
      const id = submissionId && submissionKey === key ? submissionId : crypto.randomUUID();
      setSubmissionId(id);
      setSubmissionKey(key);
      formData.set("submissionId", id);
      formData.set("items", JSON.stringify(items.map(({ product, quantity }) => ({ productId: product.id, quantity }))));
      const result = await submitQuoteRequest(formData);
      if (result.error || !result.path || !result.code || !result.phone) {
        setRequestError(result.error || "No pudimos guardar la solicitud.");
        return;
      }
      const link = new URL(result.path, window.location.origin).href;
      const customerName = `${String(formData.get("firstName") ?? "").trim()} ${String(formData.get("lastName") ?? "").trim()}`.trim();
      const lines = [
        `¡Hola, Agrocamiones! Soy ${customerName}. Me gustaría recibir una cotización.`,
        "",
        `*Solicitud ${result.code}*`,
      ];
      if (items.length) {
        lines.push("", "*Productos que necesito:*");
        for (const { product, quantity } of items) lines.push(`• ${product.name} — ${formatQuantity(quantity)} · SKU: ${product.sku}`);
      }
      if (hasIdentificationRequest) lines.push("", "También necesito ayuda para identificar una pieza. Dejé la información y las fotos disponibles en la solicitud.");
      lines.push("", "*Mi solicitud:*", link, "", "¿Me ayudan a confirmar disponibilidad y precio? ¡Gracias!");
      const message = lines.join("\n");
      const href = `https://wa.me/${result.phone}?text=${encodeURIComponent(message)}`;
      window.location.assign(href);
    } catch {
      setRequestError("No pudimos guardar la solicitud. Revisa tu conexión e intenta de nuevo.");
    } finally { setSaving(false); }

  }

  return (
    <section className={styles.quoteSection} id="cotizar" aria-labelledby="quote-title">
      <div className={styles.quoteIntro}>
        <div className={styles.selectionHeading}>
          <h2 id="quote-title">Tus productos <span className={styles.selectionBadge}>{items.length}</span></h2>
          <span>{formatQuantity(totalQuantity)} en tu solicitud</span>
        </div>

        {items.length ? (
          <>
            <ul className={styles.quoteCartList} tabIndex={0} aria-label="Productos seleccionados, lista desplazable">
              {items.map(({ product, quantity }) => (
                <li className={styles.quoteCartItem} key={product.id}>
                  <div className={styles.quoteCartImage}>
                    {product.image ? <Image src={product.image} alt="" width={72} height={72} /> : <Package aria-hidden="true" />}
                  </div>
                  <div className={styles.quoteCartDetails}>
                    <strong>{product.name}</strong>
                    {product.brand && <small>{product.brand}</small>}
                    <small className={styles.selectionSku}>SKU: {product.sku}</small>
                    <div className={styles.quoteQuantityControl}>
                      <div className={styles.quantityStepper} role="group" aria-label={`Cantidad de ${product.name}`}>
                      <button type="button" aria-label={`Restar una unidad de ${product.name}`} disabled={quantity <= 1} onClick={() => onSetQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></button>
                      <span>{quantity}</span>
                      <button type="button" aria-label={`Agregar una unidad de ${product.name}`} disabled={quantity >= 99} onClick={() => onSetQuantity(product.id, quantity + 1)}><Plus aria-hidden="true" /></button>
                      </div>
                      <button type="button" className={styles.quoteRemoveButton} aria-label={`Quitar ${product.name} de la cotización`} onClick={() => onRemoveProduct(product.id)}><Trash2 aria-hidden="true" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className={styles.selectionFooter}>
              <a href={catalogHref}><Plus aria-hidden="true" /> Agregar productos</a>
              <button className={styles.quoteClearButton} type="button" onClick={onClearCart}>Vaciar lista</button>
            </div>
          </>
        ) : (
          <div className={styles.quoteCartEmpty}>
            <ShoppingCart aria-hidden="true" />
            <strong>Aún no agregas repuestos.</strong>
            <p>Puedes añadirlos desde el catálogo o pedir ayuda para identificar otra pieza.</p>
            <a className={styles.secondaryButton} href={catalogHref}>Volver al catálogo <ArrowRight aria-hidden="true" /></a>
          </div>
        )}


      </div>

      <form className={styles.quoteForm} noValidate onSubmit={sendQuoteRequest} onChange={(event) => {
        setSubmissionId("");
        const target = event.target;
        if (target instanceof HTMLInputElement && fieldErrors[target.name]) {
          setFieldErrors((current) => { const next = { ...current }; delete next[target.name]; return next; });
        }
      }}>
        <div className={styles.formMode}>
          <div><strong>Datos para tu cotización</strong><small>Guardaremos tu solicitud para que el asesor pueda consultarla.</small></div>
        </div>
        <div className={styles.formGrid}>
          <label className={styles.formField}><span>Nombre <FieldHelp id="request-first-name" label="nombre" placement="start">Escribe tu nombre o nombres para que el asesor pueda identificarte.</FieldHelp></span><input required name="firstName" maxLength={100} autoComplete="given-name" placeholder="Ej.: María José" aria-invalid={Boolean(fieldErrors.firstName)} aria-describedby={fieldErrors.firstName ? "first-name-error" : undefined} />{fieldErrors.firstName && <span id="first-name-error" className={styles.fieldError}>{fieldErrors.firstName}</span>}</label>
          <label className={styles.formField}><span>Apellidos <FieldHelp id="request-last-name" label="apellidos" placement="start">Escribe tus apellidos tal como deseas que aparezcan en la solicitud.</FieldHelp></span><input required name="lastName" maxLength={100} autoComplete="family-name" placeholder="Ej.: Pérez García" aria-invalid={Boolean(fieldErrors.lastName)} aria-describedby={fieldErrors.lastName ? "last-name-error" : undefined} />{fieldErrors.lastName && <span id="last-name-error" className={styles.fieldError}>{fieldErrors.lastName}</span>}</label>
        </div>
        <div className={styles.formGrid}>
          <label className={styles.formField}><span>Tu WhatsApp <FieldHelp id="request-phone" label="WhatsApp" placement="start">Indica el número donde el asesor puede contactarte, incluyendo el código de país.</FieldHelp></span><input required name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="+57 300 000 0000" aria-invalid={Boolean(fieldErrors.phone)} aria-describedby={fieldErrors.phone ? "phone-error" : undefined} />{fieldErrors.phone && <span id="phone-error" className={styles.fieldError}>{fieldErrors.phone}</span>}</label>

        </div>

        <label className={styles.quoteIdentificationToggle}>
          <input type="checkbox" name="needsIdentification" checked={identificationMode} onChange={(event) => onIdentificationModeChange(event.currentTarget.checked)} />
          <span><strong>No encuentro la pieza en la tienda</strong><small>Cuéntanos qué necesitas para ayudarte a identificarla. Puedes usarlo aunque ya hayas agregado otros repuestos.</small></span>
        </label>

        {identificationMode && (
          <div className={styles.quoteIdentificationFields}>
            <div className={styles.formGrid}>
              <label className={styles.formField}>Marca de la maquinaria<input name="machineBrand" placeholder="Ej. Massey Ferguson" /></label>
              <label className={styles.formField}>Modelo o año<input name="machineModel" placeholder="Ej. 265 · 1998" /></label>
            </div>
            <label className={styles.formField}>Referencia o número visible<input name="reference" placeholder="Escríbelo si lo tienes" /></label>
            <label className={styles.formField}>Describe la pieza<textarea name="partDescription" rows={3} placeholder="Dónde va instalada, forma, medidas o cualquier detalle que ayude a identificarla." /></label>
            <label className={styles.photoHint}>
              <Upload aria-hidden="true" />
              <span><strong>Adjuntar fotos de la pieza</strong><small>{photoCount ? `${photoCount} seleccionada${photoCount === 1 ? "" : "s"}` : "Hasta 5 imágenes · 4 MB en total · JPG, PNG o WebP"}</small></span>
              <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoChange} aria-describedby={photoError ? "quote-photo-error" : undefined} />
            </label>
            {photoError && <p className={styles.quoteError} id="quote-photo-error" role="alert">{photoError}</p>}
          </div>
        )}

        {requestError && <p className={styles.quoteError} role="alert">{requestError}</p>}
        <button className={styles.whatsAppButton} type="submit" disabled={saving}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.91 11.91 0 0 0 12.05 0C5.46 0 .1 5.36.1 11.95c0 2.1.55 4.15 1.6 5.96L0 24l6.26-1.64a11.94 11.94 0 0 0 5.79 1.48h.01C18.65 23.84 24 18.48 24 11.9c0-3.19-1.24-6.18-3.48-8.42ZM12.06 21.82a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.9 9.9 0 0 1-1.52-5.26c0-5.48 4.46-9.94 9.94-9.94 2.65 0 5.14 1.03 7.01 2.91a9.85 9.85 0 0 1 2.9 7.02c0 5.48-4.46 9.94-9.96 9.94Zm5.45-7.44c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.18-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.68-1.63-.93-2.23-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.71.63.72.23 1.37.2 1.88.12.58-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z" /></svg>
          {saving ? "Preparando consulta…" : "Continuar por WhatsApp"}
        </button>
        <p className={styles.formNote}>Abriremos WhatsApp con tu mensaje preparado. Tu solicitud y las fotos quedan guardadas para que el asesor pueda consultarlas.</p>
      </form>
    </section>
  );
}
