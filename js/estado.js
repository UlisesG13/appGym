// Estado y guardado. Cada cambio se escribe en IndexedDB y en localStorage; al abrir gana la copia más reciente.
import { EJERCICIOS, REGRESO, PRINCIPIO, ALIMENTOS, PLANES_BASE } from "./datos.js";
import { armar, repartoDe } from "./plan.js";

export const VERSION = 1;
const BASE = "gym-app", LLAVE = "gym-app:estado";
let cuenta = 0;
export const nuevoId = () => Date.now().toString(36) + (cuenta++).toString(36) + Math.random().toString(36).slice(2, 6);
export const hoyISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const deISO = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
export const sumaDias = (iso, n) => { const d = deISO(iso); d.setDate(d.getDate() + n); return hoyISO(d); };

export const armaRutina = (r) => ({ id: nuevoId(), nombre: r.nombre, regreso: r.regreso, inicio: null, dias: r.dias.map((d) => ({ nombre: d.nombre, nota: d.nota, items: d.it.map((i) => ({ id: nuevoId(), ...i })) })) });
const armaPlan = (p) => ({ id: nuevoId(), nombre: p.nombre, comidas: p.comidas.map(([nombre, hora, ...it]) => ({ id: nuevoId(), nombre, hora, items: it.map(([a, cant]) => itemDe(ALIMENTOS.find((x) => x.id === a), cant)) })) });
export const itemDe = (a, cant) => ({ id: nuevoId(), nombre: a.nombre, porcion: a.porcion, cant, kcal: a.kcal, p: a.p, c: a.c, g: a.g });

export function estadoNuevo() {
  const rutinas = [armaRutina(armar({ nivel: 1, dias: repartoDe(3), meta: "salud" }))]; // solo hasta que la persona contesta
  const planes = PLANES_BASE.map(armaPlan);
  return {
    v: VERSION, rev: 0, disp: nuevoId(), creado: hoyISO(), listo: false,
    ajustes: { unidad: "kg", barra: 20, sonido: true, tema: "auto", copia: null },
    perfil: { genero: null, figura: "h", estatura: null, edad: null, calculo: null, actividad: 1.55, nivel: null, pausa: false, dias: null, equipo: null, meta: null, enfoque: [] },
    borrador: null,
    rutinas, rutina: rutinas[0].id, propios: [], alimentos: [],
    sesiones: [], activa: null, cuerpo: [],
    dieta: { meta: null, planes, semana: Array(7).fill(planes[0].id), dias: {} },
    respaldo: null,
  };
}

// --- Validación: nunca se carga un respaldo a medias ------------------------
export function validar(o) {
  if (!o || typeof o !== "object") throw new Error("Ese archivo no es un respaldo de la app.");
  const e = o.app === BASE && o.estado ? o.estado : o;
  if (typeof e.v !== "number" || !Array.isArray(e.sesiones) || !Array.isArray(e.rutinas) || !e.dieta) throw new Error("Ese archivo no es un respaldo de la app.");
  if (e.v > VERSION) throw new Error("El respaldo es de una versión más nueva de la app. Actualízala primero.");
  const base = estadoNuevo(), s = { ...base, ...e };
  s.ajustes = { ...base.ajustes, ...e.ajustes }; s.perfil = { ...base.perfil, ...e.perfil }; s.dieta = { ...base.dieta, ...e.dieta };
  s.rutinas = s.rutinas.filter((r) => r && Array.isArray(r.dias) && r.dias.length === 7);
  if (!s.rutinas.length) s.rutinas = base.rutinas;
  if (!s.rutinas.some((r) => r.id === s.rutina)) s.rutina = s.rutinas[0].id;
  if (!Array.isArray(s.perfil.enfoque)) s.perfil.enfoque = []; for (const k of ["dias", "equipo"]) if (!Array.isArray(s.perfil[k])) s.perfil[k] = null;
  if (s.listo) s.borrador = null; // una edición a medias no vuelve a abrir las preguntas
  if (s.perfil.figura !== "m") s.perfil.figura = "h";
  if (!Array.isArray(s.dieta.semana) || s.dieta.semana.length !== 7) s.dieta.semana = base.dieta.semana;
  for (const k of ["sesiones", "cuerpo", "propios", "alimentos"]) if (!Array.isArray(s[k])) s[k] = [];
  return s;
}
export const exportar = (e) => JSON.stringify({ app: BASE, exportado: new Date().toISOString(), estado: e }, null, 1);
export const resumen = (e) => `${e.sesiones.length} ${e.sesiones.length === 1 ? "entrenamiento" : "entrenamientos"} y ${e.cuerpo.length} ${e.cuerpo.length === 1 ? "registro" : "registros"} de peso`;

// --- Disco ------------------------------------------------------------------
let conexion = null;
function abrir() {
  conexion ||= new Promise((ok, mal) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); conexion = null; }; r.result.onclose = () => { conexion = null; }; ok(r.result); };
    r.onerror = () => { conexion = null; mal(r.error); };
  });
  return conexion;
}
async function enDisco(modo, fn) {
  const db = await abrir();
  return new Promise((ok, mal) => { const t = db.transaction("kv", modo), q = fn(t.objectStore("kv")); t.oncomplete = () => ok(q && q.result); t.onabort = t.onerror = () => mal(t.error); });
}
export const leer = (k) => enDisco("readonly", (s) => s.get(k));
export const poner = (k, v) => enDisco("readwrite", (s) => s.put(v, k));

export let E = null;
export const salud = { idb: false, local: false, error: null };
const alGuardar = new Set();
export const cuandoGuarde = (f) => alGuardar.add(f);

export async function cargar() {
  const copias = [];
  try { const a = await leer("estado"); if (a) copias.push(a); salud.idb = true; } catch (e) { salud.error = e; }
  try { const b = localStorage.getItem(LLAVE); if (b) copias.push(JSON.parse(b)); salud.local = true; } catch (e) { /* localStorage puede no existir */ }
  copias.sort((a, b) => (b.rev || 0) - (a.rev || 0));
  E = null;
  for (const c of copias) { try { E = validar(c); break; } catch (e) { /* copia dañada: se prueba la otra */ } }
  const habia = !!E;
  E ||= estadoNuevo();
  return habia;
}
let turno = Promise.resolve(), espera = 0;
function escribir() {
  const foto = JSON.parse(JSON.stringify(E));
  try { localStorage.setItem(LLAVE, JSON.stringify(foto)); salud.local = true; } catch (e) { salud.local = false; }
  turno = turno.then(async () => {
    try { await poner("estado", foto); salud.idb = true; salud.error = null; } catch (e) { salud.idb = false; salud.error = e; conexion = null; }
    alGuardar.forEach((f) => f(foto));
  });
  return turno;
}
export function guardar() { E.rev = Math.max(Date.now(), (E.rev || 0) + 1); clearTimeout(espera); espera = setTimeout(() => { espera = 0; escribir(); }, 120); }
export function guardarYa() { if (espera) { clearTimeout(espera); espera = 0; return escribir(); } return turno; }
// Antes de reemplazar todo se guarda la versión anterior, para poder deshacer.
export async function reemplazar(nuevo) {
  try { await poner("anterior", JSON.parse(JSON.stringify(E))); } catch (e) { /* sin disco no hay deshacer */ }
  E = validar(nuevo); guardar(); await guardarYa();
}
export const anterior = () => leer("anterior").catch(() => null);

// --- Consultas --------------------------------------------------------------
export const ejercicio = (id) => EJERCICIOS.find((x) => x.id === id) || E.propios.find((x) => x.id === id) || { id, nombre: "Ejercicio borrado", musculo: "cardio", otros: [], anim: "curl", equipo: "cuerpo", medida: "reps", pasos: [] };
export const todosEjercicios = () => [...E.propios.filter((x) => !x.borrado), ...EJERCICIOS];
export const rutinaActual = () => E.rutinas.find((r) => r.id === E.rutina) || E.rutinas[0];
export const aUnidad = (w, u, d = E.ajustes.unidad) => (w == null ? null : u === d ? w : Math.round((u === "kg" ? w * 2.20462 : w / 2.20462) * 2) / 2);
export const enKg = (w, u) => (u === "lb" ? w / 2.20462 : w);
export const unRM = (s) => (s.w > 0 && s.r > 0 ? enKg(s.w, s.u) * (1 + Math.min(s.r, 12) / 30) : 0);

export function regreso(r = rutinaActual(), hoy = hoyISO()) {
  if (!r.regreso) return null;
  const sem = r.inicio ? Math.floor((deISO(hoy) - deISO(r.inicio)) / 6048e5) : 0;
  const l = r.regreso === "nuevo" ? PRINCIPIO : REGRESO;
  return sem >= 0 && sem < l.length ? { semana: sem + 1, ...l[sem] } : null;
}
export function ultima(ex) {
  for (let i = E.sesiones.length - 1; i >= 0; i--) { const it = E.sesiones[i].items.find((x) => x.ex === ex && x.series.some((s) => s.ok)); if (it) return { fecha: E.sesiones[i].fecha, sens: it.sens || "", series: it.series.filter((s) => s.ok) }; }
  return null;
}
export const rango = (reps) => { const m = String(reps).match(/\d+/g) || ["10"]; return [Number(m[0]), Number(m[1] || m[0])]; };
// Doble progresión: cuando todas las series llegan al tope de repeticiones, toca subir peso.
export function sugerencia(item) {
  const u = ultima(item.ex), ex = ejercicio(item.ex), [, tope] = rango(item.reps);
  if (!u || ex.medida !== "reps") return null;
  const peso = Math.max(...u.series.map((s) => aUnidad(s.w, s.u) || 0)), un = E.ajustes.unidad;
  const pierna = ["cuadriceps", "gluteo", "femoral"].includes(ex.musculo), paso = un === "lb" ? (pierna ? 10 : 5) : pierna ? 5 : 2.5;
  if (u.sens === "p" && peso) { const baja = Math.max(paso, Math.round((peso * 0.92) / 2.5) * 2.5); return { sube: false, baja: true, peso: baja, texto: `La vez pasada se sintió muy pesado. Hoy prueba con ${baja} ${un}.` }; }
  if (u.series.length >= 2 && u.series.every((s) => s.r >= tope)) {
    if (!peso) return { sube: true, peso: 0, texto: ex.dificil && u.series.every((s) => s.r >= tope + 5) ? `Ya te queda fácil. Haz más lentas las bajadas o cambia a ${ejercicio(ex.dificil).nombre.toLowerCase()}.` : `La vez pasada llegaste a ${tope} en todas. Busca una más por serie.` };
    return { sube: true, peso: peso + paso, texto: `La vez pasada llegaste a ${tope} en todas. Hoy sube a ${peso + paso} ${un}.` };
  }
  if (u.sens === "f" && peso) return { sube: true, peso: peso + paso, texto: `La vez pasada se sintió fácil. Hoy prueba con ${peso + paso} ${un}.` };
  return { sube: false, peso, texto: `Repite el peso y busca llegar a ${tope} en todas las series.` };
}

function itemActivo(it, reg) { // las series del día, con el peso de la última vez o el sugerido
  const prev = ultima(it.ex), sug = sugerencia(it), [min] = rango(it.reps), num = Math.max(1, reg ? Math.max(Math.min(2, it.series), it.series - reg.menos) : it.series), da = sug && (sug.sube || sug.baja) && sug.peso;
  return { ...it, nota: "", series: Array.from({ length: num }, (_, k) => { const p = prev && (prev.series[k] || prev.series.at(-1)); return { w: da ? sug.peso : p ? aUnidad(p.w, p.u) : null, u: E.ajustes.unidad, r: da ? min : p ? p.r : min, ok: false }; }) };
}
export function empezar(dia) {
  const r = rutinaActual(), d = r.dias[dia], reg = regreso(r);
  if (r.regreso && !r.inicio) r.inicio = hoyISO();
  E.activa = { id: nuevoId(), fecha: hoyISO(), dia, nombre: d.nombre, ini: Date.now(), i: 0, items: d.items.map((it) => itemActivo(it, reg)) };
  guardar();
}
export function cambiaActivo(ex) { // cambia el ejercicio solo en el entrenamiento de hoy
  const a = E.activa, it = a.items[a.i], v = ejercicio(it.ex).medida, n = ejercicio(ex).medida;
  a.items[a.i] = itemActivo({ ...it, ex, series: it.series.length, reps: v === n ? it.reps : n === "seg" ? "30-45" : n === "min" ? "15" : "8-12" }, null); guardar();
}
export function terminar() {
  const a = E.activa; if (!a) return null;
  const items = a.items.map((it) => ({ ex: it.ex, nota: it.nota, sens: it.sens || "", series: it.series.filter((s) => s.ok) })).filter((it) => it.series.length);
  E.activa = null;
  if (!items.length) { guardar(); return null; }
  const records = items.filter((it) => { const antes = mejor(it.ex); return antes > 0 && Math.max(...it.series.map(unRM)) > antes + 0.01; }).map((it) => it.ex);
  const s = { id: a.id, fecha: a.fecha, nombre: a.nombre, ini: a.ini, fin: Date.now(), items, records };
  E.sesiones.push(s); E.sesiones.sort((x, y) => x.ini - y.ini); guardar();
  return s;
}
export const mejor = (ex) => Math.max(0, ...E.sesiones.flatMap((s) => s.items.filter((i) => i.ex === ex).flatMap((i) => i.series.map(unRM))));
export const volumen = (s) => s.items.reduce((t, i) => t + i.series.reduce((q, x) => q + (x.w > 0 && ejercicio(i.ex).medida === "reps" ? aUnidad(x.w, x.u) * x.r : 0), 0), 0);
export const pesoActual = () => (E.cuerpo.length ? E.cuerpo.at(-1) : null);

// Discos por lado, de mayor a menor
export const DISCOS = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };
export function discos(total, barra, u) {
  let falta = (total - barra) / 2; const out = [];
  if (!(falta > 0)) return { out, sobra: 0 };
  for (const d of DISCOS[u]) while (falta >= d - 1e-9 && out.length < 12) { out.push(d); falta -= d; }
  return { out, sobra: Math.round(falta * 100) / 100 };
}

// --- Dieta ------------------------------------------------------------------
export const suma4 = (items) => items.reduce((t, i) => ({ kcal: t.kcal + i.kcal * i.cant, p: t.p + i.p * i.cant, c: t.c + i.c * i.cant, g: t.g + i.g * i.cant }), { kcal: 0, p: 0, c: 0, g: 0 });
export const planDe = (iso) => E.dieta.planes.find((p) => p.id === E.dieta.semana[deISO(iso).getDay()]) || null;
export function diaDieta(iso, crear) {
  let d = E.dieta.dias[iso];
  if (!d) { const plan = planDe(iso); d = { comidas: plan ? JSON.parse(JSON.stringify(plan.comidas)).map((c) => ({ ...c, items: c.items.map((i) => ({ ...i, ok: false })) })) : [], plan: plan ? plan.nombre : null }; if (crear) E.dieta.dias[iso] = d; }
  return d;
}
export const META_MIN = 1500;
const kgDe = (w) => enKg(w.w, w.u);
export const imc = (p = E.perfil, w = pesoActual()) => (w && p.estatura ? kgDe(w) / (p.estatura / 100) ** 2 : null);
const gasto = (p, w) => (10 * kgDe(w) + 6.25 * p.estatura - 5 * p.edad + (p.calculo === "h" ? 5 : p.calculo === "m" ? -161 : -78)) * p.actividad; // Mifflin-St Jeor; sin género se usa el punto medio
// Por qué no se da una meta de comida: "datos", "menor", "bajo" (quedaría muy justa) o "" si sí se puede
export function sinMetas(p = E.perfil, w = pesoActual()) {
  if (p.edad && p.edad < 18) return "menor";
  if (!p.estatura || !p.edad || !w || !(p.calculo || p.genero === "x")) return "datos";
  return gasto(p, w) < META_MIN ? "bajo" : "";
}
export function metas(p = E.perfil, w = pesoActual()) { // solo opciones moderadas; primero la que va con lo que la persona busca
  if (sinMetas(p, w)) return null;
  const mant = gasto(p, w), i = imc(p, w), ref = Math.min(kgDe(w), 27 * (p.estatura / 100) ** 2); // con mucho peso arriba, la proteína se calcula sobre un peso de referencia
  const arma = (id, nombre, nota, x) => { const kcal = Math.round((mant * x) / 50) * 50, pr = Math.round((ref * 1.7) / 5) * 5, g = Math.round((kcal * 0.27) / 9 / 5) * 5; return { id, nombre, nota, kcal, p: pr, g, c: Math.max(0, Math.round((kcal - pr * 4 - g * 9) / 4 / 5) * 5) }; };
  const l = [];
  if (i >= 18.5) l.push(arma("mantener", "Mantener y recomponer", "Ganar músculo poco a poco sin subir de peso. Buen punto de partida.", 1));
  l.push(arma("ganar", "Ganar músculo", i < 18.5 ? "Un poco arriba de lo que gastas. Con tu peso actual conviene subir, no bajar." : "Un poco arriba de lo que gastas.", i < 18.5 ? 1.12 : 1.08));
  if (puedeBajar(p, w) && mant * 0.9 >= META_MIN) l.push(arma("bajar", "Bajar grasa despacio", "Un recorte moderado del 10%.", 0.9));
  const va = { musculo: "ganar", grasa: "bajar" }[p.meta] || "mantener";
  return l.sort((x, y) => (y.id === va) - (x.id === va));
}
export const puedeBajar = (p, w) => { const i = imc(p, w); return !(p.edad && p.edad < 18) && !(i && i < 20); };

// --- Perfil y rutina a la medida ----------------------------------------------
export const actividadDe = (n) => (n <= 2 ? 1.4 : n <= 4 ? 1.5 : 1.6);
export function guardaPerfil(d) { // d: respuestas del cuestionario
  const { peso, unidad, ...r } = d; Object.assign(E.perfil, r, { calculo: r.genero === "h" || r.genero === "m" ? r.genero : null, actividad: actividadDe((r.dias || []).length) });
  if (unidad && unidad !== E.ajustes.unidad) { E.ajustes.unidad = unidad; E.ajustes.barra = unidad === "lb" ? 45 : 20; }
  const w = pesoActual(); if (peso && !(w && aUnidad(w.w, w.u) === peso)) anotaPeso(peso, hoyISO());
}
export function anotaPeso(w, f) { const l = E.cuerpo, x = l.find((c) => c.fecha === f); if (x) { x.w = w; x.u = E.ajustes.unidad; } else { l.push({ fecha: f, w, u: E.ajustes.unidad }); l.sort((a, b) => (a.fecha < b.fecha ? -1 : 1)); } }
export function ponRutina(plan) { const r = armaRutina(plan); if (!E.listo) E.rutinas = [r]; else E.rutinas.push(r); E.rutina = r.id; return r; }
export function ajustaMenus(kcal) { for (const p of E.dieta.planes) { const l = p.comidas.flatMap((c) => c.items), t = suma4(l).kcal; if (t) l.forEach((x) => { x.cant = Math.max(0.25, Math.round(((x.cant * kcal) / t) * 4) / 4); }); } }
