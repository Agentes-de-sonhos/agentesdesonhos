import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mail, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import {
  buildInspirationPayload,
  buildInspirationSignupPayload,
  maskBrazilianPhone,
  safeWhatsappGroupUrl,
  validateInspirationLead,
  validateInspirationSignup,
  type InspirationChannel,
  type InspirationLeadForm,
} from "@/lib/agencyInspirationLead";
import { isSiteLabDemoHost } from "@/lib/sitelabModels";
import { normalizeBrandHost } from "@/lib/agencySiteBrand";

/**
 * Captador de leads padrão da seção "Receba inspirações" (template compartilhado).
 *
 * Modo A — com URL de grupo do WhatsApp válida: grava o lead e SÓ depois
 * redireciona na mesma aba. Falha de gravação nunca redireciona.
 * Modo B — sem URL: grava o lead e mostra confirmação elegante.
 */
export function AgencyInspirationDialog({
  open,
  onOpenChange,
  hostname,
  agencyName,
  groupUrl,
  requireCrmGroupAccess = false,
  requireInnovatiCrmGroupAccess = false,
  title,
  description,
  submitLabel,
  notice,
  chooseChannel = false,
  simulate = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostname: string;
  agencyName: string;
  groupUrl?: string | null;
  requireCrmGroupAccess?: boolean;
  requireInnovatiCrmGroupAccess?: boolean;
  title?: string;
  description?: string;
  submitLabel?: string;
  notice?: string;
  chooseChannel?: boolean;
  simulate?: boolean;
}) {
  const { state, error, submit, reset } = useAgencySiteRequest(hostname);
  const [form, setForm] = useState<InspirationLeadForm>({ first_name: "", phone: "", email: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof InspirationLeadForm, string>>>({});
  const [channel, setChannel] = useState<InspirationChannel>("email");
  const [consented, setConsented] = useState(false);
  const [done, setDone] = useState(false);
  const [confirmedGroup, setConfirmedGroup] = useState<string | null>(null);
  const [groupError, setGroupError] = useState(false);
  const submittingRef = useRef(false);
  const safeUrl = chooseChannel ? null : safeWhatsappGroupUrl(groupUrl);
  // Site Lab: tenant sintético, sem endpoint real, sem dados e sem redirecionamento.
  const isDemo = isSiteLabDemoHost(hostname);
  const bardelliVip = !!safeUrl && ["bardelliviagens.com.br", "www.bardelliviagens.com.br", "bardelli-mundo.preview.local"].includes(normalizeBrandHost(hostname));

  useEffect(() => {
    if (!open) return;
    setForm({ first_name: "", phone: "", email: "" });
    setErrors({});
    setDone(false);
    setChannel("email");
    setConsented(false);
    setConfirmedGroup(null);
    setGroupError(false);
    submittingRef.current = false;
    reset();
  }, [open, reset]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (submittingRef.current) return; // duplo envio bloqueado
      if (chooseChannel && !consented) return;
      const found = chooseChannel ? validateInspirationSignup(form, channel) : validateInspirationLead(form);
      setErrors(found);
      if (Object.keys(found).length) return;

      submittingRef.current = true;
      setGroupError(false);
      if (isDemo || simulate) {
        setDone(true);
        submittingRef.current = false;
        return;
      }
      const payload = chooseChannel ? buildInspirationSignupPayload(form, channel) : buildInspirationPayload(form);
      const result = requireCrmGroupAccess || requireInnovatiCrmGroupAccess
        ? await submit(
            { ...payload, service_label: "Grupo de oportunidades no WhatsApp" },
            requireInnovatiCrmGroupAccess ? { confirmInnovatiGroup: true } : { confirmBagagemGroup: true },
          )
        : await submit(payload);
      if (!("success" in result) || !result.success) {
        submittingRef.current = false;
        return; // erro exibido; nunca redireciona
      }
      if (requireCrmGroupAccess || requireInnovatiCrmGroupAccess) {
        const confirmedUrl = safeWhatsappGroupUrl(result.group_access_url);
        if (!confirmedUrl || new URL(confirmedUrl).origin !== "https://chat.whatsapp.com") {
          setGroupError(true);
          submittingRef.current = false;
          return;
        }
        setConfirmedGroup(confirmedUrl);
        setDone(true);
        submittingRef.current = false;
        // Bagagem opens the invite only after the CRM returns a confirmed URL.
        // Leave the confirmation button as a fallback if navigation is blocked.
        if (requireCrmGroupAccess && !requireInnovatiCrmGroupAccess) {
          window.location.assign(confirmedUrl);
        }
        return;
      }
      if (safeUrl) {
        window.location.assign(safeUrl);
        return;
      }
      setDone(true);
      submittingRef.current = false;
    },
    [channel, chooseChannel, consented, form, isDemo, simulate, requireCrmGroupAccess, requireInnovatiCrmGroupAccess, safeUrl, submit],
  );

  const submitting = state === "submitting";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-w-md border-[var(--brand-border)] sm:max-w-lg${bardelliVip ? " wl-bardelli-vip-dialog" : ""}`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[var(--brand-primary)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
            {title ?? (simulate ? "Quero receber novidades" : "Quero receber inspirações")}
          </DialogTitle>
          <DialogDescription>
            {description ??
              `Deixe seus dados e a equipe da ${agencyName} passa a enviar inspirações, novidades e promoções de viagem.`}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div
            role="status"
            className="rounded-xl bg-[var(--brand-tertiary)] p-6 text-center"
          >
            <CheckCircle2
              className="mx-auto h-9 w-9 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <p className="mt-3 text-base font-semibold text-[var(--brand-primary)]">
              {simulate ? "Teste concluído. Nenhum dado foi enviado." : confirmedGroup ? "Dados confirmados. Você já pode abrir o grupo." : chooseChannel ? "Cadastro confirmado. Você receberá as novidades pelo canal que escolheu." : "Pronto! Você receberá nossas próximas inspirações."}
            </p>
            {confirmedGroup ? (
              <Button asChild className={requireCrmGroupAccess ? "bagagem-group-button mt-5" : "mt-5"}>
                <a href={confirmedGroup} target="_blank" rel="noopener noreferrer">Abrir grupo no WhatsApp</a>
              </Button>
            ) : (
              <Button type="button" variant="outline" className="mt-5" onClick={() => onOpenChange(false)}>Fechar</Button>
            )}
          </div>
        ) : (
          <form className="space-y-4" data-preview-local={simulate ? "newsletter" : undefined} onSubmit={handleSubmit} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="inspiration-first-name">{requireInnovatiCrmGroupAccess ? "Nome" : "Primeiro nome"}</Label>
              <Input
                id="inspiration-first-name"
                autoComplete={requireInnovatiCrmGroupAccess ? "name" : "given-name"}
                value={form.first_name}
                aria-invalid={!!errors.first_name}
                aria-describedby={errors.first_name ? "inspiration-first-name-error" : undefined}
                onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))}
              />
              {errors.first_name && (
                <p id="inspiration-first-name-error" role="alert" className="text-xs text-destructive">
                  {errors.first_name}
                </p>
              )}
            </div>

            {chooseChannel && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Como você prefere receber?</legend>
                <div className="flex flex-wrap gap-4">
                  {(["email", "whatsapp"] as const).map((choice) => (
                    <label key={choice} className="inline-flex min-h-9 items-center gap-2 text-sm">
                      <input type="radio" name="inspiration-channel" checked={channel === choice}
                        onChange={() => { setChannel(choice); setErrors({}); }}
                        className="accent-[var(--brand-primary)]" />
                      {choice === "email" ? "E-mail" : "WhatsApp"}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {(!chooseChannel || channel === "whatsapp") && <div className="space-y-1.5">
              <Label htmlFor="inspiration-phone">WhatsApp</Label>
              <Input
                id="inspiration-phone"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(00) 00000-0000"
                value={form.phone}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "inspiration-phone-error" : undefined}
                onChange={(e) => setForm((f) => ({ ...f, phone: maskBrazilianPhone(e.target.value) }))}
              />
              {errors.phone && (
                <p id="inspiration-phone-error" role="alert" className="text-xs text-destructive">
                  {errors.phone}
                </p>
              )}
            </div>}

            {(!chooseChannel || channel === "email") && <div className="space-y-1.5">
              <Label htmlFor="inspiration-email">E-mail</Label>
              <Input
                id="inspiration-email"
                type="email"
                autoComplete="email"
                placeholder="voce@email.com"
                value={form.email}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "inspiration-email-error" : undefined}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
              {errors.email && (
                <p id="inspiration-email-error" role="alert" className="text-xs text-destructive">
                  {errors.email}
                </p>
              )}
            </div>}

            {chooseChannel && (
              <label className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
                <input type="checkbox" className="mt-1 accent-[var(--brand-primary)]" checked={consented}
                  onChange={(event) => setConsented(event.target.checked)} />
                Quero receber novidades e ofertas pelo canal escolhido.
              </label>
            )}
            {groupError && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Não foi possível confirmar o acesso ao grupo agora. Tente novamente em instantes.
              </p>
            )}
            {state === "error" && error && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={submitting || (chooseChannel && !consented)}
              className={requireCrmGroupAccess ? "bagagem-group-button w-full" : chooseChannel ? "w-full bg-[var(--brand-primary)] text-white hover:brightness-90" : "w-full bg-[var(--brand-secondary)] text-[var(--brand-on-secondary)] hover:bg-[var(--brand-secondary-hover)]"}
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitLabel ?? "Confirmar"}
            </Button>
            {(isDemo || simulate) && (
              <p className="rounded-lg bg-[var(--brand-tertiary)] px-3 py-2 text-center text-[11px] text-[var(--brand-primary)]">
                Demonstração: nenhum dado será enviado.
              </p>
            )}
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              {notice ??
                "Ao confirmar, você autoriza o contato da agência para envio de inspirações, novidades e promoções de viagem."}
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
