"use client";

import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, Minus, Package, Plus, ShoppingCart, Trash2, Upload } from "lucide-react";
import type { QuoteCartItem } from "./quote-cart";
import styles from "./catalog-proposal.module.css";

const CONTACT_DESTINATIONS = [
  { label: "Colombia · +57 319 220 2192", phone: "573192202192" },
  { label: "Venezuela · +58 414 758 1812", phone: "584147581812" },
] as const;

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
  const [whatsAppHref, setWhatsAppHref] = useState("");
  const [requestStatus, setRequestStatus] = useState("");

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    setPhotoCount(selectedFiles.length);
    setPhotoError(selectedFiles.length > 5 ? "Selecciona máximo 5 fotos." : "");
    setRequestError("");
  }

  function sendQuoteRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    setRequestStatus("");

    const form = event.currentTarget;
    const formData = new FormData(form);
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

    const contactIndex = Number(formData.get("destination"));
    const destination = CONTACT_DESTINATIONS[contactIndex] ?? CONTACT_DESTINATIONS[0];
    const lines = [
      "Hola, quiero solicitar una cotización a Agrocamiones.",
      `Nombre: ${String(formData.get("name") ?? "").trim()}`,
      `Mi WhatsApp: ${String(formData.get("phone") ?? "").trim()}`,
    ];

    if (items.length) {
      lines.push("", "Repuestos del catálogo:");
      for (const { product, quantity } of items) {
        lines.push(`• ${formatQuantity(quantity)} — ${product.name} (SKU ${product.sku}${product.reference ? `, ref. ${product.reference}` : ""})`);
      }
    }

    if (hasIdentificationRequest) {
      lines.push(
        "",
        "Pieza que necesito identificar:",
        `Marca de la maquinaria: ${String(formData.get("machineBrand") ?? "").trim() || "Sin indicar"}`,
        `Modelo o año: ${String(formData.get("machineModel") ?? "").trim() || "Sin indicar"}`,
        `Referencia visible: ${String(formData.get("reference") ?? "").trim() || "Sin indicar"}`,
        `Descripción: ${description || "La describiré con las fotos"}`,
      );
      if (photos.length) lines.push(`Tengo ${photos.length} foto${photos.length === 1 ? "" : "s"} para adjuntar en este chat.`);
    }

    const href = `https://wa.me/${destination.phone}?text=${encodeURIComponent(lines.join("\n"))}`;
    setWhatsAppHref(href);
    setRequestStatus("Se preparó tu mensaje. En WhatsApp, envíalo y adjunta las fotos seleccionadas.");
    window.open(href, "_blank", "noopener,noreferrer");
  }

  return (
    <section className={styles.quoteSection} id="cotizar" aria-labelledby="quote-title">
      <div className={styles.quoteIntro}>
        <span className={styles.eyebrow}>RESUMEN DE COTIZACIÓN</span>
        <h2 id="quote-title">{items.length ? "Repuestos que quieres cotizar" : "Cotiza tus repuestos"}</h2>
        <p>{items.length ? `${totalQuantity} ${totalQuantity === 1 ? "unidad seleccionada" : "unidades seleccionadas"}. Puedes ajustar las cantidades antes de continuar.` : "Agrega uno o varios repuestos de la tienda, o cuéntanos sobre una pieza que no encuentras en el catálogo."}</p>

        {items.length ? (
          <>
            <ul className={styles.quoteCartList} aria-label="Repuestos incluidos en la cotización">
              {items.map(({ product, quantity }) => (
                <li className={styles.quoteCartItem} key={product.id}>
                  <div className={styles.quoteCartImage}>
                    {product.image ? <Image src={product.image} alt="" width={72} height={72} /> : <Package aria-hidden="true" />}
                  </div>
                  <div className={styles.quoteCartDetails}>
                    <strong>{product.name}</strong>
                    <small>{product.brand ? `${product.brand} · ` : ""}SKU {product.sku}{product.reference ? ` · Ref. ${product.reference}` : ""}</small>
                    <div className={styles.quoteQuantityControl}>
                      <button type="button" aria-label={`Restar una unidad de ${product.name}`} disabled={quantity <= 1} onClick={() => onSetQuantity(product.id, quantity - 1)}><Minus aria-hidden="true" /></button>
                      <span>{quantity}</span>
                      <button type="button" aria-label={`Agregar una unidad de ${product.name}`} disabled={quantity >= 99} onClick={() => onSetQuantity(product.id, quantity + 1)}><Plus aria-hidden="true" /></button>
                      <button type="button" className={styles.quoteRemoveButton} aria-label={`Quitar ${product.name} de la cotización`} onClick={() => onRemoveProduct(product.id)}><Trash2 aria-hidden="true" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <button className={styles.quoteClearButton} type="button" onClick={onClearCart}>Vaciar cotización</button>
          </>
        ) : (
          <div className={styles.quoteCartEmpty}>
            <ShoppingCart aria-hidden="true" />
            <strong>Aún no agregas repuestos.</strong>
            <p>Puedes añadirlos desde el catálogo o pedir ayuda para identificar otra pieza.</p>
            <a className={styles.secondaryButton} href={catalogHref}>Volver al catálogo <ArrowRight aria-hidden="true" /></a>
          </div>
        )}

        <ol className={styles.quoteSteps}>
          <li><span>1</span><div><strong>Arma tu solicitud</strong><small>Incluye repuestos de la tienda o pide ayuda con una pieza.</small></div></li>
          <li><span>2</span><div><strong>Cuéntanos tus datos</strong><small>Agrega el modelo de la maquinaria y las referencias que tengas.</small></div></li>
          <li><span>3</span><div><strong>Continúa por WhatsApp</strong><small>Revisamos la solicitud y coordinamos tu cotización.</small></div></li>
        </ol>
      </div>

      <form className={styles.quoteForm} onSubmit={sendQuoteRequest}>
        <div className={styles.formMode}>
          <div><strong>Datos para tu cotización</strong><small>Al continuar, se abrirá WhatsApp con el resumen.</small></div>
        </div>
        <label className={styles.formField}>Tu nombre<input required name="name" autoComplete="name" placeholder="Nombre y apellido" /></label>
        <div className={styles.formGrid}>
          <label className={styles.formField}>Tu WhatsApp<input required name="phone" type="tel" autoComplete="tel" placeholder="+57 300 000 0000" /></label>
          <label className={styles.formField}>Atención en<select name="destination">{CONTACT_DESTINATIONS.map((destination, index) => <option value={index} key={destination.phone}>{destination.label}</option>)}</select></label>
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
              <span><strong>Adjuntar fotos de la pieza</strong><small>{photoCount ? `${photoCount} seleccionada${photoCount === 1 ? "" : "s"}` : "Hasta 5 imágenes · JPG, PNG o WebP"}</small></span>
              <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoChange} aria-describedby={photoError ? "quote-photo-error" : undefined} />
            </label>
            {photoError && <p className={styles.quoteError} id="quote-photo-error" role="alert">{photoError}</p>}
          </div>
        )}

        {requestError && <p className={styles.quoteError} role="alert">{requestError}</p>}
        {requestStatus && <div className={styles.quoteStatus} role="status"><p>{requestStatus}</p>{whatsAppHref && <a href={whatsAppHref} target="_blank" rel="noreferrer">Abrir WhatsApp <ArrowRight aria-hidden="true" /></a>}</div>}
        <button className={styles.primaryButton} type="submit">Continuar por WhatsApp <ArrowRight aria-hidden="true" /></button>
        <p className={styles.formNote}>Si seleccionas fotos, adjúntalas en la conversación de WhatsApp después de abrirla. La tienda no guarda estos datos ni las imágenes.</p>
      </form>
    </section>
  );
}
