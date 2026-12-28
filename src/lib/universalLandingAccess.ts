import { resolveSiteProfile } from "@/lib/agencySiteProfile";

/** Perfis com a landing /universal (opt-in por agência). */
const UNIVERSAL_LANDING_PROFILES = new Set(["dreamTripBriefing13", "viajeNaMagiaBriefing27", "viajeNaMagiaOfficial", "blessingBriefing31", "requinteBriefing26", "requinteOfficial", "jeViagensBriefing30", "jeViagensOfficial", "editorialRose", "editorialDmc", "mundoEmCoresBriefing14", "dricaOfficial", "dricaPresentation", "curtiViagensOfficial", "curtiViagensBriefing20", "essyaCurtiPreview", "essyaOfficial", "arenaBriefing23", "arenaOfficial", "pristurBriefing22", "pristurOfficial", "immOfficial", "karibuBriefing21", "karibuOfficial", "bardelliMundoPreview", "bardelliMundoOfficial", "bagagemNaMaoOfficial", "innovatiOfficial", "shoppingOfficial"]);

export function isUniversalLandingEnabled(hostname?: string | null): boolean {
  return UNIVERSAL_LANDING_PROFILES.has(resolveSiteProfile(hostname ?? "").key as string);
}

/** Conteúdo pessoal da Ju (foto, "Oi, eu sou a Ju", WhatsApp dela) só no perfil dela. */
export function isJuUniversalProfile(hostname?: string | null): boolean {
  return resolveSiteProfile(hostname ?? "").key === "editorialRose";
}
