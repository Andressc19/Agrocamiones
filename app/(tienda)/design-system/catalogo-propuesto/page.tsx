import type { Metadata } from "next";
import CatalogProposal from "./catalog-proposal";

export const metadata: Metadata = {
  title: "Propuesta de catálogo | Agrocamiones",
  description: "Prototipo visual para revisar el flujo de búsqueda y cotización de repuestos.",
};

export default function CatalogProposalPage() {
  return <CatalogProposal />;
}
