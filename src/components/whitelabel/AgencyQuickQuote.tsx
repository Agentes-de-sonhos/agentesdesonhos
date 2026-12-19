import { usesStandardBriefingRequest } from "@/lib/briefingFirstFold";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plane, BedDouble, Car, Bus, Ticket, ShieldCheck, Ship, Compass, ArrowRight,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AgencyQuoteJourney } from "@/components/whitelabel/AgencyQuoteJourney";
import { RouteLegsEditor } from "@/components/whitelabel/RouteLegsEditor";
import { isMundoSeoHost } from "@/lib/mundoSeo";
import { useIsMobile } from "@/hooks/use-mobile";
import { isJeOfficialHost, JE_REVIEW_HOST } from "@/lib/jeViagensReview";
import { ServiceInitialFields } from "@/components/whitelabel/ServiceInitialFields";
import { isEditorialTheme } from "@/lib/agencySiteTheme";
import { initialGridClass } from "@/lib/agencyInitialGrid";
import {
  REQUEST_SERVICES, primaryRequestServices, initialBlockFields, initialServiceValues, isMultiRoute, periodMode, serviceByKey,
  validateQuickStep,
  type ServiceValues,
} from "@/lib/agencySiteRequests";
import {
  emptyRouteLegs, formatChildAges, serializeRoute, syncChildAges, validateChildAges, validateRouteLegs,
  type RouteLeg,
} from "@/lib/agencyQuoteJourney";

const ICONS: Record<string, typeof Plane> = {
  aereo: Plane,
  hospedagem: BedDouble,
  carro: Car,
  transfer: Bus,
  ingressos: Ticket,
  seguro: ShieldCheck,
  cruzeiros: Ship,
  pacotes: Compass,
};

export interface AgencyQuickQuoteProps {
  hostname: string;
  agencyName: string;
  /** Service pre-selected from the outside (campaign/section CTAs). */
  service: string;
  onServiceChange: (key: string) => void;
  /** Opens the full Central de Solicitações immediately (external CTA). */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  copy?: {
    title?: string;
    support?: string;
    notice?: string;
    submitLabel?: string;
    titlePlacement?: "inside-card" | "above-card";
  };
}

/**
 * Cartão compacto "Cotação rápida" da home: rail horizontal de serviços mais os
 * campos essenciais do serviço escolhido. O aéreo usa um único calendário de
 * período (ou data única em "Somente ida") e um editor estruturado de destinos
 * em "Multidestinos". O CTA abre a jornada contextual (`AgencyQuoteJourney`),
 * que herda tudo o que foi digitado aqui e faz o envio.
 */
export function AgencyQuickQuote({
  hostname,
  agencyName,
  service: activeKey,
  onServiceChange,
  open,
  onOpenChange,
  copy,
}: AgencyQuickQuoteProps) {
  const service = useMemo(() => serviceByKey(activeKey, hostname), [activeKey, hostname]);
  const standardBriefingRequest = usesStandardBriefingRequest(hostname);
  const editorial = isEditorialTheme(hostname);
  const mobile = useIsMobile();
  const je = isJeOfficialHost(hostname) || hostname === JE_REVIEW_HOST;
  const compactLabels = isMundoSeoHost(hostname) || (je && mobile);
  const railWrapRef = useRef<HTMLDivElement | null>(null);
  const [quickErrors, setQuickErrors] = useState<Record<string, string>>({});
  /** Revela os demais campos assim que a pessoa interage com o formulário. */
  const [revealed, setRevealed] = useState(false);
  // Microtransição: só entre a validação da primeira etapa e a 1ª abertura do modal.
  const [legsByService, setLegsByService] = useState<Record<string, RouteLeg[]>>({});
  const [agesByService, setAgesByService] = useState<Record<string, string[]>>({});

  const [valuesByService, setValuesByService] = useState<Record<string, ServiceValues>>(() => {
    const initial: Record<string, ServiceValues> = {};
    for (const item of REQUEST_SERVICES) initial[item.key] = initialServiceValues(item);
    return initial;
  });
  const values = valuesByService[service.key] ?? initialServiceValues(service);
  const isAereo = service.key === "aereo";
  const multi = isMultiRoute(service, values);
  const legs = legsByService[service.key] ?? emptyRouteLegs();
  const childCount = Math.max(0, Math.min(12, Number(String(values.criancas ?? "0")) || 0));
  const ages = syncChildAges(agesByService[service.key] ?? [], childCount);

  // No aéreo multidestinos, destino e datas saem do editor estruturado de rota.
  const hiddenFields = useMemo(
    () => (isAereo && multi ? ["destino", "data_ida", "data_volta"] : []),
    [isAereo, multi],
  );
  const fields = useMemo(
    () => initialBlockFields(service).filter((f) => !hiddenFields.includes(f.name)),
    [service, hiddenFields],
  );

  // Rail horizontal das categorias (preset editorial): linha única, sem barra
  // de rolagem visível e setas discretas quando os rótulos não couberem.
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railOverflow, setRailOverflow] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const syncRail = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setRailOverflow(el.scrollWidth - el.clientWidth > 4);
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    // Vale para todos os temas: as setas discretas aparecem sempre que a
    // trilha de serviços não couber na largura disponível (inclusive celular).
    syncRail();
    window.addEventListener("resize", syncRail);
    return () => window.removeEventListener("resize", syncRail);
  }, [service.key, syncRail]);

  const scrollRail = useCallback((direction: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: reduced ? "auto" : "smooth",
    });
  }, []);

  const setValue = useCallback(
    (name: string, value: string) => {
      setValuesByService((prev) => {
        const next: ServiceValues = { ...prev[service.key], [name]: value };
        // "Somente ida" (aéreo/transfer) descarta a data final do período.
        if (service.period && periodMode(service, next) === "single") next[service.period.end] = "";
        return { ...prev, [service.key]: next };
      });
      if (name === "criancas") {
        const count = Math.max(0, Math.min(12, Number(value) || 0));
        setAgesByService((prev) => ({ ...prev, [service.key]: syncChildAges(prev[service.key] ?? [], count) }));
      }
      setQuickErrors((prev) => (prev[name] ? { ...prev, [name]: "" } : prev));
      setRevealed(true);
    },
    [service],
  );

  const setDates = useCallback(
    (next: { start: string; end: string }) => {
      const period = service.period;
      if (!period) return;
      setValuesByService((prev) => ({
        ...prev,
        [service.key]: { ...prev[service.key], [period.start]: next.start, [period.end]: next.end },
      }));
      setQuickErrors((prev) => ({ ...prev, [period.start]: "", [period.end]: "", periodo: "" }));
      setRevealed(true);
    },
    [service],
  );

  /** Idade de cada criança: mantida por serviço e serializada no payload. */
  const setAge = useCallback(
    (index: number, value: string) => {
      setAgesByService((prev) => {
        const current = syncChildAges(prev[service.key] ?? [], Math.max(index + 1, (prev[service.key] ?? []).length));
        current[index] = value;
        setValuesByService((values) => ({
          ...values,
          [service.key]: { ...values[service.key], idades_criancas: formatChildAges(current) },
        }));
        return { ...prev, [service.key]: current };
      });
      setQuickErrors((prev) => {
        if (!prev[`child_age_${index}`]) return prev;
        const next = { ...prev };
        delete next[`child_age_${index}`];
        return next;
      });
    },
    [service.key],
  );

  /** Rota estruturada: mantém `rota_multidestinos` serializado por compatibilidade. */
  const setLegs = useCallback(
    (next: RouteLeg[]) => {
      setLegsByService((prev) => ({ ...prev, [service.key]: next }));
      setValuesByService((prev) => ({
        ...prev,
        [service.key]: {
          ...prev[service.key],
          rota_multidestinos: serializeRoute(String(prev[service.key]?.origem ?? ""), next),
        },
      }));
      setQuickErrors({});
    },
    [service.key],
  );

  /** Abre a jornada única já com o contexto digitado aqui. */
  const startJourney = useCallback(() => {
    const found = validateQuickStep(service, values);
    const visible = new Set(fields.map((f) => f.name));
    const relevant: Record<string, string> = {};
    for (const [name, message] of Object.entries(found)) {
      if (visible.has(name)) relevant[name] = message;
    }

    if (isAereo && multi) {
      const routeErrors = validateRouteLegs(String(values.origem ?? ""), legs);
      Object.assign(relevant, routeErrors);
    } else if (service.period) {
      // O período é um campo só: o erro aparece uma única vez, abaixo dele.
      const { start, end } = service.period;
      delete relevant[start];
      delete relevant[end];
      if (found[start]) relevant.periodo = "Selecione a data inicial.";
      else if (found[end]) relevant.periodo = found[end];
    }

    // Idades das crianças são obrigatórias sempre que houver crianças.
    Object.assign(relevant, childCount > 0 ? validateChildAges(ages, childCount) : {});

    setQuickErrors(relevant);
    if (Object.keys(relevant).length) return;
    // Origem pode ter mudado depois das linhas: reserializa a rota antes de abrir.
    if (isAereo && multi) {
      setValuesByService((prev) => ({
        ...prev,
        [service.key]: {
          ...prev[service.key],
          rota_multidestinos: serializeRoute(String(prev[service.key]?.origem ?? ""), legs),
        },
      }));
    }
    // Sem intersticial informativo: o assistente funcional abre direto.
    onOpenChange(true);
  }, [onOpenChange, service, values, fields, isAereo, multi, legs, ages, childCount]);

  return (
    <>
      <div
        ref={railWrapRef}
        className={
          editorial
            ? "rounded-xl border border-border/70 bg-card p-5 shadow-[0_14px_40px_-28px_hsl(220_12%_10%/0.3)] md:p-7"
            : "rounded-[18px] border border-border/60 bg-card/95 p-4 shadow-2xl backdrop-blur supports-[backdrop-filter]:bg-card/90 md:p-6"
        }
      >
        {copy?.titlePlacement !== "above-card" && (copy?.title || copy?.support) && (
          <div className="mb-5 border-b border-border/70 pb-5">
            {copy.title && <h2 className="text-xl font-bold text-foreground md:text-2xl">{copy.title}</h2>}
            {copy.support && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{copy.support}</p>}
          </div>
        )}
        <div className="relative flex items-start gap-1">
          {railOverflow && (
            <button
              type="button"
              aria-label="Categorias anteriores"
              onClick={() => scrollRail(-1)}
              disabled={atStart}
              className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/70 text-foreground/70 transition-colors hover:border-primary hover:text-primary disabled:opacity-30 disabled:hover:border-border disabled:hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-9 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <div
            ref={railRef}
            onScroll={syncRail}
            role="tablist"
            aria-label="Serviços para cotação"
            className={
              editorial
                ? "wl-rail flex min-w-0 flex-1 flex-nowrap snap-x snap-mandatory gap-1.5 overflow-x-auto px-1 pb-4"
                : "wl-rail -mx-1 flex min-w-0 flex-1 flex-nowrap snap-x gap-1 overflow-x-auto px-1 pb-3"
            }
          >
            {primaryRequestServices(hostname).map((item) => {
              const Icon = ICONS[item.key] ?? Compass;
              const selected = item.key === service.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onServiceChange(item.key)}
                  className={
                    editorial
                      ? `flex h-[46px] shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                          selected
                            ? "wl-qq-tab-active border-primary bg-primary text-primary-foreground [&_svg]:text-primary-foreground hover:text-primary-foreground focus-visible:text-primary-foreground"
                            : "wl-qq-tab-idle border-transparent text-foreground/70 hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                        }`
                      : `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                          selected
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`
                  }
                >
                  <Icon className={editorial ? "h-[18px] w-[18px] shrink-0" : "h-4 w-4"} aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
          {railOverflow && (
            <button
              type="button"
              aria-label="Próximas categorias"
              onClick={() => scrollRail(1)}
              disabled={atEnd}
              className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/70 text-foreground/70 transition-colors hover:border-primary hover:text-primary disabled:opacity-30 disabled:hover:border-border disabled:hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-9 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          data-testid="wl-initial-grid"
          className={cn(
            // Celular/tablet: alinha pelo topo para que textos de ajuda (ex.: "Dias")
            // não empurrem o campo vizinho para baixo; desktop segue linha única.
            "grid border-t items-start lg:items-end",
            // Rótulos com a mesma altura reservada em todos os tamanhos: caixas
            // sempre alinhadas, mesmo quando um rótulo quebra em duas linhas.
            "[&_label]:flex [&_label]:min-h-[2.1rem] [&_label]:items-end [&_label]:justify-start [&_label]:gap-0.5",
            "lg:pb-5 lg:[&_label]:whitespace-nowrap",
            // Revelação progressiva (celular/tablet): só as 2 primeiras linhas até
            // a pessoa começar a preencher; o botão continua sempre visível.
            !revealed && "max-lg:[&>*:nth-child(n+5):not(button)]:hidden",
            editorial ? "gap-4 border-border/70 pt-5 lg:gap-3" : "gap-3 border-border/60 pt-4 lg:gap-2.5",
            initialGridClass(service.key),
          )}
        >
          <ServiceInitialFields
            service={service}
            values={values}
            ages={ages}
            errors={quickErrors}
            editorial={editorial}
            compactLabels={compactLabels}
            idPrefix="quick"
            onValue={setValue}
            onDates={setDates}
            onAgeChange={setAge}
            hidden={hiddenFields}
          />

          <Button
            size="lg"
            data-standard-briefing-request={standardBriefingRequest || undefined}
            className={cn(
              // No celular o botão ocupa a linha inteira das duas colunas.
              "col-span-2 w-full min-w-0 whitespace-nowrap px-4 lg:col-span-1",
              editorial
                ? "wl-qq-submit mt-2 h-12 rounded-lg bg-[hsl(var(--wl-ink))] text-[13px] font-semibold text-white hover:bg-[hsl(var(--wl-ink))]/90 md:mt-0"
                : "mt-1.5 h-11 rounded-xl md:mt-0",
            )}
            onClick={startJourney}
          >
            {standardBriefingRequest ? "Solicitar" : copy?.submitLabel ?? "Solicitar"} <ArrowRight className="ml-2 h-4 w-4 shrink-0" />
          </Button>
        </div>

        {isAereo && multi && (
          <RouteLegsEditor
            legs={legs}
            onChange={setLegs}
            errors={quickErrors}
            editorial={editorial}
            idPrefix="quick-rota"
            className="mt-4 border-t border-border/70 pt-4"
          />
        )}

        <p className={editorial ? "mt-4 text-[13px] leading-relaxed text-muted-foreground" : "mt-3 text-xs text-muted-foreground"}>
          {copy?.notice ?? "Cada orçamento é feito sob medida, considerando o seu perfil e preferências."}
        </p>
      </div>

      <AgencyQuoteJourney
        hostname={hostname}
        agencyName={agencyName}
        open={open}
        onOpenChange={onOpenChange}
        primaryService={service.key}
        quickValues={values}
        quickRoute={isAereo && multi ? legs : undefined}
        onEditQuickValues={() =>
          railWrapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
        }
      />
    </>
  );
}