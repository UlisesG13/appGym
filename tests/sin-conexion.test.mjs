import test from "node:test"; import assert from "node:assert/strict"; import vm from "node:vm"; import { readFileSync, existsSync, readdirSync } from "node:fs";
const src = readFileSync(new URL("../sw.js", import.meta.url), "utf8"), raiz = new URL("../", import.meta.url);
test("el service worker guarda todos los archivos y responde sin red", async () => {
  const oye = {}, cajas = new Map([["gym-0", new Map()], ["otra", new Map()]]), abs = (u) => new URL(typeof u === "string" ? u : u.url, "https://gym.test/app/").href; let red = true;
  class Req { constructor(u, o = {}) { this.url = abs(u); this.method = "GET"; this.mode = o.mode || "no-cors"; } }
  const pide = async (r) => { if (!red) throw new TypeError("sin red"); return { de: "red", url: abs(r) }; };
  const caches = { open: async (n) => { if (!cajas.has(n)) cajas.set(n, new Map()); const m = cajas.get(n); return { addAll: async (l) => { for (const r of l) m.set(r.url, await pide(r)); }, match: async (r) => m.get(abs(r).split("?")[0]) }; }, keys: async () => [...cajas.keys()], delete: async (k) => cajas.delete(k) };
  vm.runInNewContext(src, { self: { addEventListener: (t, f) => { oye[t] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} }, location: { origin: "https://gym.test" } }, caches, Request: Req, fetch: pide, URL, Promise });
  const corre = async (t, e = {}) => { let p; oye[t]({ ...e, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }); return p; };
  await corre("install"); await corre("activate"); assert.ok(!cajas.has("gym-0")); assert.ok(cajas.has("otra"), "no toca otras cajas");
  red = false; for (const u of ["./", "index.html?v=2", "js/app.js", "js/cuerpo.js", "css/app.css", "fonts/titulos.woff2"]) assert.ok(await corre("fetch", { request: new Req(u) }), u);
  assert.match((await corre("fetch", { request: new Req("cualquiera", { mode: "navigate" }) })).url, /index\.html$/);
  const lista = JSON.parse(src.match(/ARCHIVOS = (\[[^\]]*\])/)[1]); for (const f of lista.slice(1)) assert.ok(existsSync(new URL(f, raiz)), f); for (const d of ["js", "css"]) for (const f of readdirSync(new URL(d, raiz))) assert.ok(lista.includes(`${d}/${f}`), `falta ${d}/${f}`);
});
