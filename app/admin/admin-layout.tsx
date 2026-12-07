"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./admin-shell.module.css";
import {
  ChartNoAxesColumnIncreasing,
  FileText,
  House,
  Package,
  Settings,
  ShoppingCart,
  Warehouse,
  ArrowUpRight,
  Users,
} from "lucide-react";
import { AppSidebar, type SidebarItem } from "@/components/layout/app-sidebar";
import { authClient } from "@/lib/auth-client";
import { AdminAccessProvider } from "@/components/layout/admin-access";

type AdminLayoutProps = {
  children: ReactNode;
  initials: string;
  userEmail: string;
  permissions: string[];
  isOwner: boolean;
  roleName: string;
};

const adminNavigation: SidebarItem[] = [
  { label: "Inicio", href: "/admin", icon: House, exact: true },
  { label: "Productos", href: "/admin/products", icon: Package },
  { label: "Cotizaciones", href: "/admin/quotes", icon: FileText },
  { label: "Inventario", icon: Warehouse, disabled: true },
  { label: "Ventas", icon: ShoppingCart, disabled: true },
  { label: "Reportes", icon: ChartNoAxesColumnIncreasing, disabled: true },
  { label: "Usuarios", href: "/admin/users", icon: Users },
  { label: "Configuración", href: "/admin/settings", icon: Settings, children: [
    { label: "Categorías", href: "/admin/settings/categorias" },
    { label: "Marcas", href: "/admin/settings/marcas" },
    { label: "Roles", href: "/admin/settings/roles" },
    { label: "Permisos", href: "/admin/settings/permisos" },
  ] },
];

export function AdminLayout({ children, initials, userEmail, permissions, isOwner, roleName }: AdminLayoutProps) {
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

  const visibleNavigation = adminNavigation.filter((item) => {
    if (item.label === "Usuarios") return isOwner;
    if (item.label === "Productos") return permissions.includes("productos.ver");
    if (item.label === "Cotizaciones") return permissions.includes("cotizaciones.ver");
    if (item.label === "Configuración") return isOwner || permissions.includes("configuracion.ver");
    return isOwner || item.label === "Inicio";
  }).map((item) => item.children ? { ...item, children: item.children.filter((child) => isOwner || !["Roles", "Permisos"].includes(child.label)) } : item);

  return (
    <AdminAccessProvider permissions={permissions}><div className={`app-shell ${styles.shell}`} style={{ "--sidebar-width": `${sidebarWidth}px` } as CSSProperties}>
      <a className={styles.skipLink} href="#admin-content">Saltar al contenido</a>
      <AppSidebar
        brand={{ href: "/admin", mark: "A", name: "agro", accent: "camiones", accessibleName: "Agrocamiones inicio" }}
        items={visibleNavigation}
        user={{ initials, name: roleName, email: userEmail }}
        onSignOut={signOut}
        signingOut={signingOut}
        onWidthChange={setSidebarWidth}
        storageKey="agrocamiones.sidebarWidth"
        footerArtwork={<div className="sidebar-landscape" aria-hidden="true" />}
      />
      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Administración</span><span className="crumb-separator">/</span><strong>{pathname === "/admin" ? "Inicio" : pathname.startsWith("/admin/users") ? "Usuarios" : pathname.startsWith("/admin/settings") ? "Configuración" : pathname.startsWith("/admin/quotes") ? "Cotizaciones" : pathname.endsWith("/new") ? "Agregar producto" : pathname.endsWith("/edit") ? "Editar producto" : "Productos"}</strong></div>
          <div className="topbar-actions">
            <Link href="/" className={styles.storeLink}>Ver tienda <ArrowUpRight aria-hidden="true" /></Link>
            <span className={styles.role}>{roleName}</span>
            <div className="avatar avatar-admin top-avatar" aria-label={`Sesión de ${userEmail}`}>{initials || "AD"}</div>
          </div>
        </header>
        <div id="admin-content" tabIndex={-1}>{children}</div>
      </section>
    </div></AdminAccessProvider>
  );
}
