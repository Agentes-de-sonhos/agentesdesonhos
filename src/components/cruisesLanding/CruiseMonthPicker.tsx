import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { monthLabel } from "./cruisesModel";

const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export default function CruiseMonthPicker({ value, onChange, min }: { value: string[]; onChange: (months: string[]) => void; min: string }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(value[0]?.slice(0, 4) || min.slice(0, 4)));
  const toggle = (month: string) => onChange(value.includes(month) ? value.filter(m => m !== month) : [...value, month].sort());
  return <div className="cz-month-field cr-wide">
    <span id="cz-month-label">Meses de embarque (opcional)</span>
    <button type="button" className="cz-month-trigger" aria-labelledby="cz-month-label cz-month-value" aria-expanded={open} aria-controls="cz-month-panel" onClick={() => setOpen(v => !v)}>
      <CalendarDays aria-hidden="true" /><span id="cz-month-value">{value.length ? `${value.length} ${value.length === 1 ? "mês selecionado" : "meses selecionados"}` : "Escolher mês e ano"}</span>
    </button>
    <p className="cz-month-help">Pode escolher mais de um mês ou deixar a época em aberto.</p>
    {open && <div id="cz-month-panel" className="cz-month-panel" role="group" aria-label="Escolher meses de embarque">
      <div className="cz-month-year">
        <button type="button" aria-label="Ano anterior" disabled={year <= Number(min.slice(0, 4))} onClick={() => setYear(y => y - 1)}><ChevronLeft aria-hidden="true" /></button>
        <strong aria-live="polite">{year}</strong>
        <button type="button" aria-label="Próximo ano" onClick={() => setYear(y => y + 1)}><ChevronRight aria-hidden="true" /></button>
      </div>
      <div className="cz-month-grid">{months.map((label, i) => {
        const month = `${year}-${String(i + 1).padStart(2, "0")}`;
        return <button type="button" key={month} disabled={month < min} aria-label={`${label} de ${year}`} aria-pressed={value.includes(month)} onClick={() => toggle(month)}>{label}</button>;
      })}</div>
      <button type="button" className="cz-month-done" onClick={() => setOpen(false)}>Concluir seleção</button>
    </div>}
    {!!value.length && <ul className="cz-month-chips" aria-label="Meses selecionados">{[...value].sort().map(month => <li key={month}><span>{monthLabel(month)}</span><button type="button" aria-label={`Remover ${monthLabel(month)}`} onClick={() => toggle(month)}><X aria-hidden="true" /></button></li>)}</ul>}
  </div>;
}