import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/app/login/login-form";
import { getAdministrativeAccess } from "@/lib/users/access";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="auth-pending">Cargando acceso…</div>}>
      <RedirectSignedInAdmin>
        <LoginForm />
      </RedirectSignedInAdmin>
    </Suspense>
  );
}

async function RedirectSignedInAdmin({
  children,
}: Readonly<{ children: ReactNode }>) {
  const access = await getAdministrativeAccess();

  if (access) {
    redirect("/admin");
  }

  return children;
}
