"use server";

// Acciones de servidor para administrar categorías y marcas. Requieren permiso de edición de configuración.

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getAdministrativeAccess } from "@/lib/users/access";
import { isCategoryIconName } from "@/lib/catalog/category-icons";
import { db } from "@/lib/db";
import { brands, categories } from "@/lib/db/schema";
import { productImageStorage } from "@/lib/storage/product-images";

// Un archivo "use server" solo puede exportar funciones async (y tipos), por eso la lista no se exporta.
const CATALOG_KINDS = ["category", "brand"] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];
export type SettingsState = { ok?: string; error?: string };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_NAME_LENGTH = 120;
const labels = {
  category: { one: "categoría", the: "La categoría" },
  brand: { one: "marca", the: "La marca" },
} as const;

// Drizzle envuelve el error de PostgreSQL en DrizzleQueryError; el código queda en `cause`.
function isUniqueViolation(error: unknown) {
  const pgError = error instanceof Error && error.cause ? error.cause : error;
  return typeof pgError === "object" && pgError !== null && "code" in pgError && pgError.code === "23505";
}

/**
 * La verificación de permisos vive aquí, en el servidor. Ocultar el botón en la pantalla no basta:
 * cualquiera puede llamar a una Server Action con una petición hecha a mano.
 */
async function canEditSettings() {
  const access = await getAdministrativeAccess();
  return Boolean(access?.permissions.includes("configuracion.editar"));
}

function readKind(formData: FormData): CatalogKind | null {
  const kind = formData.get("kind");
  return CATALOG_KINDS.find((value) => value === kind) ?? null;
}

/** Quita espacios de más y devuelve el nombre para mostrar y la versión para comparar duplicados. */
function cleanName(formData: FormData) {
  const raw = formData.get("name");
  const name = typeof raw === "string" ? raw.normalize("NFKC").replace(/\s+/g, " ").trim() : "";
  return { name, normalizedName: name.toLowerCase() };
}

/** Ícono elegido: null si es "Sin ícono"; undefined si llegó un valor que no está en la lista. */
function readIcon(formData: FormData) {
  const icon = formData.get("icon");
  if (icon === null || icon === "") return null;
  return isCategoryIconName(icon) ? icon : undefined;
}

/** Imagen de marca enviada en el formulario, o null si no se eligió ninguna. */
function readLogo(formData: FormData) {
  const file = formData.get("logo");
  return file instanceof File && file.size > 0 ? file : null;
}

function refreshCatalogPages() {
  revalidatePath("/admin/settings");
  revalidatePath("/admin/settings/categorias");
  revalidatePath("/admin/settings/marcas");
  revalidatePath("/admin/products");
  revalidatePath("/admin/products/new");
}

/** Busca por nombre normalizado para avisar de duplicados antes de insertar. */
async function findByNormalizedName(kind: CatalogKind, normalizedName: string) {
  const [row] = kind === "category"
    ? await db.select({ id: categories.id, name: categories.name, isActive: categories.isActive }).from(categories)
      .where(eq(categories.normalizedName, normalizedName)).limit(1)
    : await db.select({ id: brands.id, name: brands.name, isActive: brands.isActive }).from(brands)
      .where(eq(brands.normalizedName, normalizedName)).limit(1);
  return row;
}

/** Crea una categoría (con ícono opcional) o una marca (con imagen opcional), activa. Rechaza nombres repetidos. Solo admin. */
export async function createCatalogItem(_previous: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await canEditSettings())) return { error: "Tu sesión no tiene permiso para cambiar la configuración." };
  const kind = readKind(formData);
  if (!kind) return { error: "Actualiza la página e inténtalo de nuevo." };
  const { name, normalizedName } = cleanName(formData);
  const label = labels[kind];
  if (!name) return { error: `Escribe el nombre de la ${label.one}.` };
  if (name.length > MAX_NAME_LENGTH) return { error: `El nombre debe tener ${MAX_NAME_LENGTH} caracteres o menos.` };
  const icon = readIcon(formData);
  if (icon === undefined) return { error: "Elige un ícono de la lista." };

  const existing = await findByNormalizedName(kind, normalizedName);
  if (existing) {
    return existing.isActive
      ? { error: `${label.the} “${existing.name}” ya existe.` }
      : { error: `${label.the} “${existing.name}” ya existe pero está desactivada. Reactívala en la lista.` };
  }

  // La imagen se guarda antes de insertar; si el insert falla, se borra para no dejar archivos sueltos.
  let logo: { url: string; storageKey: string } | null = null;
  const logoFile = kind === "brand" ? readLogo(formData) : null;
  if (logoFile) {
    try {
      logo = await productImageStorage.save(logoFile);
    } catch (error) {
      return { error: error instanceof Error ? error.message : "No se pudo guardar la imagen." };
    }
  }

  try {
    if (kind === "category") await db.insert(categories).values({ name, normalizedName, icon, isActive: true });
    else await db.insert(brands).values({ name, normalizedName, logoUrl: logo?.url ?? null, logoStorageKey: logo?.storageKey ?? null, isActive: true });
  } catch (error) {
    if (logo) await productImageStorage.remove(logo.storageKey).catch(() => undefined);
    // Dos administradores creando el mismo nombre a la vez: la restricción UNIQUE de la base lo frena.
    if (isUniqueViolation(error)) return { error: `${label.the} “${name}” ya existe.` };
    throw error;
  }

  refreshCatalogPages();
  return { ok: `${label.the} “${name}” se agregó.` };
}

/**
 * Edita el nombre y el ícono de una categoría, o el nombre y la imagen de una marca.
 * Si no se sube una imagen nueva, la marca conserva la que tenía. Solo admin.
 */
export async function updateCatalogItem(_previous: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await canEditSettings())) return { error: "Tu sesión no tiene permiso para cambiar la configuración." };
  const kind = readKind(formData);
  const id = formData.get("id");
  if (!kind || typeof id !== "string" || !uuidPattern.test(id)) return { error: "Actualiza la página e inténtalo de nuevo." };
  const { name, normalizedName } = cleanName(formData);
  const label = labels[kind];
  if (!name) return { error: "El nombre no puede quedar vacío." };
  if (name.length > MAX_NAME_LENGTH) return { error: `El nombre debe tener ${MAX_NAME_LENGTH} caracteres o menos.` };

  const existing = await findByNormalizedName(kind, normalizedName);
  if (existing && existing.id !== id) return { error: `Ya existe otra ${label.one} llamada “${existing.name}”.` };

  if (kind === "category") {
    const icon = readIcon(formData);
    if (icon === undefined) return { error: "Elige un ícono de la lista." };
    try {
      const updated = await db.update(categories).set({ name, normalizedName, icon }).where(eq(categories.id, id)).returning({ id: categories.id });
      if (!updated.length) return { error: "Esta categoría ya no existe. Actualiza la página." };
    } catch (error) {
      if (isUniqueViolation(error)) return { error: "Ya existe otra categoría con ese nombre." };
      throw error;
    }
    refreshCatalogPages();
    return { ok: `Se guardó “${name}”.` };
  }

  const [current] = await db.select({ logoStorageKey: brands.logoStorageKey }).from(brands).where(eq(brands.id, id)).limit(1);
  if (!current) return { error: "Esta marca ya no existe. Actualiza la página." };

  let newLogo: { url: string; storageKey: string } | null = null;
  const logoFile = readLogo(formData);
  if (logoFile) {
    try {
      newLogo = await productImageStorage.save(logoFile);
    } catch (error) {
      return { error: error instanceof Error ? error.message : "No se pudo guardar la imagen." };
    }
  }

  try {
    await db.update(brands)
      .set(newLogo ? { name, normalizedName, logoUrl: newLogo.url, logoStorageKey: newLogo.storageKey } : { name, normalizedName })
      .where(eq(brands.id, id));
  } catch (error) {
    if (newLogo) await productImageStorage.remove(newLogo.storageKey).catch(() => undefined);
    if (isUniqueViolation(error)) return { error: "Ya existe otra marca con ese nombre." };
    throw error;
  }

  // La imagen vieja se borra solo cuando la nueva ya quedó guardada en la base.
  if (newLogo && current.logoStorageKey) await productImageStorage.remove(current.logoStorageKey).catch(() => undefined);

  refreshCatalogPages();
  return { ok: `Se guardó “${name}”.` };
}

/**
 * Activa o desactiva una categoría o marca. Solo admin.
 * Desactivar en vez de borrar: los productos que ya la usan la conservan (y el historial sigue
 * teniendo sentido), pero deja de aparecer para elegirla en productos nuevos.
 */
export async function setCatalogItemActive(_previous: SettingsState, formData: FormData): Promise<SettingsState> {
  if (!(await canEditSettings())) return { error: "Tu sesión no tiene permiso para cambiar la configuración." };
  const kind = readKind(formData);
  const id = formData.get("id");
  const active = formData.get("active");
  if (!kind || typeof id !== "string" || !uuidPattern.test(id) || (active !== "true" && active !== "false")) {
    return { error: "Actualiza la página e inténtalo de nuevo." };
  }
  const isActive = active === "true";
  const label = labels[kind];

  const updated = kind === "category"
    ? await db.update(categories).set({ isActive }).where(eq(categories.id, id)).returning({ name: categories.name })
    : await db.update(brands).set({ isActive }).where(eq(brands.id, id)).returning({ name: brands.name });
  if (!updated.length) return { error: `Esta ${label.one} ya no existe. Actualiza la página.` };

  refreshCatalogPages();
  return { ok: `${label.the} “${updated[0].name}” se ${isActive ? "reactivó" : "desactivó"}.` };
}
