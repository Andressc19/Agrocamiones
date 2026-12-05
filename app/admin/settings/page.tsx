import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCatalogSettings } from "@/lib/catalog/queries";
import { CatalogListEditor } from "./catalog-list-editor";

export default function SettingsPage() {
  return (
    <main className="admin-page-content settings-page">
      <header className="settings-header">
        <h1>Configuración</h1>
        <p>Administra las categorías y marcas que se pueden elegir al crear o editar un producto.</p>
      </header>
      {/* Con cacheComponents, lo que lee la sesión o la base va dentro de Suspense (igual que en editar producto). */}
      <Suspense fallback={<div className="panel product-form-loading" aria-label="Cargando configuración"><span /><span /><span /></div>}>
        <SettingsContent />
      </Suspense>
    </main>
  );
}

async function SettingsContent() {
  // La página también revisa el rol. Las acciones lo vuelven a revisar por su cuenta,
  // porque se pueden llamar sin pasar por esta página.
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") redirect("/login");

  const { categories, brands } = await getCatalogSettings();
  return (
    <div className="settings-grid">
      <CatalogListEditor kind="category" title="Categorías" items={categories} />
      <CatalogListEditor kind="brand" title="Marcas" items={brands} />
    </div>
  );
}
