/** Pedido da página geral de cruzeiros (/cruzeiros): três etapas, sem preço. */
export const CRUISE_REGIONS = [
  "Quero uma recomendação", "Costa brasileira", "América do Sul", "Caribe e Bahamas", "Mediterrâneo e Europa",
  "Alasca", "Travessia (transatlântico)", "Amazônia (cruzeiro fluvial)", "Outro destino",
] as const;
export const CRUISE_DURATIONS = ["Ainda não sei", "3 a 5 noites", "6 a 8 noites", "9 noites ou mais"] as const;
export const CRUISE_CABINS = ["Quero ajuda para escolher", "Interna", "Externa (vista para o mar)", "Com varanda", "Suíte"] as const;
export const CRUISE_LINES_BRASIL = ["MSC Cruzeiros", "Costa Cruzeiros", "Grand Amazon"] as const;
export const CRUISE_LINES_EXTERIOR = ["MSC Cruzeiros", "Costa Cruzeiros", "Princess Cruises", "Royal Caribbean", "Norwegian Cruise Line", "Disney Cruise Line"] as const;
export const CRUISE_LINES = [...new Set([...CRUISE_LINES_BRASIL, ...CRUISE_LINES_EXTERIOR])] as const;

export const cruiseDefaults = {
  region: "", otherRegion: "", periods: [] as string[], duration: "Ainda não sei" as string,
  adults: "2", children: "0", ages: "", cabin: "Quero ajuda para escolher" as string, lines: [] as string[], notes: "",
  name: "", phone: "", email: "", consent: false, honeypot: "",
};
export type CruiseInputs = typeof cruiseDefaults;

const agesList = (form: CruiseInputs) => form.ages.split(",").map(a => a.trim()).filter(Boolean);

export function validateCruiseStep(step: number, form: CruiseInputs, thisMonth: string) {
  if (step === 1) {
    if (!form.region) return "Escolha a região do cruzeiro ou peça uma recomendação.";
    if (form.region === "Outro destino" && !form.otherRegion.trim()) return "Informe o destino desejado.";
    if (form.periods.some(month => !/^\d{4}-(0[1-9]|1[0-2])$/.test(month))) return "Escolha um mês e ano válidos para o embarque.";
    if (form.periods.some(month => month < thisMonth)) return "O embarque não pode ser em um mês passado.";
  }
  if (step === 2) {
    const adults = Number(form.adults), children = Number(form.children);
    if (!Number.isInteger(adults) || adults < 1 || adults > 20) return "Informe de 1 a 20 adultos.";
    if (!Number.isInteger(children) || children < 0 || children > 10) return "Informe de 0 a 10 crianças.";
    const ages = agesList(form);
    if (children > 0 && (ages.length !== children || !ages.every(a => /^(?:[0-9]|1[0-7])$/.test(a)))) return "Informe a idade de cada criança na data da viagem, separadas por vírgula.";
  }
  if (step === 3) {
    if (form.name.trim().length < 2) return "Informe seu nome.";
    const phone = form.phone.replace(/\D/g, "");
    if (phone.length < 10 || phone.length > 15) return "Informe um WhatsApp válido com DDD ou código do país.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Confira o e-mail informado.";
    if (!form.consent) return "Confirme que a agência pode usar seus dados para responder à cotação.";
  }
  return null;
}

export const monthLabel = (ym: string) => { const [y, m] = ym.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); };
export const cruisePeriodLabel = (periods: string[]) => [...new Set(periods)].sort().map(monthLabel).join(", ") || "Ainda não definido";

/** Linhas da revisão (etapa final) e do resumo enviado; uma única fonte para os dois. */
export function cruiseSummaryLines(form: CruiseInputs): [string, string][] {
  const children = Number(form.children) || 0;
  const ages = agesList(form).map(a => a === "0" ? "menos de 1 ano" : `${a} anos`).join(", ");
  return [
    ["Destino", form.region === "Outro destino" ? form.otherRegion.trim() : form.region],
    ["Embarque", cruisePeriodLabel(form.periods)],
    ["Duração", form.duration],
    ["Passageiros", `${form.adults} adulto(s)${children ? `, ${children} criança(s) (${ages})` : ""}`],
    ["Cabine", form.cabin],
    ["Companhias de interesse", form.lines.length ? form.lines.join(", ") : "Sem preferência"],
  ];
}

export function cruiseRequest(form: CruiseInputs) {
  const lines = cruiseSummaryLines(form);
  const destination = lines[0][1];
  const children = Number(form.children) || 0;
  return {
    service_key: "cruzeiros",
    service_label: "Cruzeiro",
    destination,
    summary: lines.map(([label, value]) => `${label}: ${value}`).join(" | "),
    details: {
      regiao: destination, periodo_desejado: cruisePeriodLabel(form.periods), duracao: form.duration,
      adultos: Number(form.adults), criancas: children, idades_criancas: children ? agesList(form).join(", ") : "",
      cabine: form.cabin, companhia: form.lines.length ? form.lines.join(", ") : "Sem preferência",
      origem: "Site / Página de cruzeiros",
    },
    lead_name: form.name.trim(), lead_phone: form.phone.trim(), lead_email: form.email.trim() || undefined,
    preferred_channel: "WhatsApp", notes: form.notes.trim(), consent: form.consent, consent_version: "v1",
    honeypot: form.honeypot,
  };
}
