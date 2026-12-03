"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

export function SuccessToast({ message, queryKey }: { message: string; queryKey: "created" | "updated" }) {
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(queryKey)) {
      url.searchParams.delete(queryKey);
      window.history.replaceState(window.history.state, "", url);
    }
    const hideTimer = window.setTimeout(() => setLeaving(true), 3200);
    const removeTimer = window.setTimeout(() => setVisible(false), 3500);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(removeTimer);
    };
  }, [queryKey]);

  if (!visible) return null;

  return <div className={`success-toast${leaving ? " success-toast-leaving" : ""}`} role="status" aria-live="polite"><span><Check aria-hidden="true" /></span>{message}</div>;
}
