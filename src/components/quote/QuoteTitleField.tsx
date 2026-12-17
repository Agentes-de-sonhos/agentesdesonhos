import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  INITIAL_SETUP_HIGHLIGHT_CLASS,
  isInitialSetupItemPending,
  defaultQuoteTitle,
} from "@/lib/quoteInitialSetup";
import { writeErrorMessage } from "@/lib/requestAbort";
import type { Quote } from "@/types/quote";

/**
 * Título do orçamento, agora no bloco Configuração da capa.
 * Enquanto está vazio, recebe realce azul suave e a orientação "Adicione um
 * título"; ao preencher, volta ao visual normal.
 */
type TitledQuote = Quote & { trip_title?: string | null };

export function QuoteTitleField({ quote }: { quote: TitledQuote }) {
  const current = quote.trip_title ?? "";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(current);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const pending = isInitialSetupItemPending(quote as any, "title");
  const fallback = defaultQuoteTitle(quote as any);
  const autoSaved = useRef<string | null>(null);
  const saveInProgress = useRef(false);

  const save = async (value: string) => {
    if (saveInProgress.current) return;
    saveInProgress.current = true;
    const val = value.trim() || null;
    const detailKey = ["quote", quote.id] as const;
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("quotes")
        .update({ trip_title: val })
        .eq("id", quote.id)
        .select("id, trip_title")
        .maybeSingle();
      if (error) throw error;
      if (!data || data.trip_title !== val) {
        throw new Error("O sistema não confirmou a alteração. Seu texto foi mantido para você tentar novamente.");
      }

      // Não deixar uma leitura iniciada antes do salvamento recolocar o título antigo.
      await Promise.all([
        queryClient.cancelQueries({ queryKey: detailKey, exact: true }),
        queryClient.cancelQueries({ queryKey: ["quotes"] }),
      ]);
      queryClient.setQueryData<TitledQuote>(detailKey, (cached) =>
        cached ? { ...cached, trip_title: data.trip_title } : cached,
      );
      queryClient.setQueriesData<TitledQuote[]>({ queryKey: ["quotes"] }, (cached) =>
        cached?.map((item) => item.id === data.id ? { ...item, trip_title: data.trip_title } : item),
      );
      setDraft(data.trip_title ?? "");
      setEditing(false);
      toast({ title: "Título atualizado" });
      void queryClient.invalidateQueries({ queryKey: detailKey, exact: true });
      void queryClient.invalidateQueries({ queryKey: ["quotes"] });
    } catch (error) {
      toast({ title: "Não foi possível salvar o título", description: writeErrorMessage(error), variant: "destructive" });
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  };

  // Sem título: grava automaticamente o padrão "Viagem para {destino} {ano}".
  useEffect(() => {
    if (current || !fallback || autoSaved.current === quote.id) return;
    autoSaved.current = quote.id;
    void supabase
      .from("quotes")
      .update({ trip_title: fallback } as any)
      .eq("id", quote.id)
      .is("trip_title", null)
      .then(({ error }) => {
        if (!error) {
          void queryClient.invalidateQueries({ queryKey: ["quote", quote.id] });
          void queryClient.invalidateQueries({ queryKey: ["quotes"] });
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote.id, current, fallback]);

  return (
    <div
      data-testid="quote-title-field"
      data-pending={pending ? "true" : "false"}
      className="border border-border/70 bg-card p-3 rounded-lg"
    >
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <Plane className="h-4 w-4 shrink-0 text-sky-500" />
        <span className="text-muted-foreground">Título do orçamento:</span>
        {editing ? (
          <span className="flex flex-1 items-center gap-1">
            <Input
              className="h-8 text-sm"
              value={draft}
              disabled={saving}
              autoFocus
              aria-label="Título do orçamento"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void save(draft);
                }
                if (e.key === "Escape") {
                  setDraft(current);
                  setEditing(false);
                }
              }}
              placeholder="Ex.: Viagem para Orlando em julho"
            />
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" disabled={saving} onClick={() => void save(draft)} title="Salvar" aria-label="Salvar título">
              <Check className="h-3.5 w-3.5" />
            </Button>
          </span>
        ) : (
          <>
            <span
              className="min-w-0 flex-1 cursor-pointer truncate font-medium hover:underline"
              onClick={() => {
                setDraft(current);
                setEditing(true);
              }}
            >
              {current || fallback || <span className="font-normal italic text-muted-foreground">Adicione um título</span>}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              title="Editar título"
              onClick={() => {
                setDraft(current);
                setEditing(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
