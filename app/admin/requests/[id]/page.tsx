import { Suspense } from "react";
import Image from "next/image";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { quoteRequests } from "@/lib/db/schema";

export default function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  return <main className="admin-page-content quotes-page"><Suspense fallback={<p>Cargando solicitud…</p>}><RequestContent params={params} /></Suspense></main>;
}

async function RequestContent({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") redirect("/login");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [request] = await db.select().from(quoteRequests).where(eq(quoteRequests.id, id));
  if (!request) notFound();
  return <>
    <header className="quotes-header"><div><h1>Solicitud SOL-{String(request.number).padStart(6, "0")}</h1><p>Recibida · {request.createdAt.toLocaleString("es-CO", { timeZone: "America/Bogota" })}</p></div></header>
    <section className="panel quote-detail"><h2>Cliente</h2><dl className="quote-detail-grid"><div><dt>{request.firstName ? "Nombre" : "Nombre registrado"}</dt><dd>{request.firstName || request.customerName}</dd></div><div><dt>Apellidos</dt><dd>{request.lastName || "No registrados por separado"}</dd></div><div><dt>WhatsApp declarado, sin verificar</dt><dd>{request.customerPhone}</dd></div></dl>
      <h2>Productos solicitados</h2>{request.items.length ? <ul>{request.items.map((item) => <li key={item.productId}>{item.quantity} × {item.name} · SKU {item.sku}</li>)}</ul> : <p>Solicitud de identificación sin productos del catálogo.</p>}
      {request.needsIdentification && <><h2>Pieza por identificar</h2><dl className="quote-detail-grid"><div><dt>Marca</dt><dd>{request.machineBrand || "Sin indicar"}</dd></div><div><dt>Modelo o año</dt><dd>{request.machineModel || "Sin indicar"}</dd></div><div><dt>Referencia</dt><dd>{request.reference || "Sin indicar"}</dd></div></dl><p className="quote-notes">{request.description || "Consultar las fotografías."}</p></>}
      {request.photos.length > 0 && <><h2>Fotos adjuntas</h2><div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>{request.photos.map((photo, index) => <a key={photo.storageKey} href={photo.url} target="_blank" rel="noreferrer" aria-label={`Abrir fotografía ${index + 1}`}><Image src={photo.url} alt={`Pieza por identificar, fotografía ${index + 1}`} width={180} height={150} unoptimized style={{ objectFit: "contain" }} /></a>)}</div></>}
    </section>
  </>;
}
