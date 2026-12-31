import { writeFileSync } from "node:fs";
import { MUNDO_SEO_PAGES, MUNDO_ORIGIN } from "../src/lib/mundoSeo";
import published from "../src/lib/mundoSeoPublishedOffers.json";
const paths = [...Object.entries(MUNDO_SEO_PAGES).filter(([, p]) => p.sitemap !== false).map(([path]) => path), ...published.paths].sort();
writeFileSync("public/sitemap-omundoemcores.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + paths.map(path => `  <url><loc>${MUNDO_ORIGIN}${path}</loc></url>`).join("\n") + '\n</urlset>\n');
console.log(`Generated ${paths.length} sitemap URLs`);