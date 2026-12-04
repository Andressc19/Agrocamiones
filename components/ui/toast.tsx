"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, Info } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

const toastIcons = {
  success: Check,
  error: CircleAlert,
  info: Info,
};

/** Muestra una notificación temporal con estilos y semántica según su tipo. */
export function Toast({ message, variant = "success", duration = 3500 }: {
  message: string;
  variant?: ToastVariant;
  duration?: number;
}) {
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);
  const Icon = toastIcons[variant];

  useEffect(() => {
    const hideTimer = window.setTimeout(() => setLeaving(true), Math.max(0, duration - 300));
    const removeTimer = window.setTimeout(() => setVisible(false), duration);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(removeTimer);
    };
  }, [duration]);

  if (!visible) return null;

  return <div className={`app-toast app-toast-${variant}${leaving ? " app-toast-leaving" : ""}`} role={variant === "error" ? "alert" : "status"} aria-live={variant === "error" ? "assertive" : "polite"}><span><Icon aria-hidden="true" /></span>{message}</div>;
}
