"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/admin",
      });

      if (result.error) {
        setError("No pudimos iniciar sesión. Revisa el correo y la contraseña.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("No fue posible conectar con el servicio de acceso. Intenta de nuevo.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-shell">
        <section className="login-card" aria-labelledby="login-heading">
          <Link className="login-brand" href="/" aria-label="Agrocamiones">
            <span className="brand-mark">A</span>
            <span className="brand-name">agro<span>camiones</span></span>
          </Link>

          <div className="login-heading">
            <p className="login-eyebrow">ACCESO ADMINISTRATIVO</p>
            <h1 id="login-heading">Iniciar sesión</h1>
            <p>Ingresa con la cuenta autorizada de Agrocamiones.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">Correo electrónico</label>
              <div className="login-input-wrap">
                <Mail aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nombre@empresa.com"
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">Contraseña</label>
              <div className="login-input-wrap">
                <LockKeyhole aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Tu contraseña"
                />
              </div>
            </div>

            {error ? <p className="login-error" role="alert">{error}</p> : null}

            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Verificando…" : "Iniciar sesión"}
            </button>
          </form>

          <div className="login-footnote">
            <span className="login-footnote-mark" aria-hidden="true"><LockKeyhole /></span>
            <p>El acceso es solo para usuarios creados por el administrador.</p>
          </div>
        </section>
        <p className="login-copyright">Agrocamiones <span aria-hidden="true">·</span> Gestión comercial</p>
      </div>
    </main>
  );
}
