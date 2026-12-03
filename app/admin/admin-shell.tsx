"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChartNoAxesColumnIncreasing,
  House,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Warehouse,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

type AdminShellProps = {
  children: ReactNode;
  initials: string;
  userEmail: string;
};

export function AdminShell({ children, initials, userEmail }: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(236);
  const [resizingSidebar, setResizingSidebar] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const savedWidth = Number(window.localStorage.getItem("agrocamiones.sidebarWidth"));
      if (Number.isFinite(savedWidth) && savedWidth >= 185 && savedWidth <= 320) setSidebarWidth(savedWidth);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function resizeSidebar(width: number, persist = false) {
    const nextWidth = Math.min(320, Math.max(185, width));
    setSidebarWidth(nextWidth);
    if (persist) window.localStorage.setItem("agrocamiones.sidebarWidth", String(nextWidth));
  }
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

  const navItems = [
    { label: "Inicio", href: "/admin", icon: House, available: true },
    { label: "Productos", href: "/admin/products", icon: Package, available: true },
    { label: "Inventario", icon: Warehouse, available: false },
    { label: "Ventas", icon: ShoppingCart, available: false },
    { label: "Reportes", icon: ChartNoAxesColumnIncreasing, available: false },
    { label: "Configuración", icon: Settings, available: false },
  ];

  return (
    <div className={`app-shell${collapsed ? " sidebar-collapsed" : ""}${resizingSidebar ? " sidebar-resizing" : ""}`} style={{ "--sidebar-width": `${collapsed ? 76 : sidebarWidth}px` } as CSSProperties}>
      <aside className="sidebar">
        <div className="sidebar-brand-row">
          <Link className="brand" href="/admin" aria-label="Agrocamiones inicio">
            <span className="brand-mark">A</span>
            <span className="brand-name">agro<span>camiones</span></span>
          </Link>
          <button
            className="sidebar-toggle"
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expandir menú" : "Contraer menú"}
          >
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </button>
        </div>

        <nav className="nav-list" aria-label="Navegación principal">
          {navItems.map(({ label, href, icon: Icon, available }) => {
            const active = href === "/admin" ? pathname === "/admin" : href ? pathname.startsWith(href) : false;
            return available && href ? (
              <Link className={`nav-item${active ? " active" : ""}`} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} key={label}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </Link>
            ) : (
              <button className="nav-item nav-item-disabled" type="button" disabled title={collapsed ? `${label} (próximamente)` : undefined} key={label}>
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-landscape" aria-hidden="true" />
        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="sidebar-user-summary">
              <div className="avatar avatar-admin">{initials || "AD"}</div>
              <div className="user-meta"><strong>Administrador</strong><span>{userEmail}</span></div>
            </div>
            <button className="sidebar-logout" type="button" onClick={signOut} disabled={signingOut} title={collapsed ? "Cerrar sesión" : undefined}>
              <LogOut aria-hidden="true" />
              <span>{signingOut ? "Cerrando sesión…" : "Cerrar sesión"}</span>
            </button>
          </div>
        </div>
        {!collapsed && <div
          className="sidebar-resizer"
          role="separator"
          aria-label="Cambiar ancho del menú lateral"
          aria-orientation="vertical"
          aria-valuemin={185}
          aria-valuemax={320}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          title="Arrastra para cambiar el ancho; doble clic para restablecer"
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setResizingSidebar(true); }}
          onPointerMove={(event) => { if (resizingSidebar) resizeSidebar(event.clientX); }}
          onPointerUp={(event) => { event.currentTarget.releasePointerCapture(event.pointerId); resizeSidebar(event.clientX, true); setResizingSidebar(false); }}
          onPointerCancel={() => setResizingSidebar(false)}
          onDoubleClick={() => resizeSidebar(236, true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              resizeSidebar(sidebarWidth + (event.key === "ArrowRight" ? 16 : -16), true);
            }
          }}
        />}
      </aside>
      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Administración</span><span className="crumb-separator">/</span><strong>{pathname === "/admin" ? "Inicio" : pathname.endsWith("/new") ? "Agregar producto" : "Productos"}</strong></div>
          <div className="topbar-actions"><span className="admin-role-label">Administrador</span><div className="avatar avatar-admin top-avatar" aria-hidden="true">{initials || "AD"}</div></div>
        </header>
        {children}
      </section>
    </div>
  );
}
