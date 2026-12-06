"use client";

import { useCallback, useSyncExternalStore } from "react";

const QUOTE_CART_STORAGE_KEY = "agrocamiones:quote-cart:v1";
const QUOTE_CART_CHANGE_EVENT = "agrocamiones:quote-cart-change";
const MAX_PRODUCT_QUANTITY = 99;
const EMPTY_CART: QuoteCartItem[] = [];

let cachedStorageValue: string | null = null;
let cachedItems: QuoteCartItem[] = EMPTY_CART;

export type QuoteProduct = {
  id: string;
  name: string;
  brand: string | null;
  brandId: string | null;
  sku: string;
  reference: string | null;
  category: string | null;
  categoryId: string | null;
  image: string | null;
  fitment?: string;
};

export type QuoteCartItem = {
  product: QuoteProduct;
  quantity: number;
};

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isQuoteProduct(value: unknown): value is QuoteProduct {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return typeof product.id === "string"
    && typeof product.name === "string"
    && typeof product.sku === "string"
    && isNullableString(product.brand)
    && isNullableString(product.brandId)
    && isNullableString(product.reference)
    && isNullableString(product.category)
    && isNullableString(product.categoryId)
    && isNullableString(product.image)
    && (product.fitment === undefined || typeof product.fitment === "string");
}

function parseQuoteCart(value: string): QuoteCartItem[] {
  try {
    const savedItems: unknown = JSON.parse(value);
    if (!Array.isArray(savedItems)) return [];

    return savedItems.flatMap((value: unknown) => {
      if (typeof value !== "object" || value === null) return [];
      const item = value as Record<string, unknown>;
      if (!isQuoteProduct(item.product) || typeof item.quantity !== "number" || !Number.isInteger(item.quantity)) return [];
      if (item.quantity < 1 || item.quantity > MAX_PRODUCT_QUANTITY) return [];
      return [{ product: item.product, quantity: item.quantity }];
    });
  } catch {
    return [];
  }
}

function getQuoteCartSnapshot() {
  try {
    const storageValue = window.localStorage.getItem(QUOTE_CART_STORAGE_KEY) ?? "[]";
    if (storageValue !== cachedStorageValue) {
      cachedStorageValue = storageValue;
      cachedItems = parseQuoteCart(storageValue);
    }
  } catch {
    // Si localStorage no está disponible, se conserva la última copia en memoria.
  }
  return cachedItems;
}

function subscribeToQuoteCart(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(QUOTE_CART_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(QUOTE_CART_CHANGE_EVENT, onChange);
  };
}

function saveQuoteCart(items: QuoteCartItem[]) {
  const storageValue = JSON.stringify(items);
  cachedItems = items;
  cachedStorageValue = storageValue;
  try {
    window.localStorage.setItem(QUOTE_CART_STORAGE_KEY, storageValue);
  } catch {
    // La cotización sigue funcionando en memoria si el navegador bloquea el almacenamiento local.
  }
  window.dispatchEvent(new Event(QUOTE_CART_CHANGE_EVENT));
}

/** Conserva la lista de productos para cotizar en este navegador y limita cada cantidad a 99 unidades. */
export function useQuoteCart() {
  const items = useSyncExternalStore(subscribeToQuoteCart, getQuoteCartSnapshot, () => EMPTY_CART);

  const addProduct = useCallback((product: QuoteProduct, quantity = 1) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    const currentItems = getQuoteCartSnapshot();
    const existing = currentItems.find((item) => item.product.id === product.id);
    if (existing) {
      saveQuoteCart(currentItems.map((item) => item.product.id === product.id
        ? { ...item, product, quantity: Math.min(item.quantity + quantity, MAX_PRODUCT_QUANTITY) }
        : item));
      return;
    }
    saveQuoteCart([...currentItems, { product, quantity: Math.min(quantity, MAX_PRODUCT_QUANTITY) }]);
  }, []);

  const setProductQuantity = useCallback((productId: string, quantity: number) => {
    const boundedQuantity = Math.max(1, Math.min(MAX_PRODUCT_QUANTITY, Math.trunc(quantity)));
    const currentItems = getQuoteCartSnapshot();
    saveQuoteCart(currentItems.map((item) => item.product.id === productId
      ? { ...item, quantity: boundedQuantity }
      : item));
  }, []);

  const removeProduct = useCallback((productId: string) => {
    saveQuoteCart(getQuoteCartSnapshot().filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => saveQuoteCart([]), []);

  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);

  return { items, totalQuantity, addProduct, setProductQuantity, removeProduct, clearCart };
}
