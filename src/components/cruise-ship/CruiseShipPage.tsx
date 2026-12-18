import { canShowAgencyLuna, isLunaShip } from "@/lib/cruiseShips/lunaAgencyRelease";
import { canShowBagagemDisney, isReleasedDisneyShip } from "@/lib/cruiseShips/disneyAgencyRelease";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./cruiseShipPage.css";
import type { CruiseShipContent } from "@/lib/cruiseShips/types";
import { buildItineraryGroups, dateLabel, variantCalls, variantMonths, withCurrentSailingDates, type ItineraryGroup } from "@/lib/cruiseShips/itineraryGroups";
import { cruiseQuotePayload, HELP_LABEL, validCruiseQuote, type CruiseQuoteForm } from "@/lib/cruiseShips/quoteRequest";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import { AddToTripButton, useTripCartAccount } from "@/components/whitelabel/TripCart";
import { Input } from "@/components/ui/input";
import { brazilToday } from "@/lib/cruiseShips/season";
import { agencySiteHref } from "@/lib/agencyContextLink";
import { cruiseProductMap } from "@/lib/cruiseShips/productMap";

/**
 * Shared cruise ship page (approved Harmony layout). Rendered INSIDE the
 * agency's own AgencySiteLayout (header/footer untouched); every style is
 * scoped under `.csp`. Agency colors come from the layout's --brand-* tokens.
 */
const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14l11-7z" /></svg>;

const maskPhone = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  const local = digits.slice(2);
  const split = local.length > 8 ? 5 : 4;
  return `(${digits.slice(0, 2)}) ${local.slice(0, split)}${local.length > split ? `-${local.slice(split)}` : ""}`;
};

const emptyForm = (): CruiseQuoteForm => ({ name: "", phone: "", email: "", period: "", adults: 2, children: 0, ages: "", cabin: "", consent: false });

function openDialog(d: HTMLDialogElement | null) { if (d && !d.open) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); } }
function closeDialog(d: HTMLDialogElement | null) { if (d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); } }

function MediaCredit({ ship, plainDisneyCredit }: { ship: CruiseShipContent; plainDisneyCredit: boolean }) {
  if (plainDisneyCredit) return <div className="media-line media-credit"><span>{ship.credit}</span></div>;
  return <div className="media-line media-credit"><span>{ship.credit} {(ship.shipSlug === "norwegian-luna" || ship.lineSlug === "disney-cruise-line") && ship.creditUrl ? <a href={ship.creditUrl} target="_blank" rel="noopener noreferrer">{ship.shipSlug === "norwegian-luna" ? "Acervo oficial da NCL ↗" : "Fonte oficial da companhia ↗"}</a> : "Fonte: site oficial da companhia."}</span></div>;
}

export function CruiseShipPage({ ship, hostname, previewVideo, previewRouteStyle, draftPreview }: {
  ship: CruiseShipContent;
  hostname: string;
  previewVideo?: { id: string; title: string };
  previewRouteStyle?: { waterColor: string; compactSummaries: boolean };
  /** Optional review-only slots. Never permit simulated submission on a real tenant. */
  draftPreview?: {
    disneyFleetEditorial?: boolean;
    gallery?: ReactNode;
    routes?: (select: (id: string) => void) => ReactNode;
    routeOptions: { id: string; label: string }[];
    validForm: (form: CruiseQuoteForm) => boolean;
  };
}) {
  const accountCart = useTripCartAccount();
  const A = ship.assets;
  const img = (k: string) => A[k] ?? "";
  const rootRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLElement>(null);
  const [quoteInView, setQuoteInView] = useState(false);

  // DM Sans (approved sans-serif), loaded once without a global @import.
  useEffect(() => {
    const id = "csp-dm-sans";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id; link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap";
    document.head.appendChild(link);
  }, []);

  // Leave room for the agency header when opening a section directly.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === "undefined") return;
    const measure = () => {
      const header = [...document.querySelectorAll("header")].find((h) => ["sticky", "fixed"].includes(getComputedStyle(h).position));
      root.style.setProperty("--csp-sticky-top", `${header ? Math.round(header.getBoundingClientRect().height) : 0}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* ---------------- Gallery / video / album ---------------- */
  const galleryRef = useRef<HTMLDialogElement>(null);
  const albumRef = useRef<HTMLDialogElement>(null);
  const techRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [pic, setPic] = useState(0); // -1 = video
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [category, setCategory] = useState("Todas");
  const photos = ship.photos;
  const previewHost = hostname.endsWith(".preview.local");
  const draft = previewHost ? draftPreview : undefined;
  const [simulated, setSimulated] = useState(false);
  const agencyLuna = canShowAgencyLuna(hostname) && isLunaShip(ship.lineSlug, ship.shipSlug);
  const lunaEditorial = agencyLuna || (previewHost && isLunaShip(ship.lineSlug, ship.shipSlug));
  const fleetDraft = draft?.disneyFleetEditorial === true && isReleasedDisneyShip(ship.lineSlug, ship.shipSlug);
  const agencyDisney = fleetDraft || canShowBagagemDisney(hostname, ship.lineSlug, ship.shipSlug);
  const editorialLayout = lunaEditorial || agencyDisney;
  const shipStats = agencyDisney
    ? [...ship.about.stats, ...(ship.tech.facts ?? []).filter(fact => !ship.about.stats.some(stat => stat.label === fact.label))]
    : ship.about.stats;
  const statsColumns = agencyDisney && shipStats.length > 6 ? 4 : Math.min(shipStats.length, 6);
  const embed = previewHost || agencyLuna || agencyDisney ? previewVideo : undefined;
  const routeStyle = agencyDisney ? { waterColor: "#DDEFF9", compactSummaries: true } : previewHost || agencyLuna ? previewRouteStyle : undefined;
  const hasNativeVideo = Boolean(ship.hero.video && ship.assets[ship.hero.video]);
  const hasVideo = Boolean(embed || hasNativeVideo);

  // Hide the floating quote button when the form itself is already visible.
  useEffect(() => {
    const quote = quoteRef.current;
    if (!editorialLayout || !quote || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setQuoteInView(entry.isIntersecting), {
      rootMargin: "0px 0px -100px 0px",
    });
    observer.observe(quote);
    return () => observer.disconnect();
  }, [editorialLayout]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.pause?.();
    if (pic === -1 && galleryRef.current?.open) v.play?.()?.catch?.(() => {});
  }, [pic]);

  const show = useCallback((index: number) => { setVideoError(false); setPic(index); setGalleryOpen(true); openDialog(galleryRef.current); if (index === -1) videoRef.current?.play?.()?.catch?.(() => {}); }, []);
  const openPhoto = useCallback((key: string) => { const i = photos.findIndex((p) => p.key === key); if (i >= 0) show(i); }, [photos, show]);
  const prev = () => setPic((p) => (p <= (hasVideo ? -1 : 0) ? photos.length - 1 : p - 1));
  const next = () => setPic((p) => (p === photos.length - 1 ? (hasVideo ? -1 : 0) : p + 1));
  const backdropClose = (e: React.MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) closeDialog(e.currentTarget); };

  /* ---------------- Experiences ---------------- */
  const [tab, setTab] = useState(ship.experiences.tabs[0].key);
  const exp = ship.experiences.tabs.find((t) => t.key === tab) ?? ship.experiences.tabs[0];

  /* ---------------- Itineraries ---------------- */
  const [today, setToday] = useState(brazilToday);
  useEffect(() => {
    const refresh = () => setToday(brazilToday());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);
  const sourceGroups = useMemo(() => buildItineraryGroups(ship.routes.feed.sailings, ship.routes), [ship]);
  const groups = useMemo(() => withCurrentSailingDates(sourceGroups, today), [sourceGroups, today]);
  const announcements = useMemo(() => (ship.routes.announcements ?? []).map(item => ({
    ...item,
    dates: item.dates.filter(date => date >= today),
  })), [ship, today]);
  const entry = useMemo(() => {
    const query = new URLSearchParams(window.location.search);
    const selected = groups.find(g => g.id === query.get("itinerary"));
    const index = Number(query.get("variant") ?? 0);
    return { group: selected, variant: selected && Number.isInteger(index) && index >= 0 && index < selected.variants.length ? index : 0 };
  }, [groups]);
  useEffect(() => {
    if (!entry.group || window.location.hash !== "#csp-roteiros") return;
    const frame = requestAnimationFrame(() => document.getElementById("csp-roteiros")?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [entry]);
  const [region, setRegion] = useState(entry.group?.region ?? ship.routes.regions[0]);
  const nightsOptions = useMemo(() => [...new Set([...groups.filter((g) => g.region === region).map((g) => g.n), ...announcements.filter(a => a.region === region).map(a => a.n)])].sort((a, b) => a - b), [groups, announcements, region]);
  const [nights, setNights] = useState<number>(entry.group?.n ?? nightsOptions[0]);
  const combos = useMemo(() => groups.filter((g) => g.region === region && g.n === nights), [groups, region, nights]);
  const announcedCombos = useMemo(() => announcements.filter(a => a.region === region && a.n === nights), [announcements, region, nights]);
  const [comboId, setComboId] = useState<string>(entry.group?.id ?? combos[0]?.id ?? (announcedCombos[0] ? `announced:${announcedCombos[0].id}` : ""));
  const [order, setOrder] = useState(entry.variant);
  const previousCombo = useRef(comboId);
  useEffect(() => { setNights(current => nightsOptions.includes(current) ? current : nightsOptions[0]); }, [nightsOptions]);
  useEffect(() => { setComboId(current => combos.some(g => g.id === current) || announcedCombos.some(a => `announced:${a.id}` === current) ? current : combos[0]?.id ?? (announcedCombos[0] ? `announced:${announcedCombos[0].id}` : "")); }, [combos, announcedCombos]);
  useEffect(() => { if (previousCombo.current !== comboId) setOrder(0); previousCombo.current = comboId; }, [comboId]);
  const group = groups.find((g) => g.id === comboId) ?? null;
  const announcement = announcements.find(a => `announced:${a.id}` === comboId);
  const variant = group?.variants[order] ?? group?.variants[0] ?? null;
  const products = ship.routes.products ?? [];
  const productRegions = ship.routes.regions.filter(r => products.some(p => p.region === r));
  const [productRegion, setProductRegion] = useState(productRegions[0] ?? "");
  const regionProducts = products.filter(p => p.region === productRegion);
  const [productCode, setProductCode] = useState(products.find(p => p.region === productRegions[0])?.code ?? "");
  useEffect(() => { setProductCode(c => regionProducts.some(p => p.code === c) ? c : regionProducts[0]?.code ?? ""); }, [productRegion]); // eslint-disable-line react-hooks/exhaustive-deps
  const product = products.find(p => p.code === productCode) ?? null;
  const productMap = useMemo(() => cruiseProductMap(product, ship.routes.coordinates), [product, ship]);
  const mapPorts = useMemo(() => variant?.ports ?? productMap.ports, [variant, productMap]);
  const drawMapLine = variant ? true : productMap.drawLine;
  const months = variant ? variantMonths(variant) : [];

  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const [mapStatus, setMapStatus] = useState("");
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!mapEl.current || typeof window === "undefined") return;
    setMapReady(false);
    import("leaflet").then((mod) => {
      const L = (mod as unknown as { default?: typeof import("leaflet") }).default ?? mod;
      if (cancelled || !mapEl.current || mapRef.current) return;
      leafletRef.current = L;
      const map = L.map(mapEl.current, { scrollWheelZoom: false, minZoom: 3, maxZoom: 9 });
      map.attributionControl.setPrefix("Leaflet");
      map.attributionControl.addAttribution("Geografia: Natural Earth");
      mapRef.current = map;
      setMapReady(true);
      fetch(ship.routes.geography).then((r) => r.json()).then((data) => {
        if (cancelled) return;
        L.geoJSON(data, { style: { color: "#bdbdbd", weight: 1, fillColor: "#fafafa", fillOpacity: 1 }, interactive: false }).addTo(map).bringToBack();
      }).catch(() => { if (!cancelled) setMapStatus("Não foi possível carregar a base geográfica."); });
    }).catch(() => { if (!cancelled) setMapStatus("Não foi possível carregar a base geográfica."); });
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
  }, [ship]);

  useEffect(() => {
    const L = leafletRef.current, map = mapRef.current;
    if (!L || !map) return;
    layerRef.current?.remove();
    if (!mapPorts.length) return;
    const color = (rootRef.current && getComputedStyle(rootRef.current).getPropertyValue("--teal").trim()) || "#111111";
    layerRef.current?.remove();
    const layer = L.layerGroup().addTo(map);
    layerRef.current = layer;
    const points = mapPorts.map((p) => ship.routes.coordinates[p]).filter(Boolean) as [number, number][];
    if (drawMapLine) L.polyline(points, { color, weight: 2, dashArray: "5 8", opacity: 0.65 }).addTo(layer);
    [...new Set(mapPorts)].forEach((p, i) => {
      const c = ship.routes.coordinates[p];
      if (!c) return;
      L.circleMarker(c, { radius: 6, color, fillColor: "#fff", fillOpacity: 1, weight: 2 }).addTo(layer)
        .bindTooltip(p, { permanent: true, direction: i === 0 ? "top" : "right", offset: [8, 0], className: "port-label" });
    });
    map.invalidateSize();
    if (points.length) map.fitBounds(points, { paddingTopLeft: [65, 55], paddingBottomRight: [100, 40], maxZoom: 7 });
  }, [mapPorts, mapReady, ship, drawMapLine]);

  const scrollTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    rootRef.current?.querySelector(`#${id}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  /* ---------------- Quote (real CRM flow) ---------------- */
  const { state, error, submit, reset } = useAgencySiteRequest(hostname);
  const [form, setForm] = useState<CruiseQuoteForm>(emptyForm);
  const [travelMonth, setTravelMonth] = useState("");
  const [travelYear, setTravelYear] = useState("");
  const [undecided, setUndecided] = useState(false);
  const currentYear = new Date().getFullYear();
  const travelYears = Array.from({ length: 5 }, (_, i) => currentYear + i);
  const monthLabels = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const childAges = form.children ? form.ages.split(",") : [];
  const changeChildren = (raw: string) => {
    const count = Math.min(10, Math.max(0, Math.floor(Number(raw) || 0)));
    setForm(f => ({ ...f, children: count, ages: Array.from({ length: count }, (_, i) => f.ages.split(",")[i] ?? "").join(",") }));
  };
  const changeChildAge = (index: number, value: string) => {
    setForm(f => {
      const ages = Array.from({ length: f.children }, (_, i) => f.ages.split(",")[i] ?? "");
      ages[index] = value;
      return { ...f, ages: ages.join(",") };
    });
  };
  const changeTravelPeriod = (month: string, year: string) => {
    setTravelMonth(month); setTravelYear(year);
    setForm(f => ({ ...f, period: month && year ? year + "-" + month : "" }));
  };
  const [routeChoice, setRouteChoice] = useState<string>(entry.group?.id ?? "");
  const [routeVariant, setRouteVariant] = useState<number | null>(entry.group ? entry.variant : null);
  const [routeDate, setRouteDate] = useState<string>("");
  const [expiredSelection, setExpiredSelection] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const inFlight = useRef(false);
  const presentation = hostname.endsWith(".preview.local") || hostname.endsWith(".demo.local");
  const chosenGroup: ItineraryGroup | null = groups.find((g) => g.id === routeChoice) ?? null;
  const dateOptions = chosenGroup
    ? (routeVariant != null ? chosenGroup.variants[routeVariant]?.sailings ?? [] : chosenGroup.variants.flatMap((v) => v.sailings))
        .map((s) => s.date).sort()
    : [];
  const change = <K extends keyof CruiseQuoteForm>(k: K, v: CruiseQuoteForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const canSubmit = (undecided || (!travelMonth && !travelYear) || (!!travelMonth && !!travelYear)) && (draft ? draft.validForm(form) : validCruiseQuote(form)) && state !== "submitting" && (!presentation || !!draft);

  const quoteThisRoute = () => {
    if (announcement) {
      setRouteChoice(`announced:${announcement.id}`); setRouteVariant(null); setRouteDate("");
      if (state === "success" || state === "error") reset();
      rootRef.current?.querySelector("#csp-orcamento")?.scrollIntoView?.({ behavior: "smooth" });
      return;
    }
    if (!group) return;
    setRouteChoice(group.id); setRouteVariant(order); setRouteDate("");
    if (state === "success" || state === "error") reset();
    rootRef.current?.querySelector("#csp-orcamento")?.scrollIntoView?.({ behavior: "smooth" });
  };
  const chooseCabin = (name: string) => { change("cabin", name); rootRef.current?.querySelector("#csp-orcamento")?.scrollIntoView?.({ behavior: "smooth" }); };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accountCart) return;
    if (!canSubmit || inFlight.current) return;
    if (draft) { setSimulated(true); return; }
    const currentDate = brazilToday();
    if (routeDate && (routeDate < currentDate || !dateOptions.includes(routeDate))) {
      setToday(currentDate);
      setRouteDate("");
      setExpiredSelection(true);
      return;
    }
    setExpiredSelection(false);
    inFlight.current = true;
    try {
      await submit(quotePayload());
    } finally { inFlight.current = false; }
  };
  /** Pedido deste navio com o roteiro escolhido: usado no envio e na cesta "Minha Viagem". */
  const quotePayload = () => {
    {
      const payload = cruiseQuotePayload(ship, { group: chosenGroup, variantIndex: chosenGroup ? routeVariant : null, date: routeDate || null }, form, honeypot);
      const seasonalRoute = ship.routes.summaries?.find(r => `seasonal:${r.title}` === routeChoice);
      if (seasonalRoute) {
        payload.summary += `\nInteresse na temporada: ${seasonalRoute.title} · ${seasonalRoute.duration}`;
        payload.details.roteiro = `${seasonalRoute.title} · ${seasonalRoute.duration} (datas a confirmar)`;
      }
      const chosenProduct = products.find(p => `product:${p.code}` === routeChoice);
      if (chosenProduct) {
        payload.summary += `\nInteresse no roteiro: ${chosenProduct.title} · ${chosenProduct.nights} noites (${chosenProduct.code}). Datas a confirmar.`;
        payload.details.roteiro = `${chosenProduct.title} · ${chosenProduct.nights} noites (${chosenProduct.code}, datas a confirmar)`;
      }
      const advertised = announcements.find(a => `announced:${a.id}` === routeChoice);
      if (advertised) {
        payload.summary += `\nInteresse em roteiro anunciado: ${advertised.title} · ${advertised.n} noites. Itinerário completo a confirmar.`;
        payload.details.roteiro = `${advertised.title} · ${advertised.n} noites (itinerário a confirmar)`;
      }
      return payload;
    }
  };
  /** Para a cesta bastam os passageiros e o período; o contato vai no envio da cesta. */
  const tripReady = !draft && !presentation && (undecided || (!travelMonth && !travelYear) || (!!travelMonth && !!travelYear))
    && validCruiseQuote({ ...form, name: "Minha viagem", phone: "11999999999", email: "", consent: true });
  const newRequest = () => { setSimulated(false); setForm(emptyForm()); setTravelMonth(""); setTravelYear(""); setUndecided(false); setRouteChoice(""); setRouteVariant(null); setRouteDate(""); reset(); };

  const cur = pic >= 0 ? photos[pic] : null;
  if (!exp) return null;

  return (
    <div className={`csp${editorialLayout ? " csp-luna-editorial" : ""}${agencyDisney ? " csp-disney-editorial" : ""}`} ref={rootRef} data-disney-ship={ship.lineSlug === "disney-cruise-line" ? "true" : undefined} data-testid="cruise-ship-page">
      <main>
        <div className="intro">
          <div className="eyebrow">{ship.eyebrow}</div>
          <div className="title-row">
            <div><h1>{ship.titleLead} <em>{ship.titleTail}</em></h1><p>{ship.tagline}</p></div>
            <a className="textlink" href="#csp-roteiros" onClick={scrollTo("csp-roteiros")}>Conhecer os roteiros ↓</a>
          </div>
        </div>

        {draft?.gallery}
        {photos.length > 0 && <><div className="gallery">
          <button className="main-photo" aria-label={ship.hero.videoAria} onClick={() => hasVideo ? show(-1) : openPhoto(ship.photos.find(p => ship.assets[p.key] === img(ship.hero.image))?.key ?? ship.photos[0].key)}>
            <img src={img(ship.hero.image)} alt={ship.hero.alt} />
            {hasVideo && <span className="play-badge" aria-hidden="true"><PlayIcon /></span>}
            <span className="photo-caption">{ship.hero.caption}<small>{ship.hero.captionSmall}</small></span>
          </button>
          {ship.tiles.map((t) => (
            <button key={t.photo} className="gallery-tile" onClick={() => openPhoto(t.photo)}><img src={img(t.photo)} alt={t.alt} /><span>{t.label}</span></button>
          ))}
          <button className="last-photo" onClick={() => { setCategory("Todas"); openDialog(albumRef.current); }}>
            <img src={img(ship.albumTile.image)} alt="" /><span>⊞ Ver todas as {photos.length} fotos</span>
          </button>
        </div>
        <MediaCredit ship={ship} plainDisneyCredit={agencyDisney} /></>}

        <section id="csp-sobre">
          <div className="section-head"><div><div className="eyebrow">{ship.about.eyebrow}</div><h2>{ship.about.titleA}<br /><em>{ship.about.titleB}</em></h2></div><p>{ship.about.text}</p></div>
          <div className="stats" style={{ "--stats-count": statsColumns } as CSSProperties}>{shipStats.map((s) => <div key={s.label}><b>{s.value}</b><span>{s.label}</span></div>)}</div>
          {!lunaEditorial && !agencyDisney && <div className="tech-entry"><div><strong>{ship.about.techTitle}</strong><p>{ship.about.techText}</p></div><button className="button" aria-haspopup="dialog" onClick={() => openDialog(techRef.current)}>{ship.about.techButton}</button></div>}
          {agencyLuna && !photos.length && <p className="note"><a href="https://www.ncl.com/cruise-ships/norwegian-luna" target="_blank" rel="noopener noreferrer">Veja as fotos e o vídeo oficiais no site da Norwegian Cruise Line ↗</a></p>}
          {!editorialLayout && <div className="why">{ship.about.why.map((w, i) => <div key={w.title}><span className="number">{String(i + 1).padStart(2, "0")}</span><h3>{w.title}</h3><p>{w.text}</p></div>)}</div>}
        </section>

        <section id="csp-experiencia">
          <div className="eyebrow">{ship.experiences.eyebrow}</div>
          <h2>{ship.experiences.titleA}<em>{ship.experiences.titleB}</em></h2>
          <div className="tabs" role="tablist" aria-label="Experiências">
            {ship.experiences.tabs.map((t) => <button key={t.key} id={`csp-exp-tab-${t.key}`} role="tab" aria-controls="csp-experience-panel" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</button>)}
          </div>
          <div className={`experience-panel${agencyDisney && !img(exp.image) ? " experience-panel-text-only" : ""}`} id="csp-experience-panel" role="tabpanel" aria-labelledby={`csp-exp-tab-${exp.key}`}>
            {img(exp.image) && <div className="experience-media"><img src={img(exp.image)} alt={exp.imageAlt ?? exp.title} /><MediaCredit ship={ship} plainDisneyCredit={agencyDisney} /></div>}
            <div className="panel-copy"><div className="eyebrow">{ship.shipName.toUpperCase()}</div><h3>{exp.title}</h3><p>{exp.text}</p>{exp.items.length > 0 && <ul>{exp.items.map(x => { const i = x.indexOf(" | "); return <li key={x}>{i > 0 ? <>{agencyDisney ? <strong>{x.slice(0, i)}</strong> : x.slice(0, i)}{": "}{x.slice(i + 3)}</> : x}</li>; })}</ul>}</div>
          </div>
          <div className="included" aria-labelledby="includedTitle">
            <h3 id="includedTitle" className="included-title">{ship.included.title}</h3>
            <div className="included-grid">{ship.included.items.map((it) => <div key={it.title}><h3>{it.title}</h3><p>{it.text}</p></div>)}</div>
          </div>
        </section>

        <section id="csp-cabines">
          <div className="section-head"><div><div className="eyebrow">{ship.cabins.eyebrow}</div><h2>{ship.cabins.titleA}<em>{ship.cabins.titleB}</em></h2></div><p>{ship.cabins.text}</p></div>
          {editorialLayout && ship.cabins.items.length > 2 && <p className="csp-luna-swipe-hint">Deslize para ver as outras cabines <span aria-hidden="true">→</span></p>}
          <div
            className={`cabin-grid${editorialLayout ? " csp-luna-cabin-rail" : ""}`}
            role={editorialLayout ? "region" : undefined}
            aria-label={editorialLayout ? `Cabines do ${ship.shipName}` : undefined}
            tabIndex={editorialLayout ? 0 : undefined}
          >
            {ship.cabins.items.map((c) => (
              <article className="cabin" key={c.name}>
                <div className="cabin-visual">{c.image ? <img loading="lazy" src={img(c.image)} alt={`${c.imageIsRender ? "Representação artística" : "Imagem ilustrativa"} da categoria ${c.name}`} /> : <div className="csp-cabin-no-photo"><span>{c.name}</span><small>Consulte a configuração da categoria</small></div>}</div>
                <div className="cabin-copy"><h3>{c.name}</h3>{c.imageIsRender && <small className="csp-cabin-render">Representação artística oficial</small>}<p>{c.lead}{editorialLayout && c.detail ? ` ${c.detail}` : ""}</p>{!editorialLayout && <details><summary>Conhecer a categoria +</summary><p>{c.detail}</p></details>}<button onClick={() => chooseCabin(c.name)}>Tenho interesse ↗</button></div>
              </article>
            ))}
          </div>
          {photos.length > 0 && <MediaCredit ship={ship} plainDisneyCredit={agencyDisney} />}
        </section>

        <section id="csp-roteiros">
          <div className="section-head route-section-head"><div><div className="eyebrow">{ship.routes.eyebrow}</div><h2>{ship.routes.titleA}<em>{ship.routes.titleB}</em></h2></div><p>{ship.routes.text}</p></div>
          {draft?.routes ? draft.routes(id => { setRouteChoice(id); setRouteVariant(null); setRouteDate(""); rootRef.current?.querySelector("#csp-orcamento")?.scrollIntoView?.({ behavior: "smooth" }); }) : products.length > 0 ? <div data-testid="product-routes">
            {editorialLayout && (ship.routes.summaries?.length ?? 0) > 1 && <p className="csp-luna-swipe-hint">Deslize para ver as outras temporadas <span aria-hidden="true">→</span></p>}
            <div
              className={`csp-route-summaries${routeStyle?.compactSummaries ? " csp-route-summaries-compact" : ""}${editorialLayout ? " csp-luna-season-rail" : ""}`}
              role={editorialLayout ? "region" : undefined}
              aria-label={editorialLayout ? `Temporadas do ${ship.shipName}` : undefined}
              tabIndex={editorialLayout ? 0 : undefined}
            >
              {ship.routes.summaries?.map((route) => <article key={route.title}><div className="eyebrow">{route.duration.toUpperCase()} · RESUMO DA TEMPORADA</div><h3>{agencyDisney ? route.title.split(" · ").slice(0, 2).join(" · ") : route.title}</h3><p>{route.text}</p>{!agencyDisney && !routeStyle?.compactSummaries && <a className="textlink" href={route.source} target="_blank" rel="noopener noreferrer">Fonte oficial ↗</a>}</article>)}
            </div>
            {!routeStyle?.compactSummaries && <p className="note">{agencyDisney ? "Consulte a agência para confirmar itinerários, datas, preços e disponibilidade." : draft ? "Exemplos de partidas publicados pela companhia, sem garantia de disponibilidade. O dia a dia e o traçado aparecem somente quando a sequência completa está conferida." : "Resumos de temporada vêm dos comunicados oficiais. Abaixo, itinerários com a ordem dos dias conferida na ficha oficial; datas de saída, preços e disponibilidade são consultados pela agência."}</p>}
            {editorialLayout ? <>
              <p className="luna-route-guide" id="csp-luna-embarkation">Escolha de onde quer embarcar para ver os roteiros.</p>
              <div className="route-tabs luna-port-options" role="group" aria-labelledby="csp-luna-embarkation">
                {productRegions.map((r, i) => {
                  const [destination, city] = r.split(" · ");
                  const selected = productRegion === r;
                  return <Fragment key={r}>
                    {i > 0 && !agencyDisney && <span className="luna-port-or" aria-hidden="true">ou</span>}
                    <button type="button" aria-pressed={selected} className={selected ? "active" : undefined} onClick={() => setProductRegion(r)}>
                      <span className="luna-port-city">{city || destination}</span>
                      {agencyDisney ? <span className="luna-port-destination">{[...new Set((ship.routes.summaries ?? []).flatMap(({ title }) => {
                        const [region, ports] = title.split(" · ");
                        return ports?.split(" / ").includes(r) ? [region] : [];
                      }))].slice(0, 2).join(" · ") || "Exemplos a partir deste porto"}</span> : city && <span className="luna-port-destination">{destination}</span>}
                      <small>{agencyDisney ? "Ver exemplos de itinerários" : `${products.filter(p => p.region === r).length} itinerários oficiais`}</small>
                    </button>
                  </Fragment>;
                })}
              </div>
            </> : <div className="route-tabs" role="tablist" aria-label="Regiões dos roteiros">
              {productRegions.map((r) => <button key={r} role="tab" aria-selected={productRegion === r} className={productRegion === r ? "active" : undefined} onClick={() => setProductRegion(r)}><span>{r}</span><small>{products.filter(p => p.region === r).length} itinerários oficiais</small></button>)}
            </div>}
            <div className="route-selectors"><label>Itinerário<select aria-label="Itinerário" value={productCode} onChange={(e) => setProductCode(e.target.value)}>{regionProducts.map(p => <option key={p.code} value={p.code}>{p.nights} noites · {p.title}{p.exampleDate ? ` · ${dateLabel(p.exampleDate)}` : ""}</option>)}</select></label></div>
            <div className="route-explorer">
              <div className="map-wrapper">
                <div id="itineraryMap" ref={mapEl} role="region" style={routeStyle ? { backgroundColor: routeStyle.waterColor } : undefined} aria-label={product ? `Mapa conceitual: ${product.title}` : "Mapa conceitual das escalas"} />
                <p className="note" aria-live="polite">{mapStatus}</p>
                <div className="map-legend"><span>● {draft ? "Referências de cidades e destinos, não terminais exatos" : "Portos"}</span><span>{drawMapLine ? "┄ Ligação esquemática, não é a rota de navegação" : "Escalas sem ordem confirmada · sem traçado"}</span></div>
                {draft && <p className="note">Pontos: <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.{productMap.missing.length > 0 ? ` Sem ponto validado: ${productMap.missing.join(" · ")}.` : ""}</p>}
              </div>
              <div className="route-details" role="tabpanel" aria-live="polite" data-testid="route-details">
                {product && <>
                  <div className="eyebrow">{product.nights} NOITES · {product.exampleDate ? `${dateLabel(product.exampleDate)} · PARTIDA DE EXEMPLO` : "ITINERÁRIO OFICIAL · DATAS A CONSULTAR"}</div>
                  <h3>{product.title}</h3>
                  {product.unorderedPorts ? <><p className="note">Destinos identificados, sem ordem ou dias confirmados. Não representa um itinerário completo.</p><ul className="day-list">{product.unorderedPorts.map(p => <li key={p}><b>{p}</b></li>)}</ul></> : <ol className="day-list">{product.days.map(d => <li key={d.day} className={d.port === "Navegação" ? "sea-day" : undefined}><span>Dia {d.day}</span><b>{d.port}</b></li>)}</ol>}
                  {product.note && <p className="note">{product.note}</p>}
                  {!editorialLayout && <>
                    <p className="note">{(agencyDisney || product.unorderedPorts) ? "Consulte a agência para confirmar o itinerário completo." : "Ordem dos dias conforme a ficha oficial."} Escalas podem mudar por decisão da companhia; não há garantia de vagas.</p>
                    {!agencyDisney && <a className="textlink" href={product.source} target="_blank" rel="noopener noreferrer">Ficha oficial do itinerário ↗</a>}
                  </>}
                  <p><button className="button" onClick={() => { setRouteChoice(`product:${product.code}`); setRouteVariant(null); setRouteDate(""); if (state === "success" || state === "error") reset(); rootRef.current?.querySelector("#csp-orcamento")?.scrollIntoView?.({ behavior: "smooth" }); }}>Quero orçamento deste roteiro</button></p>
                </>}
              </div>
            </div>
          </div> : groups.length > 0 || announcements.length > 0 ? <>
          <div className="route-intro"><span>⌖ EXPLORE OS ITINERÁRIOS</span></div>
          <div className="route-tabs" role="tablist" aria-label="Tipos de roteiro">
            {ship.routes.regions.map((r) => (
              <button key={r} role="tab" aria-selected={region === r} className={region === r ? "active" : undefined} onClick={() => setRegion(r)}>
                <span>{r}</span><small>{groups.filter((g) => g.region === r).length + announcements.filter(a => a.region === r).length} opções de duração e roteiro</small>
              </button>
            ))}
          </div>
          <div className="route-selectors">
            <label>Duração<select aria-label="Duração" value={nights} onChange={(e) => setNights(Number(e.target.value))}>{nightsOptions.map((n) => <option key={n} value={n}>{n} noites</option>)}</select></label>
            <label>Destinos<select aria-label="Destinos" value={comboId} onChange={(e) => setComboId(e.target.value)}>{combos.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}{announcedCombos.map(a => <option key={a.id} value={`announced:${a.id}`}>{a.title} · itinerário a confirmar</option>)}</select></label>
            <label id="orderLabel" hidden={!group || group.variants.length === 1}>Ordem das escalas<select aria-label="Ordem das escalas" value={order} onChange={(e) => setOrder(Number(e.target.value))}>{group?.variants.map((v, i) => <option key={i} value={i}>{variantCalls(v)}</option>)}</select></label>
          </div>
          {announcement && <article className="route-details csp-announced-route" data-testid="announced-route" aria-live="polite">
            <div className="eyebrow">{announcement.n} NOITES · ROTEIRO ANUNCIADO PELA COMPANHIA</div>
            <h3>{announcement.title}</h3><p>{announcement.text}</p>
            {announcement.dates.length > 0 && <p><strong>Saídas anunciadas de Santos:</strong> {announcement.dates.map(dateLabel).join(" · ")}</p>}
            <p>{announcement.note}</p>
            <p className="note">O mapa será apresentado quando a sequência completa estiver conferida. Divulgação não garante disponibilidade.</p>
            <button className="button" onClick={quoteThisRoute}>Consultar este roteiro</button>
          </article>}
          <div className="route-explorer" hidden={!!announcement}>
            <div className="map-wrapper">
              <div id="itineraryMap" ref={mapEl} role="region" aria-label={group && variant ? `Mapa: ${group.region} · ${group.n} noites · ${variantCalls(variant)}` : "Mapa das escalas do roteiro selecionado"} />
              <p className="note" aria-live="polite">{mapStatus}</p>
              <div className="map-legend"><span>● Portos e destinos</span><span>┄ Ligação esquemática entre escalas</span></div>
            </div>
            <div className="route-details" role="tabpanel" aria-live="polite" data-testid="route-details">
              {group && variant && (<>
                <div className="eyebrow">{group.n} NOITES · SAÍDA DE {variant.ports[0]}</div>
                <h3>{group.title}</h3>
                <p>Embarque em {variant.ports[0]} e desembarque em {variant.ports.at(-1)}.</p>
                <div className="route-months"><strong>Meses com saídas encontradas</strong><p>{months.length ? months.join(" · ") : "Sem próximas datas publicadas. Consulte a agência."}</p></div>
                <ol className="day-list">{variant.ports.map((p, i) => <li key={`${p}-${i}`}><span>{i === 0 ? "Início" : i === variant.ports.length - 1 ? "Fim" : i}</span><b>{p}</b></li>)}</ol>
                <p className="note">Sequência de portos. Dias de navegação não estão representados nesta lista.</p>
                {[...new Set(variant.sailings.flatMap(s => s.note ? [s.note] : []))].map(note => <p className="note" key={note}>{note}</p>)}
                <button className="button" onClick={quoteThisRoute}>Quero orçamento deste roteiro</button>
                {variant.sailings.length > 0 && <details className="variant-note"><summary>Datas desta opção +</summary><p>{variant.sailings.map((s) => dateLabel(s.date)).join(" · ")}</p><p>Consulte a agência para confirmar as escalas e a disponibilidade no período desejado.</p></details>}
              </>)}
            </div>
          </div>
          </> : <div className="csp-route-summaries">
            {ship.routes.summaries?.map((route) => <article key={route.title}><div className="eyebrow">{route.duration}</div><h3>{agencyDisney ? route.title.split(" · ").slice(0, 2).join(" · ") : route.title}</h3><p>{route.text}</p><a className="button" href="#csp-orcamento" onClick={e => { setRouteChoice(`seasonal:${route.title}`); scrollTo("csp-orcamento")(e); }}>Consultar saídas</a></article>)}
            <p className="note">{ship.routes.summaries?.length ? "As escalas apresentadas são alternativas da temporada; não representam uma sequência única. Consulte datas e itinerário completo com a agência." : "Consulte a agência para conhecer os roteiros disponíveis."}</p>
          </div>}
        </section>

        <section id="csp-orcamento" className={agencyLuna ? "quote quote-luna-with-mascot" : "quote"} ref={quoteRef}>
          <div className="quote-copy">
            <div className="eyebrow">{ship.quote.eyebrow}</div>
            <h2>{ship.quote.titleA}<br /><em>{ship.quote.titleB}</em></h2>
            <p>{ship.quote.textA}{editorialLayout ? " " : <br />}{ship.quote.textB}</p>
            <div className={agencyLuna ? "luna-quote-brand" : undefined}>
              <div className="quote-ship">{ship.shipName}<br /><small>{ship.lineName}</small></div>
              {agencyLuna && (
                <img
                  className="luna-quote-mascot"
                  src="/images/norwegian-luna/mascote-o-mundo-em-cores.webp"
                  alt="Mascote de O Mundo em Cores com um folheto de cruzeiro"
                  width={640}
                  height={585}
                  loading="lazy"
                  decoding="async"
                />
              )}
            </div>
          </div>
          {state === "success" || simulated ? (
            <div role="status" className="csp-success">
              <h3>{simulated ? "Simulação concluída." : "Solicitação enviada com sucesso."}</h3>
              <p>{simulated ? `Pedido de teste para ${ship.shipName}. Nenhum dado foi enviado ou salvo.` : `Recebemos seu pedido de orçamento para o ${ship.shipName}. A agência entrará em contato com você em breve.`}</p>
              <button type="button" className="button" onClick={newRequest}>Fazer outra solicitação</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate={false} aria-label="Solicitar orçamento">
              <fieldset disabled={state === "submitting"} className="csp-fieldset">
                <div className="form-grid">
{!accountCart && <>
                  <label>Nome completo<Input name="nome" autoComplete="name" required maxLength={200} placeholder="Digite seu nome completo" value={form.name} onChange={(e) => change("name", e.target.value)} /></label>
                  <label>WhatsApp com DDD<Input name="telefone" type="tel" autoComplete="tel-national" required={!draft} placeholder="(11) 99999-9999" value={form.phone} onChange={(e) => change("phone", maskPhone(e.target.value))} /></label>
                  <label>{draft ? "E-mail (ou WhatsApp)" : "E-mail (opcional)"}<input name="email" type="email" autoComplete="email" maxLength={200} value={form.email} onChange={(e) => change("email", e.target.value)} /></label>
</>}
                  <div className="csp-travel-period">
                    <span className="csp-field-label">Quando deseja viajar?</span>
                    <div className="csp-period-grid">
                      <select aria-label="Mês da viagem" value={travelMonth} disabled={undecided} onChange={e => changeTravelPeriod(e.target.value, travelYear)}>
                        <option value="">Selecione o mês</option>
                        {monthLabels.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}
                      </select>
                      <select aria-label="Ano da viagem" value={travelYear} disabled={undecided} onChange={e => changeTravelPeriod(travelMonth, e.target.value)}>
                        <option value="">Selecione o ano</option>
                        {travelYears.map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <label className="csp-undecided"><input type="checkbox" checked={undecided} onChange={e => { setUndecided(e.target.checked); if (e.target.checked) changeTravelPeriod("", ""); }} />Ainda não decidi</label>
                    {!undecided && (!!travelMonth !== !!travelYear) && <p className="note">Selecione o mês e o ano.</p>}
                  </div>
                  <label>Roteiro de interesse<select name="roteiro" value={routeChoice} onChange={(e) => { setRouteChoice(e.target.value); setRouteVariant(null); setRouteDate(""); }}>
                    <option value="">{HELP_LABEL}</option>
                    {draft?.routeOptions.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                    {products.map(p => <option key={p.code} value={`product:${p.code}`}>{p.title} · {p.nights} noites · {p.exampleDate ? `${dateLabel(p.exampleDate)} · a confirmar` : "datas a confirmar"}</option>)}
                    {ship.routes.summaries?.map(r => <option key={r.title} value={`seasonal:${r.title}`}>{r.title} · {r.duration}</option>)}
                    {announcements.map(a => <option key={a.id} value={`announced:${a.id}`}>{a.title} · {a.n} noites · itinerário a confirmar</option>)}
                    {groups.map((g) => <option key={g.id} value={g.id}>{g.region} · {g.n} noites · {g.title}</option>)}
                  </select></label>
                  {chosenGroup && chosenGroup.variants.length > 1 && (
                    <label>Ordem das escalas<select name="ordem" value={routeVariant ?? ""} onChange={(e) => { setRouteVariant(e.target.value === "" ? null : Number(e.target.value)); setRouteDate(""); }}>
                      <option value="">Qualquer ordem</option>
                      {chosenGroup.variants.map((v, i) => <option key={i} value={i}>{variantCalls(v)}</option>)}
                    </select></label>
                  )}
                  {chosenGroup && (
                    <label>Data de saída<select name="data" disabled={dateOptions.length === 0} value={dateOptions.includes(routeDate) ? routeDate : ""} onChange={(e) => { setRouteDate(e.target.value); setExpiredSelection(false); }}>
                      <option value="">{dateOptions.length ? "Qualquer data desta opção" : "Sem próximas datas publicadas"}</option>
                      {dateOptions.map((d) => <option key={d} value={d}>{dateLabel(d)}</option>)}
                    </select></label>
                  )}
                  {expiredSelection && <p role="status" className="note">A data escolhida não está mais disponível. Escolha outra data ou solicite uma consulta sem data definida.</p>}
                  <label>Adultos<input type="number" min={1} max={20} name="adultos" required value={form.adults} onChange={(e) => change("adults", Math.max(0, Math.floor(Number(e.target.value) || 0)))} /></label>
                  <label>Crianças<input type="number" min={0} max={10} name="criancas" required value={form.children} onChange={(e) => changeChildren(e.target.value)} /></label>
                  <label>Preferência de cabine<select name="cabine" value={form.cabin} onChange={(e) => change("cabin", e.target.value)}>
                    <option value="">{HELP_LABEL}</option>
                    {ship.cabins.items.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select></label>
                  {form.children > 0 && <div className="csp-child-ages">
                    <p>Idade das crianças na data da viagem</p>
                    <div className="csp-age-grid">{Array.from({ length: form.children }, (_, i) => (
                      <label key={i}>Criança {i + 1}<select name={`idade_crianca_${i + 1}`} required value={childAges[i] ?? ""} onChange={e => changeChildAge(i, e.target.value)}>
                        <option value="">Selecione a idade</option>
                        <option value="0">Menos de 1 ano</option>
                        {Array.from({ length: 17 }, (_, age) => age + 1).map(age => <option key={age} value={age}>{age} {age === 1 ? "ano" : "anos"}</option>)}
                      </select></label>
                    ))}</div>
                  </div>}
                </div>
                <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></div>
{!accountCart && <>
                <label className="csp-consent"><input type="checkbox" checked={form.consent} onChange={(e) => change("consent", e.target.checked)} /><span>Concordo com o envio dos meus dados para que a agência entre em contato comigo sobre este orçamento, conforme a <a href={agencySiteHref("/politicasdeprivacidade")}>Política de Privacidade</a>.</span></label>
</>}
              </fieldset>
              {!accountCart &&               <button className="button" type="submit" disabled={!canSubmit}>{draft ? "Simular pedido de orçamento" : state === "submitting" ? "Enviando…" : "Solicite o seu orçamento"}</button>}
              {tripReady && <div style={{ marginTop: 12 }}><AddToTripButton disabled={state === "submitting"} build={() => { const request = quotePayload(); return { ...request, details: undefined }; }} onAdded={newRequest} /></div>}
              {presentation && <p className="note" role="status">Apresentação: nenhum dado será enviado.</p>}
              {state === "error" && error && <p role="alert" className="csp-error">{error} Revise os dados e toque em “Solicite o seu orçamento” para tentar de novo.</p>}
            </form>
          )}
        </section>
      </main>

      {!lunaEditorial && !agencyDisney && <dialog ref={techRef} id="techDialog" aria-labelledby="techTitle" onClick={backdropClose}>
        <button className="close" aria-label="Fechar ficha técnica" onClick={() => closeDialog(techRef.current)}>×</button>
        <header className="tech-header">
          <div className="eyebrow">{ship.shipName.toUpperCase()}</div>
          <h2 id="techTitle">{ship.tech.title}</h2>
          {ship.tech.subtitle && <p>{ship.tech.subtitle}</p>}
        </header>
        {ship.tech.facts?.length ? (
          <dl className="tech-facts" style={{ "--facts-columns": ship.tech.facts.length === 4 ? 2 : 3 } as CSSProperties}>
            {ship.tech.facts.map((fact) => (
              <div className="tech-fact" key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
                {fact.detail && <dd className="tech-fact-detail">{fact.detail}</dd>}
              </div>
            ))}
          </dl>
        ) : (
          <div className="tech-content">{ship.tech.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
        )}
        {ship.tech.notes?.length ? (
          <aside className="tech-notes" aria-label="Observações sobre os dados">
            <h3>Sobre estes dados</h3>
            {ship.tech.notes.map((note) => (
              <p key={note.title}><strong>{note.title}.</strong> {note.text}</p>
            ))}
          </aside>
        ) : null}
        {ship.lineSlug === "ncl" && ship.sources?.length ? <aside className="tech-notes" aria-label="Fontes oficiais"><strong>Fontes oficiais consultadas</strong><ul>{ship.sources.map(src => <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer">{src.label} ↗</a></li>)}</ul></aside> : null}
      </dialog>}

      <div className="mobile-quote-dock" hidden={editorialLayout && quoteInView}>
        {agencyLuna && <img
          className="luna-mobile-mascot"
          src="/images/norwegian-luna/mascote-o-mundo-em-cores.webp"
          alt=""
          width={640}
          height={585}
          decoding="async"
        />}
        <a className="mobile-cta button" href="#csp-orcamento" onClick={scrollTo("csp-orcamento")}>Solicitar orçamento ↗</a>
      </div>

      <dialog ref={albumRef} id="albumDialog" aria-labelledby="albumTitle" onClick={backdropClose}>
        <button className="close" aria-label="Fechar álbum" onClick={() => closeDialog(albumRef.current)}>×</button>
        <div className="eyebrow">{ship.shipName.toUpperCase()}</div>
        <h2 id="albumTitle">Conheça cada ambiente.</h2>
        <p>Uma seleção de <span className="photo-count">{photos.length}</span> fotos para explorar com calma.</p>
        <div className="album-filters" role="group" aria-label="Filtrar fotos por ambiente">
          {ship.photoCategories.map((c) => <button key={c} className={category === c ? "active" : undefined} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}
        </div>
        <div className="album-grid">
          {photos.filter((p) => category === "Todas" || p.category === category).map((p) => (
            <button key={p.key} onClick={() => openPhoto(p.key)}><img loading="lazy" src={img(p.key)} alt={p.label} /><span>{p.label}</span></button>
          ))}
        </div>
        <MediaCredit ship={ship} plainDisneyCredit={agencyDisney} />
      </dialog>

      <dialog ref={galleryRef} id="galleryDialog" className={pic === -1 && hasVideo ? "csp-gallery-showing-video" : undefined} aria-label={`Vídeo e fotos do ${ship.shipName}`} onClick={backdropClose}
        onClose={() => { setGalleryOpen(false); videoRef.current?.pause?.(); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") prev(); }}>
        <div className="csp-gallery-toolbar">
          {embed && pic === -1 && galleryOpen
            ? <a href={`https://www.youtube.com/watch?v=${embed.id}`} target="_blank" rel="noopener noreferrer">{embed.title}</a>
            : <span>{pic === -1 && hasVideo ? "Vídeo do navio" : "Galeria de fotos"}</span>}
          <button className="close" aria-label="Fechar galeria" onClick={() => closeDialog(galleryRef.current)}>×</button>
        </div>
        {hasNativeVideo && <video id="shipVideo" ref={videoRef} hidden={pic !== -1} preload="none" controls playsInline poster={img(ship.hero.image)} onError={() => setVideoError(true)}>
          <source src={img(ship.hero.video ?? "")} type="video/mp4" />
        </video>}
        {embed && pic === -1 && galleryOpen && <div className="csp-gallery-video">
          <iframe src={`https://www.youtube-nocookie.com/embed/${embed.id}?autoplay=0&controls=1&playsinline=1`}
            title={embed.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin" />
        </div>}
        <img id="largePhoto" hidden={pic === -1} src={cur ? img(cur.key) : undefined} alt={cur?.label ?? ""} />
        <p id="videoError" hidden={!videoError}>Não foi possível reproduzir o vídeo. Tente novamente em instantes.</p>
        <div className="dialog-bottom">
          <button aria-label="Foto anterior" onClick={prev}>←</button>
          <span>{pic === -1 ? `Vídeo do navio · 1 / ${photos.length + 1}` : `Foto ${pic + 1} / ${photos.length} · ${cur?.label}`}</span>
          <button aria-label="Próxima foto" onClick={next}>→</button>
        </div>
        <div className="lightbox-thumbs">
          {hasVideo && <button aria-label="Assistir ao vídeo" className={`video-thumb${pic === -1 ? " active" : ""}`} aria-pressed={pic === -1} onClick={() => setPic(-1)}><PlayIcon /></button>}
          {photos.map((p, i) => <button key={p.key} aria-label={`Ver ${p.label}`} className={pic === i ? "active" : undefined} aria-pressed={pic === i} onClick={() => setPic(i)}><img loading="lazy" src={img(p.key)} alt="" /></button>)}
        </div>
        <MediaCredit ship={ship} plainDisneyCredit={agencyDisney} />
      </dialog>
    </div>
  );
}

export default CruiseShipPage;
