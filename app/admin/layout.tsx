import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminLayout } from "./admin-layout";
import { getAdministrativeAccess } from "@/lib/users/access";

export default function AdminRouteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <Suspense fallback={<div className="auth-pending">Verificando acceso…</div>}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}

async function AdminGuard({ children }: Readonly<{ children: ReactNode }>) {
  const access = await getAdministrativeAccess();
  const session = access?.session;

  if (!session) {
    redirect("/login");
  }

  if (!access) {
    redirect("/login?access=denied");
  }

  const initials = session.user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return <AdminLayout initials={initials} userEmail={session.user.email} permissions={access.permissions} isOwner={access.isOwner} roleName={access.roleName}>{children}</AdminLayout>;
}
