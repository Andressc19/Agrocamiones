"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";

export type SidebarItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  disabled?: boolean;
  exact?: boolean;
};

type AppSidebarProps = {
  brand: { href: string; mark: string; name: string; accent?: string; accessibleName: string };
  items: SidebarItem[];
  user: { initials: string; name: string; email: string };
  onSignOut: () => void;
  signingOut?: boolean;
  onWidthChange: (width: number) => void;
  navigationLabel?: string;
  footerArtwork?: ReactNode;
  storageKey?: string;
};

export function AppSidebar({
  brand,
  items,
  user,
  onSignOut,
  signingOut = false,
  onWidthChange,
  navigationLabel = "Navegación principal",
  footerArtwork,
  storageKey = "app.sidebarWidth",
}: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(236);
  const [resizing, setResizing] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const savedWidth = Number(window.localStorage.getItem(storageKey));
      if (Number.isFinite(savedWidth) && savedWidth >= 185 && savedWidth <= 320) {
        setSidebarWidth(savedWidth);
        onWidthChange(savedWidth);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [onWidthChange, storageKey]);

  function resizeSidebar(width: number, persist = false) {
    const nextWidth = Math.min(320, Math.max(185, width));
    setSidebarWidth(nextWidth);
    onWidthChange(collapsed ? 76 : nextWidth);
    if (persist) window.localStorage.setItem(storageKey, String(nextWidth));
  }

  function toggleCollapsed() {
    const nextCollapsed = !collapsed;
    setCollapsed(nextCollapsed);
    onWidthChange(nextCollapsed ? 76 : sidebarWidth);
  }

  return (
    <aside className={`sidebar${collapsed ? " sidebar-collapsed" : ""}${resizing ? " sidebar-resizing" : ""}`}>
      <div className="sidebar-brand-row">
        <Link className="brand" href={brand.href} aria-label={brand.accessibleName}>
          <span className="brand-mark">{brand.mark}</span>
          <span className="brand-name">{brand.name}{brand.accent && <span>{brand.accent}</span>}</span>
        </Link>
        <button
          className="sidebar-toggle"
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expandir menú lateral" : "Contraer menú lateral"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
        >
          {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
      </div>

      <nav className="nav-list" aria-label={navigationLabel}>
        {items.map(({ label, href, icon: Icon, disabled, exact }) => {
          const active = href ? (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)) : false;
          return href && !disabled ? (
            <Link className={`nav-item${active ? " active" : ""}`} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} key={`${label}-${href}`}>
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

      {footerArtwork}
      <div className="sidebar-footer">
        <div className="sidebar-user-card">
          <div className="sidebar-user-summary">
            <div className="avatar avatar-admin">{user.initials || "AD"}</div>
            <div className="user-meta"><strong>{user.name}</strong><span>{user.email}</span></div>
          </div>
          <button className="sidebar-logout" type="button" onClick={onSignOut} disabled={signingOut} title={collapsed ? "Cerrar sesión" : undefined}>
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
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setResizing(true); }}
        onPointerMove={(event) => { if (resizing) resizeSidebar(event.clientX); }}
        onPointerUp={(event) => { event.currentTarget.releasePointerCapture(event.pointerId); resizeSidebar(event.clientX, true); setResizing(false); }}
        onPointerCancel={() => setResizing(false)}
        onDoubleClick={() => resizeSidebar(236, true)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            resizeSidebar(sidebarWidth + (event.key === "ArrowRight" ? 16 : -16), true);
          }
        }}
      />}
    </aside>
  );
}
