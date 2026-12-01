export const CAR_RENTAL_PATH = "/locacao-de-carro";

// Add a verified public domain here only when its agency approves activation.
const ENABLED_AGENCIES = new Set<string>();

const normalized = (host: string) => host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");

export function carRentalPageMode(agencyHost: string, browserHost: string) {
  const host = normalized(browserHost);
  if (/^id-preview--[a-f0-9-]+\.lovable\.app$/.test(host) || host === "localhost" || host === "127.0.0.1") return "preview";
  return ENABLED_AGENCIES.has(host) && normalized(agencyHost) === host ? "live" : null;
}

export const rentalDefaults = {
  market: "Brasil", country: "", pickup: "", pickupDate: "", pickupTime: "",
  sameReturn: true, dropoff: "", dropoffDate: "", dropoffTime: "",
  crossing: false, countries: "", travelers: "2", luggage: "2", ageBand: "", category: "Quero uma recomendação",
  transmission: "Sem preferência", extraDriver: false, childSeat: false, notes: "",
  name: "", phone: "", email: "", consent: false, honeypot: "",
};

export type RentalInputs = typeof rentalDefaults;

export function validateRentalStep(step: number, form: RentalInputs, today: string) {
  if (step === 1) {
    if (!form.pickup.trim() || !form.pickupDate || !form.pickupTime || !form.dropoffDate || !form.dropoffTime) return "Informe a retirada e a devolução, incluindo datas e horários.";
    if (form.market === "Exterior" && !form.country.trim()) return "Informe o país de retirada.";
    if (!form.sameReturn && !form.dropoff.trim()) return "Informe o outro local de devolução.";
    if (form.crossing && form.market === "Exterior" && !form.countries.trim()) return "Informe os países que pretende visitar de carro.";
    if (form.pickupDate < today) return "A retirada não pode ser em uma data passada.";
    if (form.dropoffDate < form.pickupDate || (form.sameReturn && `${form.dropoffDate}T${form.dropoffTime}` <= `${form.pickupDate}T${form.pickupTime}`)) return "A devolução deve ocorrer depois da retirada.";
  }
  if (step === 2 && (!form.ageBand || !form.travelers || !form.luggage)) return "Informe a idade do condutor, quantas pessoas viajam e a quantidade de malas.";
  if (step === 3) {
    if (form.name.trim().length < 2) return "Informe seu nome.";
    if (form.phone.replace(/\D/g, "").length < 10 || form.phone.replace(/\D/g, "").length > 15) return "Informe um WhatsApp válido com DDD ou código do país.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Confira o e-mail informado.";
    if (!form.consent) return "Confirme que a agência pode usar seus dados para responder à cotação.";
  }
  return null;
}

export function rentalRequest(form: RentalInputs) {
  const dropoff = form.sameReturn ? form.pickup : form.dropoff;
  const dateBR = (v: string) => v.split("-").reverse().join("/");
  const pickupAt = `${dateBR(form.pickupDate)} às ${form.pickupTime}`;
  const dropoffAt = `${dateBR(form.dropoffDate)} às ${form.dropoffTime}`;
  return {
    service_key: "carro",
    service_label: "Locação de carro",
    destination: form.market === "Brasil" ? form.pickup.trim() : `${form.pickup.trim()} · ${form.country.trim()}`,
    summary: `Retirada: ${form.pickup.trim()} em ${pickupAt}. Devolução: ${dropoff.trim()} em ${dropoffAt}. ${form.travelers} viajante(s), ${form.luggage} mala(s). Condutor: ${form.ageBand}. ${form.category}; câmbio: ${form.transmission}.`,
    details: {
      pais_retirada: form.market === "Brasil" ? "Brasil" : form.country.trim(), retirada_local: form.pickup.trim(),
      retirada_data: form.pickupDate, retirada_horario: form.pickupTime, devolucao_cidade: dropoff.trim(),
      devolucao_data: form.dropoffDate, devolucao_horario: form.dropoffTime, passageiros: form.travelers, malas: form.luggage,
      idade_condutor: form.ageBand, categoria_veiculo: form.category, cambio: form.transmission,
      condutor_adicional: form.extraDriver ? "Sim" : "Não", cadeirinha: form.childSeat ? "Sim" : "Não",
      travessia_fronteiras: form.market === "Exterior" && form.crossing ? form.countries.trim() : undefined,
    },
    lead_name: form.name.trim(), lead_phone: form.phone.trim(), lead_email: form.email.trim() || undefined,
    preferred_channel: "WhatsApp", notes: form.notes.trim(), consent: form.consent, consent_version: "v1",
    honeypot: form.honeypot,
  };
}
