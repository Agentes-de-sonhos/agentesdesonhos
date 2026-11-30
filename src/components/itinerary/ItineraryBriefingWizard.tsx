import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Minus, Plus, Sparkles, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlacesAutocomplete } from "@/components/ui/PlacesAutocomplete";
import { ClientSelector } from "@/components/shared/ClientSelector";
import { cn } from "@/lib/utils";
import { TRANSPORT_MODE_LABELS, type ItineraryFormData, type TransportMode } from "@/types/itinerary";
import {
  INTEREST_OPTIONS, INVESTMENT_OPTIONS, PACE_OPTIONS,
  briefingToFormData, emptyBriefing, nightsBalance, nightsBalanceMessage, openLogisticsNotes,
  tripNights, validateBriefingStep,
  type BriefingJourney, type BriefingStep, type BriefingTransport, type ItineraryBriefing, type LodgingMode,
} from "@/lib/itineraryBriefing";

const STEPS = ["Viagem", "Preferências", "Logística"] as const;
const TRANSPORTS: BriefingTransport[] = ["a_definir", "aviao", "carro", "trem", "onibus", "transfer", "outro"];
const transportLabel = (t: BriefingTransport) => (t === "a_definir" ? "A definir" : TRANSPORT_MODE_LABELS[t as TransportMode]);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (data: ItineraryFormData) => void;
  isLoading?: boolean;
}

function Chip({ active, onClick, children, hint }: { active: boolean; onClick: () => void; children: ReactNode; hint?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background hover:bg-muted",
      )}
    >
      <span className="font-medium">{children}</span>
      {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
    </button>
  );
}

function Counter({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <Button type="button" size="icon" variant="outline" className="h-8 w-8" aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" /></Button>
        <span className="w-6 text-center tabular-nums" aria-live="polite">{value}</span>
        <Button type="button" size="icon" variant="outline" className="h-8 w-8" aria-label={`Aumentar ${label}`} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive" role="alert">{msg}</p> : null;
}

function JourneyField({ title, value, onChange, error }: { title: string; value: BriefingJourney; onChange: (j: BriefingJourney) => void; error?: string }) {
  return (
    <div className="space-y-2 rounded-xl border border-border p-3">
      <p className="text-sm font-semibold">{title}</p>
      <div className="flex flex-wrap gap-2">
        <Chip active={value.mode === "horario"} onClick={() => onChange({ ...value, mode: "horario" })}>Sei o horário</Chip>
        <Chip active={value.mode === "periodo"} onClick={() => onChange({ ...value, mode: "periodo" })}>Sei só o período</Chip>
        <Chip active={value.mode === "a_definir"} onClick={() => onChange({ mode: "a_definir", place: value.place })}>Ainda a definir</Chip>
      </div>
      {value.mode === "horario" && (
        <Input type="time" aria-label={`${title} — horário`} className="w-36" value={value.time ?? ""} onChange={(e) => onChange({ ...value, time: e.target.value })} />
      )}
      {value.mode === "periodo" && (
        <div className="flex gap-2">
          {(["manha", "tarde", "noite"] as const).map((p) => (
            <Chip key={p} active={value.period === p} onClick={() => onChange({ ...value, period: p })}>{p === "manha" ? "Manhã" : p === "tarde" ? "Tarde" : "Noite"}</Chip>
          ))}
        </div>
      )}
      {value.mode !== "a_definir" && (
        <Input placeholder="Aeroporto ou estação (opcional)" aria-label={`${title} — aeroporto ou estação`} value={value.place ?? ""} onChange={(e) => onChange({ ...value, place: e.target.value })} />
      )}
      <FieldError msg={error} />
    </div>
  );
}

export function ItineraryBriefingWizard({ open, onOpenChange, onGenerate, isLoading }: Props) {
  const [step, setStep] = useState<BriefingStep>(0);
  const [b, setB] = useState<ItineraryBriefing>(emptyBriefing);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDetails, setShowDetails] = useState(false);
  const update = (patch: Partial<ItineraryBriefing>) => setB((prev) => ({ ...prev, ...patch }));
  const updateStage = (i: number, patch: Partial<ItineraryBriefing["stages"][number]>) =>
    setB((prev) => ({ ...prev, stages: prev.stages.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }));

  const total = tripNights(b.startDate, b.endDate);
  const balance = nightsBalance(b);
  const notes = useMemo(() => openLogisticsNotes(b), [b]);

  const goTo = (next: BriefingStep) => {
    if (next > step) {
      const e = validateBriefingStep(b, step);
      setErrors(e);
      if (Object.keys(e).length) return;
    } else setErrors({});
    setStep(next);
  };

  const submit = () => {
    const e = { ...validateBriefingStep(b, 0), ...validateBriefingStep(b, 2) };
    setErrors(e);
    if (Object.keys(validateBriefingStep(b, 0)).length) { setStep(0); return; }
    if (Object.keys(e).length) return;
    const single = b.stages.length === 1 ? { ...b, stages: [{ ...b.stages[0], nights: total }] } : b;
    onGenerate(briefingToFormData(single));
  };

  const addStage = () =>
    setB((prev) => {
      const stages = prev.stages.length === 1 ? [{ ...prev.stages[0], nights: total }] : prev.stages;
      return { ...prev, stages: [...stages, { city: "", nights: 0, transportFromPrevious: "a_definir", lodging: { mode: "a_definir" } }] };
    });
  const moveStage = (i: number, dir: -1 | 1) =>
    setB((prev) => {
      const stages = [...prev.stages];
      [stages[i], stages[i + dir]] = [stages[i + dir], stages[i]];
      return { ...prev, stages };
    });

  return (
    <Dialog open={open} onOpenChange={(o) => !isLoading && onOpenChange(o)}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-2xl overflow-y-auto rounded-2xl p-0">
        <DialogHeader className="sticky top-0 z-10 space-y-3 border-b border-border bg-background px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2 text-base"><Sparkles className="h-4 w-4 text-primary" />Novo roteiro — assistente</DialogTitle>
          <DialogDescription className="sr-only">Preencha o briefing em três etapas para gerar o roteiro.</DialogDescription>
          <ol className="flex items-center gap-2 text-xs" aria-label="Etapas">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goTo(i as BriefingStep)}
                  aria-current={step === i ? "step" : undefined}
                  className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium", step === i ? "bg-primary text-primary-foreground" : i < step ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}
                >
                  {i < step ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>}{label}
                </button>
                {i < 2 && <span className="text-muted-foreground">→</span>}
              </li>
            ))}
          </ol>
        </DialogHeader>

        <div className="space-y-5 px-5 py-5">
          {step === 0 && (
            <>
              <h2 className="text-lg font-semibold">Quem viaja, quando e para onde?</h2>
              <div className="space-y-2">
                <ClientSelector value={b.client} onChange={(c) => update({ client: c })} />
                <button type="button" className="text-xs text-primary underline-offset-2 hover:underline" onClick={() => update({ client: null })}>
                  Continuar sem vincular cliente
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Counter label="Adultos" value={b.adults} min={1} onChange={(v) => update({ adults: v })} />
                <Counter label="Crianças" value={b.children.length} min={0} onChange={(v) =>
                  update({ children: v > b.children.length ? [...b.children, { age: null }] : b.children.slice(0, v) })} />
              </div>
              <FieldError msg={errors.adults} />
              {b.children.length > 0 && (
                <div className="space-y-2 rounded-xl bg-muted/40 p-3">
                  <p className="text-xs font-medium text-muted-foreground">Idade de cada criança na data da viagem</p>
                  <div className="flex flex-wrap gap-2">
                    {b.children.map((c, i) => (
                      <select
                        key={i}
                        aria-label={`Idade da criança ${i + 1}`}
                        className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
                        value={c.age === null ? "" : String(c.age)}
                        onChange={(e) => update({ children: b.children.map((x, idx) => (idx === i ? { age: e.target.value === "" ? null : Number(e.target.value) } : x)) })}
                      >
                        <option value="">Idade a definir</option>
                        {Array.from({ length: 18 }, (_, a) => <option key={a} value={a}>{a === 0 ? "Menos de 1 ano" : `${a} ${a === 1 ? "ano" : "anos"}`}</option>)}
                      </select>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label>Cidade de origem</Label>
                <PlacesAutocomplete value={b.origin} onChange={(v) => update({ origin: v })} onPlaceSelect={(p) => update({ origin: p.name })} placeType="city" placeholder="Ex: São Paulo, Brasil" fetchDetailsOnSelect={false} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="bw-start">Ida</Label><Input id="bw-start" type="date" value={b.startDate} onChange={(e) => update({ startDate: e.target.value })} /></div>
                <div className="space-y-1.5"><Label htmlFor="bw-end">Volta</Label><Input id="bw-end" type="date" min={b.startDate || undefined} value={b.endDate} onChange={(e) => update({ endDate: e.target.value })} /></div>
              </div>
              {total > 0 && <p className="text-xs text-muted-foreground">{total + 1} dias · {total} {total === 1 ? "noite" : "noites"}</p>}
              <FieldError msg={errors.dates} />

              <div className="space-y-3">
                <Label>{b.stages.length > 1 ? "Etapas da rota" : "Destino"}</Label>
                {b.stages.map((s, i) => (
                  <div key={i} className={cn("space-y-2", b.stages.length > 1 && "rounded-xl border border-border p-3")}>
                    {b.stages.length > 1 && i > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-muted-foreground">Transporte desde {b.stages[i - 1].city || "a etapa anterior"}:</span>
                        <select aria-label={`Transporte até a etapa ${i + 1}`} className="h-8 rounded-lg border border-input bg-background px-2" value={s.transportFromPrevious} onChange={(e) => updateStage(i, { transportFromPrevious: e.target.value as BriefingTransport })}>
                          {TRANSPORTS.map((t) => <option key={t} value={t}>{transportLabel(t)}</option>)}
                        </select>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {b.stages.length > 1 && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{i + 1}</span>}
                      <div className="min-w-0 flex-1">
                        <PlacesAutocomplete value={s.city} onChange={(v) => updateStage(i, { city: v })} onPlaceSelect={(p) => updateStage(i, { city: p.name })} placeType="city" placeholder="Ex: Nova York, EUA" fetchDetailsOnSelect={false} />
                      </div>
                      {b.stages.length > 1 && (
                        <>
                          <Input type="number" min={0} aria-label={`Noites em ${s.city || `etapa ${i + 1}`}`} className="w-20" value={s.nights} onChange={(e) => updateStage(i, { nights: Math.max(0, Number(e.target.value) || 0) })} />
                          <span className="text-xs text-muted-foreground">noites</span>
                          <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Mover para cima" disabled={i === 0} onClick={() => moveStage(i, -1)}><ArrowUp className="h-4 w-4" /></Button>
                          <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Mover para baixo" disabled={i === b.stages.length - 1} onClick={() => moveStage(i, 1)}><ArrowDown className="h-4 w-4" /></Button>
                          <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Remover cidade" onClick={() => update({ stages: b.stages.filter((_, idx) => idx !== i) })}><Trash2 className="h-4 w-4" /></Button>
                        </>
                      )}
                    </div>
                    <FieldError msg={errors[`stage-${i}`]} />
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addStage}><Plus className="h-4 w-4" />Adicionar cidade</Button>
                {b.stages.length > 1 && total > 0 && balance !== 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span>{nightsBalanceMessage(balance)} (período de {total} noites).</span>
                    {b.stages[b.stages.length - 1].nights + balance >= 0 && (
                      <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => updateStage(b.stages.length - 1, { nights: b.stages[b.stages.length - 1].nights + balance })}>
                        Ajustar na última cidade
                      </Button>
                    )}
                  </div>
                )}
                <FieldError msg={errors.nights} />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="text-lg font-semibold">Como o cliente quer viver essa viagem?</h2>
              <div className="space-y-1.5">
                <Label htmlFor="bw-include" className="text-sm font-semibold">O que precisa entrar?</Label>
                <Textarea id="bw-include" rows={3} maxLength={1500} placeholder="Ex: Queremos muito ver um jogo da NBA. Já temos ingressos para um musical na sexta às 20h." value={b.mustInclude} onChange={(e) => update({ mustInclude: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bw-avoid" className="text-sm font-semibold">O que devemos evitar?</Label>
                <Textarea id="bw-avoid" rows={2} maxLength={1500} placeholder="Ex: Caminhadas longas e passeios cedo no dia seguinte ao show." value={b.avoid} onChange={(e) => update({ avoid: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bw-essential">Pedido indispensável (opcional)</Label>
                <Input id="bw-essential" maxLength={300} placeholder="Ex: Assistir a um jogo da NBA" value={b.essentialRequest} onChange={(e) => update({ essentialRequest: e.target.value })} />
                <p className="text-xs text-muted-foreground">Um desejo prioritário que ainda não está reservado.</p>
              </div>
              <div className="space-y-2">
                <Label>Compromissos já confirmados</Label>
                {b.commitments.map((c, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <Input className="min-w-[12rem] flex-1" aria-label={`Compromisso ${i + 1}`} placeholder="Ex: Musical já comprado" value={c.description} onChange={(e) => update({ commitments: b.commitments.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)) })} />
                    <Input type="date" aria-label={`Data do compromisso ${i + 1}`} className="w-40" min={b.startDate || undefined} max={b.endDate || undefined} value={c.date ?? ""} onChange={(e) => update({ commitments: b.commitments.map((x, idx) => (idx === i ? { ...x, date: e.target.value || undefined } : x)) })} />
                    <Input type="time" aria-label={`Horário do compromisso ${i + 1}`} className="w-28" value={c.time ?? ""} onChange={(e) => update({ commitments: b.commitments.map((x, idx) => (idx === i ? { ...x, time: e.target.value || undefined } : x)) })} />
                    <Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Remover compromisso" onClick={() => update({ commitments: b.commitments.filter((_, idx) => idx !== i) })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                <Button type="button" size="sm" variant="outline" onClick={() => update({ commitments: [...b.commitments, { description: "" }] })}><Plus className="h-4 w-4" />Adicionar compromisso</Button>
              </div>
              <div className="space-y-2">
                <Label>Ritmo</Label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {PACE_OPTIONS.map((o) => <Chip key={o.value} active={b.pace === o.value} hint={o.hint} onClick={() => update({ pace: o.value })}>{o.label}</Chip>)}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Investimento</Label>
                <div className="flex flex-wrap gap-2">
                  {INVESTMENT_OPTIONS.map((o) => <Chip key={o.value} active={b.investment.level === o.value} onClick={() => update({ investment: { ...b.investment, level: o.value } })}>{o.label}</Chip>)}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input type="number" min={0} aria-label="Valor do orçamento" placeholder="Valor (opcional)" className="w-36" value={b.investment.amount ?? ""} onChange={(e) => update({ investment: { ...b.investment, amount: e.target.value ? Number(e.target.value) : undefined } })} />
                  {b.investment.amount ? (
                    <>
                      <select aria-label="Moeda" className="h-10 rounded-lg border border-input bg-background px-2 text-sm" value={b.investment.currency ?? "BRL"} onChange={(e) => update({ investment: { ...b.investment, currency: e.target.value as "BRL" } })}>
                        <option value="BRL">R$</option><option value="USD">US$</option><option value="EUR">€</option>
                      </select>
                      <select aria-label="Valor por" className="h-10 rounded-lg border border-input bg-background px-2 text-sm" value={b.investment.per ?? "grupo"} onChange={(e) => update({ investment: { ...b.investment, per: e.target.value as "grupo" } })}>
                        <option value="grupo">pelo grupo</option><option value="pessoa">por pessoa</option>
                      </select>
                      <Input aria-label="O que o valor cobre" placeholder="Cobre o quê? Ex: passeios e ingressos" className="min-w-[12rem] flex-1" value={b.investment.covers ?? ""} onChange={(e) => update({ investment: { ...b.investment, covers: e.target.value } })} />
                    </>
                  ) : null}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Interesses</Label>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((o) => {
                    const active = b.interests.includes(o.value);
                    return <Chip key={o.value} active={active} onClick={() => update({ interests: active ? b.interests.filter((x) => x !== o.value) : [...b.interests, o.value] })}>{o.label}</Chip>;
                  })}
                </div>
                {b.interests.includes("outro") && <Input aria-label="Outro interesse" placeholder="Qual?" value={b.otherInterest ?? ""} onChange={(e) => update({ otherInterest: e.target.value })} />}
              </div>
              <div className="rounded-xl border border-border">
                <button type="button" aria-expanded={showDetails} className="w-full px-3 py-2 text-left text-sm font-medium" onClick={() => setShowDetails((v) => !v)}>
                  {showDetails ? "−" : "+"} Detalhes opcionais
                </button>
                {showDetails && (
                  <div className="grid gap-2 px-3 pb-3">
                    <Input aria-label="Ocasião da viagem" placeholder="Ocasião (aniversário, lua de mel...)" value={b.details.occasion ?? ""} onChange={(e) => update({ details: { ...b.details, occasion: e.target.value } })} />
                    <Input aria-label="Acessibilidade" placeholder="Necessidades de acessibilidade" value={b.details.accessibility ?? ""} onChange={(e) => update({ details: { ...b.details, accessibility: e.target.value } })} />
                    <Input aria-label="Pausas" placeholder="Pausas (ex: descanso à tarde para a criança)" value={b.details.breaks ?? ""} onChange={(e) => update({ details: { ...b.details, breaks: e.target.value } })} />
                    <Textarea aria-label="Observações por viajante" rows={2} placeholder="Observações por viajante" value={b.details.notes ?? ""} onChange={(e) => update({ details: { ...b.details, notes: e.target.value } })} />
                  </div>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-lg font-semibold">O que já está definido?</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <JourneyField title="Chegada" value={b.arrival} onChange={(j) => update({ arrival: j })} error={errors.arrival} />
                <JourneyField title="Retorno" value={b.departure} onChange={(j) => update({ departure: j })} error={errors.departure} />
              </div>
              <div className="space-y-3">
                <Label>Hospedagem por cidade</Label>
                {b.stages.map((s, i) => (
                  <div key={i} className="space-y-2 rounded-xl border border-border p-3">
                    <p className="text-sm font-semibold">{s.city}</p>
                    <div className="flex flex-wrap gap-2">
                      {([["definido", "Hotel já definido"], ["sugestoes", "Quero sugestões de hospedagem"], ["a_definir", "Ainda a definir"]] as [LodgingMode, string][]).map(([m, l]) => (
                        <Chip key={m} active={s.lodging.mode === m} onClick={() => updateStage(i, { lodging: { ...s.lodging, mode: m } })}>{l}</Chip>
                      ))}
                    </div>
                    {s.lodging.mode === "definido" && <Input aria-label={`Hotel em ${s.city}`} placeholder="Nome ou endereço do hotel" value={s.lodging.hotel ?? ""} onChange={(e) => updateStage(i, { lodging: { ...s.lodging, hotel: e.target.value } })} />}
                    {i > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>Chegada de {b.stages[i - 1].city} por {transportLabel(s.transportFromPrevious).toLowerCase()} — horário (opcional):</span>
                        <Input type="time" aria-label={`Horário do deslocamento até ${s.city}`} className="h-8 w-28" value={s.transferTime ?? ""} onChange={(e) => updateStage(i, { transferTime: e.target.value || undefined })} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="space-y-2 rounded-xl bg-muted/50 p-4 text-sm" data-testid="briefing-summary">
                <p className="font-semibold">Resumo</p>
                <p><button type="button" className="text-primary hover:underline" onClick={() => goTo(0)}>Editar</button> · {b.adults} adulto(s){b.children.length ? `, ${b.children.length} criança(s)` : ""} · {b.stages.map((s) => (b.stages.length > 1 ? `${s.city} (${s.nights}n)` : s.city)).join(" → ")}</p>
                <p><button type="button" className="text-primary hover:underline" onClick={() => goTo(1)}>Editar</button> · Ritmo {PACE_OPTIONS.find((o) => o.value === b.pace)?.label.toLowerCase()}{b.essentialRequest ? ` · Indispensável: ${b.essentialRequest}` : ""}</p>
                {b.commitments.filter((c) => c.description).length > 0 && <p>Compromissos: {b.commitments.filter((c) => c.description).map((c) => `${c.description}${c.time ? ` às ${c.time}` : ""}`).join("; ")}</p>}
                {notes.length > 0 && <ul className="list-disc space-y-1 pl-5 text-muted-foreground">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
              </div>
            </>
          )}
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-border bg-background px-5 py-3">
          <Button type="button" variant="ghost" disabled={step === 0 || isLoading} onClick={() => goTo((step - 1) as BriefingStep)}>Voltar</Button>
          {step === 0 && <Button type="button" onClick={() => goTo(1)}>Continuar para preferências</Button>}
          {step === 1 && <Button type="button" onClick={() => goTo(2)}>Continuar para logística</Button>}
          {step === 2 && <Button type="button" disabled={isLoading} onClick={submit}><Sparkles className="h-4 w-4" />{isLoading ? "Gerando…" : "Gerar roteiro"}</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
