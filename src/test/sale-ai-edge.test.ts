import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync("supabase/functions/import-full-package/index.ts", "utf-8").replace(/^import .*;\r?\n/, "");
const script = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

function boot(forbidden = "") {
  let handler: (req: Request) => Promise<Response> = () => { throw new Error("not registered"); };
  const rpc = vi.fn(async (_: string, args: { _key: string }) => ({ data: args._key !== forbidden, error: null }));
  const from = vi.fn();
  const fetch = vi.fn(async () => Response.json({ choices: [{
    message: { content: JSON.stringify({
      trip_meta: { destination: "Recife", passenger_names: ["DADO FICTÍCIO"] },
      blocks: [{ type: "hotel", label: "Hotel de teste", raw_excerpt: "DADO FICTÍCIO",
        data: { passenger_name: "DADO FICTÍCIO" }, financial: { sale_price_brl: 500, supplier_name: "Agência Demo", private_value: "DADO FICTÍCIO" } }],
    }) },
  }] }));
  runInNewContext(script, { Request, Response, AbortSignal: { timeout: () => new AbortController().signal }, console: { log: vi.fn(), error: vi.fn(), warn: vi.fn() },
    Deno: { env: { get: () => "fixture" }, serve: (fn: typeof handler) => { handler = fn; } },
    createClient: () => ({ rpc, from, auth: { getUser: async () => ({ data: { user: { id: "synthetic" } }, error: null }) } }), fetch,
  });
  const submit = (body: Record<string, unknown>) => handler(new Request("https://fixture.invalid", {
    method: "POST", headers: { Authorization: "Bearer fixture", "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  return { submit, rpc, from, fetch };
}
describe("Extrator de vendas no servidor", () => {
  it("answers the version check without sending anything to the model", async () => {
    const app = boot();
    const response = await app.submit({ financialSale: "capability", saleAction: "create" });
    expect(await response.json()).toEqual({ success: true, financial_sale_version: 1 });
    expect(app.rpc.mock.calls.map(([, arg]) => arg._key)).toEqual(["financial.access", "ai.use", "sales.create"]);
    expect(app.fetch).not.toHaveBeenCalled();
    expect(app.from).not.toHaveBeenCalled();
  });
  it("fails closed if permission is missing and rejects an invalid PDF without a model call", async () => {
    const app = boot("sales.edit");
    expect((await app.submit({ financialSale: "extract", saleAction: "edit", text: "fixture" })).status).toBe(403);
    const allowed = boot();
    expect((await allowed.submit({ financialSale: "extract", saleAction: "edit", fileBase64: "not-a-pdf", fileMimeType: "application/pdf" })).status).toBe(400);
    expect(app.fetch).not.toHaveBeenCalled(); expect(allowed.fetch).not.toHaveBeenCalled();
  });
  it("returns only allowlisted draft fields, without uploading or recording the source", async () => {
    const app = boot();
    const response = await app.submit({ financialSale: "extract", saleAction: "edit", fileMimeType: "application/pdf", fileBase64: "JVBERi0xLjc=" });
    expect(await response.json()).toEqual({ success: true, financial_sale_version: 1, destination: "Recife",
      blocks: [{ type: "hotel", label: "Hotel de teste", financial: { sale_price_brl: 500, supplier_name: "Agência Demo" } }] });
    expect(app.fetch).toHaveBeenCalledTimes(1);
    expect(app.from).not.toHaveBeenCalled();
  });
});
