import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { handlePilot } from "./worker.mjs";

const source = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
class LocalRewriter {
  handlers = [];
  on(selector, callback) { this.handlers.push([selector, callback]); return this; }
  transform(response) {
    const body = new ReadableStream({ start: async (controller) => {
      try {
        const dom = new JSDOM(await response.text());
        for (const [selector, handler] of this.handlers) {
          for (const el of dom.window.document.querySelectorAll(selector)) handler.element({
            getAttribute: (key) => el.getAttribute(key), remove: () => el.remove(),
            append: (content) => el.insertAdjacentHTML("beforeend", content),
          });
        }
        controller.enqueue(new TextEncoder().encode(dom.serialize()));
        controller.close();
      } catch (err) { controller.error(err); }
    } });
    return new Response(body, { headers: response.headers, status: response.status });
  }
}
const origin = () => new Response(source, { headers: {
  "content-type": "text/html; charset=UTF-8", "x-content-type-options": "nosniff", etag: '"old"',
} });

for (const href of ["https://omundoemcores.com.br/", "https://www.omundoemcores.com.br/?utm_source=whatsapp"]) {
  test(`HTML inicial da home sem executar scripts: ${href}`, async () => {
    const response = await handlePilot(new Request(href, { headers: { "if-none-match": '"old"' } }), (request) => {
      assert.equal(request.redirect, "manual");
      assert.equal(request.headers.has("if-none-match"), false);
      return origin();
    }, LocalRewriter);
    const doc = new JSDOM(await response.text()).window.document;
    const one = (tag) => {
      const hits = doc.querySelectorAll(`meta[property="${tag}"]`);
      assert.equal(hits.length, 1);
      return hits[0].getAttribute("content");
    };
    assert.equal(one("og:title"), "O Mundo em Cores | Studio de Viagens");
    assert.match(one("og:description"), /Consultoria exclusiva · Experiências sob medida/);
    assert.equal(one("og:image"), "https://www.omundoemcores.com.br/og/share-mundo.jpg");
    assert.equal(one("og:image:width"), "1200");
    assert.equal(one("og:image:height"), "630");
    assert.equal(one("og:url"), "https://www.omundoemcores.com.br/");
    assert.equal(response.headers.get("etag"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(doc.body.innerHTML, new JSDOM(source).window.document.body.innerHTML);
  });
}
for (const [href, method] of [
  ["https://www.omundoemcores.com.br/cruzeiros/ncl/norwegian-luna", "GET"],
  ["https://www.omundoemcores.com.br/og/share-mundo.jpg", "GET"],
  ["https://www.innovati.tur.br/", "GET"],
  ["https://omundoemcores.com.br.exemplo.com/", "GET"],
  ["https://omundoemcores.com.br/", "POST"],
]) {
  test(`não toca na resposta para ${method} ${href}`, async () => {
    const response = origin();
    assert.equal(await handlePilot(new Request(href, { method }), () => response, LocalRewriter), response);
  });
}
for (const response of [
  new Response(null, { status: 301, headers: { location: "https://www.omundoemcores.com.br/" } }),
  new Response("erro", { status: 503, headers: { "content-type": "text/html" } }),
  new Response("media", { headers: { "content-type": "image/jpeg" } }),
]) {
  test(`preserva status ${response.status} e tipo ${response.headers.get("content-type")}`, async () => {
    assert.equal(await handlePilot(new Request("https://omundoemcores.com.br/"), () => response, LocalRewriter), response);
  });
}
