"use client";

import Image from "next/image";
import { useState } from "react";
import { Expand, Package } from "lucide-react";
import { Dialog } from "@/components/ui/geist/dialog";
import styles from "../product-detail.module.css";

type Photo = { id: string; url: string; alt: string | null };

export function ProductGallery({ name, images }: { name: string; images: Photo[] }) {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const photo = images[selected] ?? images[0];
  if (!photo) return <div className={styles.noPhoto}><Package aria-hidden="true" /><span>Imagen no disponible</span></div>;
  return (
    <section className={styles.gallery} aria-label={`Imágenes de ${name}`}>
      {images.length > 1 && <div className={styles.thumbnails} role="group" aria-label="Elegir imagen">
        {images.map((image, index) => <button key={image.id} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index} aria-label={`Ver imagen ${index + 1} de ${name}`}><Image src={image.url} alt="" width={72} height={72} sizes="64px" /></button>)}
      </div>}
      <button className={styles.mainPhoto} type="button" aria-label={`Ampliar imagen de ${name}`} onClick={() => setExpanded(true)}>
        <Image src={photo.url} alt={photo.alt || name} width={900} height={800} sizes="(max-width: 800px) 90vw, 44vw" priority />
        <span><Expand aria-hidden="true" /> Ampliar imagen</span>
      </button>
      <Dialog open={expanded} onClose={() => setExpanded(false)} title={name}><Image className={styles.expandedPhoto} src={photo.url} alt={photo.alt || name} width={1200} height={1000} sizes="90vw" /></Dialog>
    </section>
  );
}
