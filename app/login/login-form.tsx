"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { flushSync } from "react-dom";
import { authClient } from "@/lib/auth-client";
import { FieldHelp } from "@/components/ui/field-help";
import styles from "./login.module.css";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLight, setIsLight] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem("agrocamiones-login-theme") !== "dark") return;
    const frame = window.requestAnimationFrame(() => setIsLight(false));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const nextTheme = isLight ? "dark" : "light";
    window.localStorage.setItem("agrocamiones-login-theme", nextTheme);
    const buttonBounds = event.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty(
      "--login-theme-origin",
      `${buttonBounds.left + buttonBounds.width / 2}px ${buttonBounds.top + buttonBounds.height / 2}px`,
    );

    const updateTheme = () => flushSync(() => setIsLight(nextTheme === "light"));
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => { finished?: Promise<void> };
    };

    if (transitionDocument.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.dataset.loginTransition = nextTheme === "light" ? "expand" : "contract";
      const transition = transitionDocument.startViewTransition(updateTheme);
      transition.finished?.then(
        () => delete document.documentElement.dataset.loginTransition,
        () => delete document.documentElement.dataset.loginTransition,
      );
    } else {
      delete document.documentElement.dataset.loginTransition;
      updateTheme();
    }
  }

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
    <main className={`login-page ${styles.page}`} data-theme={isLight ? "light" : "dark"}>
      <aside className="login-visual" aria-label="Agrocamiones">
        <Link className="login-brand" href="/" aria-label="Agrocamiones, ir al inicio">
          <span className="brand-mark">A</span>
          <span className="brand-name">agro<span>camiones</span></span>
        </Link>
        <div className="login-visual-copy">
          <p className="login-visual-eyebrow">AGROCAMIONES</p>
          <h1>Todo en su lugar.<br />Listo para avanzar.</h1>
          <p>Gestiona el catálogo y las operaciones de tu negocio desde un solo espacio.</p>
        </div>
      </aside>

      <section className="login-main" aria-labelledby="login-heading">
        <button className="login-theme-toggle" type="button" onClick={toggleTheme} aria-label={isLight ? "Cambiar a modo oscuro" : "Cambiar a modo claro"} title={isLight ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}>
          {isLight ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        </button>
        <div className="login-shell">
          <section className="login-card">
            <Link className={styles.formBrand} href="/" aria-label="Agrocamiones, ir a la tienda"><span className={styles.formBrandMark} aria-hidden="true">A</span><span>agrocamiones</span></Link>
          <div className="login-heading">
            <h2 id="login-heading">Acceso a administración</h2>
            <p>Inicia sesión para gestionar Agrocamiones.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">Correo electrónico <FieldHelp id="login-email" label="correo electrónico" placement="start">Usa el correo registrado por el administrador para tu cuenta.</FieldHelp></label>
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
                placeholder="Correo electrónico"
              />
            </div>

            <div className="login-field">
              <label htmlFor="password">Contraseña <FieldHelp id="login-password" label="contraseña" placement="start">Escribe la contraseña de tu cuenta. Puedes usar el botón del ojo para comprobarla.</FieldHelp></label>
              <div className="login-input-wrap">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Contraseña"
                />
                <button className="login-password-toggle" type="button" aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error ? <p className="login-error" role="alert">{error}</p> : null}

            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Verificando…" : "Iniciar sesión"}
            </button>
          </form>

          <Link className={styles.back} href="/">Volver a la tienda</Link>
        </section>
      </div>
      </section>
    </main>
  );
}
