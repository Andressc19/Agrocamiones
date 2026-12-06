import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Agrocamiones | Repuestos para maquinaria agrícola",
  description: "Explora el catálogo de repuestos para maquinaria agrícola de Agrocamiones.",
};

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return children;
}
