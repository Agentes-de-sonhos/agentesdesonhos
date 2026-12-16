import type { ItineraryBriefing } from "@/lib/itineraryBriefing";
import type { ItineraryAiDraft, ItineraryAiJourney } from "../../supabase/functions/itinerary-ai-compose/draft";
export { validateItineraryDraft, itineraryAiMissing, draftNights } from "../../supabase/functions/itinerary-ai-compose/draft";
export type { ItineraryAiDraft, ItineraryAiStage } from "../../supabase/functions/itinerary-ai-compose/draft";

const journey = (j: ItineraryAiJourney): ItineraryBriefing["arrival"] => ({
  mode: j.mode,
  ...(j.mode === "horario" ? { time: j.time } : {}),
  ...(j.mode === "periodo" && j.period ? { period: j.period } : {}),
  ...(j.place ? { place: j.place } : {}),
});

/**
 * Turn the reviewed conversation draft into the briefing the existing generator reads.
 * The outline agreed in the chat travels in the notes, within the generator's own limit.
 */
export function draftToBriefing(d: ItineraryAiDraft, client: { id: string; name: string }): ItineraryBriefing {
  const outline = d.outline.map(o => `${o.title}: ${o.detail}`).join(" | ");
  const notes = [d.notes, outline ? `Linha combinada com o agente: ${outline}` : ""].filter(Boolean).join("\n").slice(0, 1000);
  return {
    version: 1,
    client,
    origin: d.origin,
    startDate: d.start_date,
    endDate: d.end_date,
    adults: d.adults,
    children: d.children_ages.map(age => ({ age })),
    stages: d.stages.map(s => ({
      city: s.city,
      nights: s.nights,
      transportFromPrevious: s.transport,
      lodging: s.lodging === "definido" ? { mode: "definido", hotel: s.hotel } : { mode: s.lodging },
    })),
    mustInclude: d.must_include,
    avoid: d.avoid,
    essentialRequest: d.essential_request,
    commitments: d.commitments.map(c => ({ description: c.description, ...(c.date ? { date: c.date } : {}), ...(c.time ? { time: c.time } : {}) })),
    pace: d.pace,
    investment: { level: d.investment },
    interests: d.interests,
    ...(d.other_interest ? { otherInterest: d.other_interest } : {}),
    details: {
      ...(d.occasion ? { occasion: d.occasion } : {}),
      ...(d.accessibility ? { accessibility: d.accessibility } : {}),
      ...(d.breaks ? { breaks: d.breaks } : {}),
      ...(notes ? { notes } : {}),
    },
    arrival: journey(d.arrival),
    departure: journey(d.departure),
  };
}
