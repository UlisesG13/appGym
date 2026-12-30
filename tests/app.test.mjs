import test from "node:test"; import assert from "node:assert/strict"; import { navegador, espera } from "./ayuda.mjs";
const w = navegador(), $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
const errores = []; const ce = console.error; console.error = (...a) => { errores.push(a.map(String).join(" ")); ce(...a); };
const M = await import("../js/estado.js"); await import("../js/app.js"); await espera(60);
const { armar, PLANTILLAS, LUGARES, repartoDe, plantilla } = await import("../js/plan.js"), { EJERCICIOS } = await import("../js/datos.js"), { POSES } = await import("../js/poses.js");
const clic = (s) => { const b = typeof s === "string" ? $(s) : s; assert.ok(b, "no existe " + s); b.click(); };
const escribe = (s, v, tipo = "input") => { const e = $(s); assert.ok(e, "no existe " + s); e.value = v; e.dispatchEvent(new w.Event(tipo, { bubbles: true })); };
const manda = (f) => $(`form[data-f=${f}]`).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
const si = async () => { await espera(5); clic('#pregunta button[value=si]'); await espera(5); };

const contesta = async (r) => { // recorre el cuestionario como lo haría una persona
  clic("[data-a=bSigue]"); assert.ok($("[data-a=bSigue]").disabled, "pide elegir"); clic(`[data-a=bGenero][data-v=${r.genero}]`); clic("[data-a=bSigue]");
  if (r.peso) escribe("#bP", r.peso); if (r.estatura) escribe("#bE", r.estatura); if (r.edad) escribe("#bA", r.edad); clic("[data-a=bSigue]");
  clic(`[data-a=bNivel][data-v="${r.nivel}"]`); if (r.pausa) clic('[data-a=bPausa][data-v="1"]'); clic("[data-a=bSigue]");
  clic(`[data-a=bLugar][data-v=${r.lugar}]`); clic("[data-a=bSigue]");
  $$("[data-a=bDia][aria-pressed=true]").map((x) => x.dataset.v).forEach((v) => clic(`[data-a=bDia][data-v="${v}"]`)); assert.ok($("[data-a=bSigue]").disabled); r.dias.forEach((d) => clic(`[data-a=bDia][data-v="${d}"]`)); clic("[data-a=bSigue]");
  if (r.sinBajar) assert.ok($("[data-a=bMeta][data-v=grasa]").disabled, "no ofrece bajar de peso"); clic(`[data-a=bMeta][data-v=${r.meta}]`); clic("[data-a=bSigue]");
  (r.enfoque || []).forEach((m) => clic(`[data-a=bEnfoque][data-m=${m}]`)); clic("[data-a=bSigue]"); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML));
};
const PERFILES = [
  { genero: "m", figura: "m", peso: "62", estatura: "163", edad: "27", nivel: 1, lugar: "completo", dias: [1, 3, 5], meta: "recomposicion", enfoque: ["gluteo"], plantilla: "gluteo-completo", comida: true },
  { genero: "h", figura: "h", peso: "82,5", estatura: "178", edad: "35", nivel: 2, pausa: true, lugar: "clasico", dias: [1, 2, 4, 5], meta: "grasa", plantilla: "torso-pierna", comida: true },
  { genero: "x", figura: "h", peso: "70", estatura: "170", edad: "41", nivel: 4, lugar: "completo", dias: [1, 2, 3, 4, 5, 6], meta: "musculo", plantilla: "epj", comida: true },
  { genero: "m", figura: "m", peso: "47", estatura: "168", edad: "22", nivel: 2, lugar: "mancuernas", dias: [2, 4], meta: "musculo", sinBajar: true, plantilla: "completo", comida: true },
  { genero: "h", figura: "h", peso: "60", estatura: "170", edad: "16", nivel: 1, lugar: "cuerpo", dias: [1, 3, 5, 6], meta: "salud", sinBajar: true, plantilla: "cardio-pesas", comida: false },
  { genero: "m", figura: "m", nivel: 3, lugar: "clasico", dias: [1, 3, 5], meta: "fuerza", plantilla: "cinco", comida: false },
];
for (const r of PERFILES) test(`perfil: ${r.genero}, nivel ${r.nivel}, ${r.lugar}, ${r.dias.length} días, ${r.meta}: de la primera pregunta al entrenamiento guardado`, async () => {
  assert.ok(!M.E.listo); assert.ok(w.document.body.classList.contains("asist"), "sin pestañas mientras contesta"); await contesta(r); clic("[data-a=bListo]"); await espera(5);
  const p = M.E.perfil, rut = M.rutinaActual(), con = LUGARES.find((l) => l.id === r.lugar).trae; assert.ok(M.E.listo); assert.equal(M.E.borrador, null); assert.equal(M.E.rutinas.length, 1); assert.equal(p.figura, r.figura); assert.deepEqual(p.dias, r.dias);
  assert.match(rut.nombre, new RegExp("^" + plantilla(r.plantilla).nombre)); assert.deepEqual(rut.dias.map((d, i) => (d.items.length ? i : -1)).filter((i) => i >= 0).sort(), [...r.dias].sort(), "entrena los días que eligió");
  for (const i of rut.dias.flatMap((d) => d.items)) { const e = M.ejercicio(i.ex); assert.ok(e.pasos.length); assert.ok(e.pide.every((x) => con.includes(x)), `${e.id} pide ${e.pide}`); if (r.edad && +r.edad < 18 && e.medida === "reps") assert.ok(M.rango(i.reps)[0] >= 4, i.reps); }
  assert.equal(!!M.E.dieta.meta, r.comida); if (r.comida) { assert.ok(M.E.dieta.meta.kcal >= 1500); const k = M.suma4(M.E.dieta.planes[0].comidas.flatMap((c) => c.items)).kcal; assert.ok(Math.abs(k - M.E.dieta.meta.kcal) < 220, `${k} contra ${M.E.dieta.meta.kcal}`); }
  assert.equal(!!M.regreso(), r.nivel === 1 || !!r.pausa);
  clic(`[data-a=dia][data-d="${r.dias[0]}"]`); clic("[data-a=empezar]"); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML)); if ($("#s0w")) escribe("#s0w", "20"); clic('[data-a=ok][data-k="0"]'); clic("[data-a=terminar]"); await si(); await espera(30); assert.equal(M.E.sesiones.length, 1);
  assert.equal($$("#hoja [data-a=sens]").length % 3, 0); clic("#hoja [data-a=cierra]"); await espera(150); assert.equal((await M.leer("estado")).sesiones.length, 1);
  clic('[data-a=tab][data-t=mas]'); clic("[data-a=borrarTodo]"); await si(); await espera(40);
});
test("se puede cerrar a medio cuestionario y seguir después", async () => {
  clic("[data-a=bSigue]"); clic("[data-a=bGenero][data-v=m]"); clic("[data-a=bSigue]"); escribe("#bP", "58"); await espera(200); await M.cargar(); assert.equal(M.E.borrador.paso, 2); assert.equal(M.E.borrador.peso, 58); assert.equal(M.E.borrador.figura, "m"); assert.ok(!M.E.listo);
  clic("[data-a=bAtras]"); clic("[data-a=bAtras]"); clic("[data-a=bSigue]"); clic("[data-a=bGenero][data-v=x]"); clic("[data-a=bFigura][data-v=h]"); assert.equal(M.E.borrador.figura, "h"); await M.reemplazar(M.estadoNuevo()); clic("[data-a=bSigue]"); clic("[data-a=bAtras]");
});
test("todas las rutinas sirven con cualquier equipo, nivel, meta y número de días", () => {
  for (const t of PLANTILLAS) for (const l of LUGARES) for (const nivel of [1, 2, 3, 4]) for (const meta of ["musculo", "recomposicion", "grasa", "fuerza", "salud"]) for (let n = 1; n <= 6; n++) for (const giro of [0, 3]) {
    const p = { nivel, meta, equipo: l.trae, dias: repartoDe(n), enfoque: giro ? ["gluteo", "biceps"] : [] }, pl = armar(p, t.id, giro), con = t.equipo || l.trae; assert.ok(t.dias[pl.donde.length]); assert.ok(pl.minutos <= 110, `${t.id} ${pl.minutos}`);
    for (const d of pl.donde) { const it = pl.dias[d].it, ids = it.map((i) => i.ex); assert.ok(it.length >= 2 && it.length <= 10, `${t.id} ${l.id} ${nivel} ${pl.dias[d].nombre} ${it.length}`); assert.equal(new Set(ids).size, ids.length, "sin repetidos"); assert.ok(!it.at(-1).bi); for (const i of it) assert.ok(M.ejercicio(i.ex).pide.every((x) => con.includes(x)), i.ex); }
  }
  for (const e of EJERCICIOS) { assert.ok(POSES[e.anim], e.id); assert.ok(e.error && e.pasos.length === 3, e.id); for (const k of ["facil", "dificil"]) if (e[k]) assert.ok(EJERCICIOS.some((x) => x.id === e[k]), e[k]); }
});
test("el volumen semanal es razonable en cada nivel", () => {
  for (const nivel of [1, 2, 3, 4]) for (const n of [3, 4, 5, 6]) { const v = armar({ nivel, meta: "musculo", equipo: LUGARES[0].trae, dias: repartoDe(n), enfoque: [] }).volumen; for (const m of ["pecho", "espalda", "cuadriceps"]) assert.ok(v[m] >= [0, 6, 6, 8, 8][nivel] && v[m] <= 26, `nivel ${nivel}, ${n} días, ${m}: ${v[m]}`); }
});
test("quien ya tenía la app conserva todo y no ve las preguntas", async () => {
  const v = JSON.parse(JSON.stringify(M.estadoNuevo())), it = (ex, series, reps, bi) => ({ id: M.nuevoId(), ex, series, reps, descanso: 90, origen: "t", bi: !!bi }); // forma del estado de la versión anterior
  v.perfil = { estatura: 175, edad: 30, calculo: "h", actividad: 1.55 }; delete v.borrador; v.listo = true; v.rutinas = [{ id: "r1", nombre: "Mi rutina", regreso: true, inicio: null, dias: Array.from({ length: 7 }, (_, d) => ({ nombre: d === 1 ? "Pecho" : "Descanso", nota: "", items: d === 1 ? [it("press-banca", 3, "6-10"), it("press-inclinado", 3, "8-12"), it("cruce-poleas", 3, "12-15"), it("laterales", 3, "12-20", 1), it("triceps-polea", 3, "10-15"), it("triceps-cabeza", 2, "10-15")] : [] })) }]; v.rutina = "r1";
  v.sesiones = [{ id: "s1", fecha: "2026-12-01", nombre: "Pecho", ini: 1, fin: 2, records: [], items: [{ ex: "press-inclinado", nota: "", series: [{ w: 20, u: "kg", r: 10, ok: true }] }] }]; v.rev = Date.now() + 10;
  await M.guardarYa(); localStorage.setItem("gym-app:estado", JSON.stringify(v)); await M.poner("estado", v); await M.cargar(); clic('[data-a=tab][data-t=hoy]');
  assert.ok(M.E.listo); assert.equal($("[data-a=bSigue]"), null); assert.ok($("[data-a=perfilar]"), "solo se ofrece"); assert.deepEqual(M.E.rutinas, v.rutinas); assert.deepEqual(M.E.sesiones, v.sesiones); assert.deepEqual(M.E.dieta, v.dieta); assert.equal(M.E.perfil.figura, "h"); assert.equal(M.regreso().texto.includes("60%"), true); });
test("registra un entrenamiento, respeta la biserie y lo guarda", async () => {
  clic('[data-a=dia][data-d="1"]'); clic("[data-a=empezar]"); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML)); assert.equal(M.E.activa.items.length, 6); assert.equal(M.E.activa.items[0].series.length, 2, "la semana 1 quita una serie");
  escribe("#s0w", "60,5"); assert.equal(M.E.activa.items[0].series[0].w, 60.5); assert.equal(M.E.activa.items[0].series[1].w, 60.5); assert.equal($("#s1w").value, "60.5");
  escribe("#s0r", "10"); clic('[data-a=ok][data-k="0"]'); assert.ok(!$("#descanso").hidden); assert.match($("#descanso b").textContent, /^1:/);
  clic('[data-a=ok][data-k="1"]'); assert.equal(M.E.activa.i, 1, "pasa al siguiente ejercicio");
  clic('[data-a=ir][data-i="3"]'); clic('[data-a=saltar]'); clic('[data-a=ok][data-k="0"]'); assert.equal(M.E.activa.i, 4, "biserie: va al compañero"); assert.ok($("#descanso").hidden, "sin descanso en medio"); clic('[data-a=ok][data-k="0"]'); assert.equal(M.E.activa.i, 3); assert.ok(!$("#descanso").hidden);
  clic('[data-a=ir][data-i="5"]'); clic("[data-a=cambiaHoy]"); clic("#hoja [data-a=ponHoy]"); assert.notEqual(M.E.activa.items[5].ex, "triceps-cabeza"); assert.equal(M.rutinaActual().dias[1].items[5].ex, "triceps-cabeza", "la rutina no cambia");
  await espera(200); assert.equal((await M.leer("estado")).activa.items[0].series[0].w, 60.5, "a medio entrenamiento ya está en disco");
  M.E.sesiones = []; clic("[data-a=terminar]"); await si(); await espera(30); assert.equal(M.E.sesiones.length, 1); assert.equal(M.E.activa, null); assert.equal(M.E.sesiones[0].items.length, 3); assert.match($("#hoja").textContent, /Entrenamiento guardado/);
  clic('#hoja [data-a=sens][data-id="press-banca"][data-v=p]'); const b = M.rutinaActual().dias[1].items[0]; assert.match(M.sugerencia(b).texto, /muy pesado/); assert.ok(M.sugerencia(b).peso < 60.5); clic('#hoja [data-a=sens][data-id="press-banca"][data-v=p]'); assert.equal(M.E.sesiones[0].items[0].sens, ""); clic("#hoja [data-a=cierra]");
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
  clic('[data-a=tab][data-t=mas]'); clic("[data-a=borrarTodo]"); await si(); await espera(60); assert.equal(M.E.sesiones.length, 0); assert.ok($("[data-a=bSigue]"), "vuelve al inicio");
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
  clic('[data-a=diaR][data-d="1"]'); const c = $$("[data-a=editaItem]").length; clic("[data-a=rutinas]"); clic("[data-a=duplica]"); assert.equal(M.E.rutinas.length, 2); assert.equal($$("[data-a=editaItem]").length, c);
});
test("dieta: marcar, agregar, metas moderadas y límite inferior", () => {
  clic('[data-a=tab][data-t=dieta]'); clic("[data-a=comi]"); assert.equal(M.diaDieta(M.hoyISO()).comidas[0].items[0].ok, true); clic('[data-a=agregaComi][data-c="0"]'); escribe("#buscaAl", "platano"); clic("#listaAl [data-a=eligeAl]"); $("#iC").value = "1,5"; manda("itemAl"); assert.equal(M.diaDieta(M.hoyISO()).comidas[0].items.at(-1).cant, 1.5);
  clic("[data-a=meta]"); escribe("#mW", "80", "change"); escribe("#pE", "175", "change"); escribe("#pA", "25", "change"); escribe("#pK", "h", "change"); const op = M.metas(); assert.equal(op.length, 3); assert.equal(op[0].id, "mantener"); assert.ok(op.find((o) => o.id === "bajar").kcal >= op[0].kcal * 0.88); assert.equal($$("[data-a=usaMeta]").length, 3);
  $("#m_kcal").value = "900"; for (const k of ["p", "c", "g"]) $("#m_" + k).value = "50"; manda("metaMano"); assert.equal(M.E.dieta.meta, null); clic("[data-a=usaMeta]"); assert.ok(M.E.dieta.meta.kcal > 2000);
  escribeEdad(17); assert.equal(M.metas(), null); escribeEdad(25); clic('[data-a=dietaVer][data-v=planes]'); clic("[data-a=ajustaPlan]"); const p = M.E.dieta.planes[0], k = M.suma4(p.comidas.flatMap((c) => c.items)).kcal; assert.ok(Math.abs(k - M.E.dieta.meta.kcal) < 200, String(k));
});
const escribeEdad = (n) => { M.E.perfil.edad = n; };
test("libras, discos y fechas", () => {
  assert.deepEqual(M.discos(100, 20, "kg"), { out: [25, 15], sobra: 0 }); assert.deepEqual(M.discos(61, 20, "kg"), { out: [20], sobra: 0.5 }); assert.deepEqual(M.discos(225, 45, "lb").out, [45, 45]); assert.equal(M.aUnidad(100, "kg", "lb"), 220.5);
  assert.equal(M.sumaDias("2026-12-31", 1), "2027-01-01"); clic('[data-a=tab][data-t=mas]'); clic('[data-a=ajuste][data-v=lb]'); assert.equal(M.E.ajustes.barra, 45); clic('[data-a=ajuste][data-v=kg]');
});
test("cambia las respuestas, agrega una rutina y conserva la anterior", async () => {
  const antes = M.E.rutinas.map((r) => r.id), ses = M.E.sesiones.length; clic('[data-a=tab][data-t=mas]'); clic("[data-a=figura][data-v=m]"); assert.equal(M.E.perfil.figura, "m"); clic("[data-a=perfilar]"); clic("[data-a=bSalir]"); assert.equal(M.E.borrador, null); assert.equal(M.E.perfil.nivel, null, "salir no cambia nada");
  clic('[data-a=tab][data-t=mas]'); clic("[data-a=perfilar]"); clic("[data-a=bGenero][data-v=h]"); clic("[data-a=bSigue]"); clic("[data-a=bSigue]"); clic('[data-a=bNivel][data-v="3"]'); clic("[data-a=bSigue]"); clic("[data-a=bLugar][data-v=clasico]"); clic("[data-a=bSigue]"); clic("[data-a=bSigue]"); clic("[data-a=bMeta][data-v=musculo]"); clic("[data-a=bSigue]"); clic("[data-a=bSigue]");
  const n1 = $("#app").innerHTML; clic("[data-a=bOtra]"); assert.notEqual($("#app").innerHTML, n1); clic("[data-a=catalogo]"); clic("[data-a=catFiltro][data-v=mujer]"); assert.ok($("[data-a=catVer][data-v=gluteo]")); clic("[data-a=catFiltro][data-v='']"); clic("[data-a=catVer][data-v=antigua]"); clic('[data-a=catDias][data-v="4"]'); clic("[data-a=catUsa]"); assert.match($("#app h1").textContent, /antigua/); clic('[data-a=bListo][data-v="1"]');
  assert.equal(M.E.rutinas.length, antes.length + 1); assert.deepEqual(M.E.rutinas.slice(0, -1).map((r) => r.id), antes); assert.equal(M.E.sesiones.length, ses); assert.match(M.rutinaActual().nombre, /antigua/);
  clic('[data-a=tab][data-t=rutina]'); clic("[data-a=catalogo]"); clic("[data-a=catVer][data-v=mancuernas]"); clic("[data-a=catUsa]"); assert.equal(M.E.rutinas.length, antes.length + 2); clic("[data-a=editaItem]"); clic("#hoja [data-a=ponParecido]"); clic("#hoja [data-a=cierra]");
});
test("la guía responde y las metas de comida tienen límites sanos", () => {
  clic('[data-a=tab][data-t=hoy]'); clic("[data-a=guia]"); escribe("#gP", "100"); escribe("#gR", "8"); assert.match($("#calC").textContent, /40 kg × 10/); assert.match($("#calM").textContent, /Para 5 repeticiones/); clic("#hoja [data-a=explorar]"); clic("[data-a=filtraCl]"); assert.ok($$("#listaEj li").length > 20); clic("#listaEj [data-a=eligeEj]"); if ($("[data-a=otroEj]")) clic("[data-a=otroEj]"); clic("#hoja [data-a=volver]"); clic("#hoja [data-a=cierra]");
  const con = (o, w) => M.metas({ actividad: 1.5, calculo: "m", ...o }, { w, u: "kg" }); assert.equal(con({ estatura: 165, edad: 17 }, 60), null); assert.equal(con({ estatura: 150, edad: 65 }, 45), null, "cuenta muy justa: sin número"); assert.ok(!con({ estatura: 172, edad: 25 }, 52).some((x) => x.id !== "ganar"), "bajo peso: solo subir"); const gr = con({ estatura: 165, edad: 30, meta: "grasa" }, 80); assert.equal(gr[0].id, "bajar"); assert.ok(gr.every((x) => x.kcal >= 1500 && x.p < 140));
});
test("todas las pantallas se pintan sin errores", () => { for (const t of ["hoy", "rutina", "progreso", "dieta", "mas"]) { clic(`[data-a=tab][data-t=${t}]`); assert.ok(!/undefined|NaN|\[object/.test($("#app").innerHTML), t); } clic("[data-a=tab][data-t=progreso]"); clic("[data-a=verSesion]"); assert.ok(!/undefined|NaN/.test($("#hoja").innerHTML)); assert.deepEqual(errores, []); });
test.after(() => setTimeout(() => process.exit(process.exitCode || 0), 100));
