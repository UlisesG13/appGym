// Copia opcional en la cuenta de Claude. Solo existe cuando la app se abre como página de Claude, y solo si la persona la activa.
// Cada teléfono guarda su propia copia, así dos personas con la misma cuenta no se pisan.
import { E, validar, resumen, hoyISO } from "./estado.js";
export const enClaude = typeof window !== "undefined" && !!(window.GYM_EN_CLAUDE || window.claude);
const usa = async (n) => { try { return (window.claude && (await window.claude.use(n))) || null; } catch (e) { return null; } };
const TROZO = 90000;
let db = null, reloj = 0, turno = Promise.resolve();
export const nube = { lista: false, fecha: null, error: false };
export async function abrirNube() { if (!enClaude) return false; db = await usa("db"); nube.lista = !!db; return nube.lista; }
export async function copias() { // más reciente primero
  if (!db) return [];
  const q = await db.collection("copias").get();
  return q.docs.map((d) => ({ id: d.id, ...d.data() })).filter((d) => d.rev && d.n).sort((a, b) => b.rev - a.rev);
}
async function sube(foto) {
  const t = JSON.stringify(foto), ref = db.doc("copias/" + foto.disp), antes = await ref.get(), lado = antes.exists && antes.data().lado === "a" ? "b" : "a", n = Math.ceil(t.length / TROZO);
  for (let i = 0; i < n; i++) await ref.collection("partes").doc(`${lado}-${i}`).set({ t: t.slice(i * TROZO, (i + 1) * TROZO) });
  await ref.set({ rev: foto.rev, fecha: hoyISO(), resumen: resumen(foto), lado, n }); // el índice va al final: si algo se corta, sigue valiendo la copia anterior
  nube.fecha = new Date(); nube.error = false;
}
export function subirLuego(foto, espera = 6000) {
  if (!db || !E.ajustes.copia || !foto.listo) return;
  clearTimeout(reloj); reloj = setTimeout(() => { turno = turno.then(() => sube(foto)).catch(() => { nube.error = true; }); }, espera);
}
export async function bajar(c) {
  let t = ""; for (let i = 0; i < c.n; i++) { const d = await db.doc(`copias/${c.id}/partes/${c.lado}-${i}`).get(); if (!d.exists) throw new Error("La copia está incompleta."); t += d.data().t; }
  return validar(JSON.parse(t));
}
export async function guardaArchivo(nombre, texto) { // true: entregado · false: cancelado · null: aquí no se puede
  const tipo = "application/json";
  if (enClaude) { const d = await usa("downloads"); if (!d) return null; try { await d.save({ filename: nombre, data: new Blob([texto], { type: tipo }) }); return true; } catch (e) { return false; } }
  try { const f = new File([texto], nombre, { type: tipo }); if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return true; } } catch (e) { if (e && e.name === "AbortError") return false; }
  try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true; } catch (e) { return null; }
}
