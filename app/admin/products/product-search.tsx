"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** Aplica búsquedas con una pausa breve y conserva las facetas de la URL. */
export function ProductSearch({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    // Navegaciones externas (limpiar filtros, atrás/adelante) sincronizan el campo.
    const frame = requestAnimationFrame(() => setQuery(initialQuery));
    return () => cancelAnimationFrame(frame);
  }, [initialQuery]);

  function search(value: string) {
    if (timer.current) clearTimeout(timer.current);
    const params = new URLSearchParams(window.location.search);
    if (value.trim()) params.set("q", value.trim()); else params.delete("q");
    params.delete("page");
    params.delete("selected");
    startTransition(() => router.replace(`/admin/products${params.size ? `?${params}` : ""}`, { scroll: false }));
  }

  return <form className="product-search-form" role="search" aria-label="Buscar productos" onSubmit={(event) => { event.preventDefault(); search(query); }}>
    <div className="product-search-control"><Search aria-hidden="true" /><input id="product-search" type="search" name="q" value={query} placeholder="Nombre o código" autoComplete="off" onChange={(event) => { const value = event.currentTarget.value; setQuery(value); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => search(value), 300); }} /></div>
    <span role="status" aria-live="polite" className="sr-only">{pending ? "Buscando productos…" : ""}</span>
  </form>;
}
