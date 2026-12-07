import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCatalogSettings } from "@/lib/catalog/queries";
import { CatalogListEditor } from "./catalog-list-editor";

/** Compone una página independiente para un catálogo de configuración. */
export function SettingsCatalogPage({ kind }: { kind: "category" | "brand" }) {
  const title = kind === "category" ? "Categorías" : "Marcas";
  return <main className="admin-page-content settings-page">
    <header className="settings-header"><h1>{title}</h1><p>{kind === "category" ? "Organiza los productos y asigna un icono a cada categoría." : "Administra las marcas disponibles para tus productos."}</p></header>
    <Suspense fallback={<p>Cargando {title.toLowerCase()}…</p>}><SettingsContent kind={kind} title={title} /></Suspense>
  </main>;
}

async function SettingsContent({ kind, title }: { kind: "category" | "brand"; title: string }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") redirect("/login");
  const data = await getCatalogSettings();
  return <div style={{ maxWidth: 800 }}><CatalogListEditor kind={kind} title={title} items={kind === "category" ? data.categories : data.brands} /></div>;
}
