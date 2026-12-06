import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { PRODUCT_IMAGE_MAX_FILE_BYTES } from "./product-image-limits";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type StoredProductImage = { url: string; storageKey: string };

type ProductImageStorage = {
  save(file: File): Promise<StoredProductImage>;
  remove(storageKey: string): Promise<void>;
};

/**
 * Revisa los primeros bytes del archivo. El tipo (`file.type`) lo decide el navegador según la
 * extensión, así que un .exe renombrado a .png pasaría; la firma del contenido no se puede falsear así.
 */
function hasImageSignature(bytes: Uint8Array, extension: string) {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (extension === "jpg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (extension === "png") return bytes[0] === 0x89 && ascii(1, 4) === "PNG";
  if (extension === "webp") return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  return false;
}

const localProductImageStorage: ProductImageStorage = {
  async save(file) {
    const extension = allowedTypes[file.type];
    if (!extension) throw new Error("Usa una imagen JPG, PNG o WebP.");
    if (file.size > PRODUCT_IMAGE_MAX_FILE_BYTES) throw new Error("Cada imagen debe pesar máximo 4 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasImageSignature(bytes, extension)) throw new Error("El archivo no es una imagen JPG, PNG o WebP válida.");

    const storageKey = `${randomUUID()}.${extension}`;
    const directory = path.join(process.cwd(), ".local-storage", "product-images");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, storageKey), bytes, { flag: "wx" });
    return { storageKey, url: `/api/product-images/${storageKey}` };
  },

  async remove(storageKey) {
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(storageKey)) return;
    const filePath = path.join(process.cwd(), ".local-storage", "product-images", storageKey);
    await unlink(filePath).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  },
};

// Keep this boundary stable so the local adapter can later be replaced by Vercel Blob.
export const productImageStorage = localProductImageStorage;

export function getLocalProductImagePath(filename: string) {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(filename)) return null;
  return path.join(process.cwd(), ".local-storage", "product-images", filename);
}

export function getProductImageContentType(filename: string) {
  const extension = filename.split(".").at(-1);
  if (extension === "jpg") return "image/jpeg";
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  return null;
}
