import { useEffect, useRef, useState } from "react";
import { Cake, MessageCircle, ShieldAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWeeklySummary } from "@/hooks/useWeeklySummary";
import { daysUntil, expiryWhatsappMessage, formatBrDate, whatsappLink } from "@/lib/documentExpiry";
import { birthdayWhatsappMessage, daysAwayLabel } from "@/lib/weeklySummary";

function WhatsappButton({ href, label }: { href: string | null; label: string }) {
  if (!href) return <span className="shrink-0 text-xs text-muted-foreground">Sem WhatsApp</span>;
  return (
    <Button asChild size="sm" variant="outline" className="shrink-0">
      <a href={href} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="mr-1.5 h-4 w-4" /> {label}
      </a>
    </Button>
  );
}

/**
 * Resumo semanal: abre uma vez por semana, no primeiro acesso, e só quando há
 * aniversariantes ou documentos a vencer. Seções vazias não aparecem.
 */
export function WeeklySummaryModal() {
  const { shouldShow, birthdays, documents, markViewed } = useWeeklySummary();
  const [isOpen, setIsOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!shouldShow) return;
    // Espera outros avisos (comunicados, feedback, troca de senha) fecharem antes de abrir.
    const tryOpen = () => {
      if (document.querySelector('[role="dialog"]')) {
        timer.current = setTimeout(tryOpen, 2000);
        return;
      }
      setIsOpen(true);
    };
    timer.current = setTimeout(tryOpen, 3500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [shouldShow]);

  if (!shouldShow && !isOpen) return null;

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    setIsOpen(false);
    markViewed();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] gap-5 overflow-y-auto rounded-2xl sm:max-w-lg" data-testid="weekly-summary">
        <DialogHeader>
          <DialogTitle>Resumo da semana</DialogTitle>
          <DialogDescription>O que merece sua atenção nos próximos dias.</DialogDescription>
        </DialogHeader>

        {birthdays.length > 0 && (
          <section className="space-y-2" aria-label="Aniversariantes da semana">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Cake className="h-4 w-4 text-primary" /> Aniversariantes da semana
            </h3>
            <ul className="space-y-2">
              {birthdays.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} · {daysAwayLabel(b.daysAway)}
                      {b.turning && b.turning > 0 ? ` · faz ${b.turning} anos` : ""}
                    </p>
                  </div>
                  <WhatsappButton href={whatsappLink(b.phone, birthdayWhatsappMessage(b.name))} label="Parabenizar" />
                </li>
              ))}
            </ul>
          </section>
        )}

        {documents.length > 0 && (
          <section className="space-y-2" aria-label="Documentos vencendo">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldAlert className="h-4 w-4 text-destructive" /> Documentos vencendo em até 15 dias
            </h3>
            <ul className="space-y-2">
              {documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">
                      {d.documentLabel} · {d.travelerName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Vence em {formatBrDate(d.data_vencimento)} · {daysAwayLabel(daysUntil(d.data_vencimento) ?? 0)}
                      {d.travelerName !== d.clientName ? ` · cliente: ${d.clientName}` : ""}
                    </p>
                  </div>
                  <WhatsappButton
                    href={whatsappLink(
                      d.clientPhone,
                      expiryWhatsappMessage({
                        clientName: d.clientName,
                        travelerName: d.travelerName,
                        documentLabel: d.documentLabel,
                        dateValue: d.data_vencimento,
                      }),
                    )}
                    label="Avisar"
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex justify-end">
          <Button onClick={() => handleOpenChange(false)}>Entendi</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
