"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ChartNoAxesColumnIncreasing,
  FileText,
  House,
  Package,
  Settings,
  ShoppingCart,
  Warehouse,
} from "lucide-react";
import { AppSidebar, type SidebarItem } from "@/components/layout/app-sidebar";
import { authClient } from "@/lib/auth-client";

type AdminLayoutProps = {
  children: ReactNode;
  initials: string;
  userEmail: string;
};

const adminNavigation: SidebarItem[] = [
  { label: "Inicio", href: "/admin", icon: House, exact: true },
  { label: "Productos", href: "/admin/products", icon: Package },
  { label: "Cotizaciones", href: "/admin/quotes", icon: FileText },
  { label: "Inventario", icon: Warehouse, disabled: true },
  { label: "Ventas", icon: ShoppingCart, disabled: true },
  { label: "Reportes", icon: ChartNoAxesColumnIncreasing, disabled: true },
  { label: "Configuración", href: "/admin/settings", icon: Settings },
];

export function AdminLayout({ children, initials, userEmail }: AdminLayoutProps) {
  const [sidebarWidth, setSidebarWidth] = useState(236);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.replace("/login");
          router.refresh();
        },
        onError: () => setSigningOut(false),
      },
    });
  };

  return (
    <div className="app-shell" style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <AppSidebar
        brand={{ href: "/admin", mark: "A", name: "agro", accent: "camiones", accessibleName: "Agrocamiones inicio" }}
        items={adminNavigation}
        user={{ initials, name: "Administrador", email: userEmail }}
        onSignOut={signOut}
        signingOut={signingOut}
        onWidthChange={setSidebarWidth}
        storageKey="agrocamiones.sidebarWidth"
        footerArtwork={<div className="sidebar-landscape" aria-hidden="true" />}
      />
      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Administración</span><span className="crumb-separator">/</span><strong>{pathname === "/admin" ? "Inicio" : pathname.startsWith("/admin/settings") ? "Configuración" : pathname.startsWith("/admin/quotes") ? "Cotizaciones" : pathname.endsWith("/new") ? "Agregar producto" : pathname.endsWith("/edit") ? "Editar producto" : "Productos"}</strong></div>
          <div className="topbar-actions"><span className="admin-role-label">Administrador</span><div className="avatar avatar-admin top-avatar" aria-hidden="true">{initials || "AD"}</div></div>
        </header>
        {children}
      </section>
    </div>
  );
}
