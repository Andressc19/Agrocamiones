"use client";

import { useMemo, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { FieldHelp } from "../products/field-help";
import { Package, Plus, Search, Trash2 } from "lucide-react";
import { centsToNumeric, currencySymbol, formatMoney, parsePriceToCents, ZERO_CENTS } from "@/lib/quotes/money";
import type { QuoteProductOption } from "@/lib/quotes/queries";
import { createQuote, updateQuote } from "./actions";
import type { QuoteFormField, QuoteFormState } from "./types";

type CurrencyOption = { code: string; name: string };
type ItemRow = { productId: string; sku: string; name: string; quantity: string; unitPrice: string };

/** Datos de una cotización existente para el formulario de editar. */
export type EditableQuote = {
  id: string;
  customerName: string;
  customerDocument: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  currency: string;
  validUntil: string;
  notes: string | null;
  items: ItemRow[];
};

/** Precio interno del producto sin ".00" si está en la misma moneda de la cotización; si no, vacío. */
function suggestedPrice(product: QuoteProductOption, currency: string) {
  if (!product.internalPrice || product.priceCurrency !== currency) return "";
  return product.internalPrice.replace(/\.00$/, "");
}

function FieldError({ state, field }: { state: QuoteFormState; field: QuoteFormField }) {
  return state.field === field && state.error ? <p className="quote-field-error" role="alert">{state.error}</p> : null;
}

export function QuoteForm({ products, currencies, defaultValidUntil, quote }: {
  products: QuoteProductOption[];
  currencies: CurrencyOption[];
  defaultValidUntil: string;
  quote?: EditableQuote;
}) {
  const [state, setState] = useState<QuoteFormState>({});
  const [saving, startTransition] = useTransition();
  const [currency, setCurrency] = useState(quote?.currency ?? currencies[0]?.code ?? "COP");
  const [items, setItems] = useState<ItemRow[]>(quote?.items ?? []);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = useMemo(() => products
    .filter((product) => !items.some((item) => item.productId === product.id))
    .filter((product) => !normalizedQuery
      || product.name.toLocaleLowerCase().includes(normalizedQuery)
      || product.sku.toLocaleLowerCase().includes(normalizedQuery))
    .slice(0, 30), [products, items, normalizedQuery]);

  // Total en vivo, calculado igual que en el servidor (en centavos) para que coincida.
  const totalCents = items.reduce((sum, item) => {
    const price = parsePriceToCents(item.unitPrice);
    const quantity = /^\d+$/.test(item.quantity) ? BigInt(item.quantity) : ZERO_CENTS;
    return price === null ? sum : sum + price * quantity;
  }, ZERO_CENTS);

  function addProduct(product: QuoteProductOption) {
    setItems((current) => [...current, { productId: product.id, sku: product.sku, name: product.name, quantity: "1", unitPrice: suggestedPrice(product, currency) }]);
    setQuery("");
    setOpen(false);
  }

  function updateItem(index: number, changes: Partial<ItemRow>) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Se envía manualmente (como en el formulario de producto) para que React no limpie
    // el formulario si el servidor devuelve un error.
    event.preventDefault();
    if (saving) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      // Si todo sale bien, la acción redirige al detalle; solo vuelve aquí cuando hay un error.
      const result = await (quote ? updateQuote : createQuote)({}, formData);
      setState(result);
    });
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") setOpen(false);
    if (event.key === "Enter") {
      // Enter elige el primer resultado en vez de enviar el formulario.
      event.preventDefault();
      if (open && matches[0]) addProduct(matches[0]);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel quote-form">
      {quote && <input type="hidden" name="quoteId" value={quote.id} />}
      {state.error && !state.field && <p className="quote-form-alert" role="alert">{state.error}</p>}

      <section className="quote-form-section quote-customer-section">
        <h2>Cliente</h2>
        <div className="quote-form-grid">
          <label className="quote-field">
            <span className="quote-label-help">Nombre *<FieldHelp id="quote-customer-name" label="nombre" placement="start">Nombre de la persona o empresa a quien se dirige la cotización.</FieldHelp></span>
            <input name="customerName" placeholder="Ej.: María Pérez" autoComplete="name" required maxLength={200} defaultValue={quote?.customerName} aria-invalid={state.field === "customerName"} />
            <FieldError state={state} field="customerName" />
          </label>
          <label className="quote-field">
            <span className="quote-label-help">Celular (WhatsApp)<FieldHelp id="quote-customer-phone" label="celular" placement="start">Incluye el código de país si corresponde. Se usará para compartir la cotización.</FieldHelp></span>
            <input name="customerPhone" autoComplete="tel" type="tel" maxLength={20} placeholder="300 123 4567" defaultValue={quote?.customerPhone ?? ""} aria-invalid={state.field === "customerPhone"} />
            <FieldError state={state} field="customerPhone" />
          </label>
          <label className="quote-field">
            <span className="quote-label-help">Documento o NIT<FieldHelp id="quote-customer-document" label="documento" placement="start">Documento de identidad o NIT del cliente. Es opcional.</FieldHelp></span>
            <input name="customerDocument" placeholder="Ej.: 900123456-7" maxLength={40} defaultValue={quote?.customerDocument ?? ""} aria-invalid={state.field === "customerDocument"} />
            <FieldError state={state} field="customerDocument" />
          </label>
          <label className="quote-field">
            <span className="quote-label-help">Correo<FieldHelp id="quote-customer-email" label="correo" placement="start">Correo de contacto del cliente. Es opcional.</FieldHelp></span>
            <input name="customerEmail" type="email" placeholder="cliente@ejemplo.com" autoComplete="email" maxLength={200} defaultValue={quote?.customerEmail ?? ""} aria-invalid={state.field === "customerEmail"} />
            <FieldError state={state} field="customerEmail" />
          </label>
        </div>
      </section>

      <section className="quote-form-section quote-conditions-section">
        <h2>Condiciones</h2>
        <div className="quote-form-grid">
          <label className="quote-field">
            <span className="quote-label-help">Moneda *<FieldHelp id="quote-currency" label="moneda" placement="start">Aplica a todos los productos y al total. No se realiza conversión automática.</FieldHelp></span>
            <select name="currency" value={currency} onChange={(event) => setCurrency(event.currentTarget.value)} aria-invalid={state.field === "currency"}>
              {currencies.map((option) => <option key={option.code} value={option.code}>{currencySymbol(option.code)} · {option.code} · {option.name}</option>)}
            </select>
            <FieldError state={state} field="currency" />
          </label>
          <label className="quote-field">
            <span className="quote-label-help">Válida hasta *<FieldHelp id="quote-valid-until" label="vigencia" placement="start">Último día en que el cliente puede aceptar esta cotización.</FieldHelp></span>
            <input name="validUntil" type="date" required defaultValue={quote?.validUntil ?? defaultValidUntil} aria-invalid={state.field === "validUntil"} />
            <FieldError state={state} field="validUntil" />
          </label>
        </div>
      </section>

      <section className="quote-form-section quote-products-section">
        <h2 className="quote-label-help">Productos<FieldHelp id="quote-products" label="productos" placement="start">Busca por nombre o SKU para agregar un producto. Ajusta su cantidad y precio en la lista.</FieldHelp></h2>
        <div className="category-picker quote-product-search">
          <div className={`category-picker-input-wrap${open ? " is-open" : ""}`}>
            <Search aria-hidden="true" className="category-picker-search" />
            <input
              type="text"
              value={query}
              placeholder="Buscar producto por nombre o SKU"
              aria-label="Buscar producto para agregar"
              role="combobox"
              aria-expanded={open}
              aria-controls="quote-product-options"
              aria-autocomplete="list"
              onFocus={() => setOpen(true)}
              onChange={(event) => { setQuery(event.currentTarget.value); setOpen(true); }}
              onKeyDown={handleSearchKeyDown}
              onBlur={() => window.setTimeout(() => setOpen(false), 140)}
            />
          </div>
          {open && (
            <div className="category-picker-menu" id="quote-product-options" role="listbox">
              {matches.map((product) => (
                <button type="button" role="option" aria-selected={false} className="category-picker-option" key={product.id} onMouseDown={(event) => event.preventDefault()} onClick={() => addProduct(product)}>
                  <span><strong>{product.sku}</strong> · {product.name}</span>
                  <Plus aria-hidden="true" />
                </button>
              ))}
              {!matches.length && <p className="category-picker-empty">No hay productos con ese nombre o SKU.</p>}
            </div>
          )}
        </div>
        <FieldError state={state} field="items" />

        {items.length === 0 ? (
          <p className="quote-items-empty">Busca y agrega los productos que vas a cotizar.</p>
        ) : (
          <div className="quote-table-scroll" tabIndex={0} role="region" aria-label="Productos de la cotización">
            <table className="quote-items-table">
              <thead>
                <tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Total</th><th><span className="sr-only">Quitar</span></th></tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const imageUrl = products.find((product) => product.id === item.productId)?.imageUrl;
                  const price = parsePriceToCents(item.unitPrice);
                  const lineTotal = price !== null && /^\d+$/.test(item.quantity) ? formatMoney(centsToNumeric(price * BigInt(item.quantity)), currency) : "—";
                  return (
                    <tr key={item.productId}>
                      <td>
                        <input type="hidden" name="itemProductId" value={item.productId} />
                        <div className="quote-line-product">
                          <span className="quote-line-image">{imageUrl ? <Image src={imageUrl} alt={item.name} width={48} height={48} unoptimized /> : <Package aria-hidden="true" />}</span>
                          <div><strong>{item.sku}</strong><span className="quote-item-name">{item.name}</span></div>
                        </div>
                      </td>
                      <td><span className="quote-label-help quote-line-label">Cantidad<FieldHelp id={`qty-${item.productId}`} label={`cantidad de ${item.name}`}>Unidades que necesita el cliente. Usa un número entero mayor que cero.</FieldHelp></span><input name="itemQuantity" placeholder="1" type="number" min={1} step={1} required value={item.quantity} onChange={(event) => updateItem(index, { quantity: event.currentTarget.value })} aria-label={`Cantidad de ${item.name}`} /></td>
                      <td><span className="quote-label-help quote-line-label">Precio unitario<FieldHelp id={`price-${item.productId}`} label={`precio de ${item.name}`}>Precio acordado por unidad en la moneda de la cotización. No modifica el precio del catálogo.</FieldHelp></span><div className="quote-price-input"><input name="itemUnitPrice" inputMode="decimal" required value={item.unitPrice} placeholder="0" onChange={(event) => updateItem(index, { unitPrice: event.currentTarget.value })} aria-label={`Precio unitario de ${item.name} en ${currency}`} /><span aria-hidden="true">{currencySymbol(currency)} {currency}</span></div></td>
                      <td className="quote-item-total">{lineTotal}</td>
                      <td><button type="button" className="icon-button" aria-label={`Quitar ${item.name}`} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 aria-hidden="true" /></button></td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr><td colSpan={3}>Total</td><td className="quote-item-total">{formatMoney(centsToNumeric(totalCents), currency)}</td><td /></tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="quote-form-section quote-notes-section">
        <label className="quote-field">
          <span className="quote-label-help">Notas para el cliente<FieldHelp id="quote-notes" label="notas" placement="start">Condiciones u observaciones que serán visibles en el enlace del cliente.</FieldHelp></span>
          <textarea name="notes" rows={3} maxLength={2000} defaultValue={quote?.notes ?? ""} placeholder="Ej.: precios incluyen IVA, entrega en 3 días hábiles." />
          <FieldError state={state} field="notes" />
        </label>
      </section>

      <div className="form-actions">
        <Link href={quote ? `/admin/quotes/${quote.id}` : "/admin/quotes"} className="secondary-button">Cancelar</Link>
        <button type="submit" className="primary-button" disabled={saving}>{saving ? "Guardando…" : quote ? "Guardar cambios" : "Crear cotización"}</button>
      </div>
    </form>
  );
}
