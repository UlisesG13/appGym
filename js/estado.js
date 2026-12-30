// Estado y guardado. Cada cambio se escribe en IndexedDB y en localStorage; al abrir gana la copia más reciente.
import { EJERCICIOS, RUTINAS_BASE, REGRESO, ALIMENTOS, PLANES_BASE } from "./datos.js";

export const VERSION = 1;
const BASE = "gym-app", LLAVE = "gym-app:estado";
let cuenta = 0;
export const nuevoId = () => Date.now().toString(36) + (cuenta++).toString(36) + Math.random().toString(36).slice(2, 6);
export const hoyISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const deISO = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
export const sumaDias = (iso, n) => { const d = deISO(iso); d.setDate(d.getDate() + n); return hoyISO(d); };

const armaRutina = (r) => ({ id: nuevoId(), nombre: r.nombre, regreso: r.regreso, inicio: null, dias: r.dias.map((d) => ({ nombre: d.nombre, nota: d.nota, items: d.it.map(([ex, series, reps, descanso, origen, bi]) => ({ id: nuevoId(), ex, series, reps, descanso, origen, bi: !!bi })) })) });
const armaPlan = (p) => ({ id: nuevoId(), nombre: p.nombre, comidas: p.comidas.map(([nombre, hora, ...it]) => ({ id: nuevoId(), nombre, hora, items: it.map(([a, cant]) => itemDe(ALIMENTOS.find((x) => x.id === a), cant)) })) });
export const itemDe = (a, cant) => ({ id: nuevoId(), nombre: a.nombre, porcion: a.porcion, cant, kcal: a.kcal, p: a.p, c: a.c, g: a.g });

export function estadoNuevo() {
  const rutinas = [armaRutina(RUTINAS_BASE.mejorada), armaRutina(RUTINAS_BASE.actual)];
  const planes = PLANES_BASE.map(armaPlan);
  return {
    v: VERSION, rev: 0, disp: nuevoId(), creado: hoyISO(), listo: false,
    ajustes: { unidad: "kg", barra: 20, sonido: true, tema: "auto", copia: null },
    perfil: { estatura: null, edad: null, calculo: null, actividad: 1.55 },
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
  return sem >= 0 && sem < REGRESO.length ? { semana: sem + 1, ...REGRESO[sem] } : null;
}
export function ultima(ex) {
  for (let i = E.sesiones.length - 1; i >= 0; i--) { const it = E.sesiones[i].items.find((x) => x.ex === ex && x.series.some((s) => s.ok)); if (it) return { fecha: E.sesiones[i].fecha, series: it.series.filter((s) => s.ok) }; }
  return null;
}
export const rango = (reps) => { const m = String(reps).match(/\d+/g) || ["10"]; return [Number(m[0]), Number(m[1] || m[0])]; };
// Doble progresión: cuando todas las series llegan al tope de repeticiones, toca subir peso.
export function sugerencia(item) {
  const u = ultima(item.ex), ex = ejercicio(item.ex), [, tope] = rango(item.reps);
  if (!u || ex.medida !== "reps") return null;
  const peso = Math.max(...u.series.map((s) => aUnidad(s.w, s.u) || 0));
  if (u.series.length >= 2 && u.series.every((s) => s.r >= tope)) {
    if (!peso) return { sube: true, peso: 0, texto: `La vez pasada llegaste a ${tope} en todas. Busca una más por serie.` };
    const pierna = ["cuadriceps", "gluteo", "femoral"].includes(ex.musculo), paso = E.ajustes.unidad === "lb" ? (pierna ? 10 : 5) : pierna ? 5 : 2.5;
    return { sube: true, peso: peso + paso, texto: `La vez pasada llegaste a ${tope} en todas. Hoy sube a ${peso + paso} ${E.ajustes.unidad}.` };
  }
  return { sube: false, peso, texto: `Repite el peso y busca llegar a ${tope} en todas las series.` };
}

export function empezar(dia) {
  const r = rutinaActual(), d = r.dias[dia], reg = regreso(r);
  if (r.regreso && !r.inicio) r.inicio = hoyISO();
  E.activa = {
    id: nuevoId(), fecha: hoyISO(), dia, nombre: d.nombre, ini: Date.now(), i: 0,
    items: d.items.map((it) => {
      const prev = ultima(it.ex), sug = sugerencia(it), [min] = rango(it.reps), num = Math.max(1, reg ? Math.max(2, it.series - reg.menos) : it.series);
      return { ...it, nota: "", series: Array.from({ length: num }, (_, k) => { const p = prev && (prev.series[k] || prev.series.at(-1)); return { w: sug && sug.sube && sug.peso ? sug.peso : p ? aUnidad(p.w, p.u) : null, u: E.ajustes.unidad, r: sug && sug.sube && sug.peso ? min : p ? p.r : min, ok: false }; }) };
    }),
  };
  guardar();
}
export function terminar() {
  const a = E.activa; if (!a) return null;
  const items = a.items.map((it) => ({ ex: it.ex, nota: it.nota, series: it.series.filter((s) => s.ok) })).filter((it) => it.series.length);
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
export function metas() { // Mifflin-St Jeor por actividad; solo opciones moderadas
  const { estatura: h, edad: a, calculo: k, actividad: f } = E.perfil, w = pesoActual();
  if (!h || !a || !k || !w || a < 18) return null;
  const kg = enKg(w.w, w.u), mant = (10 * kg + 6.25 * h - 5 * a + (k === "h" ? 5 : -161)) * f;
  const arma = (nombre, nota, x) => { const kcal = Math.max(META_MIN, Math.round((mant * x) / 50) * 50), p = Math.round((kg * 1.8) / 5) * 5, g = Math.round((kcal * 0.27) / 9 / 5) * 5; return { nombre, nota, kcal, p, g, c: Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4 / 5) * 5) }; };
  return [arma("Mantener y recomponer", "Ganar músculo poco a poco sin subir de peso. Buen punto de partida.", 1), arma("Ganar músculo", "Un poco arriba de lo que gastas.", 1.08), arma("Bajar grasa despacio", "Un recorte moderado del 10%.", 0.9)];
}
