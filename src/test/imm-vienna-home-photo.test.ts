import { describe, expect, it } from "vitest";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";

const photo = "/imm/viena-foto-original.webp";
const circuit = "/circuitos/leste-europeu-premium-2027";

describe("IMM Vienna homepage photo", () => {
  it.each(["immturismo.com.br", "www.immturismo.com.br"])(
    "keeps the circuit link and renders the original photo in Quem Somos on %s",
    (host) => {
      const profile = resolveSiteProfile(host);
      expect(profile.about?.images).toEqual([
        { src: photo, alt: "Duas pessoas junto a uma bicicleta em um jardim em Viena", aspect: "landscape" },
      ]);
      expect(profile.destinations?.find(d => d.key === "leste-europeu-premium-2027")).toMatchObject({
        image: "immLesteEuropeu", imagePosition: "65% 27%", href: circuit,
      });
    },
  );
  it.each(["www.curtiviagens.com.br", "www.shoppingviagens.com.br", "immturismo.com.br.example.org"])(
    "does not use that photo on %s",
    (host) => {
      const profile = resolveSiteProfile(host);
      expect(profile.about?.images?.some(img => img.src === photo)).not.toBe(true);
      expect(profile.destinations?.some(d => d.image === "immLesteEuropeu")).not.toBe(true);
    },
  );
});
