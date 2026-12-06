import type { QuoteProduct } from "../design-system/catalogo-propuesto/quote-cart";

export type CatalogPreviewProduct = Omit<QuoteProduct, "image"> & { image: string; description: string };

// Datos de demostración exclusivos de la propuesta. No se insertan en la base de datos.
export const previewProducts: CatalogPreviewProduct[] = [
  { id: "preview-filter", name: "Filtro de combustible", category: "Filtros", categoryId: "filtros", sku: "DEMO-FIL-2041", reference: "REF-DEMO-01", image: "/tienda/filtro-muestra.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Consulta la referencia del filtro y compárala con la pieza que necesitas reemplazar." },
  { id: "preview-brake", name: "Disco de freno", category: "Frenos", categoryId: "frenos", sku: "DEMO-FRE-5520", reference: "REF-DEMO-02", image: "/tienda/disco-muestra.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Incluye la referencia y las medidas de tu disco al solicitar la cotización." },
  { id: "preview-tire", name: "Llanta agrícola", category: "Llantas", categoryId: "llantas", sku: "DEMO-LLA-1800", reference: "REF-DEMO-03", image: "/tienda/llanta-muestra.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Comparte las medidas visibles en el costado de la llanta para que el equipo revise tu solicitud." },
  { id: "preview-battery", name: "Batería para maquinaria", category: "Eléctrico", categoryId: "electrico", sku: "DEMO-ELE-1200", reference: "REF-DEMO-04", image: "/tienda/bateria-muestra.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Indica el voltaje y las medidas de la batería que necesitas al cotizar." },
  { id: "preview-motor", name: "Repuestos de motor", category: "Motor", categoryId: "motor", sku: "DEMO-MOT-3100", reference: "REF-DEMO-05", image: "/tienda/motor.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Podemos revisar tu necesidad a partir del modelo, serial y fotos del motor." },
  { id: "preview-oil", name: "Lubricante para maquinaria", category: "Lubricantes", categoryId: "lubricantes", sku: "DEMO-LUB-4000", reference: "REF-DEMO-06", image: "/tienda/lubricantes.webp", brand: "Marca de ejemplo", brandId: "demo", description: "Comparte la especificación del lubricante recomendado para tu maquinaria." },
];

export const previewCategories = [
  { id: "filtros", name: "Filtros" },
  { id: "frenos", name: "Frenos" },
  { id: "llantas", name: "Llantas" },
  { id: "electrico", name: "Eléctrico" },
  { id: "motor", name: "Motor" },
  { id: "lubricantes", name: "Lubricantes" },
];
