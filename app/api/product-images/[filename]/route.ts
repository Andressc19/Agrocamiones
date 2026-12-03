import { readFile } from "node:fs/promises";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getLocalProductImagePath, getProductImageContentType } from "@/lib/storage/product-images";

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "admin") return new Response("No autorizado", { status: 401 });

  const { filename } = await params;
  const filePath = getLocalProductImagePath(filename);
  const contentType = getProductImageContentType(filename);
  if (!filePath || !contentType) return new Response("No encontrado", { status: 404 });

  try {
    const image = await readFile(filePath);
    return new Response(image, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
