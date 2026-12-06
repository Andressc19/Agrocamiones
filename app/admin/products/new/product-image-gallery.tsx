"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Plus, X } from "lucide-react";
import { PRODUCT_IMAGE_MAX_COUNT, PRODUCT_IMAGE_MAX_FILE_BYTES, PRODUCT_IMAGE_MAX_TOTAL_BYTES } from "@/lib/storage/product-image-limits";

/** Imagen ya guardada del producto (al editar) o archivo nuevo elegido en este formulario. */
type GalleryImage =
  | { kind: "saved"; id: string; previewUrl: string }
  | { kind: "new"; file: File; previewUrl: string };
type NewGalleryImage = Extract<GalleryImage, { kind: "new" }>;
export type SavedProductImage = { id: string; url: string; isPrimary: boolean };
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const totalLimitMb = PRODUCT_IMAGE_MAX_TOTAL_BYTES / 1024 / 1024;

function isNewImage(image: GalleryImage): image is NewGalleryImage {
  return image.kind === "new";
}

function revokePreview(image: GalleryImage) {
  if (isNewImage(image)) URL.revokeObjectURL(image.previewUrl);
}

export function ProductImageGallery({ savedImages = [] }: { savedImages?: SavedProductImage[] }) {
  const initialImages: GalleryImage[] = savedImages.map((image) => ({ kind: "saved", id: image.id, previewUrl: image.url }));
  const [images, setImages] = useState<GalleryImage[]>(initialImages);
  const [activeImageIndex, setActiveImageIndex] = useState(() => Math.max(0, savedImages.findIndex((image) => image.isPrimary)));
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const imagesRef = useRef<GalleryImage[]>(initialImages);

  useEffect(() => () => {
    for (const image of imagesRef.current) revokePreview(image);
  }, []);

  function updateImages(nextImages: GalleryImage[]) {
    imagesRef.current = nextImages;
    setImages(nextImages);
    if (!inputRef.current) return;

    const transfer = new DataTransfer();
    for (const image of nextImages.filter(isNewImage)) transfer.items.add(image.file);
    inputRef.current.files = transfer.files;
  }

  function addImages(files: File[]) {
    if (!files.length) return;
    setError("");

    if (files.some((file) => !acceptedImageTypes.has(file.type))) {
      setError("Usa imágenes JPG, PNG o WebP.");
      return;
    }
    if (files.some((file) => file.size > PRODUCT_IMAGE_MAX_FILE_BYTES)) {
      setError("Cada imagen debe pesar máximo 4 MB.");
      return;
    }

    const currentImages = imagesRef.current;
    if (currentImages.length + files.length > PRODUCT_IMAGE_MAX_COUNT) {
      setError(`Puedes agregar hasta ${PRODUCT_IMAGE_MAX_COUNT} imágenes por producto.`);
      return;
    }
    // Solo cuentan los archivos nuevos: las imágenes guardadas ya están en el servidor.
    const currentBytes = currentImages.filter(isNewImage).reduce((total, image) => total + image.file.size, 0);
    const newBytes = files.reduce((total, file) => total + file.size, 0);
    if (currentBytes + newBytes > PRODUCT_IMAGE_MAX_TOTAL_BYTES) {
      setError(`El tamaño total de las imágenes no puede superar ${totalLimitMb} MB.`);
      return;
    }

    const nextImages: GalleryImage[] = [...currentImages, ...files.map((file) => ({ kind: "new" as const, file, previewUrl: URL.createObjectURL(file) }))];
    updateImages(nextImages);
    if (!currentImages.length) setActiveImageIndex(0);
  }

  function removeImage(index: number) {
    const removed = imagesRef.current[index];
    if (!removed) return;
    revokePreview(removed);
    const nextImages = imagesRef.current.filter((_, imageIndex) => imageIndex !== index);
    updateImages(nextImages);
    if (index < activeImageIndex) setActiveImageIndex((current) => current - 1);
    else if (index === activeImageIndex) setActiveImageIndex(Math.max(0, Math.min(index, nextImages.length - 1)));
    setError("");
  }

  const activeImage = images[activeImageIndex];
  const newImages = images.filter(isNewImage);

  return (
    <div className="product-image-gallery">
      <div className={`product-image-viewer${activeImage ? " has-image" : ""}`}>
        {activeImage ? (
          <>
            <Image src={activeImage.previewUrl} alt={`Vista previa de imagen ${activeImageIndex + 1}`} fill sizes="320px" unoptimized />
            <span className="product-image-primary-badge"><Check aria-hidden="true" /> Principal</span>
            <button className="product-image-change" type="button" onClick={() => inputRef.current?.click()}>Agregar o cambiar imágenes</button>
          </>
        ) : (
          <button className="product-image-empty" type="button" onClick={() => inputRef.current?.click()}>
            <ImagePlus aria-hidden="true" />
            <span className="secondary-button product-image-empty-button">Elegir imágenes</span>
            <small>JPG, PNG o WebP</small>
          </button>
        )}
      </div>

      {images.length > 0 && (
        <div className="product-image-thumbnails" aria-label="Imágenes del producto">
          {images.map((image, index) => (
            <div className={`product-image-thumbnail${activeImageIndex === index ? " is-active" : ""}`} key={image.previewUrl}>
              <button className="product-image-thumbnail-select" type="button" aria-label={`Ver imagen ${index + 1}${activeImageIndex === index ? ", imagen principal" : ", hacer principal"}`} aria-pressed={activeImageIndex === index} onClick={() => setActiveImageIndex(index)}>
                <Image src={image.previewUrl} alt="" fill sizes="68px" unoptimized />
              </button>
              <button className="product-image-thumbnail-remove" type="button" aria-label={`Quitar imagen ${index + 1}`} onClick={() => removeImage(index)}><X aria-hidden="true" /></button>
            </div>
          ))}
          {images.length < PRODUCT_IMAGE_MAX_COUNT && (
            <button className="product-image-add-thumbnail" type="button" aria-label="Agregar imágenes" onClick={() => inputRef.current?.click()}>
              <Plus aria-hidden="true" />
              <span>Agregar</span>
            </button>
          )}
        </div>
      )}

      <input ref={inputRef} className="product-image-input-hidden" type="file" name="productImages" accept="image/jpeg,image/png,image/webp" multiple aria-label="Seleccionar imágenes del producto" onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = "";
        addImages(files);
      }} />
      {images.map((image) => image.kind === "saved" && <input key={image.id} type="hidden" name="keptImageIds" value={image.id} />)}
      <input type="hidden" name="primaryImageIndex" value={activeImage && isNewImage(activeImage) ? newImages.indexOf(activeImage) : ""} />
      <input type="hidden" name="primaryImageId" value={activeImage?.kind === "saved" ? activeImage.id : ""} />
      <p className="product-image-limits">Hasta {PRODUCT_IMAGE_MAX_COUNT} imágenes · {totalLimitMb} MB en total</p>
      {error && <p className="product-image-error" role="alert">{error}</p>}
    </div>
  );
}
