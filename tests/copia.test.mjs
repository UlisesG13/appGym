import test from "node:test"; import assert from "node:assert/strict"; import { navegador, espera } from "./ayuda.mjs";
const docs = new Map(), foto = (k) => ({ id: k.split("/").at(-1), exists: docs.has(k), data: () => docs.get(k) }); let baja = null;
const doc = (k) => ({ get: async () => foto(k), set: async (v) => { assert.ok(JSON.stringify(v).length < 256 * 1024); docs.set(k, JSON.parse(JSON.stringify(v))); }, collection: (c) => col(k + "/" + c) });
const col = (c) => ({ doc: (i) => doc(c + "/" + i), get: async () => ({ docs: [...docs.keys()].filter((k) => k.startsWith(c + "/") && k.split("/").length === c.split("/").length + 1).map(foto) }) });
const w = navegador({ claude: { use: async (n) => (n === "db" ? { doc, collection: col } : n === "downloads" ? { save: async (x) => { baja = x; } } : null) } });
const M = await import("../js/estado.js"), N = await import("../js/nube.js"); await import("../js/app.js"); await espera(60); const clic = (s) => { const b = w.document.querySelector(s); assert.ok(b, s); b.click(); };
test("la copia en la cuenta es opcional, va completa y se recupera", async () => {
  M.E.listo = true; M.E.borrador = null; M.guardar(); clic("[data-a=tab][data-t=hoy]"); await espera(200); assert.equal(docs.size, 0, "sin permiso no sube nada");
  M.E.cuerpo = Array.from({ length: 4000 }, (_, i) => ({ fecha: "2026-01-01", w: 80 + i / 100, u: "kg" })); clic("[data-a=copiaSi]"); await espera(80); assert.ok(docs.size >= 3, "se parte en trozos");
  const [c] = await N.copias(); assert.equal(c.id, M.E.disp); assert.equal((await N.bajar(c)).cuerpo.length, 4000);
  await M.reemplazar(M.estadoNuevo()); assert.equal(M.E.cuerpo.length, 0); await M.reemplazar(await N.bajar(c)); assert.equal(M.E.cuerpo.length, 4000);
});
test("el respaldo se entrega como archivo", async () => { clic("[data-a=tab][data-t=mas]"); clic("[data-a=respaldar]"); await espera(20); assert.match(baja.filename, /^gym-respaldo-\d{4}-\d\d-\d\d\.json$/); assert.equal(M.validar(JSON.parse(await baja.data.text())).cuerpo.length, 4000); });
test.after(() => setTimeout(() => process.exit(process.exitCode || 0), 100));
