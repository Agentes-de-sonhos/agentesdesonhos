import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { AgencyOffersHomeSection } from "@/components/whitelabel/AgencyOffersHomeSection";

const { usePublicOffers } = vi.hoisted(() => ({ usePublicOffers: vi.fn() }));
vi.mock("@/pages/whitelabel/AgencyOffersPage", () => ({
  usePublicOffers,
  OfferCard: ({ offer, href }: { offer: { title: string }; href: string }) => <a href={href}>{offer.title}</a>,
}));
vi.mock("@/lib/agencyContextLink", () => ({
  agencyContextHref: (url: string) => url, agencySiteHref: (url: string) => url,
}));
vi.mock("@/lib/agencySiteProfile", () => ({ resolveSiteProfile: () => ({ key: "karibuOfficial" }) }));
vi.mock("@/lib/siteStandard", () => ({ usesSiteStandard: () => true }));
vi.mock("@/lib/offerReplicaPresentation", () => ({ hasReplicatedOffersHome: () => true }));
afterEach(cleanup);

describe("vitrine de ofertas da Karibu", () => {
  it("mostra três ofertas ativas e mantém o link para o catálogo", () => {
    const slugs = ["gramado", "bonito", "foz-do-iguacu", "jericoacoara", "buenos-aires", "santiago-do-chile"];
    const data = slugs.map((slug) => ({
      slug: `carnaval-2027-${slug}`, title: slug, status: "published",
      expires_at: "2999-12-17T14:33:15Z", channels: ["ofertas"],
    }));
    usePublicOffers.mockReturnValue({ data, isLoading: false, isError: false });
    render(<AgencyOffersHomeSection hostname="kaributurismo.com.br" container="mx-auto" />);
    const all = screen.getAllByRole("link");
    expect(all.filter((link) => link.getAttribute("href")?.startsWith("/ofertas/"))).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Ver todas as ofertas" })).toHaveAttribute("href", "/ofertas");
    expect(usePublicOffers).toHaveBeenCalledWith("kaributurismo.com.br");
    expect(data).toHaveLength(6);
  });

  it("abre a vitrine da Karibu com a oferta de Dubai, acima das demais", () => {
    const slugs = ["carnaval-2027-gramado", "carnaval-2027-bonito", "outra-oferta", "dubai-sob-o-ceu-das-arabias-2027"];
    const data = slugs.map((slug) => ({
      slug, title: slug, status: "published", expires_at: "2999-12-17T14:33:15Z", channels: ["ofertas"],
    }));
    usePublicOffers.mockReturnValue({ data, isLoading: false, isError: false });
    render(<AgencyOffersHomeSection hostname="kaributurismo.com.br" container="mx-auto" />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href")).filter((href) => href?.startsWith("/ofertas/"));
    expect(hrefs).toEqual([
      "/ofertas/dubai-sob-o-ceu-das-arabias-2027", "/ofertas/carnaval-2027-gramado", "/ofertas/carnaval-2027-bonito",
    ]);
  });

  it("mantém Dubai em primeiro mesmo com ofertas mais novas na frente do catálogo", () => {
    const slugs = ["oferta-nova-1", "oferta-nova-2", "oferta-nova-3", "oferta-nova-4", "dubai-sob-o-ceu-das-arabias-2027"];
    const data = slugs.map((slug) => ({
      slug, title: slug, status: "published", expires_at: "2999-12-17T14:33:15Z", channels: ["ofertas"],
    }));
    usePublicOffers.mockReturnValue({ data, isLoading: false, isError: false });
    render(<AgencyOffersHomeSection hostname="kaributurismo.com.br" container="mx-auto" />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href")).filter((href) => href?.startsWith("/ofertas/"));
    expect(hrefs).toEqual(["/ofertas/dubai-sob-o-ceu-das-arabias-2027", "/ofertas/oferta-nova-1", "/ofertas/oferta-nova-2"]);
  });

  it("volta à ordem normal quando a oferta de Dubai expira ou sai do ar", () => {
    const base = { status: "published", channels: ["ofertas"] };
    const data = [
      { ...base, slug: "oferta-a", title: "a", expires_at: "2999-12-17T14:33:15Z" },
      { ...base, slug: "dubai-sob-o-ceu-das-arabias-2027", title: "dubai", expires_at: "2000-01-01T00:00:00Z" },
      { ...base, slug: "oferta-b", title: "b", expires_at: "2999-12-17T14:33:15Z" },
    ];
    usePublicOffers.mockReturnValue({ data, isLoading: false, isError: false });
    const { unmount } = render(<AgencyOffersHomeSection hostname="kaributurismo.com.br" container="mx-auto" />);
    const hrefs = () => screen.getAllByRole("link").map((link) => link.getAttribute("href")).filter((href) => href?.startsWith("/ofertas/"));
    expect(hrefs()).toEqual(["/ofertas/oferta-a", "/ofertas/oferta-b"]);
    unmount();
    usePublicOffers.mockReturnValue({ data: [data[0], data[2]], isLoading: false, isError: false });
    render(<AgencyOffersHomeSection hostname="kaributurismo.com.br" container="mx-auto" />);
    expect(hrefs()).toEqual(["/ofertas/oferta-a", "/ofertas/oferta-b"]);
  });

  it("não reordena as ofertas de outra agência", () => {
    const data = ["primeira", "dubai-sob-o-ceu-das-arabias-2027"].map((slug) => ({
      slug, title: slug, status: "published", expires_at: "2999-12-17T14:33:15Z", channels: ["ofertas"],
    }));
    usePublicOffers.mockReturnValue({ data, isLoading: false, isError: false });
    render(<AgencyOffersHomeSection hostname="immturismo.com.br" container="mx-auto" />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href")).filter((href) => href?.startsWith("/ofertas/"));
    expect(hrefs).toEqual(["/ofertas/primeira", "/ofertas/dubai-sob-o-ceu-das-arabias-2027"]);
  });
});
