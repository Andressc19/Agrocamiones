import { readFile } from "node:fs/promises";
import { getAdministrativeAccess } from "@/lib/users/access";
import { db } from "@/lib/db";
import { productImages, products } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getLocalProductImagePath, getProductImageContentType } from "@/lib/storage/product-images";

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const filePath = getLocalProductImagePath(filename);
  const contentType = getProductImageContentType(filename);
  if (!filePath || !contentType) return new Response("No encontrado", { status: 404 });

  const [publishedImage] = await db.select({ isPublished: products.isPublished })
    .from(productImages)
    .innerJoin(products, eq(products.id, productImages.productId))
    .where(eq(productImages.storageKey, filename))
    .limit(1);
  if (!publishedImage?.isPublished) {
    const access = await getAdministrativeAccess();
    const allowed = access && (access.isOwner || access.permissions.includes("cotizaciones.ver") || publishedImage && access.permissions.includes("productos.ver"));
    if (!allowed) return new Response("No autorizado", { status: 401 });
  }

  try {
    const image = await readFile(filePath);
    return new Response(image, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": publishedImage?.isPublished ? "public, max-age=60, stale-while-revalidate=300" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
