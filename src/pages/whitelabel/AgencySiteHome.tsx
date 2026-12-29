import { jePhotoCreditRows } from "@/lib/jeViagensReview";
import { usesBriefingFirstFold } from "@/lib/briefingFirstFold";
import { KaribuVilaGale } from "@/components/whitelabel/KaribuTravelSections";
import { KARIBU_TRAVEL_PHOTOS, karibuHighlightPhotoRows } from "@/lib/karibuTravelHighlights";
import { standardFlightAgency, usesSiteStandard } from "@/lib/siteStandard";
import { BagagemHighlightPhotoCredits } from "@/components/whitelabel/BagagemHighlightPhotoCredits";
import { dreamTripAvailableFlights, dreamTripAvailableOffers, isDreamTripPreviewHost } from "@/lib/dreamTripCatalog";
import { CAR_RENTAL_PATH, TRAVEL_INSURANCE_PATH } from "@/lib/agencyServiceLandings";
import { dreamTripBannerPhotos, dreamTripHighlightPhotoRows } from "@/lib/dreamTripHighlightPhotos";
import { KaribuHighlightPhotoCredits } from "@/components/whitelabel/KaribuHighlightPhotoCredits";
import bagagemMendozaVendimia from "@/assets/elas-viajam/mendoza-vendimia-2027-0.webp.asset.json";
import ImmFlightSpotlight from "@/components/whitelabel/flight/ImmFlightSpotlight";
import { additionalFlightAgencyForHost, isDestinosJuFlightHost, isImmFlightHomePreview } from "@/lib/immFlightSpotlight";
import { resortsMapPaletteForProfile } from "@/components/resorts-brasil/InnovatiResortsMapSvg";
import { InnovatiPartnersCarousel } from "@/components/whitelabel/InnovatiPartnersCarousel";
import { InnovatiFounderPreview } from "@/components/whitelabel/InnovatiFounder";
import { ClubMedSnowHomeSection } from "@/components/whitelabel/ClubMedSnowHomeSection";
import { generatorPreviewContext } from "@/lib/siteGeneratorPreviewRegistry";
import curtiCaribeCancun from "@/assets/whitelabel/curti-caribe-cancun.png.asset.json";
import curtiFozIguacu from "@/assets/whitelabel/curti/curti-foz-iguacu.png.asset.json";
import curtiCruzeiros from "@/assets/whitelabel/curti/curti-cruzeiros.png.asset.json";
import curtiNovaYork from "@/assets/whitelabel/curti-nova-york.jpg.asset.json";
import dricaLondon from "@/assets/presentation/drica/london.jpg.asset.json";
import dricaJapan from "@/assets/presentation/drica/japan.jpg.asset.json";
import dricaPrague from "@/assets/presentation/drica/prague-city.jpg.asset.json";
import capitaisItaliaHero from "@/assets/circuits/capitais-italia-hero.jpg";
import { VisitedFlagsCarousel } from "@/components/whitelabel/VisitedFlagsCarousel";
import { BrazilResortsMap } from "@/components/resorts-brasil/BrazilResortsMap";
import { CurtiGtaInsuranceBanner } from "@/components/whitelabel/CurtiGtaInsuranceBanner";
import { AgencyFaqContact } from "@/components/whitelabel/AgencyFaqContact";
import { resolveFaqDestination } from "@/lib/agencyFaqContact";
import { resolveSiteContacts } from "@/lib/agencySiteContacts";
import { AgencyResortsSection } from "@/components/resorts-brasil/AgencyResortsSection";
import { ParaisoBrasilMapSection } from "@/components/whitelabel/ParaisoBrasilMapSection";
import paraisoBrasilHotels from "@/data/paraiso/brasil-sofisticado-vitrine.json";
import { useAgencyResortCuration } from "@/lib/resortCuration";
import { AgencySportsEventsSection } from "@/components/whitelabel/AgencySportsEventsSection";
import { AgencySportsRequestDialog, type SportsEventChoice } from "@/components/whitelabel/AgencySportsRequestDialog";
import { RCA_HOME_ORDER, usesSharedRcaHome } from "@/lib/agencySharedRcaShowcase";
import { OfferCard, usePublicOffers } from "@/pages/whitelabel/AgencyOffersPage";
import { offerInChannel } from "@/lib/offers";
import { OrlandoTicketsSection } from "@/components/orlando/OrlandoTicketsSection";
import { safeWhatsappGroupUrl } from "@/lib/agencyInspirationLead";
import { SocialStrip } from "@/components/whitelabel/SocialStrip";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Plane, BedDouble, Car, Bus, Ticket, ShieldCheck, Ship, Compass,
  MessageCircle, ArrowRight, Sparkles, ChevronLeft, ChevronRight, Mail,
  MapPin, CheckCircle2, Quote, Route, UserRound, Users, FileCheck2, LifeBuoy, Handshake,
  Award, Play, Pause, Bed, Waves, UtensilsCrossed, Wine,


} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BrandText } from "@/components/ui/brand-text";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious,
} from "@/components/ui/carousel";
import { supabase } from "@/integrations/supabase/client";
import {
  type AgencyDomainInfo,
  agencyDisplayName,
  agencyWhatsappNumber,
} from "@/lib/agencyDomains";
import { AgencyQuickQuote } from "@/components/whitelabel/AgencyQuickQuote";
import { AgencyFeaturedExperienceSection } from "@/components/whitelabel/AgencyFeaturedExperienceSection";
import { AgencyOffersHomeSection } from "@/components/whitelabel/AgencyOffersHomeSection";
import { hasReplicatedOffersHome, destinosJuOfferHomeOrder } from "@/lib/offerReplicaPresentation";
import { DreamTripTestimonials } from "@/components/whitelabel/DreamTripTestimonials";
import { STANDARD_CRUISE_COMPANIES } from "@/lib/goldStandardSiteTemplate";
import { CruiseSeasonHomeTeaser } from "@/components/cruise-season/CruiseSeasonHomeTeaser";
import { CruiseSeasonAuthorityBlock, CruiseSeasonHelp } from "@/components/cruise-season/CruiseSeasonAuthorityBlock";
import { NovemberHomeTeaser } from "@/components/campaign/NovemberHomeTeaser";
import { MUNDO_NOVEMBER_CAMPAIGN_PUBLIC } from "@/lib/mundoNovemberCampaign";
import { PinkFridayHome } from "@/components/campaign/PinkFriday";
import { pinkFridayMode } from "@/lib/pinkFriday";

/** Seção sintética (só O Mundo em Cores), fora do catálogo de seções. */
const CRUISE_SEASON_TEASER_KEY = "cruiseSeasonTeaser" as AgencySectionKey;
const DREAM_TRIP_SERVICES_KEY = "dreamTripServices" as AgencySectionKey;
const DREAM_TRIP_TESTIMONIALS_KEY = "dreamTripTestimonials" as AgencySectionKey;
const SHARED_RCA_VISA_KEY = "sharedRcaVisa" as AgencySectionKey;
const BAGAGEM_FLIGHT_SEARCH_KEY = "bagagemFlightSearch" as AgencySectionKey;
const MUNDO_CLUB_MED_KEY = "mundoClubMed" as AgencySectionKey;
const NOVEMBER_TEASER_KEY = "novemberTeaser" as AgencySectionKey;
const PINK_FRIDAY_TEASER_KEY = "pinkFridayTeaser" as AgencySectionKey;
import { AgencyDmcSection } from "@/components/whitelabel/AgencyDmcSection";
import { AgencyVisaConsultSection } from "@/components/whitelabel/AgencyVisaConsultSection";
import { UsVisaHomeTeaser } from "@/components/whitelabel/UsVisaHomeTeaser";
import { AgencyCampaignRail } from "@/components/whitelabel/AgencyCampaignRail";
import { DifferentialGalleryDialog } from "@/components/whitelabel/DifferentialGalleryDialog";
import { AgencyInspirationDialog } from "@/components/whitelabel/AgencyInspirationDialog";
import { AgencyGoogleReviewsSection } from "@/components/whitelabel/AgencyGoogleReviewsSection";
import { isGoogleReviewsEnabled } from "@/lib/agencyGoogleReviews";
import { useAgencyGoogleReviews } from "@/hooks/useAgencyGoogleReviews";
import { buildAgencyJsonLd } from "@/lib/agencySiteJsonLd";
import {
  AGENCY_HIGHLIGHTS_LABEL, DEFAULT_DIFFERENTIALS, DEFAULT_FAQ, DEFAULT_HIGHLIGHTS,
  normalizeInstitutionalText,
  resolveDestinations, resolveDmc, resolveHeroSlides, resolveModules, resolveSections,
  type AgencySectionKey, type AgencySectionOverride,
} from "@/lib/agencySiteConfig";
import { resolveSiteProfile, type AgencySectionCopy } from "@/lib/agencySiteProfile";
import { primaryRequestServices } from "@/lib/agencySiteRequests";
import { isEditorialTheme, siteContainer } from "@/lib/agencySiteTheme";
import { isMundoSeoHost } from "@/lib/mundoSeo";
import { SEO } from "@/components/seo/SEO";
import { resolveAgencySharePreview } from "@/lib/agencySharePreview";
import heroPraia from "@/assets/whitelabel/hero-praia.jpg";
import heroLuxo from "@/assets/whitelabel/hero-luxo.jpg";
import heroFae from "@/assets/whitelabel/hero-fae.jpg";
import destinoLitoral from "@/assets/whitelabel/destino-litoral.jpg";
import destinoResort from "@/assets/whitelabel/destino-resort.jpg";
import destinoCruzeiro from "@/assets/whitelabel/destino-cruzeiro.jpg";
import destinoEuropa from "@/assets/whitelabel/destino-europa.jpg";
import destinoParques from "@/assets/whitelabel/destino-parques.jpg";
import destinoSafari from "@/assets/whitelabel/destino-safari.jpg";
import destinoDouro from "@/assets/whitelabel/destino-douro.jpg";
import destinoVilla from "@/assets/whitelabel/destino-villa.jpg";
import paraisoFoundersPortrait from "@/assets/whitelabel/paraiso-founders-portrait.png.asset.json";
import paraisoHeroAmalfi from "@/assets/whitelabel/paraiso-hero-amalfi.png.asset.json";
import paraisoHeroLago from "@/assets/whitelabel/paraiso-hero-lago.png.asset.json";
import paraisoHeroTanzania from "@/assets/whitelabel/paraiso-hero-tanzania.png.asset.json";
import paraisoHeroEslovenia from "@/assets/whitelabel/paraiso-hero-eslovenia.png.asset.json";
import paraisoHeroBoraBora from "@/assets/whitelabel/paraiso-hero-bora-bora.mp4.asset.json";
import paraisoHeroRiviera from "@/assets/whitelabel/paraiso-hero-riviera.mp4.asset.json";
import paraisoHeroAurora from "@/assets/whitelabel/paraiso-hero-aurora.mp4.asset.json";
import luxpertsForbesLogo from "@/assets/whitelabel/luxperts-forbes.png.asset.json";

/** Vídeo opcional por foto de slide (a foto vira o poster). Só Paraíso e O Mundo em Cores usam. */
const HERO_VIDEO_BY_IMAGE: Record<string, string> = {
  [paraisoHeroAmalfi.url]: paraisoHeroBoraBora.url,
  [paraisoHeroTanzania.url]: paraisoHeroRiviera.url,
  [paraisoHeroEslovenia.url]: paraisoHeroAurora.url,
  [mundoHeroGrupoVideo.url]: mundoHeroGrupoVideo.url,
  [mundoHeroEuropaVideo.url]: mundoHeroEuropaVideo.url,
  [mundoHeroDesenhadaVideo.url]: mundoHeroDesenhadaVideo.url,
};
import destinoGastronomia from "@/assets/whitelabel/destino-gastronomia.jpg";
import destinoBrasil from "@/assets/whitelabel/destino-brasil.jpg";
import destinoLuaDeMel from "@/assets/whitelabel/destino-luademel.jpg";
import destinoNorteAfrica from "@/assets/whitelabel/destino-norte-africa.jpg";
import destinoEscandinavia from "@/assets/whitelabel/destino-escandinavia.jpg";
import destinoGrupos from "@/assets/whitelabel/destino-grupos.jpg";
import disneyWishCruise from "@/assets/whitelabel/destinos-com-a-ju/disney-wish-cruise.mp4.asset.json";
import legendOfTheSeas from "@/assets/whitelabel/destinos-com-a-ju/legend-of-the-seas.mp4.asset.json";
import mscWorldAmerica from "@/assets/whitelabel/destinos-com-a-ju/msc-world-america.mp4.asset.json";
import norwegianLuna from "@/assets/whitelabel/destinos-com-a-ju/norwegian-luna.mp4.asset.json";
import destinosStorefrontFront from "@/assets/whitelabel/destinos-com-a-ju/storefront-front-v2.png.asset.json";
import destinoEuropaCastelo from "@/assets/whitelabel/destino-europa-neuschwanstein-2.jpg.asset.json";
import destinoCaribeMexico from "@/assets/whitelabel/destinos-com-a-ju/destino-caribe-mexico.jpg.asset.json";
import slPortugal from "@/assets/whitelabel/100-limites/destino-portugal-torre-belem.jpg.asset.json";
import slNoronha from "@/assets/whitelabel/100-limites/destino-fernando-noronha.jpg.asset.json";
import slCancun from "@/assets/whitelabel/100-limites/destino-cancun.jpg.asset.json";
import slMendoza from "@/assets/whitelabel/100-limites/destino-mendoza.jpg.asset.json";
import destinoOrlandoMk from "@/assets/whitelabel/destinos-com-a-ju/destino-orlando-mk.avif.asset.json";
import disneyMagicKingdomOfficial from "@/assets/disney/official/magic-kingdom.jpg.asset.json";
import destinoCruzeiroWish from "@/assets/whitelabel/destinos-com-a-ju/destino-cruzeiro-disney-wish.avif.asset.json";
import destinoNordesteResort from "@/assets/whitelabel/destinos-com-a-ju/destino-nordeste-resort.jpg.asset.json";
import { AgencyPhotoMural } from "@/components/whitelabel/AgencyPhotoMural";
import mscSeaviewExterior from "@/assets/cruise-season/msc-seaview-exterior.jpg";
import bardelliDisneyDestiny from "@/assets/disney-cruise-drafts/disney-destiny-destiny-candidato-1.jpg.asset.json";
import bardelliNannaiMuroAlto from "@/assets/hotel-nannai/p0.jpg";
import iberostarPraiaDoForte from "@/assets/ads-preview/iberostar-praia-do-forte.avif.asset.json";
import arenaIberostarLicensed from "@/assets/ads-preview/arena/iberostar-bahia.webp.asset.json";
import arenaRafaelMickey from "@/assets/arena-rafael-mickey-orlando.jpg.asset.json";
import arenaNoronha from "@/assets/ads-preview/arena/noronha-banner-panoramico.png.asset.json";
import arenaMontanhas from "@/assets/ads-preview/arena/montanhas-banner-panoramico.png.asset.json";
import arenaMontBlanc from "@/assets/ads-preview/arena/mont-blanc-chamonix.webp.asset.json";
import arenaMatterhorn from "@/assets/ads-preview/arena/matterhorn-zermatt.webp.asset.json";
import arenaPuntaCana from "@/assets/ads-preview/arena/punta-cana-resort.webp.asset.json";
import arenaAlpesUser from "@/assets/ads-preview/arena/arena-alpes-franceses-novo.png.asset.json";
import arenaSuicaUser from "@/assets/ads-preview/arena/arena-suica-novo.png.asset.json";
import arenaVenezaUser from "@/assets/ads-preview/arena/arena-veneza-italia-novo.png.asset.json";
import arenaResortsUser from "@/assets/ads-preview/arena/arena-resorts-brasil-novo.png.asset.json";
import arenaCaribeUser from "@/assets/ads-preview/arena/arena-caribe-all-inclusive-novo.png.asset.json";
import arenaVarennaLicensed from "@/assets/ads-preview/arena/varenna-commercial.webp.asset.json";
import arenaRafaelSnow from "@/assets/hero-rafael-neve.webp.asset.json";
import heroVarenna from "@/assets/whitelabel/destinos-com-a-ju/hero-varenna-lago-como.webp.asset.json";
import mundoHeroGrupoVideo from "@/assets/whitelabel/mundo-hero-grupo.mp4.asset.json";
import mundoHeroEuropaVideo from "@/assets/whitelabel/mundo-hero-europa.mp4.asset.json";
import mundoHeroEuropaFoto from "@/assets/whitelabel/mundo-hero-europa-kotor.jpg.asset.json";
import mundoHeroGrupoFoto from "@/assets/whitelabel/mundo-hero-grupo.png.asset.json";
import mundoHeroDesenhadaVideo from "@/assets/whitelabel/mundo-hero-desenhada.mp4.asset.json";
import mundoHeroPlacasFoto from "@/assets/whitelabel/mundo-hero-placas.png.asset.json";
import heroSantoriniShip from "@/assets/whitelabel/destinos-com-a-ju/hero-santorini-navio.webp.asset.json";
import mundoGreciaVanessa from "@/assets/whitelabel/mundo-grecia-vanessa.jpg.asset.json";
import { LUNA_OFFICIAL_SHIP_VIEW } from "@/lib/cruiseShips/norwegianLunaPreviewMedia";
import { OFFICIAL_SNOW_PHOTOS } from "@/lib/clubMedSnow/photos";
import curtiHolambra from "@/assets/whitelabel/curti/holambra.png.asset.json";
import essyaMural from "@/assets/whitelabel/essya-mural-destinos-topo.jpg.asset.json";
import heroAirportTraveler from "@/assets/whitelabel/destinos-com-a-ju/hero-viajante-aeroporto.webp.asset.json";
import heroJuMagicKingdom from "@/assets/whitelabel/destinos-com-a-ju/hero-ju-magic-kingdom.png.asset.json";
import bannerAmanda100Limites from "@/assets/whitelabel/100-limites/banner-amanda-lisboa-bonde.png.asset.json";
import destinosStorefrontSide from "@/assets/whitelabel/destinos-com-a-ju/storefront-side.webp.asset.json";
import { useAgencyBrandTheme } from "@/lib/useAgencyBrandTheme";
import { agencyBrandInput, isCurtiSiteHostname, isImmHostname } from "@/lib/agencyDomains";
import { agencyContextHref, agencySiteHref } from "@/lib/agencyContextLink";
import { presentationBlogPosts } from "@/lib/presentationBlogPosts";
import { usePublicBlogList, usePublicBlogStatus } from "@/hooks/usePublicBlog";
import {
  AGENCY_CARD_DESCRIPTION_CLASS,
  AGENCY_CARD_TITLE_CLASS,
  AGENCY_HERO_COPY_CLASS,
  AGENCY_HERO_SUBTITLE_CLASS,
  AGENCY_HERO_TITLE_CLASS,
  AGENCY_HERO_TITLE_LIGHT_CLASS,
  AGENCY_SECTION_HEADING_CLASS,
  AGENCY_SECTION_SUBTITLE_CLASS,
  AGENCY_SECTION_TITLE_CLASS,
  AGENCY_SECTION_EYEBROW_CLASS,
} from "@/lib/agencySiteTypography";

/** Image slots referenced by the editorial config (config stays asset-free). */
const DESTINATION_IMAGES: Record<string, string> = {
  ...KARIBU_TRAVEL_PHOTOS,
  jeCalifornia: "/je-viagens/destaques/california.webp",
  jeChina: "/je-viagens/destaques/china.webp",
  innovatiMscSeaview: mscSeaviewExterior,
  innovatiGramadoPortico: "/innovati-travel/gramado-portico.webp",
  innovatiJalapaoFervedouro: "/innovati-travel/jalapao-fervedouro.webp",
  innovatiJalapao: "/innovati-travel/dunas-jalapao.webp",
  innovatiIguacu: "/innovati-travel/iguacu-ilustracao.svg",
  innovatiNorthAmerica: "/innovati-travel/america-do-norte-ilustracao.svg",
  pristurHeroDisney: "/pristur/hero-disney.jpg",
  pristurHeroCruzeiros: "/pristur/hero-cruzeiros.jpg",
  pristurHeroCaribe: "/pristur/hero-caribe.jpg",
  pristurPuntaCana: "/pristur/destino-punta-cana.jpg",
  pristurGramado: "/pristur/destino-gramado.jpg",
  pristurDisneyPartners: disneyMagicKingdomOfficial.url,
  // Palácio Belvedere, Viena — Alessio Medini / Pexels (https://www.pexels.com/photo/belvedere-palace-5997778/; https://www.pexels.com/license/).
  immViennaNight: "/imm/viena-belvedere-medini-5997778.webp",
  immCruise: "/imm/hero-cruzeiros.jpg",
  dreamTripBannerPorto: "/dream-trip/banners/porto.webp",
  dreamTripBannerMiami: "/dream-trip/banners/miami.webp",
  dreamTripBannerSaona: "/dream-trip/banners/saona.webp",
  dreamTripPorto: "/dream-trip/destaques/porto-de-galinhas.webp",
  dreamTripNatal: "/dream-trip/destaques/natal.webp",
  dreamTripRio: "/dream-trip/destaques/rio-de-janeiro.webp",
  dreamTripBuenosAires: "/dream-trip/destaques/buenos-aires.webp",
  dreamTripCancun: "/pilotos/voo-hotel/photos/cun.webp",
  dreamTripSantiago: "/pilotos/voo-hotel/photos/scl.webp",
  // Machu Picchu: Brian Yang / Unsplash (DjfB4iRdF9g), landscape crop.
  immMachuPicchu: "/imm/machu-picchu-brian-yang.webp",
  immLesteEuropeu: "/imm/viena-foto-original.webp",
  immDisneyCastle: disneyMagicKingdomOfficial.url,
  bagagemOrlandoMarcia: "/bagagem-na-mao/marcia-castelo-orlando.webp",
  bagagemDisneyCruise: "/bagagem-na-mao/marcia-cruzeiro-disney.webp",
  bagagemCanada: "/bagagem-na-mao/canada-lago-moraine.webp",
  bagagemPisa: "/bagagem-na-mao/pisa-eva-hamitaj.webp",
  bagagemPisaHero: "/bagagem-na-mao/pisa-europa-ilustrativa.webp",
  bagagemCasteloCinderela: "/bagagem-na-mao/castelo-cinderela-poppy-martinez.webp",
  bagagemMendozaVendimia: bagagemMendozaVendimia.url,
  bagagemIberostarWaves: "/resorts/iberostar-bahia/0.jpg",
  arenaRafaelSnow: arenaRafaelSnow.url,
  arenaIberostarLicensed: arenaIberostarLicensed.url,
  arenaVarennaLicensed: arenaVarennaLicensed.url,
  arenaNoronha: arenaNoronha.url,
  arenaMontanhas: arenaMontanhas.url,
  arenaRafaelMickey: arenaRafaelMickey.url,
  arenaMontBlanc: arenaMontBlanc.url,
  arenaMatterhorn: arenaMatterhorn.url,
  arenaPuntaCana: arenaPuntaCana.url,
  arenaAlpesUser: arenaAlpesUser.url,
  arenaSuicaUser: arenaSuicaUser.url,
  arenaVenezaUser: arenaVenezaUser.url,
  arenaResortsUser: arenaResortsUser.url,
  arenaCaribeUser: arenaCaribeUser.url,
  dricaLondon: dricaLondon.url, dricaJapan: dricaJapan.url, dricaPrague: dricaPrague.url,
  litoral: destinoLitoral,
  resort: destinoResort,
  cruzeiro: destinoCruzeiro,
  europa: destinoEuropa,
  capitaisItalia: capitaisItaliaHero,
  europaCastelo: destinoEuropaCastelo.url,
  caribeMexico: destinoCaribeMexico.url,
  // Só Curti Viagens usa (cards Caribe e Brasil).
  curtiCaribe: curtiCaribeCancun.url,
  curtiBrasil: curtiFozIguacu.url,
  curtiCruzeiros: curtiCruzeiros.url,
  curtiNovaYork: curtiNovaYork.url,
  orlandoMagicKingdom: destinoOrlandoMk.url,
  portugalBelem: slPortugal.url,
  fernandoNoronha: slNoronha.url,
  cancun: slCancun.url,
  mendoza: slMendoza.url,
  cruzeiroDisneyWish: destinoCruzeiroWish.url,
  nordesteResort: destinoNordesteResort.url,
  iberostarPraiaDoForte: iberostarPraiaDoForte.url,
  bardelliDisneyDestiny: bardelliDisneyDestiny.url,
  bardelliNannaiMuroAlto,
  heroVarenna: heroVarenna.url,
  heroSantoriniShip: heroSantoriniShip.url,
  heroMundoGrupoVideo: mundoHeroGrupoVideo.url,
  heroMundoEuropaVideo: mundoHeroEuropaVideo.url,
  // Só O Mundo em Cores usa (slide 2, foto).
  heroMundoEuropaFoto: mundoHeroEuropaFoto.url,
  // Só O Mundo em Cores usa (slide 3, foto).
  heroMundoGrupoFoto: mundoHeroGrupoFoto.url,
  // Só O Mundo em Cores usa (card Grécia em Boa Companhia).
  mundoGreciaVanessa: mundoGreciaVanessa.url,
  // Só O Mundo em Cores usa (card Cruzeiros com a NCL).
  mundoNclDestaque: LUNA_OFFICIAL_SHIP_VIEW,
  // Vista da varanda sobre as montanhas (seleção editorial do acervo oficial).
  mundoClubMedNeve: OFFICIAL_SNOW_PHOTOS["val-thorens-sensations"][3].url,
  heroMundoDesenhadaVideo: mundoHeroDesenhadaVideo.url,
  // Só O Mundo em Cores usa (slide 1, foto das placas tropicais).
  heroMundoPlacasFoto: mundoHeroPlacasFoto.url,
  heroAirportTraveler: heroAirportTraveler.url,
  curtiHolambra: curtiHolambra.url,
  essyaMural: essyaMural.url,
  heroJuMagicKingdom: heroJuMagicKingdom.url,
  parques: destinoParques,
  safari: destinoSafari,
  requinteSafari: "/requinte-turismo/safari-banner.webp",
  requinteNeve: "/requinte-turismo/neve.svg",
  douro: destinoDouro,
  villa: destinoVilla,
  paraisoFounders: paraisoFoundersPortrait.url,
  paraisoAmalfi: paraisoHeroAmalfi.url,
  paraisoLago: paraisoHeroLago.url,
  paraisoTanzania: paraisoHeroTanzania.url,
  paraisoEslovenia: paraisoHeroEslovenia.url,
  gastronomia: destinoGastronomia,
  brasil: destinoBrasil,
  luademel: destinoLuaDeMel,
  destinosStorefrontFront: destinosStorefrontFront.url,
  destinosStorefrontSide: destinosStorefrontSide.url,
  norteafrica: destinoNorteAfrica,
  escandinavia: destinoEscandinavia,
  grupos: destinoGrupos,
  amanda100Limites: bannerAmanda100Limites.url,
};

/** Slots de imagem de hero (fallback quando a agência não tem capa própria). */
const HERO_IMAGES: Record<string, string> = {
  praia: heroPraia,
  luxo: heroLuxo,
  requinteSafari: "/requinte-turismo/safari-banner.webp",
  fae: heroFae,
  europa: destinoEuropa,
};

const AUTHORITY_VIDEOS: Record<string, string> = {
  disneyWishCruise: disneyWishCruise.url,
  legendOfTheSeas: legendOfTheSeas.url,
  mscWorldAmerica: mscWorldAmerica.url,
  norwegianLuna: norwegianLuna.url,
};

function formatMediaTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mm = Math.floor(total / 60);
  const ss = total % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

function AuthorityMedia({ video, image, label }: { video?: string; image: string; label?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [, setMuted] = useState(true);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  // Som liga ao entrar na seção e desliga ao sair; navegadores podem exigir
  // um clique prévio do visitante antes de permitir áudio automático.
  useEffect(() => {
    const element = videoRef.current;
    if (!element || !video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          element.muted = false;
          setMuted(false);
          void element.play().catch(() => {
            element.muted = true;
            setMuted(true);
            void element.play().catch(() => undefined);
          });
        } else {
          element.muted = true;
          setMuted(true);
          element.pause();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [video]);

  if (!video) {
    return <img src={image} alt={label ? `${label} — cruzeiro em alto-mar` : "Cruzeiro em alto-mar"} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />;
  }

  const seek = (value: number) => {
    const element = videoRef.current;
    if (!element) return;
    element.currentTime = value;
    setCurrent(value);
  };

  return (
    <div className="relative overflow-hidden rounded-xl">
      <video
        ref={videoRef}
        src={video}
        poster={image}
        aria-label={label ? `${label} em alto-mar` : "Cruzeiro em alto-mar"}
        muted
        loop
        playsInline
        preload="metadata"
        className="aspect-[4/3] w-full object-cover"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
      />
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8 text-white">
        <button
          type="button"
          onClick={() => {
            const element = videoRef.current;
            if (!element) return;
            if (element.paused) void element.play().catch(() => undefined);
            else element.pause();
          }}
          aria-label={playing ? "Pausar vídeo" : "Reproduzir vídeo"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/20 backdrop-blur transition hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </button>
        <span className="shrink-0 text-xs tabular-nums">{formatMediaTime(current)}</span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(current, duration || 0)}
          onChange={(event) => seek(Number(event.target.value))}
          aria-label="Linha do tempo do vídeo"
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/30 accent-white"
        />
        <span className="shrink-0 text-xs tabular-nums">{formatMediaTime(duration)}</span>
      </div>
    </div>
  );
}

/**
 * Galeria editorial de vídeos de cruzeiro: nome do navio sob o vídeo e setas
 * para percorrer as companhias declaradas no perfil da agência.
 */
function AuthorityVideoGallery({
  items,
  fallbackImage,
}: {
  items: { key: string; label: string; video?: string; image: string }[];
  fallbackImage: string;
}) {
  const [index, setIndex] = useState(0);
  const total = items.length;
  const active = items[Math.min(index, total - 1)];
  if (!active) return <AuthorityMedia image={fallbackImage} />;

  return (
    <div>
      <AuthorityMedia key={active.key} video={active.video} image={active.image || fallbackImage} label={active.label} />
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-base font-semibold text-background" aria-live="polite">
          {active.label}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Vídeo anterior"
            disabled={total < 2}
            onClick={() => setIndex((i) => (i - 1 + total) % total)}
            className="grid h-10 w-10 place-items-center rounded-full bg-background/15 text-background backdrop-blur transition hover:bg-background/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Próximo vídeo"
            disabled={total < 2}
            onClick={() => setIndex((i) => (i + 1) % total)}
            className="grid h-10 w-10 place-items-center rounded-full bg-background/15 text-background backdrop-blur transition hover:bg-background/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}




/** Kept exported: other white-label surfaces import this service list. */
export const AGENCY_SERVICES = [
  { key: "aereo", title: "Aéreo", icon: Plane },
  { key: "hospedagem", title: "Hospedagem", icon: BedDouble },
  { key: "carro", title: "Aluguel de Carro", icon: Car },
  { key: "transfer", title: "Transfer", icon: Bus },
  { key: "ingressos", title: "Ingressos e Atrações", icon: Ticket },
  { key: "seguro", title: "Seguro Viagem", icon: ShieldCheck },
  { key: "cruzeiros", title: "Cruzeiros", icon: Ship },
  { key: "pacotes", title: "Pacotes e Circuitos", icon: Compass },
] as const;

/** Ícone semântico por destaque (nunca o mesmo ícone repetido). */
const HIGHLIGHT_ICONS: Record<string, typeof Route> = {
  "Roteiro sob medida": Route,
  "Aéreo com estratégia": Plane,
  "Viagem protegida": ShieldCheck,
  "Roteiros desenhados para cada viajante": Route,
  "Seleção criteriosa de hospedagens": BedDouble,
  "Parceiros especializados": Handshake,
  "Viagens em família": Users,
  "Lua de mel": Sparkles,
  "Entre amigos": UserRound,
};

/** Ícone semântico por diferencial (um símbolo distinto para cada um). */
const DIFFERENTIAL_ICONS: Record<string, typeof Route> = {
  consultivo: UserRound,
  conferido: FileCheck2,
  acompanhamento: LifeBuoy,
  fornecedores: Handshake,
};

/** Credenciais: ícone semântico único, resolvido na apresentação. */
const CREDENTIAL_ICONS: Record<string, typeof Route> = {
  luxperts: Award,
};

function SectionHeading({
  title,
  subtitle,
  editorial,
  eyebrow,
}: {
  title: ReactNode;
  subtitle?: string;
  editorial?: boolean;
  eyebrow?: string;
}) {
  const kicker = eyebrow ? <p className={AGENCY_SECTION_EYEBROW_CLASS}>{eyebrow}</p> : null;
  if (editorial) {
    return (
      <div className={AGENCY_SECTION_HEADING_CLASS}>
        {kicker}
        <h2 className={AGENCY_SECTION_TITLE_CLASS}>{title}</h2>
        {subtitle && <p className={AGENCY_SECTION_SUBTITLE_CLASS}>{subtitle}</p>}
      </div>
    );
  }
  return (
    <div className={AGENCY_SECTION_HEADING_CLASS}>
      {kicker}
      <h2 className="w-full break-words text-pretty text-2xl font-semibold leading-tight text-foreground md:text-3xl">{title}</h2>
      <div className="mt-2 h-1 w-fit min-w-16 rounded-full bg-primary/70" />
      {subtitle && <p className="mt-4 w-full max-w-5xl break-words text-pretty text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

/** Only shows the offers teaser when this agency actually has a published showcase. */
function useAgencyShowcasePublished(slug: string | null | undefined) {
  const { data } = useQuery({
    queryKey: ["agency-site-showcase-published", slug],
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agency_showcases")
        .select("id")
        .eq("slug", slug as string)
        .eq("is_active", true)
        .maybeSingle();
      if (error) return null;
      return data?.id ?? null;
    },
  });
  return !!data;
}

export default function AgencySiteHome({
  info,
  labPresentation,
  noindex = false,
  onStartupReady,
}: {
  info: AgencyDomainInfo;
  onStartupReady?: () => void;
  /** Technical preview caller prevents indexing without changing real sites. */
  noindex?: boolean;
  /**
   * Seleção da apresentação comercial do SiteLab Base (só o laboratório passa
   * este valor; tenants reais nunca o recebem e permanecem inalterados).
   */
  labPresentation?: {
    /** Inclui `hero` (abertura/banners) e `requests` (Central de Solicitações). */
    sections?: Partial<Record<AgencySectionKey | "hero" | "requests", boolean>>;
    modules?: Record<string, boolean>;
  };
}) {
  useEffect(() => { onStartupReady?.(); }, [onStartupReady]);
  const name = agencyDisplayName(info);
  // Tema global do tenant: variáveis aplicadas na raiz do documento para que
  // modais, selects, calendários e demais portals também usem a marca.
  // Paleta COMPLETA (primária/secundária/terciária) via fonte única.
  // AgencySiteLayout owns the Curti palette on home and internal routes.
  useAgencyBrandTheme(isCurtiSiteHostname(info.hostname) ? null : agencyBrandInput(info));
  const wa = agencyWhatsappNumber(info);
  const rawLocation = [info.city, info.state].filter(Boolean).join(" · ");
  const hostname = info.hostname;
  const pinkFriday = typeof window === "undefined" ? null : pinkFridayMode(hostname, window.location.hostname, window.location.search);
  const { data: resortCuration } = useAgencyResortCuration(hostname);
  const editorial = isEditorialTheme(hostname);
  const container = siteContainer(editorial);
  const googleReviews = isGoogleReviewsEnabled(hostname);

  // Perfil editorial (seções, ordem e conteúdo) resolvido centralmente pelo host.
  const profile = useMemo(() => resolveSiteProfile(hostname), [hostname]);
  const generatorPreview = generatorPreviewContext(hostname);
  const innovatiOfficial = profile.key === "innovatiOfficial";
  const bagagemOfficial = profile.key === "bagagemNaMaoOfficial";
  // Padrão compartilhado (modelo Bagagem na Mão) com as cores de cada agência.
  const standardizedBriefingFold = usesBriefingFirstFold(hostname, !!profile.presentation);
  const siteStandard = usesSiteStandard(profile.key);
  const jeWhiteHome = profile.key === "jeViagensOfficial";
  const requinteHome = profile.key === "requinteOfficial" || profile.key === "requinteBriefing26";
  const sharedRcaHome = usesSharedRcaHome(profile.key);
  const dreamTrip = isDreamTripPreviewHost(hostname);
  const dreamFlights = useMemo(() => dreamTrip ? dreamTripAvailableFlights() : undefined, [dreamTrip]);
  const hasDreamFlights = !!dreamFlights?.length;
  const hasDreamOffers = dreamTrip && dreamTripAvailableOffers().length > 0;
  const previewNewsletter = profile.key === "dreamTripBriefing13" || profile.key === "jeViagensBriefing30";
  const standardFlights = standardFlightAgency(profile.key);
  const [bagagemFlightSearchTarget, setBagagemFlightSearchTarget] = useState<HTMLDivElement | null>(null);
  const karibu = profile.key === "karibuBriefing21" || profile.key === "karibuOfficial";
  /** Agências que aderiram ao padrão, exceto a própria referência (Bagagem). */
  const standardTenant = siteStandard && profile.key !== "bagagemNaMaoOfficial";
  const destinosJuFlightHome = isDestinosJuFlightHost(hostname);
  const mundoOfficial = isMundoSeoHost(hostname);
  const additionalFlightAgency = !noindex ? additionalFlightAgencyForHost(hostname) : undefined;
  const showReplicaOffers = !profile.demo && !profile.presentation && hasReplicatedOffersHome(hostname);
  const replicaOffers = usePublicOffers(hostname, showReplicaOffers || siteStandard);
  const hasPublishedHomeOffers = (replicaOffers.data ?? []).some(
    (offer) => offer.status === "published" && offerInChannel(offer, "ofertas")
      && (!offer.expires_at || Date.parse(offer.expires_at) > Date.now()),
  );
  const hasReplicaOffers = showReplicaOffers && hasPublishedHomeOffers;
  const liveKaribuOffers = profile.key === "karibuOfficial";
  const karibuOffersQuery = usePublicOffers(hostname, liveKaribuOffers);
  const karibuOffers = (karibuOffersQuery.data ?? [])
    .filter((offer) => offer.status === "published" && offerInChannel(offer, "ofertas")
      && (!offer.expires_at || Date.parse(offer.expires_at) > Date.now()))
    .slice(0, 3);
  // Blog real: a seção aparece sozinha assim que existe o primeiro artigo publicado.
  const realBlogHost = profile.presentation || profile.demo ? null : hostname;
  const realBlogStatus = usePublicBlogStatus(realBlogHost).data;
  const hasRealBlog = !!(realBlogStatus?.enabled && realBlogStatus?.has_posts);
  const realBlogList = usePublicBlogList(hostname, { q: "", category: "", page: 1 }, hasRealBlog).data;
  const location = (profile.key === "editorialDmc" && profile.footer?.address) || rawLocation;
  // Nota média e total de avaliações do Google (quando o host tem Place
  // configurado) para compor o aggregateRating dos dados estruturados.
  const reviewsForJsonLd = useAgencyGoogleReviews(hostname, googleReviews);
  const jsonLd = useMemo(
    () =>
      buildAgencyJsonLd(profile, {
        name,
        siteUrl: profile.key === "immOfficial"
          ? (resolveAgencySharePreview(hostname)?.canonical ?? `https://${hostname}/`)
          : (profile.seo?.canonical ?? `https://${hostname}/`),
        rating: reviewsForJsonLd.data
          ? { rating: reviewsForJsonLd.data.rating, total: reviewsForJsonLd.data.total }
          : null,
      }) ?? undefined,
    [profile, name, hostname, reviewsForJsonLd.data],
  );
  // Vãos verticais reduzidos: opt-in por perfil, sem alterar os demais sites.
  const compactSpacing = profile.compactSectionSpacing === true;
  const copyFor = useCallback(
    (key: AgencySectionKey): AgencySectionCopy => profile.copy?.[key] ?? {},
    [profile],
  );

  /**
   * Laboratório (SiteLab): perfil demonstrativo. Libera as seções que dependem
   * de dados reais com conteúdo de exemplo e ativa a chrome do catálogo.
   * Nenhum tenant real marca `demo`.
   */
  const lab = !!profile.demo;

  // Faixa B2B/DMC: por hostname nos tenants reais; o laboratório usa o exemplo
  // declarado no próprio perfil.
  const dmc = useMemo(() => resolveDmc(hostname) ?? profile.dmc ?? null, [hostname, profile]);
  const sections = useMemo(() => {
    const overrides: Partial<Record<AgencySectionKey, AgencySectionOverride>> = {
      ...(profile.sections ?? {}),
    };
    // Apresentação do laboratório: só desliga/religa seções do próprio perfil demo.
    if (profile.demo && labPresentation?.sections) {
      for (const [key, on] of Object.entries(labPresentation.sections)) {
        if (key === "hero" || key === "requests") continue;
        const k = key as AgencySectionKey;
        const cur = overrides[k];
        overrides[k] = typeof cur === "object" ? { ...cur, enabled: on } : { enabled: on };
      }
    }
    const dmcOverride = overrides.dmc;
    overrides.dmc =
      typeof dmcOverride === "object"
        ? { ...dmcOverride, enabled: (dmcOverride.enabled ?? true) && !!dmc }
        : { enabled: !!dmc && dmcOverride !== false };
    if (hasRealBlog) {
      const cur = overrides.blog;
      overrides.blog = typeof cur === "object" ? { ...cur, enabled: true } : { enabled: true };
    }
    if (hasReplicaOffers && !siteStandard) {
      overrides.offers = { enabled: true, order: 0.9 };
    }
    if (destinosJuFlightHome) {
      // Put the published RCA teasers below the agency introduction and move Xcaret after cruises.
      for (const [key, order] of Object.entries(destinosJuOfferHomeOrder(hasReplicaOffers))) {
        const sectionKey = key as AgencySectionKey;
        const previous = overrides[sectionKey];
        if (previous !== false) {
          overrides[sectionKey] = { ...(typeof previous === "object" ? previous : {}), order };
        }
      }
    }
    if (sharedRcaHome || dreamTrip) {
      // Keep agency-specific content but place any additional blocks after the agreed sequence.
      for (const section of resolveSections(overrides)) {
        overrides[section.key] = { enabled: true, order: 20 + section.order };
      }
      RCA_HOME_ORDER.forEach((key, i) => {
        const enabled = !dreamTrip || (key === "offers" ? hasDreamOffers : key === "flights" ? hasDreamFlights : true);
        overrides[key] = { enabled, order: i + 1 };
      });
    }
    const resolved = resolveSections(overrides);
    if (requinteHome && profile.clubMedSnowHome?.enabled) {
      const clubIndex = resolved.findIndex(({ key }) => key === "modules");
      if (clubIndex >= 0) {
        const [club] = resolved.splice(clubIndex, 1);
        const highlightsIndex = resolved.findIndex(({ key }) => key === "destinations");
        if (highlightsIndex >= 0) resolved.splice(highlightsIndex + 1, 0, { ...club, order: resolved[highlightsIndex].order + 0.1 });
      }
    }
    if (generatorPreview) {
      for (const key of ["visa", "social"]) {
        const index = generatorPreview.draft.sections.findIndex((s) => s.key === key && s.enabled);
        if (index >= 0) resolved.push({ key: `generator-${key}` as AgencySectionKey, label: key, enabled: true, order: index });
      }
      resolved.sort((a, b) => a.order - b.order);
    }
    if (mundoOfficial) {
      const flightsIndex = resolved.findIndex(({ key }) => key === "flights");
      const seasonIndex = resolved.findIndex(({ key }) => key === "authority");
      if (seasonIndex >= 0) resolved.splice(seasonIndex + 1, 0, {
        key: MUNDO_CLUB_MED_KEY, label: "Club Med", enabled: true, order: 4.75,
      });
      const searchIndex = flightsIndex >= 0 ? flightsIndex + 1 : seasonIndex;
      if (searchIndex >= 0) resolved.splice(searchIndex, 0, {
        key: BAGAGEM_FLIGHT_SEARCH_KEY, label: "O seu próximo voo começa aqui", enabled: true, order: 4.5,
      });
    }
    if ((siteStandard || sharedRcaHome || hasDreamFlights) && !mundoOfficial) {
      const anchorKey: AgencySectionKey = jeWhiteHome || requinteHome ? "flights" : "resorts";
      const anchorIndex = resolved.findIndex(({ key }) => key === anchorKey);
      if (anchorIndex >= 0) {
        resolved.splice(anchorIndex + 1, 0, {
          key: BAGAGEM_FLIGHT_SEARCH_KEY, label: "O seu próximo voo começa aqui", enabled: true, order: resolved[anchorIndex].order + 0.1,
        });
      }
    }
    if ((sharedRcaHome || dreamTrip) && profile.visaHome) {
      const aboutIndex = resolved.findIndex(({ key }) => key === "about");
      if (aboutIndex >= 0) resolved.splice(aboutIndex + 1, 0, {
        key: SHARED_RCA_VISA_KEY, label: "Visto americano", enabled: true, order: resolved[aboutIndex].order + 0.1,
      });
    }
    if (profile.key === "dreamTripBriefing13") {
      const aboutIndex = resolved.findIndex(({ key }) => key === "about");
      if (aboutIndex >= 0) resolved.splice(aboutIndex + 1, 0, {
        key: DREAM_TRIP_SERVICES_KEY, label: "Serviços para sua viagem", enabled: true, order: resolved[aboutIndex].order + 0.02,
      }, {
        key: DREAM_TRIP_TESTIMONIALS_KEY, label: "Depoimentos", enabled: true, order: resolved[aboutIndex].order + 0.05,
      });
    }
    // Campanha temporária da O Mundo em Cores, preservada para futura reativação.
    if (MUNDO_NOVEMBER_CAMPAIGN_PUBLIC && profile.key === "mundoEmCoresBriefing14") {
      const at = resolved.findIndex((s) => s.key === "modules");
      if (at >= 0) resolved.splice(at, 0,
        { ...resolved[at], key: NOVEMBER_TEASER_KEY, label: "Ofertas Novembro" });
    }
    if (pinkFriday && !profile.demo && !profile.presentation) {
      const at = resolved.findIndex((s) => s.key === "modules");
      if (at < 0) resolved.unshift({ key: PINK_FRIDAY_TEASER_KEY, label: "Pink Friday", enabled: true, order: -1 });
      else resolved.splice(at, 0, { ...resolved[at], key: PINK_FRIDAY_TEASER_KEY, label: "Pink Friday" });
    }
    return resolved;
  }, [dmc, profile, labPresentation?.sections, hasRealBlog, pinkFriday, hasReplicaOffers, destinosJuFlightHome, siteStandard, jeWhiteHome, requinteHome, mundoOfficial, karibu, sharedRcaHome, dreamTrip, hasDreamFlights, hasDreamOffers]);
  const modules = useMemo(() => {
    const list = resolveModules(undefined, profile.modules);
    const pick = profile.demo ? labPresentation?.modules : undefined;
    return pick ? list.filter((m) => pick[m.key] !== false) : list;
  }, [profile, labPresentation?.modules]);
  const destinations = useMemo(() => {
    const list = resolveDestinations(undefined, profile.destinations);
    if (list.length < 2 || profile.destinationsFixedOrder) return list;
    // Padrão para todos os sites: sorteio a cada visita, estável durante a leitura.
    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }, [profile]);
  const highlights = profile.highlights ?? DEFAULT_HIGHLIGHTS;
  const differentials = profile.differentials ?? DEFAULT_DIFFERENTIALS;
  const faq = profile.faq ?? DEFAULT_FAQ;
  // No laboratório nenhuma consulta de vitrine real é disparada.
  const showcasePublished = useAgencyShowcasePublished(
    (lab || profile.presentation) ? null : info.public_slug || info.agency_slug,
  );

  const [service, setService] = useState(() => primaryRequestServices(hostname)[0].key);
  const [requestOpen, setRequestOpen] = useState(false);
  const [sportsEvent, setSportsEvent] = useState<SportsEventChoice | null>(null);
  // Captação de leads da seção editorial "Receba inspirações" (template compartilhado).
  const [inspirationOpen, setInspirationOpen] = useState(false);
  const requestCenterRef = useRef<HTMLDivElement | null>(null);
  const quoteCardRef = useRef<HTMLDivElement | null>(null);
  /**
   * Sobreposição 50/50 exata: metade da altura REAL do card de cotação.
   * O card recebe margin-top negativo dessa metade e o fundo areia começa
   * exatamente no eixo central do card, então a linha final da fotografia
   * do hero atravessa o centro vertical do card em qualquer breakpoint.
   */
  const [quoteHalf, setQuoteHalf] = useState(() => {
    // Palpite responsivo APENAS para evitar um frame com 0 antes da medição real
    // (o valor é substituído pela altura medida ainda antes da primeira pintura).
    if (typeof window === "undefined") return 0;
    return window.innerWidth < 768 ? 300 : 128;
  });
  useLayoutEffect(() => {
    if (!editorial) return;
    const el = quoteCardRef.current;
    if (!el) return;
    let raf = 0;
    const apply = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setQuoteHalf((prev) => (Math.abs(prev - h / 2) > 0.5 ? h / 2 : prev));
    };
    // Medição inicial síncrona: acontece antes da primeira pintura visível,
    // então altura, paddingBottom do hero e marginTop negativo já saem corretos.
    apply();
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    (document as Document & { fonts?: FontFaceSet }).fonts?.ready?.then(measure).catch(() => {});
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [editorial]);
  const halfPx = `${Math.round(quoteHalf)}px`;
  // Apresentação do laboratório: abertura e Central podem ser ocultadas
  // (somente no perfil demo; tenants reais sempre mostram as duas).
  const labPick = profile.demo ? labPresentation?.sections : undefined;
  const showHero = labPick?.hero !== false;
  const showRequests = labPick?.requests !== false;
  const topOverlap = showHero && showRequests ? halfPx : "0px";
  const bottomOverlap = showRequests ? halfPx : "0px";

  const openRequest = useCallback((key: string) => {
    setService(key);
    setRequestOpen(true);
  }, []);

  // Hero banners (1 to 5) come from the central config — no hardcoded copy here.
  const slides = useMemo(
    () =>
      resolveHeroSlides(
        name,
        info.cover_image_url,
        profile.hero,
        HERO_IMAGES[profile.heroImage ?? "praia"] ?? heroPraia,
        { ...DESTINATION_IMAGES, ...generatorPreview?.images },
      ),
    [name, info.cover_image_url, profile],
  );

  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || slides.length < 2) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;
    const timer = window.setInterval(() => setSlide((s) => (s + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[slide];
  const mundoSignpostHero = mundoOfficial && current?.image === DESTINATION_IMAGES.heroMundoPlacasFoto;
  const mundoEuropeHero = mundoOfficial && current?.image === DESTINATION_IMAGES.heroMundoEuropaFoto;
  const innovatiCruiseHeadline = innovatiOfficial && current?.title === "Seu próximo destino pode começar no mar";
  // Keep the Belvedere roof in frame on wide screens while revealing the gardens below.
  const immViennaHero = profile.key === "immOfficial" && current?.image === DESTINATION_IMAGES.immViennaNight;
  const jeDisneyHero = (jeWhiteHome || profile.key === "jeViagensBriefing30") && current?.image === DESTINATION_IMAGES.immDisneyCastle;
  const immDisneyHero = (profile.key === "immOfficial" || jeDisneyHero) && current?.image === DESTINATION_IMAGES.immDisneyCastle;
  const heroImagePositionClass = immViennaHero
    ? "object-[50%_58%] md:object-[50%_62%] xl:object-[50%_59%] 2xl:object-[50%_55%] min-[2000px]:object-[50%_50%]"
    : immDisneyHero
    ? "object-[44%_82%] md:object-[50%_80%] xl:object-[50%_76%] 2xl:object-[50%_72%]"
    : innovatiCruiseHeadline ? "object-[78%_center] md:object-center" : {
    varenna: "object-[66%_center] md:object-[center_52%]",
    santoriniShip: "object-[64%_center] md:object-[center_58%]",
    airportTraveler: "object-[68%_center] md:object-[64%_28%]",
    juMagicKingdom: "object-[74%_center] md:object-[70%_30%]",
    bagagemOrlando: "object-[79%_center] md:object-[center_30%]",
    bagagemPisa: "object-[87%_center] md:object-[center_60%]",
    amandaRight: "object-[74%_24%] sm:object-[72%_24%] md:object-[72%_24%]",
    // O Mundo em Cores slide 3: rostos das quatro no topo — ancora no alto.
    mundoGrupoFaces: "object-[80%_28%] md:object-[center_28%]",
    // Preserva o enquadramento anterior nas prévias que não são do site oficial.
    mundoPlacas: "object-[right_center] md:object-center",
  }[current.focalPoint ?? ""] ?? "object-center";
  const waHref = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`Olá! Vim pelo site da ${name} e gostaria de um atendimento personalizado.`)}`
    : null;

  const renderSection = (key: AgencySectionKey) => {
    if (key === CRUISE_SEASON_TEASER_KEY) {
      return <CruiseSeasonHomeTeaser key={key} container={container} />;
    }
    if (key === PINK_FRIDAY_TEASER_KEY && pinkFriday) {
      return <PinkFridayHome key={key} hostname={hostname} preview={pinkFriday === "preview"} />;
    }
    if (key === NOVEMBER_TEASER_KEY) {
      return (
        <NovemberHomeTeaser
          key={key}
          hostname="omundoemcores.com.br"
          container={container}
          heading={<SectionHeading eyebrow="OPORTUNIDADES DE NOVEMBRO" title="As melhores ofertas de novembro" subtitle="Destaques da semana para viajar ainda em 2026 ou planejar 2027 com antecedência." editorial={editorial} />}
        />
      );
    }
    switch (key) {
      case "dmc":
        if (!dmc) return null;
        return (
          <AgencyDmcSection
            key={key}
            config={dmc}
            hostname={hostname}
            whatsappNumber={wa}
            onFallbackContact={() => openRequest("transfer")}
          />
        );

      case "highlights":
        {
        const copy = copyFor("highlights");
        return (
          <>
          <section
            key={key}
            id="destaques"
            className={editorial ? "bg-background" : "mx-auto max-w-6xl px-4 py-14 md:py-16"}
          >
            <div className={editorial ? `${container} py-14 md:py-24` : undefined}>
            <SectionHeading
              eyebrow={copy.kicker ?? "EXPERIÊNCIAS E ROTEIROS"}
                title={copy.title ?? "Destaques"}
              subtitle={copy.subtitle ?? "Três formas de começar agora o planejamento da sua próxima viagem."}
              editorial={editorial}
            />
            {editorial ? (
              <div className="grid gap-5 md:grid-cols-3">
                {highlights.map((h) => {
                  const Icon = HIGHLIGHT_ICONS[h.title] ?? Compass;
                  return (
                    <article
                      key={h.title}
                      className="group wl-curation-card relative flex h-full flex-col overflow-hidden rounded-xl border border-border/70 bg-card p-8 shadow-[0_1px_2px_hsl(220_12%_10%/0.05)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary motion-safe:transition-all motion-safe:duration-300 motion-safe:focus-within:-translate-y-1 motion-safe:focus-within:shadow-[0_18px_40px_-18px_hsl(220_12%_10%/0.28)] motion-safe:md:hover:-translate-y-1 motion-safe:md:hover:shadow-[0_18px_40px_-18px_hsl(220_12%_10%/0.28)]"
                    >
                      {h.image ? (
                        <>
                          <div className="-mx-8 -mt-8 mb-6 aspect-[2/1] overflow-hidden">
                            <img src={h.image} alt={h.imageAlt ?? h.title} loading="lazy" width={1200} height={600} className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:md:group-hover:scale-[1.03]" />
                          </div>
                          <h3 className={`flex items-center gap-2.5 text-xl text-foreground ${AGENCY_CARD_TITLE_CLASS}`}>
                            <Icon className="h-5 w-5 shrink-0 text-primary wl-accent-icon" aria-hidden="true" strokeWidth={1.8} />
                            {h.title}
                          </h3>
                        </>
                      ) : (
                        <>
                          <Icon className="h-8 w-8 text-primary wl-accent-icon" aria-hidden="true" strokeWidth={1.6} />
                          <h3 className={`mt-6 text-xl text-foreground ${AGENCY_CARD_TITLE_CLASS}`}>{h.title}</h3>
                        </>
                      )}
                      <p className={`mt-3 flex-1 text-[15px] text-muted-foreground ${AGENCY_CARD_DESCRIPTION_CLASS}`}>{h.text}</p>
                      <button
                        type="button"
                        onClick={() => openRequest(h.service)}
                        className="mt-7 inline-flex w-fit items-center border-b border-foreground/25 pb-1 text-[15px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                      >
                        {h.cta} <ArrowRight className="ml-2 h-4 w-4 wl-accent-icon" aria-hidden="true" />
                      </button>

                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {highlights.map((h) => (
                <Card key={h.title} className="flex h-full flex-col p-6 transition-shadow hover:shadow-lg">
                  <Sparkles className="mb-4 h-5 w-5 text-primary" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-foreground">{h.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{h.text}</p>
                  <Button variant="outline" className="mt-5 w-fit" onClick={() => openRequest(h.service)}>
                    {h.cta} <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Card>
                ))}
              </div>
            )}
            </div>
          </section>
          {profile.partnerSpotlight ? (() => {
            const fx = profile.partnerSpotlight;
            return (
              <section id="explora-monaco" aria-labelledby="explora-monaco-title" className="bg-[hsl(var(--wl-navy))] text-[hsl(var(--wl-ivory,40_33%_97%))]">
                <div className={`${container} grid items-start gap-10 py-8 md:grid-cols-[1fr_1fr] md:gap-14 md:py-11`}>
                  <div className={`relative overflow-hidden rounded-xl md:self-stretch ${fx.note ? "md:mb-9" : ""}`}>
                    {fx.video ? (
                      <video src={fx.video} poster={fx.image} autoPlay muted loop playsInline preload="auto" aria-label={fx.imageAlt} className="aspect-square w-full object-cover md:absolute md:inset-0 md:aspect-auto md:h-full" />
                    ) : (
                      <img src={fx.image} alt={fx.imageAlt} loading="lazy" width={1600} height={1008} className="aspect-[16/10] h-full w-full object-cover" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-[0.25em] text-[#A8CC44]">{fx.kicker}</p>
                    <h2 id="explora-monaco-title" className="mt-3 font-display text-3xl leading-tight md:text-[2.6rem]">{fx.title}</h2>
                    <p className="mt-5 text-base leading-relaxed opacity-90">{fx.text}</p>
                    {fx.subtext ? <p className="mt-3 text-sm leading-relaxed opacity-75">{fx.subtext}</p> : null}
                    {fx.stats?.length ? (
                      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
                        {fx.stats.map((s) => {
                          const Icon = { bed: Bed, waves: Waves, dining: UtensilsCrossed, wine: Wine, users: Users }[s.icon];
                          return (
                            <li key={s.label} className="flex flex-col items-center text-center">
                              <Icon className="h-5 w-5 text-[#A8CC44]" aria-hidden="true" />
                              <span className="mt-2 font-display text-2xl leading-none">{s.value}</span>
                              <span className="mt-1.5 text-[11px] uppercase tracking-wide opacity-75">{s.label}</span>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                    <a href={fx.url} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-md bg-[#A8CC44] px-6 py-3.5 pr-8 font-semibold text-[#2D3053] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                      <span>{fx.cta}</span> <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </a>
                    {fx.note ? <p className="mt-4 text-xs opacity-70">{fx.note}</p> : null}
                  </div>
                </div>
              </section>
            );
          })() : null}
          </>
        );
        }

      case "blog": {
        if (siteStandard && !hasRealBlog) return null;
        const real = realBlogList ? [realBlogList.featured, ...realBlogList.items].filter(Boolean).slice(0, 3) : [];
        const posts = presentationBlogPosts(hostname) ?? real.map((r) => ({ slug: r!.slug, title: r!.title, text: r!.excerpt, image: r!.cover_url ?? "" }));
        if (!posts.length && generatorPreview) return <section key={key} id="blog" className="bg-background"><div className={`${container} py-14 md:py-20`}><SectionHeading eyebrow={copyFor("blog").kicker || "BLOG"} title={copyFor("blog").title || "Ideias e dicas para a sua próxima viagem"} subtitle={copyFor("blog").subtitle} editorial={editorial} /><p className="mt-5 text-muted-foreground">Novos conteúdos serão publicados em breve.</p></div></section>;
        if (!posts?.length) return null;
        return (
          <section key={key} id="blog" className="bg-background">
            <div className={`${container} py-14 md:py-20`}>
              <SectionHeading eyebrow="BLOG" title="Ideias e dicas para a sua próxima viagem" subtitle="Inspirações para planejar com tranquilidade." editorial={editorial} />
              <div className="grid gap-6 md:grid-cols-3">
                {posts.map((p) => (
                  <a key={p.slug} href={agencySiteHref(`/blog/${p.slug}`)} className="group overflow-hidden rounded-lg border bg-card">
                    {p.image ? <img src={p.image} alt={p.title} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : null}
                    <div className="p-6">
                      <h3 className="text-xl font-semibold text-foreground">{p.title}</h3>
                      <p className="mt-3 leading-relaxed text-muted-foreground">{p.text}</p>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand-primary)]">Ler artigo <ArrowRight className="h-4 w-4" /></span>
                    </div>
                  </a>
                ))}
              </div>
              <div className="mt-8"><Button asChild variant="outline"><a href={agencySiteHref("/blog")}>Ver todos os artigos</a></Button></div>
            </div>
          </section>
        );
      }

      case "signature": {
        const s = profile.signature;
        if (!s) return null;
        return (
          <section key={key} id="assinatura" className="bg-background">
            <div className={`${container} ${compactSpacing ? "pt-16 pb-8 md:pt-24 md:pb-12" : "py-16 md:py-24"}`}>
              <div className="w-full text-left">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)] wl-kicker">
                  {s.kicker}
                </p>
                <h2 className="mt-3 w-full break-words text-pretty text-3xl font-semibold leading-[1.12] text-foreground md:text-[clamp(2.25rem,3.25vw,2.75rem)] md:leading-[1.08]">
                  {s.title}
                </h2>
                <div className="wl-signature-rule mt-6 h-px w-16 bg-foreground/20" />
                <p className="mt-8 text-[15px] leading-relaxed text-muted-foreground md:text-lg">
                  {s.text}
                </p>
                {s.continuation && (
                  <>
                    <h3 className="mt-8 text-xl font-semibold leading-snug text-foreground md:text-2xl">
                      {s.continuation.title}
                    </h3>
                    <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground md:text-lg">
                      {s.continuation.text}
                    </p>
                  </>
                )}
              </div>
            </div>
          </section>
        );
      }

      case "authority": {
        const authority = profile.authority;
        if (!authority) return null;
        // Curti: set to false to restore the original authority content below.
        // The original profile (text, videos and companies) stays intact in standby.
        const curtiSeasonEnabled = true;
        // Destinos com a Ju: set juSeasonEnabled to false to restore the original cruise authority block (kept intact in the profile).
        const juSeasonEnabled = true;
        const dreamTripSeason = profile.key === "dreamTripBriefing13";
        const viajeNaMagiaSeason = profile.key === "viajeNaMagiaBriefing27" || profile.key === "viajeNaMagiaOfficial";
        const companies = authority.companies ?? (dreamTripSeason || viajeNaMagiaSeason ? STANDARD_CRUISE_COMPANIES : undefined);
        const standardSeason = standardTenant || dreamTripSeason;
        const seasonEnabled = siteStandard || dreamTripSeason || profile.key === "dricaOfficial"
          || (juSeasonEnabled && profile.key === "editorialRose") || (curtiSeasonEnabled && (profile.key === "curtiViagensOfficial" || profile.key === "curtiViagensBriefing20")) || profile.key === "mundoEmCoresBriefing14" || (profile.key === "karibuBriefing21" || profile.key === "karibuOfficial") || (profile.key === "arenaBriefing23" || profile.key === "arenaOfficial") || (profile.key === "bardelliMundoPreview" || profile.key === "bardelliMundoOfficial") || (profile.key === "bagagemNaMaoBriefing19" || profile.key === "bagagemNaMaoOfficial") || (profile.key === "innovatiBriefing24" || profile.key === "innovatiOfficial") || (profile.key === "shoppingBriefing25" || profile.key === "shoppingOfficial" || profile.key === "bardelliImmPreview" || profile.key === "immOfficial") || profile.key === "pristurBriefing22" || profile.key === "pristurOfficial";
        return (
          <Fragment key={key}>
          <section id="autoridade" className="scroll-mt-32 md:scroll-mt-36 bg-[hsl(var(--wl-navy))] text-background">
            {seasonEnabled ? <CruiseSeasonAuthorityBlock container={container} brandedKicker={standardSeason || innovatiOfficial} /> : (
            <div className={`${container} grid items-center gap-x-10 py-14 md:grid-cols-[0.9fr_1.1fr] md:gap-x-16 md:py-24`}>
              <div className="order-2 mt-8 md:order-none md:col-start-1 md:row-span-2 md:row-start-1 md:mt-0">
              {authority.videos?.length ? (
                <AuthorityVideoGallery
                  items={authority.videos.map((v) => ({
                    key: v.key,
                    label: v.label,
                    video: v.video ? AUTHORITY_VIDEOS[v.video] : undefined,
                    image: DESTINATION_IMAGES[v.image ?? authority.image ?? "cruzeiro"],
                  }))}
                  fallbackImage={DESTINATION_IMAGES[authority.image ?? "cruzeiro"]}
                />
              ) : (
                <AuthorityMedia
                  video={authority.video ? AUTHORITY_VIDEOS[authority.video] : undefined}
                  image={DESTINATION_IMAGES[authority.image ?? "cruzeiro"]}
                />
              )}
              </div>

              <div className="order-1 md:order-none md:col-start-2 md:row-start-1 md:self-end">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-red))]">{authority.sectionLabel ?? "Cruzeiros"}</p>
                <h2 className="mt-4 text-3xl font-semibold leading-tight text-background md:text-[2.6rem]">{authority.title}</h2>
                <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-background/80 md:text-base">
                  {authority.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </div>
              </div>
              <div className="order-3 flex justify-center md:order-none md:col-start-2 md:row-start-2 md:block md:self-start">
                <Button size="lg" className="mt-8 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => openRequest(authority.service)}>
                  {authority.cta} <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
            )}
            {companies?.items.length ? (
              <div data-testid={seasonEnabled ? "cruise-season-companies" : undefined} className={`${container} ${seasonEnabled ? ((profile.key === "pristurBriefing22" || profile.key === "pristurOfficial") ? "pt-6 pb-14 md:pt-10 md:pb-20" : standardSeason ? "pt-6 pb-5 md:pt-10 md:pb-[1.875rem]" : "pt-6 pb-8 md:pt-10 md:pb-12") : "pb-16 md:pb-24"}`}>
                {seasonEnabled ? (
                  <p className="text-center text-lg font-semibold text-background/90 md:text-xl">Na {name}, você encontra as principais companhias marítimas. Planeje seu próximo cruzeiro.</p>
                ) : (
                  <p className="text-center text-lg font-semibold text-background/90 md:text-xl">{companies.title}</p>
                )}
                <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 md:gap-5">
                  {companies.items.map((c, i, arr) => (
                    <li key={c.name} className={`flex aspect-[3/2] items-center justify-center overflow-hidden rounded-2xl bg-background p-3 shadow-lg ring-1 ring-background/10 transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl ${arr.length % 2 === 1 && i === arr.length - 1 ? "col-span-2 mx-auto w-[calc(50%-0.5rem)] sm:col-span-1 sm:mx-0 sm:w-auto" : ""}`}>
                      <img src={c.logo} alt={`Logotipo da ${c.name}`} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {seasonEnabled && <CruiseSeasonHelp container={container} plainButtonLabel={isMundoSeoHost(hostname)} />}
          </section>
          {(profile.key === "curtiViagensOfficial" || profile.key === "curtiViagensBriefing20") && (
            <section aria-label="Seguro Viagem GTA" className="bg-background py-10 md:py-14">
              <CurtiGtaInsuranceBanner container={container} official={profile.key === "curtiViagensOfficial"} />
            </section>
          )}
          </Fragment>
        );
      }

      case "credentials": {
        const c = profile.credentials;
        if (!c) return null;
        return (
          <section key={key} id="credenciais" className="bg-background">
            <div className={`${container} grid gap-10 py-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16 md:py-24`}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-red))] wl-kicker">
                  {c.kicker}
                </p>
                <h2 className="mt-4 text-3xl leading-tight text-foreground md:text-[2.6rem]">
                  {c.title}
                </h2>
                <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base">
                  {c.text}
                </p>
              </div>
              {c.logo === "luxpertsForbes" ? (
                <div className="flex items-center justify-center rounded-sm bg-[hsl(var(--wl-sand,var(--muted)))] p-8 md:p-12">
                  <img
                    src={luxpertsForbesLogo.url}
                    alt="LUXPERTS — Endorsed by Forbes Travel Guide"
                    loading="lazy"
                    className="h-auto w-full max-w-[420px] object-contain mix-blend-multiply"
                  />
                </div>
              ) : (
              <ul className="grid content-start gap-6">
                {c.items.map((item) => {
                  const Icon = CREDENTIAL_ICONS[item.key] ?? Award;
                  return (
                    <li
                      key={item.key}
                      className="flex gap-5 border-t border-foreground/10 pt-6"
                    >
                      <Icon
                        className="mt-1 h-7 w-7 shrink-0 text-[hsl(var(--wl-red))] wl-accent-icon"
                        aria-hidden="true"
                        strokeWidth={1.5}
                      />
                      <div>
                        <h3 className="text-lg text-foreground">{item.name}</h3>
                        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                          {item.text}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              )}
            </div>
          </section>
        );
      }

      case "modules":
        if (karibu && profile.clubMedSnowHome?.enabled) {
          return <ClubMedSnowHomeSection key={key} config={profile.clubMedSnowHome} container={container} agencyName={name} videoAfterTitle desktopVideoRight />;
        }
        if (profile.key === "immOfficial") {
          return <AgencyOffersHomeSection key={key} hostname={info.hostname} container={container} />;
        }
        if (!mundoOfficial && profile.clubMedSnowHome?.enabled) {
          return <ClubMedSnowHomeSection key={key} config={profile.clubMedSnowHome} container={container} agencyName={name} videoAfterTitle={bagagemOfficial || requinteHome || profile.key === "bagagemNaMaoBriefing19"} desktopVideoRight={bagagemOfficial || requinteHome} />;
        }
        {
        if (profile.featuredExperience?.enabled) {
          return <AgencyFeaturedExperienceSection key={key} config={profile.featuredExperience} container={container} />;
        }
        const copy = copyFor("modules");
        if (editorial) {
          return (
            <section key={key} id="campanhas" className="wl-soft-gradient bg-[hsl(var(--wl-sand))]">
              <div className={`${container} py-14 md:py-24`}>
                <SectionHeading
                  eyebrow={copy.kicker ?? "EXPERIÊNCIAS E ROTEIROS"}
                title={copy.title ?? "Experiências e campanhas"}
                  subtitle={copy.subtitle ?? "Temas que a nossa equipe acompanha de perto. Escolha um e conte os detalhes."}
                  editorial
                />
                <AgencyCampaignRail
                  presentation={profile.campaignCardPresentation}
                  ctaLabel={copy.cta}
                  items={modules.map((m) => ({
                    key: m.key,
                    title: m.title,
                    text: m.text,
                    service: m.service,
                    imageSrc: DESTINATION_IMAGES[m.image],
                  }))}
                  onSelect={openRequest}
                />
              </div>
            </section>
          );
        }
        return (
          <section key={key} id="campanhas" className="border-y border-border/60 bg-muted/30">
            <div className="mx-auto max-w-6xl px-4 py-14 md:py-16">
              <SectionHeading
                eyebrow={copy.kicker ?? "EXPERIÊNCIAS E ROTEIROS"}
                title={copy.title ?? "Experiências e campanhas"}
                subtitle={copy.subtitle ?? "Temas que a nossa equipe acompanha de perto. Escolha um e conte os detalhes."}
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((m) => (
                  <Card key={m.key} className="group h-full p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg">
                    <h3 className="text-base font-semibold text-foreground">{m.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{m.text}</p>
                    <Button
                      variant="ghost"
                      className="mt-4 h-auto p-0 text-primary hover:bg-transparent"
                      onClick={() => openRequest(m.service)}
                    >
                      Solicitar atendimento <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        );
        }

      case "flights": {
        const flightAgency = standardFlights ?? (mundoOfficial ? additionalFlightAgency : undefined);
        return flightAgency ? <ImmFlightSpotlight key={key} agency={flightAgency} ownedCatalog={dreamFlights} container={container} searchTarget={bagagemFlightSearchTarget} /> : null;
      }

      case MUNDO_CLUB_MED_KEY:
        return mundoOfficial && profile.clubMedSnowHome?.enabled
          ? <ClubMedSnowHomeSection key={key} config={profile.clubMedSnowHome} container={container} agencyName={name} desktopVideoRight />
          : null;

      case BAGAGEM_FLIGHT_SEARCH_KEY:
        return siteStandard || sharedRcaHome || mundoOfficial || hasDreamFlights ? <div key={key} ref={setBagagemFlightSearchTarget} /> : null;

      case "offers":
        if (sharedRcaHome || hasDreamOffers) return <AgencyOffersHomeSection key={key} hostname={hostname} container={container} />;
        if (siteStandard && standardFlights !== "bardelli" && !hasPublishedHomeOffers) return null;
        if (siteStandard || hasReplicaOffers) return <AgencyOffersHomeSection key={key} hostname={hostname} container={container} />;
        if (karibu) {
          return (
            <section key={key} id="ofertas" className="scroll-mt-24 py-14 md:py-16">
              <div className={container}>
                <SectionHeading eyebrow="OFERTAS DE VIAGEM" title="Oportunidades para a sua próxima viagem"
                  subtitle="A Karibu seleciona opções de pacotes, cruzeiros e hospedagens para diferentes jeitos de viajar." editorial={editorial} />
                {karibuOffers.length ? (
                  <>
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {karibuOffers.map((offer) => <OfferCard key={offer.slug} offer={offer} href={agencySiteHref(`/ofertas/${encodeURIComponent(offer.slug)}`)} />)}
                    </div>
                    <div className="mt-6 flex justify-center">
                      <Button asChild variant="outline"><a href={agencySiteHref("/ofertas")}>Ver todas as ofertas <ArrowRight className="ml-2 h-4 w-4" /></a></Button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-border bg-card px-6 py-7 text-center">
                    <p className="text-muted-foreground">{liveKaribuOffers && karibuOffersQuery.isLoading ? "Buscando as ofertas da Karibu…" : "Novas ofertas aparecem aqui conforme a Karibu as publica."}</p>
                    {!(liveKaribuOffers && karibuOffersQuery.isLoading) && <Button className="wl-karibu-quote-cta mt-4" onClick={() => openRequest("pacotes")}>Pedir uma cotação</Button>}
                  </div>
                )}
              </div>
            </section>
          );
        }
        // Tenants reais só exibem ofertas com vitrine publicada; o laboratório
        // mostra o bloco com exemplos editoriais para referência visual.
        if (!showcasePublished && !lab && !profile.presentation) return null;
        return (
          <section key={key} id="ofertas" className="mx-auto max-w-6xl px-4 py-14 md:py-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className={AGENCY_SECTION_EYEBROW_CLASS}>OPORTUNIDADES</p>
                <h2 className="text-2xl font-semibold text-foreground md:text-3xl">Ofertas selecionadas</h2>
                <div className="mt-2 h-1 w-fit min-w-16 rounded-full bg-primary/70" />
                <p className="mt-4 text-muted-foreground">
                  {profile.presentation ? "Seleção ilustrativa de destinos — exemplos de apresentação, sem preços ou ofertas vigentes." : "Nossa vitrine reúne as oportunidades do momento, atualizadas pela equipe."}
                </p>
              </div>
              <Button asChild variant="outline">
                <a href={agencySiteHref("/ofertas")}>Ver todas as ofertas <ArrowRight className="ml-2 h-4 w-4" /></a>
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.slice(0, 3).map((d) => (
                <a
                  key={d.key}
                  href={agencySiteHref("/ofertas")}
                  className="group relative block overflow-hidden rounded-2xl border border-border/60"
                >
                  <img
                    src={DESTINATION_IMAGES[d.image]}
                    alt={d.label ? `${d.title} — ${d.label}` : d.title}
                    loading="lazy"
                    className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <span className="inline-flex rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium text-primary-foreground backdrop-blur">
                      {d.label}
                    </span>
                    <h3 className="mt-3 text-lg font-semibold text-primary-foreground">{d.title}</h3>
                    <p className="mt-1 hidden text-sm text-primary-foreground/85 md:block">{d.text}</p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        );

      case "destinations":
        {
        const copy = copyFor("destinations");
        if (editorial) {
          return (
            <Fragment key={key}>
            <section id="destinos" className="wl-soft-gradient scroll-mt-32 bg-[hsl(var(--wl-sand))] md:scroll-mt-36">
              <div className={`${container} ${compactSpacing ? "pt-8 pb-14 md:pt-12 md:pb-24" : "py-14 md:py-24"}`}>
                <SectionHeading
                  eyebrow={AGENCY_HIGHLIGHTS_LABEL}
                title={copy.title ?? "Descubra o seu próximo destino"}
                  subtitle={copy.subtitle ?? "Inspirações que a nossa equipe conhece de perto. Escolha uma e receba uma proposta sob medida."}
                  editorial
                />
                <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:auto-rows-[236px] md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
                  {destinations.map((d, i) => {
                    const Card = (d.href ? "a" : "button") as "a";
                    const cardProps = d.href
                      ? { href: agencySiteHref(d.href) }
                      : { type: "button" as const, onClick: () => openRequest(d.service) };
                    if (d.imageFit === "contain") {
                      return (
                        <Card
                          key={d.key}
                          {...(cardProps as Record<string, unknown>)}
                          data-destination={d.key}
                          className={`group flex w-[80vw] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-[hsl(220_12%_10%)] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-[58vw] md:w-auto md:flex-row ${
                            i === destinations.length - 1 && destinations.length % 2 === 1 ? "md:col-span-2" : ""
                          }`}
                        >
                          <img
                            src={DESTINATION_IMAGES[d.image]}
                            alt={d.label ? `${d.title} — ${d.label}` : d.title}
                            loading="lazy"
                            className="h-[360px] w-full object-contain md:h-full md:w-auto md:max-w-[45%]"
                          />
                          <div className="flex flex-1 flex-col justify-end p-6">
                            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-background/80">{d.label}</span>
                            <h3 className={`mt-2 text-xl text-background ${AGENCY_CARD_TITLE_CLASS}`}>{d.title}</h3>
                            <p className={`mt-2 hidden text-sm text-background/80 md:block ${AGENCY_CARD_DESCRIPTION_CLASS}`}>{d.text}</p>
                            <span className="mt-4 inline-flex items-center self-start border-b border-background/40 pb-0.5 text-sm font-semibold text-background">
                              {d.ctaLabel ?? "Saiba mais"} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                            </span>
                          </div>
                        </Card>
                      );
                    }
                    return (
                    <Card
                      key={d.key}
                      {...(cardProps as Record<string, unknown>)}
                      data-destination={d.key}
                      className={`group relative w-[80vw] shrink-0 snap-start overflow-hidden rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-[58vw] md:w-auto ${
                        i === 0
                          ? "md:col-span-2 md:row-span-2"
                          : i === destinations.length - 1 && destinations.length % 2 === 1
                            ? "md:col-span-2"
                            : ""
                      }`}
                    >
                      <img
                        src={DESTINATION_IMAGES[d.image]}
                        style={d.imagePosition ? { objectPosition: d.imagePosition } : undefined}
                        alt={d.image === "immMachuPicchu" ? "Ruínas de Machu Picchu e montanhas dos Andes, no Peru" : d.image === "bagagemPisa" ? "Torre de Pisa e Catedral da Praça dos Milagres, na Itália" : d.image === "bagagemCasteloCinderela" ? "Castelo da Cinderela no Magic Kingdom, em Orlando" : d.label ? `${d.title} — ${d.label}` : d.title}
                        loading="lazy"
                        className="h-[360px] w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03] md:h-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[hsl(220_12%_8%/0.82)] via-[hsl(220_12%_8%/0.2)] to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6">
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-background/80">
                          {d.label}
                        </span>
                        <h3
                          className={`mt-2 text-background ${AGENCY_CARD_TITLE_CLASS} ${
                            i === 0 ? "text-2xl md:text-3xl" : "text-xl"
                          }`}
                        >
                          {d.title}
                        </h3>
                        {i === 0 && (
                          <p className={`mt-2 hidden w-full max-w-2xl text-sm text-background/80 md:block ${AGENCY_CARD_DESCRIPTION_CLASS}`}>{d.text}</p>
                        )}
                        <span className="mt-4 inline-flex items-center border-b border-background/40 pb-0.5 text-sm font-semibold text-background">
                          {d.ctaLabel ?? (d.href ? "Ver circuito" : "Solicitar proposta")} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Card>
                    );
                  })}
                </div>
                {bagagemOfficial && <BagagemHighlightPhotoCredits images={DESTINATION_IMAGES} />}
                {(profile.key === "jeViagensBriefing30" || profile.key === "jeViagensOfficial") && (
                  <KaribuHighlightPhotoCredits
                    agencyName={name}
                    photos={jePhotoCreditRows(destinations.map(d => ({ key: d.key, image: DESTINATION_IMAGES[d.image], title: d.title })), DESTINATION_IMAGES)}
                    showEdits
                  />
                )}
                {karibu && <KaribuHighlightPhotoCredits photos={karibuHighlightPhotoRows(destinations, DESTINATION_IMAGES)} />}
                {profile.key === "dreamTripBriefing13" && <KaribuHighlightPhotoCredits agencyName={name} photos={dreamTripHighlightPhotoRows(destinations, DESTINATION_IMAGES)} showEdits />}
                {profile.key === "mundoEmCoresBriefing14" && (
                  <p className="mt-3 text-right text-[11px] text-muted-foreground">Fotos do navio e da neve: Norwegian Cruise Line e Club Med.</p>
                )}
                {!karibu && profile.destinationCredits?.length ? (
                  <p data-testid="destination-credits" className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
                    Fotos:{" "}
                    {profile.destinationCredits.map((c, ci) => (
                      <Fragment key={c.title}>
                        {ci > 0 && " · "}
                        {c.title} — {c.author}, <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline">Wikimedia Commons</a>, <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{c.license}</a>
                      </Fragment>
                    ))}
                    {" "}· redimensionadas/recortadas.
                  </p>
                ) : null}
                {(copy.note || copy.extraCta) && (
                  <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    {copy.note && <p className="max-w-2xl text-[15px] leading-relaxed text-foreground/80">{copy.note}</p>}
                    {copy.extraCta && (
                      <Button size="lg" className="w-full shrink-0 sm:w-auto" onClick={() => openRequest(copy.extraCta!.service)}>
                        {copy.extraCta.label} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </section>
            {karibu && (
              <>
                <hr aria-hidden="true" className="m-0 border-0 border-t border-[#e1e4e4]" data-karibu-divider="destinations-vila-gale" />
                <KaribuVilaGale container={container} hostname={hostname} agencyName={name} />
              </>
            )}
            {profile.key === "innovatiOfficial" && profile.visaHome ? (
              <UsVisaHomeTeaser agencyName={name} />
            ) : profile.visaConsult ? (
              <AgencyVisaConsultSection hostname={hostname ?? ""} content={profile.visaConsult} />
            ) : null}
            </Fragment>
          );
        }
        return (
          <section key={key} id="destinos" className="border-y border-border/60 bg-muted/30">
            <div className="mx-auto max-w-6xl px-4 py-14 md:py-16">
              <SectionHeading
                eyebrow={AGENCY_HIGHLIGHTS_LABEL}
                title={copy.title ?? "Descubra o seu próximo destino"}
                subtitle={copy.subtitle ?? "Inspirações que a nossa equipe conhece de perto. Escolha uma e receba uma proposta sob medida."}
              />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {destinations.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => openRequest(d.service)}
                    className="group relative block overflow-hidden rounded-2xl border border-border/60 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <img
                      src={DESTINATION_IMAGES[d.image]}
                      alt={d.label ? `${d.title} — ${d.label}` : d.title}
                      loading="lazy"
                      className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <span className="inline-flex rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium text-primary-foreground backdrop-blur">
                        {d.label}
                      </span>
                      <h3 className="mt-3 text-lg font-semibold text-primary-foreground">{d.title}</h3>
                      <p className="mt-1 hidden text-sm text-primary-foreground/85 md:block">{d.text}</p>
                      <span className="mt-3 inline-flex items-center text-sm font-medium text-primary-foreground">
                        Solicitar proposta <ArrowRight className="ml-2 h-4 w-4" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        );
        }

      case "about":
        if (editorial && profile.key === "innovatiOfficial" && profile.about?.fullStory) {
          return <InnovatiFounderPreview key={key} container={container} story={profile.about.fullStory} />;
        }
        if (editorial) {
          const aboutCopy = profile.about;
          const bio = aboutCopy?.text ||
            normalizeInstitutionalText(info.bio) ||
            `A ${name} cuida de cada viagem com atenção aos detalhes: entende o momento de cada cliente, apresenta opções claras e acompanha a experiência do planejamento ao retorno.`;
          // Só destaca um número que JÁ existe no conteúdo resolvido (nunca inventado).
          const years = aboutCopy ? null : bio.match(/\+?\s?(\d{1,2})\s*anos/i)?.[1] ?? null;
          return (
            <section key={key} id="sobre" className="bg-background">
              <div className={`${container} grid gap-8 ${aboutCopy?.media === "hidden" ? "" : "md:grid-cols-[1.05fr_0.95fr]"} md:gap-x-16 md:gap-y-0 ${compactSpacing ? "pt-14 pb-8 md:pt-24 md:pb-12" : "py-14 md:py-24"}`}>
                <div className="order-1 min-w-0 md:order-none md:col-start-1 md:row-start-1 md:self-end">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] wl-kicker">
                    {aboutCopy?.kicker ?? "Quem planeja a sua viagem"}
                  </p>
                  {aboutCopy?.title ? (
                    <h2 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
                      {aboutCopy.title}
                    </h2>
                  ) : (
                    <h2 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
                      Sobre a <BrandText>{name}</BrandText>
                    </h2>
                  )}
                  {years && (
                    <p className="mt-8 flex items-baseline gap-3">
                      <span className="text-5xl font-extrabold leading-none text-[hsl(var(--wl-ink))] md:text-6xl">
                        +{years}
                      </span>
                      <span className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        anos de estrada
                      </span>
                    </p>
                  )}
                  {aboutCopy?.badge && (
                    (profile.key === "jeViagensOfficial" || profile.key === "jeViagensBriefing30") ? (
                      <p className="mt-3 text-sm font-normal leading-relaxed text-muted-foreground md:text-base">
                        {aboutCopy.badge.value}{aboutCopy.badge.label && ` ${aboutCopy.badge.label.toLowerCase()}`}
                      </p>
                    ) : <div className={`${compactSpacing ? "mt-5" : "mt-8"} wl-about-badge inline-flex items-center gap-4 border-y-2 border-[hsl(var(--wl-green))] py-4 pr-6`}>
                      <span className={`text-4xl ${aboutCopy.badge.weight === "medium" ? "font-medium" : "font-extrabold"} uppercase leading-none tracking-tight text-primary md:text-5xl`}>
                        {aboutCopy.badge.value}
                      </span>
                      {aboutCopy.badge.label && (
                        <span className="max-w-[14rem] text-sm font-semibold uppercase leading-snug tracking-[0.1em] text-muted-foreground">
                          {aboutCopy.badge.label}
                        </span>
                      )}
                    </div>
                  )}
                  {aboutCopy?.lead && (
                    <p className="mt-5 text-base font-semibold leading-relaxed text-foreground md:text-lg">{aboutCopy.lead}</p>
                  )}
                  <p className={`${aboutCopy?.lead ? "mt-3" : compactSpacing ? "mt-5" : "mt-8"} whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground md:text-base`}>
                    {bio}
                  </p>
                  {aboutCopy?.tagline && (
                    <p className={`${compactSpacing ? "mt-4" : "mt-6"} text-sm font-semibold tracking-[0.08em] text-foreground`}>
                      {aboutCopy.tagline}
                    </p>
                  )}
                </div>
                <div className="order-3 min-w-0 -mt-4 md:order-none md:col-start-1 md:row-start-2 md:mt-0 md:self-start">
                  {!!aboutCopy?.facts?.length && (
                    <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                      {aboutCopy.facts.map((fact) => (
                        <li key={fact} className="border-l-2 border-primary pl-4 text-sm font-semibold text-foreground">
                          {fact}
                        </li>
                      ))}
                    </ul>
                  )}
                  {aboutCopy?.meaning && (
                    <aside aria-labelledby="sobre-significado" className="wl-about-meaning mt-10 rounded-2xl border border-foreground/10 bg-muted/40 p-6 md:p-8">
                      <p className="wl-kicker text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]">{aboutCopy.meaning.kicker}</p>
                      <h3 id="sobre-significado" className="mt-3 text-xl font-semibold leading-snug text-foreground md:text-2xl">{aboutCopy.meaning.title}</h3>
                      <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground md:text-base">{aboutCopy.meaning.text}</p>
                      {aboutCopy.meaning.closing && (
                        <p className="notranslate mt-5 border-t border-foreground/10 pt-5 text-sm font-semibold tracking-[0.02em] text-foreground md:text-base" translate="no">{aboutCopy.meaning.closing}</p>
                      )}
                    </aside>
                  )}
                  {aboutCopy?.credential && (
                    <div className="mt-8 flex items-center gap-5">
                      <img src={aboutCopy.credential.src} alt={aboutCopy.credential.alt} loading="lazy" className="h-16 w-auto shrink-0 object-contain md:h-20" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">{aboutCopy.credential.title}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{aboutCopy.credential.text}</p>
                      </div>
                    </div>
                  )}
                  <div className="mt-8 space-y-2 border-t border-foreground/10 pt-6">
                    {(aboutCopy?.ownerName ?? info.owner_name) && (
                      <p className="text-sm text-muted-foreground">
                        Atendimento com{" "}
                        <span className="font-semibold text-foreground">{aboutCopy?.ownerName ?? info.owner_name}</span>
                      </p>
                    )}
                    {location && aboutCopy?.showLocation !== false && (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4" aria-hidden="true" /> {location}
                      </p>
                    )}
                  </div>
                  {aboutCopy?.visitedDestinations?.presentation === "flags" ? null : aboutCopy?.visitedDestinations && (
                    <div className="mt-8 border-t border-border pt-6">
                      <h3 className="text-base font-semibold text-foreground">{aboutCopy.visitedDestinations.title}</h3>
                      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm leading-relaxed text-muted-foreground">
                        {aboutCopy.visitedDestinations.names.map((destination) => <li key={destination}>{destination}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
                {aboutCopy?.media !== "hidden" && <div className={`order-2 grid gap-4 md:order-none md:col-start-2 md:row-span-2 md:row-start-1 ${aboutCopy?.mediaAlign === "title" ? "md:self-stretch md:pt-[2.6rem] md:[&>div]:h-full md:[&_figure]:h-full" : "md:self-center"}`}>
                  {aboutCopy?.mural ? (
                    <AgencyPhotoMural src={aboutCopy.mural.src} alt={aboutCopy.mural.alt} />
                  ) : aboutCopy?.images?.length ? (
                    <div className={`grid gap-4 ${aboutCopy.images.length > 1 ? "sm:grid-cols-[1.05fr_0.95fr] md:grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]" : "grid-cols-1"}`}>
                      {aboutCopy.images.slice(0, 2).map((image, index) => (
                        <figure key={image.src} className="overflow-hidden rounded-xl bg-muted">
                          <img
                            src={image.src}
                            alt={image.alt}
                            loading="lazy"
                            width={image.aspect === "landscape" ? 1200 : 900}
                            height={image.aspect === "landscape" ? 900 : 1100}
                            className={`w-full object-cover ${
                              image.aspect === "square"
                                ? "aspect-square"
                                : image.aspect === "landscape"
                                ? "aspect-[4/3]"
                                : aboutCopy.images!.length === 1 && aboutCopy.mediaAlign === "title" && aboutCopy.visitedDestinations?.presentation === "flags"
                                ? "aspect-[10/9]"
                                : aboutCopy.images!.length === 1 && aboutCopy.mediaAlign === "title"
                                ? "aspect-[4/5] md:aspect-auto md:h-full"
                                : aboutCopy.images!.length === 1
                                ? "aspect-[4/5] md:aspect-[3/4]"
                                : index === 0
                                  ? "aspect-[4/5]"
                                  : "aspect-[4/5] sm:mt-10 md:mt-0 lg:mt-10"
                            }`}
                            style={{ objectPosition: image.position ?? "center" }}
                          />
                        </figure>
                      ))}
                    </div>

                  ) : (
                    <div className="overflow-hidden rounded-xl">
                      <img
                        src={info.cover_image_url || (aboutCopy?.image ? DESTINATION_IMAGES[aboutCopy.image] : undefined) || destinoEuropa}
                        alt={`Viagens acompanhadas pela ${name}`}
                        loading="lazy"
                        width={900}
                        height={1100}
                        className="aspect-[4/5] w-full object-cover"
                      />
                    </div>
                  )}
                  {aboutCopy?.visitedDestinations?.presentation === "flags" && (
                    <div className="min-w-0 pt-2">
                      <VisitedFlagsCarousel title={aboutCopy.visitedDestinations.title} names={aboutCopy.visitedDestinations.names} />
                    </div>
                  )}
                </div>}
              </div>
            </section>
          );
        }
        return (
          <section key={key} id="sobre" className="border-y border-border/60 bg-muted/30">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:py-16">
              <div>
                <h2 className="text-2xl font-semibold text-foreground md:text-3xl">
                  Sobre a <BrandText>{name}</BrandText>
                </h2>
                <div className="mt-2 h-1 w-fit min-w-16 rounded-full bg-primary/70" />
                <p className="mt-6 whitespace-pre-line text-muted-foreground">
                  {info.bio?.trim() ||
                    `A ${name} cuida de cada viagem com atenção aos detalhes: entende o momento de cada cliente, apresenta opções claras e acompanha a experiência do planejamento ao retorno.`}
                </p>
                {info.owner_name && (
                  <p className="mt-6 text-sm text-muted-foreground">
                    Atendimento com <span className="font-medium text-foreground">{info.owner_name}</span>
                  </p>
                )}
                {location && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4" aria-hidden="true" /> {location}
                  </p>
                )}
              </div>
              <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
                {info.cover_image_url ? (
                  <img
                    src={info.cover_image_url}
                    alt={`Ambiente de atendimento da ${name}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full min-h-56 place-items-center bg-gradient-to-br from-primary/15 to-primary/5 p-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      Atendimento personalizado, do planejamento ao retorno da viagem.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        );

      case "differentials":
        {
        const copy = copyFor("differentials");
        if (editorial) {
          return (
            <section key={key} id="diferenciais" className="wl-soft-gradient bg-[hsl(var(--wl-sand))]">
              <div className={`${container} ${compactSpacing ? "pt-8 pb-14 md:pt-12 md:pb-24" : "py-14 md:py-24"}`}>
                <SectionHeading
                  eyebrow={copy.kicker ?? "POR QUE VIAJAR CONOSCO"}
                title={copy.title ?? "Diferenciais"}
                  subtitle={copy.subtitle ?? "O que muda quando a viagem é planejada com quem acompanha cada detalhe."}
                  editorial
                />
                <ul className="grid gap-x-14 gap-y-10 md:grid-cols-2">
                  {differentials.map((d) => {
                    const Icon = DIFFERENTIAL_ICONS[d.icon] ?? CheckCircle2;
                    return (
                      <li key={d.title} className="flex gap-5 border-t border-foreground/10 pt-6">
                        {d.avatar ? (
                          <img src={d.avatar.src} alt={d.avatar.alt} loading="lazy"
                            className="h-16 w-16 shrink-0 rounded-full border-2 border-primary/30 object-cover object-top shadow-sm" />
                        ) : (
                          <Icon
                            className="mt-1 h-7 w-7 shrink-0 text-primary wl-accent-icon"
                            aria-hidden="true"
                            strokeWidth={1.6}
                          />
                        )}
                        <div>
                          <h3 className="text-lg font-bold text-foreground">{d.title}</h3>
                          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d.text}</p>
                          {d.gallery && d.gallery.items.length > 0 && (
                            <DifferentialGalleryButton title={d.title} gallery={d.gallery} />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {(copy.note || copy.extraCta) && (
                  <div className="mt-12 flex flex-col gap-5 border-t border-foreground/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
                    {copy.note && <p className="max-w-2xl text-[15px] leading-relaxed text-foreground/80 md:text-base">{copy.note}</p>}
                    {copy.extraCta && (
                      <Button
                        size="lg"
                        className="w-full shrink-0 sm:w-auto"
                        onClick={() => openRequest(copy.extraCta!.service)}
                      >
                        {copy.extraCta.label} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </section>
          );
        }
        return (
          <section key={key} id="diferenciais" className="mx-auto max-w-6xl px-4 py-14 md:py-16">
            <SectionHeading
              eyebrow={copy.kicker ?? "POR QUE VIAJAR CONOSCO"}
                title={copy.title ?? "Diferenciais"}
              subtitle={copy.subtitle ?? "O que muda quando a viagem é planejada com quem acompanha cada detalhe."}
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {differentials.map((d) => (
                <Card key={d.title} className="h-full p-5">
                  <CheckCircle2 className="mb-3 h-5 w-5 text-primary" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-foreground">{d.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{d.text}</p>
                </Card>
              ))}
            </div>
          </section>
        );
        }

      case "concierge":
        {
        const copy = copyFor("concierge");
        if (editorial && profile.conciergeNumberedCards && profile.conciergePoints?.length) {
          return (
            <section key={key} id="atendimento" className="bg-background">
              <div className={`${container} ${compactSpacing ? "py-12 md:py-20" : "py-14 md:py-24"}`}>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] wl-kicker">
                  {copy.kicker ?? "Como funciona"}
                </p>
                <h2 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
                  {copy.title ?? "Atendimento humano"}
                </h2>
                {copy.subtitle && (
                  <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground md:text-base">{copy.subtitle}</p>
                )}
                <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {profile.conciergePoints.map((p, i) => (
                    <li key={p.key} className="relative flex h-full flex-col rounded-2xl border border-border/70 bg-card p-6 shadow-sm">
                      <span
                        aria-hidden="true"
                        className="grid h-11 w-11 place-items-center rounded-full bg-[var(--brand-primary)] text-base font-bold text-background"
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className="mt-5 text-base font-semibold text-foreground">
                        <span className="sr-only">Etapa {i + 1}: </span>{p.title}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{p.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          );
        }
        if (editorial) {
          return (
            <section key={key} id="atendimento" className="bg-background">
              <div className={`${container} grid items-stretch gap-10 md:grid-cols-2 md:gap-16 ${compactSpacing ? "pt-14 pb-8 md:pt-24 md:pb-12" : "py-14 md:py-24"}`}>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] wl-kicker">
                    {copy.kicker ?? "Gente cuidando de gente"}
                  </p>
                  <h2 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
                    {copy.title ?? "Atendimento humano"}
                  </h2>
                  <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base">
                    {copy.subtitle ??
                      "Nada de robô decidindo pela sua viagem. Um consultor analisa a sua solicitação, monta as melhores opções e explica cada detalhe antes de você decidir."}
                  </p>
                  {!profile.hideConciergeActions && (
                    <div className="mt-9 flex flex-wrap gap-3">
                       <Button
                         size="lg"
                         className="wl-cta-primary bg-[hsl(var(--wl-ink))] text-white hover:bg-[hsl(var(--wl-ink))]/90 focus-visible:ring-[hsl(var(--wl-ink))] [&_svg]:text-white"
                         onClick={() => openRequest("pacotes")}
                       >
                         {copy.cta ?? "Solicitar atendimento"} <ArrowRight className="ml-2 h-4 w-4" />
                       </Button>
                      {waHref && !profile.hideConciergeWhatsapp && (
                        <Button
                          asChild
                          size="lg"
                          className="bg-[hsl(var(--wl-whatsapp))] text-white hover:bg-[hsl(var(--wl-whatsapp))]/90"
                        >

                          <a href={waHref} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="mr-2 h-4 w-4" /> {profile.conciergeWhatsappLabel ?? "Falar no WhatsApp"}
                          </a>
                        </Button>
                      )}
                    </div>
                  )}

                </div>
                <div className="wl-steps-card rounded-xl bg-[hsl(var(--wl-navy))] p-8 md:p-10">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-background/75">
                    Como funciona
                  </h3>
                  <ol className="mt-7 space-y-6">
                    {(profile.conciergeSteps ?? [
                      "Você envia a solicitação pela Central.",
                      "Montamos as melhores opções para o seu perfil.",
                      "Você recebe um orçamento claro para decidir.",
                      "Reservado, tudo fica na sua Área do Cliente.",
                    ]).map((step, i) => (
                      <li key={step} className="flex gap-4">
                        <span className={`wl-step-num grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${isImmHostname(hostname) ? "bg-primary text-primary-foreground" : "bg-background/15 text-background"}`}>
                          {i + 1}
                        </span>
                        <p className="pt-1.5 text-[15px] leading-relaxed text-background/90">{step}</p>
                      </li>
                    ))}

                  </ol>
                </div>
              </div>
              {/* Valor da consultoria humana: lista opcional definida pelo perfil. */}
              {!!profile.conciergePoints?.length && (
                <div className={`${container} ${compactSpacing ? "pb-8 md:pb-12" : "pb-14 md:pb-24"}`}>
                  {/* Galeria das etapas: 1 card no celular, 2 no tablet e 4 no desktop. */}
                  <Carousel
                    opts={{ align: "start", slidesToScroll: 1, containScroll: "trimSnaps" }}
                    aria-label="Etapas do atendimento"
                  >
                    <CarouselContent className="-ml-5">
                      {profile.conciergePoints.map((p) => (
                        <CarouselItem
                          key={p.key}
                          className="pl-5 basis-full sm:basis-1/2 lg:basis-1/4"
                        >
                          <div className="h-full rounded-xl border border-border/70 bg-card p-6">
                            <CheckCircle2
                              className="h-6 w-6 text-primary wl-accent-icon"
                              aria-hidden="true"
                              strokeWidth={1.6}
                            />
                            <h3 className="mt-4 text-base font-semibold text-foreground">{p.title}</h3>
                            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{p.text}</p>
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <div className="mt-6 flex items-center justify-center gap-3 md:justify-end">
                      <CarouselPrevious className="static h-11 w-11 translate-y-0" />
                      <CarouselNext className="static h-11 w-11 translate-y-0" />
                    </div>
                  </Carousel>
                </div>
              )}
            </section>
          );
        }
        return (
          <section key={key} id="atendimento" className="border-y border-border/60 bg-muted/30">
            <div className="mx-auto max-w-6xl px-4 py-14 md:py-16">
              <Card className="grid gap-8 p-8 md:grid-cols-2 md:p-10">
                <div>
                  <h2 className="text-2xl font-semibold text-foreground md:text-3xl">
                    {copy.title ?? "Atendimento humano"}
                  </h2>
                  <div className="mt-2 h-1 w-fit min-w-16 rounded-full bg-primary/70" />
                  <p className="mt-4 text-muted-foreground">
                    {copy.subtitle ??
                      "Nada de robô decidindo pela sua viagem. Um consultor analisa a sua solicitação, monta as melhores opções e explica cada detalhe antes de você decidir."}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Button size="lg" onClick={() => openRequest("pacotes")}>
                      Solicitar atendimento <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    {waHref && !profile.hideConciergeWhatsapp && (
                      <Button asChild size="lg" variant="outline">
                        <a href={waHref} target="_blank" rel="noopener noreferrer">
                          <MessageCircle className="mr-2 h-4 w-4" /> Falar no WhatsApp
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl bg-muted/50 p-6">
                  <h3 className="text-sm font-semibold text-foreground">Como funciona</h3>
                  <ol className="mt-4 space-y-4 text-sm text-muted-foreground">
                    <li><span className="font-medium text-foreground">1.</span> Você envia a solicitação pela Central.</li>
                    <li><span className="font-medium text-foreground">2.</span> Montamos as melhores opções para o seu perfil.</li>
                    <li><span className="font-medium text-foreground">3.</span> Você recebe um orçamento claro para decidir.</li>
                    <li><span className="font-medium text-foreground">4.</span> Reservado, tudo fica na sua Área do Cliente.</li>
                  </ol>
                </div>
              </Card>
            </div>
          </section>
        );
        }

      case "team": {
        // Lista vinda do perfil (equipe apresentada); sem lista, cai no titular real.
        const team = profile.team ?? [];
        const copy = copyFor("team");
        return (
          <section key={key} id="equipe" className="bg-background">
            <div className={editorial ? `${container} py-14 md:py-24` : "mx-auto max-w-6xl px-4 py-14 md:py-16"}>
              <SectionHeading
                eyebrow={copy.kicker ?? "EQUIPE"}
                title={copy.title ?? "Equipe e consultores"}
                subtitle={copy.subtitle}
                editorial={editorial}
              />
              {team.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {team.map((m) => (
                    <Card key={m.key} className="flex h-full flex-col gap-3 p-6">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                        <UserRound className="h-6 w-6" aria-hidden="true" strokeWidth={1.6} />
                      </span>
                      <p className="text-base font-semibold text-foreground">{m.name}</p>
                      <p className="text-sm font-medium text-primary">{m.role}</p>
                      <p className="text-sm leading-relaxed text-muted-foreground">{m.text}</p>
                    </Card>
                  ))}
                </div>
              ) : info.owner_name ? (
                <Card className="flex items-center gap-4 p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                    {info.owner_name.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{info.owner_name}</p>
                    <p className="text-sm text-muted-foreground">Consultoria de viagens</p>
                  </div>
                </Card>
              ) : null}
            </div>
          </section>
        );
      }

      case "testimonials": {
        const items = profile.testimonials ?? [];
        const copy = copyFor("testimonials");
        return (
          <section key={key} id="depoimentos" className="bg-background">
            <div className={editorial ? `${container} py-14 md:py-24` : "mx-auto max-w-6xl px-4 py-14 md:py-16"}>
              <SectionHeading
                eyebrow={copy.kicker ?? "DEPOIMENTOS"}
                title={copy.title ?? "Depoimentos"}
                subtitle={copy.subtitle}
                editorial={editorial}
              />
              {items.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((t) => (
                    <Card key={t.key} className="flex h-full flex-col p-6">
                      <Quote className="h-5 w-5 text-primary" aria-hidden="true" />
                      <p className="mt-4 flex-1 text-[15px] leading-relaxed text-foreground">{t.quote}</p>
                      <p className="mt-5 text-sm font-semibold text-foreground">{t.author}</p>
                      {t.context && <p className="text-sm text-muted-foreground">{t.context}</p>}
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="p-6">
                  <Quote className="h-5 w-5 text-primary" aria-hidden="true" />
                  <p className="mt-3 text-sm text-muted-foreground">
                    Espaço reservado para depoimentos reais de clientes, publicados pela agência.
                  </p>
                </Card>
              )}
            </div>
          </section>
        );
      }

      case "resorts":
        if (profile.key === "luxuryCurated") {
          return (
            <section key={key} id="brasil-sofisticado" aria-labelledby="brasil-sofisticado-titulo" className="scroll-mt-24 bg-background py-14 md:py-20">
              <div className={container}>
                <ParaisoBrasilMapSection hotels={paraisoBrasilHotels} baseUrl="https://brasil.paraisoviagens.com" />
              </div>
            </section>
          );
        }
        return (
          <section key={key} id="resorts" className="scroll-mt-24 bg-background py-14 md:py-20">
            <div className={container}>
              <AgencyResortsSection
                title={(profile.presentation || jeWhiteHome) ? `Explore os resorts do Brasil com a ${name}` : undefined}
                allHref={agencySiteHref("/resorts-brasil")}
                resortHref={(slug) => agencySiteHref(`/resorts-brasil/${slug}`)}
                curation={resortCuration}
                agencyName={name}
                mapPalette={resortsMapPaletteForProfile(profile.key)}
                enableMapZoom={isImmHostname(hostname)}
                compactZoomControls={isImmHostname(hostname)}
              />
            </div>
          </section>
        );

      case "sports":
        return <Fragment key={key}><AgencySportsEventsSection container={container} onRequest={setSportsEvent} hideSulAmericana2026={profile.key === "dricaOfficial"} /><AgencySportsRequestDialog hostname={hostname} event={sportsEvent} onClose={() => setSportsEvent(null)} /></Fragment>;

      case DREAM_TRIP_SERVICES_KEY:
        return <section id="servicos-de-viagem" className="bg-white scroll-mt-24" key={key}>
          <div className={`${container} py-12 md:py-16`}>
            <SectionHeading eyebrow="COMPLETE SUA VIAGEM" title="Mais tranquilidade, mais liberdade" editorial={editorial} />
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              {[
                { title: "Seguro viagem", body: "Compare Coris e Universal Assistance e escolha a proteção de acordo com seu roteiro.", path: TRAVEL_INSURANCE_PATH, Icon: ShieldCheck },
                { title: "Locação de carro", body: "Escolha onde retirar e devolver o carro e encontre a categoria certa para quem vai viajar.", path: CAR_RENTAL_PATH, Icon: Car },
              ].map(({ title, body, path, Icon }) => <a key={path} href={agencySiteHref(path)} className="group rounded-2xl border border-border bg-white p-6 transition hover:border-primary/50 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                <span className="mb-4 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden="true" /></span>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2 text-muted-foreground">{body}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">Conhecer e cotar <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
              </a>)}
            </div>
          </div>
        </section>;

      case DREAM_TRIP_TESTIMONIALS_KEY:
        return <DreamTripTestimonials key={key} />;

      case SHARED_RCA_VISA_KEY:
        return <div key={key} className="wl-alt-surface bg-card" data-preview-interactive={profile.presentation ? "" : undefined}><UsVisaHomeTeaser presentation={profile.presentation} agencyName={name} eyebrow={profile.key === "dreamTripBriefing13" ? "Vistos e passaportes" : undefined} /></div>;

      case "orlando":
        return (
          <Fragment key={key}>
            {profile.key === "immOfficial" && typeof window !== "undefined" &&
              isImmFlightHomePreview(window.location.hostname, hostname, noindex, window.location.search,
                window.parent !== window && /^https:\/\/lovable\.dev(?:\/|$)/.test(document.referrer)) &&
              <ImmFlightSpotlight container={container} />}
            {destinosJuFlightHome && <ImmFlightSpotlight agency="ju" container={container} />}
            {additionalFlightAgency && !siteStandard && !mundoOfficial && <ImmFlightSpotlight agency={additionalFlightAgency} container={container} />}
            <OrlandoTicketsSection hostname={hostname} phone={info.phone} />
            {(profile.key === "editorialDmc" || (!sharedRcaHome && !dreamTrip && profile.visaHome && profile.key !== "innovatiOfficial")) && (
              // O Visto americano é uma seção à parte: superfície branca própria
              // (o invólucro pai traz o degradê da seção Orlando).
              <div className="wl-alt-surface bg-card">
                <div data-preview-interactive={profile.presentation ? "" : undefined}><UsVisaHomeTeaser presentation={profile.presentation} /></div>
              </div>
            )}
          </Fragment>
        );

      case "avaliacoes":
        if (generatorPreview) return <section key={key} id="avaliacoes" className="bg-background"><div className={`${container} py-14 md:py-20`}><SectionHeading eyebrow={copyFor("avaliacoes").kicker || "AVALIAÇÕES"} title={copyFor("avaliacoes").title || "Avaliações de quem viaja"} editorial={editorial} /><p className="mt-5 text-muted-foreground">Avaliações do Google ainda não vinculadas.</p></div></section>;
        if (profile.presentation && !googleReviews) return <AgencyGoogleReviewsSection key={key} hostname={hostname} container={container} copy={copyFor("avaliacoes")} compactSpacing={compactSpacing} illustrative />;
        if (!googleReviews) return null;
        {
          const copy = copyFor("avaliacoes");
          return (
            <Fragment key={key}>
              <AgencyGoogleReviewsSection
                hostname={hostname}
                container={container}
                compactSpacing={compactSpacing}
                copy={{ kicker: copy.kicker, title: copy.title, subtitle: copy.subtitle }}
                innovati={profile.key === "innovatiOfficial"}
              />
              {profile.key !== "innovatiOfficial" && !!profile.partners?.length && (
                <section id="parceiros" aria-labelledby="agency-partners-title" className="scroll-mt-28 bg-white">
                  <div className={`${container} py-12 md:py-16`}>
                    <h2 id="agency-partners-title" className="text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">Parceiros</h2>
                    <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-4">
                      {profile.partners.map((partner) => (
                        <li key={partner.name} className="grid min-h-32 place-content-center justify-items-center gap-2 rounded-xl border border-border bg-white p-4 text-center">
                          <img src={partner.logo} alt="" loading="lazy" width={78} height={78} className="h-[78px] w-[78px] object-contain" />
                          <span className="text-sm font-semibold text-foreground">{partner.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}
            </Fragment>
          );
        }

      case "faq":
        {
        const copy = copyFor("faq");
        const footerNumber = profile.footer?.whatsappHidden && profile.key !== "curtiViagensOfficial"
          ? undefined : profile.footer?.whatsapp;
        const faqDestination = !lab ? resolveFaqDestination({
          phone: footerNumber ?? resolveSiteContacts(hostname).phone ?? info.phone,
          contactUrl: profile.whatsappChannels?.contact,
          email: profile.footer?.email ?? resolveSiteContacts(hostname).email,
          whatsappHidden: profile.hideFaqWhatsapp,
        }) : undefined;
        const faqContact = faqDestination || (profile.presentation && !lab)
          ? <AgencyFaqContact destination={faqDestination} agencyName={name} preview={profile.presentation} compact />
          : <Button variant="outline" size="lg" className="mt-6" onClick={() => openRequest("pacotes")}>
              Enviar uma solicitação <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>;
        if (editorial) {
          return (
            <section key={key} id="faq" className="bg-background">
              <div className={`${container} grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16 ${compactSpacing ? "pt-14 pb-8 md:pt-24 md:pb-12" : "py-14 md:py-24"}`}>
                <div className="md:sticky md:top-28 md:self-start">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)] wl-kicker">
                    {copy.kicker ?? "Antes de solicitar"}
                  </p>
                  <h2 className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">
                    {copy.title ?? "Perguntas frequentes"}
                  </h2>
                  <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
                    {copy.subtitle ?? <>Se a sua dúvida não estiver aqui, fale com uma consultora da{" "}<BrandText>{name}</BrandText>.</>}
                  </p>
                </div>
                <div>
                  <Accordion type="single" collapsible className="w-full border-t border-border/70">
                    {faq.map((item, index) => (
                      <AccordionItem
                        key={item.q}
                        value={`faq-${index}`}
                        className="border-b border-border/70"
                      >
                        <AccordionTrigger className="py-6 text-left text-[17px] font-semibold leading-snug text-foreground hover:no-underline md:text-lg">
                          {item.q}
                        </AccordionTrigger>
                        <AccordionContent className="pb-7 pr-6 text-[15px] leading-relaxed text-muted-foreground">
                          {item.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                  {faqContact}
                </div>
              </div>
            </section>
          );
        }
        return (
          <section key={key} id="faq" className="border-y border-border/60 bg-muted/30">
             <div className="mx-auto max-w-6xl px-4 py-14 md:py-16">
              <SectionHeading eyebrow={copy.kicker ?? "ANTES DE SOLICITAR"}
                title={copy.title ?? "Perguntas frequentes"} />
              <Accordion type="single" collapsible className="w-full">
                {faq.map((item, index) => (
                  <AccordionItem key={item.q} value={`faq-${index}`}>
                    <AccordionTrigger className="text-left text-base">{item.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              {faqContact}
            </div>
          </section>
        );
        }

      case "newsletter":
        {
        const copy = (previewNewsletter || jeWhiteHome) ? {
          ...copyFor("newsletter"),
          kicker: `Novidades da ${name}`,
          title: "Inspirações para sua próxima viagem",
          subtitle: `Receba ideias de roteiros e novidades da ${name}.`,
          cta: "Quero receber novidades",
        } : copyFor("newsletter");
        const shoppingSignup = profile.key === "shoppingOfficial";
        const directGroup = shoppingSignup ? null : safeWhatsappGroupUrl(profile.newsletterDirectGroupUrl);
        const luxuryMedia = profile.key === "luxuryCurated" ? profile.newsletterMedia : undefined;
        if (editorial && !karibu && profile.newsletterMedia && !luxuryMedia) {
          const media = profile.newsletterMedia;
          return (
            <Fragment key={key}>
            <section id="novidades" className="bg-background">
              <div className={`${container} ${compactSpacing ? "pt-8 pb-14 md:pt-12 md:pb-24" : "py-14 md:py-24"}`}>
                <div className="wl-newsletter-card wl-alt-gradient overflow-hidden rounded-2xl border border-[hsl(var(--wl-ink)_/_0.08)]">
                  <div className="grid items-stretch md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <div className={`px-8 py-12 md:px-14 md:py-16 ${siteStandard ? "wl-bagagem-newsletter-panel" : ""}`}>
                      <p className="wl-kicker inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[hsl(var(--wl-red,var(--primary)))]">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {copy.kicker ?? "Novidades da agência"}
                      </p>
                      <h2 className="mt-4 text-pretty text-3xl font-semibold leading-[1.1] text-[hsl(var(--wl-ink))] md:text-[clamp(2rem,3vw,2.6rem)]">
                        {copy.title ?? "Receba novidades e oportunidades"}
                      </h2>
                      <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-[hsl(var(--wl-ink)_/_0.75)] md:text-base">
                        {copy.subtitle}
                      </p>
                      <Button
                        size="lg"
                        className="wl-inspiration-cta mt-8 h-12 w-full rounded-xl bg-primary px-7 text-primary-foreground hover:bg-primary/90 md:w-auto"
                        onClick={() => setInspirationOpen(true)}
                      >
                        {copy.cta ?? "Quero entrar no grupo"} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                    <div className={`relative min-h-[240px] md:min-h-full ${jeWhiteHome || profile.key === "jeViagensBriefing30" ? "wl-je-newsletter-photo" : ""}`}>
                      <img src={media.src} alt={media.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                  </div>
                </div>
              </div>
            </section>
            {profile.socialStrip && <SocialStrip strip={profile.socialStrip} />}
            </Fragment>
          );
        }
        if (editorial) {
          return (
            <Fragment key={key}>
            <section id="novidades" className="bg-background">
              <div className={`${container} ${compactSpacing ? "pt-8 pb-14 md:pt-12 md:pb-24" : "py-14 md:py-24"}`}>
                <div className={`${karibu ? "wl-karibu-newsletter bg-[var(--std-deep)]" : `wl-newsletter-card ${copy.surface === "navy" ? "bg-[hsl(var(--wl-navy))]" : "bg-[var(--brand-primary)]"}`} ${shoppingSignup ? "wl-shopping-newsletter" : ""} overflow-hidden rounded-2xl ${luxuryMedia ? "wl-paraiso-newsletter" : "px-8 py-12 md:px-14 md:py-16"}`}>
                  <div className={luxuryMedia ? "wl-paraiso-newsletter-grid" : "grid items-center gap-10 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-14"}>
                    <div className={luxuryMedia ? "wl-paraiso-newsletter-copy" : undefined}>
                      <p className="wl-kicker inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                        <Mail className="h-3.5 w-3.5 wl-accent-icon" aria-hidden="true" /> {copy.kicker ?? "Novidades da agência"}
                      </p>
                       <h2 className={`mt-4 w-full break-words text-pretty text-3xl font-semibold leading-[1.12] text-white md:leading-[1.08] ${copy.titleSingleLine ? "lg:whitespace-nowrap md:text-[clamp(1.75rem,2.35vw,2.35rem)]" : "md:text-[clamp(2.25rem,3.25vw,2.75rem)]"}`}>
                         {copy.title ?? "Receba novidades e oportunidades"}
                      </h2>

                       <p className="mt-6 w-full max-w-4xl break-words text-pretty text-[15px] leading-relaxed text-white/80 md:text-base">
                        {copy.subtitle ??
                          "Envie uma solicitação com o seu e-mail e o canal preferido: passamos a avisar quando surgirem oportunidades no seu perfil de viagem."}
                      </p>
                    </div>
                    <div className={luxuryMedia ? "wl-paraiso-newsletter-action" : "md:justify-self-end"}>
                      {directGroup ? (
                        <Button asChild size="lg" className="wl-newsletter-cta h-12 w-full rounded-xl border border-white bg-white px-7 text-primary hover:bg-white/90 md:w-auto">
                          <a href={directGroup} target="_blank" rel="noopener noreferrer">
                            {copy.cta ?? "Entrar no grupo do WhatsApp"} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                          </a>
                        </Button>
                      ) : <Button
                        size="lg"
                        className={karibu ? "h-auto min-h-12 w-full whitespace-normal rounded-xl border border-transparent bg-[var(--bagagem-turquoise)] px-7 text-[var(--std-deep)] hover:bg-[var(--std-line)] md:w-auto" : innovatiOfficial ? "wl-newsletter-cta h-12 w-full rounded-xl border border-white bg-white px-7 text-primary hover:bg-white/90 md:w-auto" : "wl-newsletter-cta h-12 w-full rounded-xl border border-[var(--brand-secondary)] bg-[var(--brand-secondary)] px-7 text-[var(--brand-on-secondary)] hover:bg-[var(--brand-secondary-hover)] [&_svg]:text-[var(--brand-on-secondary)] md:w-auto"}
                        onClick={() => setInspirationOpen(true)}
                      >
                        {copy.cta ?? "Quero receber inspirações"}{" "}
                        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Button>}
                    </div>
                    {luxuryMedia && (
                      <div className="wl-paraiso-newsletter-photo">
                        <img src={luxuryMedia.src} alt={luxuryMedia.alt} loading="lazy" decoding="async" width={1200} height={800} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
            {profile.socialStrip && <SocialStrip strip={profile.socialStrip} />}
            </Fragment>
          );
        }
        return (
          <section key={key} id="novidades" className="mx-auto max-w-6xl px-4 py-14 md:py-16">
            <Card className="flex flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                   <h2 className="w-full break-words text-pretty text-xl font-semibold leading-tight text-foreground">
                     {copy.title ?? "Receba novidades e oportunidades"}
                  </h2>
                   <p className="mt-1.5 w-full max-w-4xl break-words text-pretty text-sm text-muted-foreground">
                    {copy.subtitle ??
                      "Envie uma solicitação com o seu e-mail e o canal preferido: passamos a avisar quando surgirem oportunidades no seu perfil de viagem."}
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                className="bg-[var(--brand-secondary)] text-[var(--brand-on-secondary)] hover:bg-[var(--brand-secondary-hover)]"
                onClick={() => setInspirationOpen(true)}
              >
                {copy.cta ?? "Quero receber inspirações"}
              </Button>
            </Card>
          </section>
        );
        }

      default:
        return null;
    }
  };

  const sharePreview = resolveAgencySharePreview(info.hostname);
  const shoppingHero = profile.key === "shoppingOfficial";
  const shoppingCruiseHeadline = shoppingHero && current?.title === "Que tal explorar novos destinos pelo mar?";
  const heroControls = slides.length > 1 && (
    <div data-hero-nav-placement={shoppingHero ? "above-quote-right" : profile.key === "innovatiOfficial" ? "inline-left" : undefined}
        className={`flex items-center gap-3 ${editorial ? "md:hidden" : ""} ${shoppingHero ? "mt-5 justify-end" : profile.key === "innovatiOfficial" ? "mt-6 justify-start" : profile.heroPresentation?.actionsPlacement === "right" ? "" : editorial ? "mt-6" : "mt-8"}`}>
      <button
        type="button"
        aria-label="Destaque anterior"
        onClick={() => setSlide((s) => (s - 1 + slides.length) % slides.length)}
        className={`grid ${shoppingHero ? "h-11 w-11" : "h-9 w-9"} place-items-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          editorial ? "text-white [&_svg]:text-white" : "text-primary-foreground"
        }`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="flex gap-2">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir para o destaque ${i + 1}`}
            aria-current={i === slide}
            onClick={() => setSlide(i)}
            className={`h-1.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              i === slide ? "w-8 bg-white" : "w-4 bg-white/40"
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label="Próximo destaque"
        onClick={() => setSlide((s) => (s + 1) % slides.length)}
        className={`grid ${shoppingHero ? "h-11 w-11" : "h-9 w-9"} place-items-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          editorial ? "text-white [&_svg]:text-white" : "text-primary-foreground"
        }`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
  return (
    <>
      {isMundoSeoHost(info.hostname) ? null : sharePreview && !profile.presentation ? (
        <SEO
          title={sharePreview.title}
          exactTitle
          noindex={noindex}
          description={sharePreview.description}
          canonical={sharePreview.canonical}
          image={sharePreview.image}
          imageType="image/jpeg"
          imageAlt={`Logotipo ${sharePreview.siteName}`}
          siteName={sharePreview.siteName}
          jsonLd={jsonLd}
        />
      ) : profile.seo && (
        <SEO
          title={profile.seo.title}
          exactTitle
          noindex={noindex}
          description={profile.seo.description}
          canonical={profile.seo.canonical ?? "/"}
          jsonLd={profile.presentation ? undefined : jsonLd}
        />
      )}
      {/* PRIMEIRA DOBRA: hero + Central de Solicitações avançando sobre o banner */}
      {showHero && (
      <section
        id="topo"
        className={
          standardizedBriefingFold
            ? (dreamTrip
              ? "relative h-[480px] min-h-[calc(var(--dream-trip-quote-overlap)+21rem)] overflow-hidden md:h-[500px] md:min-h-[500px]"
              // Like IMM, Requinte must grow with the hero copy + measured quote overlap on mobile.
              // The fixed 360px height clips long headlines and puts the quote heading over the controls.
              : requinteHome
              ? "relative h-auto min-h-[360px] overflow-hidden md:h-[500px]"
              : "relative h-[360px] min-h-[360px] overflow-hidden md:h-[500px]")
            : editorial
            ? profile.key === "innovatiOfficial" || shoppingHero
              ? "relative min-h-[330px] overflow-hidden md:min-h-[500px]"
              : (siteStandard || profile.key === "mundoEmCoresBriefing14" || (profile.key === "karibuBriefing21" || profile.key === "karibuOfficial") || (profile.key === "arenaBriefing23" || profile.key === "arenaOfficial") || (profile.key === "bardelliMundoPreview" || profile.key === "bardelliMundoOfficial") || (profile.key === "bagagemNaMaoBriefing19" || profile.key === "bagagemNaMaoOfficial") || profile.key === "innovatiBriefing24" || (profile.key === "shoppingBriefing25" || profile.key === "immOfficial") || profile.key === "pristurBriefing22" || profile.key === "pristurOfficial")
              ? "relative overflow-hidden pb-14 md:min-h-[500px] md:pb-16 lg:h-[500px]"
              : "relative overflow-hidden pb-14 md:min-h-[500px] md:pb-16"
            : "relative overflow-hidden pb-32 md:pb-40"
        }
        style={editorial ? {
          // Reserve space for the rising quote panel and its heading without clipping hero controls.
          ...(dreamTrip ? { "--dream-trip-quote-overlap": topOverlap } : {}),
          paddingBottom: profile.key === "innovatiOfficial"
            ? (showRequests ? Math.round(quoteHalf) : 0) + 56
            : `calc(${topOverlap} + ${shoppingHero ? "2rem" : "1.5rem"})`,
        } as CSSProperties : undefined}
        data-briefing-first-fold={standardizedBriefingFold || undefined}
        data-mundo-panoramic-hero={mundoSignpostHero || undefined}
        data-mundo-europe-hero={mundoEuropeHero || undefined}
        data-mundo-hero={mundoOfficial || undefined}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-roledescription="carrossel"
        aria-label="Destaques da agência"
      >
        {dreamTrip && <div className="absolute right-4 top-3 z-20 md:right-8">
          <KaribuHighlightPhotoCredits agencyName={name} photos={dreamTripBannerPhotos} showEdits sectionName="banners" onImage />
        </div>}
        <div className="absolute inset-0">
          {mundoSignpostHero ? (
            <picture data-mundo-signpost-photo className="absolute inset-0 block">
              <source media="(min-width: 768px)" srcSet="/images/mundo-em-cores/placas-panoramico.webp" />
              <img
                src="/images/mundo-em-cores/placas-celular.webp"
                alt="Placas: Viagens, Artes, Novidades, Criando Memórias."
                className="h-full w-full object-cover object-[right_top] md:object-[68%_bottom] min-[2300px]:object-[50%_69%] min-[3000px]:object-[50%_59%]"
                fetchPriority="high"
              />
            </picture>
          ) : mundoEuropeHero ? (
            <>
              <img
                src="/images/mundo-em-cores/europa-kotor-panoramico.webp"
                alt="Panorama da baía de Kotor, em Montenegro, com as casas entre a montanha e a orla."
                data-mundo-europe-photo
                className="h-full w-full object-cover object-[62%_66%]"
              />
              <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-r from-[#071d30]/65 via-[#071d30]/25 to-transparent md:block" />
              <style>{`
                @media (max-width: 767.98px) {
                  #topo[data-mundo-europe-hero] { background-color: #1d5673; }
                  #topo [data-mundo-europe-photo] {
                    position: absolute;
                    inset: 0 0 auto;
                    height: 66%;
                    object-position: 60% center;
                    mask-image: linear-gradient(to bottom, #000 83%, transparent);
                  }
                }
                @media (min-width: 1024px) {
                  #topo[data-mundo-europe-hero] { min-height: clamp(500px, 25vw, 960px); }
                }
              `}</style>
            </>
          ) : current.image && HERO_VIDEO_BY_IMAGE[current.image] ? (
            <video
              key={HERO_VIDEO_BY_IMAGE[current.image]}
              src={HERO_VIDEO_BY_IMAGE[current.image]}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label={`${name} — ${(current.title ?? "").replace(/\s*\n\s*/g, " ")}`}
              className={`h-full w-full bg-primary object-cover ${heroImagePositionClass}`}
            />
          ) : current.image ? (
            <img
              src={current.image}
              alt={jeDisneyHero ? "Castelo da Cinderela no Magic Kingdom, em Orlando" : dreamTrip ? (dreamTripBannerPhotos.find(photo => photo.image === current.image)?.caption ?? "") : current.image === DESTINATION_IMAGES.bagagemPisaHero ? "Imagem ilustrativa da Torre de Pisa, na Itália" : `${name} — ${(current.title ?? "").replace(/\s*\n\s*/g, " ")}`}
              className={`h-full w-full object-cover ${heroImagePositionClass}`}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/90 via-primary to-primary/70" />
          )}
          {mundoOfficial && <style>{`
            @media (max-width: 767.98px) {
              #topo[data-mundo-hero] h1 {
                display: block;
                overflow: visible;
                text-overflow: clip;
                -webkit-line-clamp: unset;
                text-wrap: balance;
              }
              #topo[data-mundo-panoramic-hero] h1 {
                font-size: clamp(1.25rem, 5.7vw, 1.625rem);
              }
            }
          `}</style>}
          {mundoSignpostHero && <style>{`
            /* Anchor the five signs, not the center of the photograph, on desktop. */
            @media (min-width: 1024px) {
              [data-mundo-signpost-photo] img {
                position: absolute;
                left: 74.5%;
                top: min(42%, calc(100% - 158px - clamp(94px, 5.8vw, 260px)));
                width: max(112%, clamp(1840px, 147vw, 1940px));
                max-width: none;
                height: auto;
                transform: translate(-76.7%, -51.4%);
              }
            }
            @media (min-width: 2640px) {
              #topo[data-mundo-panoramic-hero] { min-height: 19vw; }
            }
          `}</style>}
          {profile.heroPresentation?.overlay !== "none" && (
          <div
            className={
              siteStandard
                ? "absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent md:from-black/55 md:via-black/20"
                : editorial
                ? profile.heroPresentation?.overlay === "strongLeft"
                  ? "absolute inset-0 bg-gradient-to-r from-[hsl(220_12%_7%/0.96)] via-[hsl(220_12%_7%/0.7)] to-[hsl(220_12%_7%/0.12)] md:from-[hsl(220_12%_7%/0.94)] md:via-[hsl(220_12%_7%/0.58)] md:to-[hsl(220_12%_7%/0.06)]"
                  : "absolute inset-0 bg-gradient-to-r from-[hsl(220_12%_7%/0.9)] via-[hsl(220_12%_7%/0.6)] to-[hsl(220_12%_7%/0.05)]"
                : "absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25"
            }
          />
          )}
          {editorial && !siteStandard && profile.heroPresentation?.overlay !== "none" && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[hsl(220_12%_7%/0.6)] via-[hsl(220_12%_7%/0.28)] to-[hsl(220_12%_7%/0.18)] md:bg-gradient-to-t md:from-[hsl(220_12%_7%/0.45)] md:via-transparent md:to-transparent"
            />
          )}
          {siteStandard && <style>{`#topo h1, #topo p { text-shadow: 0 2px 10px hsl(220 15% 8% / .65), 0 1px 3px hsl(220 15% 8% / .62); }`}</style>}
          {profile.heroPresentation?.overlay === "none" && (
            <>
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[hsl(220_12%_7%/0.5)] via-[hsl(220_12%_7%/0.22)] to-transparent md:from-[hsl(220_12%_7%/0.42)] md:via-[hsl(220_12%_7%/0.14)]" />
              <style>{`#topo h1, #topo h1 + *, #topo p { text-shadow: 0 2px 14px hsl(220 12% 7% / 0.55), 0 1px 3px hsl(220 12% 7% / 0.45); }`}</style>
            </>
          )}
        </div>

        <div
          data-hero-copy={editorial ? "" : undefined}
          className={`relative ${container} ${
            editorial
              ? profile.heroPresentation?.actionsPlacement === "right"
                ? "pb-10 pt-12 md:pb-16 md:pt-14"
                : "pb-6 pt-20 md:pb-8 md:pt-24"
              : "pb-10 pt-20 md:pt-32"
          }`}
        >
          <div
            className={`relative ${
              innovatiCruiseHeadline || shoppingCruiseHeadline ? "w-full"
                : editorial && profile.heroPresentation?.actionsPlacement !== "right"
                ? AGENCY_HERO_COPY_CLASS
                : "w-full"
            } ${mundoSignpostHero ? "max-w-[62%] md:max-w-[65%]" : ""}`}
          >
          {editorial ? (
            <p className="mb-4 inline-flex max-w-full items-center gap-2 whitespace-nowrap text-[clamp(9px,2.6vw,11px)] font-bold uppercase tracking-[0.12em] wl-hero-kicker md:mb-5 md:tracking-[0.18em] text-white [&_svg]:text-white">
               {current.kicker ?? profile.heroPresentation?.kicker ?? (location ? `Consultoria de viagens · ${location}` : "Consultoria de viagens")}
            </p>
          ) : (
            <p className="mb-4 inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-primary-foreground backdrop-blur">
              {location ? `Consultoria de viagens · ${location}` : "Consultoria de viagens"}
            </p>
          )}
           <div className={profile.heroPresentation?.actionsPlacement === "right" ? "flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10" : undefined}>
          <h1
            data-innovati-cruise-headline={innovatiCruiseHeadline || undefined}
            data-shopping-cruise-headline={shoppingCruiseHeadline || undefined}
            className={
               editorial
                 ? `${profile.heroPresentation?.titleWeight === "regular" ? AGENCY_HERO_TITLE_LIGHT_CLASS : AGENCY_HERO_TITLE_CLASS} ${profile.heroPresentation?.preserveTitleLineBreaks ? "md:whitespace-pre-line md:max-w-none md:text-[clamp(2.25rem,3.3vw,3rem)] lg:flex-1" : ""} ${current.textWidth === "narrowLeft" ? "lg:max-w-[38ch] lg:flex-none" : ""} ${!profile.heroPresentation?.preserveTitleLineBreaks && current.title?.includes("\n") ? "whitespace-pre-line" : ""}`
                 : "line-clamp-2 w-full max-w-5xl break-words text-pretty text-[1.625rem] font-semibold leading-[1.12] md:line-clamp-none tracking-tight text-primary-foreground md:text-6xl"
            }
          >
            {current.title}
          </h1>
          {profile.heroPresentation?.actionsPlacement === "right" && profile.heroPresentation.cta && (
            <Button
              size="lg"
              data-hero-cta-placement="right"
              className="self-start bg-primary text-primary-foreground hover:bg-primary/90 lg:mb-1 lg:shrink-0 lg:self-end"
              onClick={() => openRequest(profile.heroPresentation?.cta?.service ?? "pacotes")}
            >
              {profile.heroPresentation.cta.label} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
          </div>
          {/* Karibu approved copy includes a subtitle on all screen sizes. */}
          <div className={dreamTrip ? "block max-w-[32ch] md:max-w-none" : "hidden md:block"} data-hero-subtitle>
            <p
              className={
                 editorial
                   ? `${AGENCY_HERO_SUBTITLE_CLASS} ${standardTenant || dreamTrip ? "max-md:line-clamp-none" : ""}`
                   : "mt-3 line-clamp-2 w-full max-w-5xl break-words text-pretty text-[14px] leading-snug text-primary-foreground/85 md:mt-4 md:line-clamp-none md:text-lg"
              }
            >
              {current.subtitle}
            </p>
          </div>
          {current.imageCredit && profile.key !== "jeViagensBriefing30" && profile.key !== "jeViagensOfficial" && (
            <p className="wl-hero-credit mt-3 text-[10px] leading-relaxed text-primary-foreground" title={`${current.imageCredit.source} · ${current.imageCredit.licenseUrl}`}>
              Foto: {current.imageCredit.author} · <a href={current.imageCredit.source} target="_blank" rel="noopener noreferrer" className="underline">Fonte</a> · <a href={current.imageCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">{current.imageCredit.license}</a> · recorte/WebP
            </p>
          )}
          <div
            data-hero-actions-placement={profile.heroPresentation?.actionsPlacement ?? "inline"}
            className={
              profile.heroPresentation?.actionsPlacement === "right"
                ? (standardTenant || bagagemOfficial ? "relative z-[1] mt-5 flex justify-end md:hidden" : "mt-6 flex md:hidden")
                : undefined
            }
          >
            {profile.heroPresentation?.cta && profile.heroPresentation.actionsPlacement !== "right" && (
              <Button
                size="lg"
                className="wl-hero-cta mt-7 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => openRequest(profile.heroPresentation?.cta?.service ?? "pacotes")}
              >
                {profile.heroPresentation.cta.label}{" "}
                <span className="wl-hero-cta-arrow inline-flex items-center" aria-hidden="true">
                  <ArrowRight className="ml-2 h-4 w-4" />
                </span>
              </Button>
            )}

            {!shoppingHero && heroControls}
          </div>
          </div>
          {shoppingHero && heroControls}
        </div>
      </section>
      )}

      {/* Oculta só visualmente: o modal de solicitação segue disponível. */}
      <div id="central-solicitacoes" className="scroll-mt-24" hidden={!showRequests}>
      {editorial ? (
        /* 50/50 EXATO: o card sobe metade da própria altura e o fundo areia
           começa no eixo central dele, então a base da foto corta o card ao meio. */
        <section
          id="cotacao"
          className="relative z-10"
          style={{
            marginTop: `calc(-1 * ${topOverlap})`,
            // A seção seguinte sobe até o eixo central do card: a metade
            // inferior da caixa fica sobre o fundo dessa seção (sem faixa vazia).
            marginBottom: `calc(-1 * ${bottomOverlap})`,
          }}
        >
          <div ref={requestCenterRef} className={`relative ${container}`}>
            {profile.requestCenter?.titlePlacement === "above-card" && profile.requestCenter.title && (
              <h2 className="wl-qq-heading absolute bottom-full left-6 z-0 mb-0 max-w-[calc(100%-3rem)] translate-y-2 whitespace-nowrap rounded-t-xl rounded-b-none bg-primary px-4 pb-4 pt-2 text-[clamp(0.95rem,4.6vw,1.25rem)] font-semibold leading-tight text-primary-foreground md:left-12 md:rounded-t-2xl md:px-4 md:pb-3.5 md:pt-2 md:text-xl lg:left-14">
                {profile.requestCenter.title}
              </h2>
            )}
            {showHero && editorial && slides.length > 1 && (
              <div
                data-hero-nav-placement="bottom-right"
                className={`absolute bottom-full mb-5 hidden items-center gap-3 md:mb-6 md:flex ${mundoSignpostHero ? "left-1/2 -translate-x-1/2" : "right-4 md:right-6 lg:right-8"} ${standardTenant || bagagemOfficial ? "z-20" : ""}`}
              >
                <button type="button" aria-label="Destaque anterior" onClick={() => setSlide((s) => (s - 1 + slides.length) % slides.length)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&_svg]:text-white">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex gap-2">
                  {slides.map((_, i) => (
                    <button key={i} type="button" aria-label={`Ir para o destaque ${i + 1}`} aria-current={i === slide} onClick={() => setSlide(i)} className={`h-1.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${i === slide ? "w-8 bg-white" : "w-4 bg-white/40"}`} />
                  ))}
                </div>
                <button type="button" aria-label="Próximo destaque" onClick={() => setSlide((s) => (s + 1) % slides.length)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&_svg]:text-white">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <div ref={quoteCardRef} className="relative z-10 drop-shadow-[0_24px_50px_hsl(220_12%_10%/0.22)]">
              <AgencyQuickQuote
                hostname={hostname}
                agencyName={name}
                service={service}
                onServiceChange={setService}
                open={requestOpen}
                onOpenChange={setRequestOpen}
                copy={profile.requestCenter}
              />
            </div>
          </div>
        </section>
      ) : (
        <div ref={requestCenterRef} className="relative z-10 mx-auto -mt-24 max-w-5xl px-4 md:-mt-28">
          <AgencyQuickQuote
            hostname={hostname}
            agencyName={name}
            service={service}
            onServiceChange={setService}
            open={requestOpen}
            onOpenChange={setRequestOpen}
            copy={profile.requestCenter}
          />
        </div>
      )}
      </div>

      {/* Apresentação comercial: o laboratório não mostra mapa do catálogo nem
          etiquetas internas entre seções (só o conteúdo das próprias seções). */}
      {(() => { let rendered = 0; let afterCruise = false; let previousRenderedKey: AgencySectionKey | undefined; return sections.map((section, index) => {
        if (generatorPreview) {
          const key = String(section.key).replace("generator-", "");
          let previewNode = renderSection(section.key);
          if (key === "visa") previewNode = <section id="visto-americano" className="bg-background"><div className={`${container} py-14 md:py-20`}><UsVisaHomeTeaser presentation /></div></section>;
          if (key === "social") {
            const links = (["instagram", "facebook", "tiktok", "youtube"] as const).flatMap((network) => { const url = generatorPreview.draft.institutional[network]; return url ? [{ network, url }] : []; });
            previewNode = <section id="redes-sociais" className="bg-background">{links.length ? <SocialStrip strip={{ title: generatorPreview.draft.sections.find((s) => s.key === "social")?.title || "Acompanhe a agência nas redes sociais", links }} /> : <div className={`${container} py-14`}><SectionHeading eyebrow="REDES SOCIAIS" title="Acompanhe a agência" editorial={editorial} /><p className="mt-5 text-muted-foreground">Canais oficiais em preparação.</p></div>}</section>;
          }
          if (!previewNode) return null;
          return <div key={section.key} className="sg-home-section" data-generator-section={key} style={index === 0 && editorial ? { paddingTop: bottomOverlap } : undefined}>{previewNode}</div>;
        }
        const node = renderSection(section.key);
        if (!node) return null;
        const mundoDivider = mundoOfficial && (
          (previousRenderedKey === "modules" && section.key === "orlando") ||
          (previousRenderedKey === "resorts" && section.key === "flights") ||
          (previousRenderedKey === MUNDO_CLUB_MED_KEY && section.key === "about")
        );
        const karibuDivider = karibu && (
          (previousRenderedKey === "offers" && section.key === "flights") ||
          (previousRenderedKey === "flights" && section.key === "destinations")
        ) ? `${previousRenderedKey}-${section.key}` : undefined;
        // Partners render at the end of the concierge wrapper, immediately before FAQ.
        const jeDividerOmitted =
          (previousRenderedKey === "flights" && section.key === BAGAGEM_FLIGHT_SEARCH_KEY) ||
          (previousRenderedKey === "about" && section.key === "differentials") ||
          (previousRenderedKey === "differentials" && section.key === "concierge") ||
          (previousRenderedKey === "concierge" && section.key === "faq" && !!profile.partners?.length) ||
          (previousRenderedKey === "faq" && section.key === "newsletter");
        const jeDividerBefore = jeWhiteHome && !!previousRenderedKey && !jeDividerOmitted;
        previousRenderedKey = section.key;
        let tagged = node;
        if (profile.key === "luxuryCurated") {
          // FAQ and credentials override the alternating rhythm. The newsletter
          // has a white outer surface; its blue panel keeps its own color.
          const alternatingTint = section.key !== "newsletter" && rendered++ % 2 === 1;
          const tinted = section.key === "faq" || (section.key !== "credentials" && alternatingTint);
          return (
            <div key={section.key} className={`wl-paraiso-home-surface${tinted ? " wl-paraiso-home-tint" : ""}`}
              style={index === 0 && editorial ? { paddingTop: bottomOverlap } : undefined}>
              {node}
            </div>
          );
        }
        if (karibu && !siteStandard) {
          // A faixa azul de cruzeiros interrompe a sequência; a próxima começa branca.
          const cruise = section.key === "authority";
          const gradient = !cruise && rendered % 2 === (afterCruise ? 1 : 0);
          if (cruise) afterCruise = true;
          rendered = cruise ? 0 : rendered + 1;
          return (
            <div key={section.key} className={cruise ? "wl-karibu-cruise" : `wl-karibu-surface ${gradient ? "wl-karibu-gradient" : ""}`}
              style={index === 0 && editorial ? { paddingTop: bottomOverlap } : undefined}>
              {node}
            </div>
          );
        }
        if (siteStandard) {
          // Conta apenas as seções exibidas e reinicia no branco depois da faixa azul.
          const cruise = section.key === "authority";
          const intro = section.key === "offers" || section.key === "flights" || section.key === "blog" || section.key === BAGAGEM_FLIGHT_SEARCH_KEY || section.key === "resorts" || (karibu && section.key === "modules");
          const alwaysWhite = intro || section.key === "destinations" || section.key === "newsletter";
          const alwaysTinted = section.key === "orlando" || section.key === "modules" || section.key === "faq";
          const gradient = alwaysTinted || (!cruise && !alwaysWhite && rendered % 2 === 1);
          if (!intro) rendered = cruise ? 0 : rendered + 1;
          return (
            <div key={section.key}
              className={`wl-alt-surface wl-bagagem-home-surface ${jeWhiteHome ? "wl-je-white-section" : ""} ${cruise ? "wl-bagagem-season" : gradient && !jeWhiteHome ? "wl-bagagem-home-tint" : ""}`}
              data-je-home-divider={jeDividerBefore || undefined}
              data-bagagem-section={section.key}
              style={index === 0 && editorial ? { paddingTop: bottomOverlap } : undefined}>
              {karibuDivider && <hr aria-hidden="true" className="m-0 border-0 border-t border-[#e1e4e4]" data-karibu-divider={karibuDivider} />}
              {node}
              {(profile.key === "jeViagensBriefing30" || profile.key === "jeViagensOfficial") && section.key === "concierge" && !!profile.partners?.length && (
                <InnovatiPartnersCarousel container={container} partners={profile.partners} agencyName={name} />
              )}
            </div>
          );
        }
        if (profile.key === "innovatiOfficial") {
          return (
            <div key={section.key} className="wl-alt-surface wl-innovati-home-surface"
              data-innovati-section={section.key}
              style={index === 0 && editorial ? { paddingTop: bottomOverlap } : undefined}>
              {node}
              {section.key === "concierge" && !!profile.partners?.length && (
                <InnovatiPartnersCarousel container={container} partners={profile.partners} />
              )}
            </div>
          );
        }
        if (profile.alternateSurfaces) {
          // Alternância declarada no perfil: branco, degradê, branco, degradê…
          // 100 Limites começa em degradê e conta o Visto americano (dentro de
          // "orlando") como uma superfície branca própria.
          const startGradient = profile.key === "editorialDmc";
          const gradient = (rendered % 2 === (startGradient ? 0 : 1)) && section.key !== "newsletter";
          rendered += 1;
          if (startGradient && section.key === "orlando") rendered += 1;
          tagged = (
            <div key={`${section.key}-surface`} className={`wl-alt-surface ${profile.presentation && section.key === "authority" ? "wl-presentation-dark" : ""} ${gradient ? "wl-alt-gradient" : "bg-card"}`}
              data-mundo-section-divider={mundoDivider ? section.key : undefined}>
              {node}
            </div>
          );
          if (index === 0 && editorial) {
            return (
              // 100 Limites: faixa sob o solicitador sempre branca pura.
              <div key={`${section.key}-offset`} className={gradient && profile.key !== "editorialDmc" ? "wl-alt-gradient" : "bg-card"} style={{ paddingTop: bottomOverlap }}>

                {tagged}
              </div>
            );
          }
          return tagged;
        }
        if (!editorial || index !== 0) return tagged;
        // Compensa a metade inferior do card na primeira seção após a cotação,
        // preservando a superfície da própria seção (sem nova faixa vazia).
        // A cor precisa ser a MESMA superfície da seção que abre a página.
        const surface =
          section.key === "dmc"
            ? dmc?.presentation?.surface === "light"
              ? "bg-card"
              : "bg-[hsl(var(--wl-navy))]"
            : section.key === "destinations" ||
                section.key === "modules" ||
                section.key === "differentials" ||
                section.key === "faq"
              ? "wl-soft-gradient bg-[hsl(var(--wl-sand))]"
              : "bg-background";
        return (
          <div
            key={`${section.key}-offset`}
            className={surface}
            style={{ paddingTop: bottomOverlap }}
          >
            {tagged}
          </div>
        );
      }); })()}

      {profile.resortsMap?.enabled && profile.resortsMap.showOnHome && (
        <section id="resorts-brasil" className="bg-background py-16 md:py-24">
          <div className={container}><BrazilResortsMap /></div>
        </section>
      )}

      {profile.whatsappChannels && (
        <section id="whatsapp" aria-labelledby="agency-whatsapp-title" className="bg-background py-12 text-center md:py-16">
          <div className={container}>
            <h2 id="agency-whatsapp-title" className="text-2xl font-semibold tracking-tight md:text-3xl">Oportunidades e atendimento pelo WhatsApp</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Entre no grupo para acompanhar as oportunidades. Se preferir, fale diretamente com a agência.</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild className="min-h-11">
                <a data-agency-whatsapp="group" href={profile.whatsappChannels.group} target="_blank" rel="noopener noreferrer">
                  <Users className="mr-2 h-4 w-4" aria-hidden="true" /> Entrar no grupo de oportunidades
                </a>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <a data-agency-whatsapp="contact" href={profile.whatsappChannels.contact} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" /> Falar com a agência no WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Captação "Receba inspirações": tenant resolvido no servidor pelo hostname. */}
      <AgencyInspirationDialog
        open={inspirationOpen}
        onOpenChange={setInspirationOpen}
        hostname={hostname}
        agencyName={name}
        groupUrl={bagagemOfficial || innovatiOfficial || shoppingHero ? undefined : info.whatsapp_group_url || profile.inspirationDialog?.groupUrl}
        chooseChannel={shoppingHero}
        requireInnovatiCrmGroupAccess={innovatiOfficial}
        requireCrmGroupAccess={bagagemOfficial}
        title={profile.inspirationDialog?.title}
        description={profile.inspirationDialog?.description}
        submitLabel={profile.inspirationDialog?.submitLabel}
        notice={profile.inspirationDialog?.notice}
        simulate={previewNewsletter}
      />
    </>
  );
}

function DifferentialGalleryButton({ title, gallery }: { title: string; gallery: { label: string; items: { src: string; alt: string }[] } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-preview-local="true" onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
        {gallery.label} ({gallery.items.length}) <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
      <DifferentialGalleryDialog open={open} onOpenChange={setOpen} title={title} items={gallery.items} />
    </>
  );
}
