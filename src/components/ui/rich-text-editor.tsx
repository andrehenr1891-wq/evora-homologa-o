import {
  Bold,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Smile,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { sanitizeEventHtml } from "@/lib/sanitize-html";

const EVENT_EMOJIS = [
  "🎉",
  "🎫",
  "🎤",
  "🎶",
  "🏃",
  "🏆",
  "📍",
  "📅",
  "🔥",
  "✨",
  "⚡",
  "🥂",
  "📸",
  "🏟️",
  "🎭",
  "🚀",
  "✅",
  "💎",
];

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onUploadInlineImage?: (file: File) => Promise<string | null>;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  onUploadInlineImage,
  placeholder = "Descreva a experiência do evento, atrações, cronograma e diferenciais...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value && document.activeElement !== el) {
      el.innerHTML = value;
    }
  }, [value]);

  function exec(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      onChange(sanitizeEventHtml(editorRef.current.innerHTML));
    }
  }

  function insertEmoji(emoji: string) {
    exec("insertText", emoji);
    setShowEmojis(false);
  }

  function handleInsertLink() {
    const url = window.prompt("Informe a URL do link (https://...):");
    if (!url || !/^https?:\/\//i.test(url.trim())) return;
    exec("createLink", url.trim());
  }

  async function handleImageFile(file: File | undefined) {
    if (!file || !onUploadInlineImage) return;
    setUploadingImg(true);
    try {
      const publicUrl = await onUploadInlineImage(file);
      if (publicUrl) {
        exec("insertImage", publicUrl);
      }
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-lg border border-input bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/30 p-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Negrito"
          onClick={() => exec("bold")}
        >
          <Bold size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Itálico"
          onClick={() => exec("italic")}
        >
          <Italic size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Sublinhado"
          onClick={() => exec("underline")}
        >
          <Underline size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Subtítulo"
          onClick={() => exec("formatBlock", "h3")}
        >
          <Heading3 size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Lista"
          onClick={() => exec("insertUnorderedList")}
        >
          <List size={15} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Lista numerada"
          onClick={() => exec("insertOrderedList")}
        >
          <ListOrdered size={15} />
        </Button>
        <Button type="button" variant="ghost" size="icon" title="Link" onClick={handleInsertLink}>
          <Link2 size={15} />
        </Button>

        {onUploadInlineImage && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleImageFile(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Inserir imagem no texto"
              disabled={uploadingImg}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={15} />
            </Button>
          </>
        )}

        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Inserir emoticon"
            onClick={() => setShowEmojis((prev) => !prev)}
          >
            <Smile size={15} />
          </Button>
          {showEmojis && (
            <div className="absolute left-0 top-10 z-20 grid w-52 grid-cols-6 gap-1 rounded-lg border border-border bg-card p-2 shadow-xl">
              {EVENT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => insertEmoji(emoji)}
                  className="rounded p-1 text-base hover:bg-muted"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Descrição completa do evento"
        data-placeholder={placeholder}
        onInput={(e) => onChange(sanitizeEventHtml(e.currentTarget.innerHTML))}
        className="min-h-36 max-h-80 overflow-y-auto px-3 py-2 text-sm leading-6 text-foreground focus:outline-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)]"
      />
    </div>
  );
}
