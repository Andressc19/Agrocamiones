"use client";

import { useEffect } from "react";
import { Check, X } from "lucide-react";
import styles from "./geist.module.css";

export function Toast({ message, onDismiss }: { message: string; onDismiss(): void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 3600);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return <div className={styles.toast} role="status"><Check aria-hidden="true" /><span>{message}</span><button type="button" onClick={onDismiss} aria-label="Cerrar aviso"><X aria-hidden="true" /></button></div>;
}
