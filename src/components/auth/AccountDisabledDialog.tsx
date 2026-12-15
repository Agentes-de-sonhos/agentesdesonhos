import { X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AccountDisabledDialog({ notice, onClose }: { notice: string | null; onClose: () => void }) {
  return (
    <Dialog open={!!notice} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent hideClose overlayClassName="bg-slate-950/55"
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-6">
        <DialogClose aria-label="Fechar aviso" type="button"
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X className="size-5" aria-hidden="true" />
        </DialogClose>
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Acesso desativado</DialogTitle>
          <DialogDescription className="max-h-[55vh] overflow-y-auto whitespace-pre-wrap break-words text-foreground">
            {notice}
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
