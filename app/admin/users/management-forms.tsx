"use client";

import { LockKeyhole, LockKeyholeOpen, Save } from "lucide-react";
import { useActionState } from "react";
import { FieldHelp } from "@/components/ui/field-help";
import { PERMISSION_GROUPS } from "@/lib/users/permissions";
import { createAdministrativeMember, inviteAdministrativeMember, saveAdministrativeRole, updateAdministrativeMember, updatePrincipalProfile, requestOwnEmailVerification, type UserActionState } from "./actions";
import styles from "./user-management.module.css";

type Role = { id: string; name: string; permissions: string[] };
type Profile = { id: string; firstName: string | null; lastName: string | null; phone: string | null };
type Member = Profile & { name: string; email: string; roleId: string; status: "pending" | "active" | "blocked" };

function ProfileFields({ profile }: { profile?: Profile }) {
  const suffix = profile?.id ?? "new";
  return <>
    <label className={styles.field}><span>Nombre <FieldHelp id={`member-first-${suffix}`} label="nombre">Escribe el nombre o nombres de la persona que usará la cuenta.</FieldHelp></span><input required name="firstName" maxLength={100} placeholder="Ej.: María José" defaultValue={profile?.firstName ?? ""} autoComplete="given-name" /></label>
    <label className={styles.field}><span>Apellidos <FieldHelp id={`member-last-${suffix}`} label="apellidos">Escribe los apellidos de la persona que usará la cuenta.</FieldHelp></span><input required name="lastName" maxLength={100} placeholder="Ej.: Pérez García" defaultValue={profile?.lastName ?? ""} autoComplete="family-name" /></label>
    <label className={styles.field}><span>Teléfono (opcional) <FieldHelp id={`member-phone-${suffix}`} label="teléfono">Número de contacto con código de país. No se utiliza para iniciar sesión ni verifica la cuenta.</FieldHelp></span><input name="phone" type="tel" maxLength={40} placeholder="Ej.: +57 300 000 0000" defaultValue={profile?.phone ?? ""} autoComplete="tel" /></label>
  </>;
}

function Notice({ state }: { state: UserActionState }) {
  return state.error ? <p role="alert" className={`${styles.notice} ${styles.error}`}>{state.error}</p> : state.success ? <p role="status" className={styles.notice}>{state.success}</p> : null;
}

export function RoleForm({ role }: { role?: Role }) {
  const [state, action, pending] = useActionState(saveAdministrativeRole, {});
  return <form action={action} className={styles.form}>
    {role && <input type="hidden" name="id" value={role.id} />}
    <label className={styles.field}><span>Nombre del rol <FieldHelp id={`role-name-${role?.id ?? "new"}`} label="nombre del rol">Usa un nombre que describa el trabajo de la persona, por ejemplo Encargado de catálogo.</FieldHelp></span><input name="name" required maxLength={80} placeholder="Ej.: Encargado de catálogo" defaultValue={role?.name} /></label>
    <div className={styles.permissionGrid}>
      {PERMISSION_GROUPS.map((group) => (
        <fieldset key={group.label}>
          <legend>
            {group.label}{" "}
            <FieldHelp id={`permissions-${role?.id ?? "new"}-${group.permissions[0].key}`} label={`permisos de ${group.label}`}>
              Consultar permite ver el módulo. Para habilitar acciones de creación o edición, selecciona también Consultar.
            </FieldHelp>
          </legend>
          {group.permissions.map((permission) => (
            <label className={styles.check} key={permission.key}>
              <input type="checkbox" name="permissions" value={permission.key} defaultChecked={role?.permissions.includes(permission.key)} />
              {permission.label}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
    <Notice state={state} /><div><button className={styles.button} disabled={pending}>{pending ? "Guardando…" : role ? "Guardar permisos" : "Crear rol"}</button></div>
  </form>;
}

export function CreateMemberForm({ roles, onCreated }: { roles: Role[]; onCreated?(): void }) {
  const [state, action, pending] = useActionState(async (previous: UserActionState, form: FormData) => {
    const result = await createAdministrativeMember(previous, form);
    if (result.success) onCreated?.();
    return result;
  }, {});
  return <form action={action} className={styles.form}><div className={styles.fields}>
    <ProfileFields />
    <label className={styles.field}><span>Correo electrónico <FieldHelp id="member-email" label="correo electrónico">La invitación llegará a este correo. Cada persona debe usar una cuenta individual.</FieldHelp></span><input required type="email" name="email" maxLength={200} placeholder="persona@empresa.com" autoComplete="off" /></label>
    <label className={styles.field}><span>Rol <FieldHelp id="member-role" label="rol">Define los módulos y acciones disponibles después de activar la cuenta.</FieldHelp></span><select required name="roleId" defaultValue=""><option value="" disabled>Selecciona un rol</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
  </div><Notice state={state} /><div><button className={styles.button} disabled={pending || !roles.length}>{pending ? "Creando usuario…" : "Crear usuario"}</button></div></form>;
}

export function MemberAccessForm({ member, roles }: { member: Member; roles: Role[] }) {
  const [state, action, pending] = useActionState(async (previous: UserActionState, form: FormData) => {
    const blocked = form.get("accessAction") === "toggle" ? member.status !== "blocked" : member.status === "blocked";
    if (blocked) form.set("blocked", "on");
    else form.delete("blocked");
    return updateAdministrativeMember(previous, form);
  }, {});
  return <form action={action} className={styles.form}><input type="hidden" name="id" value={member.id} />
    <ProfileFields profile={member} />
    <label className={styles.field}><span>Rol <FieldHelp id={`member-role-${member.id}`} label="rol">Los permisos se actualizan al guardar. Se cerrarán sus sesiones anteriores.</FieldHelp></span><select name="roleId" defaultValue={member.roleId}>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label>
    <Notice state={state} /><div className={styles.accessActions}>
      <button type="submit" name="accessAction" value="save" className={styles.button} disabled={pending}><Save aria-hidden="true" />{pending ? "Guardando…" : "Guardar acceso"}</button>
      <button type="submit" name="accessAction" value="toggle" className={`${styles.button} ${member.status === "blocked" ? styles.secondary : styles.danger}`} disabled={pending}>{member.status === "blocked" ? <LockKeyholeOpen aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}{member.status === "blocked" ? "Desbloquear acceso" : "Bloquear acceso"}</button>
    </div>
  </form>;
}

export function PrincipalProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updatePrincipalProfile, {});
  return <form action={action} className={styles.form}><input type="hidden" name="id" value={profile.id} /><ProfileFields profile={profile} /><Notice state={state} /><div><button className={styles.button} disabled={pending}>{pending ? "Guardando…" : "Guardar datos"}</button></div></form>;
}

export function VerifyOwnEmailForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(requestOwnEmailVerification, {});
  return <form action={action} className={styles.form}><Notice state={state} /><div><button className={`${styles.button} ${styles.secondary}`} disabled={pending || !configured} title={!configured ? "El envío de correo no está disponible" : undefined}>{pending ? "Enviando…" : "Verificar mi correo"}</button></div></form>;
}

export function InvitationForm({ id, configured, sent }: { id: string; configured: boolean; sent: boolean }) {
  const [state, action, pending] = useActionState(inviteAdministrativeMember, {});
  return <form action={action} className={styles.form}><input type="hidden" name="id" value={id} /><p id={`invitation-help-${id}`} className={styles.invitationHelp}>Envía un enlace al correo del usuario para que active su cuenta y cree su contraseña.</p><Notice state={state} /><div><button aria-describedby={`invitation-help-${id}`} className={`${styles.button} ${styles.secondary}`} disabled={pending || !configured} title={!configured ? "El envío de correo no está disponible" : undefined}>{pending ? "Enviando…" : sent ? "Reenviar invitación" : "Enviar invitación"}</button></div></form>;
}
