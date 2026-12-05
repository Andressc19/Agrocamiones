import type { LucideIcon } from "lucide-react";
import { Ban } from "lucide-react";

export type IconOption = { value: string; label: string; Icon: LucideIcon };

/**
 * Cuadrícula para elegir un ícono. Usa radios nativos, así funciona dentro de cualquier <form>
 * sin estado de React: el valor elegido se envía con el `name` indicado.
 * La primera casilla es "Sin ícono" y envía un valor vacío.
 */
export function IconSelector({ name, options, defaultValue = "", label }: {
  name: string;
  options: IconOption[];
  defaultValue?: string | null;
  label: string;
}) {
  return (
    <fieldset className="icon-selector">
      <legend className="icon-selector-legend">{label}</legend>
      <div className="icon-selector-grid">
        <label className="icon-selector-option" title="Sin ícono">
          <input type="radio" name={name} value="" defaultChecked={!defaultValue} />
          <Ban aria-hidden="true" />
          <span className="sr-only">Sin ícono</span>
        </label>
        {options.map(({ value, label: optionLabel, Icon }) => (
          <label className="icon-selector-option" key={value} title={optionLabel}>
            <input type="radio" name={name} value={value} defaultChecked={defaultValue === value} />
            <Icon aria-hidden="true" />
            <span className="sr-only">{optionLabel}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
