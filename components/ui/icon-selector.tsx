"use client";

import { useId, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Ban, Check, ChevronDown } from "lucide-react";
import styles from "./icon-selector.module.css";

export type IconOption = { value: string; label: string; Icon: LucideIcon };

/** Selector flotante con vista previa y valor persistente en el formulario, incluso con el panel cerrado. */
export function IconSelector({ name, options, defaultValue = "", label }: {
  name: string; options: IconOption[]; defaultValue?: string | null; label: string;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const choices = [{ value: "", label: "Sin ícono", Icon: Ban }, ...options];
  const selected = choices.find((option) => option.value === value) ?? choices[0];
  const SelectedIcon = selected.Icon;
  function close() { panel.current?.hidePopover(); trigger.current?.focus(); }
  return <div className={styles.selector}>
    <label className={styles.controlLabel} htmlFor={`${id}-trigger`}>{label}</label>
    <input type="hidden" name={name} value={value} />
    <button type="button" id={`${id}-trigger`} ref={trigger} className={styles.trigger} aria-controls={id} aria-label={`${label}: ${selected.label}. Cambiar ícono`} aria-haspopup="dialog" aria-expanded={open} title={selected.label} onClick={() => {
      const rect = trigger.current?.getBoundingClientRect();
      if (rect) setPosition({ left: Math.max(16, Math.min(rect.left, window.innerWidth - Math.min(332, window.innerWidth - 32) - 16)), top: window.innerHeight - rect.bottom >= 380 ? rect.bottom + 8 : Math.max(16, rect.top - 380) });
      panel.current?.togglePopover();
    }}><SelectedIcon aria-hidden="true" /><ChevronDown className={styles.caret} aria-hidden="true" /></button>
    <div id={id} ref={panel} popover="auto" className={styles.panel} style={position} role="dialog" aria-label={`Elegir ${label.toLocaleLowerCase("es")}`} onToggle={(event) => setOpen(event.newState === "open")}>
      <fieldset className={styles.fieldset}><legend className={styles.legend}>{label}</legend>
        <div className={styles.grid}>{choices.map(({ value: optionValue, label: optionLabel, Icon }) => <label className={styles.option} key={optionValue} title={optionLabel}>
          <input type="radio" name={`${name}-${id}`} value={optionValue} aria-label={optionLabel} checked={value === optionValue} onChange={() => setValue(optionValue)} onClick={close} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); close(); } }} />
          <Icon aria-hidden="true" /><Check className={styles.selected} aria-hidden="true" /><span className={styles.tooltip} aria-hidden="true">{optionLabel}</span>
        </label>)}</div>
      </fieldset>
    </div>
  </div>;
}
