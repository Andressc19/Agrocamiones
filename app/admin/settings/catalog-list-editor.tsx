"use client";

// Una tarjeta con la lista de categorías o de marcas: agregar, editar y desactivar/reactivar.
// Las categorías llevan un ícono de lucide y las marcas una imagen.

import Image from "next/image";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { Check, CircleAlert, ImageIcon, Pencil, Plus, Tag, Upload, X } from "lucide-react";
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
function ExtraFields({ kind, item }: { kind: CatalogKind; item?: CatalogSettingsItem }) {
  if (kind === "category") {
    return <IconSelector name="icon" label="Ícono" options={CATEGORY_ICON_OPTIONS} defaultValue={item?.icon} />;
  }
  return <BrandLogoInput currentUrl={item?.logoUrl} />;
}

/** Botón para elegir la imagen de la marca, con vista previa y nombre del archivo elegido. */
function BrandLogoInput({ currentUrl }: { currentUrl?: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const shownUrl = preview ?? currentUrl;

  // Libera la URL temporal de la vista previa cuando cambia o se desmonta.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <div className="settings-file">
      <span className={`settings-visual${shownUrl ? "" : " is-empty"}`}>
        {shownUrl ? <Image src={shownUrl} alt="" width={32} height={32} unoptimized /> : <ImageIcon aria-hidden="true" />}
      </span>
      <button type="button" className="secondary-button" onClick={() => inputRef.current?.click()}>
        <Upload aria-hidden="true" /> {shownUrl ? "Cambiar imagen" : "Elegir imagen"}
      </button>
      <span className="settings-file-name">{fileName || "JPG, PNG o WebP (opcional)"}</span>
      <input
        ref={inputRef}
        type="file"
        name="logo"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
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
          setFileError(problem);
          setFileName(file && !problem ? file.name : "");
          setPreview(file && !problem ? URL.createObjectURL(file) : null);
        }}
      />
      {fileError && <p className="settings-message is-error settings-file-error" role="alert">{fileError}</p>}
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
    <section className={`panel settings-card ${kind === "category" ? styles.categoryCard : ""}`} aria-labelledby={`settings-${kind}-title`}>
      <h2 id={`settings-${kind}-title`}>{title}</h2>

      <form key={`create-form-${formKey}`} action={createAction} className="settings-create" onChangeCapture={clearCreateError} onSubmitCapture={() => setCreateError(null)}>
        <input type="hidden" name="kind" value={kind} />
        <div className="settings-create-row">
          {kind === "category" && <ExtraFields kind={kind} />}
          <label className={styles.nameField}>
            {kind === "category" && <span>Nombre de la categoría</span>}
            <input type="text" name="name" required maxLength={120} placeholder={`Nueva ${singular}`} aria-label={`Nombre de la nueva ${singular}`} />
          </label>
          <button type="submit" className="primary-button" disabled={creating}>
            <Plus aria-hidden="true" /> {creating ? "Agregando…" : "Agregar"}
          </button>
        </div>
        {kind === "brand" && <ExtraFields kind={kind} />}
      </form>
      <StatusMessage error={createError} />

      {kind === "category" ? [{ active: true, title: "Activas" }, { active: false, title: "Desactivadas" }].map((group) => {
        const rows = items.filter((item) => item.isActive === group.active);
        return <section className={styles.statusGroup} key={group.title} aria-label={`Categorías ${group.title.toLowerCase()}`}>
          <h3>{group.title}<span>{rows.length}</span></h3>
          {rows.length ? <ul className="settings-list">{rows.map((item) => <CatalogRow key={item.id} kind={kind} item={item} onSuccess={notify} />)}</ul> : <p className={styles.emptyGroup}>No hay categorías {group.title.toLowerCase()}.</p>}
        </section>;
      }) : items.length === 0
        ? <p className="settings-empty">Todavía no hay {title.toLowerCase()}.</p>
        : <ul className="settings-list">{items.map((item) => <CatalogRow key={item.id} kind={kind} item={item} onSuccess={notify} />)}</ul>}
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
            {kind === "category" && <ExtraFields kind={kind} item={item} />}
            <label className={styles.nameField}>
              {kind === "category" && <span>Nombre de la categoría</span>}
              <input type="text" name="name" defaultValue={item.name} required maxLength={120} autoFocus aria-label={`Nuevo nombre para ${item.name}`} />
            </label>
            <button type="submit" className="icon-button" disabled={updating} aria-label="Guardar cambios"><Check aria-hidden="true" /></button>
            <button type="button" className="icon-button" onClick={() => { clearRowError(); setEditing(false); }} aria-label="Cancelar"><X aria-hidden="true" /></button>
          </div>
          {kind === "brand" && <ExtraFields kind={kind} item={item} />}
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
            <button type="button" className="icon-button" onClick={() => { clearRowError(); setEditing(true); }} aria-label={`Editar ${item.name}`}><Pencil aria-hidden="true" /></button>
            <form action={toggleAction}>
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="active" value={item.isActive ? "false" : "true"} />
              <button type="submit" className="secondary-button" disabled={toggling}>
                {item.isActive ? "Desactivar" : "Reactivar"}
              </button>
            </form>
          </div>
        </>
      )}

      <StatusMessage error={rowError} />
    </li>
  );
}
