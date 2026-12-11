import { useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { financialDateLabel, isValidFinancialCutoff } from "@/lib/financialClosingPeriod";

export function FinancialCutoffControl({ start, end, cutoff, onSave }: {
  start: string;
  end: string;
  cutoff: string | null;
  onSave: (date: string | null) => Promise<void>;
}) {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(cutoff ?? end);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const changeOpen = (next: boolean) => {
    if (saving) return;
    if (next) {
      setDraft(cutoff ?? end);
      setError("");
    }
    setOpen(next);
  };

  const save = async (date: string | null) => {
    setSaving(true);
    setError("");
    try {
      await onSave(date);
      setOpen(false);
    } catch {
      setError("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          {cutoff ? `Até ${financialDateLabel(cutoff).slice(0, 5)}` : "Personalizar período"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Personalizar período</DialogTitle>
          <DialogDescription>
            Escolha até que dia deste mês deseja ver o resultado. A data fica salva na sua conta para este mês, sem bloquear nem mover lançamentos.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (!saving && isValidFinancialCutoff(draft, start, end)) void save(draft === end ? null : draft);
        }}>
          <div className="space-y-2">
            <Label htmlFor={fieldId}>Consultar de {financialDateLabel(start)} até</Label>
            <Input id={fieldId} type="date" min={start} max={end} value={draft} onChange={event => setDraft(event.target.value)} required disabled={saving} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {cutoff && <Button type="button" variant="outline" onClick={() => void save(null)} disabled={saving}>Usar mês inteiro</Button>}
            <Button type="submit" disabled={saving || !isValidFinancialCutoff(draft, start, end)}>
              {saving ? "Salvando…" : "Salvar período"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
