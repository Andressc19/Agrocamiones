import { ArrowRight, Camera, ClipboardCheck, MessageSquareText } from "lucide-react";
import { ButtonLink } from "@/components/ui/geist/button";
import styles from "../store-home.module.css";

export function StoreHomeContent() {
  return (
    <main id="contenido">
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>REPUESTOS PARA EL TRABAJO EN EL CAMPO</span>
          <h1 id="home-title">Encuentra la pieza correcta para tu maquinaria</h1>
          <p>Busca por marca, referencia o SKU. Si no tienes el número, te ayudamos a identificarla.</p>
          <div className={styles.heroActions}><ButtonLink variant="accent" href="/tienda">Explorar repuestos <ArrowRight aria-hidden="true" /></ButtonLink><ButtonLink variant="tertiary" href="/cotizacion?identificar" className={styles.heroHelp}>¿No sabes la referencia?</ButtonLink></div>
        </div>
        <div className={styles.heroProof}><span>ASESORÍA POR REFERENCIA</span><p>Confirma la pieza y su compatibilidad antes de continuar con la compra.</p></div>
      </section>
      <section className={styles.process} id="referencias" aria-labelledby="help-title">
        <div className={styles.processIntro}>
          <span className={styles.eyebrow}>TE AYUDAMOS A IDENTIFICARLA</span>
          <h2 id="help-title">¿No sabes la referencia exacta?</h2>
          <p>Cuéntanos la marca y el modelo de tu maquinaria, describe la pieza y comparte cualquier dato visible. Nuestro equipo te ayuda a identificarla antes de cotizar.</p>
          <ButtonLink variant="primary" href="/cotizacion?identificar">Quiero ayuda para identificarla <ArrowRight aria-hidden="true" /></ButtonLink>
        </div>
        <ol className={styles.steps}>
          <li><span className={styles.stepIcon}><Camera aria-hidden="true" /></span><div><span className={styles.stepNumber}>01 / TU NECESIDAD</span><h3>Cuéntanos qué buscas</h3><p>Marca, modelo, referencia o fotos claras de la pieza.</p></div></li>
          <li><span className={styles.stepIcon}><ClipboardCheck aria-hidden="true" /></span><div><span className={styles.stepNumber}>02 / NUESTRA ASESORÍA</span><h3>Validamos tu solicitud</h3><p>El equipo revisa la información y la compatibilidad.</p></div></li>
          <li><span className={styles.stepIcon}><MessageSquareText aria-hidden="true" /></span><div><span className={styles.stepNumber}>03 / TU COTIZACIÓN</span><h3>Recibes una opción para tu maquinaria</h3><p>Te contactamos para continuar con la cotización.</p></div></li>
        </ol>
      </section>
    </main>
  );
}
