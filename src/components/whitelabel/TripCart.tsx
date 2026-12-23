/**
 * Cesta "Minha Viagem": o visitante junta vários pedidos enquanto navega e
 * envia UMA cotação completa pelo fluxo público existente
 * (`useAgencySiteRequest`, serviço "pacotes"). Com a conta da Área do Cliente
 * aberta, a cesta fica guardada na conta e o contato já vem preenchido.
 * Liberada pela regra única `tripCartEnabled` (toda agência com site ativo,
 * menos as excluídas), a partir do contexto da agência vindo do servidor.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { type AgencyDomainInfo, agencyDisplayName, clientAreaHostname } from "@/lib/agencyDomains";
import { tenantRequestHostname } from "@/lib/agencySlugRouting";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { locationTextPtBr } from "@/lib/locationDisplay";
import { clientAreaAuthBody, readClientAreaToken, writeClientAreaName, writeClientAreaToken } from "@/lib/clientAreaAccess";
import {
  TRIP_CART_MAX_ITEMS, TRIP_CART_SERVICE_LABELS, type TripCartItem, addTripItems, buildTripCartPayload,
  mergeTripCarts, readTripCart, sanitizeTripItems, tripCartEnabled, tripItemFromRequest, writeTripCart,
  type TripRequestLike,
} from "@/lib/tripCart";

interface TripCartContextValue {
  items: TripCartItem[];
  /** Devolve quantos itens entraram (0 quando a cesta está cheia). */
  add: (incoming: TripCartItem[]) => number;
  openCart: () => void;
  signedIn: () => boolean;
  /** A agência permite criar conta pelo site? Uma consulta por visita. */
  signupAllowed: () => Promise<boolean>;
}

const TripCartContext = createContext<TripCartContextValue | null>(null);

/** `null` quando a cesta não está liberada para o site atual. */
export function useTripCart() {
  return useContext(TripCartContext);
}

/** UI only: the server still validates the session before returning account data. */
export function useTripCartAccount() {
  const cart = useTripCart();
  return cart?.signedIn() ?? false;
}

export function TripCartProvider({ info, children }: { info: AgencyDomainInfo; children: React.ReactNode }) {
  if (!tripCartEnabled(info)) return <>{children}</>;
  return <EnabledTripCart info={info}>{children}</EnabledTripCart>;
}

async function isExpiredSessionResponse(data: unknown, error: unknown): Promise<boolean> {
  const isExpiredMsg = (v: unknown) => typeof v === "string" && /sess(ã|a)o|bloquead|expirad/i.test(v);
  if (isExpiredMsg((data as any)?.error)) return true;
  const ctx = (error as any)?.context;
  if (ctx?.status === 401 || ctx?.status === 403) return true;
  if (ctx && typeof ctx.json === "function") {
    try {
      const payload = await ctx.json();
      if (isExpiredMsg(payload?.error)) return true;
    } catch {
      /* resposta sem JSON */
    }
  }
  return false;
}

function EnabledTripCart({ info, children }: { info: AgencyDomainInfo; children: React.ReactNode }) {
  const hostname = info.hostname;
  /** Mesmo host usado pela Área do Cliente para guardar a sessão. */
  const sessionHost = useMemo(
    () => typeof window === "undefined" ? hostname : tenantRequestHostname(
      window.location.hostname, hostname, clientAreaHostname(window.location.hostname, window.location.search),
    ),
    [hostname],
  );
  const [items, setItems] = useState<TripCartItem[]>(() => readTripCart(hostname));
  const [open, setOpen] = useState(false);
  /** Só grava na conta depois de ler o que já estava guardado nela. */
  const synced = useRef(false);

  const clearSession = useCallback(() => {
    synced.current = false;
    writeClientAreaToken(sessionHost, null);
    writeClientAreaName(sessionHost, null);
  }, [sessionHost]);

  const call = useCallback(async (action: "cart_get" | "cart_save" | "profile", payload: Record<string, unknown> = {}) => {
    const token = readClientAreaToken(sessionHost);
    if (!token) return { data: null, expired: false };
    try {
      const { data, error } = await supabase.functions.invoke("client-area-auth", {
        body: clientAreaAuthBody(action, sessionHost, { token, ...payload }),
      });
      if (await isExpiredSessionResponse(data, error)) {
        clearSession();
        return { data: null, expired: true };
      }
      return { data: (data ?? null) as any, expired: false };
    } catch {
      return { data: null, expired: false };
    }
  }, [sessionHost, clearSession]);

  // Ao abrir o site com a conta aberta: une a cesta do aparelho com a da conta.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data: remote } = await call("cart_get");
      if (cancelled) return;
      if (remote && Array.isArray(remote.items)) {
        setItems((local) => mergeTripCarts(local, sanitizeTripItems(remote.items)));
        synced.current = true;
      }
    })();
    return () => { cancelled = true; };
  }, [call]);

  useEffect(() => {
    writeTripCart(hostname, items);
    if (synced.current) void call("cart_save", { items });
  }, [items, hostname, call]);

  const signupCheck = useRef<Promise<boolean> | null>(null);
  const signupAllowed = useCallback(() => {
    signupCheck.current ??= supabase.functions
      .invoke("client-area-auth", { body: clientAreaAuthBody("config", sessionHost) })
      .then((res) => (res?.data as any)?.self_signup === true)
      .catch(() => false);
    return signupCheck.current;
  }, [sessionHost]);

  const add = useCallback((incoming: TripCartItem[]) => {
    const result = addTripItems(items, incoming);
    setItems(result.items);
    return result.added;
  }, [items]);

  const value = useMemo(() => ({ items, add, openCart: () => setOpen(true), signedIn: () => !!readClientAreaToken(sessionHost), signupAllowed }), [items, add, sessionHost, signupAllowed]);

  return (
    <TripCartContext.Provider value={value}>
      {children}
      {items.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="trip-cart-button"
          className="fixed bottom-4 left-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" /> Minha Viagem ({items.length})
        </button>
      )}
      <TripCartDialog
        open={open}
        onOpenChange={setOpen}
        info={info}
        items={items}
        onRemove={(id) => setItems((list) => list.filter((i) => i.id !== id))}
        onClear={() => setItems([])}
        loadProfile={() => call("profile")}
        signedIn={() => !!readClientAreaToken(sessionHost)}
        sessionHost={sessionHost}
      />
    </TripCartContext.Provider>
  );
}

function TripCartDialog({ open, onOpenChange, info, items, onRemove, onClear, loadProfile, signedIn, sessionHost }: {
  open: boolean; onOpenChange: (o: boolean) => void; info: AgencyDomainInfo; items: TripCartItem[];
  onRemove: (id: string) => void; onClear: () => void;
  loadProfile: () => Promise<{ data: any; expired: boolean }>; signedIn: () => boolean; sessionHost: string;
}) {
  const { state, error, submit, reset } = useAgencySiteRequest(info.hostname);
  const [contact, setContact] = useState({ name: "", phone: "", email: "", notes: "", consent: false });
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const [logged, setLogged] = useState(false);
  const [profileState, setProfileState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [accountComplete, setAccountComplete] = useState(false);
  const agency = agencyDisplayName(info);

  // Conta aberta: o contato vem do cadastro e o cliente não redigita nada.
  useEffect(() => {
    if (!open) return;
    const isLogged = signedIn();
    setLogged(isLogged);
    setProfileState(isLogged ? "loading" : "idle");
    if (!isLogged) return;
    let cancelled = false;
    void loadProfile().then((res) => {
      const p = res?.data?.profile;
      if (cancelled) return;
      if (res?.expired) {
        setLogged(false);
        setAccountComplete(false);
        setProfileState("idle");
        return;
      }
      if (!p) { setProfileState("error"); return; }
      setContact((c) => ({
        ...c,
        name: p.name || "",
        phone: p.phone || "",
        email: p.email || "",
      }));
      setAccountComplete(String(p.name || "").trim().length >= 2 && !!(String(p.phone || "").trim() || String(p.email || "").trim()));
      setProfileState("ready");
    }).catch(() => { if (!cancelled) setProfileState("error"); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, profileAttempt]);

  // Decidido ao carregar a conta: os campos não somem enquanto o cliente completa o que falta.
  const accountContactReady = logged && profileState === "ready" && accountComplete;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (logged && profileState !== "ready") return;
    if (!items.length) return setFormError("Adicione ao menos um item à sua viagem.");
    if (contact.name.trim().length < 2) return setFormError("Informe seu nome completo.");
    const digits = contact.phone.replace(/\D/g, "");
    if (!digits && !contact.email.trim()) return setFormError("Informe um WhatsApp ou e-mail para contato.");
    if (digits && (digits.length < 10 || digits.length > 15)) return setFormError("Informe um WhatsApp válido com DDD.");
    if (!contact.consent) return setFormError("É necessário aceitar o uso dos seus dados para contato.");
    const token = logged ? readClientAreaToken(sessionHost) : null;
    if (logged && !token) return setFormError("Sessão expirada. Entre novamente sem perder os itens da cesta.");
    const count = items.length;
    const res = await submit({
      ...buildTripCartPayload(items),
      lead_name: contact.name.trim(),
      lead_phone: contact.phone.trim(),
      lead_email: contact.email.trim(),
      preferred_channel: digits ? "WhatsApp" : "E-mail",
      notes: contact.notes.trim().slice(0, 2000),
      consent: true,
      consent_version: "v1",
    }, logged && token ? { signedInCart: { hostname: sessionHost, token, items } } : undefined);
    if ("success" in res && res.success === true) {
      setSent(count);
      onClear();
    }
  };

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next && sent !== null) {
      setSent(null);
      reset();
      setContact((c) => ({ ...c, notes: "", consent: false }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {sent !== null ? (
          <div className="py-4 text-center" role="status">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-6 w-6" aria-hidden="true" />
            </div>
            <DialogTitle className="mt-4">Cotação solicitada!</DialogTitle>
            <DialogDescription className="mt-2">
              A {agency} recebeu {sent === 1 ? "o seu item" : `os seus ${sent} itens`} em um único pedido e vai retornar com a proposta.
            </DialogDescription>
            {logged && (
              <Button asChild variant="outline" className="mt-6 min-h-11">
                <a href={agencySiteHref("/area-do-cliente")}>Ver minhas solicitações</a>
              </Button>
            )}
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Minha Viagem</DialogTitle>
              <DialogDescription>
                Confira os itens e peça uma cotação completa. É um pedido de orçamento, sem compromisso.
              </DialogDescription>
            </DialogHeader>

            {items.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Sua viagem ainda não tem itens.</p>
            ) : (
              <ul className="divide-y divide-border/60" data-testid="trip-cart-items">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">
                        {TRIP_CART_SERVICE_LABELS[item.service_key] ?? item.title}
                        {item.destination ? ` · ${locationTextPtBr(item.destination)}` : ""}
                      </p>
                      {item.summary && <p className="mt-0.5 break-words text-sm text-muted-foreground">{locationTextPtBr(item.summary)}</p>}
                    </div>
                    <Button
                      type="button" variant="ghost" size="icon" className="shrink-0"
                      aria-label={`Remover ${TRIP_CART_SERVICE_LABELS[item.service_key] ?? item.title}`}
                      onClick={() => onRemove(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={send} className="mt-2 grid gap-4 sm:grid-cols-2" noValidate>
              {!logged && <ClientAccountInvite className="sm:col-span-2" forceVisible />}
              {logged && profileState === "error" && <div role="alert" className="sm:col-span-2 text-sm">
                <p>Não foi possível confirmar sua conta. Tente novamente ou continue como visitante.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setProfileAttempt(n => n + 1)}>Tentar novamente</Button>
                  <Button type="button" variant="secondary" onClick={() => {
                    setLogged(false);
                    setAccountComplete(false);
                    setProfileState("idle");
                    setFormError(null);
                  }}>Continuar como visitante</Button>
                </div>
              </div>}
              {!accountContactReady && (!logged || profileState === "ready") && <>
                {logged && <p className="sm:col-span-2 text-sm text-muted-foreground">Complete os dados de contato que faltam para enviar sua solicitação.</p>}
              <div className="sm:col-span-2">
                <Label htmlFor="tc-name">Nome completo</Label>
                <Input id="tc-name" className="mt-1.5 min-h-11" autoComplete="name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="tc-phone">WhatsApp</Label>
                <Input id="tc-phone" className="mt-1.5 min-h-11" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" value={contact.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} />
              </div>
              <div>
                <Label htmlFor="tc-email">E-mail</Label>
                <Input id="tc-email" type="email" className="mt-1.5 min-h-11" autoComplete="email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} />
              </div>
              </>}
              <div className="sm:col-span-2">
                <Label htmlFor="tc-notes">Observações</Label>
                <Textarea id="tc-notes" className="mt-1.5" rows={3} maxLength={2000} placeholder="Ex.: gostaríamos de viajar na primeira quinzena de julho." value={contact.notes} onChange={(e) => setContact((c) => ({ ...c, notes: e.target.value }))} />
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <Checkbox id="tc-consent" className="mt-0.5" checked={contact.consent} onCheckedChange={(v) => setContact((c) => ({ ...c, consent: v === true }))} />
                <Label htmlFor="tc-consent" className="text-sm font-normal leading-relaxed text-muted-foreground">
                  Autorizo a {agency} a usar meus dados para responder a esta solicitação.
                </Label>
              </div>
              {(formError || error) && (
                <p role="alert" className="text-sm text-destructive sm:col-span-2">{formError || error}</p>
              )}
              <Button type="submit" size="lg" className="min-h-12 sm:col-span-2" disabled={state === "submitting" || !items.length || (logged && profileState !== "ready")}>
                {state === "submitting" && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                Solicitar cotação completa
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Convite a quem ainda não entrou: entrar, criar conta (quando a agência
 * permite) ou seguir como visitante. Não aparece nos sites sem a cesta nem
 * para quem já está com a conta aberta.
 */
export function ClientAccountInvite({ className = "", forceVisible = false }: { className?: string; forceVisible?: boolean }) {
  const cart = useTripCart();
  const [canSignup, setCanSignup] = useState(false);
  const logged = forceVisible ? false : (cart?.signedIn() ?? false);
  const check = cart?.signupAllowed;
  useEffect(() => {
    if (!check || logged) return;
    let cancelled = false;
    void check().then((ok) => { if (!cancelled) setCanSignup(ok); });
    return () => { cancelled = true; };
  }, [check, logged]);
  if (!cart || logged) return null;
  return (
    <div data-testid="client-account-invite" className={`rounded-xl border border-border bg-muted/40 p-4 ${className}`}>
      <p className="text-sm font-semibold text-foreground">Já é cliente? Entre para não preencher seus dados.</p>
      <div className={`mt-3 grid gap-2 ${canSignup ? "grid-cols-2" : ""}`}>
        <Button asChild variant="outline" className="min-h-11">
          <a href={agencySiteHref("/area-do-cliente")}>Entrar</a>
        </Button>
        {canSignup && (
          <Button asChild variant="outline" className="min-h-11">
            <a href={agencySiteHref("/area-do-cliente?criar=1")}>Criar conta</a>
          </Button>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Ou continue como visitante, informando seu contato abaixo.</p>
    </div>
  );
}

/** Aviso padrão ao incluir itens (ou quando a cesta está cheia). */
export function notifyTripCartAdded(added: number, openCart: () => void) {
  if (added > 0) {
    toast.success(added === 1 ? "Item adicionado à sua viagem." : `${added} itens adicionados à sua viagem.`, {
      action: { label: "Ver", onClick: openCart },
    });
  } else {
    toast.error(`Sua viagem já tem ${TRIP_CART_MAX_ITEMS} itens. Envie a cotação ou remova algum item.`);
  }
}

/**
 * Botão "Adicionar à minha viagem" das janelas de pedido. Não aparece nos
 * sites sem a cesta. `build` devolve o mesmo pedido que a página enviaria
 * (sem contato) ou `null` quando ainda falta algum dado da viagem — nesse
 * caso a própria página mostra o que falta.
 */
export function AddToTripButton({ build, onAdded, className, disabled }: {
  build: () => TripRequestLike | null | undefined;
  onAdded?: () => void;
  className?: string;
  disabled?: boolean;
}) {
  const cart = useTripCart();
  const logged = useTripCartAccount();
  if (!cart) return null;
  return (
    <button
      type="button"
      data-testid="add-to-trip"
      disabled={disabled}
      className={logged ? "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60" : className ?? "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"}
      onClick={() => {
        const request = build();
        if (!request) return;
        const item = tripItemFromRequest(request);
        if (!item) { toast.error("Este serviço tem muitos detalhes para um único item. Reduza as observações ou divida a seleção em mais itens, sem perder informações."); return; }
        const added = cart.add([item]);
        notifyTripCartAdded(added, cart.openCart);
        if (added > 0) onAdded?.();
      }}
    >
      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" /> Adicionar à minha viagem
    </button>
  );
}
