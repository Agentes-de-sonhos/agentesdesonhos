// @vitest-environment-options {"url":"https://www.omundoemcores.com.br/ofertas"}
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import VitrinePublica from "@/pages/VitrinePublica";
import { MundoSEO } from "@/components/seo/MundoSEO";
import { SEO } from "@/components/seo/SEO";

vi.mock("@/hooks/useShowcase", () => ({ usePublicShowcase: () => ({ showcase: null, profile: null, items: [], loadingShowcase: false, trackEvent: vi.fn() }), getFeaturedLabel: () => "" }));
afterEach(() => { cleanup(); document.head.innerHTML = ""; });
it("empty embedded showcase cannot replace the Mundo offers metadata or block indexing", async () => {
  render(<HelmetProvider><MemoryRouter initialEntries={["/ofertas"]}>
    <MundoSEO hostname="www.omundoemcores.com.br" phone="11999954734" />
    <SEO title="Old page title" noindex />
    <VitrinePublica slugOverride="mundo" tenantFallback={{ agencyName: "O Mundo em Cores" }} />
  </MemoryRouter></HelmetProvider>);
  await waitFor(() => expect(document.title).toBe("Ofertas de viagens | O Mundo em Cores"));
  expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("index, follow");
  expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.omundoemcores.com.br/ofertas");
  expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain("+5511999954734");
});