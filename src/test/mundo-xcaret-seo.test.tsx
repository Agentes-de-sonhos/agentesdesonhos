import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import XcaretLandingPage from "@/pages/whitelabel/XcaretLandingPage";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/components/whitelabel/AgencySiteLayout", () => ({ AgencyFooter: () => null }));
vi.mock("@/components/landing/xcaret/XcaretBookingBar", () => ({ XcaretBookingBar: () => null }));

afterEach(() => { cleanup(); document.head.innerHTML = ""; });

function open(hostname: string) {
  render(<HelmetProvider><MemoryRouter initialEntries={["/xcaret"]}>
    <XcaretLandingPage info={{ hostname, agency_name: "Agência", logo_url: null } as AgencyDomainInfo} />
  </MemoryRouter></HelmetProvider>);
}

it.each(["omundoemcores.com.br", "www.omundoemcores.com.br"])("uses only Mundo metadata on %s", async hostname => {
  open(hostname);
  await waitFor(() => expect(document.title).toBe("Xcaret: parques, hotéis e viagem personalizada | O Mundo em Cores"));
  expect(document.querySelector('meta[name="description"]')?.getAttribute("content")).toBe("Descubra parques, hotéis e experiências Xcaret na Riviera Maya. Planeje sua viagem ao México com atendimento personalizado da O Mundo em Cores.");
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.omundoemcores.com.br/xcaret");
  const structured = document.querySelector('script[type="application/ld+json"]')?.textContent ?? "";
  expect(structured).not.toMatch(/destinoscomaju|Destinos com a Ju/);
  const [service, breadcrumbs] = JSON.parse(structured);
  expect(service.provider).toEqual({ "@type": "TravelAgency", name: "O Mundo em Cores", url: "https://www.omundoemcores.com.br/" });
  expect(service["@id"]).toBe("https://www.omundoemcores.com.br/xcaret#service");
  expect(breadcrumbs.itemListElement[1].item).toBe("https://www.omundoemcores.com.br/xcaret");
});

it.each(["destinoscomaju.com.br", "www.destinoscomaju.com.br", "omundoemcores.com.br.example.com"])("preserves the previous metadata outside exact Mundo hosts: %s", async hostname => {
  open(hostname);
  await waitFor(() => expect(document.title).toBe("Xcaret com a Ju | Parques, Hotéis e Viagem Personalizada"));
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.destinoscomaju.com.br/xcaret");
  expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain("Destinos com a Ju");
});