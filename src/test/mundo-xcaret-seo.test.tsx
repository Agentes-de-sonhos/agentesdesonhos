import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import XcaretLandingPage from "@/pages/whitelabel/XcaretLandingPage";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";

vi.mock("@/components/whitelabel/AgencySiteLayout", () => ({ AgencyFooter: () => null }));
vi.mock("@/components/landing/xcaret/XcaretBookingBar", () => ({ XcaretBookingBar: () => null }));

afterEach(() => { cleanup(); document.head.innerHTML = ""; });

function open(hostname: string, phone: string | null = "11999954734") {
  render(<HelmetProvider><MemoryRouter initialEntries={["/xcaret"]}>
    <XcaretLandingPage info={{ hostname, agency_name: "Agência", logo_url: null, phone } as AgencyDomainInfo} />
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
  expect(service.provider).toEqual({ "@type": "TravelAgency", name: "O Mundo em Cores", url: "https://www.omundoemcores.com.br/", telephone: "+5511999954734" });
  const link = screen.getByRole("link", { name: "Quero planejar minha viagem com a Ju" });
  const url = new URL(link.getAttribute("href")!);
  expect(url.pathname).toBe("/5511999954734");
  expect(url.searchParams.get("text")).toBe("Oi, Vanessa! Vi a página sobre Xcaret e quero planejar minha viagem. Gostaria de conversar sobre hotéis, experiências e valores.");
  expect(service["@id"]).toBe("https://www.omundoemcores.com.br/xcaret#service");
  expect(breadcrumbs.itemListElement[1].item).toBe("https://www.omundoemcores.com.br/xcaret");
});

it.each(["destinoscomaju.com.br", "www.destinoscomaju.com.br", "omundoemcores.com.br.example.com"])("preserves the previous metadata outside exact Mundo hosts: %s", async hostname => {
  open(hostname);
  await waitFor(() => expect(document.title).toBe("Xcaret com a Ju | Parques, Hotéis e Viagem Personalizada"));
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.destinoscomaju.com.br/xcaret");
  expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain("Destinos com a Ju");
  const url = new URL(screen.getByRole("link", { name: "Quero planejar minha viagem com a Ju" }).getAttribute("href")!);
  expect(url.pathname).toBe("/5511957414840");
  expect(url.searchParams.get("text")).toContain("Oi, Ju!");
  expect(document.querySelector('script[type="application/ld+json"]')?.textContent).not.toContain("telephone");
});

it("never falls back to Ju or invents a contact when Mundo has no registered phone", async () => {
  open("omundoemcores.com.br", null);
  await waitFor(() => expect(document.title).toContain("O Mundo em Cores"));
  expect(screen.queryByRole("link", { name: "Quero planejar minha viagem com a Ju" })).toBeNull();
  expect(document.querySelector('script[type="application/ld+json"]')?.textContent).not.toContain("telephone");
});