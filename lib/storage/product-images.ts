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

const localProductImageStorage: ProductImageStorage = {
  async save(file) {
    const extension = allowedTypes[file.type];
    if (!extension) throw new Error("Usa una imagen JPG, PNG o WebP.");
    if (file.size > PRODUCT_IMAGE_MAX_FILE_BYTES) throw new Error("Cada imagen debe pesar máximo 4 MB.");

    const storageKey = `${randomUUID()}.${extension}`;
    const directory = path.join(process.cwd(), ".local-storage", "product-images");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, storageKey), Buffer.from(await file.arrayBuffer()), { flag: "wx" });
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
