import { useState, type ReactNode } from "react";
import { mapGooglePlaceReviews, type GooglePlaceReviews } from "@/lib/agencyGoogleReviews";
import type { HotelReview } from "./types";

export function VilaGaleGoogleReviews({ slug, renderReviews }: {
  slug: string;
  renderReviews: (reviews: HotelReview[]) => ReactNode;
}) {
  const [phase, setPhase] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [data, setData] = useState<GooglePlaceReviews | null>(null);

  async function loadReviews() {
    if (phase !== "idle") return;
    setPhase("loading");
    const base = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    try {
      if (!base || !key) throw new Error("unavailable");
      const response = await fetch(`${base}/functions/v1/google-place-reviews`, {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
        headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ resortSlug: slug }),
      });
      const raw = response.ok ? await response.json() : null;
      const mapped = mapGooglePlaceReviews(raw);
      if (!mapped) throw new Error("unavailable");
      setData(mapped);
      setPhase("ready");
    } catch {
      setPhase("error");
    }
  }

  const reviews = (data?.reviews ?? []).flatMap((x): HotelReview[] => x.text ? [{
    author: x.authorName, text: x.text, authorUrl: x.authorUrl ?? undefined,
    relativeTime: x.relativeTime ?? undefined, rating: x.rating ?? undefined,
  }] : []);
  return (
    <div className="mt-3">
      {phase === "idle" && <button type="button" onClick={loadReviews} className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-muted">Ler comentários do Google Maps</button>}
      {phase === "loading" && <p role="status" className="text-sm text-muted-foreground">Carregando comentários…</p>}
      {phase === "error" && <p role="status" className="text-sm text-muted-foreground">Comentários indisponíveis aqui no momento. Use o link acima para consultar as avaliações.</p>}
      {phase === "ready" && reviews.length === 0 && <p role="status" className="text-sm text-muted-foreground">O Google não retornou comentários para exibir.</p>}
      {reviews.length > 0 && <>{renderReviews(reviews)}
        <p className="mt-3 text-xs font-medium text-muted-foreground">Google Maps · comentários selecionados pelo Google</p>
        <a className="text-xs text-primary underline" href="https://support.google.com/contributionpolicy/answer/7400114?hl=pt-BR" target="_blank" rel="noopener noreferrer">Política de avaliações</a>
        {data?.attributions.map(({ provider, providerUri }) => <p key={provider} className="mt-1 text-xs text-muted-foreground">{providerUri ? <a target="_blank" rel="noopener noreferrer" href={providerUri}>{provider}</a> : provider}</p>)}
      </>}
    </div>
  );
}
