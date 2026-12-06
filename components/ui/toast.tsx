"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, Info, X } from "lucide-react";
import styles from "./toast.module.css";

type ToastVariant = "success" | "error" | "info";
const icons = { success: Check, error: CircleAlert, info: Info };

/** Aviso temporal reutilizable, con cierre manual opcional y semántica según el tipo. */
export function Toast({ message, onDismiss, variant = "success", duration = 3500 }: { message: string; onDismiss?(): void; variant?: ToastVariant; duration?: number }) {
  const [visible, setVisible] = useState(true);
  const Icon = icons[variant];
  useEffect(() => {
    const timer = window.setTimeout(() => { setVisible(false); onDismiss?.(); }, duration);
    return () => window.clearTimeout(timer);
  }, [onDismiss, duration]);
  if (!visible) return null;
  return <div className={`${styles.toast} ${styles[variant]}`} role={variant === "error" ? "alert" : "status"}><Icon aria-hidden="true" /><span>{message}</span><button type="button" onClick={() => { setVisible(false); onDismiss?.(); }} aria-label="Cerrar aviso"><X aria-hidden="true" /></button></div>;
}
