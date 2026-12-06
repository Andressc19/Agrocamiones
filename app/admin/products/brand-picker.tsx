"use client";

import { useState, type KeyboardEvent } from "react";
import { Check, Search, X } from "lucide-react";

type BrandOption = { id: string; name: string };

/** Selector de marca: solo permite elegir de la lista. Las marcas nuevas se crean en Configuración. */
export function BrandPicker({ brands, selectedBrandId, selectedBrandName, compact = false }: {
  brands: BrandOption[];
  selectedBrandId?: string | null;
  selectedBrandName?: string | null;
  compact?: boolean;
}) {
  const [selected, setSelected] = useState<BrandOption | null>(() => selectedBrandId && selectedBrandName ? { id: selectedBrandId, name: selectedBrandName } : null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = brands.filter((brand) => brand.name.toLocaleLowerCase().includes(normalizedQuery) && brand.id !== selected?.id);

  function choose(brand: BrandOption) {
    setSelected(brand);
    setQuery("");
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      if (matches[0]) choose(matches[0]);
    }
  }

  return (
    <div className={`brand-picker${compact ? " brand-picker-compact" : ""}`}>
      <div className={`brand-picker-control${open ? " is-open" : ""}`}>
        <Search aria-hidden="true" className="brand-picker-search" />
        <input
          value={query || selected?.name || ""}
          maxLength={120}
          placeholder="Buscar marca"
          aria-label="Buscar marca"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="brand-picker-options"
          onFocus={() => setOpen(true)}
          onChange={(event) => { setSelected(null); setQuery(event.currentTarget.value); setOpen(true); }}
          onKeyDown={handleKeyDown}
          onBlur={() => window.setTimeout(() => { setOpen(false); setQuery(""); }, 140)}
        />
        {(query || selected) && <button type="button" className="brand-picker-clear" aria-label="Quitar marca" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSelected(null); setQuery(""); setOpen(true); }}><X aria-hidden="true" /></button>}
      </div>
      {open && (normalizedQuery || brands.length > 0) && <div className="brand-picker-menu" id="brand-picker-options" role="listbox">
        {matches.map((brand) => <button type="button" role="option" aria-selected={selected?.id === brand.id} className="brand-picker-option" key={brand.id} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(brand)}><span>{brand.name}</span>{selected?.id === brand.id && <Check aria-hidden="true" />}</button>)}
        {!matches.length && <p className="brand-picker-empty">{normalizedQuery ? "No hay marcas con ese nombre. Un administrador puede agregarla en Configuración." : "No hay marcas para mostrar."}</p>}
      </div>}
      {selected && <input type="hidden" name="brandId" value={selected.id} />}
      {selected && <input type="hidden" name="brandName" value={selected.name} />}
    </div>
  );
}
