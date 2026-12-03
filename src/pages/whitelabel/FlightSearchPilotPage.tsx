import { FLIGHT_SEARCH_PILOT_FRAME } from "@/lib/flightSearchPilot";

export default function FlightSearchPilotPage() {
  return (
    <iframe
      src={FLIGHT_SEARCH_PILOT_FRAME}
      title="Piloto do buscador de passagens com hospedagem"
      sandbox="allow-scripts allow-forms"
      referrerPolicy="no-referrer"
      className="block h-[calc(100dvh-4rem)] min-h-[560px] w-full border-0"
    />
  );
}
