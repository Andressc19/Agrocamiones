"use client";

import { useEffect, useState } from "react";
import { ChevronRight, CircleCheck, Clock3, LockKeyhole, MailCheck } from "lucide-react";
import { Dialog } from "@/components/ui/geist/dialog";
import { DataTable } from "@/components/ui/data-table";
import table from "@/components/ui/data-table.module.css";
import { PERMISSION_GROUPS } from "@/lib/users/permissions";
import { VERIFICATION_LABELS, type AccountVerification } from "@/lib/users/profile";
import { InvitationForm, MemberAccessForm, PrincipalProfileForm, VerifyOwnEmailForm } from "./management-forms";
import styles from "./user-management.module.css";

export type DirectoryEntry = {
  id: string; memberId: string | null; name: string; firstName: string | null; lastName: string | null; phone: string | null;
  email: string; roleId: string | null; roleName: string; permissions: string[]; isOwner: boolean;
  status: "pending" | "active" | "blocked"; verification: AccountVerification;
  createdAt: string; activatedAt: string | null; invitationExpiresAt: string | null; lastSentAt: string | null;
};
type Role = { id: string; name: string; permissions: string[] };
const STATUS_ICONS = { active: CircleCheck, blocked: LockKeyhole, pending: Clock3 };

function AccessIcon({ status }: { status: DirectoryEntry["status"] }) {
  const Icon = STATUS_ICONS[status];
  return <Icon aria-hidden="true" />;
}

const STATUS_LABELS = { pending: "Pendiente de activación", active: "Activo", blocked: "Bloqueado" };

function date(value: string | null) {
  return value ? new Date(value).toLocaleString("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "short" }) : "Sin registrar";
}

export function UserDirectory({ entries, roles, emailConfigured, currentUserId }: { entries: DirectoryEntry[]; roles: Role[]; emailConfigured: boolean; currentUserId: string }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = entries.find((entry) => entry.id === selectedId);
  const filtered = entries.filter((entry) => `${entry.name} ${entry.email} ${entry.roleName}`.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es")));
  useEffect(() => {
    if (!selectedId) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [selectedId]);
  return <>
    <DataTable label="Cuentas del sistema" searchLabel="Buscar usuario" placeholder="Nombre, correo o rol" searchHelp="Busca por nombre, correo electrónico o nombre del rol." query={query} onQueryChange={setQuery} count={filtered.length} countLabel={filtered.length === 1 ? "usuario" : "usuarios"} emptyTitle="No encontramos usuarios" emptyDescription="Prueba con otro nombre, correo o rol.">
        <table><thead><tr><th scope="col">Usuario</th><th scope="col">Rol</th><th scope="col">Acceso</th><th scope="col">Verificación</th><th scope="col"><span className={styles.srOnly}>Detalle</span></th></tr></thead><tbody>
          {filtered.map((entry) => <tr key={entry.id} onClick={() => setSelectedId(entry.id)}><td><button className={styles.userName} type="button" onClick={() => setSelectedId(entry.id)}><span className={styles.userAvatar} aria-hidden="true">{entry.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}</span><span><strong>{entry.name}</strong><small>{entry.email}</small></span></button></td><td>{entry.roleName}</td><td><span className={`${table.badge} ${entry.status === "blocked" ? table.negative : entry.status === "active" ? table.positive : table.neutral}`}><AccessIcon status={entry.status} />{STATUS_LABELS[entry.status]}</span></td><td><span className={`${table.badge} ${entry.verification === "verified" ? table.positive : table.neutral}`}>{entry.verification === "verified" && <MailCheck aria-hidden="true" />}{VERIFICATION_LABELS[entry.verification]}</span></td><td><button className={styles.detailButton} type="button" onClick={() => setSelectedId(entry.id)} aria-label={`Ver usuario ${entry.name}`}><ChevronRight aria-hidden="true" /></button></td></tr>)}
        </tbody></table>
    </DataTable>
    <Dialog open={Boolean(selected)} onClose={() => setSelectedId(null)} title="Detalle del usuario" className={styles.createDrawer}>
      {selected && <div className={styles.drawerBody}>
        <div className={styles.userSummary}><h2>{selected.name}</h2><p>{selected.roleName}</p><span className={table.badge + " " + (selected.status === "blocked" ? table.negative : selected.status === "active" ? table.positive : table.neutral)}><AccessIcon status={selected.status} />{STATUS_LABELS[selected.status]}</span></div>
        <section className={styles.detailSection}><h3>Datos personales</h3><dl className={styles.userDetails}><div><dt>Nombre</dt><dd>{selected.firstName || selected.name}</dd></div><div><dt>Apellidos</dt><dd>{selected.lastName || "Sin registrar"}</dd></div><div><dt>Correo electrónico</dt><dd>{selected.email}</dd></div><div><dt>Teléfono</dt><dd>{selected.phone || "Sin registrar"}</dd></div></dl></section>
        <section className={styles.detailSection}><h3>Verificación de cuenta</h3><span className={`${table.badge} ${selected.verification === "verified" ? table.positive : table.neutral}`}>{VERIFICATION_LABELS[selected.verification]}</span><dl className={styles.userDetails}><div><dt>Cuenta creada</dt><dd>{date(selected.createdAt)}</dd></div>{selected.memberId && <><div><dt>Invitación enviada</dt><dd>{selected.lastSentAt ? date(selected.lastSentAt) : "Sin enviar"}</dd></div>{selected.invitationExpiresAt && <div><dt>Vencimiento de invitación</dt><dd>{date(selected.invitationExpiresAt)}</dd></div>}<div><dt>Cuenta activada</dt><dd>{selected.activatedAt ? date(selected.activatedAt) : "Sin activar"}</dd></div></>}</dl>
          {selected.memberId && selected.status === "pending" && <InvitationForm id={selected.memberId} configured={emailConfigured} sent={Boolean(selected.lastSentAt)} />}
          {selected.isOwner && selected.id === currentUserId && selected.verification !== "verified" && <VerifyOwnEmailForm configured={emailConfigured} />}
        </section>
        <section className={styles.detailSection}><h3>Permisos</h3>{selected.isOwner ? <p>Acceso completo como administrador principal.</p> : <ul className={styles.permissionSummary}>{PERMISSION_GROUPS.flatMap((group) => group.permissions.filter((permission) => selected.permissions.includes(permission.key)).map((permission) => <li key={permission.key}>{group.label} · {permission.label}</li>))}</ul>}</section>
        {(selected.memberId || selected.isOwner && selected.id === currentUserId) && <details className={styles.editDetails} key={selected.id}><summary>Editar datos{selected.memberId ? " y acceso" : ""}</summary>{selected.memberId && selected.roleId ? <MemberAccessForm key={selected.id} member={{ ...selected, id: selected.memberId, roleId: selected.roleId }} roles={roles} /> : <PrincipalProfileForm key={selected.id} profile={selected} />}</details>}
      </div>}
    </Dialog>
  </>;
}
