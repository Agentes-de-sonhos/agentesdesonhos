import { useState } from "react";
import { ImagePlus, Loader2, Search, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MAX_OFFER_DESTINATION_PHOTOS as MAX_PHOTOS, MAX_OFFER_PHOTO_CANDIDATES, offerDestinationPhotos, offerPhotoCaption, photoSourceName, type OfferDestinationPhoto } from "@/lib/offerDestinationPhotos";

type Choice = { photos: OfferDestinationPhoto[]; coverUrl: string };
type Props = Choice & {
  destination: string;
  onChange: (choice: Choice) => void;
};

function failedNote(r: { providers?: Record<string, string> }) {
  const down = (["unsplash", "pexels"] as const).filter((k) => r.providers?.[k] === "error" || r.providers?.[k] === "missing_key");
  return down.length === 1 ? ` (${down[0] === "unsplash" ? "Unsplash" : "Pexels"} não respondeu; mostrando a outra fonte)` : "";
}

export function OfferImagePicker({ destination, coverUrl, photos, onChange }: Props) {
  const query = destination.trim();
  const cover = coverUrl.trim();
  const hasManualCover = Boolean(cover && !photos.some((p) => p.url === cover));
  const selectionLimit = MAX_PHOTOS - (hasManualCover ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ query: string; photos: OfferDestinationPhoto[]; failed?: boolean; providers?: Record<string, string> }>();
  const current = result?.query === query ? result : undefined;

  async function search() {
    if (!query || busy) return;
    setBusy(true);
    setResult(undefined);
    try {
      const { data, error } = await supabase.functions.invoke("offer-destination-photos", { body: { destination: query, sources: "stock" } });
      if (error || !Array.isArray(data?.photos)) throw new Error("Invalid photo response");
      const candidates = offerDestinationPhotos(data.photos, MAX_OFFER_PHOTO_CANDIDATES).filter((p, index, all) => all.findIndex(({ id }) => id === p.id) === index);
      setResult({ query, photos: candidates, providers: data.providers && typeof data.providers === "object" ? data.providers : undefined });
    } catch {
      setResult({ query, photos: [], failed: true });
    } finally {
      setBusy(false);
    }
  }

  function add(photo: OfferDestinationPhoto) {
    if ((photos.length >= selectionLimit && photo.url !== cover) || photos.some((p) => p.id === photo.id || p.url === photo.url)) return;
    onChange({ photos: [...photos, photo], coverUrl: coverUrl.trim() || photo.url });
    // Registro de uso exigido pelo Unsplash, apenas ao escolher (nunca na pré-visualização).
    if (photo.source === "unsplash" && photo.downloadLocation) {
      void supabase.functions.invoke("offer-destination-photos", { body: { action: "unsplash_download", downloadLocation: photo.downloadLocation } }).catch(() => undefined);
    }
  }

  function remove(photo: OfferDestinationPhoto) {
    const next = photos.filter((p) => p.id !== photo.id);
    onChange({ photos: next, coverUrl: coverUrl.trim() === photo.url ? (next[0]?.url ?? "") : coverUrl });
  }

  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border border-border/70 bg-muted/25 p-3">
      <legend className="px-1.5 text-sm font-semibold text-foreground">Fotos do destino</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-md text-xs text-muted-foreground">
          Escolha até {MAX_PHOTOS} fotos, incluindo a capa da vitrine. Você também pode usar um link próprio. Sugestões do Unsplash e do Pexels. Nenhuma foto é escolhida automaticamente: confira cada imagem antes de selecionar e só use fotos sem pessoas reconhecíveis, inclusive ao fundo.
        </p>
        <Button type="button" size="sm" variant="outline" onClick={search} disabled={!query || busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Search className="size-4" aria-hidden="true" />}
          {busy ? "Buscando fotos…" : "Buscar fotos do destino"}
        </Button>
      </div>
      {!query && <p className="text-xs text-muted-foreground">Preencha o campo Destino para buscar.</p>}
      <div role="status" className="text-xs text-muted-foreground">
        {busy ? "Procurando fotos no Unsplash e no Pexels." : current?.failed
          ? "A busca de fotos não está disponível agora. Use o campo de link próprio da capa ou tente novamente mais tarde."
          : current?.photos.length === 0
            ? "Nenhuma foto adequada foi encontrada no Unsplash nem no Pexels. Use o campo de link próprio da capa ou tente o nome da cidade e do país."
            : current?.photos.length ? `${current.photos.length} sugestões para ${query}${failedNote(current)}.` : null}
      </div>

      {hasManualCover && photos.length >= selectionLimit && (
        <p className="text-xs text-muted-foreground">O link próprio já ocupa uma vaga. Para escolher outra foto, marque uma das selecionadas como capa ou remova uma foto.</p>
      )}

      {photos.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium">Selecionadas ({photos.length}/{selectionLimit})</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {photos.map((photo, index) => {
              const isCover = coverUrl.trim() === photo.url || (!coverUrl.trim() && index === 0);
              return (
                <li key={photo.id} className={`relative min-w-0 overflow-hidden rounded-lg border bg-background ${isCover ? "border-primary" : "border-border"}`}>
                  <img src={photo.url} alt={photo.alt} loading="lazy" className="aspect-video w-full bg-muted object-cover" />
                  <Button type="button" size="icon" variant="secondary" className="absolute right-1 top-1 size-8" aria-label={`Remover foto ${index + 1}: ${photo.alt}`} onClick={() => remove(photo)}>
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                  <div className="p-1.5">
                    {isCover ? (
                      <span className="flex min-h-8 items-center gap-1.5 px-2 text-xs font-semibold text-primary"><Star className="size-3.5" aria-hidden="true" /> Capa</span>
                    ) : (
                      <Button type="button" size="sm" variant="ghost" className="w-full justify-start px-2 text-xs" aria-label={`Usar foto ${index + 1} como capa: ${photo.alt}`} onClick={() => onChange({ photos, coverUrl: photo.url })}>
                        <Star className="size-3.5" aria-hidden="true" /> Usar como capa
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!!current?.photos.length && (
        <div className="space-y-3">
          <p className="text-xs font-medium">Sugestões — confira visualmente se não há pessoas reconhecíveis, inclusive ao fundo</p>
          {(["unsplash", "pexels", "commons"] as const).map((source) => {
            const group = current.photos.filter((p) => (p.source ?? "commons") === source);
            if (source === "commons" && group.length === 0) return null;
            const name = photoSourceName({ source });
            const status = current.providers?.[source];
            return (
              <section key={source} aria-label={`Sugestões do ${name}`} className="space-y-1.5">
                <h4 className="text-xs font-semibold text-foreground">Do {name} ({group.length})</h4>
                {group.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{status === "error" || status === "missing_key" ? `${name} não respondeu agora.` : `Nenhuma foto adequada no ${name}.`}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {group.map((photo) => {
                      const index = current.photos.indexOf(photo);
                      const selected = photos.some((p) => p.id === photo.id || p.url === photo.url);
                      return (
                        <li key={photo.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
                          <img src={photo.url} alt={photo.alt} loading="lazy" className="aspect-video w-full bg-muted object-cover" />
                          <div className="grid gap-1.5 p-1.5">
                            <p className="line-clamp-2 text-xs font-medium text-foreground">{offerPhotoCaption(photo)}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              Foto de {photo.authorUrl ? <a href={photo.authorUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">{photo.author}</a> : photo.author}
                              {" no "}<a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">{name}</a>
                            </p>
                            <Button type="button" size="sm" variant="outline" className="w-full px-1.5 text-xs" disabled={selected || (photos.length >= selectionLimit && photo.url !== cover)} aria-label={`${selected ? "Selecionada" : "Selecionar foto"} ${index + 1}: ${photo.alt}`} onClick={() => add(photo)}>
                              <ImagePlus className="size-3.5" aria-hidden="true" />
                              {selected ? "Selecionada" : "Selecionar"}
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
