import { Suspense } from "react";
import { requireOwner } from "@/lib/users/access";
import { PERMISSION_GROUPS } from "@/lib/users/permissions";
import styles from "../../users/user-management.module.css";

export default function PermissionsPage() {
  return <main className="admin-page-content settings-page"><header className="settings-header"><h1>Permisos</h1><p>Acciones disponibles para los roles administrativos.</p></header><Suspense fallback={<p>Cargando permisos…</p>}><PermissionsContent /></Suspense></main>;
}

async function PermissionsContent() {
  await requireOwner();
  return <div className={styles.layout}>{PERMISSION_GROUPS.map((group) => <section className={styles.panel} key={group.label}><h2>{group.label}</h2><ul>{group.permissions.map((permission) => <li key={permission.key}>{permission.label} · {permission.key}</li>)}</ul></section>)}<p>Los permisos se asignan desde Roles. No se crean claves libres: cada permiso corresponde a una operación protegida en el servidor.</p></div>;
}
