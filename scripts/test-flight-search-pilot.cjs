const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const test = require("node:test");

const assets = path.join(__dirname, "../public/pilotos/voo-hotel");
const load = (name) => fs.readFileSync(path.join(assets, name), "utf8");
const context = vm.createContext({});
for (const file of ["catalog-local.js", "fx.js", "photos.js", "data.js"]) vm.runInContext(load(file), context);
const value = (expression) => vm.runInContext(expression, context);

test("the public source contains no flight inventory", () => {
  assert.equal(value("DATA.length"), 0);
  assert.match(load("index.html"), /form-action 'none'/);
  assert.match(load("app.js"), /Nenhum catálogo|só nesta aba/);
});

test("allow the same route on two price tiers, with a separate row for no price", () => {
  const sample = { id: 1, o: "AAA", d: "BBB", out: "2099-01-02", back: "2099-01-08", air: "EXEMPLO", market: "USD", currency: "USD", total: 100 };
  context.sample = sample;
  const rows = value("parseLocalFlightCatalog([sample, {...sample,id:2,total:120}, {...sample,id:3,currency:null,total:null}],{AAA: true},{BBB: true})");
  assert.deepEqual(Array.from(rows, (r) => r.total), [100,120,null]);
  for (const expr of ["[sample,sample]", "[{...sample,total:0}]", "[{...sample,air:'<img>'}]", "[{...sample,out:'2099-02-30'}]", "[{...sample,back:'2099-01-01'}]"]) {
    assert.throws(() => value("parseLocalFlightCatalog("+expr+",{AAA:true},{BBB:true})"));
  }
});

test("convert fare including fees to cents and reject stale or future FX", () => {
  assert.equal(value("fxBrl(1190,{rate:5.6065})"), 6905.25);
  assert.equal(value("fxBrl(1190,null)"), null);
  const now = "new Date('2027-01-10T12:00:00-03:00')";
  assert.equal(value("fxFresh({date:'2027-01-01',rate:5.6065},"+now+")"), false);
  assert.equal(value("fxFresh({date:'2027-01-11',rate:5.6065},"+now+")"), false);
  assert.equal(value("fxFresh({date:'2027-01-08',rate:5.6065},"+now+")"), true);
});

test("every destination photo has a local WebP and linked attribution", () => {
  const photos = value("PHOTOS");
  assert.equal(Object.keys(photos).length, 35);
  assert.equal(photos.REC.licenseUrl, "https://creativecommons.org/licenses/by-sa/3.0/de/deed.de");
  assert.match(load("index.html"), /Foto de Recife: Arne Müseler/);
  assert.equal(photos.SCL.author, "José Porras");
  for (const [code, photo] of Object.entries(photos)) {
    assert.ok(fs.existsSync(path.join(assets, "photos", code.toLowerCase()+".webp")));
    assert.ok(photo.author && photo.title && photo.alt);
    assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File[:%]/);
    if (code === "POA") assert.match(photo.licenseUrl, /#Licensing$/);
    else assert.match(photo.licenseUrl, /^https:\/\/creativecommons\.org\//);
  }
});
