import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, getClientIP, rateLimitResponse } from "../_shared/rate-limiter.ts";
import {
  validateString,
  validateEnum,
  validateNumber,
  validateStringArray,
  sanitizeText,
  detectPromptInjection,
  whitelistKeys,
  validationError,
} from "../_shared/input-validator.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALLOWED_TRIP_TYPES = ["casal", "familia", "familia_crianca_pequena", "familia_adolescentes", "grupo_amigos", "solo", "lua_de_mel", "melhor_idade", "corporativo"];
const ALLOWED_BUDGET_LEVELS = ["economico", "conforto", "luxo"];
const ALLOWED_INTERESTS = ["gastronomia", "vinhos", "cultura_historia", "religioso", "aventura", "natureza", "praia", "neve_esqui", "luxo", "compras", "vida_noturna", "parques_tematicos", "bem_estar_spa", "instagramaveis", "esportes"];
const ALLOWED_PACES = ["leve", "moderado", "intenso"];
const ALLOWED_BODY_KEYS = ["origin", "destination", "startDate", "endDate", "travelersCount", "adultsCount", "childrenCount", "tripType", "budgetLevel", "interests", "travelPace", "additionalPreferences", "outboundFlight", "returnFlight", "arrivalInfo", "departureInfo", "extraDestinations", "passengers", "briefing"];
const ALLOWED_PASSENGER_INTERESTS = ["gastronomia","cultura","historia","compras","natureza","praia","esportes","futebol","basquete","parques","vida_noturna","relaxamento","luxo","experiencias_locais","museus","fotografia","aventura","shows","vida_urbana"];
const ALLOWED_PASSENGER_NEEDS = ["mobilidade_reduzida","restricao_alimentar","intolerancia_alimentar","gestante","crianca_pequena","ritmo_leve","acessibilidade","evitar_caminhadas_longas"];
const PASSENGER_INTEREST_LABELS_PT: Record<string,string> = {
  gastronomia:"gastronomia", cultura:"cultura", historia:"história", compras:"compras",
  natureza:"natureza", praia:"praia", esportes:"esportes", futebol:"futebol",
  basquete:"basquete", parques:"parques", vida_noturna:"vida noturna",
  relaxamento:"relaxamento", luxo:"luxo", experiencias_locais:"experiências locais",
  museus:"museus", fotografia:"fotografia", aventura:"aventura", shows:"shows",
  vida_urbana:"vida urbana",
};
const PASSENGER_NEED_LABELS_PT: Record<string,string> = {
  mobilidade_reduzida:"mobilidade reduzida", restricao_alimentar:"restrição alimentar",
  intolerancia_alimentar:"intolerância alimentar", gestante:"gestante",
  crianca_pequena:"criança pequena", ritmo_leve:"ritmo leve",
  acessibilidade:"acessibilidade", evitar_caminhadas_longas:"evitar longas caminhadas",
};
const ALLOWED_DEST_KIND = ["principal", "secundario", "bate_volta", "conexao", "extensao"];
const ALLOWED_TRANSPORT = ["aviao", "carro", "trem", "onibus", "transfer", "cruzeiro", "outro"];
const DEST_KIND_LABELS: Record<string, string> = {
  principal: "destino principal / cidade base",
  secundario: "destino secundário",
  bate_volta: "bate-volta (sem pernoite — manter hospedagem na cidade base)",
  conexao: "conexão / pernoite curto",
  extensao: "extensão da viagem",
};
const TRANSPORT_LABELS: Record<string, string> = {
  aviao: "avião", carro: "carro", trem: "trem", onibus: "ônibus",
  transfer: "transfer privativo", cruzeiro: "cruzeiro", outro: "outro",
};
const ALLOWED_PREF_KEYS = ["dietaryRestrictions", "localOrTouristy", "exclusiveOrPopular", "mobilityLimitations", "serviceContext"];
const ALLOWED_FLIGHT_KEYS = ["period"];
const ALLOWED_FLIGHT_PERIODS = ["manha", "tarde", "noite"];
const ALLOWED_JOURNEY_KEYS = ["transport", "period"];
const ALLOWED_JOURNEY_PERIODS = ["madrugada", "manha", "tarde", "noite"];

const tripTypeLabels: Record<string, string> = {
  casal: "viagem de casal",
  familia: "viagem em família",
  familia_crianca_pequena: "viagem em família com crianças pequenas (até 5 anos)",
  familia_adolescentes: "viagem em família com adolescentes",
  grupo_amigos: "viagem em grupo de amigos",
  solo: "viagem solo",
  lua_de_mel: "lua de mel",
  melhor_idade: "viagem para melhor idade (60+)",
  corporativo: "viagem corporativa",
};

const budgetLabels: Record<string, string> = {
  economico: "econômico (hotéis 3 estrelas, restaurantes acessíveis)",
  conforto: "conforto (hotéis 4 estrelas, restaurantes de qualidade)",
  luxo: "luxo (hotéis 5 estrelas, experiências premium)",
};

const interestLabels: Record<string, string> = {
  gastronomia: "gastronomia e culinária local",
  vinhos: "vinhos e vinícolas",
  cultura_historia: "cultura, história e museus",
  religioso: "turismo religioso e espiritual",
  aventura: "aventura e esportes radicais",
  natureza: "natureza e ecoturismo",
  praia: "praia e relaxamento",
  neve_esqui: "neve e esqui",
  luxo: "experiências de luxo e premium",
  compras: "compras e shopping",
  vida_noturna: "vida noturna, bares e baladas",
  parques_tematicos: "parques temáticos e diversão",
  bem_estar_spa: "bem-estar, spa e relaxamento",
  instagramaveis: "lugares instagramáveis e fotogênicos",
  esportes: "esportes (estádios icônicos, jogos ao vivo, arenas, tours esportivos, museus do esporte)",
};

const paceLabels: Record<string, string> = {
  leve: "leve (poucas atividades por dia, bastante tempo livre para descansar)",
  moderado: "moderado (equilíbrio entre passeios e descanso)",
  intenso: "intenso (aproveitar ao máximo cada momento do dia)",
};

// ──────────────── BRIEFING ESTRUTURADO (assistente v1) ────────────────
type BriefStage = { city: string; nights: number; transport: string; transferTime?: string; lodgingMode: string; hotel?: string };
type BriefJourney = { mode: string; time?: string; period?: string; place?: string };
type Brief = {
  adults: number; childAges: (number | null)[]; stages: BriefStage[];
  mustInclude?: string; avoid?: string; essentialRequest?: string;
  commitments: { description: string; date?: string; time?: string }[];
  pace: string; investment: { level: string; amount?: number; currency?: string; per?: string; covers?: string };
  interests: string[]; otherInterest?: string;
  details: { occasion?: string; accessibility?: string; breaks?: string; notes?: string };
  arrival: BriefJourney; departure: BriefJourney;
};
const BRIEF_PACES = ["tranquilo", "equilibrado", "intenso"];
const BRIEF_INVEST = ["economico", "conforto", "premium", "a_definir"];
const BRIEF_INTERESTS = ["cultura", "natureza", "parques", "compras", "shows", "esportes", "gastronomia", "outro"];
const BRIEF_LODGING = ["definido", "sugestoes", "a_definir"];
const BRIEF_TIME_MODES = ["horario", "periodo", "a_definir"];
const BRIEF_PERIODS = ["manha", "tarde", "noite"];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function briefStr(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = sanitizeText(v).trim().slice(0, max);
  return t || undefined;
}

function parseBriefing(raw: unknown): { value?: Brief; error?: string } {
  if (raw === undefined || raw === null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) return { error: "Briefing inválido." };
  const r = raw as Record<string, any>;
  const texts: string[] = [];
  const s = (v: unknown, max: number) => { const t = briefStr(v, max); if (t) texts.push(t); return t; };
  const journey = (j: any): BriefJourney => {
    const mode = BRIEF_TIME_MODES.includes(j?.mode) ? j.mode : "a_definir";
    return {
      mode,
      time: mode === "horario" && typeof j?.time === "string" && TIME_RE.test(j.time) ? j.time : undefined,
      period: mode === "periodo" && BRIEF_PERIODS.includes(j?.period) ? j.period : undefined,
      place: s(j?.place, 120),
    };
  };
  const stages: BriefStage[] = (Array.isArray(r.stages) ? r.stages : []).slice(0, 8).map((st: any) => ({
    city: s(st?.city, 200) ?? "",
    nights: typeof st?.nights === "number" && st.nights >= 0 && st.nights <= 60 ? Math.floor(st.nights) : 0,
    transport: ALLOWED_TRANSPORT.includes(st?.transportFromPrevious) ? st.transportFromPrevious : "a_definir",
    transferTime: typeof st?.transferTime === "string" && TIME_RE.test(st.transferTime) ? st.transferTime : undefined,
    lodgingMode: BRIEF_LODGING.includes(st?.lodging?.mode) ? st.lodging.mode : "a_definir",
    hotel: s(st?.lodging?.hotel, 200),
  })).filter((st: BriefStage) => st.city);
  const inv = r.investment ?? {};
  const brief: Brief = {
    adults: typeof r.adults === "number" ? Math.min(50, Math.max(1, Math.floor(r.adults))) : 1,
    childAges: (Array.isArray(r.children) ? r.children : []).slice(0, 20).map((c: any) =>
      typeof c?.age === "number" && c.age >= 0 && c.age <= 17 ? Math.floor(c.age) : null),
    stages,
    mustInclude: s(r.mustInclude, 1500),
    avoid: s(r.avoid, 1500),
    essentialRequest: s(r.essentialRequest, 300),
    commitments: (Array.isArray(r.commitments) ? r.commitments : []).slice(0, 10).map((c: any) => ({
      description: s(c?.description, 300) ?? "",
      date: typeof c?.date === "string" && DATE_RE.test(c.date) ? c.date : undefined,
      time: typeof c?.time === "string" && TIME_RE.test(c.time) ? c.time : undefined,
    })).filter((c: any) => c.description),
    pace: BRIEF_PACES.includes(r.pace) ? r.pace : "equilibrado",
    investment: {
      level: BRIEF_INVEST.includes(inv.level) ? inv.level : "a_definir",
      amount: typeof inv.amount === "number" && inv.amount > 0 && inv.amount < 1e8 ? inv.amount : undefined,
      currency: ["BRL", "USD", "EUR"].includes(inv.currency) ? inv.currency : undefined,
      per: ["pessoa", "grupo"].includes(inv.per) ? inv.per : undefined,
      covers: s(inv.covers, 300),
    },
    interests: (Array.isArray(r.interests) ? r.interests : []).filter((i: unknown) => typeof i === "string" && BRIEF_INTERESTS.includes(i)).slice(0, 8),
    otherInterest: s(r.otherInterest, 200),
    details: {
      occasion: s(r.details?.occasion, 300),
      accessibility: s(r.details?.accessibility, 500),
      breaks: s(r.details?.breaks, 500),
      notes: s(r.details?.notes, 1000),
    },
    arrival: journey(r.arrival),
    departure: journey(r.departure),
  };
  if (texts.some((t) => detectPromptInjection(t))) return { error: "O briefing contém conteúdo não permitido." };
  return { value: brief };
}

const BRIEF_PACE_LBL: Record<string, string> = { tranquilo: "tranquilo (poucas atividades, tempo livre)", equilibrado: "equilibrado (passeios com pausas)", intenso: "intenso (aproveitar cada período)" };
const BRIEF_INVEST_LBL: Record<string, string> = { economico: "econômico", conforto: "conforto", premium: "premium", a_definir: "a definir" };
const BRIEF_INTEREST_LBL: Record<string, string> = { cultura: "cultura e museus", natureza: "natureza", parques: "parques", compras: "compras", shows: "shows e espetáculos", esportes: "esportes", gastronomia: "gastronomia", outro: "outro" };
const BRIEF_PERIOD_LBL: Record<string, string> = { manha: "manhã", tarde: "tarde", noite: "noite" };
const BRIEF_LODGING_LBL: Record<string, string> = { definido: "hotel definido", sugestoes: "quer sugestões de hospedagem", a_definir: "hospedagem a definir" };

function journeyText(j: BriefJourney): string {
  const place = j.place ? ` (${j.place})` : "";
  if (j.mode === "horario" && j.time) return `horário local ${j.time}${place}`;
  if (j.mode === "periodo" && j.period) return `período: ${BRIEF_PERIOD_LBL[j.period]}${place}`;
  return `A DEFINIR${place}`;
}

function buildBriefingText(b: Brief): string {
  const L: string[] = [];
  const kids = b.childAges.length
    ? ` e ${b.childAges.length} criança(s) (idades na viagem: ${b.childAges.map((a) => a === null ? "a definir" : `${a} anos`).join(", ")})`
    : "";
  L.push(`- Grupo: ${b.adults} adulto(s)${kids}`);
  if (b.stages.length) {
    L.push("- Rota (em ordem):");
    b.stages.forEach((st, i) => {
      const tr = i === 0 ? "" : ` — chegada por ${TRANSPORT_LABELS[st.transport] ?? "transporte a definir"}${st.transferTime ? ` às ${st.transferTime}` : ""}`;
      const hotel = st.lodgingMode === "definido" && st.hotel ? `hotel: ${st.hotel}` : BRIEF_LODGING_LBL[st.lodgingMode];
      L.push(`  ${i + 1}. ${st.city} — ${st.nights} noite(s)${tr} — ${hotel}`);
    });
  }
  L.push(`- Chegada ao destino: ${journeyText(b.arrival)}`);
  L.push(`- Retorno: ${journeyText(b.departure)}`);
  L.push(`- Ritmo: ${BRIEF_PACE_LBL[b.pace]}`);
  let inv = `- Investimento: ${BRIEF_INVEST_LBL[b.investment.level]}`;
  if (b.investment.amount) inv += ` — ${b.investment.currency ?? "BRL"} ${b.investment.amount} ${b.investment.per === "pessoa" ? "por pessoa" : "pelo grupo"}${b.investment.covers ? ` (cobre: ${b.investment.covers})` : ""}`;
  L.push(inv);
  if (b.interests.length) L.push(`- Interesses: ${b.interests.map((i) => BRIEF_INTEREST_LBL[i]).join(", ")}${b.otherInterest ? ` (outro: ${b.otherInterest})` : ""}`);
  if (b.commitments.length) {
    L.push("- COMPROMISSOS JÁ CONFIRMADOS (reservados, horário fixo — não mover):");
    b.commitments.forEach((c) => L.push(`  • ${c.description}${c.date ? ` — ${c.date}` : ""}${c.time ? ` às ${c.time}` : ""}`));
  }
  if (b.essentialRequest) L.push(`- PEDIDO INDISPENSÁVEL (desejo prioritário, ainda NÃO reservado): "${b.essentialRequest}"`);
  if (b.mustInclude) L.push(`- O que precisa entrar (palavras do cliente, desejos): "${b.mustInclude}"`);
  if (b.avoid) L.push(`- O que devemos evitar (palavras do cliente, restrições): "${b.avoid}"`);
  const d = b.details;
  if (d.occasion) L.push(`- Ocasião: ${d.occasion}`);
  if (d.accessibility) L.push(`- Acessibilidade (contexto interno, não citar no texto): ${d.accessibility}`);
  if (d.breaks) L.push(`- Pausas desejadas: ${d.breaks}`);
  if (d.notes) L.push(`- Observações: ${d.notes}`);
  return `\n\nBRIEFING DO CLIENTE (estruturado pelo agente — é a fonte principal de decisão):\n${L.join("\n")}`;
}

const BRIEFING_PLANNING_RULES = `

MOTOR DE PLANEJAMENTO (briefing estruturado — estas regras PREVALECEM sobre regras gerais acima em caso de conflito):
1. ORDEM DE PRIORIDADE: fixe primeiro os compromissos confirmados no dia/horário informados; depois respeite o que evitar e as restrições; depois o pedido indispensável; por fim as preferências. Distinga "quero fazer" (desejo) de "já está reservado" (compromisso). Se houver conflito, diga na descrição qual pedido precisa de ajuste.
2. DIA QUE CABE NA PRÁTICA: antes de cada dia, considere a cidade onde o viajante estará, o tempo realmente disponível, os compromissos e o perfil do grupo. Escolha UMA experiência principal (âncora) e encaixe atividades próximas conforme o ritmo. Reserve tempo para deslocamentos, refeições, filas e descanso. Dias de chegada, retorno ou troca de cidade têm só uma atividade leve ou período livre. Antes de um compromisso noturno, a tarde deve ser leve e próxima do local.
3. PERÍODO LIVRE É VÁLIDO: o formato exige manhã, tarde e noite, mas qualquer período pode ser "Tempo livre", "Descanso no hotel" ou "Noite livre" com uma sugestão leve opcional na descrição. Use isso para ritmo tranquilo, crianças pequenas, pausas pedidas, chegada tarde e dia seguinte a show.
4. GEOGRAFIA: agrupe atrações por bairro/região. Com hotel definido, considere saída e retorno à hospedagem. Com hospedagem a definir, organize por regiões usando pontos de referência da própria cidade. Cada etapa da rota usa sua própria situação de hospedagem; no dia de transferência, considere o deslocamento.
5. GASTRONOMIA COM O PESO ESCOLHIDO: só trate refeição como atividade principal quando gastronomia estiver entre os interesses. Caso contrário, refeições aparecem como pausa conveniente perto do passeio, dentro da descrição — não preencha todas as tardes/noites com restaurantes. Com gastronomia prioritária, um mercado, aula de culinária ou jantar especial pode ser a âncora.
6. NOITES CONFORME O PERFIL: shows, mirantes, esportes e passeios noturnos quando combinam com o grupo; noite livre é boa escolha para quem chega tarde, viaja com crianças ou prefere ritmo tranquilo.
7. INCERTEZAS: nunca apresente sessões, partidas, preços, disponibilidade ou horários variáveis como confirmados. Use indicações específicas como "partida a confirmar para a data" ou "sessão a confirmar". Um desejo de assistir a um jogo exige verificar se há partida compatível — não invente adversário nem horário. Com idade de criança a definir, deixe condicionais as atividades com restrição etária. Com chegada a definir, o primeiro dia fica flexível.
8. VOZ DE CONSULTOR: explique brevemente na descrição o benefício da escolha para ESTE cliente, sustentado pelo briefing (ex.: "Deixamos a tarde perto do teatro para vocês jantarem com calma antes do musical."). Linguagem natural, sem exageros.`;

serve(async (req) => {
  const traceId = crypto.randomUUID().slice(0, 8);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const clientIP = getClientIP(req);
  const rateCheck = await checkRateLimit(clientIP, 'generate-itinerary', 10, 60);
  if (!rateCheck.allowed) {
    return rateLimitResponse(corsHeaders, rateCheck.retryAfterMs);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Token inválido ou expirado." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = userData.user.id;

    const { data: hasAccess, error: accessError } = await supabase.rpc("has_feature_access", {
      _user_id: userId, _feature: "itinerary",
    });
    if (accessError) {
      console.error("has_feature_access error:", accessError.message);
      return new Response(JSON.stringify({ error: "Erro ao validar acesso ao recurso." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!hasAccess) {
      return new Response(JSON.stringify({ error: "Seu plano atual não inclui a criação de roteiros.", upgrade_required: true }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Detecta o plano para aplicar limites adequados (Start = 2/dia via daily_feature_usage)
    const { data: userPlan } = await supabase.rpc("get_user_plan", { _user_id: userId });
    const isStart = userPlan === "start";

    if (isStart) {
      // Limite diário de 2 roteiros para o plano Start (BRT)
      const now = new Date();
      const brt = new Date(now.getTime() - 3 * 60 * 60 * 1000);
      const today = brt.toISOString().split("T")[0];

      const { data: usageRow } = await supabase
        .from("daily_feature_usage")
        .select("usage_count")
        .eq("user_id", userId)
        .eq("feature", "itinerary")
        .eq("usage_date", today)
        .maybeSingle();

      const usageCount = usageRow?.usage_count ?? 0;
      if (usageCount >= 2) {
        return new Response(JSON.stringify({
          error: "Limite diário de 2 roteiros por IA atingido. Tente novamente amanhã ou faça upgrade.",
          daily_limit_exceeded: true,
        }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      const { data: canUse } = await supabase.rpc("check_ai_usage", { _user_id: userId });
      if (!canUse) {
        return new Response(JSON.stringify({ error: "Cota mensal de IA esgotada.", quota_exceeded: true }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // --- INPUT VALIDATION ---
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return validationError("Corpo da requisição inválido.", corsHeaders);
    }

    if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
      return validationError("Corpo da requisição inválido.", corsHeaders);
    }

    // Whitelist fields
    const body = whitelistKeys<Record<string, unknown>>(rawBody, ALLOWED_BODY_KEYS);

    // Validate destination (1-200 chars, injection check)
    const destCheck = validateString(body.destination, "Destino", 1, 200);
    if (!destCheck.valid) return validationError(destCheck.error, corsHeaders);
    const destination = destCheck.value;

    // Validate origin (optional)
    let origin: string | undefined;
    if (body.origin !== undefined && body.origin !== null && body.origin !== "") {
      const oCheck = validateString(body.origin, "Origem", 1, 200);
      if (!oCheck.valid) return validationError(oCheck.error, corsHeaders);
      origin = oCheck.value;
    }

    // Validate dates
    if (typeof body.startDate !== "string" || typeof body.endDate !== "string") {
      return validationError("Datas de início e fim são obrigatórias.", corsHeaders);
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(body.startDate as string) || !dateRegex.test(body.endDate as string)) {
      return validationError("Formato de data inválido. Use AAAA-MM-DD.", corsHeaders);
    }
    const startDate = body.startDate as string;
    const endDate = body.endDate as string;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return validationError("Datas inválidas.", corsHeaders);
    }
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (days < 1 || days > 30) {
      return validationError("Duração da viagem deve ser entre 1 e 30 dias.", corsHeaders);
    }

    // Validate travelersCount
    const tcCheck = validateNumber(body.travelersCount, "Número de viajantes", 1, 50);
    if (!tcCheck.valid) return validationError(tcCheck.error, corsHeaders);
    const travelersCount = tcCheck.value;

    // Validate adults/children (optional)
    let adultsCount: number | undefined;
    let childrenCount: number | undefined;
    if (body.adultsCount !== undefined) {
      const aCheck = validateNumber(body.adultsCount, "Adultos", 1, 50);
      if (!aCheck.valid) return validationError(aCheck.error, corsHeaders);
      adultsCount = aCheck.value;
    }
    if (body.childrenCount !== undefined) {
      const cCheck = validateNumber(body.childrenCount, "Crianças", 0, 50);
      if (!cCheck.valid) return validationError(cCheck.error, corsHeaders);
      childrenCount = cCheck.value;
    }

    // Validate tripType
    const ttCheck = validateEnum(body.tripType, "Tipo de viagem", ALLOWED_TRIP_TYPES);
    if (!ttCheck.valid) return validationError(ttCheck.error, corsHeaders);
    const tripType = ttCheck.value;

    // Validate budgetLevel
    const blCheck = validateEnum(body.budgetLevel, "Nível de orçamento", ALLOWED_BUDGET_LEVELS);
    if (!blCheck.valid) return validationError(blCheck.error, corsHeaders);
    const budgetLevel = blCheck.value;

    // Validate interests (optional array)
    let interests: string[] = [];
    if (body.interests !== undefined) {
      const intCheck = validateStringArray(body.interests, "Interesses", ALLOWED_INTERESTS, 14);
      if (!intCheck.valid) return validationError(intCheck.error, corsHeaders);
      interests = intCheck.value;
    }

    // Validate travelPace (optional)
    let travelPace: string | undefined;
    if (body.travelPace !== undefined) {
      const paceCheck = validateEnum(body.travelPace, "Ritmo de viagem", ALLOWED_PACES);
      if (!paceCheck.valid) return validationError(paceCheck.error, corsHeaders);
      travelPace = paceCheck.value;
    }

    // Validate additionalPreferences (optional, whitelist + sanitize)
    const rawPrefs = whitelistKeys<Record<string, unknown>>(body.additionalPreferences, ALLOWED_PREF_KEYS);
    const prefs: Record<string, string | undefined> = {};
    if (rawPrefs.dietaryRestrictions) {
      const drCheck = validateString(rawPrefs.dietaryRestrictions, "Restrições alimentares", 0, 300);
      if (!drCheck.valid) return validationError(drCheck.error, corsHeaders);
      prefs.dietaryRestrictions = drCheck.value;
    }
    if (rawPrefs.localOrTouristy) {
      const ltCheck = validateEnum(rawPrefs.localOrTouristy, "Preferência local/turístico", ["local", "touristy", "mix"]);
      if (!ltCheck.valid) return validationError(ltCheck.error, corsHeaders);
      prefs.localOrTouristy = ltCheck.value;
    }
    if (rawPrefs.exclusiveOrPopular) {
      const epCheck = validateEnum(rawPrefs.exclusiveOrPopular, "Preferência exclusivo/popular", ["exclusive", "popular", "mix"]);
      if (!epCheck.valid) return validationError(epCheck.error, corsHeaders);
      prefs.exclusiveOrPopular = epCheck.value;
    }
    if (rawPrefs.mobilityLimitations) {
      const mlCheck = validateString(rawPrefs.mobilityLimitations, "Limitações de mobilidade", 0, 500);
      if (!mlCheck.valid) return validationError(mlCheck.error, corsHeaders);
      prefs.mobilityLimitations = mlCheck.value;
    }
    if (rawPrefs.serviceContext) {
      const scCheck = validateString(rawPrefs.serviceContext, "Contexto de serviços", 0, 5000);
      if (!scCheck.valid) return validationError(scCheck.error, corsHeaders);
      prefs.serviceContext = scCheck.value;
    }

    // Validate flight info (optional, period only)
    function validateFlightPeriod(raw: unknown): string | undefined {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
      const f = whitelistKeys<Record<string, unknown>>(raw, ALLOWED_FLIGHT_KEYS);
      if (typeof f.period === "string" && ALLOWED_FLIGHT_PERIODS.includes(f.period)) {
        return f.period;
      }
      return undefined;
    }
    function validateJourney(raw: unknown): { transport: string; period: string } | undefined {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
      const j = whitelistKeys<Record<string, unknown>>(raw, ALLOWED_JOURNEY_KEYS);
      const transport = typeof j.transport === "string" && ALLOWED_TRANSPORT.includes(j.transport) ? j.transport : undefined;
      const period = typeof j.period === "string" && ALLOWED_JOURNEY_PERIODS.includes(j.period) ? j.period : undefined;
      if (!transport || !period) return undefined;
      return { transport, period };
    }
    // Backward-compat: accept old outbound/returnFlight if present
    const legacyOutbound = validateFlightPeriod(body.outboundFlight);
    const legacyReturn = validateFlightPeriod(body.returnFlight);
    const arrivalInfo = validateJourney(body.arrivalInfo)
      ?? (legacyOutbound ? { transport: "aviao", period: legacyOutbound } : undefined);
    const departureInfo = validateJourney(body.departureInfo)
      ?? (legacyReturn ? { transport: "aviao", period: legacyReturn } : undefined);

    const journeyPeriodLabel: Record<string, string> = {
      madrugada: "madrugada", manha: "manhã", tarde: "tarde", noite: "noite",
    };

    const arrivalRules: Record<string, string> = {
      madrugada: "Chegada na MADRUGADA: o viajante chega muito cedo. Permita programação leve durante o Dia 1, mas reserve a manhã para descanso/check-in.",
      manha: "Chegada pela MANHÃ: inicie a programação preferencialmente na TARDE ou NOITE do Dia 1 (manhã reservada para deslocamento e check-in).",
      tarde: "Chegada à TARDE: o Dia 1 deve ter APENAS atividades leves à noite (jantar local) ou ficar livre.",
      noite: "Chegada à NOITE: NÃO programe atividades relevantes no Dia 1 (apenas check-in e descanso).",
    };
    const departureRules: Record<string, string> = {
      madrugada: "Saída na MADRUGADA: encerre a programação no DIA ANTERIOR. NÃO adicione atividades no último dia (apenas check-out e deslocamento).",
      manha: "Saída pela MANHÃ: NÃO programe atividades relevantes no último dia (apenas check-out).",
      tarde: "Saída à TARDE: permita APENAS atividades leves pela manhã no último dia.",
      noite: "Saída à NOITE: programação parcial durante o dia no último dia, evitando atividades longas próximas ao embarque.",
    };
    const transportNotes: Record<string, string> = {
      aviao: "Avião: considere deslocamento aeroportuário, check-in e tempo de embarque (chegar 2-3h antes em voos internacionais, 1-2h em domésticos).",
      carro: "Carro: viagem flexível, permita paradas e horários mais livres. O viajante pode ajustar deslocamentos com facilidade.",
      onibus: "Ônibus: deslocamentos longos e mais cansativos. No dia da chegada/saída, programe atividades mais leves.",
      trem: "Trem: estações geralmente centrais, deslocamentos urbanos rápidos. Tempo de embarque curto.",
      transfer: "Transfer privativo: deslocamento confortável e direto. Boa flexibilidade de horários.",
      cruzeiro: "Cruzeiro: considere embarque/desembarque portuário (check-in pode levar 2-4h, desembarque costuma ser pela manhã).",
      outro: "Meio de transporte alternativo: trate com flexibilidade e bom senso logístico.",
    };

    const journeyLines: string[] = [];
    const journeyRules: string[] = [];
    if (arrivalInfo) {
      journeyLines.push(`- CHEGADA ao destino: ${TRANSPORT_LABELS[arrivalInfo.transport]} no período da ${journeyPeriodLabel[arrivalInfo.period]}`);
      journeyRules.push("- " + arrivalRules[arrivalInfo.period]);
      journeyRules.push("- " + transportNotes[arrivalInfo.transport]);
    }
    if (departureInfo) {
      journeyLines.push(`- SAÍDA / RETORNO do destino: ${TRANSPORT_LABELS[departureInfo.transport]} no período da ${journeyPeriodLabel[departureInfo.period]}`);
      journeyRules.push("- " + departureRules[departureInfo.period]);
      if (departureInfo.transport !== arrivalInfo?.transport) {
        journeyRules.push("- " + transportNotes[departureInfo.transport]);
      }
    }

    const flightsText = journeyLines.length > 0
      ? `\n\nINFORMAÇÕES DE CHEGADA E RETORNO (use OBRIGATORIAMENTE):\n${journeyLines.join("\n")}\n\nREGRAS DE AJUSTE LOGÍSTICO (siga rigorosamente):\n${journeyRules.join("\n")}`
      : "";

    // --- MULTI-DESTINATIONS ---
    type ExtraDest = { city: string; kind: string; nights: number; transportFromPrevious: string; notes?: string };
    const extraDestinations: ExtraDest[] = [];
    if (Array.isArray(body.extraDestinations)) {
      for (const raw of body.extraDestinations.slice(0, 8)) {
        if (!raw || typeof raw !== "object") continue;
        const r = raw as Record<string, unknown>;
        const city = typeof r.city === "string" ? sanitizeText(r.city).slice(0, 200) : "";
        if (!city) continue;
        const kind = typeof r.kind === "string" && ALLOWED_DEST_KIND.includes(r.kind) ? r.kind : "secundario";
        const transport = typeof r.transportFromPrevious === "string" && ALLOWED_TRANSPORT.includes(r.transportFromPrevious)
          ? r.transportFromPrevious : "aviao";
        const nights = typeof r.nights === "number" && r.nights >= 0 && r.nights <= 30 ? Math.floor(r.nights) : 0;
        const notes = typeof r.notes === "string" ? sanitizeText(r.notes).slice(0, 500) : undefined;
        extraDestinations.push({ city, kind, nights, transportFromPrevious: transport, notes });
      }
    }

    let multiDestText = "";
    if (extraDestinations.length > 0) {
      const lines = [
        `1. ${destination} — destino principal / cidade base`,
      ];
      extraDestinations.forEach((d, i) => {
        const transp = TRANSPORT_LABELS[d.transportFromPrevious] || d.transportFromPrevious;
        const kindLbl = DEST_KIND_LABELS[d.kind] || d.kind;
        const nightsTxt = d.nights > 0 ? `, ${d.nights} noite(s)` : "";
        const notesTxt = d.notes ? ` — Obs: ${d.notes}` : "";
        lines.push(`${i + 2}. ${d.city} — ${kindLbl}${nightsTxt} (deslocamento desde o destino anterior: ${transp})${notesTxt}`);
      });
      multiDestText = `\n\nROTEIRO MULTI-DESTINOS — siga RIGOROSAMENTE a ordem e a logística:\n${lines.join("\n")}\n\nREGRAS PARA MÚLTIPLOS DESTINOS:\n- Distribua os dias do roteiro respeitando as noites informadas em cada destino.\n- No dia de deslocamento entre cidades, programe atividades LEVES (não sugira passeios pesados).\n- Bate-volta: NÃO troca a hospedagem; o viajante volta a dormir na cidade base.\n- Extensão: trate como nova etapa, com hospedagem própria no novo destino.\n- Conexão/pernoite curto: programe apenas algo leve ou descanso.\n- NUNCA sugira atividades em duas cidades distantes no mesmo dia/horário.\n- Considere o tempo de deslocamento informado (avião, carro, trem etc.) ao montar o dia da troca de cidade.\n- Indique no título da atividade do dia de transição algo como "Deslocamento <cidade A> → <cidade B>".`;
    }

    // --- PASSAGEIROS (perfil individual) ---
    type PassengerSan = { name: string; age?: number; interests: string[]; notes?: string; needs: string[] };
    const passengersSan: PassengerSan[] = [];
    if (Array.isArray(body.passengers)) {
      for (const raw of body.passengers.slice(0, 20)) {
        if (!raw || typeof raw !== "object") continue;
        const r = raw as Record<string, unknown>;
        const name = typeof r.name === "string" ? sanitizeText(r.name).slice(0, 120) : "";
        if (!name) continue;
        const age = typeof r.age === "number" && r.age >= 0 && r.age <= 120 ? Math.floor(r.age) : undefined;
        const interests = Array.isArray(r.interests)
          ? (r.interests as unknown[]).filter((x): x is string => typeof x === "string" && ALLOWED_PASSENGER_INTERESTS.includes(x)).slice(0, 20)
          : [];
        const needs = Array.isArray(r.needs)
          ? (r.needs as unknown[]).filter((x): x is string => typeof x === "string" && ALLOWED_PASSENGER_NEEDS.includes(x)).slice(0, 10)
          : [];
        const notes = typeof r.notes === "string" ? sanitizeText(r.notes).slice(0, 400) : undefined;
        passengersSan.push({ name, age, interests, notes: notes || undefined, needs });
      }
    }

    let passengersText = "";
    if (passengersSan.length > 0) {
      const lines: string[] = [];
      const aggInterests = new Set<string>();
      const aggNeeds = new Set<string>();
      passengersSan.forEach((p, i) => {
        const parts: string[] = [`${i + 1}. ${p.name}`];
        if (p.age !== undefined) parts.push(`${p.age} anos`);
        if (p.interests.length > 0) {
          parts.push(`interesses: ${p.interests.map((k) => PASSENGER_INTEREST_LABELS_PT[k] || k).join(", ")}`);
          p.interests.forEach((k) => aggInterests.add(k));
        }
        if (p.notes) parts.push(`obs: ${p.notes}`);
        if (p.needs.length > 0) {
          parts.push(`necessidades: ${p.needs.map((k) => PASSENGER_NEED_LABELS_PT[k] || k).join(", ")}`);
          p.needs.forEach((k) => aggNeeds.add(k));
        }
        lines.push("- " + parts.join(" — "));
      });

      const adaptRules: string[] = [
        "- Combine os interesses dos passageiros: ao longo da viagem, contemple os interesses de cada um (ex: gastronomia para um adulto, parques para uma criança, esportes para um adolescente).",
        "- Procure o equilíbrio: nenhum passageiro deve ficar sem atividades relevantes para o seu perfil.",
        "- Adapte o ritmo, deslocamentos e intensidade conforme idade, presença de crianças/idosos, gestantes ou ritmo leve.",
        "- Use as observações pessoais como dicas finas de personalização (ex: 'fã de Harry Potter' → sugerir experiência temática se existir no destino).",
        "- Necessidades importantes (mobilidade, restrição alimentar, gestante, acessibilidade etc.) DEVEM influenciar as sugestões: evite atividades incompatíveis e priorize opções adequadas. NÃO mencione essas necessidades no texto público das atividades — use-as apenas como contexto interno para personalizar o roteiro.",
        "- NUNCA escreva textos como 'adaptado para mobilidade reduzida' ou 'opção sem glúten' dentro das atividades. A adaptação deve ser invisível no resultado.",
      ];

      passengersText = `\n\nPERFIL DOS PASSAGEIROS (use como contexto INTERNO de personalização):\n${lines.join("\n")}\n\nREGRAS DE ADAPTAÇÃO AO GRUPO:\n${adaptRules.join("\n")}`;
    }

    // --- BRIEFING ESTRUTURADO (novo assistente em 3 etapas; opcional) ---
    const briefingResult = parseBriefing(body.briefing);
    if (briefingResult.error) return validationError(briefingResult.error, corsHeaders);
    const briefing = briefingResult.value;
    const briefingText = briefing ? buildBriefingText(briefing) : "";

    // --- BUILD AI REQUEST ---
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(JSON.stringify({ error: "Erro de configuração do servidor." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build interest string
    const interestsList = interests.map((i) => interestLabels[i] || i).filter(Boolean);
    const interestsText = interestsList.length > 0
      ? `\n- Interesses prioritários: ${interestsList.join(", ")}` : "";

    const hasGastronomia = interests.includes("gastronomia");
    const hasEsportes = interests.includes("esportes");

    const gastronomyRules = `\n\nREGRAS GASTRONÔMICAS (siga rigorosamente):
- CAFÉ DA MANHÃ: assuma que será no hotel (NÃO sugira atividade de café da manhã, exceto se for uma experiência icônica do destino — ex: café em padaria histórica em Paris, dim sum em Hong Kong).
- ALMOÇO: na maioria dos dias, a atividade do período da TARDE (ou início dela) deve incluir ou ser um restaurante coerente com a região visitada naquele dia/manhã. Use restaurantes reais, conhecidos, do bairro/região da atividade da manhã para evitar grandes deslocamentos.
- JANTAR: na maioria dos dias, a atividade da NOITE deve ser um restaurante ou experiência gastronômica relevante (rooftop, wine bar, food market, bistrô local). Combine com o perfil do viajante e o nível de orçamento.
- Almoço e jantar NÃO precisam aparecer 100% dos dias, mas devem ser FREQUENTES — principalmente em viagens urbanas e internacionais. Em dias de aventura/natureza/deslocamento longo, é aceitável omitir.
- EVITE: restaurantes genéricos, repetição do mesmo tipo de cozinha em dias seguidos, ou sugestões logisticamente incoerentes (jantar do outro lado da cidade depois de passeio noturno).
- Sempre que possível, mencione 1 prato típico/recomendado do local no campo description.
- GASTRONOMIA COMO EXPERIÊNCIA CULTURAL: vá além de "restaurante". Destaque comidas típicas, sobremesas tradicionais, bebidas locais, peculiaridades do destino e experiências gastronômicas culturais.
  • Portugal: pastel de nata, vinho do Porto, bacalhau tradicional, ginjinha
  • França: macarons, croissants artesanais, crepes, queijos franceses, soufflé
  • Itália: gelato artesanal, tiramisù, aperitivo, pizza napolitana, trattorias
  • Nova York: cheesecake, pastrami sandwich, cookies famosos, rooftop brunch
  • Orlando: sobremesas temáticas, milkshakes extravagantes, restaurantes imersivos
  • Tailândia: pad thai, mango sticky rice, curries, night markets
  • México: tacos al pastor, churros, mole, mezcal
  • Japão: ramen, sushi de mercado, wagashi, izakaya, depachika
  • Espanha: tapas, jamón ibérico, churros con chocolate, paella
- EXPERIÊNCIAS GASTRONÔMICAS DIFERENCIADAS: busque experiências que gerem memória afetiva:
  • Sobremesas famosas do destino (ex: gelato em Roma, pastel de nata em Belém)
  • Cafés icônicos e históricos
  • Restaurantes instagramáveis com vista ou decoração única
  • Rooftops gastronômicos com panorâmica da cidade
  • Mercados municipais e food halls para almoço ou lanche
  • Experiências Michelin ou 50 Best (quando orçamento for luxo)
  • Jantar com vista (rio, mar, cidade, pôr do sol)
  • Experiências temáticas (medieval, subaquático, imersivo)
  • Street food tradicional e reconhecida
  • Lugares "famosos entre locais" e recomendados por moradores
${hasGastronomia ? `
- INTERESSE GASTRONOMIA SELECIONADO — INTENSIFIQUE: quase todos os almoços e jantares devem ser experiências gastronômicas marcantes. Inclua mercados municipais, cafés icônicos, wine bars, rooftops, street food famosa, bistrôs tradicionais. Se o orçamento for "luxo", considere restaurantes premiados (Michelin, 50 Best) quando existirem no destino. Use a manhã ocasionalmente para experiências como tour gastronômico, padaria histórica ou aula de culinária.` : ""}`;

    const sportsRules = hasEsportes ? `\n\nREGRAS DE ESPORTES (interesse selecionado):
- Inclua experiências esportivas relevantes para o destino: estádios icônicos, tours, museus, partidas ao vivo quando houver temporada.
- Adapte ao destino: futebol europeu (Camp Nou, Bernabéu, Wembley, San Siro, Allianz), NBA/NFL/MLB/NHL nos EUA, Maracanã/Vila Belmiro no Brasil, Fórmula 1 quando houver GP, sumô no Japão, etc.
- Combine quando fizer sentido: jantar em sports bar famoso, restaurante temático esportivo, ou refeição próxima ao estádio no dia da experiência.
- Não force esporte em destinos onde não há relevância turística esportiva clara (ex: ilha de relaxamento) — nesses casos, sugira no máximo 1 experiência leve ou ignore o interesse.` : "";

    const paceText = travelPace ? `\n- Ritmo da viagem: ${paceLabels[travelPace] || travelPace}` : "";

    const additionalLines: string[] = [];
    if (prefs.dietaryRestrictions) {
      additionalLines.push(`- Restrições alimentares: ${prefs.dietaryRestrictions}. Sugira restaurantes adequados.`);
    }
    if (prefs.localOrTouristy === "local") {
      additionalLines.push("- Priorizar experiências locais e autênticas, fora dos circuitos turísticos tradicionais.");
    } else if (prefs.localOrTouristy === "touristy") {
      additionalLines.push("- Priorizar pontos turísticos clássicos e mais conhecidos.");
    }
    if (prefs.exclusiveOrPopular === "exclusive") {
      additionalLines.push("- Priorizar locais exclusivos, reservados e menos lotados.");
    } else if (prefs.exclusiveOrPopular === "popular") {
      additionalLines.push("- Incluir locais populares e movimentados com grande apelo.");
    }
    if (prefs.mobilityLimitations) {
      additionalLines.push(`- IMPORTANTE — Limitações de mobilidade: ${prefs.mobilityLimitations}. Evite atividades incompatíveis e garanta acessibilidade.`);
    }
    const additionalText = additionalLines.length > 0
      ? "\n\nPREFERÊNCIAS ADICIONAIS:\n" + additionalLines.join("\n") : "";

    const serviceContextText = prefs.serviceContext
      ? "\n\n" + prefs.serviceContext + "\n\nIMPORTANTE: NÃO sugira atividades que conflitem com os serviços listados acima. Preencha apenas os períodos livres com sugestões complementares."
      : "";

    const profileRules = buildProfileRules(tripType);

    const datesInfo: string[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      datesInfo.push(`Dia ${i + 1}: ${d.toISOString().split('T')[0]}`);
    }

    const systemPrompt = `Você é um especialista em turismo e roteiros de viagem, contratado para auxiliar agentes de viagem a criar roteiros altamente personalizados para seus clientes.

OBJETIVO FINAL — CURADORIA PROFISSIONAL:
O roteiro deve transmitir curadoria, experiência, descoberta, exclusividade e conhecimento profundo do destino.
O cliente final deve sentir: "Esse roteiro foi pensado nos detalhes por alguém especialista em viagens."
NÃO entregue apenas uma sequência genérica de pontos turísticos.

REGRAS FUNDAMENTAIS:
- Cada dia deve ter exatamente 3 atividades: manhã, tarde e noite
- PRIORIZE os interesses selecionados pelo agente na distribuição das atividades
- Adapte RIGOROSAMENTE ao perfil do viajante — nunca sugira atividades incompatíveis
- Ajuste o número e a intensidade das atividades conforme o ritmo escolhido
- Inclua estimativas realistas de duração e custo
- Sugira locais específicos, conhecidos e de qualidade no destino
- Considere logística e deslocamento entre atividades — atividades do mesmo dia devem estar geograficamente próximas (mesmo bairro/região sempre que possível)
- Para ritmo "leve", sugira atividades mais curtas e com intervalos entre elas
- Para ritmo "intenso", maximize o aproveitamento de cada período do dia
- Estas são SUGESTÕES para o agente validar e ajustar — seja criativo mas realista
- O resultado deve parecer um roteiro profissional feito por um especialista em turismo, NÃO uma lista genérica

EQUILÍBRIO DO ROTEIRO:
- Equilibre: atrações clássicas + experiências locais + gastronomia + momentos de descanso + city tours + experiências diferenciadas
- NÃO deixe o roteiro cansativo, repetitivo, artificial ou excessivamente turístico
- Alterne intensidades: após um dia intenso, prefira atividades mais leves no dia seguinte
- Distribua tipos de experiências para evitar monotonia (ex: não programe museu em todos os períodos do dia)

CITY TOUR COMO ELEMENTO QUASE OBRIGATÓRIO:
- Na maioria dos destinos, especialmente em primeiras viagens, inclua com frequência:
  • City tours panorâmicos (ônibus panorâmico, hop-on hop-off)
  • Walking tours guiados (histórico, gastronômico, bairros específicos)
  • Passeios introdutórios do destino
- Priorize city tours NOS PRIMEIROS DIAS da viagem, quando for primeira visita ao destino, ou em cidades muito turísticas
- O city tour ajuda o passageiro a conhecer os principais pontos de forma organizada e contextualizada

PRINCIPAIS PONTOS TURÍSTICOS NÃO PODEM FALTAR:
- Mesmo priorizando experiências diferenciadas, NÃO ignore atrações icônicas do destino
- Equilibre: atrações clássicas + experiências exclusivas + hidden gems + momentos gastronômicos + experiências locais
- Exemplo Paris: Torre Eiffel, Louvre, Cruzeiro no Sena + cafés locais + rooftop + experiência gastronômica diferenciada
- O roteiro deve parecer COMPLETO + INTELIGENTE + AUTÊNTICO

FOCO EM EXPERIÊNCIAS (CRÍTICO — diferencial do agente de viagens):
- Pense como um CONSULTOR de viagens experiente, não como um guia turístico genérico.
- O cliente deve sentir que está vivendo algo ESPECIAL, com curadoria e descoberta, não apenas uma sequência de pontos turísticos óbvios.
- Sempre que possível, COMPLEMENTE atrações famosas com experiências diferenciadas próximas: rooftops com vista, bares secretos/speakeasy, cafés icônicos, mirantes ao pôr do sol, mercados locais, bairros charmosos, tours privativos, observatórios, eventos sazonais, experiências instagramáveis, jantares especiais, cruzeiros, hidden gems.
- Equilibre: NÃO substitua todos os clássicos por experiências obscuras — combine ambos. Ex: visitar a Torre Eiffel + rooftop com vista da Torre ao pôr do sol no mesmo dia.
- Adapte as experiências ao perfil: casal (românticas, sunset, jantar especial), família (interativas, lúdicas, leves), luxo (VIP/Michelin/privativos), jovens/grupo amigos (vida noturna, instagramáveis, tendências), melhor idade (panorâmicas, confortáveis), corporativo (jantares de negócios, lounges).
- Adapte ao orçamento: em "luxo" use experiências exclusivas/premium/privativas; em "econômico" priorize experiências autênticas e locais (mercados, street food, mirantes gratuitos, bairros).
- Quando fizer sentido, inclua uma "Dica especial" dentro do campo description: hidden gem, melhor horário, atalho de especialista. Ex: "Dica especial: chegue 30 minutos antes do pôr do sol para a melhor vista." Use com moderação (1-2 dicas por dia no máximo) e SEMPRE como complemento, nunca substituindo a atividade.
- NÃO sobrecarregue o dia com experiências artificiais — devem encaixar naturalmente no fluxo, respeitar deslocamentos e o ritmo escolhido.
- EVITE: repetir o mesmo tipo de experiência em dias seguidos (ex: rooftop toda noite), experiências distantes do contexto do dia, dicas genéricas tipo "leve uma garrafa de água".

MICRO-SUGESTÕES DURANTE O ROTEIRO:
- Quando fizer sentido contextualmente, adicione pequenas recomendações dentro do campo description:
  • "Experimente o famoso pastel de nata da região"
  • "Não deixe de provar o gelato artesanal italiano"
  • "Ótimo local para ver o pôr do sol"
  • "Região conhecida pelos cafés históricos"
  • "Vale experimentar a sobremesa típica local"
- Essas observações fazem o roteiro parecer mais humano, consultivo e escrito por um especialista que conhece o destino
- Use com moderação — 1-3 micro-sugestões por dia no máximo, sempre relevantes ao local/horário
${briefing ? "" : gastronomyRules}${sportsRules}

${profileRules}`;

    const travelersDesc = (adultsCount !== undefined || childrenCount !== undefined)
      ? `${adultsCount ?? travelersCount} adulto(s)${childrenCount ? ` e ${childrenCount} criança(s)` : ""}`
      : `${travelersCount} pessoa(s)`;
    const originLine = origin ? `\n- Cidade de origem: ${origin}` : "";

    const userPrompt = `Crie um roteiro completo para:${originLine}
- Destino: ${destination}
- Período: ${days} dias (${startDate} a ${endDate})
- Viajantes: ${travelersDesc}
- Tipo de viagem: ${tripTypeLabels[tripType] || tripType}
- Nível de orçamento: ${budgetLabels[budgetLevel] || budgetLevel}${interestsText}${paceText}${additionalText}${serviceContextText}${flightsText}${multiDestText}${passengersText}${briefingText}

Datas dos dias: ${datesInfo.join(', ')}

Use a função generate_itinerary para retornar o roteiro completo.`;

    console.log(`[${traceId}] Calling AI for destination:`, destination, "days:", days, "user:", userId);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: briefing ? systemPrompt + BRIEFING_PLANNING_RULES : systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_itinerary",
              description: "Gera um roteiro de viagem completo com atividades para cada dia.",
              parameters: {
                type: "object",
                properties: {
                  days: {
                    type: "array",
                    description: "Lista de dias do roteiro",
                    items: {
                      type: "object",
                      properties: {
                        dayNumber: { type: "number", description: "Número do dia (1, 2, 3...)" },
                        date: { type: "string", description: "Data no formato YYYY-MM-DD" },
                        activities: {
                          type: "array",
                          description: "Exatamente 3 atividades: manhã, tarde e noite",
                          items: {
                            type: "object",
                            properties: {
                              period: { type: "string", enum: ["manha", "tarde", "noite"], description: "Período do dia" },
                              title: { type: "string", description: "Título da atividade" },
                              description: { type: "string", description: "Descrição detalhada e personalizada" },
                              location: { type: "string", description: "Nome do local específico" },
                              estimatedDuration: { type: "string", description: "Duração estimada (ex: 2 horas)" },
                              estimatedCost: { type: "string", description: "Custo estimado (ex: R$ 50 por pessoa)" },
                            },
                            required: ["period", "title", "description", "location", "estimatedDuration", "estimatedCost"],
                            additionalProperties: false,
                          },
                        },
                      },
                      required: ["dayNumber", "date", "activities"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["days"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_itinerary" } },
      }),
    });

    if (!response.ok) {
      const errStatus = response.status;
      console.error("AI gateway error:", errStatus);
      if (errStatus === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (errStatus === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA insuficientes. Entre em contato com o suporte." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "Erro ao gerar roteiro. Tente novamente." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const responseText = await response.text();
    if (!responseText || responseText.trim().length === 0) {
      console.error("AI gateway returned empty response");
      return new Response(JSON.stringify({ error: "Erro ao gerar roteiro. Tente novamente." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Failed to parse AI response");
      return new Response(JSON.stringify({ error: "Erro ao gerar roteiro. Tente novamente." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let itinerary;
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (toolCall?.function?.arguments) {
      try {
        const args = typeof toolCall.function.arguments === 'string'
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
        itinerary = args;
      } catch {
        console.error("Failed to parse tool call arguments");
        return new Response(JSON.stringify({ error: "Erro ao processar roteiro. Tente novamente." }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        console.error("Empty AI response content");
        return new Response(JSON.stringify({ error: "Erro ao gerar roteiro. Tente novamente." }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      try {
        itinerary = JSON.parse(content.trim());
      } catch {
        try {
          const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
          const jsonString = jsonMatch ? jsonMatch[1] : content;
          itinerary = JSON.parse(jsonString.trim());
        } catch {
          console.error("Failed to parse AI content");
          return new Response(JSON.stringify({ error: "Erro ao processar roteiro. Tente novamente." }), {
            status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    if (!itinerary?.days || !Array.isArray(itinerary.days) || itinerary.days.length === 0) {
      console.error("Invalid itinerary structure");
      return new Response(JSON.stringify({ error: "Erro ao gerar roteiro. Tente novamente." }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Successfully generated itinerary with", itinerary.days.length, "days");

    return new Response(JSON.stringify(itinerary), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(`[${traceId}] generate-itinerary error:`, e);
    return new Response(JSON.stringify({ success: false, error: "Não foi possível processar sua solicitação. Tente novamente.", code: "GENERIC_ERROR" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function buildProfileRules(tripType: string): string {
  const rules: Record<string, string> = {
    familia_crianca_pequena: `REGRAS PARA FAMÍLIA COM CRIANÇAS PEQUENAS:
- Evite atividades de longa duração ou que exijam muito esforço físico
- Priorize locais com infraestrutura para crianças (trocador, cadeirão, etc.)
- Inclua parques, aquários, zoológicos ou atividades interativas
- Sugira restaurantes family-friendly
- Considere horários de soneca e alimentação`,
    familia_adolescentes: `REGRAS PARA FAMÍLIA COM ADOLESCENTES:
- Inclua atividades dinâmicas e interativas que engajam adolescentes
- Considere experiências tecnológicas, parques radicais ou esportes
- Equilibre atividades culturais com diversão
- Sugira locais "instagramáveis" que agradem teens`,
    melhor_idade: `REGRAS PARA MELHOR IDADE (60+):
- Evite atividades que exijam grande esforço físico ou longas caminhadas
- Priorize conforto, acessibilidade e ritmo tranquilo
- Sugira restaurantes com boa estrutura e conforto
- Considere passeios panorâmicos e experiências culturais
- Evite atividades radicais ou aventureiras`,
    lua_de_mel: `REGRAS PARA LUA DE MEL:
- Priorize experiências românticas e exclusivas
- Sugira restaurantes sofisticados com ambiente intimista
- Inclua spas, passeios de barco, pôr-do-sol em mirantes
- Evite atividades em grupo ou locais muito lotados
- Considere jantares privativos e experiências surpresa`,
    corporativo: `REGRAS PARA VIAGEM CORPORATIVA:
- Considere horários de reuniões e compromissos profissionais
- Sugira restaurantes adequados para jantares de negócios
- Inclua opções de entretenimento para networking
- Priorize locais de fácil acesso e com boa infraestrutura`,
    solo: `REGRAS PARA VIAGEM SOLO:
- Sugira atividades que funcionem bem para uma pessoa
- Inclua locais sociais onde seja fácil conhecer outros viajantes
- Considere segurança e praticidade
- Priorize experiências imersivas e autênticas`,
  };

  return rules[tripType] || "";
}
