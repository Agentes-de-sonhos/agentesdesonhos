import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("sets Shopping-only contrasting foreground tokens for light hover and period fill", () => {
  const css = readFileSync("src/index.css", "utf8");
  const scope = css.match(/\.wl-editorial\.wl-mundo\.wl-shopping-official\s*\{([^}]+)\}/)?.[1];
  expect(scope).toContain("--accent-foreground: 0 0% 0% !important");
  expect(scope).toContain("--brand-on-tertiary: #000 !important");
  expect(scope).toContain("--brand-on-primary: #fff !important");
  expect(css).toMatch(/\.wl-shopping-official \.rdp button\[aria-selected="true"\]:not\(\.day-range-middle, \.day-outside\):is\(:hover, :focus-visible\)\s*\{\s*color: var\(--brand-on-primary\)/);
});
