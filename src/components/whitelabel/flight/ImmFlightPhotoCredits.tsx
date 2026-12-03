// Credits for the selected sample images, from the flight pilot's media manifest.
const credits = {
  "rec": {
    "title": "Recife - Boa Viagem.jpg",
    "author": "© Arne Müseler / www.arne-mueseler.com",
    "source": "https://commons.wikimedia.org/wiki/File:Recife_-_Boa_Viagem.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "for": {
    "title": "Orla de Fortaleza.jpg",
    "author": "Saulorno1 (Saulo Roberto)",
    "source": "https://commons.wikimedia.org/wiki/File:Orla_de_Fortaleza.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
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
  "nat": {
    "title": "Panorama Praia de Ponta Negra e Morro do Careca.jpg",
    "author": "Gresasc",
    "source": "https://commons.wikimedia.org/wiki/File:Panorama_Praia_de_Ponta_Negra_e_Morro_do_Careca.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "bps": {
    "title": "Rochas - Praia do espelho, Porto Seguro, Bahia, Brasil.jpg",
    "author": "Renan Barbosa da Rocha",
    "source": "https://commons.wikimedia.org/wiki/File:Rochas_-_Praia_do_espelho%2C_Porto_Seguro%2C_Bahia%2C_Brasil.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "aep": {
    "title": "Obelisco desde ariba.jpg",
    "author": "Deensel",
    "source": "https://commons.wikimedia.org/wiki/File:Obelisco_desde_ariba.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "scl": {
    "title": "AndesSantiago.jpg",
    "author": "Elemaki",
    "source": "https://commons.wikimedia.org/wiki/File:AndesSantiago.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "cun": {
    "title": "Cancún aerial 2024.jpg",
    "author": "Antony-22",
    "source": "https://commons.wikimedia.org/wiki/File:Canc%C3%BAn_aerial_2024.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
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
  "bcn": {
    "title": "Aerial view of La Sagrada Familia, Barcelona, Spain (51227006134).jpg",
    "author": "dronepicr",
    "source": "https://commons.wikimedia.org/wiki/File:Aerial_view_of_La_Sagrada_Familia%2C_Barcelona%2C_Spain_%2851227006134%29.jpg",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  }
} as Record<string, { title: string; author: string; source: string; license: string; licenseUrl: string }>;

export function ImmFlightPhotoCredits({ images }: { images: string[] }) {
  const keys = [...new Set(images.map(image => image.split("/").at(-1)?.replace(/\.webp$/, "") ?? ""))].filter(key => credits[key]);
  if (!keys.length) return null;
  return <details className="mt-4 text-xs text-slate-600">
    <summary className="w-fit cursor-pointer underline">Créditos das fotos</summary>
    <ul className="mt-2 space-y-2">{keys.map(key => {
      const p = credits[key];
      return <li key={key}>
        <a data-imm-photo-credit href={p.source} target="_blank" rel="noreferrer" className="underline">{p.title}</a>
        {" · "}{p.author}{" · "}<a data-imm-photo-credit href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline">{p.license}</a>
        {" · enquadramento e tamanho adaptados"}
      </li>;
    })}</ul>
  </details>;
}
