import type { LucideIcon } from "lucide-react";
import { Ban, Check } from "lucide-react";
import styles from "./icon-selector.module.css";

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
    <fieldset className={styles.selector}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.grid}>
        {[{ value: "", label: "Sin ícono", Icon: Ban }, ...options].map(({ value, label: optionLabel, Icon }) => (
          <label className={styles.option} key={value}>
            <input type="radio" name={name} value={value} aria-label={optionLabel} defaultChecked={(defaultValue ?? "") === value} />
            <Icon aria-hidden="true" />
            <Check className={styles.selected} aria-hidden="true" />
            <span className={styles.tooltip} aria-hidden="true">{optionLabel}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
