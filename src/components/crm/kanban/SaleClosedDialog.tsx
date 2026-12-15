import { Archive, ArrowRight, Briefcase, CircleCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function SaleClosedDialog({ open, destination, onDismiss }: {
  open: boolean;
  destination?: string;
  onDismiss: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onDismiss(); }}>
      <DialogContent
        hideClose
        onInteractOutside={(event) => event.preventDefault()}
        className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md gap-5 overflow-y-auto rounded-2xl p-5 sm:p-7"
        overlayClassName="bg-black/55"
      >
        <DialogClose asChild>
          <Button variant="ghost" size="icon" aria-label="Fechar aviso e ir para Operações"
            className="absolute right-3 top-3 rounded-full text-muted-foreground">
            <X className="size-5" aria-hidden="true" />
          </Button>
        </DialogClose>
        <DialogHeader className="items-start space-y-2 pr-8 text-left">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="shrink-0 rounded-2xl bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300">
              <CircleCheck className="size-6" />
            </div>
            <DialogTitle className="text-xl leading-tight sm:text-2xl">Parabéns pela venda!</DialogTitle>
          </div>
          <DialogDescription className="leading-relaxed">
            Venda registrada com sucesso.
          </DialogDescription>
        </DialogHeader>
        {destination && <p className="break-words text-sm font-semibold">{destination}</p>}
        <div className="grid gap-3 rounded-xl border bg-muted/35 p-4 text-sm">
          <p className="flex items-start gap-2.5 leading-relaxed">
            <Archive className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Ao fechar, a oportunidade vai para <strong>Vendas arquivadas</strong>.</span>
          </p>
          <p className="flex items-start gap-2.5 leading-relaxed">
            <Briefcase className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>O funil de <strong>Operações</strong> abre com o cartão em destaque, sem abrir a ficha.</span>
          </p>
        </div>
        <DialogClose asChild>
          <Button className="w-full gap-2 sm:w-auto sm:justify-self-end">
            Ir para Operações <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
