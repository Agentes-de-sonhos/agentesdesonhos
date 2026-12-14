export const CHICAGO_PILOT_PATH = "/shows/broadway/chicago";
export const CHICAGO_LEGACY_PATH = "/broadway/chicago";
const hosts = ["innovati.tur.br", "www.innovati.tur.br"];
export const isChicagoInnovatiHost = (host?: string | null) => hosts.includes((host ?? "").toLowerCase());

export const chicagoToday = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(now);

export function chicagoBookingMonths(now = new Date()) {
  const [year, month] = chicagoToday(now).split("-").map(Number);
  const formatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  return Array.from({ length: 13 }, (_, offset) => {
    const d = new Date(Date.UTC(year, month - 1 + offset, 1));
    return { key: d.toISOString().slice(0, 7), label: formatter.format(d) };
  });
}

export function chicagoRequest(form: FormData, now = new Date()) {
  const get = (key: string) => String(form.get(key) ?? "").trim();
  const name = get("name"), email = get("email"), phone = get("phone");
  const date = get("date"), month = get("month") || date.slice(0, 7), count = Number(get("tickets"));
  const sector = get("sector"), flex = get("flex");
  const today = chicagoToday(now);
  const requestedMonth = chicagoBookingMonths(now).find(option => option.key === month);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
  if (get("website") || get("consent") !== "on" || name.length < 2 || name.length > 100 || !requestedMonth || (date && (!validDate || date < today || !date.startsWith(`${month}-`))) || !Number.isInteger(count) || count < 1 || count > 200) return null;
  if (!email && !phone) return null;
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160)) return null;
  if (phone && !/^\d{10,15}$/.test(phone.replace(/\D/g, ""))) return null;
  if (!["Sem preferência", "Orquestra", "Mezanino dianteiro", "Mezanino traseiro"].includes(sector) || !(date ? ["Posso considerar datas próximas", "Só nessa data"] : ["Posso considerar datas próximas", "Somente nesse mês"]).includes(flex)) return null;
  return {
    service_key: "ingressos", service_label: "Broadway — Chicago", destination: "Nova York, Estados Unidos",
    lead_name: name, lead_phone: phone || null, lead_email: email || null, preferred_channel: phone ? "whatsapp" : "email",
    summary: `Chicago · Ambassador Theatre · ${date || requestedMonth.label} · ${count} ingresso(s) · ${sector} · ${flex}`,
    notes: "", consent: true, consent_version: "v1", honeypot: "",
    details: { show_slug: "chicago", teatro: "Ambassador Theatre", mes_desejado: month, ...(date ? { data_desejada: date } : {}), ingressos: String(count), setor: sector, flexibilidade: flex, origem: "Site / Broadway" },
  };
}
