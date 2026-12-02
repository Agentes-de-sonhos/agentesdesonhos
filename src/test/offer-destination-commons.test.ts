import { describe, expect, it } from "vitest";
import { commonsImageResults, commonsLocation, normalizeDestination } from "../../supabase/functions/_shared/offerDestinationCommons";
import { offerDestinationPhotos } from "@/lib/offerDestinationPhotos";

const page = (id: number, title = "Santiago de Chile, photo", host = "upload.wikimedia.org", license = "CC BY-SA 4.0", code = "by-sa/4.0") => ({
  pageid: id, title: `File:${title}.jpg`,
  imageinfo: [{ width: 2400, height: 1600, mime: "image/jpeg", sha1: `${id}`,
    thumburl: `https://${host}/wikipedia/commons/thumb/a/b/${id}.jpg/1280px-${id}.jpg`,
    descriptionurl: `https://commons.wikimedia.org/wiki/File:${id}.jpg`,
    extmetadata: { Artist: { value: '<a href="https://commons.wikimedia.org">Nome &amp; Sobrenome</a>' },
      LicenseShortName: { value: license }, LicenseUrl: { value: `https://creativecommons.org/licenses/${code}` } } }]
});

describe("busca de fotos de destinos", () => {
  it("normaliza Santiago e limita sugestões verificáveis a cinco", () => {
    expect(commonsLocation(normalizeDestination("  Santiago   do Chile ")).category).toContain("Skylines");
    const pages = Array.from({ length: 7 }, (_, i) => page(i + 1));
    const photos = commonsImageResults(pages, "Santiago", true);
    expect(photos).toHaveLength(5);
    expect(photos[0]).toMatchObject({ author: "Nome & Sobrenome", license: "CC BY-SA 4.0" });
    expect(offerDestinationPhotos(photos)).toEqual(photos);
  });
  it("ignora destino impreciso, mapas, imagens não comerciais, duplicatas e domínios estranhos", () => {
    const photos = commonsImageResults([
      page(1, "Map of Santiago de Chile"),
      page(2, "Santiago de los Caballeros"),
      page(3, "Santiago de Chile", "upload.wikimedia.org.example"),
      page(4, "Santiago de Chile", "upload.wikimedia.org", "CC BY-NC 4.0", "by-nc/4.0"),
      page(5), page(5),
    ], "Santiago de Chile", false);
    expect(photos.map(p => p.id)).toEqual(["5"]);
  });
});
