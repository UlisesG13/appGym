import { DIAS, MUSCULOS, ALIMENTOS, REGRESO, PRINCIPIO } from "./datos.js";
import * as M from "./estado.js";
import { crearMotor, avance, ZONAS } from "./escena.js";
import { armar, recomendar, plantilla, PLANTILLAS, EQUIPOS, LUGARES, lugarDe, repartoDe, parecidos, tengo, equipoDe } from "./plan.js";
import { NIVELES, METAS, TEMAS, GLOSARIO, consejoDelDia } from "./guia.js";
import { enClaude, nube, abrirNube, copias, bajar, subirLuego, guardaArchivo } from "./nube.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (v) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
const fmt = (v, d = 0) => Number(v || 0).toLocaleString("es-MX", { maximumFractionDigits: d });
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fecha = (iso) => { const d = M.deISO(iso); return `${DIAS[d.getDay()].slice(0, 3).toLowerCase()} ${d.getDate()} ${MES[d.getMonth()]}`; };
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;
const IC = { hoy: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>', rutina: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', progreso: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>', dieta: '<path d="M7 3v7a2.5 2.5 0 005 0V3M9.5 12.5V21M17 3c-2 1.500-3 4-3 7h3v11"/>', mas: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6.500 8-6.500s7 2 8 6.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', pausa: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5l11 7-11 7z"/>' };
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const E = () => M.E;

// --- Escenario 3D compartido ---------------------------------------------------
const lienzo = document.createElement("canvas"); lienzo.setAttribute("role", "img");
let motor = null, falla3d = "", ini = 0, tPausa = 0, pausado = false, lento = false, visible = true, girado = false, inercia = 0, arrastre = null, cuadro = 0, mueveSolo = false;
const minis = new Map();
function iniciar3d() {
  let motivo = "este navegador no tiene WebGL activo"; try { motor = crearMotor(lienzo); } catch (e) { console.error(e); motor = null; motivo = "error al preparar el dibujo: " + e.message; }
  falla3d = motor ? "" : motivo; if (!motor) return;
  lienzo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(cuadro); cuadro = 0; });
  lienzo.addEventListener("webglcontextrestored", () => { motor.preparar(); montar(); });
  lienzo.addEventListener("pointerdown", (e) => { arrastre = { x: e.clientX, y: e.clientY, az: motor.e.az, v: 0, t: e.timeStamp, mov: 0 }; inercia = 0; try { lienzo.setPointerCapture(e.pointerId); } catch (_) { /* puntero ya suelto */ } });
  lienzo.addEventListener("pointermove", (e) => { if (!arrastre) return; const dx = e.clientX - arrastre.x; arrastre.mov = Math.max(arrastre.mov, Math.abs(dx)); const az = arrastre.az - dx * 0.011, dt = Math.max(1, e.timeStamp - arrastre.t); arrastre.v = (az - motor.e.az) / dt; arrastre.t = e.timeStamp; motor.e.az = az; if (Math.abs(dx) > 12) { girado = true; mueveSolo = false; const p = $(".pista", lienzo.parentElement); if (p) p.style.opacity = 0; } pide(); });
  const suelta = (e) => { if (!arrastre) return; if (arrastre.mov < 8 && e.type === "pointerup") tocaCuerpo(e); else inercia = Math.max(-0.02, Math.min(0.02, arrastre.v)); arrastre = null; pide(); };
  lienzo.addEventListener("pointerup", suelta); lienzo.addEventListener("pointercancel", suelta);
  new IntersectionObserver((v) => { visible = v[v.length - 1].isIntersecting; if (visible) pide(); }).observe(lienzo);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pide(); });
}
const reloj3d = () => (pausado ? tPausa : (performance.now() - ini) * (lento ? 0.4 : 1));
function pinta() {
  const w = lienzo.clientWidth, h = lienzo.clientHeight; if (!w || !h || !motor || motor.gl.isContextLost()) return;
  const r = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(w * r), H = Math.round(h * r);
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  motor.dibujar(avance(motor.e.anim, reloj3d()), W, H);
}
let previo = 0;
function bucle(ahora) {
  cuadro = 0; if (!lienzo.isConnected || document.hidden || !visible) { previo = 0; return; }
  const dt = previo ? Math.min(60, ahora - previo) : 16; previo = ahora;
  if (inercia && !arrastre) { motor.e.az += inercia * dt; inercia *= Math.pow(0.995, dt); if (Math.abs(inercia) < 2e-5) inercia = 0; }
  if (mueveSolo && !pausado) motor.e.az += dt * 0.00035;
  try { pinta(); } catch (e) { console.error(e); return; }
  if (!pausado || inercia || arrastre) cuadro = requestAnimationFrame(bucle); else previo = 0;
}
const pide = () => { if (!cuadro && motor) cuadro = requestAnimationFrame(bucle); };
const zonasDe = (ex) => { const z = {}; ex.otros.forEach((o) => { z[o] = 0.38; }); z[ex.musculo] = 1; return z; };
function escenario(clave, { anim, zonas, baja, texto = "Gira con el dedo", solo = false, como = "" }) {
  return `<div class="esc ${baja ? "baja" : ""}" data-clave="${esc(clave)}" data-anim="${esc(anim)}" data-zonas='${JSON.stringify(zonas)}' data-solo="${solo ? 1 : ""}">${falla3d || (girado || como) && texto === "Gira con el dedo" ? "" : `<span class="pista">${texto}</span>`}${solo ? "" : `<div class="ctl">${como ? `<button data-a="comoHacer" data-id="${esc(como)}">Cómo se hace</button>` : ""}${falla3d ? "" : `<button data-a="lento" aria-pressed="${lento}">${lento ? "Normal" : "Lento"}</button><button data-a="pausa" aria-label="${pausado ? "Reproducir" : "Pausar"}">${ic(pausado ? "play" : "pausa")}</button>`}</div>`}</div>`;
}
let claveEsc = "";
const figura = () => (E().borrador || E().perfil).figura || "h", claveMini = (ex) => figura() + ex.anim + ex.musculo;
function montar() { // el único lienzo se muda a la vista de arriba
  const c = ($("#hoja").open && $("#hoja .esc")) || $("#app .esc");
  if (!c) { lienzo.remove(); claveEsc = ""; return; }
  if (falla3d) { if (!$(".sin3d", c)) c.insertAdjacentHTML("afterbegin", '<p class="sin3d">Este navegador no puede mostrar el 3D. Lo demás funciona igual, y los pasos de cada ejercicio están abajo.</p>'); return; }
  const d = c.dataset, f = figura(); if (motor.e.fig !== f) motor.figura(f); const az = motor.e.az;
  if (lienzo.parentElement !== c) c.prepend(lienzo);
  lienzo.setAttribute("aria-label", d.solo ? "Cuerpo en 3D con los músculos marcados" : "Demostración del ejercicio en 3D");
  motor.poner(d.anim, JSON.parse(d.zonas));
  if (claveEsc === d.clave) motor.e.az = az; else { claveEsc = d.clave; ini = performance.now(); tPausa = 0; inercia = 0; mueveSolo = !!d.solo && !matchMedia("(prefers-reduced-motion: reduce)").matches; }
  pinta(); pide();
}
// Miniaturas: el mismo motor dibuja cada ejercicio una vez y se reutiliza la imagen.
let mfbo = null, mocupado = 0;
function miniatura(ex) {
  const g = motor.gl, T = 176;
  if (!mfbo) { mfbo = g.createFramebuffer(); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, T * 2, T * 2, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.bindFramebuffer(g.FRAMEBUFFER, mfbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); const b = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, T * 2, T * 2); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, b); }
  const s = { ...motor.e }; motor.poner(ex.anim, zonasDe(ex)); motor.dibujar(ex.anim === "correr" ? 0.2 : 0.55, T * 2, T * 2, mfbo);
  const px = new Uint8ClampedArray(T * T * 16); g.readPixels(0, 0, T * 2, T * 2, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(px.buffer)); g.bindFramebuffer(g.FRAMEBUFFER, null);
  motor.poner(s.anim, s.zonas); motor.e.az = s.az;
  const a = document.createElement("canvas"); a.width = a.height = T * 2; a.getContext("2d").putImageData(new ImageData(px, T * 2, T * 2), 0, 0);
  const b = document.createElement("canvas"); b.width = b.height = T; const x = b.getContext("2d"); x.translate(0, T); x.scale(1, -1); x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, T, T);
  return b.toDataURL("image/png");
}
function ponerMinis() {
  if (!motor || mocupado || motor.gl.isContextLost()) return;
  const sig = () => { mocupado = 0; const i = $$("img[data-mini]:not([src])").find((x) => x.isConnected); if (!i) return; const ex = M.ejercicio(i.dataset.mini), k = claveMini(ex); try { if (motor.e.fig !== figura()) motor.figura(figura()); if (!minis.has(k)) { minis.set(k, miniatura(ex)); pinta(); } } catch (e) { console.error(e); return; } $$(`img[data-mini="${CSS.escape(i.dataset.mini)}"]`).forEach((x) => { x.src = minis.get(k); }); mocupado = setTimeout(sig, 12); };
  mocupado = setTimeout(sig, 30);
}
const mini = (id) => { const ex = M.ejercicio(id), s = minis.get(claveMini(ex)); return `<img data-mini="${esc(id)}" alt="" ${s ? `src="${s}"` : ""}>`; };

// --- Piezas de interfaz ----------------------------------------------------------
let tab = "hoy", dia = new Date().getDay(), diaR = dia || 1, iVer = 0, exProg = null, dietaDia = M.hoyISO(), dietaVer = "hoy", planVer = null, copiasNube = [], ultimoHoy = M.hoyISO();
let filtro = { m: "", q: "", eq: false, cl: false };
function aviso(t) { const a = $("#aviso"); a.textContent = t; a.classList.add("ve"); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("ve"), 2600); }
let vistaHoja = null;
function hoja(fn) { vistaHoja = fn; const h = $("#hoja"); h.innerHTML = fn(); if (!h.open) h.showModal(); h.scrollTop = 0; montar(); ponerMinis(); }
function rehoja() { if (vistaHoja && $("#hoja").open) { const h = $("#hoja"), y = h.scrollTop; h.innerHTML = vistaHoja(); h.scrollTop = y; montar(); ponerMinis(); } }
function cierra() { const h = $("#hoja"); vistaHoja = null; if (h.open) h.close(); }
function confirma(t, d, si, mal) {
  return new Promise((ok) => { const p = $("#pregunta"); p.innerHTML = `<h2>${esc(t)}</h2><p>${esc(d)}</p><div class="fila"><button class="btn" value="no">Cancelar</button><button class="btn ${mal ? "mal" : ""}" value="si">${esc(si)}</button></div>`; const fin = (v) => { p.onclick = p.oncancel = null; p.close(); ok(v); }; p.onclick = (e) => { const b = e.target.closest("button"); if (b) fin(b.value === "si"); }; p.oncancel = (e) => { e.preventDefault(); fin(false); }; p.showModal(); });
}
const titulo = (t, sub) => `<div class="fila"><div><h2>${t}</h2>${sub ? `<p class="tenue" style="margin-top:4px">${sub}</p>` : ""}</div><button class="cierra" data-a="cierra" aria-label="Cerrar">${ic("x")}</button></div>`;
const ORI = { t: "", s: '<span class="eti s">Sugerido</span>', c: '<span class="eti c">Por confirmar</span>' };
const objetivo = (it) => { const e = M.ejercicio(it.ex); return `${Array.isArray(it.series) ? it.series.length : it.series} × ${esc(it.reps)}${e.medida === "seg" ? " s" : e.medida === "min" ? " min" : ""}`; };
const verPeso = (w, u) => (w ? `${fmt(M.aUnidad(w, u), 1)} ${E().ajustes.unidad}` : "sin peso");
const filaEj = (it, i, a, der = "") => { const e = M.ejercicio(it.ex); return `<li class="${it.bi ? "bi" : ""}"><button class="ej" data-a="${a}" data-i="${i}"><span class="mini">${mini(it.ex)}</span><span><h3>${esc(e.nombre)}</h3><small>${objetivo(it)}, ${esc(MUSCULOS[e.musculo] || "")}</small>${ORI[it.origen] || ""}${E().perfil.equipo && !tengo(e, E().perfil) ? '<span class="eti">Pide equipo que no marcaste</span>' : ""}</span>${der}</button></li>`; };
function semana(sel, a, marcas) { return `<div class="semana">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-a="${a}" data-d="${d}" aria-pressed="${d === sel}" aria-label="${DIAS[d]}">${DIAS[d].slice(0, 3)}<i class="${marcas(d)}"></i></button>`).join("")}</div>`; }
const lunes = (iso) => M.sumaDias(iso, -((M.deISO(iso).getDay() + 6) % 7));
const hizo = (d) => { const f = M.sumaDias(lunes(M.hoyISO()), (d + 6) % 7); return E().sesiones.some((s) => s.fecha === f); };

// --- Hoy ---------------------------------------------------------------------------
function vHoy() {
  if (!E().listo || E().borrador) return vInicio();
  if (E().activa) return vEntrena();
  const r = M.rutinaActual(), d = r.dias[dia], its = d.items, reg = M.regreso(r), hoy = dia === new Date().getDay();
  iVer = Math.min(iVer, Math.max(0, its.length - 1)); const it = its[iVer], ex = it && M.ejercicio(it.ex);
  const falta = E().sesiones.filter((s) => !E().respaldo || s.fin > E().respaldo).length;
  return `<div class="azul"><header><div><h1>${its.length ? esc(d.nombre) : "Descanso"}</h1><p>${hoy ? "Hoy, " : ""}${DIAS[dia].toLowerCase()}${its.length ? `. ${plural(its.length, "ejercicio", "ejercicios")}, ${plural(its.reduce((s, x) => s + x.series, 0), "serie", "series")}` : ""}</p></div><button class="btn" data-a="guia">Guía</button></header>
  ${semana(dia, "dia", (x) => (hizo(x) ? "si" : r.dias[x].items.length ? "" : "no"))}
  ${ex ? escenario("hoy" + ex.id, { anim: ex.anim, zonas: zonasDe(ex) }) : escenario("descanso", { anim: "cuerpo", zonas: {}, solo: true })}</div>
  <div class="cuerpo">
  ${its.length ? `<button class="btn si" data-a="empezar">Empezar entrenamiento</button>` : `<div class="vacio">Hoy no hay entrenamiento. Si quieres mover uno, toca otro día arriba y empiézalo hoy.</div>`}
  ${reg && its.length ? `<div class="aviso"><b>Semana ${reg.semana} de 4 de arranque</b><p>${reg.texto}${reg.menos ? " Esta semana haces una serie menos por ejercicio." : ""}</p></div>` : ""}
  ${hayNueva ? `<div class="aviso"><b>Hay una versión nueva</b><p class="chico">Tus datos se quedan igual.</p><div class="fila"><button class="btn" data-a="actualizar">Actualizar</button></div></div>` : ""}
  ${!E().perfil.nivel && !E().ajustes.visto ? `<div class="aviso"><b>Ya puedes pedir un plan a tu medida</b><p class="chico">Contesta unas preguntas y te propongo una rutina. La tuya y tus registros se quedan como están.</p><div class="fila"><button class="btn" data-a="perfilar">Contestar</button><button class="btn" data-a="visto">Ahora no</button></div></div>` : ""}
  ${avisoCopia()}
  ${falta >= 2 && !(enClaude && E().ajustes.copia) ? `<div class="aviso"><b>Guarda un respaldo</b><p class="chico">Tienes ${plural(falta, "entrenamiento", "entrenamientos")} sin respaldar. Si se borran los datos del navegador, con ese archivo recuperas todo.</p><div class="fila"><button class="btn" data-a="respaldar">Guardar respaldo</button></div></div>` : ""}
  ${its.length ? `<section><div class="fila"><h2>Lo que toca</h2><button class="liga" data-a="aRutina">Editar</button></div><ul class="lista">${its.map((x, i) => filaEj(x, i, "verEj")).join("")}</ul></section>` : ""}
  ${d.nota && its.length ? `<p class="tenue">${esc(d.nota)}</p>` : ""}
  ${(() => { const [t, x] = consejoDelDia(E().perfil, Math.floor(+M.deISO(M.hoyISO()) / 864e5)); return `<section class="consejo"><h2>Consejo de hoy</h2><p><b>${t}.</b> ${x}</p><button class="liga" data-a="guia" style="justify-self:start">Ver la guía completa</button></section>`; })()}</div>`;
}
function avisoCopia() {
  if (!enClaude || !nube.lista || E().ajustes.copia !== null) return "";
  return `<div class="aviso"><b>¿Guardar también una copia en tu cuenta de Claude?</b><p class="chico">Tus datos ya están en este teléfono. Con la copia no se pierden aunque borres el navegador. Quien entre a esta misma cuenta también podría verla.</p><div class="fila"><button class="btn" data-a="copiaSi">Sí, guardar copia</button><button class="btn" data-a="copiaNo">Solo en el teléfono</button></div></div>`;
}
// --- Cuestionario del inicio: sirve para empezar y para cambiar las respuestas después ---------------
const PASOS = ["hola", "figura", "medidas", "nivel", "equipo", "dias", "meta", "enfoque", "plan"];
const MOVIBLES = ["pecho", "espalda", "hombro", "biceps", "triceps", "cuadriceps", "femoral", "gluteo", "aductor", "pantorrilla", "abdomen", "trapecio"];
const B = () => (E().borrador ||= borradorDe());
function borradorDe(editar = false) {
  const p = E().perfil, w = M.pesoActual();
  return { paso: editar ? 1 : 0, editar, genero: p.genero, figura: p.figura, edad: p.edad, estatura: p.estatura, unidad: E().ajustes.unidad, peso: w ? M.aUnidad(w.w, w.u) : null, nivel: p.nivel, pausa: !!p.pausa, dias: p.dias, equipo: p.equipo, meta: p.meta, enfoque: [...p.enfoque], plantilla: null, giro: 0, comida: !editar };
}
const pesoB = (b) => (b.peso ? { w: b.peso, u: b.unidad } : null);
const perfilB = (b) => ({ genero: b.genero, figura: b.figura, edad: b.edad, estatura: b.estatura, nivel: b.nivel || 1, pausa: b.nivel > 1 && b.pausa, dias: b.dias || repartoDe(3), equipo: b.equipo || Object.keys(EQUIPOS), meta: b.meta || "salud", enfoque: b.enfoque, calculo: b.genero === "h" || b.genero === "m" ? b.genero : null, actividad: M.actividadDe((b.dias || [1, 2, 3]).length) });
const planB = (b) => { const p = perfilB(b); return armar(p, b.plantilla || recomendar(p), b.giro); };
const op = (a, v, act, t, nota, mas = "", no = false) => `<button class="op" data-a="${a}" data-v="${esc(v)}" aria-pressed="${act}" ${no ? "disabled" : ""}><b>${t}</b><span>${nota}</span>${act && mas ? `<span class="mas">${mas}</span>` : ""}</button>`;
let animPlan = "";
function vInicio() {
  const b = B(), k = PASOS[b.paso], fig = (anim, zonas, solo) => ({ anim, zonas, solo, baja: true });
  const u = b.unidad, lista = { hola: 1, medidas: 1, enfoque: 1, plan: 1, figura: b.genero, nivel: b.nivel, equipo: b.equipo, dias: b.dias && b.dias.length, meta: b.meta }[k];
  const v = {
    hola: () => ["Tu gym, a tu medida", "Contesta siete preguntas cortas y te armo una rutina con cada ejercicio en 3D.", { anim: "cuerpo", zonas: { pecho: 1, hombro: 0.7, cuadriceps: 1, biceps: 0.7, abdomen: 0.6, espalda: 1, gluteo: 0.7, pantorrilla: 0.7, triceps: 0.7 }, solo: true },
      `${!enClaude && /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? '<div class="aviso"><b>Primero agrégala a tu inicio</b><p class="chico">Toca Compartir y luego Agregar a inicio, y sigue desde el ícono. Lo que anotes aquí en Safari no pasa al ícono.</p></div>' : ""}${copiasNube.length ? `<div class="aviso"><b>Encontré una copia tuya</b>${copiasNube.slice(0, 3).map((c, i) => `<div class="fila" style="justify-content:space-between"><span class="chico">${esc(c.resumen)}, del ${esc(fecha(c.fecha))}</span><button class="btn" data-a="recuperar" data-i="${i}">Recuperar</button></div>`).join("")}</div>` : ""}
      <ul class="lineas"><li><b>Para cualquier nivel</b>Desde tu primer día hasta años de experiencia.</li><li><b>Con el equipo que tengas</b>Gym completo, barra y mancuernas, o tu casa.</li><li><b>Tus respuestas se quedan en este teléfono</b>No hay cuenta ni registro, y las puedes cambiar cuando quieras.</li></ul>`],
    figura: () => ["¿Cuál es tu género?", "Se usa para la figura en 3D y para calcular tus calorías. La rutina no cambia por esto.", fig("cuerpo", {}, true),
      `<div class="ops">${op("bGenero", "m", b.genero === "m", "Mujer", "Te muestro los ejercicios con una mujer.")}${op("bGenero", "h", b.genero === "h", "Hombre", "Te muestro los ejercicios con un hombre.")}${op("bGenero", "x", b.genero === "x", "Prefiero no decirlo", "Elige abajo la figura que más te guste.")}</div>
      <div class="campo"><span>Figura en 3D</span><div class="seg">${[["m", "Mujer"], ["h", "Hombre"]].map(([x, t]) => `<button data-a="bFigura" data-v="${x}" aria-pressed="${b.figura === x}">${t}</button>`).join("")}</div></div>`],
    medidas: () => ["Tus medidas", "Sirven para estimar tu comida. Puedes dejar vacío lo que no quieras poner.", null,
      `<div class="dos"><label class="campo"><span>Peso (${u})</span><input id="bP" data-in="b" data-c="peso" inputmode="decimal" autocomplete="off" value="${b.peso ?? ""}" placeholder="${u === "kg" ? "70" : "155"}"></label><div class="campo"><span>Unidad</span><div class="seg">${["kg", "lb"].map((x) => `<button data-a="bUnidad" data-v="${x}" aria-pressed="${u === x}">${x}</button>`).join("")}</div></div>
      <label class="campo"><span>Estatura (cm)</span><input id="bE" data-in="b" data-c="estatura" inputmode="numeric" autocomplete="off" value="${b.estatura ?? ""}" placeholder="168"></label><label class="campo"><span>Edad</span><input id="bA" data-in="b" data-c="edad" inputmode="numeric" autocomplete="off" value="${b.edad ?? ""}" placeholder="28"></label></div>
      <p class="tenue">La edad cambia el cálculo de calorías. Con menos de 18 no doy metas de comida y la rutina evita los pesos máximos.</p>`],
    nivel: () => ["¿Cuánta experiencia tienes?", "Cambia los ejercicios, las series y qué tan rápido sube el peso.", fig((NIVELES[(b.nivel || 1) - 1]).anim, zonasDe(M.todosEjercicios().find((e) => e.anim === NIVELES[(b.nivel || 1) - 1].anim))),
      `<div class="ops">${NIVELES.map((x) => op("bNivel", x.n, b.nivel === x.n, x.nombre, x.nota, x.mas)).join("")}</div>${b.nivel > 1 ? `<div class="campo"><span>¿Llevas más de un mes sin entrenar?</span><div class="seg">${[["1", "Sí"], ["", "No"]].map(([x, t]) => `<button data-a="bPausa" data-v="${x}" aria-pressed="${b.pausa === !!x}">${t}</button>`).join("")}</div>${b.pausa ? '<p class="tenue">Arrancas con cuatro semanas graduales.</p>' : ""}</div>` : ""}`],
    equipo: () => { const l = lugarDe(b.equipo || Object.keys(EQUIPOS)); return ["¿Con qué equipo cuentas?", "Solo te propongo ejercicios que puedas hacer ahí.", (() => { const a = { completo: "jalon", clasico: "remo-t", mancuernas: "press-mancuernas", cuerpo: "flexion" }[b.equipo ? l || "completo" : "completo"]; return fig(a, zonasDe(M.todosEjercicios().find((e) => e.anim === a))); })(),
      `<div class="ops">${LUGARES.map((x) => op("bLugar", x.id, !!b.equipo && l === x.id, x.nombre, x.nota)).join("")}</div><div class="campo"><span>O marca lo que hay</span><div class="chips env">${Object.entries(EQUIPOS).map(([x, t]) => `<button data-a="bEquipo" data-v="${x}" aria-pressed="${!!b.equipo && b.equipo.includes(x)}">${t}</button>`).join("")}</div></div>`]; },
    dias: () => { const n = (b.dias || []).length; return ["¿Qué días puedes ir?", n ? `${plural(n, "día", "días")} por semana` : "Toca los días. Los cambias cuando quieras.", fig("caminar", {}),
      `<div class="dsem">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-a="bDia" data-v="${d}" aria-pressed="${(b.dias || []).includes(d)}">${DIAS[d].slice(0, 3)}</button>`).join("")}</div>
      <div class="aviso"><p>${textoDias(n, b)}</p></div>`]; },
    meta: () => { const m = METAS.find((x) => x.id === b.meta) || METAS[0], no = !M.puedeBajar({ edad: b.edad, estatura: b.estatura }, pesoB(b)); return ["¿Qué quieres lograr?", "Toca cada una para ver qué significa.", fig(m.anim, m.zonas),
      `<div class="ops">${METAS.map((x) => op("bMeta", x.id, b.meta === x.id, x.nombre, x.id === "grasa" && no ? (b.edad && b.edad < 18 ? "Con menos de 18 no propongo bajar de peso. Mejor salud o ganar músculo." : "Con el peso y la estatura que pusiste no conviene bajar. Mejor salud o ganar músculo.") : x.nota, x.mas, x.id === "grasa" && no)).join("")}</div>`]; },
    enfoque: () => { const z = {}; b.enfoque.forEach((x) => { z[x] = 1; }); return ["¿Algo que quieras trabajar más?", "Toca el cuerpo o la lista. Hasta dos, o ninguno.", { anim: "cuerpo", zonas: z, solo: true, texto: "Toca un músculo o gira el cuerpo" },
      `<div class="chips env">${MOVIBLES.map((x) => `<button data-a="bEnfoque" data-m="${x}" aria-pressed="${b.enfoque.includes(x)}">${MUSCULOS[x]}</button>`).join("")}</div><p class="tenue">${b.enfoque.length ? "Le sumo series a eso sin descuidar lo demás." : "Si no eliges nada, el trabajo se reparte parejo."}</p>`]; },
    plan: () => vPlan(b),
  }[k](), [h, sub, esc3, cuerpo] = v;
  return `<div class="azul"><header class="prog">${b.paso > (b.editar ? 1 : 0) ? '<button data-a="bAtras" aria-label="Atrás">‹</button>' : "<span></span>"}<i><b style="width:${(b.paso / (PASOS.length - 1)) * 100}%"></b></i>${b.editar ? '<button data-a="bSalir">Salir</button>' : "<span></span>"}</header><header><div><h1>${h}</h1><p>${sub}</p></div></header>${esc3 ? escenario((k === "enfoque" ? "enfoque" : "ini") + (esc3.anim || ""), esc3) : '<div style="height:22px"></div>'}</div>
  <div class="cuerpo">${cuerpo}${k === "plan" ? "" : `<div class="pie"><button class="btn si" data-a="bSigue" ${lista ? "" : "disabled"}>${k === "hola" ? "Empezar" : k === "enfoque" ? "Ver mi plan" : "Seguir"}</button>${k === "hola" ? '<button class="liga" data-a="importar">Ya tengo un respaldo</button>' : ""}</div>`}</div>`;
}
function textoDias(n, b) {
  if (!n) return "Con dos o tres días ya se avanza. Empieza con los que sí vas a cumplir.";
  if (n === 7) return "Deja al menos un día libre: el músculo se recupera entre sesiones.";
  if (n === 1) return "Un día ayuda a mantenerte. Si después puedes sumar otro, vas a notar la diferencia.";
  if (n >= 5 && b.nivel === 1) return "Al empezar te propongo tres días de pesas y el resto suave. Más no es mejor al principio.";
  if (n === 6) return "Seis días es bastante. Funciona si duermes y comes bien.";
  return n <= 3 ? "Buena cantidad. Si puedes, deja un día libre entre uno y otro." : "Alcanza para pasar dos veces por semana por cada músculo.";
}
const diasPlan = (pl, abre) => pl.donde.map((d, i) => { const x = pl.dias[d]; return `<details ${i === abre ? "open" : ""}><summary><span><b>${DIAS[d]}</b><small>${esc(x.nombre)}</small></span><small>${plural(x.it.length, "ejercicio", "ejercicios")}</small></summary><p class="tenue">${esc(x.nota)}</p><ul class="lista">${x.it.map((it) => { const e = M.ejercicio(it.ex); return `<li class="${it.bi ? "bi" : ""}"><button class="ej" data-a="bEj" data-id="${esc(it.ex)}"><span class="mini">${mini(it.ex)}</span><span><h3>${esc(e.nombre)}</h3><small>${objetivo(it)}, ${esc(MUSCULOS[e.musculo])}</small></span></button></li>`; }).join("")}</ul></details>`; }).join("");
function vPlan(b) {
  const pl = planB(b), p = perfilB(b), w = pesoB(b), ex1 = M.ejercicio(animPlan && pl.donde.some((d) => pl.dias[d].it.some((i) => i.ex === animPlan)) ? animPlan : pl.dias[pl.donde[0]].it[0].ex), no = M.sinMetas(p, w), m = no ? null : M.metas(p, w)[0];
  return [esc(plantilla(pl.plantilla).nombre), `${plural(pl.donde.length, "día", "días")} por semana, sesiones de hasta ${pl.minutos} minutos`, { anim: ex1.anim, zonas: zonasDe(ex1), baja: true },
    `<section><h2>Por qué este plan</h2><ul class="lineas">${pl.porque.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>
    <section><h2>Tu semana</h2><div class="dias">${diasPlan(pl, 0)}</div><div class="fila"><button class="btn ancho" data-a="bOtra">Otros ejercicios</button><button class="btn ancho" data-a="catalogo">Elegir otra rutina</button></div></section>
    <section><h2>Tu comida</h2>${m ? `<button class="op" data-a="bComida" aria-pressed="${b.comida}"><b>${fmt(m.kcal)} kcal y ${m.p} g de proteína</b><span>${m.nota} Es una estimación para empezar.</span><span class="mas">${b.comida ? "Se guarda como tu meta y ajusto las porciones de los menús." : "Toca para usarla como tu meta."}</span></button>` : `<p class="tenue">${no === "datos" ? "No doy una meta porque faltan datos. Puedes ponerla después en Dieta." : SINMETA[no]}</p>`}</section>
    <p class="tenue">Es una guía general. Si tienes una lesión, un embarazo o una enfermedad, revisa el plan con un profesional antes de empezar.</p>
    <div class="pie"><button class="btn si" data-a="bListo" data-v="1">${b.editar ? "Usar este plan" : "Empezar con este plan"}</button>${b.editar ? '<button class="liga" data-a="bListo" data-v="">Guardar mis respuestas y seguir con mi rutina</button>' : ""}</div>`];
}

// --- Rutinas más usadas ----------------------------------------------------------------
let filtroCat = "", catId = "", catN = 0;
const perfilUso = () => (E().borrador ? perfilB(E().borrador) : { ...E().perfil, nivel: E().perfil.nivel || 2, meta: E().perfil.meta || "musculo" });
const PARA = { mujer: "Popular entre mujeres", hombre: "Popular entre hombres" };
const vCatalogo = () => { const p = perfilUso(), rec = recomendar({ ...p, dias: p.dias || repartoDe(3) }); return `<div class="cuerpo">${titulo("Rutinas más usadas", "Las adapto a tu nivel y a tu equipo.")}<div class="chips">${[["", "Todas"], ["mujer", "Mujeres"], ["hombre", "Hombres"], ["casa", "Sin gym"]].map(([k, t]) => `<button data-a="catFiltro" data-v="${k}" aria-pressed="${filtroCat === k}">${t}</button>`).join("")}</div>
  ${filtroCat === "mujer" || filtroCat === "hombre" ? '<p class="tenue">Es quién suele elegirlas. Cualquiera puede usar la que quiera.</p>' : ""}
  <div class="ops">${PLANTILLAS.filter((t) => !filtroCat || (filtroCat === "casa" ? ["mancuernas", "casa"].includes(t.id) : t.para === filtroCat || t.para === "todos")).sort((x, y) => (y.id === rec) - (x.id === rec) || (filtroCat ? (y.para === filtroCat) - (x.para === filtroCat) : 0)).map((t) => `<button class="op" data-a="catVer" data-v="${t.id}"><b>${t.nombre}</b><span>${t.texto}</span><span class="etis">${t.id === rec && !filtroCat ? '<i class="eti s">Va contigo</i>' : ""}<i class="eti">${diasTxt(t)}</i>${t.nivel > 1 ? `<i class="eti">Desde ${NIVELES[t.nivel - 1].nombre.toLowerCase()}</i>` : ""}${PARA[t.para] ? `<i class="eti">${PARA[t.para]}</i>` : ""}</span></button>`).join("")}</div></div>`; };
const diasTxt = (t) => { const d = Object.keys(t.dias); return (d.length === 1 ? d[0] : d.slice(0, -1).join(", ") + " o " + d.at(-1)) + " días"; };
const planCat = () => armar({ ...perfilUso(), dias: diasCat() }, catId);
const diasCat = () => { const d = perfilUso().dias; return d && d.length === catN ? d : repartoDe(catN); };
const vCat = () => { const t = plantilla(catId), pl = planCat(), p = perfilUso(), faltan = (t.pide || []).filter((x) => !equipoDe(p).includes(x)); return `<div class="cuerpo">${titulo(t.nombre, t.texto)}
  ${(p.nivel || 1) < t.nivel ? `<div class="aviso"><b>Pide algo de experiencia</b><p class="chico">Conviene desde ${NIVELES[t.nivel - 1].nombre.toLowerCase()}. Si vas empezando, unos meses de cuerpo completo te preparan mejor.</p></div>` : ""}${faltan.length ? `<div class="aviso"><b>Pide ${faltan.map((x) => EQUIPOS[x].toLowerCase()).join(" y ")}</b><p class="chico">Con lo que marcaste te pongo los ejercicios más cercanos.</p></div>` : ""}
  ${Object.keys(t.dias).length > 1 ? `<div class="campo"><span>Días por semana</span><div class="seg">${Object.keys(t.dias).map((n) => `<button data-a="catDias" data-v="${n}" aria-pressed="${catN === +n}">${n}</button>`).join("")}</div></div>` : ""}
  <div class="dias">${diasPlan(pl, 0)}</div><p class="tenue">Sesiones de hasta ${pl.minutos} minutos.</p><button class="btn si" data-a="catUsa">Usar esta rutina</button><button class="btn ancho" data-a="catalogo">Ver las demás</button></div>`; };

// --- Guía --------------------------------------------------------------------------------
let calPeso = "", calReps = "";
const calenta = () => { const w = num(calPeso), u = E().ajustes.unidad, paso = u === "lb" ? 5 : 2.5, x = (f) => fmt(Math.max(0, Math.round((w * f) / paso) * paso), 1); return w ? `<ul class="regs">${[[0.4, 10], [0.6, 6], [0.8, 3]].map(([f, n], i) => `<li><div class="r"><span>Calentamiento ${i + 1}</span><b>${x(f)} ${u} × ${n}</b></div></li>`).join("")}</ul>` : '<p class="tenue">Escribe el peso que vas a usar y te digo cómo llegar a él.</p>'; };
const maximo = () => { const w = num(calPeso), r = num(calReps), u = E().ajustes.unidad; if (!w || !r) return '<p class="tenue">Agrega cuántas repeticiones hiciste con ese peso y te doy una idea de qué usar en otras.</p>'; if (r > 15) return '<p class="tenue">Con más de 15 repeticiones la estimación ya no sirve. Usa una serie más pesada.</p>'; const m = w * (1 + Math.min(r, 12) / 30), p = u === "lb" ? 5 : 2.5; return `<ul class="regs">${[5, 8, 12, 15].map((n) => `<li><div class="r"><span>Para ${n} repeticiones</span><b>cerca de ${fmt(Math.floor(m / (1 + n / 30) / p) * p, 1)} ${u}</b></div></li>`).join("")}</ul><p class="tenue">Es una estimación. No hace falta probar tu máximo.</p>`; };
const vGuia = () => `<div class="cuerpo">${titulo("Guía", "Consejos cortos, para cualquier nivel.")}
  <button class="btn ancho" data-a="explorar">Explorar los ejercicios en 3D</button>
  <section><h2>¿Qué peso uso?</h2><div class="dos"><label class="campo"><span>Peso (${E().ajustes.unidad})</span><input id="gP" data-in="cal" data-c="p" inputmode="decimal" autocomplete="off" value="${esc(calPeso)}" placeholder="60"></label><label class="campo"><span>Repeticiones</span><input id="gR" data-in="cal" data-c="r" inputmode="numeric" autocomplete="off" value="${esc(calReps)}" placeholder="8"></label></div><div id="calC" class="cal">${calenta()}</div><div id="calM" class="cal">${maximo()}</div></section>
  <div class="dias">${TEMAS.map((t) => `<details><summary><span><b>${t.titulo}</b></span></summary><ul class="lineas">${t.puntos.map(([a, x]) => `<li><b>${a}</b>${x}</li>`).join("")}</ul></details>`).join("")}<details><summary><span><b>Qué significa cada meta</b></span></summary><ul class="lineas">${METAS.map((x) => `<li><b>${x.nombre}</b>${x.mas}</li>`).join("")}</ul></details><details><summary><span><b>Palabras del gym</b></span></summary><ul class="lineas">${GLOSARIO.map(([a, x]) => `<li><b>${a}</b>${x}</li>`).join("")}</ul></details></div>
  <p class="tenue">Es información general y no reemplaza a un médico, un nutriólogo ni un entrenador que te vea en persona.</p></div>`;
const vCambia = () => { const a = E().activa, it = a && a.items[a.i]; if (!it) return ""; const l = listaParecidos(it.ex, "ponHoy"); return `<div class="cuerpo">${titulo("Cambiar solo por hoy", "Tu rutina se queda igual.")}${l || '<p class="tenue">No tengo uno parecido con tu equipo.</p>'}<button class="btn ancho" data-a="buscaHoy">Buscar otro en la lista</button></div>`; };

const COL = { kg: { 25: "#cf1230", 20: "#1f50d8", 15: "#d99400", 10: "#0a7a47", 5: "#5b6a94", 2.5: "#27324f", 1.25: "#8c99bf" }, lb: { 45: "#1f50d8", 35: "#d99400", 25: "#0a7a47", 10: "#5b6a94", 5: "#27324f", 2.5: "#8c99bf" } };
function vBarra(it) {
  const u = E().ajustes.unidad, s = it.series.find((x) => !x.ok) || it.series.at(-1), w = s && s.w, { out, sobra } = M.discos(w || 0, E().ajustes.barra, u), max = M.DISCOS[u][0];
  return `<section id="barra"><div class="barra" role="img" aria-label="Discos por lado: ${out.join(", ") || "ninguno"}"><span class="eje a"></span><span class="tope"></span>${out.map((d) => `<span class="disco" style="width:${d >= 10 ? 23 : 18}px;height:${28 + 34 * Math.sqrt(d / max)}px;background:${COL[u][d]}">${d >= 10 ? d : ""}</span>`).join("")}<span class="eje b"></span></div><p class="tenue">${out.length ? `Por lado: ${out.join(" + ")} ${u}, con barra de ${fmt(E().ajustes.barra, 1)}.${sobra ? ` Faltan ${fmt(sobra, 2)} por lado.` : ""}` : `Escribe el peso total y aquí ves qué discos poner. La barra cuenta como ${fmt(E().ajustes.barra, 1)} ${u}.`}</p></section>`;
}
function vEntrena() {
  const a = E().activa, it = a.items[a.i]; if (!it) { a.i = 0; if (!a.items.length) return `<div class="cuerpo"><div class="vacio">Este entrenamiento no tiene ejercicios.</div><button class="btn" data-a="descartar">Salir</button></div>`; return vEntrena(); }
  const ex = M.ejercicio(it.ex), u = E().ajustes.unidad, sug = M.sugerencia(it), ult = M.ultima(it.ex), par = it.bi ? a.items[a.i + 1] : a.items[a.i - 1] && a.items[a.i - 1].bi ? a.items[a.i - 1] : null;
  const hechas = a.items.reduce((s, x) => s + x.series.filter((q) => q.ok).length, 0), tot = a.items.reduce((s, x) => s + x.series.length, 0), uMed = ex.medida === "seg" ? "segundos" : ex.medida === "min" ? "minutos" : "reps";
  return `<div class="azul"><header><div><h1>${esc(ex.nombre)}</h1><p>${objetivo(it)}${par ? `. Biserie con ${esc(M.ejercicio(par.ex).nombre.toLowerCase())}` : ""}</p></div></header>
  ${escenario("ent" + ex.id, { anim: ex.anim, zonas: zonasDe(ex), baja: true, como: ex.id })}
  <div class="tira">${a.items.map((x, i) => `<button data-a="ir" data-i="${i}" aria-pressed="${i === a.i}" aria-label="${esc(M.ejercicio(x.ex).nombre)}" class="${x.series.every((s) => s.ok) ? "lis" : ""}">${mini(x.ex)}</button>`).join("")}</div></div>
  <div class="cuerpo"><section>${sug || ult ? `<p class="${sug && sug.sube ? "" : "tenue"}">${ult ? `Última vez: ${ult.series.map((s) => (s.w ? `${fmt(M.aUnidad(s.w, s.u), 1)}×${s.r}` : s.r)).join(", ")}. ` : ""}${sug ? `<b>${esc(sug.texto)}</b>` : ""}</p>` : `<p class="tenue">Primera vez con este ejercicio. ${M.regreso() ? "Elige un peso que se sienta ligero." : "Elige un peso que controles bien."}</p>`}
  <div class="series">${it.series.map((s, k) => `<div class="serie ${s.ok ? "hecha" : ""}">${campoPaso(k, "w", s.w == null ? "" : s.w, u, "Peso")}${campoPaso(k, "r", s.r, uMed, "Repeticiones")}<button class="ok" data-a="ok" data-k="${k}" aria-pressed="${s.ok}" aria-label="Serie ${k + 1}, ${s.ok ? "hecha" : "marcar como hecha"}">${s.ok ? '<svg class="ic" viewBox="0 0 24 24"><path stroke-width="3.2" d="M5 12.500l4.500 4.500L19 7"/></svg>' : k + 1}</button></div>`).join("")}</div>
  <div class="fila"><button class="liga" data-a="masSerie">Agregar serie</button>${it.series.length > 1 ? '<button class="liga" data-a="menosSerie">Quitar la última</button>' : ""}</div>${it.series.some((q) => q.ok) ? "" : '<button class="liga" data-a="cambiaHoy" style="justify-self:start">¿Está ocupado o no lo tienes? Cámbialo</button>'}</section>
  ${ex.equipo === "barra" ? vBarra(it) : ""}
  <label class="campo"><span>Nota de este ejercicio</span><input id="nota" data-in="nota" value="${esc(it.nota)}" placeholder="Altura del asiento, molestias, lo que quieras recordar" maxlength="200"></label>
  <div class="fila"><button class="btn ancho" data-a="ir" data-i="${a.i - 1}" ${a.i ? "" : "disabled style='opacity:.4'"}>Anterior</button><button class="btn ancho" data-a="ir" data-i="${a.i + 1}" ${a.i < a.items.length - 1 ? "" : "disabled style='opacity:.4'"}>Siguiente</button></div>
  <button class="btn ${hechas === tot ? "si" : "ancho"}" data-a="terminar">Terminar entrenamiento (${hechas} de ${tot} series)</button><button class="liga" data-a="descartar" style="color:var(--rojo)">Descartar</button></div>`;
}
const campoPaso = (k, c, v, u, et) => `<div class="paso"><button data-a="paso" data-k="${k}" data-c="${c}" data-s="-1" aria-label="${et}: menos">−</button><label><input id="s${k}${c}" data-in="serie" data-k="${k}" data-c="${c}" type="text" inputmode="decimal" autocomplete="off" value="${esc(v)}" placeholder="0" aria-label="${et}, serie ${k + 1}"><span>${u}</span></label><button data-a="paso" data-k="${k}" data-c="${c}" data-s="1" aria-label="${et}: más">+</button></div>`;

// --- Descanso ----------------------------------------------------------------------
let desc = null, audio = null, bloqueo = null;
function descansa(seg) { desc = { fin: Date.now() + seg * 1000, tot: seg }; pintaDesc(); }
function pintaDesc() {
  const c = $("#descanso"); if (!desc || !E() || !E().activa) { c.hidden = true; desc = null; return; }
  const q = Math.ceil((desc.fin - Date.now()) / 1000);
  if (c.hidden || !c.firstChild) { c.innerHTML = '<span><b></b><span class="chico" style="display:block;opacity:.8">Descanso</span></span><button data-a="mas30">+30 s</button><button data-a="saltar">Saltar</button><i class="lin"></i>'; c.hidden = false; }
  if (q <= 0) { desc = null; c.hidden = true; suena(); aviso("Listo, va la siguiente serie"); return; }
  $("b", c).textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`; $(".lin", c).style.transform = `scaleX(${Math.min(1, q / desc.tot)})`;
}
setInterval(pintaDesc, 250);
function preparaAudio() { if (!E().ajustes.sonido) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) { audio = null; } }
function suena() { if (!audio || !E().ajustes.sonido) return; try { [0, 0.22, 0.44].forEach((d, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = i === 2 ? 990 : 740; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2); }); } catch (e) { /* sin audio */ } if (navigator.vibrate) navigator.vibrate([120, 60, 120]); }
async function pantalla(on) { try { if (on && !bloqueo && navigator.wakeLock) { bloqueo = await navigator.wakeLock.request("screen"); bloqueo.addEventListener("release", () => { bloqueo = null; }); } else if (!on && bloqueo) { await bloqueo.release(); bloqueo = null; } } catch (e) { bloqueo = null; } }

// --- Rutina ------------------------------------------------------------------------
function vRutina() {
  const r = M.rutinaActual(), d = r.dias[diaR];
  return `<div class="azul"><header><div><h1>Rutina</h1><p>${esc(d.nombre)}</p></div><button class="btn" data-a="rutinas">Mis rutinas</button></header>${semana(diaR, "diaR", (x) => (r.dias[x].items.length ? "si" : ""))}<div style="height:16px"></div></div>
  <div class="cuerpo">${E().rutinas.length > 1 ? `<div class="seg" style="${E().rutinas.length > 3 ? "grid-auto-flow:row" : ""}">${E().rutinas.map((x) => `<button data-a="usaRutina" data-id="${esc(x.id)}" aria-pressed="${x.id === r.id}">${esc(x.nombre)}</button>`).join("")}</div>` : ""}
  <section><label class="campo"><span>Nombre del ${DIAS[diaR].toLowerCase()}</span><input id="nomDia" data-in="nomDia" value="${esc(d.nombre)}" maxlength="50"></label>${d.nota ? `<p class="tenue">${esc(d.nota)}</p>` : ""}</section>
  ${d.items.length ? `<ul class="lista">${d.items.map((x, i) => filaEj(x, i, "editaItem", `<span class="num">${i + 1}</span>`)).join("")}</ul>` : '<div class="vacio">Este día está libre. Agrega un ejercicio para convertirlo en día de entrenamiento.</div>'}
  <button class="btn ancho" data-a="agregarEj">Agregar ejercicio</button><button class="btn ancho" data-a="catalogo">Ver las rutinas más usadas</button>
  ${d.items.some((x) => x.origen === "c") ? '<p class="tenue">Los marcados “Por confirmar” dependen de las máquinas de tu gym. Tócalos para cambiarlos o confirmarlos.</p>' : ""}
  ${r.regreso ? `<section><h2>Arranque gradual</h2><p class="tenue">Al empezar una rutina, los tendones y las articulaciones se adaptan más lento que la fuerza. Por eso subes por semanas:</p><ul class="regs">${(r.regreso === "nuevo" ? PRINCIPIO : REGRESO).map((x, i) => `<li><div class="r"><span><b>Semana ${i + 1}</b><small>${x.texto}</small></span></div></li>`).join("")}</ul><p class="tenue">Después, cuando llegues al tope de repeticiones en todas las series, la app te dice cuánto subir. Si algo duele de forma aguda, para y consúltalo.</p></section>` : ""}</div>`;
}
let itSel = 0;
const listaParecidos = (id, a) => { const l = parecidos(id, E().perfil); return l.length ? `<section style="display:grid;gap:8px"><h3>Cámbialo por uno parecido</h3><ul class="lista">${l.map((e) => `<li><button class="ej" data-a="${a}" data-id="${esc(e.id)}"><span class="mini">${mini(e.id)}</span><span><h3>${esc(e.nombre)}</h3><small>${pideTxt(e)}</small></span></button></li>`).join("")}</ul></section>` : ""; };
const pideTxt = (e) => (e.pide && e.pide.length ? "Con " + e.pide.map((x) => ({ maquina: "máquina", polea: "polea", barra: "barra", mancuerna: "mancuernas", banco: "banco", colgar: "barra fija o paralelas" })[x]).join(" y ") : ({ cuerda: "Con una cuerda", "remo-mochila": "Con una mochila", "curl-mochila": "Con una mochila" })[e.id] || "Sin equipo");
const vItem = () => { const it = M.rutinaActual().dias[diaR].items[itSel]; if (!it) return ""; const e = M.ejercicio(it.ex), n = M.rutinaActual().dias[diaR].items.length;
  return `<div class="cuerpo">${titulo(esc(e.nombre), esc(MUSCULOS[e.musculo]))}
  ${it.origen === "c" ? `<div class="aviso"><b>¿Es esta la máquina?</b><p class="chico">${esc(PISTA[it.ex] || "Si no es, cámbiala por la correcta.")}</p><div class="fila"><button class="btn" data-a="confirmaEj">Sí, es esta</button><button class="btn" data-a="cambiaEj">Elegir otra</button></div></div>` : ""}
  <div class="dos"><label class="campo"><span>Series</span><input id="itS" data-in="it" data-c="series" inputmode="numeric" value="${it.series}"></label><label class="campo"><span>${e.medida === "seg" ? "Segundos" : e.medida === "min" ? "Minutos" : "Repeticiones"}</span><input id="itR" data-in="it" data-c="reps" value="${esc(it.reps)}" placeholder="8-12" maxlength="9"></label><label class="campo"><span>Descanso (segundos)</span><input id="itD" data-in="it" data-c="descanso" inputmode="numeric" value="${it.descanso}"></label>${itSel < n - 1 ? `<label class="campo"><span>Biserie con el siguiente</span><select id="itB" data-in="it" data-c="bi"><option value="">No</option><option value="1" ${it.bi ? "selected" : ""}>Sí</option></select></label>` : ""}</div>
  <div class="fila"><button class="btn ancho" data-a="mover" data-s="-1" ${itSel ? "" : "disabled style='opacity:.4'"}>Subir</button><button class="btn ancho" data-a="mover" data-s="1" ${itSel < n - 1 ? "" : "disabled style='opacity:.4'"}>Bajar</button></div>
  <button class="btn ancho" data-a="comoHacer" data-id="${esc(e.id)}">Ver cómo se hace</button>${listaParecidos(e.id, "ponParecido")}<button class="btn ancho" data-a="cambiaEj">${parecidos(e.id, E().perfil).length ? "Buscar otro en la lista" : "Cambiar por otro ejercicio"}</button><button class="btn ancho mal" data-a="quitaEj">Quitar de este día</button></div>`; };
const PISTA = { contractora: "En la contractora cierras los brazos al frente. Si en la tuya empujas hacia adelante, es el press de pecho en máquina.", "pulover-polea": "En el pulóver en polea bajas la barra con los brazos rectos. Si en la tuya jalas hacia el abdomen, es el remo sentado en polea." };
const vRutinas = () => `<div class="cuerpo">${titulo("Tus rutinas")}<ul class="regs">${E().rutinas.map((r) => `<li><div class="r"><span><b>${esc(r.nombre)}</b><small>${plural(r.dias.filter((d) => d.items.length).length, "día", "días")} por semana${r.id === E().rutina ? ", en uso" : ""}</small></span><span style="white-space:nowrap"><button class="liga" style="width:auto;min-height:44px;display:inline;padding:0 10px" data-a="renombra" data-id="${esc(r.id)}">Nombre</button>${E().rutinas.length > 1 ? `<button class="liga" style="width:auto;min-height:44px;display:inline;color:var(--rojo)" data-a="borraRutina" data-id="${esc(r.id)}">Borrar</button>` : ""}</span></div></li>`).join("")}</ul><button class="btn ancho" data-a="catalogo">Agregar una de las más usadas</button><button class="btn ancho" data-a="perfilar">Pedir una a mi medida</button><button class="btn ancho" data-a="duplica">Duplicar la que uso</button><button class="btn ancho" data-a="rutinaVacia">Crear una vacía</button></div>`;
const vNombre = (t, v, a) => () => `<form class="cuerpo" data-f="${a}">${titulo(t)}<label class="campo"><span>Nombre</span><input id="nombre" name="nombre" value="${esc(v)}" required maxlength="50"></label><button class="btn si">Guardar</button></form>`;

// Biblioteca: se filtra tocando el músculo en el cuerpo
const listaEj = () => { const q = filtro.q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); const l = M.todosEjercicios().filter((e) => (!filtro.eq || tengo(e, E().perfil)) && (!filtro.cl || e.clasico) && (!filtro.m || e.musculo === filtro.m || e.otros.includes(filtro.m)) && (!q || e.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q))).sort((a, b) => (b.musculo === filtro.m) - (a.musculo === filtro.m)); return l.length ? l.map((e) => `<li><button class="ej" data-a="eligeEj" data-id="${esc(e.id)}"><span class="mini">${mini(e.id)}</span><span><h3>${esc(e.nombre)}</h3><small>${esc(MUSCULOS[e.musculo])}. ${pideTxt(e)}</small></span></button></li>`).join("") : '<li class="vacio">No hay ejercicios así. Puedes crear el tuyo abajo.</li>'; };
let alElegir = null;
const vBiblio = () => `<div class="azul"><header><h2>${alElegir ? "Elige un ejercicio" : "Ejercicios"}</h2><button class="cierra" data-a="cierra" aria-label="Cerrar">${ic("x")}</button></header>${escenario("biblio", { anim: "cuerpo", zonas: filtro.m ? { [filtro.m]: 1 } : {}, baja: true, solo: true, texto: "Toca un músculo o gira el cuerpo" })}</div><div class="cuerpo"><div class="chips"><button data-a="filtra" data-m="" aria-pressed="${!filtro.m}">Todos</button>${Object.entries(MUSCULOS).map(([k, v]) => `<button data-a="filtra" data-m="${k}" aria-pressed="${filtro.m === k}">${v}</button>`).join("")}</div><div class="chips"><button data-a="filtraEq" aria-pressed="${filtro.eq}">Con mi equipo</button><button data-a="filtraCl" aria-pressed="${filtro.cl}">Clásicos</button></div><label class="campo"><span>Buscar por nombre</span><input id="buscaEj" data-in="buscaEj" type="search" value="${esc(filtro.q)}" placeholder="Remo, curl, prensa" autocomplete="off"></label><ul class="lista" id="listaEj">${listaEj()}</ul>${alElegir ? '<button class="btn ancho" data-a="creaEj">Crear un ejercicio mío</button>' : ""}</div>`;
function tocaCuerpo(e) { const c = lienzo.parentElement; if (!c || !c.dataset.solo) return; const r = lienzo.getBoundingClientRect(), k = lienzo.width / r.width, m = motor.tocar((e.clientX - r.left) * k, (e.clientY - r.top) * k, lienzo.width, lienzo.height, 0); pinta(); if (!m) return; if (c.dataset.clave.startsWith("enfoque")) { if (MOVIBLES.includes(m)) A.bEnfoque({ m }); } else if (c.dataset.clave === "biblio") { filtro.m = filtro.m === m ? "" : m; rehoja(); } else if (c.dataset.clave === "mapa") { const n = seriesMusculo()[m] || 0; aviso(`${MUSCULOS[m]}: ${plural(Math.round(n * 10) / 10, "serie", "series")} en 7 días`); } }
const vCrea = () => `<form class="cuerpo" data-f="creaEj">${titulo("Ejercicio nuevo")}<label class="campo"><span>Nombre</span><input id="cNom" name="nombre" required maxlength="60"></label><label class="campo"><span>Músculo principal</span><select id="cMus" name="musculo">${Object.entries(MUSCULOS).map(([k, v]) => `<option value="${k}" ${k === filtro.m ? "selected" : ""}>${v}</option>`).join("")}</select></label><label class="campo"><span>Animación que más se parece</span><select id="cAni" name="base">${M.todosEjercicios().filter((e) => e.pasos.length).map((e) => `<option value="${e.id}">${esc(e.nombre)}</option>`).join("")}</select></label><label class="campo"><span>Se mide en</span><select id="cMed" name="medida"><option value="reps">Peso y repeticiones</option><option value="seg">Segundos</option><option value="min">Minutos</option></select></label><button class="btn si">Crear ejercicio</button></form>`;
let exVer = null, volver = null;
const vComo = () => { const e = M.ejercicio(exVer), u = M.ultima(e.id), pr = M.mejor(e.id);
  return `<div class="azul"><header><div><h2>${esc(e.nombre)}</h2><p>${esc([MUSCULOS[e.musculo], ...e.otros.map((o) => MUSCULOS[o])].join(", "))}</p></div><button class="cierra" data-a="cierra" aria-label="Cerrar">${ic("x")}</button></header>${escenario("como" + e.id, { anim: e.anim, zonas: zonasDe(e) })}</div><div class="cuerpo">${e.pasos.length ? `<ol class="pasos">${e.pasos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>` : ""}<p class="tenue">En amarillo fuerte, el músculo principal${e.otros.length ? "; más tenue, los que ayudan" : ""}. ${pideTxt(e)}.</p>${e.error ? `<div class="aviso"><b>Error común</b><p class="chico">${esc(e.error)}</p></div>` : ""}${e.facil || e.dificil ? `<div class="fila">${[["facil", "Más fácil"], ["dificil", "Más difícil"]].filter(([k]) => e[k]).map(([k, t]) => `<button class="btn ancho otra" data-a="otroEj" data-id="${e[k]}"><small>${t}</small>${esc(M.ejercicio(e[k]).nombre)}</button>`).join("")}</div>` : ""}${u ? `<div class="aviso"><b>Última vez, ${fecha(u.fecha)}</b><p>${u.series.map((s) => `${verPeso(s.w, s.u)} × ${s.r}`).join(", ")}</p>${pr ? `<p class="chico">Tu mejor máximo estimado: ${fmt(M.aUnidad(pr, "kg"), 1)} ${E().ajustes.unidad} a una repetición.</p>` : ""}</div>` : ""}${volver ? '<button class="btn ancho" data-a="volver">Volver</button>' : ""}</div>`; };

// --- Progreso ----------------------------------------------------------------------
function seriesMusculo() { const d = M.sumaDias(M.hoyISO(), -6), o = {}; for (const s of E().sesiones) if (s.fecha >= d) for (const i of s.items) { const e = M.ejercicio(i.ex); o[e.musculo] = (o[e.musculo] || 0) + i.series.length; e.otros.forEach((m) => { o[m] = (o[m] || 0) + i.series.length / 2; }); } return o; }
function grafica(pts, u) { // pts: [{f, v}]
  const W = 340, H = 168, l = 12, r = 46, a = 26, b = 26, vs = pts.map((p) => p.v); let mn = Math.min(...vs), mx = Math.max(...vs); if (mx - mn < 2) { mn -= 1; mx += 1; }
  const x = (i) => (pts.length === 1 ? W / 2 : l + (i * (W - l - r)) / (pts.length - 1)), y = (v) => a + (1 - (v - mn) / (mx - mn)) * (H - a - b), f = pts.at(-1);
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${fmt(pts[0].v, 1)} a ${fmt(f.v, 1)} ${u}"><line class="g" x1="0" x2="${W}" y1="${H - b}" y2="${H - b}"/><path class="l" d="M${pts.map((p, i) => `${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join("L")}"/>${pts.length < 25 ? pts.map((p, i) => `<circle class="p" cx="${x(i)}" cy="${y(p.v)}" r="3"/>`).join("") : ""}<circle class="u" cx="${x(pts.length - 1)}" cy="${y(f.v)}" r="6"/><text class="val" x="${Math.min(W - 4, x(pts.length - 1) + 20)}" y="${y(f.v) - 11}" text-anchor="end">${fmt(f.v, 1)} ${u}</text><text x="${pts.length === 1 ? W / 2 : 0}" y="${H - 7}" ${pts.length === 1 ? 'text-anchor="middle"' : ""}>${fecha(pts[0].f)}</text>${pts.length > 1 ? `<text x="${W}" y="${H - 7}" text-anchor="end">${fecha(f.f)}</text>` : ""}</svg>`;
}
function vProgreso() {
  const ss = E().sesiones, u = E().ajustes.unidad, sm = seriesMusculo(), hoy = M.hoyISO(), lu = lunes(hoy), est = ss.filter((s) => s.fecha >= lu), zon = {};
  for (const k in ZONAS) if (sm[k]) zon[k] = Math.min(1, 0.3 + sm[k] / 14);
  const conPeso = [...new Set(ss.flatMap((s) => s.items.filter((i) => i.series.some((x) => x.w > 0)).map((i) => i.ex)))]; if (!conPeso.includes(exProg)) exProg = conPeso[0] || null;
  const serie = exProg ? ss.map((s) => { const i = s.items.find((q) => q.ex === exProg); return i ? { f: s.fecha, v: Math.max(...i.series.map((q) => M.aUnidad(q.w, q.u) || 0)) } : null; }).filter((p) => p && p.v > 0).slice(-30) : [];
  let racha = 0; for (let w = lu; ; w = M.sumaDias(w, -7)) { const n = ss.some((s) => s.fecha >= w && s.fecha < M.sumaDias(w, 7)); if (n) racha++; else if (w !== lu) break; if (racha > 520) break; }
  const cu = E().cuerpo.map((c) => ({ f: c.fecha, v: M.aUnidad(c.w, c.u) })).slice(-40), mus = Object.entries(sm).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  return `<div class="azul"><header><div><h1>Progreso</h1><p>${ss.length ? "Músculos trabajados en los últimos 7 días" : "Aquí se pinta lo que vas trabajando"}</p></div></header>${escenario("mapa", { anim: "cuerpo", zonas: zon, solo: true, texto: "Toca un músculo o gira el cuerpo" })}</div>
  <div class="cuerpo"><dl class="cifras"><div><dt>Esta semana</dt><dd>${est.length} de ${M.rutinaActual().dias.filter((d) => d.items.length).length}</dd></div><div><dt>Semanas seguidas</dt><dd>${racha}</dd></div><div><dt>Total</dt><dd>${fmt(ss.length)}</dd></div></dl>
  ${mus.length ? `<section><h2>Series por músculo</h2>${mus.map(([k, n]) => `<div class="medida"><div class="fila"><span>${MUSCULOS[k]}</span><b>${fmt(n, 1)}</b></div><div class="tubo"><i style="width:${Math.min(100, (n / 20) * 100)}%"></i></div></div>`).join("")}<p class="tenue">La barra se llena en 20. Entre 10 y 20 series por semana es un rango común para ganar músculo; al empezar es normal estar abajo.</p></section>` : ""}
  <section><h2>Peso por ejercicio</h2>${conPeso.length ? `<label class="campo"><span>Ejercicio</span><select id="exProg" data-in="exProg">${conPeso.map((x) => `<option value="${esc(x)}" ${x === exProg ? "selected" : ""}>${esc(M.ejercicio(x).nombre)}</option>`).join("")}</select></label>${grafica(serie, u)}` : '<div class="vacio">Termina tu primer entrenamiento con peso y aquí verás cómo sube.</div>'}</section>
  <section><div class="fila"><h2>Peso corporal</h2><button class="btn" data-a="pesarme">Anotar peso</button></div>${cu.length ? grafica(cu, u) + `<button class="liga" data-a="pesos">Ver registros</button>` : '<div class="vacio">Anótalo una vez por semana, a la misma hora, para ver la tendencia.</div>'}</section>
  <section><h2>Entrenamientos</h2>${ss.length ? `<ul class="regs">${ss.slice(-40).reverse().map((s) => `<li><button data-a="verSesion" data-id="${esc(s.id)}"><span><b>${esc(s.nombre)}</b><small>${fecha(s.fecha)}, ${plural(s.items.reduce((t, i) => t + i.series.length, 0), "serie", "series")}</small></span>${s.records && s.records.length ? '<span class="eti s">Récord</span>' : ""}</button></li>`).join("")}</ul>` : '<div class="vacio">Todavía no hay entrenamientos guardados.</div>'}</section></div>`;
}
let sesVer = null, sesFin = false;
const vSesion = () => { const s = E().sesiones.find((x) => x.id === sesVer); if (!s) return ""; const u = E().ajustes.unidad;
  return `<div class="cuerpo">${titulo(sesFin ? "Entrenamiento guardado" : esc(s.nombre), `${sesFin ? esc(s.nombre) + ", " : ""}${fecha(s.fecha)}`)}<dl class="cifras"><div><dt>Minutos</dt><dd>${Math.max(1, Math.round((s.fin - s.ini) / 60000))}</dd></div><div><dt>Series</dt><dd>${s.items.reduce((t, i) => t + i.series.length, 0)}</dd></div><div><dt>${u} movidos</dt><dd>${fmt(M.volumen(s))}</dd></div></dl>${s.records && s.records.length ? `<div class="aviso"><b>${s.records.length === 1 ? "Récord nuevo" : "Récords nuevos"}</b><p>${s.records.map((r) => esc(M.ejercicio(r).nombre)).join(", ")}</p></div>` : ""}${sesFin ? '<p class="tenue">Marca cómo se sintió cada uno y ajusto el peso que te sugiero la próxima vez.</p>' : ""}<ul class="regs">${s.items.map((i) => { const m = M.ejercicio(i.ex).medida; return `<li><div class="r"><span><b>${esc(M.ejercicio(i.ex).nombre)}</b><small>${i.series.map((x) => (m !== "reps" ? `${x.r} ${m}` : `${verPeso(x.w, x.u)} × ${x.r}`)).join(", ")}</small>${i.nota ? `<small>${esc(i.nota)}</small>` : ""}${m === "reps" && (sesFin || i.sens) ? `<span class="sens" role="group" aria-label="Cómo se sintió ${esc(M.ejercicio(i.ex).nombre)}">${[["f", "Fácil"], ["b", "Bien"], ["p", "Muy pesado"]].map(([k, t]) => `<button data-a="sens" data-id="${esc(i.ex)}" data-v="${k}" aria-pressed="${i.sens === k}">${t}</button>`).join("")}</span>` : ""}</span></div></li>`; }).join("")}</ul>${sesFin ? '<button class="btn si" data-a="cierra">Listo</button>' : '<button class="btn ancho mal" data-a="borraSesion">Borrar este entrenamiento</button>'}</div>`; };
const vPesar = () => `<form class="cuerpo" data-f="pesar">${titulo("Anotar peso")}<label class="campo"><span>Peso (${E().ajustes.unidad})</span><input id="pw" name="w" inputmode="decimal" required autocomplete="off"></label><label class="campo"><span>Fecha</span><input id="pf" name="f" type="date" value="${M.hoyISO()}" max="${M.hoyISO()}" required></label><button class="btn si">Guardar</button></form>`;
const vPesos = () => `<div class="cuerpo">${titulo("Peso corporal")}<ul class="regs">${E().cuerpo.map((c, i) => `<li><div class="r"><span><b>${verPeso(c.w, c.u)}</b><small>${fecha(c.fecha)}</small></span><button class="liga" style="width:auto;color:var(--rojo)" data-a="borraPeso" data-i="${i}">Borrar</button></div></li>`).reverse().join("")}</ul></div>`;

// --- Dieta -------------------------------------------------------------------------
const cant = (i) => `${fmt(i.cant, 2)} × ${esc(i.porcion)}`;
function vDieta() {
  const m = E().dieta.meta, d = M.diaDieta(dietaDia), com = M.suma4(d.comidas.flatMap((c) => c.items.filter((i) => i.ok))), tot = M.suma4(d.comidas.flatMap((c) => c.items)), hoy = dietaDia === M.hoyISO();
  const medida = (n, a, b, un) => `<div class="medida"><div class="fila"><span>${n}</span><span><b>${fmt(a)}</b> de ${fmt(b)} ${un}</span></div><div class="tubo"><i style="width:${b ? Math.min(100, (a / b) * 100) : 0}%"></i></div></div>`;
  return `<div class="azul"><header><div><h1>Dieta</h1><p>${dietaVer === "hoy" ? (hoy ? "Marca lo que vas comiendo" : fecha(dietaDia)) : "Tus menús para la semana"}</p></div></header><div style="padding:16px 18px 20px"><div class="seg" style="background:rgba(255,255,255,.14)">${[["hoy", "Día"], ["planes", "Menús"]].map(([k, t]) => `<button data-a="dietaVer" data-v="${k}" aria-pressed="${dietaVer === k}" style="${dietaVer === k ? "" : "color:#fff"}">${t}</button>`).join("")}</div></div></div><div class="cuerpo">${dietaVer === "planes" ? vPlanes() : `
  <div class="fila"><button class="btn" data-a="dietaDia" data-s="-1" aria-label="Día anterior">‹</button><b>${hoy ? "Hoy" : fecha(dietaDia)}</b><button class="btn" data-a="dietaDia" data-s="1" aria-label="Día siguiente">›</button></div>
  <section>${medida("Calorías", com.kcal, m ? m.kcal : tot.kcal, "kcal")}${medida("Proteína", com.p, m ? m.p : tot.p, "g")}${medida("Carbohidratos", com.c, m ? m.c : tot.c, "g")}${medida("Grasa", com.g, m ? m.g : tot.g, "g")}<div class="fila"><span class="tenue">${m ? `Tu meta: ${esc(m.nombre || "a tu medida")}` : "Comparado con tu menú del día"}</span><button class="liga" data-a="meta">${m ? "Cambiar meta" : "Poner una meta"}</button></div></section>
  ${d.comidas.length ? d.comidas.map((c, i) => `<section class="comida" style="gap:0"><div class="fila"><h2>${esc(c.nombre)}</h2><span class="tenue">${esc(c.hora)}, ${fmt(M.suma4(c.items).kcal)} kcal</span></div><ul>${c.items.map((x, k) => `<li><button class="marca" data-a="comi" data-c="${i}" data-k="${k}" aria-pressed="${!!x.ok}" aria-label="${esc(x.nombre)}"></button><span>${esc(x.nombre)}<small>${cant(x)}</small></span><button class="liga" data-a="editaComi" data-c="${i}" data-k="${k}">${fmt(x.kcal * x.cant)}</button></li>`).join("")}</ul><button class="liga" data-a="agregaComi" data-c="${i}">Agregar alimento</button></section>`).join("") : '<div class="vacio">Este día no tiene menú. Elige uno en Menús o anota lo que comes.</div><button class="btn ancho" data-a="agregaComi" data-c="-1">Anotar un alimento</button>'}
  <p class="tenue">Calorías y nutrientes son aproximados por porción. Edita cualquiera con los datos de la etiqueta.</p>`}</div>`;
}
function vPlanes() {
  const di = E().dieta, p = di.planes.find((x) => x.id === planVer) || di.planes[0]; planVer = p ? p.id : null;
  if (!p) return '<div class="vacio">No tienes menús guardados.</div><button class="btn ancho" data-a="planNuevo">Crear un menú</button>';
  const t = M.suma4(p.comidas.flatMap((c) => c.items));
  return `<section><h2>Menú de cada día</h2><div class="dos">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="campo"><span>${DIAS[d]}</span><select id="pd${d}" data-in="planDia" data-d="${d}"><option value="">Sin menú</option>${di.planes.map((x) => `<option value="${esc(x.id)}" ${di.semana[d] === x.id ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></label>`).join("")}</div></section>
  <section><h2>Editar menús</h2><div class="chips">${di.planes.map((x) => `<button data-a="planVer" data-id="${esc(x.id)}" aria-pressed="${x.id === p.id}">${esc(x.nombre)}</button>`).join("")}<button data-a="planNuevo">Nuevo</button></div><dl class="cifras"><div><dt>Calorías</dt><dd>${fmt(t.kcal)}</dd></div><div><dt>Proteína</dt><dd>${fmt(t.p)} g</dd></div><div><dt>Comidas</dt><dd>${p.comidas.length}</dd></div></dl>${di.meta && t.kcal && Math.abs(t.kcal - di.meta.kcal) > 100 ? `<button class="btn ancho" data-a="ajustaPlan">Ajustar porciones a mi meta de ${fmt(di.meta.kcal)} kcal</button>` : ""}</section>
  ${p.comidas.map((c, i) => `<section class="comida" style="gap:0"><div class="fila"><h2>${esc(c.nombre)}</h2><button class="liga" data-a="editaComida" data-c="${i}">${esc(c.hora)}</button></div><ul>${c.items.map((x, k) => `<li style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(x.nombre)}<small>${cant(x)}</small></span><button class="liga" data-a="editaPlanItem" data-c="${i}" data-k="${k}">${fmt(x.kcal * x.cant)}</button></li>`).join("")}</ul><button class="liga" data-a="agregaPlan" data-c="${i}">Agregar alimento</button></section>`).join("")}
  <button class="btn ancho" data-a="comidaNueva">Agregar comida</button><div class="fila"><button class="btn ancho" data-a="planNombre">Cambiar nombre</button><button class="btn ancho mal" data-a="planBorra">Borrar menú</button></div>`;
}
let destino = null, alim = "";
const todosAlim = () => [...E().alimentos, ...ALIMENTOS];
const listaAl = () => { const q = alim.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), l = todosAlim().filter((a) => a.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q)); return l.length ? l.map((a) => `<li><button data-a="eligeAl" data-id="${esc(a.id)}"><span><b>${esc(a.nombre)}</b><small>${esc(a.porcion)}, ${fmt(a.p, 1)} g de proteína</small></span><span>${fmt(a.kcal)} kcal</span></button></li>`).join("") : '<li class="vacio">No está en la lista. Créalo abajo.</li>'; };
const vAlimentos = () => `<div class="cuerpo">${titulo("Agregar alimento")}<label class="campo"><span>Buscar</span><input id="buscaAl" data-in="buscaAl" type="search" value="${esc(alim)}" placeholder="Pollo, arroz, tortilla" autocomplete="off"></label><button class="btn ancho" data-a="creaAl">Crear un alimento</button><ul class="regs" id="listaAl">${listaAl()}</ul></div>`;
const vCreaAl = () => `<form class="cuerpo" data-f="creaAl">${titulo("Alimento nuevo", "Copia los datos de la etiqueta, por porción.")}<label class="campo"><span>Nombre</span><input id="aN" name="nombre" required maxlength="60" value="${esc(alim)}"></label><label class="campo"><span>Porción</span><input id="aP" name="porcion" required maxlength="30" placeholder="1 pieza, 100 g"></label><div class="dos">${[["kcal", "Calorías"], ["p", "Proteína (g)"], ["c", "Carbohidratos (g)"], ["g", "Grasa (g)"]].map(([k, t]) => `<label class="campo"><span>${t}</span><input id="a${k}" name="${k}" inputmode="decimal" ${k === "kcal" ? "required" : ""}></label>`).join("")}</div><button class="btn si">Guardar y agregar</button></form>`;
const itemDest = () => { const l = listaDest(); return l && l[destino.k]; };
function listaDest() { if (destino.en === "plan") { const p = E().dieta.planes.find((x) => x.id === planVer); return p && p.comidas[destino.c] && p.comidas[destino.c].items; } const d = M.diaDieta(dietaDia, true); if (destino.c < 0) { d.comidas.push({ id: M.nuevoId(), nombre: "Lo que comí", hora: "", items: [] }); destino.c = d.comidas.length - 1; } return d.comidas[destino.c].items; }
const vItemAl = () => { const x = itemDest(); if (!x) return ""; return `<form class="cuerpo" data-f="itemAl">${titulo(esc(x.nombre), `Por porción: ${fmt(x.kcal)} kcal y ${fmt(x.p, 1)} g de proteína`)}<label class="campo"><span>Cantidad (${esc(x.porcion)})</span><input id="iC" name="cant" inputmode="decimal" value="${x.cant}" required></label><button class="btn si">Guardar</button><button type="button" class="btn ancho mal" data-a="quitaAl">Quitar</button></form>`; };
const vComida = () => { const c = E().dieta.planes.find((x) => x.id === planVer).comidas[destino.c]; return `<form class="cuerpo" data-f="comida">${titulo("Comida")}<div class="dos"><label class="campo"><span>Nombre</span><input id="cN" name="nombre" value="${esc(c.nombre)}" required maxlength="30"></label><label class="campo"><span>Hora</span><input id="cH" name="hora" type="time" value="${esc(c.hora)}"></label></div><button class="btn si">Guardar</button><button type="button" class="btn ancho mal" data-a="quitaComida">Quitar esta comida</button></form>`; };
const SINMETA = { menor: "El cálculo es solo para adultos. Si tienes menos de 18, arma tu meta con un nutriólogo.", datos: "Llena los datos y te doy opciones moderadas.", bajo: "Con estos datos la cuenta queda muy justa, así que no te doy un número. Un nutriólogo puede armarla contigo." };
const vMeta = () => { const op = M.metas(), p = E().perfil, m = E().dieta.meta, w = M.pesoActual();
  return `<div class="cuerpo">${titulo("Tu meta diaria", "Es una estimación para empezar. Ajústala con lo que veas en dos o tres semanas.")}<div class="dos"><label class="campo"><span>Peso (${E().ajustes.unidad})</span><input id="mW" data-in="perfil" data-c="peso" inputmode="decimal" value="${w ? M.aUnidad(w.w, w.u) : ""}"></label>${camposPerfil(p)}</div>
  ${op ? op.map((o, i) => `<div class="aviso"><b>${o.nombre}: ${fmt(o.kcal)} kcal</b><p class="chico">${o.nota} Proteína ${o.p} g, carbohidratos ${o.c} g, grasa ${o.g} g.</p><button class="btn" data-a="usaMeta" data-i="${i}">Usar esta</button></div>`).join("") : `<p class="tenue">${SINMETA[M.sinMetas()]}</p>`}
  <form data-f="metaMano" style="display:grid;gap:12px"><h3>O escribe la tuya</h3><div class="dos">${[["kcal", "Calorías"], ["p", "Proteína (g)"], ["c", "Carbohidratos (g)"], ["g", "Grasa (g)"]].map(([k, t]) => `<label class="campo"><span>${t}</span><input id="m_${k}" name="${k}" inputmode="numeric" value="${m ? m[k] : ""}" required></label>`).join("")}</div><button class="btn ancho">Guardar mi meta</button></form>${m ? '<button class="liga" data-a="sinMeta">Quitar la meta</button>' : ""}</div>`; };
const camposPerfil = (p) => `<label class="campo"><span>Estatura (cm)</span><input id="pE" data-in="perfil" data-c="estatura" inputmode="numeric" value="${p.estatura ?? ""}"></label><label class="campo"><span>Edad</span><input id="pA" data-in="perfil" data-c="edad" inputmode="numeric" value="${p.edad ?? ""}"></label><label class="campo"><span>Fórmula para</span><select id="pK" data-in="perfil" data-c="calculo"><option value="">${p.genero === "x" ? "Promedio" : "Elegir"}</option><option value="h" ${p.calculo === "h" ? "selected" : ""}>Hombre</option><option value="m" ${p.calculo === "m" ? "selected" : ""}>Mujer</option></select></label>`;

// --- Más -----------------------------------------------------------------------------
let hayNueva = false, fijo = null, sinRed = null; // sinRed: null revisando, true guardada para abrir sin internet
async function revisaSinRed() { try { const r = await navigator.serviceWorker.ready, k = (await caches.keys()).filter((x) => x.startsWith("gym-")); let n = 0; for (const x of k) n = Math.max(n, (await (await caches.open(x)).keys()).length); sinRed = !!r.active && n >= 18; } catch (e) { sinRed = false; } if (tab === "mas" && !$("#hoja").open) pintaTodo(); }
function vMas() {
  const a = E().ajustes, p = E().perfil, w = M.pesoActual(), ok = M.salud.idb || M.salud.local;
  const seg = (c, ops) => `<div class="seg">${ops.map(([v, t]) => `<button data-a="ajuste" data-c="${c}" data-v="${v}" aria-pressed="${String(a[c]) === String(v)}">${t}</button>`).join("")}</div>`;
  return `<div class="azul"><header><div><h1>Tus datos</h1><p>${ok ? "Todo se guarda en este teléfono" : "Este navegador no está dejando guardar"}</p></div></header><div style="height:20px"></div></div><div class="cuerpo">
  <section><h2>Respaldo</h2><p class="tenue">${E().respaldo ? `Último respaldo: ${fecha(M.hoyISO(new Date(E().respaldo)))}.` : "Todavía no guardas un respaldo."} Es un archivo con todo: entrenamientos, rutinas, peso y menús.</p><button class="btn si" data-a="respaldar">Guardar respaldo</button><div class="fila"><button class="btn ancho" data-a="importar">Abrir respaldo</button><button class="btn ancho" data-a="copiarR">Copiar como texto</button></div><button class="liga" data-a="deshacer" style="justify-self:start">Deshacer la última restauración</button>
  ${enClaude && nube.lista ? `<div class="aviso"><b>Copia en tu cuenta de Claude</b><p class="chico">${a.copia ? (nube.error ? "La última copia no se pudo subir. Se intenta de nuevo con tu próximo cambio." : nube.fecha ? "Al día." : "Activada. Se sube con tu próximo cambio.") : "Apagada. Tus datos están solo en este teléfono."}</p><div class="fila"><button class="btn" data-a="${a.copia ? "copiaNo" : "copiaSi"}">${a.copia ? "Apagar" : "Activar"}</button></div></div>` : ""}
  ${!ok ? '<div class="aviso"><b>No se está guardando</b><p>Puede ser navegación privada o falta de espacio. Guarda un respaldo antes de cerrar.</p></div>' : fijo === false && !enClaude ? '<p class="tenue">Agrega la app a tu pantalla de inicio: así el iPhone conserva mejor los datos.</p>' : ""}</section>
  <section><h2>Tú</h2>${p.nivel ? `<ul class="regs">${[["Experiencia", NIVELES[p.nivel - 1].nombre], ["Meta", (METAS.find((x) => x.id === p.meta) || {}).nombre || "Sin elegir"], ["Días", plural((p.dias || []).length, "día", "días") + " por semana"], ["Equipo", (LUGARES.find((l) => l.id === lugarDe(equipoDe(p))) || { nombre: "A tu medida" }).nombre]].map(([a2, b2]) => `<li><div class="r"><span>${a2}</span><b>${esc(b2)}</b></div></li>`).join("")}</ul>` : ""}<button class="btn ancho" data-a="perfilar">${p.nivel ? "Cambiar mis respuestas" : "Contestar y pedir un plan"}</button><div class="campo"><span>Figura en 3D</span><div class="seg">${[["m", "Mujer"], ["h", "Hombre"]].map(([v, t]) => `<button data-a="figura" data-v="${v}" aria-pressed="${p.figura === v}">${t}</button>`).join("")}</div></div><div class="dos"><label class="campo"><span>Peso (${a.unidad})</span><input id="mW" data-in="perfil" data-c="peso" inputmode="decimal" value="${w ? M.aUnidad(w.w, w.u) : ""}"></label>${camposPerfil(p)}</div></section>
  <section><h2>Pesas</h2>${seg("unidad", [["kg", "Kilos"], ["lb", "Libras"]])}<label class="campo"><span>Peso de la barra (${a.unidad})</span><input id="aB" data-in="barra" inputmode="decimal" value="${a.barra}"></label></section>
  <section><h2>Apariencia</h2>${seg("tema", [["auto", "Automática"], ["claro", "Clara"], ["oscuro", "Oscura"]])}</section>
  <section><h2>Sonido al terminar el descanso</h2>${seg("sonido", [["true", "Encendido"], ["false", "Apagado"]])}</section>
  ${!enClaude ? '<section><h2>Ponerla en tu pantalla de inicio</h2><ol class="pasos"><li>Abre esta página en Safari.</li><li>Toca Compartir y luego Agregar a inicio.</li><li>Ábrela desde el ícono. Ya funciona sin internet.</li></ol></section>' : ""}
  <section><h2>Guía</h2><button class="btn ancho" data-a="guia">Consejos y calculadoras</button><button class="btn ancho" data-a="explorar">Explorar ejercicios</button></section>
  <section><h2>Estado</h2><ul class="regs">${!enClaude ? `<li><div class="r"><span>Abrir sin internet</span><b>${sinRed ? "Listo" : sinRed === false ? "No disponible" : "Preparando"}</b></div></li>` : ""}<li><div class="r"><span>Ejercicios en 3D${falla3d ? `<small>${esc(falla3d)}</small>` : ""}</span><b>${falla3d ? "No disponible" : "Listo"}</b></div></li><li><div class="r"><span>Guardado en el teléfono</span><b>${ok ? "Listo" : "No disponible"}</b></div></li></ul></section>
  <button class="btn ancho mal" data-a="borrarTodo">Borrar todos mis datos</button></div>`;
}
const vImporta = () => `<div class="cuerpo">${titulo("Abrir respaldo", "Reemplaza lo que hay ahora. Lo actual se guarda por si quieres deshacer.")}<label class="campo"><span>Elige el archivo</span><input id="arch" data-in="archivo" type="file" accept=".json,application/json,text/plain" style="padding:12px"></label><form data-f="pega" style="display:grid;gap:12px"><label class="campo"><span>O pega el texto del respaldo</span><textarea id="txtR" name="t" autocomplete="off" spellcheck="false"></textarea></label><button class="btn ancho">Abrir texto</button></form></div>`;
async function importa(t) {
  let n; try { n = M.validar(JSON.parse(t)); } catch (e) { aviso(e instanceof SyntaxError ? "Ese archivo no es un respaldo de la app." : e.message); return false; }
  if (E().listo && !(await confirma("¿Abrir este respaldo?", `Tiene ${M.resumen(n)}. Ahora tienes ${M.resumen(E())}.`, "Reemplazar"))) return false;
  await M.reemplazar({ ...n, disp: E().disp, listo: true }); tema(); cierra(); tab = "hoy"; pintaTodo(); aviso("Respaldo restaurado"); return true;
}

// --- Pintar ----------------------------------------------------------------------------
const VISTAS = { hoy: vHoy, rutina: vRutina, progreso: vProgreso, dieta: vDieta, mas: vMas };
function pintaTodo(arriba) {
  const y = window.scrollY, foco = document.activeElement && document.activeElement.id, tira = $(".tira"), tx = tira ? tira.scrollLeft : 0;
  document.body.classList.toggle("asist", tab === "hoy" && (!E().listo || !!E().borrador)); $("#app").innerHTML = VISTAS[tab]();
  $("#tabs").innerHTML = [["hoy", "Hoy"], ["rutina", "Rutina"], ["progreso", "Progreso"], ["dieta", "Dieta"], ["mas", "Datos"]].map(([k, t]) => `<button data-a="tab" data-t="${k}" ${k === tab ? 'aria-current="page"' : ""}>${ic(k)}${t}</button>`).join("");
  const t2 = $(".tira"); if (t2) { t2.scrollLeft = tx; const s = $("[aria-pressed=true]", t2); if (s) t2.scrollLeft = Math.max(0, s.offsetLeft - t2.clientWidth / 2 + 31); }
  window.scrollTo(0, arriba ? 0 : y); if (!arriba && foco && !$("#hoja").open) { const f = document.getElementById(foco); if (f && f !== document.activeElement) f.focus({ preventScroll: true }); }
  montar(); ponerMinis(); pintaDesc(); pantalla(!!E().activa && tab === "hoy" && !E().borrador);
}
const cambio = (arriba) => { M.guardar(); pintaTodo(arriba); };
const tema = () => { document.documentElement.dataset.tema = E().ajustes.tema; };
const diaItems = () => M.rutinaActual().dias[diaR].items;
const plan = () => E().dieta.planes.find((x) => x.id === planVer);

const A = {
  tab(d) { tab = d.t; if (tab === "hoy" && !E().activa) dia = new Date().getDay(); pintaTodo(true); },
  cierra() { cierra(); pintaTodo(); },
  lento() { const t = reloj3d(); lento = !lento; ini = performance.now() - t / (lento ? 0.4 : 1); $$("[data-a=lento]").forEach((b) => { b.textContent = lento ? "Normal" : "Lento"; b.setAttribute("aria-pressed", lento); }); },
  pausa() { if (pausado) { pausado = false; ini = performance.now() - tPausa / (lento ? 0.4 : 1); } else { tPausa = reloj3d(); pausado = true; } $$("[data-a=pausa]").forEach((b) => { b.innerHTML = ic(pausado ? "play" : "pausa"); b.setAttribute("aria-label", pausado ? "Reproducir" : "Pausar"); }); pide(); },
  dia(d) { dia = +d.d; iVer = 0; pintaTodo(); }, diaR(d) { diaR = +d.d; pintaTodo(); }, aRutina() { diaR = dia; tab = "rutina"; pintaTodo(true); },
  verEj(d) { const i = +d.i; if (i === iVer) { exVer = M.rutinaActual().dias[dia].items[i].ex; volver = null; hoja(vComo); } else { iVer = i; pintaTodo(); window.scrollTo({ top: 0, behavior: "smooth" }); } },
  async actualizar() { await M.guardarYa(); location.reload(); },
  // cuestionario
  bGenero(d) { const b = B(); b.genero = d.v; if (d.v !== "x") b.figura = d.v; cambio(); }, bFigura(d) { B().figura = d.v; cambio(); },
  bUnidad(d) { const b = B(); if (d.v !== b.unidad && b.peso) b.peso = M.aUnidad(b.peso, b.unidad, d.v); b.unidad = d.v; cambio(); },
  bNivel(d) { const b = B(); b.nivel = +d.v; if (b.nivel === 1) b.pausa = false; cambio(); }, bPausa(d) { B().pausa = !!d.v; cambio(); },
  bLugar(d) { B().equipo = [...LUGARES.find((l) => l.id === d.v).trae]; cambio(); },
  bEquipo(d) { const b = B(), l = b.equipo || []; b.equipo = l.includes(d.v) ? l.filter((x) => x !== d.v) : Object.keys(EQUIPOS).filter((x) => x === d.v || l.includes(x)); cambio(); },
  bDia(d) { const b = B(), l = b.dias || [], v = +d.v; if (!l.includes(v) && l.length === 6) return aviso("Deja al menos un día libre"); b.dias = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; cambio(); },
  bMeta(d) { B().meta = d.v; cambio(); }, bEnfoque(d) { const b = B(), l = b.enfoque; b.enfoque = l.includes(d.m) ? l.filter((x) => x !== d.m) : [...l, d.m].slice(-2); cambio(); },
  bAtras() { B().paso--; cambio(true); }, bSalir() { E().borrador = null; cambio(true); }, bComida() { B().comida = !B().comida; cambio(); },
  bSigue() {
    const b = B(), k = PASOS[b.paso];
    if (k === "medidas") { const kg = b.peso && (b.unidad === "lb" ? b.peso / 2.20462 : b.peso); if (kg && (kg < 30 || kg > 300)) return aviso("Revisa el peso"); if (b.estatura && (b.estatura < 120 || b.estatura > 230)) return aviso("La estatura va en centímetros, como 168"); if (b.edad && (b.edad < 13 || b.edad > 100)) return aviso(b.edad < 13 ? "La app es desde los 13 años" : "Revisa la edad"); }
    if (k === "nivel" && !b.dias) b.dias = repartoDe([3, 4, 4, 5][b.nivel - 1]);
    if (b.meta === "grasa" && !M.puedeBajar({ edad: b.edad, estatura: b.estatura }, pesoB(b))) b.meta = null;
    if (k === "enfoque") { b.plantilla = null; b.giro = 0; animPlan = ""; }
    b.paso++; cambio(true);
  },
  bOtra() { const b = B(); b.giro = (b.giro + 1) % 4; animPlan = ""; cambio(); aviso("Listo, otra versión"); },
  bEj(d) { if ($("#hoja").open) { exVer = d.id; volver = vistaHoja; return hoja(vComo); } if (animPlan === d.id) { exVer = d.id; volver = null; return hoja(vComo); } animPlan = d.id; const ab = $$(".dias details").map((x) => x.open); pintaTodo(); $$(".dias details").forEach((x, i) => { x.open = ab[i]; }); window.scrollTo({ top: 0, behavior: "smooth" }); },
  bListo(d) {
    const b = B(), nuevo = !b.editar, pl = planB(b), p = perfilB(b), m = b.comida && !M.sinMetas(p, pesoB(b)) ? M.metas(p, pesoB(b))[0] : null;
    M.guardaPerfil({ genero: b.genero, figura: b.figura, edad: b.edad, estatura: b.estatura, nivel: b.nivel, pausa: p.pausa, dias: b.dias, equipo: b.equipo, meta: b.meta, enfoque: b.enfoque, peso: b.peso, unidad: b.unidad });
    if (nuevo || d.v) M.ponRutina(pl);
    if (m && (nuevo || d.v)) { E().dieta.meta = { nombre: m.nombre.toLowerCase(), kcal: m.kcal, p: m.p, c: m.c, g: m.g }; if (nuevo) M.ajustaMenus(m.kcal); }
    E().borrador = null; E().listo = true; E().ajustes.visto = true; dia = new Date().getDay(); diaR = pl.donde.includes(dia) ? dia : pl.donde[0]; iVer = 0; tab = "hoy";
    if (enClaude === false && navigator.storage && navigator.storage.persist) navigator.storage.persist().then((v) => { fijo = v; }).catch(() => {});
    cambio(true); aviso(nuevo ? "Tu plan está listo" : d.v ? "Rutina nueva en uso. La anterior sigue en Mis rutinas." : "Respuestas guardadas");
  },
  perfilar() { cierra(); E().borrador = borradorDe(true); tab = "hoy"; animPlan = ""; pintaTodo(true); }, visto() { E().ajustes.visto = true; cambio(); }, figura(d) { E().perfil.figura = d.v; cambio(); },
  // catálogo
  catalogo() { hoja(vCatalogo); }, catFiltro(d) { filtroCat = d.v; rehoja(); }, catDias(d) { catN = +d.v; rehoja(); },
  catVer(d) { catId = d.v; const t = Object.keys(plantilla(catId).dias).map(Number), n = (perfilUso().dias || []).length || 3; catN = t.reduce((a, x) => (Math.abs(x - n) < Math.abs(a - n) ? x : a)); hoja(vCat); },
  catUsa() { if (E().borrador) { const b = B(); b.dias = [...diasCat()]; b.plantilla = catId; b.giro = 0; animPlan = ""; cierra(); cambio(true); return; } const pl = planCat(); M.ponRutina(pl); diaR = pl.donde[0]; cierra(); tab = "rutina"; cambio(true); aviso("Rutina agregada y en uso"); },
  // guía y cambios
  guia() { hoja(vGuia); }, explorar() { alElegir = null; filtro = { m: "", q: "", eq: false, cl: false }; hoja(vBiblio); },
  ponParecido(d) { const it = diaItems()[itSel]; it.ex = d.id; it.origen = "t"; cambio(); hoja(vItem); aviso("Cambiado"); },
  cambiaHoy() { hoja(vCambia); }, ponHoy(d) { M.cambiaActivo(d.id); cierra(); cambio(true); aviso("Cambiado por hoy"); },
  buscaHoy() { filtro = { m: M.ejercicio(E().activa.items[E().activa.i].ex).musculo, q: "", eq: !!E().perfil.equipo, cl: false }; alElegir = (id) => A.ponHoy({ id }); hoja(vBiblio); },
  sens(d) { const s = E().sesiones.find((x) => x.id === sesVer), i = s && s.items.find((x) => x.ex === d.id); if (!i) return; i.sens = i.sens === d.v ? "" : d.v; M.guardar(); rehoja(); },
  async recuperar(d) { const c = copiasNube[+d.i]; aviso("Recuperando…"); try { const n = await bajar(c); await M.reemplazar({ ...n, listo: true }); tema(); pintaTodo(true); aviso("Listo, recuperé tus datos"); } catch (e) { aviso("No se pudo recuperar. Intenta de nuevo."); } },
  copiaSi() { E().ajustes.copia = true; M.guardar(); subirLuego(JSON.parse(JSON.stringify(E())), 0); pintaTodo(); aviso("Copia activada"); }, copiaNo() { E().ajustes.copia = false; cambio(); },
  empezar() { preparaAudio(); M.empezar(dia); pintaTodo(true); },
  ir(d) { const a = E().activa; a.i = Math.max(0, Math.min(a.items.length - 1, +d.i)); cambio(true); },
  paso(d) { const it = E().activa.items[E().activa.i], s = it.series[+d.k], ex = M.ejercicio(it.ex), p = d.c === "w" ? (E().ajustes.unidad === "lb" ? 5 : 2.5) : ex.medida === "seg" ? 5 : 1; s[d.c] = Math.max(0, Math.round(((s[d.c] || 0) + p * +d.s) * 100) / 100); if (d.c === "w" && !s[d.c]) s[d.c] = null; arrastraSeries(it, +d.k, d.c); M.guardar(); const f = document.activeElement; pintaTodo(); if (f && f.dataset && f.dataset.a === "paso") { const b = $(`[data-a=paso][data-k="${d.k}"][data-c="${d.c}"][data-s="${d.s}"]`); if (b) b.focus({ preventScroll: true }); } },
  ok(d) {
    preparaAudio(); const a = E().activa, i = a.i, it = a.items[i], s = it.series[+d.k]; s.ok = !s.ok; s.u = E().ajustes.unidad;
    if (!s.ok) { desc = null; return cambio(); }
    if (navigator.vibrate) navigator.vibrate(20);
    const antes = M.mejor(it.ex); if (antes > 0 && M.unRM(s) > antes + 0.01) aviso("Récord en " + M.ejercicio(it.ex).nombre.toLowerCase());
    const sig = a.items[i + 1], prev = a.items[i - 1], quedan = (x) => x && x.series.some((q) => !q.ok);
    if (it.bi && quedan(sig) && sig.series.filter((q) => q.ok).length < it.series.filter((q) => q.ok).length) { a.i = i + 1; desc = null; return cambio(true); } // biserie: al compañero, sin descanso
    if (a.items.some(quedan)) descansa(it.descanso || 90); else desc = null;
    if (prev && prev.bi && quedan(prev)) { a.i = i - 1; return cambio(true); }
    if (!quedan(it)) { const n = a.items.findIndex((x, k) => k > i && quedan(x)); if (n > 0) { a.i = n; return cambio(true); } }
    cambio();
  },
  masSerie() { const it = E().activa.items[E().activa.i], u = it.series.at(-1); it.series.push({ ...u, ok: false }); cambio(); },
  menosSerie() { E().activa.items[E().activa.i].series.pop(); cambio(); },
  async terminar() { const a = E().activa, h = a.items.some((x) => x.series.some((s) => s.ok)), f = a.items.reduce((t, x) => t + x.series.filter((s) => !s.ok).length, 0); if (!h) return aviso("Marca al menos una serie para guardarlo"); if (f && !(await confirma("¿Terminar ya?", `Quedan ${plural(f, "serie", "series")} sin marcar. Solo se guardan las hechas.`, "Terminar"))) return; desc = null; const s = M.terminar(); await M.guardarYa(); pintaTodo(true); if (s) { sesVer = s.id; sesFin = true; hoja(vSesion); } },
  async descartar() { if (await confirma("¿Descartar este entrenamiento?", "Se pierde lo que marcaste hoy.", "Descartar", true)) { E().activa = null; desc = null; cambio(true); } },
  mas30() { if (desc) { desc.fin += 30000; desc.tot += 30; pintaDesc(); } }, saltar() { desc = null; pintaDesc(); },
  otroEj(d) { exVer = d.id; rehoja(); $("#hoja").scrollTop = 0; }, comoHacer(d) { exVer = d.id; volver = $("#hoja").open ? vistaHoja : null; hoja(vComo); }, volver() { const v = volver; volver = null; hoja(v); },
  rutinas() { hoja(vRutinas); }, usaRutina(d) { E().rutina = d.id; cambio(); aviso("Rutina cambiada"); },
  duplica() { const r = JSON.parse(JSON.stringify(M.rutinaActual())); r.id = M.nuevoId(); r.nombre = "Copia de " + r.nombre; r.inicio = null; r.dias.forEach((d) => d.items.forEach((i) => { i.id = M.nuevoId(); })); E().rutinas.push(r); E().rutina = r.id; cierra(); cambio(); aviso("Copia creada"); },
  rutinaVacia() { const r = { id: M.nuevoId(), nombre: "Rutina nueva", regreso: false, inicio: null, dias: DIAS.map(() => ({ nombre: "Descanso", nota: "", items: [] })) }; E().rutinas.push(r); E().rutina = r.id; cierra(); cambio(); },
  renombra(d) { destino = { r: d.id }; hoja(vNombre("Nombre de la rutina", E().rutinas.find((r) => r.id === d.id).nombre, "renombra")); },
  async borraRutina(d) { const r = E().rutinas.find((x) => x.id === d.id); if (!(await confirma(`¿Borrar “${r.nombre}”?`, "Tus entrenamientos guardados se quedan.", "Borrar", true))) return; E().rutinas = E().rutinas.filter((x) => x !== r); if (E().rutina === r.id) E().rutina = E().rutinas[0].id; cambio(); rehoja(); },
  editaItem(d) { itSel = +d.i; hoja(vItem); }, confirmaEj() { diaItems()[itSel].origen = "t"; E().rutinas.forEach((r) => r.dias.forEach((x) => x.items.forEach((i) => { if (i.ex === diaItems()[itSel].ex && i.origen === "c") i.origen = "t"; }))); cambio(); rehoja(); aviso("Confirmado"); },
  mover(d) { const l = diaItems(), j = itSel + +d.s; if (j < 0 || j >= l.length) return; [l[itSel], l[j]] = [l[j], l[itSel]]; l.at(-1).bi = false; itSel = j; cambio(); rehoja(); },
  quitaEj() { diaItems().splice(itSel, 1); const u = diaItems().at(-1); if (u) u.bi = false; cierra(); cambio(); aviso("Ejercicio quitado"); },
  agregarEj() { filtro = { m: "", q: "", eq: !!E().perfil.equipo, cl: false }; alElegir = (id) => { const e = M.ejercicio(id), dd = M.rutinaActual().dias[diaR]; dd.items.push({ id: M.nuevoId(), ex: id, series: e.medida === "min" ? 1 : 3, reps: e.medida === "min" ? "15" : e.medida === "seg" ? "40" : "8-12", descanso: 90, origen: "t", bi: false }); if (dd.nombre === "Descanso") dd.nombre = "Entrenamiento"; cierra(); cambio(); aviso("Agregado: " + e.nombre); }; hoja(vBiblio); },
  cambiaEj() { const it = diaItems()[itSel]; filtro = { m: M.ejercicio(it.ex).musculo, q: "", eq: !!E().perfil.equipo, cl: false }; alElegir = (id) => { it.ex = id; it.origen = "t"; cambio(); hoja(vItem); }; hoja(vBiblio); },
  filtra(d) { filtro.m = d.m; const c = $(".chips", $("#hoja")), x = c ? c.scrollLeft : 0; rehoja(); const c2 = $(".chips", $("#hoja")); if (c2) c2.scrollLeft = x; }, eligeEj(d) { if (alElegir) return alElegir(d.id); exVer = d.id; volver = vBiblio; hoja(vComo); }, creaEj() { hoja(vCrea); },
  filtraEq() { filtro.eq = !filtro.eq; rehoja(); }, filtraCl() { filtro.cl = !filtro.cl; rehoja(); },
  verSesion(d) { sesVer = d.id; sesFin = false; hoja(vSesion); },
  async borraSesion() { if (!(await confirma("¿Borrar este entrenamiento?", "No se puede deshacer.", "Borrar", true))) return; E().sesiones = E().sesiones.filter((s) => s.id !== sesVer); cierra(); cambio(); },
  pesarme() { hoja(vPesar); }, pesos() { hoja(vPesos); }, borraPeso(d) { E().cuerpo.splice(+d.i, 1); cambio(); if (E().cuerpo.length) rehoja(); else cierra(); },
  dietaVer(d) { dietaVer = d.v; pintaTodo(true); }, dietaDia(d) { dietaDia = M.sumaDias(dietaDia, +d.s); pintaTodo(); },
  comi(d) { const x = M.diaDieta(dietaDia, true).comidas[+d.c].items[+d.k]; x.ok = !x.ok; cambio(); },
  agregaComi(d) { destino = { en: "dia", c: +d.c }; alim = ""; hoja(vAlimentos); }, editaComi(d) { destino = { en: "dia", c: +d.c, k: +d.k }; hoja(vItemAl); },
  agregaPlan(d) { destino = { en: "plan", c: +d.c }; alim = ""; hoja(vAlimentos); }, editaPlanItem(d) { destino = { en: "plan", c: +d.c, k: +d.k }; hoja(vItemAl); },
  eligeAl(d) { meteAl(todosAlim().find((a) => a.id === d.id)); }, creaAl() { hoja(vCreaAl); }, quitaAl() { listaDest().splice(destino.k, 1); cierra(); cambio(); },
  editaComida(d) { destino = { c: +d.c }; hoja(vComida); }, quitaComida() { plan().comidas.splice(destino.c, 1); cierra(); cambio(); }, comidaNueva() { plan().comidas.push({ id: M.nuevoId(), nombre: "Comida nueva", hora: "12:00", items: [] }); destino = { c: plan().comidas.length - 1 }; cambio(); hoja(vComida); },
  planVer(d) { planVer = d.id; pintaTodo(); }, planNuevo() { const p = { id: M.nuevoId(), nombre: "Menú nuevo", comidas: [["Desayuno", "08:00"], ["Comida", "14:00"], ["Cena", "20:30"]].map(([nombre, hora]) => ({ id: M.nuevoId(), nombre, hora, items: [] })) }; E().dieta.planes.push(p); planVer = p.id; cambio(); hoja(vNombre("Nombre del menú", p.nombre, "planNombre")); },
  planNombre() { hoja(vNombre("Nombre del menú", plan().nombre, "planNombre")); },
  async planBorra() { const p = plan(); if (!(await confirma(`¿Borrar “${p.nombre}”?`, "Los días que ya anotaste se quedan.", "Borrar", true))) return; E().dieta.planes = E().dieta.planes.filter((x) => x !== p); E().dieta.semana = E().dieta.semana.map((x) => (x === p.id ? "" : x)); cambio(); },
  ajustaPlan() { const l = plan().comidas.flatMap((c) => c.items), f = E().dieta.meta.kcal / M.suma4(l).kcal; l.forEach((x) => { x.cant = Math.max(0.25, Math.round(x.cant * f * 4) / 4); }); cambio(); aviso("Porciones ajustadas"); },
  meta() { hoja(vMeta); }, usaMeta(d) { const o = M.metas()[+d.i]; E().dieta.meta = { nombre: o.nombre.toLowerCase(), kcal: o.kcal, p: o.p, c: o.c, g: o.g }; cierra(); cambio(); aviso("Meta guardada"); }, sinMeta() { E().dieta.meta = null; cierra(); cambio(); },
  ajuste(d) { const a = E().ajustes; if (d.c === "unidad" && d.v !== a.unidad) { a.barra = d.v === "lb" ? 45 : 20; if (E().activa) E().activa.items.forEach((i) => i.series.forEach((s) => { s.w = M.aUnidad(s.w, s.u, d.v); s.u = d.v; })); } a[d.c] = d.v === "true" ? true : d.v === "false" ? false : d.v; tema(); cambio(); },
  async respaldar() { const antes = E().respaldo; E().respaldo = Date.now(); const t = M.exportar(E()), r = await guardaArchivo(`gym-respaldo-${M.hoyISO()}.json`, t); if (r) { cambio(); aviso("Respaldo listo"); } else { E().respaldo = antes; if (r === null) A.copiarR(); } },
  async copiarR() { try { await navigator.clipboard.writeText(M.exportar(E())); aviso("Copiado. Pégalo en una nota."); } catch (e) { hoja(() => `<div class="cuerpo">${titulo("Copia este texto")}<label class="campo"><span>Guárdalo en una nota</span><textarea id="txtC" readonly>${esc(M.exportar(E()))}</textarea></label></div>`); } },
  importar() { hoja(vImporta); },
  async deshacer() { const a = await M.anterior(); if (!a) return aviso("No hay nada que deshacer"); if (await confirma("¿Volver a lo anterior?", `Tenía ${M.resumen(M.validar(a))}.`, "Volver")) { await M.reemplazar(a); tema(); pintaTodo(); aviso("Listo, volviste a lo anterior"); } },
  async borrarTodo() { if (!(await confirma("¿Borrar todos tus datos?", `Se borran ${M.resumen(E())} de este teléfono.${E().ajustes.copia ? " La copia de tu cuenta no se borra." : ""}`, "Borrar todo", true))) return; const n = M.estadoNuevo(); n.disp = E().disp; await M.reemplazar(n); tab = "hoy"; tema(); pintaTodo(true); },
};
const arrastraSeries = (it, k, c) => { for (let j = k + 1; j < it.series.length; j++) if (!it.series[j].ok) it.series[j][c] = it.series[k][c]; }; // lo que cambias en una serie pasa a las que faltan
function meteAl(a) { const l = listaDest(); l.push({ ...M.itemDe(a, 1), ...(destino.en === "dia" ? { ok: true } : {}) }); destino.k = l.length - 1; cambio(); hoja(vItemAl); }

const IN = {
  b(el) { const v = num(el.value); B()[el.dataset.c] = v ? (el.dataset.c === "peso" ? v : Math.round(v)) : null; M.guardar(); },
  cal(el) { if (el.dataset.c === "p") calPeso = el.value; else calReps = el.value; $("#calC").innerHTML = calenta(); $("#calM").innerHTML = maximo(); },
  serie(el) { const it = E().activa.items[E().activa.i], v = num(el.value), k = +el.dataset.k, c = el.dataset.c; it.series[k][c] = c === "w" ? v || null : Math.round(v || 0); arrastraSeries(it, k, c); M.guardar(); it.series.forEach((s, j) => { const x = $(`#s${j}${c}`); if (x && x !== el) x.value = s[c] ?? ""; }); const b = $("#barra"); if (b) b.outerHTML = vBarra(it); },
  nota(el) { E().activa.items[E().activa.i].nota = el.value; M.guardar(); }, nomDia(el) { M.rutinaActual().dias[diaR].nombre = el.value.trim() || DIAS[diaR]; M.guardar(); },
  it(el) { const it = diaItems()[itSel], c = el.dataset.c; if (c === "bi") it.bi = !!el.value; else if (c === "reps") { if (/\d/.test(el.value)) it.reps = el.value.trim(); } else { const n = Math.round(num(el.value) || 0); if (n > 0) it[c] = c === "series" ? Math.min(12, n) : Math.min(900, n); } M.guardar(); },
  buscaEj(el) { filtro.q = el.value; $("#listaEj").innerHTML = listaEj(); ponerMinis(); }, buscaAl(el) { alim = el.value; $("#listaAl").innerHTML = listaAl(); }, exProg(el) { exProg = el.value; pintaTodo(); },
  planDia(el) { E().dieta.semana[+el.dataset.d] = el.value; const h = M.hoyISO(), hd = E().dieta.dias[h]; if (hd && !hd.comidas.some((c) => c.items.some((i) => i.ok))) delete E().dieta.dias[h]; M.guardar(); },
  barra(el) { const v = num(el.value); if (v != null) { E().ajustes.barra = v; M.guardar(); } },
};
const CH = { // al terminar de escribir
  perfil(el) { const c = el.dataset.c, v = c === "calculo" ? el.value || null : num(el.value); if (c === "peso") { if (v >= 25 && v <= 700) anotaPeso(v, M.hoyISO()); else return; } else E().perfil[c] = c === "calculo" ? v : v || null; M.guardar(); if ($("#hoja").open) rehoja(); },
  async archivo(el) { const f = el.files[0]; if (!f) return; try { await importa(await f.text()); } catch (e) { aviso("No se pudo leer el archivo"); } el.value = ""; },
};
const anotaPeso = M.anotaPeso;
const F = {
  renombra(d) { E().rutinas.find((r) => r.id === destino.r).nombre = d.nombre; cambio(); hoja(vRutinas); }, planNombre(d) { plan().nombre = d.nombre; cierra(); cambio(); },
  creaEj(d) { const b = M.ejercicio(d.base), e = { id: "mio-" + M.nuevoId(), nombre: d.nombre, musculo: d.musculo, otros: [], anim: b.anim, equipo: b.equipo, medida: d.medida, pasos: [] }; E().propios.push(e); M.guardar(); if (alElegir) alElegir(e.id); },
  pesar(d) { const w = num(d.w); if (!(w >= 25 && w <= 700)) return aviso("Revisa el peso"); anotaPeso(w, d.f); cierra(); cambio(); aviso("Peso guardado"); },
  creaAl(d) { const a = { id: "mio-" + M.nuevoId(), nombre: d.nombre, porcion: d.porcion, kcal: num(d.kcal) || 0, p: num(d.p) || 0, c: num(d.c) || 0, g: num(d.g) || 0 }; E().alimentos.unshift(a); meteAl(a); },
  itemAl(d) { const v = num(d.cant); if (!v) return aviso("Escribe una cantidad"); itemDest().cant = v; cierra(); cambio(); },
  comida(d) { const c = plan().comidas[destino.c]; c.nombre = d.nombre; c.hora = d.hora; plan().comidas.sort((a, b) => (a.hora < b.hora ? -1 : 1)); cierra(); cambio(); },
  metaMano(d) { const k = num(d.kcal); if (!k || k < M.META_MIN) return aviso(`Desde ${fmt(M.META_MIN)} kcal. Para menos, ve con un nutriólogo.`); E().dieta.meta = { nombre: "", kcal: Math.round(k), p: num(d.p) || 0, c: num(d.c) || 0, g: num(d.g) || 0 }; cierra(); cambio(); aviso("Meta guardada"); },
  pega(d) { importa(d.t); },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) { A[b.dataset.a](b.dataset); return; } if (e.target === $("#hoja")) { cierra(); pintaTodo(); } });
document.addEventListener("input", (e) => { const f = IN[e.target.dataset.in]; if (f) f(e.target); });
document.addEventListener("change", (e) => { const f = CH[e.target.dataset.in]; if (f) f(e.target); if (e.target.dataset.in === "nomDia" || (e.target.dataset.in === "it" && $("#hoja").open)) pintaTodo(); });
document.addEventListener("submit", (e) => { e.preventDefault(); F[e.target.dataset.f](Object.fromEntries(new FormData(e.target))); });
document.addEventListener("focusin", (e) => { if (e.target.matches(".paso input")) setTimeout(() => { try { e.target.select(); } catch (_) { /* sin selección */ } }, 0); });
$("#hoja").addEventListener("cancel", (e) => { e.preventDefault(); cierra(); pintaTodo(); });
window.addEventListener("resize", () => { if (motor) { pinta(); pide(); } });
window.addEventListener("pagehide", () => M.guardarYa());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { M.guardarYa(); return; }
  if (M.hoyISO() !== ultimoHoy) { ultimoHoy = dietaDia = M.hoyISO(); dia = new Date().getDay(); if (!$("#hoja").open) pintaTodo(); } else pantalla(!!E().activa && tab === "hoy"); // la app puede quedar abierta de un día a otro
});

async function arranca() {
  await M.cargar(); if (E().listo) E().borrador = null; tema(); iniciar3d(); // una edición a medias se deja como estaba
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { pausado = true; tPausa = 1200; }
  if (E().activa && E().activa.fecha < M.sumaDias(M.hoyISO(), -1)) { M.terminar(); } // un entrenamiento olvidado se guarda con lo que tenía
  pintaTodo(true);
  M.cuandoGuarde((f) => subirLuego(f));
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((v) => { fijo = v; }).catch(() => {});
  if (enClaude) { if (await abrirNube()) { if (!E().listo) copiasNube = await copias().catch(() => []); if (tab === "hoy" || tab === "mas") if (!$("#hoja").open) pintaTodo(); } }
  else if ("serviceWorker" in navigator && location.protocol.startsWith("http")) { const habia = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { if (!habia || hayNueva) return; hayNueva = true; if (tab === "hoy" && !$("#hoja").open && !E().activa) pintaTodo(); }); navigator.serviceWorker.register("sw.js").catch((e) => { console.warn("Sin modo sin conexión:", e); sinRed = false; }); revisaSinRed(); }
}
arranca().catch((e) => { console.error(e); $("#app").innerHTML = '<div class="cuerpo"><div class="vacio">La app no pudo abrir. Cierra y vuelve a entrar; tus datos siguen guardados.</div></div>'; });
export { A, F };
