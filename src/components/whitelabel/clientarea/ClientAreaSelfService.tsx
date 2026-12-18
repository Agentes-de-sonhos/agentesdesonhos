import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  clientAreaAuthBody, isValidClientEmail, validatePasswordInput,
} from "@/lib/clientAreaAccess";

export type SelfServiceMode = "signup" | "recovery";

interface Props {
  hostname: string;
  mode: SelfServiceMode;
  initialEmail: string;
  agencyName: string;
  onBack: () => void;
  /** Sessão aberta pelo servidor ao concluir o cadastro ou a nova senha. */
  onAuthenticated: (token: string, client: { id: string | null; name: string | null; email: string }) => void;
}

/** Corpo da resposta mesmo quando o status HTTP indica erro. */
async function readPayload(data: unknown, error: unknown): Promise<any> {
  if (data) return data;
  const ctx = (error as any)?.context;
  if (ctx && typeof ctx.clone === "function") {
    try { return await ctx.clone().json(); } catch { return null; }
  }
  return null;
}

const FALLBACK = "Não foi possível concluir agora. Tente novamente em instantes.";

/**
 * Cadastro próprio e nova senha por código enviado ao e-mail.
 * Três passos: dados → código → senha. Nada é guardado no navegador além da
 * sessão aberta pelo servidor ao final.
 */
export function ClientAreaSelfService({
  hostname, mode, initialEmail, agencyName, onBack, onAuthenticated,
}: Props) {
  const [step, setStep] = useState<"data" | "code" | "password">("data");
  const [email, setEmail] = useState(initialEmail);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [ticket, setTicket] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const signup = mode === "signup";
  const cleanEmail = email.trim().toLowerCase();

  const call = async (action: Parameters<typeof clientAreaAuthBody>[0], payload: Record<string, unknown>) => {
    const { data, error: fnError } = await supabase.functions.invoke("client-area-auth", {
      body: clientAreaAuthBody(action, hostname, payload),
    });
    return readPayload(data, fnError);
  };

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (!isValidClientEmail(cleanEmail)) return setError("Informe um e-mail válido.");
    if (signup) {
      if (name.trim().length < 2) return setError("Informe seu nome completo.");
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) return setError("Informe um WhatsApp válido com DDD.");
      if (!consent) return setError("É necessário aceitar o uso dos seus dados para criar a conta.");
    }
    setBusy(true);
    try {
      const result = await call(signup ? "signup_start" : "recovery_start", signup
        ? { email: cleanEmail, name: name.trim(), phone, consent: true }
        : { email: cleanEmail });
      if (!result?.ok) return setError(result?.error || FALLBACK);
      setNotice(result.message || null);
      setCode("");
      setStep("code");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code)) return setError("Digite os 6 números do código.");
    setBusy(true);
    try {
      const result = await call("code_verify", { email: cleanEmail, purpose: mode, code });
      if (!result?.ticket) return setError(result?.error || FALLBACK);
      setTicket(result.ticket);
      setNotice(null);
      setStep("password");
    } finally {
      setBusy(false);
    }
  };

  const finish = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validatePasswordInput(password, confirm);
    setError(invalid);
    if (invalid) return;
    setBusy(true);
    try {
      const result = await call(signup ? "signup_complete" : "recovery_complete", {
        email: cleanEmail, ticket, password,
      });
      if (!result?.token) return setError(result?.error || FALLBACK);
      onAuthenticated(result.token, result.client);
    } finally {
      setBusy(false);
    }
  };

  const title = signup ? "Criar minha conta" : "Criar nova senha";

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm md:p-8" data-testid="client-area-self-service">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar para o login
      </button>
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {step === "data" && (signup
          ? `Cadastre-se para acompanhar suas viagens e solicitações na ${agencyName}.`
          : "Informe seu e-mail para receber um código e criar uma nova senha. Também vale para o seu primeiro acesso.")}
        {step === "code" && "Digite o código de 6 números que enviamos para o seu e-mail."}
        {step === "password" && "E-mail confirmado. Agora crie a sua senha."}
      </p>

      {step === "data" && (
        <form onSubmit={requestCode} className="mt-5 space-y-4" noValidate>
          {signup && (
            <div className="space-y-2">
              <Label htmlFor="ca-ss-name">Nome completo</Label>
              <Input id="ca-ss-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} className="min-h-11" />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="ca-ss-email">Seu e-mail</Label>
            <Input id="ca-ss-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="seu@email.com" className="min-h-11" />
          </div>
          {signup && (
            <>
              <div className="space-y-2">
                <Label htmlFor="ca-ss-phone">WhatsApp com DDD</Label>
                <Input id="ca-ss-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="(11) 99999-9999" maxLength={20} className="min-h-11" />
              </div>
              <div className="flex items-start gap-3">
                <Checkbox id="ca-ss-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
                <Label htmlFor="ca-ss-consent" className="text-sm font-normal leading-relaxed text-muted-foreground">
                  Autorizo a {agencyName} a usar meus dados para criar meu acesso e entrar em contato sobre minhas viagens.
                </Label>
              </div>
            </>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={busy} className="min-h-12 w-full">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />} Enviar código
          </Button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className="mt-5 space-y-4" noValidate>
          {notice && <p role="status" className="rounded-2xl border border-primary/30 bg-primary/5 p-3 text-sm text-foreground">{notice}</p>}
          <div className="space-y-2">
            <Label htmlFor="ca-ss-code">Código de verificação</Label>
            <Input
              id="ca-ss-code" value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="min-h-12 text-center text-2xl tracking-[0.4em]"
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={busy} className="min-h-12 w-full">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />} Confirmar código
          </Button>
          <div className="text-center">
            <Button type="button" variant="link" disabled={busy} onClick={() => { setStep("data"); setError(null); }}>
              Não recebi o código
            </Button>
          </div>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={finish} className="mt-5 space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="ca-ss-password">Nova senha</Label>
            <div className="relative">
              <Input id="ca-ss-password" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="min-h-11 pr-11" />
              <button
                type="button" onClick={() => setShow((v) => !v)}
                aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ca-ss-confirm">Confirmar senha</Label>
            <Input id="ca-ss-confirm" type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className="min-h-11" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={busy} className="min-h-12 w-full">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />} {signup ? "Criar conta e entrar" : "Salvar senha e entrar"}
          </Button>
        </form>
      )}
    </div>
  );
}
