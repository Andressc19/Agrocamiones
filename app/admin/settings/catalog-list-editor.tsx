"use client";

// Una tarjeta con la lista de categorías o de marcas: agregar, editar y desactivar/reactivar.
// Las categorías llevan un ícono de lucide y las marcas una imagen.

import Image from "next/image";
import { Button } from "@/components/ui/geist/button";
import ui from "@/components/ui/geist/geist.module.css";
import { useActionState, useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, CircleAlert, ImageIcon, Pencil, Plus, Tag, X } from "lucide-react";
import { IconSelector } from "@/components/ui/icon-selector";
import { Toast } from "@/components/ui/toast";
import { CATEGORY_ICON_OPTIONS, CATEGORY_ICONS, isCategoryIconName } from "@/lib/catalog/category-icons";
import type { CatalogSettingsItem } from "@/lib/catalog/queries";
import { PRODUCT_IMAGE_MAX_FILE_BYTES } from "@/lib/storage/product-image-limits";
import { createCatalogItem, setCatalogItemActive, updateCatalogItem, type CatalogKind, type SettingsState } from "./actions";
import styles from "./catalog-list-editor.module.css";

const initialState: SettingsState = {};
const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const SEND_ERROR: SettingsState = { error: "No se pudo enviar el formulario. Revisa tu conexión e inténtalo de nuevo." };

function StatusMessage({ error }: { error: string | null }) {
  if (error) return <div className={styles.errorNote} role="alert"><CircleAlert aria-hidden="true" /><span>{error}</span></div>;
  return null;
}

/** Ícono de la categoría o imagen de la marca; si no tiene, un marcador gris. */
function ItemVisual({ kind, item }: { kind: CatalogKind; item: CatalogSettingsItem }) {
  if (kind === "brand") {
    return item.logoUrl
      ? <span className="settings-visual"><Image src={item.logoUrl} alt="" width={28} height={28} unoptimized /></span>
      : <span className="settings-visual is-empty"><ImageIcon aria-hidden="true" /></span>;
  }
  const Icon = isCategoryIconName(item.icon) ? CATEGORY_ICONS[item.icon].Icon : Tag;
  return <span className={`settings-visual${item.icon ? "" : " is-empty"}`}><Icon aria-hidden="true" /></span>;
}

/** Campos extra según el tipo: selector de ícono para categorías, archivo de imagen para marcas. */
function ExtraFields({ kind, item, onError }: { kind: CatalogKind; item?: CatalogSettingsItem; onError?(error: string | null): void }) {
  if (kind === "category") {
    return <IconSelector name="icon" label="Ícono" options={CATEGORY_ICON_OPTIONS} defaultValue={item?.icon} />;
  }
  return <BrandLogoInput currentUrl={item?.logoUrl} onError={onError} />;
}

/** Botón para elegir la imagen de la marca, con vista previa y nombre del archivo elegido. */
function BrandLogoInput({ currentUrl, onError }: { currentUrl?: string | null; onError?(error: string | null): void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const id = useId();
  const shownUrl = preview ?? currentUrl;

  // Libera la URL temporal de la vista previa cuando cambia o se desmonta.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <div className={styles.logoField}>
      <label htmlFor={id}>Imagen</label>
      <button id={id} type="button" className={styles.logoButton} aria-label={shownUrl ? "Cambiar imagen de marca" : "Elegir imagen de marca"} title={fileName || "JPG, PNG o WebP · máximo 4 MB · opcional"} onClick={() => inputRef.current?.click()}>
        {shownUrl ? <Image src={shownUrl} alt="Vista previa de la marca" width={28} height={28} unoptimized /> : <ImageIcon aria-hidden="true" />}
      </button>
      <input
        ref={inputRef}
        type="file"
        name="logo"
        accept="image/jpeg,image/png,image/webp"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // Se revisa aquí para avisar al instante. El servidor lo vuelve a revisar al guardar.
          const problem = !file ? ""
            : !ALLOWED_LOGO_TYPES.includes(file.type) ? "Ese archivo no es una imagen JPG, PNG o WebP."
            : file.size > PRODUCT_IMAGE_MAX_FILE_BYTES ? "La imagen debe pesar máximo 4 MB."
            : "";
          if (problem) event.currentTarget.value = "";
          onError?.(problem || null);
          setFileName(file && !problem ? file.name : "");
          setPreview(file && !problem ? URL.createObjectURL(file) : null);
        }}
      />
    </div>
  );
}

export function CatalogListEditor({ kind, title, items }: { kind: CatalogKind; title: string; items: CatalogSettingsItem[] }) {
  const singular = kind === "category" ? "categoría" : "marca";
  // Cambiar `formKey` vuelve a montar el formulario: se limpia el nombre, el ícono y la vista previa.
  const [formKey, setFormKey] = useState(0);
  const [notice, setNotice] = useState<{ key: number; message: string } | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const notify = useCallback((message: string) => setNotice((current) => ({ key: (current?.key ?? 0) + 1, message })), []);
  const [createError, setCreateError] = useState<string | null>(null);
  const createRevision = useRef(0);
  function clearCreateError() { createRevision.current++; setCreateError(null); }
  const [, createAction, creating] = useActionState(async (previous: SettingsState, formData: FormData) => {
    const revision = createRevision.current;
    setCreateError(null);
    // Si la petición falla (sin conexión, archivo muy pesado), se muestra un mensaje en vez de romper la página.
    const result = await createCatalogItem(previous, formData).catch(() => SEND_ERROR);
    if (revision === createRevision.current) setCreateError(result.error ?? null);
    if (result.ok) { setFormKey((key) => key + 1); notify(result.ok); }
    return result;
  }, initialState);

  return (
    <section id={kind === "category" ? "categorias" : "marcas"} className={`panel settings-card ${ui.theme} ${styles.categoryCard}`} aria-label={title}>
      <form key={`create-form-${formKey}`} action={createAction} className="settings-create" onChangeCapture={clearCreateError} onSubmitCapture={() => setCreateError(null)}>
        <input type="hidden" name="kind" value={kind} />
        <div className="settings-create-row">
          <ExtraFields kind={kind} onError={setCreateError} />
          <label className={styles.nameField}>
            <span>{kind === "category" ? "Nombre de la categoría" : "Nombre de la marca"}</span>
            <input type="text" name="name" required maxLength={120} placeholder={`Nueva ${singular}`} aria-label={`Nombre de la nueva ${singular}`} />
          </label>
          <Button type="submit" variant="primary" disabled={creating}>
            <Plus aria-hidden="true" /> {creating ? "Agregando…" : "Agregar"}
          </Button>
        </div>
      </form>
      <StatusMessage error={createError} />

      {[{ active: true, title: "Activas" }, { active: false, title: "Desactivadas" }].map((group) => {
        const rows = items.filter((item) => item.isActive === group.active);
        return <section className={styles.statusGroup} key={group.title} aria-label={`${title} ${group.title.toLowerCase()}`}>
          <h3>{group.title}<span>{rows.length}</span></h3>
          {rows.length ? <ul className="settings-list">{rows.map((item) => <CatalogRow key={item.id} kind={kind} item={item} onSuccess={notify} />)}</ul> : <p className={styles.emptyGroup}>No hay {title.toLowerCase()} {group.title.toLowerCase()}.</p>}
        </section>;
      })}
      {notice && <Toast key={`notice-${notice.key}`} message={notice.message} onDismiss={dismissNotice} />}
    </section>
  );
}

function CatalogRow({ kind, item, onSuccess }: { kind: CatalogKind; item: CatalogSettingsItem; onSuccess(message: string): void }) {
  const [editing, setEditing] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);
  const rowRevision = useRef(0);
  function clearRowError() { rowRevision.current++; setRowError(null); }
  // Se cierra la edición dentro de la misma acción cuando el servidor confirma el cambio,
  // en vez de usar un useEffect que vuelva a renderizar después.
  const [, updateAction, updating] = useActionState(async (previous: SettingsState, formData: FormData) => {
    const revision = rowRevision.current;
    setRowError(null);
    const result = await updateCatalogItem(previous, formData).catch(() => SEND_ERROR);
    if (revision === rowRevision.current) setRowError(result.error ?? null);
    if (result.ok) { setEditing(false); onSuccess(result.ok); }
    return result;
  }, initialState);
  const [, toggleAction, toggling] = useActionState(async (previous: SettingsState, formData: FormData) => {
    setRowError(null);
    const result = await setCatalogItemActive(previous, formData).catch(() => SEND_ERROR);
    setRowError(result.error ?? null);
    if (result.ok) onSuccess(result.ok);
    return result;
  }, initialState);

  const usage = item.productCount === 1 ? "1 producto asociado" : `${item.productCount} productos asociados`;

  return (
    <li className={`settings-row${item.isActive ? "" : " is-inactive"}`}>
      {editing ? (
        <form action={updateAction} className="settings-edit" onChangeCapture={clearRowError} onSubmitCapture={() => setRowError(null)}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={item.id} />
          <div className="settings-create-row">
            <ExtraFields kind={kind} item={item} onError={setRowError} />
            <label className={styles.nameField}>
              <span>{kind === "category" ? "Nombre de la categoría" : "Nombre de la marca"}</span>
              <input type="text" name="name" defaultValue={item.name} required maxLength={120} autoFocus aria-label={`Nuevo nombre para ${item.name}`} />
            </label>
            <Button type="submit" variant="tertiary" disabled={updating} aria-label="Guardar cambios"><Check aria-hidden="true" /></Button>
            <Button type="button" variant="tertiary" onClick={() => { clearRowError(); setEditing(false); }} aria-label="Cancelar"><X aria-hidden="true" /></Button>
          </div>
        </form>
      ) : (
        <>
          <div className="settings-row-main">
            <ItemVisual kind={kind} item={item} />
            <div className="settings-row-text">
              <span className="settings-row-name">{item.name}</span>
              <span className="settings-row-meta">{usage}{item.isActive ? "" : " · Desactivada"}</span>
            </div>
          </div>
          <div className="settings-row-actions">
            <Button type="button" variant="tertiary" onClick={() => { clearRowError(); setEditing(true); }} aria-label={`Editar ${item.name}`}><Pencil aria-hidden="true" /></Button>
            <form action={toggleAction}>
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="active" value={item.isActive ? "false" : "true"} />
              <Button type="submit" variant="secondary" disabled={toggling}>
                {item.isActive ? "Desactivar" : "Reactivar"}
              </Button>
            </form>
          </div>
        </>
      )}

      <StatusMessage error={rowError} />
    </li>
  );
}
