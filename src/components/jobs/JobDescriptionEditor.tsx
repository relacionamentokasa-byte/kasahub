import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { Bold, Italic, List, ListOrdered, RemoveFormatting, Underline as UnderlineIcon } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { descriptionToPlainText, sanitizeJobDescription } from "@/lib/job-description";

export { descriptionToPlainText, sanitizeJobDescription };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function descriptionToEditorContent(value: string | null | undefined): string {
  if (!value) return "";
  if (/<[a-z][\s\S]*>/i.test(value)) return sanitizeJobDescription(value);

  return value
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line) || "<br>"}</p>`)
    .join("");
}

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }) {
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
    </div>
  );
}

export function JobDescriptionEditor({
  value,
  onChange,
  onBlur,
  placeholder = "Descreva o escopo, orientações e objetivos deste job...",
  minHeight = "min-h-[320px]",
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  minHeight?: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({ placeholder }),
    ],
    content: descriptionToEditorContent(value),
    onUpdate: ({ editor: currentEditor }) => onChange(sanitizeJobDescription(currentEditor.getHTML())),
    editorProps: {
      attributes: {
        class: `prose prose-sm dark:prose-invert max-w-none p-4 text-base leading-7 focus:outline-none ${minHeight}`,
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    const nextContent = descriptionToEditorContent(value);
    if (editor.getHTML() !== nextContent) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <div className="overflow-hidden rounded-lg border border-border/60 bg-muted/10 focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/40">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} onBlur={onBlur} />
    </div>
  );
}
