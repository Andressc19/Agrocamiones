import { Suspense } from "react";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { getAdministrativeDirectory } from "@/lib/users/queries";
import { RoleForm } from "../../users/management-forms";
import styles from "../../users/user-management.module.css";

export default function RolesPage() {
  return <main className="admin-page-content settings-page"><header className="settings-header"><h1>Roles del equipo</h1><p>Define qué puede consultar y modificar cada cuenta administrativa.</p></header><Suspense fallback={<SectionLoading label="roles" />}><RolesContent /></Suspense></main>;
}

async function RolesContent() {
  const { roles } = await getAdministrativeDirectory();
  return <div className={styles.layout}><section className={styles.panel}><h2>Crear rol</h2><RoleForm /></section><section className={styles.panel}><h2>Roles disponibles</h2><p>El administrador principal tiene acceso completo y no se modifica desde esta pantalla. Los cambios de un rol se aplican a todas sus cuentas.</p><ul className={styles.list}>{roles.map((role) => <li className={styles.row} key={role.id}><h3>{role.name}</h3><p>{role.permissions.length} permisos</p><details><summary>Editar permisos de {role.name}</summary><RoleForm role={role} /></details></li>)}</ul></section></div>;
}
