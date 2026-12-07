export const PERMISSION_GROUPS = [
  { label: "Productos", permissions: [{ key: "productos.ver", label: "Consultar" }, { key: "productos.crear", label: "Crear" }, { key: "productos.editar", label: "Editar y publicar" }] },
  { label: "Cotizaciones", permissions: [{ key: "cotizaciones.ver", label: "Consultar" }, { key: "cotizaciones.crear", label: "Crear" }, { key: "cotizaciones.editar", label: "Editar y rechazar" }] },
  { label: "Configuración", permissions: [{ key: "configuracion.ver", label: "Consultar categorías y marcas" }, { key: "configuracion.editar", label: "Modificar categorías y marcas" }] },
] as const;
export type StaffPermission = (typeof PERMISSION_GROUPS)[number]["permissions"][number]["key"];
export const ALL_STAFF_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.permissions.map((permission) => permission.key));

/** Valida permisos conocidos y exige consulta para las acciones de cada módulo. */
export function validatePermissions(values: string[]): StaffPermission[] | null {
  if (values.some((value) => !ALL_STAFF_PERMISSIONS.some((known) => known === value))) return null;
  const permissions = ALL_STAFF_PERMISSIONS.filter((permission) => values.includes(permission));
  if (!permissions.length) return null;
  for (const permission of permissions) {
    if (!permission.endsWith(".ver") && !values.includes(`${permission.split(".")[0]}.ver`)) return null;
  }
  return permissions;
}

