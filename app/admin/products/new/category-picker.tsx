"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Check, Search, X } from "lucide-react";

type CategoryOption = { id: string; name: string };

/** Selector de categorías: solo permite elegir de la lista. Las categorías nuevas se crean en Configuración. */
export function CategoryPicker({ categories, initialSelected = [] }: { categories: CategoryOption[]; initialSelected?: CategoryOption[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<CategoryOption[]>(initialSelected);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = useMemo(() => categories.filter((category) =>
    category.name.toLocaleLowerCase().includes(normalizedQuery)
      && !selected.some((item) => item.id === category.id),
  ), [categories, normalizedQuery, selected]);

  function addCategory(category: CategoryOption) {
    setSelected((current) => current.some((item) => item.id === category.id) ? current : [...current, category]);
    setQuery("");
    setOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      if (matches[0]) addCategory(matches[0]);
    }
    if (event.key === "Backspace" && !query && selected.length) {
      setSelected((current) => current.slice(0, -1));
    }
  }

  return (
    <div className="category-picker">
      {selected.length > 0 && (
        <div className="category-picker-selected" aria-label="Categorías seleccionadas">
          {selected.map((category) => (
            <span className="category-picker-chip" key={category.id}>
              {category.name}
              <button type="button" aria-label={`Quitar categoría ${category.name}`} onClick={() => setSelected((current) => current.filter((item) => item.id !== category.id))}><X aria-hidden="true" /></button>
            </span>
          ))}
        </div>
      )}
      <div className={`category-picker-input-wrap${open ? " is-open" : ""}`}>
        <Search aria-hidden="true" className="category-picker-search" />
        <input
          type="text"
          value={query}
          maxLength={120}
          placeholder="Buscar categoría"
          aria-label="Buscar categoría"
          aria-expanded={open}
          aria-controls="category-picker-options"
          aria-autocomplete="list"
          role="combobox"
          onFocus={() => setOpen(true)}
          onChange={(event) => { setQuery(event.currentTarget.value); setOpen(true); }}
          onKeyDown={handleKeyDown}
          onBlur={() => window.setTimeout(() => setOpen(false), 140)}
        />
        {query && <button className="category-picker-clear" type="button" aria-label="Limpiar búsqueda" onMouseDown={(event) => event.preventDefault()} onClick={() => setQuery("")}><X aria-hidden="true" /></button>}
      </div>
      {open && (normalizedQuery || categories.length > 0) && (
        <div className="category-picker-menu" id="category-picker-options" role="listbox" aria-multiselectable="true">
          {matches.map((category) => {
            const isSelected = selected.some((item) => item.id === category.id);
            return <button type="button" role="option" aria-selected={isSelected} className="category-picker-option" key={category.id} onMouseDown={(event) => event.preventDefault()} onClick={() => addCategory(category)}><span>{category.name}</span>{isSelected && <Check aria-hidden="true" />}</button>;
          })}
          {!matches.length && <p className="category-picker-empty">{normalizedQuery ? "No hay categorías con ese nombre. Pide a un administrador que la agregue en Configuración." : "No hay más categorías para mostrar."}</p>}
        </div>
      )}
      {selected.map((category) => <input key={category.id} type="hidden" name="categoryIds" value={category.id} />)}
    </div>
  );
}
