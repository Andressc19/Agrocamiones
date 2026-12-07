"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Eye, EyeOff } from "lucide-react";
import { FieldHelp } from "@/components/ui/field-help";
import { activateAdministrativeAccount } from "./actions";
import authStyles from "../login/login.module.css";
import layout from "./activation.module.css";

export function ActivationForm() {
  const [token, setToken] = useState<string | null>(null);
  const initialToken = useRef<string | null>(null);
  const [state, action, pending] = useActionState(activateAdministrativeAccount, {});
  useEffect(() => {
    const value = initialToken.current ?? new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
    initialToken.current = value;
    window.history.replaceState(null, "", window.location.pathname);
    const frame = requestAnimationFrame(() => setToken(value));
    return () => cancelAnimationFrame(frame);
  }, []);
  return <main className={`login-page ${authStyles.page} ${layout.page}`} data-theme="light">
    <aside className="login-visual" aria-label="Agrocamiones">
      <Link className="login-brand" href="/" aria-label="Agrocamiones, ir al inicio"><span className="brand-mark">A</span><span className="brand-name">agro<span>camiones</span></span></Link>
      <div className="login-visual-copy"><p className="login-visual-eyebrow">AGROCAMIONES</p><h1>Todo en su lugar.<br />Listo para avanzar.</h1><p>Gestiona el catálogo y las operaciones de tu negocio desde un solo espacio.</p></div>
    </aside>
    <section className="login-main" aria-labelledby="activation-heading"><div className="login-shell"><section className={`login-card ${state.success ? layout.successCard : ""}`}>
      <Link className={authStyles.formBrand} href="/" aria-label="Agrocamiones, ir a la tienda"><span className={authStyles.formBrandMark} aria-hidden="true">A</span><span>agrocamiones</span></Link>
      {state.success ? <>
        <div className={layout.success} role="status">
          <span className={layout.successIcon} aria-hidden="true"><Check /></span>
          <div><h2 id="activation-heading">Todo listo</h2><p>Tu cuenta está activa. Inicia sesión para acceder a tu espacio de trabajo.</p></div>
        </div>
        <Link className={`login-submit ${layout.submitLink}`} href="/login">Iniciar sesión</Link>
      </> : <>
      <div className="login-heading"><h2 id="activation-heading">Activa tu cuenta</h2><p>Elige una contraseña para acceder a tu cuenta.</p></div>
      {token === "" ? <p className="login-error" role="alert">Abre el enlace completo de tu invitación. Si venció o ya lo utilizaste, solicita uno nuevo al administrador.</p> : <form action={action} className="login-form" aria-busy={pending}>
        <input type="hidden" name="token" value={token ?? ""} />
        <ActivationPassword id="activation-password" name="password" label="Contraseña" placeholder="Contraseña" help="Usa entre 12 y 128 caracteres. Puedes utilizar una frase larga y un gestor de contraseñas." />
        <ActivationPassword id="activation-confirm" name="confirmPassword" label="Confirmar contraseña" placeholder="Repite tu contraseña" help="Repite la misma contraseña para evitar errores al escribir." />
        {state.error && <p className="login-error" role="alert">{state.error}</p>}
        <button className="login-submit" disabled={pending || !token}>{pending ? "Activando…" : "Activar cuenta"}</button>
      </form>}</>}
      <Link className={authStyles.back} href="/">Volver a la tienda</Link>
    </section></div></section>
  </main>;
}

function ActivationPassword({ id, name, label, placeholder, help }: { id: string; name: string; label: string; placeholder: string; help: string }) {
  const [visible, setVisible] = useState(false);
  return <div className="login-field"><label htmlFor={id}>{label} <FieldHelp id={id} label={label.toLowerCase()} placement="start">{help}</FieldHelp></label><div className="login-input-wrap"><input id={id} name={name} type={visible ? "text" : "password"} minLength={12} maxLength={128} required autoComplete="new-password" placeholder={placeholder} /><button className="login-password-toggle" type="button" onClick={() => setVisible((value) => !value)} aria-pressed={visible} aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLowerCase()}`}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button></div></div>;
}
