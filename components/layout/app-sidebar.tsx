"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";

export type SidebarItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  disabled?: boolean;
  exact?: boolean;
  children?: { label: string; href?: string; disabled?: boolean }[];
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

const MIN_SIDEBAR_WIDTH = 185;
const MAX_SIDEBAR_WIDTH = 320;
/** Espacio mínimo entre la última opción del menú y el dibujo, para que nunca tape el texto. */
const ARTWORK_GAP_BELOW_NAV = 16;
/** Alto / ancho de la parte visible de la ilustración (887 x 1054 px). */
const ARTWORK_HEIGHT_RATIO = 1054 / 887;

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
  // Ancho máximo al que se puede arrastrar el menú sin que el dibujo (que crece con el ancho) tape las opciones.
  const [maxWidth, setMaxWidth] = useState(MAX_SIDEBAR_WIDTH);
  const asideRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const hasArtwork = Boolean(footerArtwork);

  // Calcula el ancho máximo del menú con el que el dibujo todavía cabe en el espacio libre debajo de las opciones.
  useEffect(() => {
    const aside = asideRef.current;
    const footer = footerRef.current;
    const nav = navRef.current;
    if (!aside || !footer || !nav) return;

    const update = () => {
      if (!hasArtwork) return;
      // El dibujo llega hasta el borde inferior del menú (detrás de la tarjeta) y su alto es proporcional al ancho.
      const freeSpace = aside.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom - ARTWORK_GAP_BELOW_NAV;
      const widthThatFits = Math.floor(freeSpace / ARTWORK_HEIGHT_RATIO);
      setMaxWidth(Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, widthThatFits)));
    };

    const observer = new ResizeObserver(update);
    observer.observe(aside);
    observer.observe(footer);
    observer.observe(nav);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [collapsed, hasArtwork]);

  const effectiveWidth = Math.min(sidebarWidth, maxWidth);
  useEffect(() => {
    onWidthChange(collapsed ? 76 : effectiveWidth);
  }, [collapsed, effectiveWidth, onWidthChange]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const savedWidth = Number(window.localStorage.getItem(storageKey));
      if (Number.isFinite(savedWidth) && savedWidth >= MIN_SIDEBAR_WIDTH && savedWidth <= MAX_SIDEBAR_WIDTH) setSidebarWidth(savedWidth);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [storageKey]);

  function resizeSidebar(width: number, persist = false) {
    const nextWidth = Math.min(maxWidth, Math.max(MIN_SIDEBAR_WIDTH, width));
    setSidebarWidth(nextWidth);
    if (persist) window.localStorage.setItem(storageKey, String(nextWidth));
  }

  function toggleCollapsed() {
    setCollapsed(!collapsed);
  }

  return (
    <aside ref={asideRef} className={`sidebar${collapsed ? " sidebar-collapsed" : ""}${resizing ? " sidebar-resizing" : ""}`}>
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

      <nav ref={navRef} className="nav-list" aria-label={navigationLabel}>
        {items.map(({ label, href, icon: Icon, disabled, exact, children }) => {
          const active = href ? (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)) : false;
          if (children) return (
            <details className="sidebar-menu-group" key={label} open={collapsed ? false : undefined}>
              <summary className={`nav-item${active ? " active" : ""}`} title={collapsed ? label : undefined} onClick={() => { if (collapsed) setCollapsed(false); }}>
                <Icon aria-hidden="true" /><span>{label}</span><ChevronDown className="sidebar-menu-chevron" aria-hidden="true" />
              </summary>
              <div className="sidebar-submenu">
                {children.map((child) => child.href && !child.disabled
                  ? <Link key={child.label} href={child.href} className="sidebar-submenu-link">{child.label}</Link>
                  : <span key={child.label} className="sidebar-submenu-link is-disabled" aria-disabled="true">{child.label}<small>Próximamente</small></span>)}
              </div>
            </details>
          );
          return href && !disabled ? (
            <Link className={`nav-item${active ? " active" : ""}`} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined} key={`${label}-${href}`}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ) : (
            <button className="nav-item nav-item-disabled" type="button" disabled aria-label={`${label}, próximamente`} title={`${label} (próximamente)`} key={label}>
              <Icon aria-hidden="true" />
              <span>{label}<small className="nav-coming-soon">Próximamente</small></span>
            </button>
          );
        })}
      </nav>

      {footerArtwork}
      <div className="sidebar-footer" ref={footerRef}>
        <div className="sidebar-user-card">
          <div className="sidebar-user-summary">
            <div className="avatar avatar-admin">{user.initials || "AD"}</div>
            <div className="user-meta"><strong>{user.name}</strong><span title={user.email}>{user.email}</span></div>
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
        aria-valuemin={MIN_SIDEBAR_WIDTH}
        aria-valuemax={maxWidth}
        aria-valuenow={effectiveWidth}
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
            resizeSidebar(effectiveWidth + (event.key === "ArrowRight" ? 16 : -16), true);
          }
        }}
      />}
    </aside>
  );
}
