import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { BlogContentRenderer } from "@/components/blog/BlogContentRenderer";
import { parseYouTubeId, safeHref, slugify, suggestExcerpt, zonedWallTimeToUtc, isValidSlug } from "@/lib/blog/blogUtils";
import { mainImagePath } from "../../supabase/functions/blog-newsletter/content";
import { withBlogLink } from "@/components/whitelabel/AgencySiteLayout";

describe("blog utils", () => {
  it("gera slug estável e válido", () => {
    expect(slugify("Férias em Orlando: guia 2026!")).toBe("ferias-em-orlando-guia-2026");
    expect(isValidSlug("a--b")).toBe(false);
  });
  it("valida URLs do YouTube", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseYouTubeId("javascript:alert(1)")).toBeNull();
  });
  it("bloqueia links perigosos", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("https://ok.com")).toBe("https://ok.com/");
  });
  it("converte horário de São Paulo para UTC", () => {
    expect(zonedWallTimeToUtc("2026-10-10", "09:00", "America/Sao_Paulo").toISOString()).toBe("2026-10-10T12:00:00.000Z");
    expect(zonedWallTimeToUtc("2026-10-10", "09:00", "Europe/Lisbon").toISOString()).toBe("2026-10-10T08:00:00.000Z");
  });
  it("e-mail usa a capa; sem capa, a primeira imagem do texto; nunca arquivo de outro artigo", () => {
    const content = { type: "doc", content: [{ type: "paragraph" }, { type: "blogImage", attrs: { path: "ag/post/primeira.jpg" } }, { type: "blogImage", attrs: { path: "ag/post/segunda.jpg" } }] };
    expect(mainImagePath({ cover_path: "ag/post/capa.jpg", content }, "ag", "post")).toBe("ag/post/capa.jpg");
    expect(mainImagePath({ cover_path: null, content }, "ag", "post")).toBe("ag/post/primeira.jpg");
    expect(mainImagePath({ cover_path: "outra/post/capa.jpg", content: { type: "doc", content: [] } }, "ag", "post")).toBeNull();
  });
  it("sugere resumo a partir do texto", () => {
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "palavra ".repeat(60) }] }] };
    expect(suggestExcerpt(doc).length).toBeLessThanOrEqual(161);
  });
  it("só adiciona Blog ao menu quando há conteúdo publicado", () => {
    const nav = [{ label: "Início", to: "/" }, { label: "Área do Cliente", to: "/area-do-cliente" }];
    expect(withBlogLink(nav, false)).toEqual(nav);
    expect(withBlogLink(nav, true).map((n) => n.to)).toEqual(["/", "/blog", "/area-do-cliente"]);
  });

  it("oculta o Blog fixo da Bagagem sem artigo e preserva sua posição após publicar", () => {
    const nav = [{ label: "Início", to: "/" }, { label: "Blog", to: "/blog" }, { label: "Sobre", to: "/#sobre" }];
    expect(withBlogLink(nav, false, true).map((n) => n.to)).toEqual(["/", "/#sobre"]);
    expect(withBlogLink(nav, true, true)).toEqual(nav);
    expect(withBlogLink(nav, false)).toEqual(nav);
  });
});

describe("renderizador seguro", () => {
  it("ignora nós desconhecidos e links javascript", () => {
    const { container } = render(
      <BlogContentRenderer
        doc={{
          type: "doc",
          content: [
            { type: "html", attrs: { html: "<script>alert(1)</script>" } },
            { type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] },
            { type: "blogYoutube", attrs: { videoId: "dQw4w9WgXcQ" } },
          ],
        }}
      />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("iframe")?.getAttribute("src")).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
  });

  it("mantém as linhas em branco deixadas com Enter", () => {
    const text = (t: string) => ({ type: "paragraph", content: [{ type: "text", text: t }] });
    const { container } = render(
      <BlogContentRenderer doc={{ type: "doc", content: [text("a"), { type: "paragraph" }, { type: "paragraph", content: [] }, text("b")] }} />,
    );
    const ps = Array.from(container.querySelectorAll("p"));
    expect(ps).toHaveLength(4);
    expect(ps.map((p) => p.querySelectorAll("br").length)).toEqual([0, 1, 1, 0]);
  });
});
