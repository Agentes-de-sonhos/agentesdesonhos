import { useState } from "react";
import { PlacesAutocomplete } from "@/components/ui/PlacesAutocomplete";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

/** Keep legacy text intact; store selected city names in the format used by quotes. */
export function OpportunityDestinations({ value, onChange, onPendingChange, initialSearch = "" }: {
  initialSearch?: string; value: string; onChange: (value: string) => void; onPendingChange: (pending: boolean) => void;
}) {
  const [draft, setDraft] = useState(initialSearch);
  const [cities, setCities] = useState<{ name: string; label: string }[]>(value ? [{ name: value, label: value }] : []);
  const update = (next: { name: string; label: string }[]) => {
    setCities(next); onChange(next.map((city) => city.name).join(", "));
  };
  return <div className="space-y-2">
    {cities.length > 0 && <div className="flex flex-wrap gap-2">
      {cities.map((city, i) => <div key={`${city.name}-${i}`} className="flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2 text-sm">
        <span>{city.label}</span>
        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" aria-label={`Remover destino ${city.label}`}
          onClick={() => update(cities.filter((_, index) => index !== i))}><X className="h-3.5 w-3.5" /></Button>
      </div>)}
    </div>}
    <PlacesAutocomplete value={draft} onChange={(text) => { setDraft(text); onPendingChange(!!text.trim()); }}
      onPlaceSelect={(city) => {
        const label = [city.name, city.secondary].filter(Boolean).join(", ");
        if (!cities.some((item) => item.name === city.name)) update([...cities, { name: city.name, label }]);
        setDraft(""); onPendingChange(false);
      }} placeType="city" fetchDetailsOnSelect={false} placeholder={cities.length ? "Adicionar outra cidade" : "Paris, França"} />
    <p className="text-xs text-muted-foreground">Selecione uma cidade da lista. Você pode adicionar mais de um destino.</p>
  </div>;
}
