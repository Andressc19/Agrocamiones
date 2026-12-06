"use client";

import { useState } from "react";
import { QuoteRequestPanel } from "../../design-system/catalogo-propuesto/quote-request-panel";
import { useQuoteCart } from "../../design-system/catalogo-propuesto/quote-cart";
import { StoreShell } from "./store-shell";
import styles from "../catalog-geist.module.css";

type Option = { id: string; name: string };

export function StoreQuote({ categories, brands, initialIdentification }: { categories: Option[]; brands: Option[]; initialIdentification: boolean }) {
  const [identificationMode, setIdentificationMode] = useState(initialIdentification);
  const cart = useQuoteCart();
  return (
    <StoreShell currentPage="quote" categories={categories} brands={brands}>
      <main id="contenido" className={styles.quotePage}>
        <QuoteRequestPanel items={cart.items} totalQuantity={cart.totalQuantity} catalogHref="/tienda" identificationMode={identificationMode} onIdentificationModeChange={setIdentificationMode} onSetQuantity={cart.setProductQuantity} onRemoveProduct={cart.removeProduct} onClearCart={cart.clearCart} />
      </main>
    </StoreShell>
  );
}
