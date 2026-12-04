import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmedDisneyDays, type DisneyEditorialShip } from "@/lib/cruiseShips/disneyEditorial";
import { dateLabel } from "@/lib/cruiseShips/itineraryGroups";

export function DisneyDraftRoutes({ ship, select }: { ship: DisneyEditorialShip; select: (id: string) => void }) {
  const [region, setRegion] = useState("");
  const [port, setPort] = useState("");
  const seasons = ship.routes.seasons.filter(s => (!region || s.region === region) && (!port || s.embarkation === port));
  // An example's region is never inferred from a list of calls; only the confirmed embarkation is filtered.
  const ports = [...new Set(seasons.map(s => s.embarkation))];
  const examples = ship.routes.examples.filter(e => (!port || port.split(" / ").includes(e.embarkation)) && (!region || ports.some(p => p.split(" / ").includes(e.embarkation))));
  return <div>
    <div className="dcl-route-filters">
      <label>Região<select aria-label="Região" value={region} onChange={e => { setRegion(e.target.value); setPort(""); }}><option value="">Todas as regiões</option>{[...new Set(ship.routes.seasons.map(s => s.region))].map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Porto de embarque<select aria-label="Porto de embarque" value={port} onChange={e => setPort(e.target.value)}><option value="">Todos os portos</option>{[...new Set(ship.routes.seasons.filter(s => !region || s.region === region).map(s => s.embarkation))].map(p => <option key={p}>{p}</option>)}</select></label>
    </div>
    <div className="dcl-season-list" aria-label="Temporadas">{seasons.map(s => <article key={`${s.period}/${s.region}`}>
      <div className="eyebrow">{s.period} · RESUMO DA TEMPORADA</div><h3>{s.region}</h3><p>{s.embarkation} · {s.nights} noites</p><p>{s.description}</p>
      <a className="textlink" href={s.source} target="_blank" rel="noopener noreferrer">Fonte da temporada ↗</a>
    </article>)}</div>
    <div className="eyebrow mt-10">EXEMPLOS DE PARTIDAS · NÃO É DISPONIBILIDADE EM TEMPO REAL</div>
    <div className="dcl-example-list" aria-label="Exemplos de partidas">{examples.map(e => {
      const days = confirmedDisneyDays(e);
      return <article key={`${e.date}/${e.label}`}>
        <div className="eyebrow">{dateLabel(e.date)} · {e.nights} NOITES</div><h3>{e.label}</h3>
        <p>Embarque: {e.embarkation}. Desembarque: {e.disembarkation}.</p>
        {days ? <details><summary>Ver dia a dia confirmado +</summary><ol className="day-list">{days.map(d => <li key={d.day}><span>Dia {d.day}</span><b>{d.port}</b></li>)}</ol></details>
          : e.portsOfCall.length > 0 ? <p>Escalas identificadas, sem ordem confirmada: {e.portsOfCall.join(" · ")}.</p>
            : <p>Somente o porto de embarque está confirmado nesta fonte. Consulte o itinerário completo; a ausência de escalas informadas não significa viagem sem escalas.</p>}
        {e.scenicExperience && <p>{e.scenicExperience} Experiência panorâmica ou trânsito, não escala de desembarque.</p>}
        {e.note && <p>{e.note}</p>}
        <p className="note">Data e escalas sujeitas a confirmação pela agência. Sem preço ou garantia de vagas.{e.sourceType === "folheto_disney_espelho_externo" ? " Folheto Disney em espelho externo: requer reconferência." : ""}</p>
        <a className="textlink" href={e.source} target="_blank" rel="noopener noreferrer">Fonte do exemplo ↗</a><br />
        <Button className="button" variant="default" onClick={() => select(`example:${e.date}:${e.label}`)}>Solicite seu orçamento</Button>
      </article>;
    })}</div>
    {!examples.length && <p className="note">Nenhum exemplo datado neste filtro; consulte as saídas da temporada com a agência.</p>}
  </div>;
}
