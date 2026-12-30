import test from "node:test"; import assert from "node:assert/strict"; import { navegador, espera } from "./ayuda.mjs";
const w = navegador(), $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
const errores = []; const ce = console.error; console.error = (...a) => { errores.push(a.map(String).join(" ")); ce(...a); };
const M = await import("../js/estado.js"); await import("../js/app.js"); await espera(60);
const clic = (s) => { const b = typeof s === "string" ? $(s) : s; assert.ok(b, "no existe " + s); b.click(); };
const escribe = (s, v, tipo = "input") => { const e = $(s); assert.ok(e, "no existe " + s); e.value = v; e.dispatchEvent(new w.Event(tipo, { bubbles: true })); };
const manda = (f) => $(`form[data-f=${f}]`).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
const si = async () => { await espera(5); clic('#pregunta button[value=si]'); await espera(5); };

test("empieza preguntando la rutina y no guarda nada antes de elegir", async () => {
  assert.equal($$("[data-a=elegir]").length, 2); assert.equal(await M.leer("estado"), undefined);
  clic("[data-a=elegir]"); assert.ok(M.E.listo); assert.equal(M.rutinaActual().nombre, "Versión mejorada");
});
test("la rutina original trae sus cinco días", () => {
  const r = M.E.rutinas[1], ids = (d) => r.dias[d].items.map((i) => i.ex);
  assert.deepEqual(ids(2), ["dominadas", "jalon", "remo-maquina", "pulover-polea", "curl-polea", "curl-martillo"]);
  assert.deepEqual(ids(3), ["hack", "prensa", "curl-femoral", "extension-cuadriceps", "abductores", "gemelos-smith"]);
  assert.deepEqual(ids(4), [...ids(1), ...ids(2).slice(0, 4)]);
  assert.ok(r.dias.flatMap((d) => d.items).every((i) => i.series === 3 && i.reps === "8-12"));
  for (const x of M.E.rutinas) { assert.equal(x.dias[0].items.length + x.dias[6].items.length, 0); for (const d of x.dias) for (const i of d.items) assert.ok(M.ejercicio(i.ex).pasos.length); }
});
test("registra un entrenamiento, respeta la biserie y lo guarda", async () => {
  clic('[data-a=dia][data-d="1"]'); clic("[data-a=empezar]"); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML)); assert.equal(M.E.activa.items.length, 6); assert.equal(M.E.activa.items[0].series.length, 2, "la semana 1 quita una serie");
  escribe("#s0w", "60,5"); assert.equal(M.E.activa.items[0].series[0].w, 60.5); assert.equal(M.E.activa.items[0].series[1].w, 60.5); assert.equal($("#s1w").value, "60.5");
  escribe("#s0r", "10"); clic('[data-a=ok][data-k="0"]'); assert.ok(!$("#descanso").hidden); assert.match($("#descanso b").textContent, /^2:/);
  clic('[data-a=ok][data-k="1"]'); assert.equal(M.E.activa.i, 1, "pasa al siguiente ejercicio");
  clic('[data-a=ir][data-i="3"]'); clic('[data-a=saltar]'); clic('[data-a=ok][data-k="0"]'); assert.equal(M.E.activa.i, 4, "biserie: va al compañero"); assert.ok($("#descanso").hidden, "sin descanso en medio"); clic('[data-a=ok][data-k="0"]'); assert.equal(M.E.activa.i, 3); assert.ok(!$("#descanso").hidden);
  await espera(200); assert.equal((await M.leer("estado")).activa.items[0].series[0].w, 60.5, "a medio entrenamiento ya está en disco");
  clic("[data-a=terminar]"); await si(); await espera(30); assert.equal(M.E.sesiones.length, 1); assert.equal(M.E.activa, null); assert.equal(M.E.sesiones[0].items.length, 3); assert.match($("#hoja").textContent, /Entrenamiento guardado/); clic("#hoja [data-a=cierra]");
});
test("sugiere subir de peso cuando se llega al tope y marca récord", () => {
  const it = M.rutinaActual().dias[1].items[0]; assert.match(M.sugerencia(it).texto, /62\.5|63/); assert.equal(M.sugerencia(it).sube, true);
  assert.equal(M.sugerencia({ ...it, reps: "8-12" }).sube, false);
});
test("los datos sobreviven a cerrar y abrir, también si falla uno de los dos guardados", async () => {
  await M.guardarYa(); const antes = JSON.stringify(M.E);
  await M.cargar(); assert.equal(JSON.stringify(M.E), antes);
  localStorage.clear(); await M.cargar(); assert.equal(JSON.stringify(M.E), antes, "solo con IndexedDB");
  localStorage.setItem("gym-app:estado", antes); await M.poner("estado", { roto: true }); assert.ok(await M.cargar()); assert.equal(JSON.stringify(M.E), antes, "solo con localStorage"); await M.poner("estado", JSON.parse(antes));
});
test("exportar, borrar todo e importar devuelve lo mismo", async () => {
  M.E.cuerpo.push({ fecha: "2026-12-01", w: 80, u: "kg" }); M.E.rutinas[0].dias[1].nombre = "<b>Pecho</b>"; const t = M.exportar(M.E), s = JSON.stringify([M.E.sesiones, M.E.cuerpo, M.E.rutinas, M.E.dieta]);
  clic('[data-a=tab][data-t=mas]'); clic("[data-a=borrarTodo]"); await si(); await espera(60); assert.equal(M.E.sesiones.length, 0); assert.equal($$("[data-a=elegir]").length, 2);
  clic("[data-a=importar]"); $("#txtR").value = t; manda("pega"); await espera(80);
  assert.equal(JSON.stringify([M.E.sesiones, M.E.cuerpo, M.E.rutinas, M.E.dieta]), s); assert.equal((await M.leer("estado")).sesiones.length, 1);
  clic('[data-a=dia][data-d="1"]'); assert.equal($("#app h1").textContent, "<b>Pecho</b>", "el texto del usuario nunca se vuelve HTML");
});
test("rechaza archivos que no son respaldo sin tocar los datos", async () => {
  const n = M.E.sesiones.length; for (const t of ["hola", "{}", '{"v":99,"sesiones":[],"rutinas":[],"dieta":{}}', "null"]) { clic('[data-a=tab][data-t=mas]'); clic("[data-a=importar]"); $("#txtR").value = t; manda("pega"); await espera(10); } assert.equal(M.E.sesiones.length, n); clic("#hoja [data-a=cierra]");
});
test("edita la rutina: agregar, cambiar, biserie, quitar y duplicar", async () => {
  clic('[data-a=tab][data-t=rutina]'); clic('[data-a=diaR][data-d="6"]'); clic("[data-a=agregarEj]"); clic('[data-a=filtra][data-m=biceps]'); assert.ok($$("#listaEj li").length >= 3); escribe("#buscaEj", "martillo"); assert.equal($$("#listaEj li").length, 1); clic("#listaEj [data-a=eligeEj]"); assert.equal(M.rutinaActual().dias[6].items.length, 1);
  clic("[data-a=editaItem]"); escribe("#itS", "5"); escribe("#itR", "6-8"); assert.equal(M.rutinaActual().dias[6].items[0].series, 5); assert.equal(M.rutinaActual().dias[6].items[0].reps, "6-8"); clic("[data-a=quitaEj]"); assert.equal(M.rutinaActual().dias[6].items.length, 0);
  clic("[data-a=agregarEj]"); clic("[data-a=creaEj]"); $("#cNom").value = "Mi máquina"; manda("creaEj"); assert.equal(M.ejercicio(M.rutinaActual().dias[6].items[0].ex).nombre, "Mi máquina");
  clic('[data-a=diaR][data-d="1"]'); const c = $$("[data-a=editaItem]").length; clic("[data-a=rutinas]"); clic("[data-a=duplica]"); assert.equal(M.E.rutinas.length, 3); assert.equal($$("[data-a=editaItem]").length, c);
});
test("dieta: marcar, agregar, metas moderadas y límite inferior", () => {
  clic('[data-a=tab][data-t=dieta]'); clic("[data-a=comi]"); assert.equal(M.diaDieta(M.hoyISO()).comidas[0].items[0].ok, true); clic('[data-a=agregaComi][data-c="0"]'); escribe("#buscaAl", "platano"); clic("#listaAl [data-a=eligeAl]"); $("#iC").value = "1,5"; manda("itemAl"); assert.equal(M.diaDieta(M.hoyISO()).comidas[0].items.at(-1).cant, 1.5);
  clic("[data-a=meta]"); escribe("#mW", "80", "change"); escribe("#pE", "175", "change"); escribe("#pA", "25", "change"); escribe("#pK", "h", "change"); const op = M.metas(); assert.equal(op.length, 3); assert.ok(op[2].kcal >= op[0].kcal * 0.88); assert.equal($$("[data-a=usaMeta]").length, 3);
  $("#m_kcal").value = "900"; for (const k of ["p", "c", "g"]) $("#m_" + k).value = "50"; manda("metaMano"); assert.equal(M.E.dieta.meta, null); clic("[data-a=usaMeta]"); assert.ok(M.E.dieta.meta.kcal > 2000);
  escribeEdad(17); assert.equal(M.metas(), null); escribeEdad(25); clic('[data-a=dietaVer][data-v=planes]'); clic("[data-a=ajustaPlan]"); const p = M.E.dieta.planes[0], k = M.suma4(p.comidas.flatMap((c) => c.items)).kcal; assert.ok(Math.abs(k - M.E.dieta.meta.kcal) < 200, String(k));
});
const escribeEdad = (n) => { M.E.perfil.edad = n; };
test("libras, discos y fechas", () => {
  assert.deepEqual(M.discos(100, 20, "kg"), { out: [25, 15], sobra: 0 }); assert.deepEqual(M.discos(61, 20, "kg"), { out: [20], sobra: 0.5 }); assert.deepEqual(M.discos(225, 45, "lb").out, [45, 45]); assert.equal(M.aUnidad(100, "kg", "lb"), 220.5);
  assert.equal(M.sumaDias("2026-12-31", 1), "2027-01-01"); clic('[data-a=tab][data-t=mas]'); clic('[data-a=ajuste][data-v=lb]'); assert.equal(M.E.ajustes.barra, 45); clic('[data-a=ajuste][data-v=kg]');
});
test("todas las pantallas se pintan sin errores", () => { for (const t of ["hoy", "rutina", "progreso", "dieta", "mas"]) { clic(`[data-a=tab][data-t=${t}]`); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML), t); } clic("[data-a=tab][data-t=progreso]"); clic("[data-a=verSesion]"); assert.ok(!/undefined|NaN/.test($("#hoja").innerHTML)); assert.deepEqual(errores, []); });
test.after(() => setTimeout(() => process.exit(process.exitCode || 0), 100));
