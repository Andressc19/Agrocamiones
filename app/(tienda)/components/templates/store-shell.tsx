"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { publicCatalogHref } from "@/lib/catalog/public-urls";
import { useQuoteCart } from "../../design-system/catalogo-propuesto/quote-cart";
import { StoreHeader } from "../organisms/store-header";
import { StoreFooter } from "../organisms/store-footer";
import ui from "@/components/ui/geist/geist.module.css";
import styles from "../catalog-geist.module.css";

type Option = { id: string; name: string };

export function StoreShell({ children, currentPage, categories, brands, query, onQueryChange, onSearch }: {
  children: ReactNode; currentPage: "home" | "catalog" | "quote"; categories: Option[]; brands: Option[];
  query?: string; onQueryChange?(value: string): void; onSearch?(): void;
}) {
  const [headerQuery, setHeaderQuery] = useState("");
  const router = useRouter();
  const { totalQuantity } = useQuoteCart();
  return (
    <div className={`${ui.theme} ${styles.page}`}>
      <a className={styles.skipLink} href="#contenido">Saltar al contenido</a>
      <StoreHeader currentPage={currentPage} categories={categories} brands={brands} query={query ?? headerQuery} onSearch={onQueryChange ?? setHeaderQuery} onSubmitSearch={onSearch ?? (() => router.push(publicCatalogHref({ query: headerQuery })))} quantity={totalQuantity} />
      {children}
      <StoreFooter />
    </div>
  );
}
