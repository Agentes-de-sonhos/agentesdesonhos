import React, {act} from "react";
import {createRoot} from "react-dom/client";
import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import BroadwayPreview from "./BroadwayPreview";
import {shows} from "./shows";
let node:HTMLDivElement;
let root:ReturnType<typeof createRoot>;
beforeEach(()=>{(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;node=document.createElement("div");document.body.append(node);root=createRoot(node);HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","");};HTMLDialogElement.prototype.close=function(){this.removeAttribute("open");};});
afterEach(()=>{act(()=>root.unmount());node.remove();vi.restoreAllMocks();});
const render=(path:string)=>{history.replaceState({}, "",path);act(()=>root.render(<BroadwayPreview/>));};
const click=(el:Element|null|undefined)=>{expect(el).toBeTruthy();act(()=>(el as HTMLElement).click());};
describe("Private Broadway preview",()=>{
 it("lists the editorial catalog and handles missing slugs",()=>{render("/preview/broadway");expect(node.querySelectorAll("li")).toHaveLength(shows.length);expect(new Set(shows.map(show=>show.slug)).size).toBe(shows.length);render("/preview/broadway/unknown");expect(node.textContent).toContain("não está disponível");});
 for(const show of shows) it("shows the correct venue, chart, video and local quote for "+show.slug,()=>{
  const fetchSpy=vi.spyOn(globalThis,"fetch");
  render("/preview/broadway/"+show.slug);expect(node.querySelector("h1")?.textContent).toBe(show.title);
  expect(node.querySelector("#localizacao")?.textContent).toContain(show.venue);
  expect(node.querySelector("#assentos img")?.getAttribute("src")).toBe(show.seats);
  click(node.querySelector("#assentos button"));expect(node.querySelector("dialog[open]")).toBeTruthy();
  click([...node.querySelectorAll("button")].find(b=>b.textContent?.includes("Assistir ao vídeo")));
  expect([...node.querySelectorAll("iframe")].some(e=>e.getAttribute("src")===show.videoEmbed)).toBe(true);
  const date=node.querySelector<HTMLInputElement>('input[type="date"]')!;date.value="2027-02-06";
  act(()=>node.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(node.querySelector("[role=status]")?.textContent).toContain("Nada foi enviado");
  expect(fetchSpy).not.toHaveBeenCalled();
 });
});
