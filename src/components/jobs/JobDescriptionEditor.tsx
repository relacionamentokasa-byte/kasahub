import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import {
  Bold,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Loader2,
  RemoveFormatting,
  Underline as UnderlineIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Toggle } from "@/components/ui/toggle";
import { uploadBriefingImage } from "@/lib/briefing-images";
import {
  descriptionToPlainText,
  sanitizeJobDescription,
} from "@/lib/job-description";

export { descriptionToPlainText, sanitizeJobDescription };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function descriptionToEditorContent(
  value: string | null | undefined,
): string {
  if (!value) return "";
  if (/<[a-z][\s\S]*>/i.test(value)) return sanitizeJobDescription(value);

  return value
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line) || "<br>"}</p>`)
    .join("");
}

function Toolbar({
  editor,
  isUploadingImage,
  onSelectImage,
}: {
  editor: ReturnType<typeof useEditor>;
  isUploadingImage: boolean;
  onSelectImage: () => void;
}) {
  if (!editor) return null;

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border/60 bg-muted/30 p-1.5">
      <Toggle
        type="button"
        size="sm"
        pressed={editor.isActive("bold")}
        onPressedChange={() => editor.chain().focus().toggleBold().run()}
        aria-label="Negrito"
        title="Negrito"
      >
        <Bold className="size-4" />
      </Toggle>
      <Toggle
        type="button"
        size="sm"
        pressed={editor.isActive("italic")}
        onPressedChange={() => editor.chain().focus().toggleItalic().run()}
        aria-label="Itálico"
        title="Itálico"
      >
        <Italic className="size-4" />
      </Toggle>
      <Toggle
        type="button"
        size="sm"
        pressed={editor.isActive("underline")}
        onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
        aria-label="Sublinhado"
        title="Sublinhado"
      >
        <UnderlineIcon className="size-4" />
      </Toggle>
      <span className="mx-1 h-5 w-px bg-border/70" aria-hidden="true" />
      <Toggle
        type="button"
        size="sm"
        pressed={editor.isActive("bulletList")}
        onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
        aria-label="Lista com marcadores"
        title="Lista com marcadores"
      >
        <List className="size-4" />
      </Toggle>
      <Toggle
        type="button"
        size="sm"
        pressed={editor.isActive("orderedList")}
        onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
        aria-label="Lista numerada"
        title="Lista numerada"
      >
        <ListOrdered className="size-4" />
      </Toggle>
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
        aria-label="Limpar formatação"
        title="Limpar formatação"
      >
        <RemoveFormatting className="size-4" />
      </button>
      <span className="mx-1 h-5 w-px bg-border/70" aria-hidden="true" />
      <button
        type="button"
        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        onClick={onSelectImage}
        disabled={isUploadingImage}
        aria-label="Inserir imagem"
        title="Inserir imagem"
      >
        {isUploadingImage ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ImagePlus className="size-4" />
        )}
        <span className="hidden sm:inline">
          {isUploadingImage ? "Enviando..." : "Imagem"}
        </span>
      </button>
    </div>
  );
}

export function JobDescriptionEditor({
  value,
  onChange,
  onBlur,
  placeholder = "Descreva o escopo, orientações e objetivos deste job...",
  minHeight = "min-h-[320px]",
  onImageUploadStateChange,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  minHeight?: string;
  onImageUploadStateChange?: (isUploading: boolean) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const uploadInProgressRef = useRef(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const insertImages = async (files: File[]) => {
    const currentEditor = editorRef.current;
    if (!currentEditor || files.length === 0 || uploadInProgressRef.current) return;

    uploadInProgressRef.current = true;
    setIsUploadingImage(true);
    onImageUploadStateChange?.(true);
    try {
      for (const file of files) {
        const url = await uploadBriefingImage(file);
        currentEditor
          .chain()
          .focus()
          .setImage({ src: url, alt: file.name || "Imagem do briefing" })
          .run();
      }
      toast.success(
        files.length > 1
          ? `${files.length} imagens inseridas no briefing.`
          : "Imagem inserida no briefing.",
      );
    } catch (error: any) {
      toast.error(error?.message ?? "Não foi possível inserir a imagem.");
    } finally {
      uploadInProgressRef.current = false;
      setIsUploadingImage(false);
      onImageUploadStateChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({ placeholder }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
    ],
    content: descriptionToEditorContent(value),
    onUpdate: ({ editor: currentEditor }) =>
      onChange(sanitizeJobDescription(currentEditor.getHTML())),
    editorProps: {
      attributes: {
        class: `prose prose-sm dark:prose-invert max-w-none p-4 text-base leading-7 focus:outline-none [&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg [&_img]:border [&_img]:border-border/60 ${minHeight}`,
        "data-job-briefing-editor": "true",
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.items ?? [])
          .filter((item) => item.type.startsWith("image/"))
          .map((item) => item.getAsFile())
          .filter((file): file is File => Boolean(file));

        if (files.length === 0) return false;
        event.preventDefault();
        void insertImages(files);
        return true;
      },
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
          file.type.startsWith("image/"),
        );

        if (files.length === 0) return false;
        event.preventDefault();
        void insertImages(files);
        return true;
      },
    },
  });

  useEffect(() => {
    editorRef.current = editor;
    return () => {
      editorRef.current = null;
      if (uploadInProgressRef.current) onImageUploadStateChange?.(false);
    };
  }, [editor, onImageUploadStateChange]);

  useEffect(() => {
    if (!editor) return;
    const nextContent = descriptionToEditorContent(value);
    const currentContent = sanitizeJobDescription(editor.getHTML());
    if (currentContent !== nextContent) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <div
      className="overflow-hidden rounded-lg border border-border/60 bg-muted/10 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/40"
      data-job-briefing-container="true"
    >
      <Toolbar
        editor={editor}
        isUploadingImage={isUploadingImage}
        onSelectImage={() => fileInputRef.current?.click()}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={(event) => void insertImages(Array.from(event.target.files ?? []))}
      />
      <EditorContent editor={editor} onBlur={onBlur} />
      <div className="border-t border-border/50 bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
        Cole ou arraste imagens para o briefing. Formatos: JPG, PNG, WebP ou GIF, até 5 MB.
      </div>
    </div>
  );
}
