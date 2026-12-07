import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getAdminUsers } from "@/lib/users/queries";

export default function UsersPage() {
  return <main className="admin-page-content quotes-page">
    <header className="quotes-header"><div><h1>Usuarios</h1><p>Consulta las cuentas del equipo administrativo y de los representantes de ventas.</p></div></header>
    <Suspense fallback={<p>Cargando usuarios…</p>}><UsersList /></Suspense>
  </main>;
}

async function UsersList() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") redirect("/login");
  const users = await getAdminUsers();
  return <div className="panel quotes-table-wrap"><table className="quotes-table"><caption style={{ textAlign: "left", padding: 16 }}>Usuarios registrados · hasta 200 cuentas</caption><thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th></tr></thead><tbody>{users.map((user) => {
    const blocked = user.banned && (!user.banExpires || user.banExpires > new Date());
    return <tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{user.role === "admin" ? "Administrador" : user.role === "representative" ? "Representante" : user.role || "Sin rol asignado"}</td><td><span className={`quote-status ${blocked ? "is-rejected" : "is-accepted"}`}>{blocked ? "Bloqueado" : "Activo"}</span></td></tr>;
  })}</tbody></table></div>;
}
