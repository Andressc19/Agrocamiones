import type { Metadata } from "next";
import { CatalogPreview } from "@/app/(tienda)/components/templates/catalog-preview";

export const metadata: Metadata = {
  title: "Tienda · Propuesta Geist | Agrocamiones",
  description: "Propuesta del catálogo con diseño atómico y fundamentos de Geist adaptados a Agrocamiones.",
  robots: { index: false, follow: false },
};

export default function GeistCatalogPage() {
  return <CatalogPreview />;
}
