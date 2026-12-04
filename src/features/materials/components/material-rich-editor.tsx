"use client";

import { Node, type JSONContent } from "@tiptap/core";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, type ReactNodeViewProps } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, ImagePlus,
  Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Strikethrough,
  Underline, Undo2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { downloadMaterialAttachment } from "@/services/materials.service";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";

type RichDocument = JSONContent;
type MaterialImageUpload = (file: File) => Promise<{ attachmentId: string; materialId: string }>;

function MaterialImageView({ node, selected, fallbackMaterialId }: ReactNodeViewProps & { fallbackMaterialId: string }) {
  const attachmentId = String(node.attrs.attachmentId ?? "");
  const alt = String(node.attrs.alt ?? "");
  const caption = String(node.attrs.caption ?? "");
  const materialId = String(node.attrs.materialId ?? fallbackMaterialId ?? "");
  const imageKey = `${materialId}:${attachmentId}`;
  const [loadedImage, setLoadedImage] = useState<{ key: string; source?: string; failed: boolean } | null>(null);
  const currentImage = loadedImage?.key === imageKey ? loadedImage : null;

  useEffect(() => {
    if (!materialId || !attachmentId) return;
    const controller = new AbortController();
    let objectURL = "";
    void downloadMaterialAttachment(materialId, attachmentId, controller.signal)
      .then((blob) => {
        objectURL = URL.createObjectURL(blob);
        setLoadedImage({ key: imageKey, source: objectURL, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadedImage({ key: imageKey, failed: true });
      });
    return () => {
      controller.abort();
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [attachmentId, imageKey, materialId]);

  const source = currentImage?.source;
  const failed = !materialId || !attachmentId || currentImage?.failed === true;

  return (
    <NodeViewWrapper as="figure" className={cn("material-image-node", selected && "material-image-node-selected")} contentEditable={false}>
      {source ? (
        // This image is a protected attachment already fetched as a Blob; Next's
        // remote image optimizer cannot access its authenticated source.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={source} alt={alt} loading="lazy" decoding="async" />
      ) : (
        <div className="material-image-placeholder" role="status">
          {failed ? "Gambar tidak dapat dimuat." : "Menyiapkan gambar…"}
        </div>
      )}
      {caption ? <figcaption>{caption}</figcaption> : null}
    </NodeViewWrapper>
  );
}

const MaterialImage = Node.create({
  name: "materialImage",
  group: "block",
  atom: true,
  draggable: true,
  addOptions() {
    return { fallbackMaterialId: "" };
  },
  addAttributes() {
    return {
      attachmentId: { default: null },
      materialId: { default: null, rendered: false },
      alt: { default: "" },
      caption: { default: "" },
    };
  },
  parseHTML() {
    return [{ tag: "figure[data-material-image]" }];
  },
  renderHTML({ node }) {
    return ["figure", { "data-material-image": "true", "data-attachment-id": node.attrs.attachmentId }];
  },
  addNodeView() {
    const fallbackMaterialId = this.options.fallbackMaterialId;
    return ReactNodeViewRenderer((props) => <MaterialImageView {...props} fallbackMaterialId={fallbackMaterialId} />);
  },
});

function createExtensions() {
  return [
    StarterKit.configure({
      link: { openOnClick: false, autolink: false, linkOnPaste: false },
    }),
    TextAlign.configure({
      types: ["heading", "paragraph"],
      alignments: ["left", "center", "right", "justify"],
      defaultAlignment: "left",
    }),
    MaterialImage.configure({ fallbackMaterialId: "" }),
  ];
}

function normalizeContent(value?: RichDocument | null, plainText = ""): RichDocument {
  if (value?.type === "doc") return value;
  const blocks = plainText.split(/\n{2,}/).map((text) => ({
    type: "paragraph",
    content: text ? [{ type: "text", text }] : undefined,
  }));
  return { type: "doc", content: blocks.length ? blocks : [{ type: "paragraph" }] };
}

async function optimizeImage(file: File) {
  if (file.type !== "image/jpeg" && file.type !== "image/png") {
    throw new Error("Pilih gambar JPG atau PNG.");
  }
  if (file.size > 8 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 8 MiB.");
  if (typeof createImageBitmap !== "function") return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.type === "image/png") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: file.type === "image/png" });
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, file.type, file.type === "image/jpeg" ? 0.86 : undefined),
    );
    if (!blob || blob.size >= file.size) return file;
    const extension = file.type === "image/png" ? ".png" : ".jpg";
    const stem = file.name.replace(/\.[^.]+$/, "") || "gambar-materi";
    return new File([blob], `${stem}${extension}`, { type: file.type, lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}

export function MaterialRichEditor({
  value,
  plainText,
  materialId,
  onChange,
  onUploadImage,
  disabled = false,
  readOnly = false,
  label = "Konten materi",
}: {
  value?: RichDocument | null;
  plainText?: string;
  materialId?: string;
  onChange?: (document: RichDocument, plainText: string) => void;
  onUploadImage?: MaterialImageUpload;
  disabled?: boolean;
  readOnly?: boolean;
  label?: string;
}) {
  const imageInput = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [imageError, setImageError] = useState("");
  const [imagePending, setImagePending] = useState(false);
  const editorExtensions = useMemo(() => createExtensions(), []);
  const [initialContent] = useState(() =>
    attachRuntimeImageMaterialIds(normalizeContent(value, plainText), materialId),
  );
  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent,
    editable: !readOnly && !disabled,
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => onChange?.(stripRuntimeImageAttributes(current.getJSON()), current.getText({ blockSeparator: "\n" })),
    editorProps: {
      attributes: {
        class: "material-rich-canvas",
        "aria-label": label,
        "aria-multiline": "true",
      },
    },
  });

  useEffect(() => {
    editor?.setEditable(!readOnly && !disabled);
  }, [disabled, editor, readOnly]);

  function applyLink() {
    if (!editor) return;
    const href = linkValue.trim();
    if (href) editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    else editor.chain().focus().unsetLink().run();
    setLinkOpen(false);
    setLinkValue("");
  }

  async function insertImage(file?: File) {
    if (!file || !editor || !onUploadImage) return;
    setImageError("");
    setImagePending(true);
    try {
      const optimized = await optimizeImage(file);
      const uploaded = await onUploadImage(optimized);
      editor.chain().focus().insertContent({
        type: "materialImage",
        attrs: { attachmentId: uploaded.attachmentId, materialId: uploaded.materialId, alt: file.name.replace(/\.[^.]+$/, ""), caption: "" },
      }).run();
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Gambar belum dapat disisipkan.");
    } finally {
      setImagePending(false);
      if (imageInput.current) imageInput.current.value = "";
    }
  }

  if (!editor) return <div className="material-rich-editor-loading" aria-label="Menyiapkan editor materi" />;

  if (readOnly) {
    // Material IDs are attached only at render time, so the persisted document
    // contains opaque attachment IDs and never client URLs or image bytes.
    return (
      <div className="material-rich-editor material-rich-editor-readonly" data-material-id={materialId}>
        <EditorContent editor={editor} />
      </div>
    );
  }

  return (
    <section className="material-rich-editor" aria-label="Editor konten materi">
      <div className="material-rich-toolbar" role="toolbar" aria-label="Pemformatan materi">
        <button type="button" aria-label="Judul tingkat 1" title="Judul tingkat 1" aria-pressed={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} disabled={disabled}><span>H1</span></button>
        <button type="button" aria-label="Judul tingkat 2" title="Judul tingkat 2" aria-pressed={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} disabled={disabled}><span>H2</span></button>
        <button type="button" aria-label="Judul tingkat 3" title="Judul tingkat 3" aria-pressed={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} disabled={disabled}><span>H3</span></button>
        <span className="material-rich-toolbar-divider" aria-hidden="true" />
        <ToolButton label="Tebal" active={editor.isActive("bold")} disabled={disabled} onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></ToolButton>
        <ToolButton label="Miring" active={editor.isActive("italic")} disabled={disabled} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></ToolButton>
        <ToolButton label="Garis bawah" active={editor.isActive("underline")} disabled={disabled} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline /></ToolButton>
        <ToolButton label="Coret" active={editor.isActive("strike")} disabled={disabled} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough /></ToolButton>
        <span className="material-rich-toolbar-divider" aria-hidden="true" />
        <ToolButton label="Rata kiri" active={editor.isActive({ textAlign: "left" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft /></ToolButton>
        <ToolButton label="Rata tengah" active={editor.isActive({ textAlign: "center" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter /></ToolButton>
        <ToolButton label="Rata kanan" active={editor.isActive({ textAlign: "right" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight /></ToolButton>
        <ToolButton label="Rata kiri kanan" active={editor.isActive({ textAlign: "justify" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("justify").run()}><AlignJustify /></ToolButton>
        <ToolButton label="Daftar berpoin" active={editor.isActive("bulletList")} disabled={disabled} onClick={() => editor.chain().focus().toggleBulletList().run()}><List /></ToolButton>
        <ToolButton label="Daftar bernomor" active={editor.isActive("orderedList")} disabled={disabled} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered /></ToolButton>
        <ToolButton label="Kutipan" active={editor.isActive("blockquote")} disabled={disabled} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote /></ToolButton>
        <ToolButton label="Sisipkan garis" active={false} disabled={disabled} onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus /></ToolButton>
        <ToolButton label="Tautan" active={editor.isActive("link")} disabled={disabled} onClick={() => { setLinkValue(String(editor.getAttributes("link").href ?? "")); setLinkOpen((open) => !open); }}><Link2 /></ToolButton>
        {onUploadImage ? <ToolButton label={imagePending ? "Mengunggah gambar" : "Sisipkan gambar"} active={false} disabled={disabled || imagePending} onClick={() => imageInput.current?.click()}><ImagePlus /></ToolButton> : null}
        <span className="material-rich-toolbar-spacer" />
        <ToolButton label="Urungkan" active={false} disabled={disabled || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 /></ToolButton>
        <ToolButton label="Ulangi" active={false} disabled={disabled || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 /></ToolButton>
      </div>
      {linkOpen ? (
        <form className="material-rich-link-form" onSubmit={(event) => { event.preventDefault(); applyLink(); }}>
          <label className="sr-only" htmlFor="material-rich-link">Alamat tautan</label>
          <input id="material-rich-link" className="field-input" value={linkValue} onChange={(event) => setLinkValue(event.target.value)} placeholder="https://contoh.id/referensi" inputMode="url" />
          <Button type="submit" size="compact">Terapkan</Button>
          <Button variant="secondary" type="button" size="compact" onClick={() => setLinkOpen(false)}>Batal</Button>
        </form>
      ) : null}
      <EditorContent editor={editor} />
      <input ref={imageInput} type="file" className="sr-only" accept="image/jpeg,image/png" onChange={(event) => void insertImage(event.currentTarget.files?.[0])} aria-label="Pilih gambar materi" />
      {imagePending ? <p className="material-rich-status" role="status">Mengoptimalkan dan mengunggah gambar…</p> : null}
      {imageError ? <p className="material-rich-error" role="alert">{imageError}</p> : null}
      <p className="material-rich-hint">Sisipkan gambar JPG atau PNG. Gambar akan dioptimalkan dan disimpan sebagai lampiran privat course.</p>
    </section>
  );
}

function stripRuntimeImageAttributes(document: RichDocument): RichDocument {
  const copy = structuredClone(document);
  function visit(node?: JSONContent) {
    if (!node) return;
    if (node.type === "materialImage" && node.attrs) delete node.attrs.materialId;
    node.content?.forEach(visit);
  }
  visit(copy);
  return copy;
}

function attachRuntimeImageMaterialIds(document: RichDocument, materialId?: string): RichDocument {
  const copy = structuredClone(document);
  function visit(node?: JSONContent) {
    if (!node) return;
    if (node.type === "materialImage" && node.attrs && materialId) node.attrs.materialId = materialId;
    node.content?.forEach(visit);
  }
  visit(copy);
  return copy;
}

function ToolButton({
  label, active, disabled, onClick, children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={cn("material-rich-tool", active && "material-rich-tool-active")} aria-label={label} title={label} aria-pressed={active} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
