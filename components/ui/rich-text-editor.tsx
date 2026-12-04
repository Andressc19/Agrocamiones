"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import { useRef } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Palette, Redo2, RemoveFormatting, Type, Underline, Undo2 } from "lucide-react";

function toEditorHtml(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^<(p|h[1-6]|ul|ol|blockquote|div|span|strong|em|b|i|u|s|a)\b/i.test(trimmed)) return trimmed;
  return `<p>${trimmed.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replace(/\r?\n/g, "<br>")}</p>`;
}

export function RichTextEditor({ name, initialValue = "", placeholder = "Escribe aquí…", ariaLabel = "Editor de texto", compact = false, onChange }: {
  name: string;
  initialValue?: string | null;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
  onChange?: () => void;
}) {
  const hiddenInput = useRef<HTMLInputElement>(null);
  const initialHtml = toEditorHtml(initialValue ?? "");
  const editor = useEditor({
    extensions: [StarterKit, TextStyleKit, TextAlign.configure({ types: ["heading", "paragraph"] })],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "rich-text-content",
        "aria-label": ariaLabel,
        "data-placeholder": placeholder,
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      if (hiddenInput.current) hiddenInput.current.value = currentEditor.getHTML();
      onChange?.();
    },
  });

  return (
    <div className={`rich-text-editor${compact ? " rich-text-editor-compact" : ""}`}>
      <div className="rich-text-toolbar" role="toolbar" aria-label="Formato del texto">
        <select aria-label="Estilo de párrafo" title="Estilo de párrafo" defaultValue="paragraph" disabled={!editor} onChange={(event) => {
          if (event.currentTarget.value === "h2") editor?.chain().focus().toggleHeading({ level: 2 }).run();
          else if (event.currentTarget.value === "h3") editor?.chain().focus().toggleHeading({ level: 3 }).run();
          else editor?.chain().focus().setParagraph().run();
        }}>
          <option value="paragraph">Normal</option><option value="h2">Título</option><option value="h3">Subtítulo</option>
        </select>
        <span className="rich-text-divider" aria-hidden="true" />
        <button type="button" title="Negrita" aria-label="Negrita" aria-pressed={editor?.isActive("bold")} disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold /></button>
        <button type="button" title="Cursiva" aria-label="Cursiva" aria-pressed={editor?.isActive("italic")} disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic /></button>
        <button type="button" title="Subrayado" aria-label="Subrayado" aria-pressed={editor?.isActive("underline")} disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().toggleUnderline().run()}><Underline /></button>
        <span className="rich-text-divider" aria-hidden="true" />
        <label className="rich-text-select-label"><Type aria-hidden="true" /><select aria-label="Tipo de letra" title="Tipo de letra" defaultValue="" disabled={!editor} onChange={(event) => event.currentTarget.value ? editor?.chain().focus().setFontFamily(event.currentTarget.value).run() : editor?.chain().focus().unsetFontFamily().run()}>
          <option value="">Fuente</option><option value="Arial, sans-serif">Arial</option><option value="Georgia, serif">Georgia</option><option value="Verdana, sans-serif">Verdana</option><option value="Tahoma, sans-serif">Tahoma</option><option value="Courier New, monospace">Courier New</option>
        </select></label>
        <select aria-label="Tamaño de letra" title="Tamaño de letra" defaultValue="" disabled={!editor} onChange={(event) => event.currentTarget.value ? editor?.chain().focus().setFontSize(event.currentTarget.value).run() : editor?.chain().focus().unsetFontSize().run()}>
          <option value="">Tamaño</option><option value="12px">12</option><option value="14px">14</option><option value="16px">16</option><option value="18px">18</option><option value="24px">24</option><option value="32px">32</option>
        </select>
        <label className="rich-text-color" title="Color de letra"><Palette aria-hidden="true" /><input type="color" aria-label="Color de letra" defaultValue="#245b3b" disabled={!editor} onChange={(event) => editor?.chain().focus().setColor(event.currentTarget.value).run()} /></label>
        <span className="rich-text-divider" aria-hidden="true" />
        <button type="button" title="Alinear a la izquierda" aria-label="Alinear a la izquierda" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().setTextAlign("left").run()}><AlignLeft /></button>
        <button type="button" title="Centrar" aria-label="Centrar" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().setTextAlign("center").run()}><AlignCenter /></button>
        <button type="button" title="Alinear a la derecha" aria-label="Alinear a la derecha" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().setTextAlign("right").run()}><AlignRight /></button>
        <span className="rich-text-divider" aria-hidden="true" />
        <button type="button" title="Lista con viñetas" aria-label="Lista con viñetas" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List /></button>
        <button type="button" title="Lista numerada" aria-label="Lista numerada" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered /></button>
        <button type="button" title="Quitar formato" aria-label="Quitar formato" disabled={!editor} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}><RemoveFormatting /></button>
        <span className="rich-text-spacer" />
        <button type="button" title="Deshacer" aria-label="Deshacer" disabled={!editor?.can().undo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 /></button>
        <button type="button" title="Rehacer" aria-label="Rehacer" disabled={!editor?.can().redo()} onMouseDown={(event) => event.preventDefault()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 /></button>
      </div>
      <EditorContent editor={editor} />
      <input ref={hiddenInput} type="hidden" name={name} defaultValue={initialHtml} />
    </div>
  );
}
