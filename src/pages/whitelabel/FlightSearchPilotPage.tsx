import { FLIGHT_SEARCH_PILOT_FRAME } from "@/lib/flightSearchPilot";

export function ImmFlightSearchPilotPage() {
  return (
    <section className="min-w-0 space-y-3">
      <h1 className="text-xl font-semibold">Piloto de voo + hotel da IMM</h1>
      <p className="text-sm text-muted-foreground">
        Teste interno. O catálogo não é publicado e as cotações aqui são simulações: nenhum pedido é enviado.
      </p>
      <FlightSearchPilotPage immPreview />
    </section>
  );
}

export default function FlightSearchPilotPage({ immPreview = false } = {}) {
  return (
    <iframe
      src={immPreview ? FLIGHT_SEARCH_PILOT_FRAME + "#imm" : FLIGHT_SEARCH_PILOT_FRAME}
      title="Piloto do buscador de passagens com hospedagem"
      sandbox="allow-scripts allow-forms"
      referrerPolicy="no-referrer"
      className="block h-[calc(100dvh-4rem)] min-h-[560px] w-full border-0"
    />
  );
}
