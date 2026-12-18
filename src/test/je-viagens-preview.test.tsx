import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { JE_VIAGENS_PREVIEW_JOB_ID, JE_VIAGENS_PREVIEW_PATH, JE_VIAGENS_PREVIEW_INFO as info, JE_VIAGENS_PREVIEW_PROFILE as profile, resolveAdsPreviewFixture, isCompletePresentationHost } from "@/lib/adsBriefingPreview";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveSiteTheme, siteThemeRootClass } from "@/lib/agencySiteTheme";
const jeLogo = "/je-viagens/logo-je-viagens.png";
import { resolveAgencySpinnerMark } from "@/components/whitelabel/AgencyBrandSpinner";
import { resolveAgencyFaviconUrl, resolveAgencyLogoUrl, resolveAgencyLogoOverride } from "@/lib/agencySiteBrand";
import { resolveSections } from "@/lib/agencySiteConfig";
import { deriveTertiaryColor } from "@/lib/brandTheme";
import { useAgencySiteRequest } from "@/hooks/useAgencySiteRequest";
import AdsBriefingPreview from "@/pages/adsPreview/AdsBriefingPreview";

vi.mock("@/pages/whitelabel/AgencySiteHome", () => ({ default: () => null }));
vi.mock("@/components/whitelabel/AgencySiteLayout", () => ({ AgencySiteLayout: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/pages/NotFound", () => ({ default: () => <div>Not found</div> }));
afterEach(cleanup);
function mount(hostname = "localhost", suffix = "") {
  Object.defineProperty(window, "location", { value: { ...window.location, hostname }, writable: true });
  return render(<MemoryRouter initialEntries={[`${JE_VIAGENS_PREVIEW_PATH}${suffix}`]}><Routes><Route path="/ads-briefing-preview/:jobId/*" element={<AdsBriefingPreview />} /></Routes></MemoryRouter>);
}

describe("JE VIAGENS — briefing-30-v1", () => {
  it("resolves only the exact path-keyed fixture and synthetic identity", () => {
    expect(JE_VIAGENS_PREVIEW_JOB_ID).toBe("briefing-30-v1");
    expect(JE_VIAGENS_PREVIEW_PATH).toBe("/ads-briefing-preview/briefing-30-v1");
    expect(resolveAdsPreviewFixture("briefing-30-v1")?.profile).toBe(profile);
    expect(resolveSiteProfile("briefing-30-v1.preview.local")).toBe(profile);
    for (const job of ["briefing-30-v2", "Briefing-30-v1", "briefing-30-v1 "]) expect(resolveAdsPreviewFixture(job)).toBeNull();
    expect(info.user_id).toBe("00000000-0000-0000-0000-00000000ad30");
    expect(info.agency_slug).toBe("");
    expect(info.public_slug).toBeNull();
    expect(info.is_primary).toBe(false);
    expect(profile.presentation).toBe(true);
    expect(profile.demo).toBe(false);
  });
  it("does not bind either public domain spelling or affect previous tenants/fixtures", () => {
    for (const host of ["jeviagens.tur.br", "www.jeviagens.tur.br", "briefing-30-v1.preview.local.evil.com"]) expect(resolveSiteProfile(host)).not.toBe(profile);
    expect(resolveSiteProfile("destinoscomaju.com.br").key).toBe("editorialRose");
    expect(resolveSiteProfile("100limites.tur.br").key).toBe("editorialDmc");
    expect(resolveAdsPreviewFixture("briefing-29-v1")?.profile.key).toBe("rbTourBriefing29");
    expect(resolveAdsPreviewFixture("briefing-28-v1")?.profile.key).toBe("roteirosDaTerraBriefing28");
    expect(resolveAdsPreviewFixture("briefing-27-v1")?.profile.key).toBe("viajeNaMagiaBriefing27");
  });
  it("uses the authorized palette only on the shared SiteLab theme", () => {
    expect(info.primary_color).toBe("#164f76");
    expect(info.secondary_color).toBe("#39b7d4");
    expect(info.tertiary_color).toBe(deriveTertiaryColor("#164f76"));
    expect(resolveSiteTheme(info.hostname)).toBe("siteBaseEditorial");
    expect(siteThemeRootClass(info.hostname)).toContain("wl-std-je");
  });
  it("uses the supplied logo on JE hosts without affecting lookalikes", () => {
    expect(info.logo_url).toBe(jeLogo);
    expect(profile.textualWordmark).toBe(false);
    expect(resolveAgencyLogoUrl(info)).toBe(jeLogo);
    expect(resolveAgencySpinnerMark(info.hostname)).toBe(jeLogo);
    expect(resolveAgencyFaviconUrl(info)).toBe("/je-viagens/favicon.png");
    for (const host of ["jeviagens.tur.br", "www.jeviagens.tur.br"]) {
      expect(resolveAgencyLogoOverride(host)).toBe(jeLogo);
      expect(resolveAgencySpinnerMark(host)).toBe(jeLogo);
    }
    expect(resolveAgencyLogoOverride(`${info.hostname}.evil.com`)).toBeNull();
    expect(resolveAgencySpinnerMark(`${info.hostname}.evil.com`)).toBeNull();
  });
  it("distinguishes Ione’s tourism experience from the founding of JE", () => {
    expect(profile.about?.badge?.value).toBe("Desde 1995");
    expect(profile.about?.facts).toContain("No turismo desde 1995");
  });
  it("retains the authorized location without a street address or legal identity", () => {
    expect(info.city).toBe("Santo André");
    expect(info.state).toBe("SP");
    expect(info.cnpj).toBeNull();
    expect(info.phone).toBeNull();
    expect(profile.footer?.address).toBeUndefined();
    expect(profile.footer?.cnpj).toBeUndefined();
    expect(profile.footer?.legalName).toBeUndefined();
    expect(profile.footer?.email).toBeUndefined();
    expect(profile.footer?.instagram).toBeUndefined();
    expect(profile.footer?.whatsapp).toBeUndefined();
    expect(profile.about?.ownerName).toBeUndefined();
    expect(profile.about?.credential).toBeUndefined();
    expect(profile.socialStrip).toBeUndefined();
    expect(profile.testimonials).toBeUndefined();
    expect(profile.seo?.canonical).toBeUndefined();
  });
  it("retains the approved homepage sections and shared product continuities", () => {
    expect(resolveSections(profile.sections).map(s => s.key)).toEqual(["flights", "offers", "blog", "destinations", "orlando", "authority", "resorts", "about", "differentials", "concierge", "faq", "newsletter"]);
    expect(resolveAdsPreviewFixture(JE_VIAGENS_PREVIEW_JOB_ID)?.pages).toMatchObject({ xcaret: expect.any(Object), resorts: expect.any(Object), orlandoTickets: true, visa: false, dmc: true, editorial: true });
    expect(profile.modules).toHaveLength(6);
    expect(profile.destinations).toHaveLength(6);
    expect(profile.differentials).toHaveLength(4);
    expect(profile.conciergePoints).toBeUndefined();
  });
  it.each(["agentedesonhoproject.lovable.app", "jeviagens.tur.br", "www.jeviagens.tur.br", "another.lovable.app", "id-preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9.lovable.app.evil.com"])("rejects nontechnical host %s", async host => {
    expect(isCompletePresentationHost(host)).toBe(false);
    mount(host);
    await screen.findByText("Not found");
  });
  it("sets three themed slides, six ordered destinations and nine local partners only in the JE preview", () => {
    expect(profile.hero?.map(slide => slide.image)).toEqual(["bagagemCasteloCinderela", "heroVarenna", "cruzeiroDisneyWish"]);
    expect(profile.destinations?.map(card => card.title)).toEqual(["Orlando", "Califórnia", "Europa", "Cruzeiros Disney", "Resorts no Brasil", "Japão e China"]);
    expect(profile.partners?.map(partner => partner.name)).toEqual(["RCA Turismo", "HotelDO", "Tyller Consolidadora", "MSC Cruzeiros", "R11 Travel", "VIP GSA Consolidadora", "Porto Seguro", "Interep", "Expedia"]);
    expect(profile.visaHome).toBe(false);
  });
  it("does not render the US visa route for JE", async () => {
    mount("localhost", "/visto-americano");
    await screen.findByText("Not found");
  });
  it("rejects management routes", async () => {
    mount("localhost", "/gestao");
    await screen.findByText("Not found");
  });
  it("refuses commercial submissions independently of the page interceptor", async () => {
    const { result } = renderHook(() => useAgencySiteRequest(info.hostname));
    await act(async () => { expect(await result.current.submit({ name: "Revisão técnica", service_type: "pacotes" })).toEqual({ error: true }); });
    expect(result.current.state).toBe("error");
  });
  it("blocks all backend reads/writes, RPCs, functions, forms and external actions", async () => {
    const view = mount();
    await screen.findByRole("status", { name: "Carregando" });
    expect(resolveAdsPreviewFixture(JE_VIAGENS_PREVIEW_JOB_ID)?.strictBackendBlock).toBe(true);
    const backend = import.meta.env.VITE_SUPABASE_URL;
    if (!backend) throw new Error("Backend configuration required for guard verification");
    for (const [path, method] of [["/rest/v1/profiles", "GET"], ["/rest/v1/profiles", "POST"], ["/rest/v1/rpc/get_public_profile", "POST"], ["/functions/v1/submit-agency-site-request", "POST"], ["/functions/v1/google-place-reviews", "GET"], ["/functions/v1/club-med-snow-places", "GET"]]) {
      await expect(window.fetch(`${backend}${path}`, { method })).rejects.toThrow("backend desativado");
    }
    expect(window.open("https://jeviagens.tur.br")).toBeNull();
    const form = document.createElement("form"); document.body.append(form);
    expect(form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))).toBe(false);
    const link = document.createElement("a"); link.href = "https://jeviagens.tur.br"; document.body.append(link);
    expect(link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))).toBe(false);
    form.remove(); link.remove(); view.unmount();
  });
});
describe("certificado Cadastur da JE VIAGENS", () => {
  it("abre o documento original na prévia e nos endereços da JE", async () => {
    const { CadasturSeal, cadasturCertificateFor } = await import("@/components/whitelabel/CadasturSeal");
    const { render: r, screen: s, fireEvent: f, cleanup: c } = await import("@testing-library/react");
    r(<CadasturSeal hostname="briefing-30-v1.preview.local" className="h-7" />);
    expect(s.getByRole("tooltip")).toHaveTextContent("JE VIAGENS, uma Agência de Viagens licenciada pelo Ministério do Turismo");
    expect(s.getByRole("tooltip")).not.toHaveTextContent("09/09");
    f.click(s.getByRole("button", { name: "Ver certificado Cadastur" }));
    expect(s.getByRole("img", { name: "Certificado Cadastur da JE VIAGENS" }).getAttribute("src")).toMatch(/certificado-cadastur-je-viagens\.webp$/);
    c();
    expect(cadasturCertificateFor("jeviagens.tur.br")).toEqual(cadasturCertificateFor(info.hostname));
    expect(cadasturCertificateFor("www.jeviagens.tur.br")).toEqual(cadasturCertificateFor(info.hostname));
    expect(cadasturCertificateFor("briefing-30-v1.preview.local.example.com")).toBeNull();
    expect(cadasturCertificateFor("briefing-26-v1.preview.local")).toBeNull();
  });
});
