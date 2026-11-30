import { createContext, useContext, useLayoutEffect } from "react";
import curtiLogo from "@/assets/ads-preview/briefing-20-v1-logo.png.asset.json";

const CURTI_HOSTS = new Set(["curtiviagens.com.br", "www.curtiviagens.com.br"]);

/** Only the Curti public itinerary, not home, quotes, wallets or other agencies. */
export function isCurtiItineraryStartup(hostname: string | null, pathname: string) {
  return !!hostname && CURTI_HOSTS.has(hostname) && /^\/roteiro\/[^/]+\/?$/.test(pathname);
}

/** The overlay lives outside every Suspense boundary and public-data request. */
export const CurtiItineraryStartupContext = createContext<(() => void) | null>(null);

export function useCurtiItineraryStartup(ready: boolean) {
  const finish = useContext(CurtiItineraryStartupContext);
  useLayoutEffect(() => {
    if (ready) finish?.();
  }, [finish, ready]);
  return finish !== null;
}

export function CurtiItineraryStartup() {
  return (
    <div role="status" aria-label="Carregando roteiro da Curti Viagens" data-curti-itinerary-startup
      className="fixed inset-0 z-[110] flex items-center justify-center bg-white">
      <img src={curtiLogo.url} alt="" width={220} height={80}
        className="h-20 w-auto max-w-[min(220px,80vw)] object-contain animate-brand-breathe motion-reduce:animate-none" />
    </div>
  );
}
