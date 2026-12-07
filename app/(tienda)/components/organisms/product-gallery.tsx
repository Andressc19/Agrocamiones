"use client";

import Image from "next/image";
import { useState } from "react";
import { Expand, Package } from "lucide-react";
import { Dialog } from "@/components/ui/geist/dialog";
import styles from "../product-detail.module.css";
import motion from "@/components/ui/motion.module.css";

type Photo = { id: string; url: string; alt: string | null };

export function ProductGallery({ name, images }: { name: string; images: Photo[] }) {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [lens, setLens] = useState<{ left: number; top: number; backgroundSize: string; backgroundPosition: string } | null>(null);
  const photo = images[selected] ?? images[0];
  if (!photo) return <div className={styles.noPhoto}><Package aria-hidden="true" /><span>Imagen no disponible</span></div>;
  return (
    <section className={`${styles.gallery} ${motion.enter}`} aria-label={`Imágenes de ${name}`}>
      {images.length > 1 && <div className={styles.thumbnails} role="group" aria-label="Elegir imagen">
        {images.map((image, index) => <button key={image.id} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index} aria-label={`Ver imagen ${index + 1} de ${name}`}><Image src={image.url} alt="" width={72} height={72} sizes="64px" /></button>)}
      </div>}
      <button className={styles.mainPhoto} type="button" aria-label={`Ampliar imagen de ${name}`} onClick={() => { setLens(null); setExpanded(true); }} onPointerLeave={() => setLens(null)} onBlur={() => setLens(null)} onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const image = event.currentTarget.querySelector("img");
        if (!image?.naturalWidth) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const imageBounds = image.getBoundingClientRect();
        const scale = Math.min(imageBounds.width / image.naturalWidth, imageBounds.height / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        const offsetX = imageBounds.left - bounds.left + (imageBounds.width - width) / 2;
        const offsetY = imageBounds.top - bounds.top + (imageBounds.height - height) / 2;
        const x = event.clientX - bounds.left - offsetX;
        const y = event.clientY - bounds.top - offsetY;
        if (x < 0 || y < 0 || x > width || y > height) { setLens(null); return; }
        const left = Math.max(0, Math.min(bounds.width - 160, event.clientX - bounds.left - 80));
        const top = Math.max(0, Math.min(bounds.height - 140, event.clientY - bounds.top - 70));
        setLens({ left, top, backgroundSize: `${width * 2.5}px ${height * 2.5}px`, backgroundPosition: `${80 - x * 2.5}px ${70 - y * 2.5}px` });
      }}>
        <Image src={photo.url} alt={photo.alt || name} width={900} height={800} sizes="(max-width: 800px) 90vw, 44vw" priority />
        <span><Expand aria-hidden="true" /> Ampliar imagen</span>
        {lens && <i aria-hidden="true" className={styles.zoomLens} style={{ ...lens, backgroundImage: `url(${JSON.stringify(photo.url)})` }} />}
      </button>
      <Dialog className={styles.imageViewer} open={expanded} onClose={() => setExpanded(false)} title={name}><Image className={styles.expandedPhoto} src={photo.url} alt={photo.alt || name} width={1800} height={1600} sizes="95vw" /></Dialog>
    </section>
  );
}
