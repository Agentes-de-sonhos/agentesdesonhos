import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ChicagoGallery } from "@/pages/whitelabel/ChicagoGallery";

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); };
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

const clickButton = (predicate: (b: HTMLButtonElement) => boolean) => {
  const b = [...host.querySelectorAll("button")].find(predicate);
  expect(b).toBeDefined();
  act(() => b!.click());
};

describe("Chicago photo mosaic", () => {
  it("opens the trailer only on demand and closes playback", () => {
    act(() => root.render(<ChicagoGallery videoId="example" />));
    expect(host.querySelector("iframe")).toBeNull();
    clickButton(b => b.textContent?.includes("Assistir ao vídeo oficial") ?? false);
    expect(host.querySelector("dialog[open] iframe")?.getAttribute("src")).toContain("/embed/example");
    clickButton(b => b.getAttribute("aria-label") === "Fechar galeria");
    expect(host.querySelector("iframe")).toBeNull();
  });
  it("opens ten photos and can jump to the last one", () => {
    act(() => root.render(<ChicagoGallery videoId="example" />));
    clickButton(b => b.textContent?.includes("Ver todas as fotos") ?? false);
    expect(host.querySelector("dialog[open] h2")?.textContent).toContain("Foto 1 de 10");
    expect(host.querySelector("dialog img")?.className).toContain("object-contain");
    clickButton(b => b.getAttribute("aria-label") === "Próxima foto ou vídeo");
    expect(host.querySelector("dialog[open] h2")?.textContent).toContain("Foto 2 de 10");
    expect(host.querySelectorAll('[aria-label="Índice da galeria"] button')).toHaveLength(11);
    clickButton(b => b.getAttribute("aria-label")?.startsWith("Foto 10: ") ?? false);
    expect(host.querySelector("dialog[open] h2")?.textContent).toContain("Foto 10 de 10");
  });
});
