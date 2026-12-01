import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Globe, ArrowRight, X } from "lucide-react";
import { useAgencySiteRequestAlerts } from "@/hooks/useAgencySiteRequestAlerts";
import { useAdminNav, useIsAgencyAdminContext } from "@/lib/agencyAdminNav";

/**
 * Instância única por página: o painel white label monta este aviso dentro de
 * cada aba do workspace (para ter contexto de rota), e sem esse controle a
 * mesma solicitação abriria vários pop-ups e assinaturas em paralelo.
 */
let activeOwner: symbol | null = null;

export function NewSiteRequestAlert({ agencyOwnerId }: { agencyOwnerId: string }) {
  if (!useIsAgencyAdminContext() || !agencyOwnerId) return null;
  return <AgencyAlertInstance key={agencyOwnerId} agencyOwnerId={agencyOwnerId} />;
}

function AgencyAlertInstance({ agencyOwnerId }: { agencyOwnerId: string }) {
  const tokenRef = useRef<symbol>(Symbol("site-request-alert"));
  const [owner, setOwner] = useState(false);

  useEffect(() => {
    const token = tokenRef.current;
    if (activeOwner === null) {
      activeOwner = token;
      setOwner(true);
    }
    return () => {
      if (activeOwner === token) {
        activeOwner = null;
      }
    };
  }, []);

  if (!owner) return null;
  return <SiteRequestAlertDialog agencyOwnerId={agencyOwnerId} />;
}

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

/**
 * Aviso destacado, em qualquer tela autenticada, de uma solicitação recebida
 * pelo site da agência — inclusive dentro da própria Gestão de Oportunidades.
 * Aparece uma única vez por solicitação.
 */
function SiteRequestAlertDialog({ agencyOwnerId }: { agencyOwnerId: string }) {
  const navigate = useNavigate();
  const nav = useAdminNav();
  const { current, pending, dismiss } = useAgencySiteRequestAlerts(agencyOwnerId);
  const chimedRef = useRef<string | null>(null);

  // Aviso sonoro discreto, uma única vez por solicitação.
  useEffect(() => {
    if (!current || chimedRef.current === current.id) return;
    chimedRef.current = current.id;
    try {
      const audio = new Audio(
        "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=",
      );
      audio.volume = 0.4;
      audio.play().catch(() => {});
    } catch {
      /* navegador pode bloquear áudio sem interação: o aviso visual basta. */
    }
  }, [current]);

  const open = () => {
    if (!current) return;
    // No painel white label o funil vive em /gestao/crm/funil.
    const href = `${nav.crm("funil")}${current.opportunity_id ? `?opportunity=${encodeURIComponent(current.opportunity_id)}` : ""}`;
    dismiss();
    navigate(href);
  };


  return (
    <Dialog open={!!current} onOpenChange={(next) => !next && dismiss()}>
      <DialogContent className="sm:max-w-md">
        {current && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Globe className="h-6 w-6 text-primary" />
                Nova solicitação recebida pelo site
              </DialogTitle>
              <DialogDescription>
                {current.lead_name} enviou uma solicitação em {formatDateTime(current.created_at)}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1 rounded-lg border bg-muted/30 p-4 text-sm">
              {current.service_label && (
                <p>
                  <span className="text-muted-foreground">Serviço: </span>
                  <span className="font-medium">{current.service_label}</span>
                </p>
              )}
              {current.destination && (
                <p>
                  <span className="text-muted-foreground">Destino: </span>
                  <span className="font-medium">{current.destination}</span>
                </p>
              )}
              {current.hostname && (
                <p>
                  <span className="text-muted-foreground">Site: </span>
                  <span className="font-medium">{current.hostname}</span>
                </p>
              )}
            </div>


            {pending > 0 && (
              <p className="text-center text-xs text-muted-foreground">
                +{pending} {pending === 1 ? "outra solicitação" : "outras solicitações"} aguardando
              </p>
            )}

            <div className="flex flex-col gap-2">
              <Button onClick={open} size="lg" data-testid="site-request-open">
                Abrir a oportunidade
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button onClick={dismiss} variant="ghost">
                <X className="mr-2 h-4 w-4" />
                Fechar
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
