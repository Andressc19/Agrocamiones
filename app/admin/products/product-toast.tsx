"use client";

import { useEffect } from "react";
import { Toast } from "@/components/ui/toast";

export function ProductToast({ message, queryKey }: { message: string; queryKey: "created" | "updated" }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(queryKey)) {
      url.searchParams.delete(queryKey);
      window.history.replaceState(window.history.state, "", url);
    }
  }, [queryKey]);

  return <Toast message={message} variant="success" />;
}
