import { Suspense } from "react";

export default function AdminHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  return <main className="admin-page-content dashboard-page" aria-label="Inicio del administrador"><Suspense fallback={null}><AccessNotice searchParams={searchParams} /></Suspense></main>;
}

async function AccessNotice({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  return params.access === "denied" ? <section className="panel" style={{ padding: 24 }} role="status"><h1>Este módulo no está disponible para tu cuenta</h1><p>Puedes continuar desde los módulos del menú. Si necesitas otro acceso, solicítalo al administrador.</p></section> : null;
}
