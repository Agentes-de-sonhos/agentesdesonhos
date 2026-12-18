import { useId, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Plane, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isValidEmail, maskBrazilianPhone, normalizeBrazilianPhone } from "@/lib/agencyInspirationLead";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { AddToTripButton, useTripCartAccount } from "@/components/whitelabel/TripCart";
import { canSubmitFlightForAgency, flightAgencyName, type FlightAgency, type FlightSpotlightRow } from "@/lib/immFlightSpotlight";

const hotels = ["Bom custo-benefício", "Conforto", "Luxo", "Quero sugestões da agência"];
const payments = ["A combinar", "À vista", ...Array.from({ length: 9 }, (_, i) => "Em " + (i + 2) + "×")];
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-input bg-white px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const label = "block min-w-0 text-sm font-medium text-slate-800";
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (s: string) => date.format(new Date(s + "T12:00:00Z"));

export default function ImmFlightRequestDialog({ row, agency = "imm", onClose, returnFocus }: {
  row: FlightSpotlightRow;
  agency?: FlightAgency;
  onClose: () => void;
  returnFocus: () => void;
}) {
  const accountCart = useTripCartAccount();
  const id = useId();
  const host = window.location.hostname.toLowerCase();
  const preview = !canSubmitFlightForAgency(agency, host, row.sample);
  const agencyName = flightAgencyName(agency);
  const { state, error, submit } = useAgencySiteRequest(host);
  const [validation, setValidation] = useState("");
  const [simulation, setSimulation] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const locked = useRef(false);
  const origin = (row.origin || "Guarulhos") + " (" + row.airport + ")";
  const route = origin + " → " + row.destination + (row.destinationAirport ? " (" + row.destinationAirport + ")" : "");
  const returnRoute = row.returnDeparture || row.returnArrival
    ? (row.returnDeparture || row.destinationAirport) + " → " + (row.returnArrival || row.airport)
    : "";
  const saving = state === "submitting";
  const completed = simulation || state === "success";

  /** Dados da viagem (sem contato): os mesmos do pedido avulso e do item da cesta. */
  function tripRequest() {
    if (!form.current) return null;
    const values = new FormData(form.current);
    const get = (key: string) => String(values.get(key) ?? "").trim();
    const adults = Number(get("adults")), children = Number(get("children"));
    const hotel = get("hotel"), payment = get("payment"), notes = get("notes");
    if (!Number.isInteger(adults) || adults < 1 || adults > 30 || !Number.isInteger(children) || children < 0 || children > 20 || !hotels.includes(hotel) || !payments.includes(payment)) {
      setValidation("Revise a quantidade de viajantes, o perfil de hospedagem e a forma de pagamento.");
      return null;
    }
    return {
      get, notes,
      request: {
        service_key: "aereo",
        service_label: "Cotação de voo + hotel",
        destination: row.destination,
        summary: route + " · Ida " + fmtDate(row.out) + " · Volta " + fmtDate(row.back) +
          (returnRoute ? " (" + returnRoute + ")" : "") + " · " + adults + " adulto(s) e " + children + " criança(s) · Hospedagem: " + hotel + " · Pagamento: " + payment,
        details: {
          tipo_viagem: "Ida e volta", origem: origin, destino: row.destination, data_ida: row.out, data_volta: row.back,
          ...(returnRoute ? { rota_volta: returnRoute } : {}),
          adultos: adults, criancas: children, companhia: row.airline ?? "", hospedagem: hotel, pagamento: payment,
          modalidade: "Voo + hospedagem e traslados", referencia_saida: row.id,
        },
      },
    };
  }

  async function handleRequest(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (accountCart) return;
    if (!form.current || !form.current.reportValidity() || locked.current) return;
    setValidation("");
    const trip = tripRequest();
    if (!trip) return;
    const { get, notes, request } = trip;
    if (preview) { setSimulation(true); return; }
    const name = get("name"), phone = normalizeBrazilianPhone(get("phone")), email = get("email");
    if (name.length < 2 || (!phone && !email) || (phone && !/^[1-9]{2}\d{8,9}$/.test(phone)) || (email && !isValidEmail(email)) || get("consent") !== "on") {
      setValidation("Informe seu nome, um WhatsApp com DDD ou e-mail válido e autorize o contato.");
      return;
    }
    locked.current = true;
    try {
      await submit({
        ...request,
        lead_name: name,
        lead_phone: phone,
        lead_email: email,
        preferred_channel: phone ? "whatsapp" : "email",
        notes,
        consent: true,
        consent_version: "v1",
        honeypot: get("website"),
      });
    } finally { locked.current = false; }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent hideClose overlayClassName="bg-black/60"
        className="max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-xl gap-0 overflow-y-auto overscroll-contain rounded-2xl bg-white p-0 text-slate-950"
        onOpenAutoFocus={event => { event.preventDefault(); title.current?.focus(); }}
        onCloseAutoFocus={event => { event.preventDefault(); returnFocus(); }}
        onEscapeKeyDown={event => { if (saving) event.preventDefault(); }}
        onPointerDownOutside={event => { if (saving) event.preventDefault(); }}>
        <DialogHeader className="relative border-b border-slate-200 px-5 py-5 pr-16 text-left sm:px-6 sm:pr-16">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary"><Plane size={15} aria-hidden /> Voo + hotel</p>
          <DialogTitle ref={title} tabIndex={-1} className="text-xl leading-tight outline-none sm:text-2xl">Solicite sua cotação</DialogTitle>
          <DialogDescription>{route}</DialogDescription>
          <button type="button" aria-label="Fechar solicitação" disabled={saving} onClick={onClose} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><X size={20} aria-hidden /></button>
        </DialogHeader>
        {completed ? (
          <div role="status" className="space-y-3 px-5 py-8 text-center sm:px-6">
            <CheckCircle2 className="mx-auto size-9 text-primary" aria-hidden />
            <h3 className="font-semibold">{simulation ? "Pedido revisado" : "Solicitação enviada"}</h3>
            <p className="text-sm text-slate-600">{simulation ? "Nenhum dado foi enviado. Esta foi uma simulação da prévia." : `A ${agencyName} recebeu seu pedido e entrará em contato para confirmar a cotação.`}</p>
            <Button type="button" onClick={onClose}>Fechar</Button>
          </div>
        ) : (
          <form ref={form} onSubmit={handleRequest} className="space-y-4 px-5 py-5 sm:px-6">
            <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {row.airline && <p className="font-medium">{row.airline}</p>}
              {row.sample ? <p>Datas sob consulta</p> : <p>Ida <strong>{fmtDate(row.out)}</strong> · Volta <strong>{fmtDate(row.back)}</strong></p>}
              {returnRoute && <p className="text-xs">Trajeto da volta: {returnRoute}</p>}
              <div className="border-t border-slate-200 pt-2">
                <p className="text-xs font-medium text-slate-600">{row.estimated ? "Estimativa em reais do aéreo com taxas" : "Valor do aéreo com taxas"}</p>
                <p className="mt-0.5">{row.priceBrl == null ? <strong>Aéreo sob consulta</strong> : <><strong className="text-lg text-slate-950">{money.format(row.priceBrl)}</strong> por pessoa</>}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-700">(Somente aéreo. Hospedagem e traslados não incluídos.)</p>
              </div>
              <p className="text-xs">Horários, tarifa final e disponibilidade são confirmados na cotação.</p>
            </div>
            <p className="text-sm leading-relaxed text-slate-700"><strong>Hospedagem e traslados obrigatórios.</strong> A passagem não é vendida separadamente. A {agencyName} cota esses serviços à parte para montar o pacote completo.</p>
            <fieldset disabled={saving} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>Adultos<input className={field} name="adults" type="number" min={1} max={30} step={1} defaultValue={2} required /></label>
                <label className={label}>Crianças<input className={field} name="children" type="number" min={0} max={20} step={1} defaultValue={0} required /></label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>Perfil da hospedagem<select className={field} name="hotel" defaultValue="" required><option value="" disabled>Selecione uma opção</option>{hotels.map(h => <option key={h}>{h}</option>)}</select></label>
                <label className={label}>Forma de pagamento<select className={field} name="payment" defaultValue={payments[0]}>{payments.map(p => <option key={p}>{p}</option>)}</select></label>
              </div>
              <label className={label}>Hotel de preferência ou observações <span className="font-normal text-slate-600">(opcional)</span><textarea className={field + " min-h-20 py-2"} name="notes" maxLength={1000} placeholder="Ex.: perto da praia ou com café da manhã" /></label>
              {!preview && !accountCart && <>
                <label className={label}>Nome completo<input className={field} name="name" autoComplete="name" maxLength={200} required /></label>
                <p className="text-xs text-slate-600">Informe WhatsApp, e-mail ou os dois.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className={label}>WhatsApp com DDD<input className={field} name="phone" type="tel" autoComplete="tel-national" placeholder="(11) 99999-9999" onChange={e => { e.currentTarget.value = maskBrazilianPhone(e.currentTarget.value); }} /></label>
                  <label className={label}>E-mail<input className={field} name="email" type="email" autoComplete="email" maxLength={200} /></label>
                </div>
                <div className="hidden" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
                <label htmlFor={id} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                  <input id={id} name="consent" type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-primary" />
                  <span>Autorizo a {agencyName} a usar meus dados para responder a esta solicitação, conforme a <a href="/politicasdeprivacidade" target="_blank" rel="noopener noreferrer" className="underline">Política de Privacidade</a>.</span>
                </label>
              </>}
            </fieldset>
            <p className="text-xs leading-relaxed text-slate-600">O parcelamento em até 10× é uma preferência, sujeita à confirmação. {preview && "Nenhum dado é enviado nesta prévia."}</p>
            {(validation || error) && <p role="alert" className="text-sm text-destructive">{validation || error}</p>}
            {!accountCart && <>
            {preview ? <Button type="button" className="min-h-11 w-full" onClick={() => void handleRequest()}>Solicitar orçamento de voo com hotel</Button> :
              <Button type="submit" className="min-h-11 w-full" disabled={saving}>{saving ? "Enviando…" : "Solicitar orçamento de voo com hotel"}</Button>}
            </>}
            {!preview && <AddToTripButton disabled={saving} onAdded={onClose} build={() => { setValidation(""); const trip = tripRequest(); return trip ? { ...trip.request, details: undefined, notes: trip.notes } : null; }} />}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
