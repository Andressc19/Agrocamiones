import { Suspense } from "react";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { requirePermission } from "@/lib/users/access";
import { getCatalogSettings } from "@/lib/catalog/queries";
import { CatalogListEditor } from "./catalog-list-editor";

/** Compone una página independiente para un catálogo de configuración. */
export function SettingsCatalogPage({ kind }: { kind: "category" | "brand" }) {
  const title = kind === "category" ? "Categorías" : "Marcas";
  return <main className="admin-page-content settings-page">
    <header className="settings-header"><h1>{title}</h1><p>{kind === "category" ? "Organiza los productos y asigna un icono a cada categoría." : "Administra las marcas disponibles para tus productos."}</p></header>
    <Suspense fallback={<SectionLoading label={title.toLowerCase()} />}><SettingsContent kind={kind} title={title} /></Suspense>
  </main>;
}

async function SettingsContent({ kind, title }: { kind: "category" | "brand"; title: string }) {
  const access = await requirePermission("configuracion.ver");
  const data = await getCatalogSettings();
  if (!access.permissions.includes("configuracion.editar")) return <section className="panel" style={{ padding: 24 }}><h2>{title}</h2><ul>{(kind === "category" ? data.categories : data.brands).map((item) => <li key={item.id}>{item.name} · {item.productCount} productos asociados · {item.isActive ? "Activa" : "Desactivada"}</li>)}</ul></section>;
  return <CatalogListEditor kind={kind} title={title} items={kind === "category" ? data.categories : data.brands} />;
}
