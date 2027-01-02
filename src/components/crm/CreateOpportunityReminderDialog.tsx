import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { TripDatePicker } from "@/components/whitelabel/TripDatePicker";
import { useOpportunityFollowups } from "@/hooks/useOpportunityFollowups";
import { toast } from "sonner";

export function CreateOpportunityReminderDialog({ opportunityId, onClose }: { opportunityId: string; onClose: () => void }) {
  const { createFollowup, isCreatingFollowup } = useOpportunityFollowups(opportunityId);
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  // Stable id makes a retry after a partial network failure safe.
  const id = useRef(crypto.randomUUID());
  const submitting = useRef(false);
  const save = async () => {
    if (!date || submitting.current) return;
    submitting.current = true;
    try {
      await createFollowup({ id: id.current, opportunity_id: opportunityId, follow_up_date: date, note });
      toast.success("Lembrete criado"); onClose();
    } catch { /* The shared hook shows the failure; keep the draft for retry. */ }
    finally { submitting.current = false; }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !submitting.current) onClose(); }}>
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>Criar lembrete</DialogTitle><DialogDescription>Programe o próximo contato sobre esta oportunidade.</DialogDescription></DialogHeader>
      <TripDatePicker id="opportunity-reminder-date" label="Data do lembrete" mode="single" labelVariant="form" dateFormat="short" start={date} onChange={({ start }) => setDate(start)} />
      <div className="space-y-2"><Label htmlFor="opportunity-reminder-note">Descrição (opcional)</Label>
        <Textarea id="opportunity-reminder-note" placeholder="O que deseja lembrar?" value={note} onChange={(e) => setNote(e.target.value)} /></div>
      <div className="flex justify-end gap-2"><Button variant="outline" disabled={isCreatingFollowup} onClick={onClose}>Cancelar</Button>
        <Button disabled={!date || isCreatingFollowup} onClick={save}>{isCreatingFollowup ? "Salvando…" : "Criar lembrete"}</Button></div>
    </DialogContent>
  </Dialog>;
}
