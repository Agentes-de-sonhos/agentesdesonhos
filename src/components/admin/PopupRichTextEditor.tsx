import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import { ResizableImage, defaultImageAttrs } from './ResizableImageExtension';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Heading1, Heading2, Heading3, Link as LinkIcon, Undo, Redo } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { normalizeUrl } from '@/lib/pricingSection';

/**
 * Compress a pasted image to keep storage and PDF size reasonable.
 * Caps the longest edge at 1600px and re-encodes as JPEG at 0.85 quality.
 * Falls back to the original blob when the browser can't decode it.
 */
async function compressPastedImage(file: File | Blob): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const MAX = 1600;
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

async function uploadPastedImage(blob: Blob): Promise<string | null> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id ?? 'anon';
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    const path = `itinerary-pricing/${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('media-files')
      .upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('media-files').getPublicUrl(path);
    return data.publicUrl;
  } catch (err) {
    console.error('[PopupRichTextEditor] paste image upload failed', err);
    return null;
  }
}

interface PopupRichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  /** Placeholder shown when editor is empty (visual only, via CSS). */
  placeholder?: string;
  /** Accessible name for standalone form-field instances. */
  ariaLabel?: string;
  silentContentSync?: boolean;
  /** Tailwind class(es) applied to the editable area — used to bump min-height for the activity description. */
  editorClassName?: string;
}

export function PopupRichTextEditor({ content, onChange, editorClassName, ariaLabel, silentContentSync }: PopupRichTextEditorProps) {
  const [linkUrl, setLinkUrl] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-primary underline' } }),
      ResizableImage,
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      ...(ariaLabel ? { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": ariaLabel } } : {}),
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const imageItem = Array.from(items).find((it) => it.type.startsWith('image/'));
        if (!imageItem) return false;
        const file = imageItem.getAsFile();
        if (!file) return false;
        event.preventDefault();

        (async () => {
          const toastId = toast.loading('Enviando imagem...');
          try {
            const compressed = await compressPastedImage(file);
            const url = await uploadPastedImage(compressed);
            if (!url) {
              toast.error('Não foi possível enviar a imagem.', { id: toastId });
              return;
            }
            const { schema } = view.state;
            const node = schema.nodes.image?.create(defaultImageAttrs(url));
            if (!node) {
              toast.error('Editor não suporta imagens.', { id: toastId });
              return;
            }
            const tr = view.state.tr.replaceSelectionWith(node);
            view.dispatch(tr);
            toast.success('Imagem inserida!', { id: toastId });
          } catch (err) {
            console.error(err);
            toast.error('Falha ao colar a imagem.', { id: toastId });
          }
        })();
        return true;
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, silentContentSync ? { emitUpdate: false } : undefined);
    }
  }, [content]);

  if (!editor) return null;

  const ToolBtn = ({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title: string }) => (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn("h-8 w-8 p-0", active && "bg-accent text-accent-foreground")}
      onClick={onClick}
      title={title}
    >
      {children}
    </Button>
  );

  const handleLink = () => {
    const previous = (editor.getAttributes('link') as { href?: string })?.href || '';
    const input = prompt('URL do link (use https:// para links externos):', previous);
    if (input === null) return;
    const trimmed = input.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    const href = normalizeUrl(trimmed);
    if (!href) {
      toast.error('URL inválida. Use https:// ou mailto:.');
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href, target: '_blank', rel: 'noopener noreferrer' })
      .run();
  };

  return (
    <div className="border rounded-md overflow-hidden">
      <div className="flex flex-wrap gap-0.5 p-1 border-b bg-muted/30">
        <ToolBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Negrito">
          <Bold className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Itálico">
          <Italic className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Sublinhado">
          <UnderlineIcon className="h-4 w-4" />
        </ToolBtn>
        <div className="w-px bg-border mx-1" />
        <ToolBtn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Título H1">
          <Heading1 className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Título H2">
          <Heading2 className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Título H3">
          <Heading3 className="h-4 w-4" />
        </ToolBtn>
        <div className="w-px bg-border mx-1" />
        <ToolBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Lista">
          <List className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Lista numerada">
          <ListOrdered className="h-4 w-4" />
        </ToolBtn>
        <div className="w-px bg-border mx-1" />
        <ToolBtn active={editor.isActive('link')} onClick={handleLink} title="Link">
          <LinkIcon className="h-4 w-4" />
        </ToolBtn>
        <div className="w-px bg-border mx-1" />
        <ToolBtn onClick={() => editor.chain().focus().undo().run()} title="Desfazer">
          <Undo className="h-4 w-4" />
        </ToolBtn>
        <ToolBtn onClick={() => editor.chain().focus().redo().run()} title="Refazer">
          <Redo className="h-4 w-4" />
        </ToolBtn>
      </div>
      <EditorContent
        editor={editor}
        className={cn(
          "prose prose-sm max-w-none p-3 min-h-[120px] focus-within:outline-none [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[100px] [&_img]:max-w-full [&_img]:h-auto",
          editorClassName,
        )}
      />
    </div>
  );
}

// Re-exported under a neutral name so callers outside the pricing section
// (e.g. the activity description editor) can consume the same component
// without leaking the "popup" origin naming into unrelated screens.
export { PopupRichTextEditor as RichContentEditor };
