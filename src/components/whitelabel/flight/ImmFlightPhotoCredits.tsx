import { Camera, ExternalLink, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Credits for the selected sample images, from the flight pilot's media manifest.
const credits = {
  "jjd": {
    "title": "Pedra Furada de Jericoacoara",
    "author": "Daniel BP BR",
    "source": "https://commons.wikimedia.org/wiki/File:Pedra_Furada_de_Jericoacoara_2026.jpg",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "clv-lago-corumba": {
    "title": "Pôr do sol no Lago Corumbá, em Caldas Novas",
    "author": "Lucas Alves Mateus",
    "source": "https://commons.wikimedia.org/wiki/File:Lago_Corumba_e_Parque_Estadual_da_Serra_de_Caldas_Novas.JPG",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "poa-orla-32635584": {
    "title": "Vista panorâmica da orla de Porto Alegre",
    "author": "Paulo Nunes / Pexels",
    "source": "https://www.pexels.com/pt-br/foto/vista-panoramica-da-orla-de-porto-alegre-32635584/",
    "license": "Licença Pexels",
    "licenseUrl": "https://www.pexels.com/license/"
  },
  "mcz": {
    "title": "Foto de Maceió.jpg",
    "author": "Arthur C A Bezerra",
    "source": "https://commons.wikimedia.org/wiki/File:Foto_de_Macei%C3%B3.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "ssa": {
    "title": "Farol da Barra - Salvador - 20250722175859.jpg",
    "author": "Donatas Dabravolskas",
    "source": "https://commons.wikimedia.org/wiki/File:Farol_da_Barra_-_Salvador_-_20250722175859.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "aju": {
    "title": "Orla de Atalaia - Aracaju.jpg",
    "author": "Codevasf",
    "source": "https://commons.wikimedia.org/wiki/File:Orla_de_Atalaia_-_Aracaju.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/"
  },
  "igu": {
    "title": "Cataratas do Iguaçu - Foz do Iguaçu, BR.jpg",
    "author": "Amanda Salviano",
    "source": "https://commons.wikimedia.org/wiki/File:Cataratas_do_Igua%C3%A7u_-_Foz_do_Igua%C3%A7u%2C_BR.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "bps": {
    "title": "Rochas - Praia do espelho, Porto Seguro, Bahia, Brasil.jpg",
    "author": "Renan Barbosa da Rocha",
    "source": "https://commons.wikimedia.org/wiki/File:Rochas_-_Praia_do_espelho%2C_Porto_Seguro%2C_Bahia%2C_Brasil.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "nat": {
    "title": "Panorama Praia de Ponta Negra e Morro do Careca.jpg",
    "author": "Gresasc",
    "source": "https://commons.wikimedia.org/wiki/File:Panorama_Praia_de_Ponta_Negra_e_Morro_do_Careca.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "rec": {
    "title": "Recife - Boa Viagem.jpg",
    "author": "Arne Müseler / arne-mueseler.com",
    "source": "https://commons.wikimedia.org/wiki/File:Recife_-_Boa_Viagem.jpg",
    "license": "CC BY-SA 3.0 DE",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/de/deed.de"
  },
  "for": {
    "title": "Orla de Fortaleza.jpg",
    "author": "Saulorno1 (Saulo Roberto)",
    "source": "https://commons.wikimedia.org/wiki/File:Orla_de_Fortaleza.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "scl": {
    "title": "AndesSantiago.jpg",
    "author": "José Porras",
    "source": "https://commons.wikimedia.org/wiki/File:AndesSantiago.jpg",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0/"
  },
  "bcn": {
    "title": "Aerial view of La Sagrada Familia, Barcelona, Spain (51227006134).jpg",
    "author": "dronepicr",
    "source": "https://commons.wikimedia.org/wiki/File:Aerial_view_of_La_Sagrada_Familia%2C_Barcelona%2C_Spain_%2851227006134%29.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/"
  },
  "cun": {
    "title": "Cancún aerial 2024.jpg",
    "author": "Antony-22",
    "source": "https://commons.wikimedia.org/wiki/File:Canc%C3%BAn_aerial_2024.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "puj": {
    "title": "Punta Cana beach.jpg",
    "author": "Fábio Alecrim",
    "source": "https://commons.wikimedia.org/wiki/File:Punta_Cana_beach.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "aep": {
    "title": "Obelisco desde ariba.jpg",
    "author": "Deensel",
    "source": "https://commons.wikimedia.org/wiki/File:Obelisco_desde_ariba.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/"
  },
  "nvt": {
    "title": "Balneário Navegantes - panoramio (1).jpg",
    "author": "caetano051068",
    "source": "https://commons.wikimedia.org/wiki/File:Balne%C3%A1rio_Navegantes_-_panoramio_(1).jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "jpa": {
    "title": "João-Pessoa-Tambaú-Bessa.jpg",
    "author": "Patrick",
    "source": "https://commons.wikimedia.org/wiki/File:Jo%C3%A3o-Pessoa-Tamba%C3%BA-Bessa.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "ush": {
    "title": "Ushuaia aerial panorama.jpg",
    "author": "Deensel",
    "source": "https://commons.wikimedia.org/wiki/File:Ushuaia_aerial_panorama.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "pmw": {
    "title": "Palmas, Tocantins.jpg",
    "author": "Marcelo Jorge Vieira from Belo Horizonte/MG, Brasil",
    "source": "https://commons.wikimedia.org/wiki/File:Palmas,_Tocantins.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "brc": {
    "title": "Vista aérea de Bariloche y la Catedral.jpg",
    "author": "Gajes del Youtuber",
    "source": "https://commons.wikimedia.org/wiki/File:Vista_a%C3%A9rea_de_Bariloche_y_la_Catedral.jpg",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0"
  },
  "sdu": {
    "title": "Rio-panorama-Botafogo-Sugarloaf.jpg",
    "author": "Acediscovery",
    "source": "https://commons.wikimedia.org/wiki/File:Rio-panorama-Botafogo-Sugarloaf.jpg",
    "license": "CC BY 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
  },
  "ios": {
    "title": "Ilhéus lato est - panoramio.jpg",
    "author": "patano",
    "source": "https://commons.wikimedia.org/wiki/File:Ilh%C3%A9us_lato_est_-_panoramio.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "mdz": {
    "title": "Vineyard in Mendoza, Argentina.jpg",
    "author": "David",
    "source": "https://commons.wikimedia.org/wiki/File:Vineyard_in_Mendoza,_Argentina.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "fln": {
    "title": "Ponte Hercílio Luz - panoramio (1).jpg",
    "author": "Ricardo Gomes Faraco",
    "source": "https://commons.wikimedia.org/wiki/File:Ponte_Herc%C3%ADlio_Luz_-_panoramio_%281%29.jpg",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0/"
  },
  "byo": {
    "title": "Bonito - Gruta Azul - Mato Grosso do Sul - Bruno Leandro Wagner - W14A3403.jpg",
    "author": "Bruno L Wagner",
    "source": "https://commons.wikimedia.org/wiki/File:Bonito_-_Gruta_Azul_-_Mato_Grosso_do_Sul_-_Bruno_Leandro_Wagner_-_W14A3403.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "mco": {
    "title": "Lake Eola and Orlando skyline.jpg",
    "author": "Michael Rivera",
    "source": "https://commons.wikimedia.org/wiki/File:Lake_Eola_and_Orlando_skyline.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "mao": {
    "title": "Meeting of waters from the air manaus brazil.JPG",
    "author": "Immelman284",
    "source": "https://commons.wikimedia.org/wiki/File:Meeting_of_waters_from_the_air_manaus_brazil.JPG",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "aua": {
    "title": "Eagle Beach, Aruba 1.jpg",
    "author": "DDJJ",
    "source": "https://commons.wikimedia.org/wiki/File:Eagle_Beach%2C_Aruba_1.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "lax": {
    "title": "LA Skyline Mountains2.jpg",
    "author": "Nserrano",
    "source": "https://commons.wikimedia.org/wiki/File:LA_Skyline_Mountains2.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "lis": {
    "title": "Miradouro das Portas do Sol Lisbon Alfama overview pano.jpg",
    "author": "Dicklyon",
    "source": "https://commons.wikimedia.org/wiki/File:Miradouro_das_Portas_do_Sol_Lisbon_Alfama_overview_pano.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "mad": {
    "title": "Skyline view of Madrid, Spain at night - 50317258357.jpg",
    "author": "Tim Adams",
    "source": "https://commons.wikimedia.org/wiki/File:Skyline_view_of_Madrid,_Spain_at_night_-_50317258357.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "cfb": {
    "title": "Vista do Mar e da Praia do Forte - Cabo Frio.jpg",
    "author": "Afonso Ambrosio",
    "source": "https://commons.wikimedia.org/wiki/File:Vista_do_Mar_e_da_Praia_do_Forte_-_Cabo_Frio.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "fco": {
    "title": "Panoramic view of Rome from Gianicolo Hill 01.jpg",
    "author": "Krzysztof Golik",
    "source": "https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Rome_from_Gianicolo_Hill_01.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  },
  "lim": {
    "title": "Miraflores Costa Verde Skyline (Lima, Peru).jpg",
    "author": "Avodrocc",
    "source": "https://commons.wikimedia.org/wiki/File:Miraflores_Costa_Verde_Skyline_(Lima,_Peru).jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "cmn": {
    "title": "Sunset, Atlantic Ocean, Casablanca, Morocco.jpg",
    "author": "Mostapha ZERROUKI",
    "source": "https://commons.wikimedia.org/wiki/File:Sunset,_Atlantic_Ocean,_Casablanca,_Morocco.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  }
} as Record<string, { title: string; author: string; source: string; license: string; licenseUrl: string }>;
function photoKey(image: string) {
  return image.split("/").at(-1)?.replace(/\.webp$/, "") ?? "";
}

// Recife's author requires a credit that is visible even with the dialog closed.
export function InlineFlightPhotoCredit({ image }: { image: string }) {
  const key = photoKey(image);
  if (key !== "rec") return null;
  const p=credits[key];
  return <p className="border-t border-slate-100 px-4 py-2 text-[11px] leading-snug text-slate-600">
    Foto: {p.author} / <a data-imm-photo-credit href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline">{p.license}</a>
  </p>;
}

export function ImmFlightPhotoCredits({ images, onPhoto = false }: { images: string[]; onPhoto?: boolean }) {
  const photos = [...new Map(images.map(image => [photoKey(image), image])).entries()]
    .filter(([key]) => Object.prototype.hasOwnProperty.call(credits, key));
  if (!photos.length) return null;

  const creditLink = "inline-flex items-center gap-1 rounded-sm font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <div className={onPhoto ? "absolute bottom-2 right-2 z-20" : "mt-1 flex justify-end"}>
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className={onPhoto ? "inline-flex min-h-8 items-center gap-1 rounded-md bg-black/70 px-2 text-xs text-white hover:bg-black/90 focus-visible:ring-2 focus-visible:ring-white" : "inline-flex min-h-8 items-center gap-1.5 rounded-sm px-0.5 text-xs text-slate-600 underline underline-offset-2 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"}>
            <Camera size={14} aria-hidden /> {onPhoto ? "Crédito da foto" : "Créditos das fotos"}
          </button>
        </DialogTrigger>
        <DialogContent
          hideClose
          overlayClassName="bg-black/55"
          className="grid max-h-[min(85dvh,42rem)] w-[calc(100%_-_2rem)] max-w-xl grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-2xl bg-white p-0 text-slate-950"
        >
          <DialogClose asChild>
            <button type="button" aria-label="Fechar créditos das fotos" className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <X size={20} aria-hidden />
            </button>
          </DialogClose>
          <DialogHeader className="flex-row items-center gap-3 space-y-0 border-b border-slate-200 px-5 py-5 pr-16 text-left sm:px-6 sm:pr-16">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Camera size={20} aria-hidden /></span>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-xl leading-tight">Créditos das fotos</DialogTitle>
              <DialogDescription className="text-xs text-slate-600 sm:text-sm">Autoria, fonte e licença das imagens desta galeria.</DialogDescription>
            </div>
          </DialogHeader>
          <div className="overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            <ul className="divide-y divide-slate-100">
              {photos.map(([key, image]) => {
                const photo = credits[key];
                return (
                  <li key={key} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
                    <img src={image} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-16 shrink-0 rounded-lg bg-slate-100 object-cover sm:w-24" />
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold leading-snug">{photo.title}</p>
                      <p className="mt-1 text-xs text-slate-600">Foto: {photo.author}</p>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        <a data-imm-photo-credit href={photo.source} target="_blank" rel="noopener noreferrer" className={creditLink}>Ver original <ExternalLink size={12} aria-hidden /></a>
                        <a data-imm-photo-credit href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className={creditLink}>{photo.license}</a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">Enquadramento e tamanho adaptados para a galeria.</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
