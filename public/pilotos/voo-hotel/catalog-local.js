"use strict";
function parseLocalFlightCatalog(input, bases, cities) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 10000) throw new Error("Catalog shape");
  const ids = new Set();
  const iso = (s) => {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const ms = Date.parse(s + "T00:00:00Z");
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s;
  };
  return input.map((row) => {
    if (!row || typeof row !== "object") throw new Error("Catalog row");
    const { id, o, d, out, back, air, currency, market, total } = row;
    if (!Number.isSafeInteger(id) || id < 0 || ids.has(id) || !/^[A-Z]{3}$/.test(o) ||
        !/^[A-Z]{3}$/.test(d) || !Object.hasOwn(bases, o) || !Object.hasOwn(cities, d) ||
        !iso(out) || !iso(back) || out > back || typeof air !== "string" ||
        !/^[\p{L}\p{N} .+&'()-]{1,40}$/u.test(air) ||
        !["USD", "BRL"].includes(market) ||
        (currency === null ? total !== null : currency !== market || typeof total !== "number" || !Number.isFinite(total) || total <= 0 || total > 1000000)) {
      throw new Error("Invalid catalog row");
    }
    ids.add(id);
    // Campos da companhia são usados na marcação. Somente texto escapado segue.
    return { id, o, d, out, back, air: air.replaceAll("&", "&amp;"), currency, market, total };
  });
}
