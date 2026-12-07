"use client";

import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import styles from "./quote-detail.module.css";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Link de la cotización con botones para copiarlo y para abrir WhatsApp con el mensaje ya escrito. */
export function ShareQuoteBox({ publicUrl, whatsappUrl }: { publicUrl: string; whatsappUrl: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="panel quote-share">
      <h2>Enviar al cliente</h2>
      <div className="quote-share-row">
        <input type="text" readOnly value={publicUrl} aria-label="Link de la cotización" onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className="secondary-button" onClick={copyLink}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? "Copiado" : "Copiar link"}
        </button>
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={styles.whatsAppButton}>
          <WhatsAppIcon /> Enviar por WhatsApp
        </a>
      </div>
      <p className="quote-share-hint">Quien tenga este link puede ver los precios de esta cotización. Envíalo solo al cliente.</p>
    </section>
  );
}
