import type { ReactNode } from "react";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/app/login/login-form";
import { auth } from "@/lib/auth";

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
  const session = await auth.api.getSession({ headers: await headers() });

  if (session?.user.role === "admin") {
    redirect("/admin");
  }

  return children;
}
