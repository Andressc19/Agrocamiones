import { Suspense } from "react";
import { SectionLoading } from "@/components/ui/loading/section-loading";
import { requireOwner } from "@/lib/users/access";
import { getAdminUsers, getAdministrativeDirectory } from "@/lib/users/queries";
import { invitationEmailConfigured } from "@/lib/users/invitation-email";
import { accountVerification } from "@/lib/users/profile";
import { ALL_STAFF_PERMISSIONS } from "@/lib/users/permissions";
import { CreateUserDrawer } from "./create-user-drawer";
import { UserDirectory, type DirectoryEntry } from "./user-directory";
import { PageHeading } from "@/components/layout/page-heading";
import styles from "./user-management.module.css";

export default function UsersPage() {
  return <main className="admin-page-content quotes-page"><Suspense fallback={<SectionLoading label="usuarios" />}><UsersList /></Suspense></main>;
}

async function UsersList() {
  const access = await requireOwner();
  const [users, { roles, members }] = await Promise.all([getAdminUsers(), getAdministrativeDirectory()]);
  const entries: DirectoryEntry[] = [
    ...members.map((member) => ({ ...member, memberId: member.id, isOwner: false, verification: accountVerification(member), createdAt: member.createdAt.toISOString(), activatedAt: member.activatedAt?.toISOString() ?? null, invitationExpiresAt: member.invitationExpiresAt?.toISOString() ?? null, lastSentAt: member.invitationReady || member.activatedAt ? member.lastSentAt?.toISOString() ?? null : null })),
    ...users.filter((identity) => identity.role !== "staff").map((identity): DirectoryEntry => ({ ...identity, memberId: null, roleId: null, isOwner: identity.role === "admin", roleName: identity.role === "admin" ? "Administrador" : identity.role === "representative" ? "Representante" : "Sin rol asignado", permissions: identity.role === "admin" ? [...ALL_STAFF_PERMISSIONS] : [], status: identity.banned && (!identity.banExpires || identity.banExpires > new Date()) ? "blocked" : "active", verification: accountVerification({ emailVerified: identity.emailVerified, invitationReady: false, invitationExpiresAt: null }), createdAt: identity.createdAt.toISOString(), activatedAt: null, invitationExpiresAt: null, lastSentAt: null })),
  ].sort((left, right) => left.name.localeCompare(right.name, "es"));
  return <div className={styles.layout}><PageHeading title="Usuarios" description="Gestiona las cuentas y el acceso de tu equipo." action={<CreateUserDrawer roles={roles} />} /><UserDirectory entries={entries} roles={roles} emailConfigured={invitationEmailConfigured()} currentUserId={access.session.user.id} /></div>;
}
