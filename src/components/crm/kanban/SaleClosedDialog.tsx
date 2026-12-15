import { useEffect, useRef } from "react";
import { Briefcase, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SALE_CLOSED_HANDOFF_MS } from "@/lib/saleClosedHandoff";

export function SaleClosedDialog({ open, onStay, onOpenBoard }: {
  open: boolean;
  onStay: () => void;
  onOpenBoard: () => void;
}) {
  const go = useRef(onOpenBoard);
  go.current = onOpenBoard;
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => go.current(), SALE_CLOSED_HANDOFF_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onStay(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-6">
        <DialogHeader className="items-start gap-3 text-left">
          <div aria-hidden="true" className="rounded-full bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-300">
            <CircleCheck className="size-6" />
          </div>
          <DialogTitle>Parabéns pela venda!</DialogTitle>
          <DialogDescription className="space-y-2 text-sm leading-relaxed">
            A oportunidade vai para <strong>Vendas arquivadas</strong>. O cartão da venda já está em <strong>Operações</strong>.
            <span className="block pt-2">O quadro vai abrir em instantes, sem abrir a ficha.</span>
          </DialogDescription>
        </DialogHeader>
        <div className="mt-1 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onStay}>Ficar no funil</Button>
          <Button onClick={onOpenBoard}><Briefcase className="mr-1.5 size-4" /> Ir para Operações</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
