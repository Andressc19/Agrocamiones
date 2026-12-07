"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StaffPermission } from "@/lib/users/permissions";

const AdministrativeAccess = createContext<readonly string[]>([]);

export function AdminAccessProvider({ permissions, children }: { permissions: readonly string[]; children: ReactNode }) {
  return <AdministrativeAccess.Provider value={permissions}>{children}</AdministrativeAccess.Provider>;
}

/** Oculta acciones no disponibles; la comprobación obligatoria sigue en el servidor. */
export function PermissionGate({ permission, children }: { permission: StaffPermission; children: ReactNode }) {
  const permissions = useContext(AdministrativeAccess);
  return permissions.includes(permission) ? children : null;
}
