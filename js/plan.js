// Arma rutinas a partir del perfil: nivel, días, meta, equipo y zonas que la persona quiere trabajar más.
// No toca el estado: recibe un perfil y devuelve una rutina lista para guardar.
import { EJERCICIOS, MUSCULOS } from "./datos.js";

const EJ = new Map(EJERCICIOS.map((e) => [e.id, e]));
export const EQUIPOS = { maquina: "Máquinas", polea: "Poleas", barra: "Barra, discos y rack", mancuerna: "Mancuernas", banco: "Banco", colgar: "Barra para dominadas o paralelas" };
export const LUGARES = [
  { id: "completo", nombre: "Gym completo", nota: "Con máquinas, poleas y peso libre.", trae: Object.keys(EQUIPOS) },
  { id: "clasico", nombre: "Gym sencillo, a la antigua", nota: "Barra, mancuernas y banco. Sin máquinas.", trae: ["barra", "mancuerna", "banco", "colgar"] },
  { id: "mancuernas", nombre: "Mancuernas en casa", nota: "Mancuernas y un banco o silla firme.", trae: ["mancuerna", "banco"] },
  { id: "cuerpo", nombre: "Sin equipo", nota: "Tu peso corporal y una mochila con libros.", trae: [] },
];
export const lugarDe = (eq) => (LUGARES.find((l) => l.trae.length === eq.length && l.trae.every((x) => eq.includes(x))) || {}).id || "";

// Movimientos: por nivel, de lo primero que conviene a lo último que sirve si falta equipo
const P = {
  sentadilla: [["goblet", "prensa", "sentadilla-sumo", "sentadilla-libre", "zancada-atras"], ["sentadilla", "prensa", "hack", "goblet", "bulgara", "sentadilla-libre", "zancada-atras"], ["sentadilla", "hack", "sentadilla-frontal", "hack-barra", "bulgara", "goblet", "sentadilla-libre", "zancada-atras"]],
  cuadri: [["extension-cuadriceps", "subida-banco", "zancada-atras", "silla-pared"], ["extension-cuadriceps", "zancadas", "bulgara", "zancada-atras", "silla-pared"], ["bulgara", "extension-cuadriceps", "zancadas", "zancada-atras", "silla-pared"]],
  bisagra: [["rumano-mancuernas", "puente", "perro-caza"], ["rumano", "rumano-mancuernas", "muerto-una-pierna", "puente-una-pierna"], ["rumano", "buenos-dias", "rumano-mancuernas", "muerto-una-pierna", "puente-una-pierna"]],
  muerto: [["rumano-mancuernas", "puente"], ["sumo", "rumano", "rumano-mancuernas", "muerto-una-pierna"], ["peso-muerto", "sumo", "rumano-mancuernas", "muerto-una-pierna"]],
  femoral: [["curl-femoral", "puente", "rumano-mancuernas"], ["curl-femoral", "muerto-una-pierna", "puente-una-pierna", "rumano-mancuernas"], ["curl-femoral", "muerto-una-pierna", "buenos-dias", "curl-nordico"]],
  gluteo: [["puente", "abductores", "patada-gluteo", "abduccion-pie"], ["hip-thrust", "abductores", "patada-polea", "sentadilla-sumo", "puente-una-pierna", "patada-gluteo", "abduccion-pie"], ["hip-thrust", "patada-polea", "abductores", "sentadilla-sumo", "puente-una-pierna", "patada-gluteo", "abduccion-pie"]],
  empuje: [["press-maquina", "press-mancuernas", "press-piso", "lagartija-inclinada", "lagartija-rodillas"], ["press-banca", "press-mancuernas", "press-piso", "lagartija", "lagartija-inclinada"], ["press-banca", "press-mancuernas", "press-piso", "lagartija", "lagartija-diamante"]],
  inclinado: [["press-inclinado", "press-mancuernas", "press-piso", "lagartija-rodillas", "lagartija-inclinada"], ["press-inclinado", "press-mancuernas", "press-piso", "lagartija-pica", "lagartija"], ["press-inclinado", "press-mancuernas", "press-piso", "lagartija-pica", "lagartija"]],
  pecho: [["contractora", "press-piso", "lagartija-rodillas"], ["cruce-poleas", "contractora", "aperturas", "pulover-mancuerna", "lagartija-inclinada", "lagartija"], ["cruce-poleas", "aperturas", "contractora", "fondos", "pulover-mancuerna", "lagartija-inclinada"]],
  hombro: [["press-hombro", "press-mancuernas-pie", "lagartija-pica"], ["press-hombro", "press-militar", "press-arnold", "press-mancuernas-pie", "lagartija-pica"], ["press-militar", "press-arnold", "press-hombro", "press-mancuernas-pie", "lagartija-pica"]],
  militar: [["press-mancuernas-pie", "press-hombro", "lagartija-pica"], ["press-militar", "press-mancuernas-pie", "lagartija-pica"], ["press-militar", "press-mancuernas-pie", "lagartija-pica"]],
  lateral: [["laterales"], ["laterales", "frontales"], ["laterales", "remo-menton", "frontales"]],
  posterior: [["pajaros-maquina", "face-pull", "pajaros", "superman"], ["face-pull", "pajaros-maquina", "pajaros", "superman"], ["face-pull", "pajaros", "pajaros-maquina", "superman"]],
  jalon: [["jalon", "remo-invertido", "remo-mancuernas", "remo-mochila"], ["jalon", "dominadas", "remo-invertido", "remo-mancuerna", "remo-mancuernas", "remo-mochila"], ["dominadas", "jalon", "remo-invertido", "remo-mancuerna", "remo-mancuernas", "remo-mochila"]],
  remo: [["remo-maquina", "remo-polea", "remo-mancuerna", "remo-mancuernas", "remo-mochila"], ["remo-polea", "remo-mancuerna", "remo-maquina", "remo-invertido", "remo-mancuernas", "remo-mochila"], ["remo-barra", "remo-t", "remo-polea", "remo-mancuerna", "remo-mancuernas", "remo-mochila"]],
  dorsal: [["pulover-polea", "superman"], ["pulover-polea", "pulover-mancuerna", "superman"], ["pulover-polea", "pulover-mancuerna", "superman"]],
  biceps: [["curl-mancuernas", "curl-polea", "curl-martillo", "curl-mochila"], ["curl-barra", "curl-martillo", "curl-polea", "curl-concentrado", "curl-mancuernas", "curl-mochila"], ["curl-barra", "curl-martillo", "curl-concentrado", "curl-polea", "curl-mancuernas", "curl-mochila"]],
  triceps: [["triceps-polea", "patada-triceps", "fondos-banco", "lagartija-rodillas"], ["triceps-polea", "triceps-cabeza", "press-frances", "fondos-banco", "patada-triceps", "lagartija-diamante"], ["press-frances", "triceps-polea", "press-cerrado", "triceps-cabeza", "fondos", "lagartija-diamante", "fondos-banco"]],
  gemelo: [["gemelos", "gemelos-libre"], ["gemelos-smith", "gemelos", "gemelos-burro", "gemelos-libre"], ["gemelos-smith", "gemelos-burro", "gemelos", "gemelos-libre"]],
  core: [["plancha", "bicho-muerto", "perro-caza", "crunch"], ["plancha", "piernas-piso", "giro-ruso", "crunch"], ["piernas-colgado", "plancha", "piernas-piso", "escaladores"]],
  trapecio: [["encogimientos"], ["encogimientos", "encogimientos-barra", "granjero"], ["encogimientos-barra", "encogimientos", "granjero"]],
  agarre: [["granjero"], ["granjero"], ["granjero"]],
  aductor: [["aductores", "sentadilla-sumo"], ["aductores", "sentadilla-sumo"], ["aductores", "sumo", "sentadilla-sumo"]],
  cardio: [["caminadora", "bicicleta", "caminar"], ["bicicleta", "caminadora", "caminar", "cuerda"], ["bicicleta", "caminadora", "caminar", "cuerda"]],
};
// Días: "movimiento.variante", p = principal, a = accesorio, "=5x5" fija series y repeticiones.
// Un * al inicio entra desde intermedio y un + desde avanzado.
const D = {
  CA: ["Cuerpo completo A", "Un ejercicio por zona, primero los que mueven más músculo.", "sentadilla.0p empuje.0p remo.0p femoral.0a lateral.0a *triceps.0a +biceps.0a core.0a"],
  CB: ["Cuerpo completo B", "Hoy empieza la parte de atrás de la pierna y la espalda.", "bisagra.0p jalon.0p hombro.0p cuadri.0a *posterior.0a biceps.0a +triceps.1a core.1a"],
  CC: ["Cuerpo completo C", "Los mismos movimientos con otros ejercicios, para repartir el trabajo.", "sentadilla.1p inclinado.0p remo.1p gluteo.0p *biceps.1a triceps.0a +lateral.0a gemelo.0a"],
  TA: ["Torso A", "Empujar y jalar en la misma sesión, para que todo avance parejo.", "empuje.0p remo.0p hombro.0a jalon.0a triceps.0a biceps.0a +lateral.0a"],
  TB: ["Torso B", "Empieza jalando y cambia el ángulo del pecho.", "jalon.0p inclinado.0p remo.1a pecho.0a lateral.0a *posterior.0a biceps.1a *triceps.1a"],
  PA: ["Pierna A", "Primero cuádriceps con el ejercicio más pesado.", "sentadilla.0p bisagra.0p cuadri.0a femoral.0a gemelo.0a core.0a"],
  PB: ["Pierna B", "Más glúteo y femoral que en el otro día de pierna.", "gluteo.0p sentadilla.1p femoral.1a *gluteo.1a *cuadri.1a gemelo.1a core.1a"],
  EA: ["Empuje: pecho, hombro y tríceps", "Todo lo que empuja va junto, y el tríceps cierra ya caliente.", "empuje.0p hombro.0p inclinado.0a lateral.0a triceps.0a +triceps.1a"],
  EB: ["Empuje B", "El hombro va primero para que también tenga su día fresco.", "hombro.1p inclinado.0p pecho.0a lateral.0a triceps.1a +pecho.1a"],
  JA: ["Jalón: espalda y bíceps", "Un jalón vertical, un remo y al final el bíceps.", "jalon.0p remo.0p dorsal.0a posterior.0a biceps.0a +biceps.1a"],
  JB: ["Jalón B", "Remo primero y otra variante de bíceps.", "remo.1p jalon.1p posterior.1a trapecio.0a biceps.1a +dorsal.0a"],
  W1: ["Pecho", "Todo el volumen de pecho en un día. El abdomen cierra.", "empuje.0p inclinado.0p pecho.0a pecho.1a +pecho.2a core.0a"],
  W2: ["Espalda", "Jalón, remos y un ejercicio para el dorsal.", "jalon.0p remo.0p remo.1a dorsal.0a posterior.0a"],
  W3: ["Pierna", "El día más largo. Los dos primeros son los que más cuentan.", "sentadilla.0p bisagra.0p sentadilla.1a cuadri.0a femoral.0a gemelo.0a"],
  W4: ["Hombro", "Frente, lado y atrás, para un hombro parejo.", "hombro.0p hombro.1a lateral.0a posterior.0a trapecio.0a core.1a"],
  W5: ["Brazo", "Bíceps y tríceps alternados: uno descansa mientras trabaja el otro.", "biceps.0a triceps.0a biceps.1a triceps.1a biceps.2a triceps.2a"],
  K1: ["Pecho y espalda", "Empujar y jalar por turnos, como en los gyms de los años 70.", "empuje.0p jalon.0p inclinado.0p remo.0p pecho.1a dorsal.1a"],
  K2: ["Hombro y brazo", "Primero el hombro y luego brazo en parejas.", "hombro.0p lateral.0a posterior.0a biceps.0a triceps.0a biceps.1a triceps.1a"],
  K3: ["Pierna y abdomen", "Pierna completa y abdomen al final.", "sentadilla.0p bisagra.0p cuadri.0a femoral.0a gemelo.0a core.0a"],
  F1: ["Fuerza A", "Tres levantamientos pesados y ya. Alterna A y B: si esta semana hiciste A, B, A, la próxima haz B, A, B.", "sentadilla.0p=5x5 empuje.0p=5x5 remo.0p=5x5 core.0a"],
  F2: ["Fuerza B", "El peso muerto lleva una sola serie pesada, después de calentar bien.", "sentadilla.0p=5x5 militar.0p=5x5 muerto.0p=1x5 core.1a"],
  V1: ["Torso pesado", "Pocas repeticiones y descansos largos.", "empuje.0p=4x4-6 remo.0p=4x4-6 hombro.0p=3x6-8 jalon.0p=3x6-8 biceps.0a triceps.0a"],
  V2: ["Pierna pesada", "Pocas repeticiones y descansos largos.", "sentadilla.0p=4x4-6 muerto.0p=3x4-6 cuadri.0a femoral.0a gemelo.0a core.0a"],
  V3: ["Torso con volumen", "Más repeticiones y menos peso que el otro día de torso.", "inclinado.0p jalon.1p pecho.0a remo.1a lateral.0a biceps.1a triceps.1a"],
  V4: ["Pierna con volumen", "Más repeticiones y menos peso que el otro día de pierna.", "sentadilla.1p gluteo.0p cuadri.1a femoral.1a gemelo.1a core.1a"],
  G1: ["Glúteo y femoral", "Empieza con el ejercicio que más carga el glúteo.", "gluteo.0p bisagra.0p femoral.0a gluteo.1a gluteo.2a core.0a"],
  G2: ["Glúteo y cuádriceps", "Sentadilla primero y glúteo después.", "sentadilla.0p gluteo.0p cuadri.0a cuadri.1a gluteo.1a gemelo.0a"],
  G3: ["Torso y abdomen", "Espalda, pecho y hombro, para que el cuerpo avance parejo.", "jalon.0p empuje.0p remo.0a hombro.0a lateral.0a triceps.0a biceps.0a"],
  G4: ["Glúteo ligero y torso", "Menos peso y más control que en los otros días.", "gluteo.1p remo.0p inclinado.0a gluteo.2a posterior.0a core.1a"],
  GA: ["Completo con glúteo A", "Glúteo primero, y una pasada por todo lo demás.", "gluteo.0p sentadilla.0p remo.0p empuje.0a gluteo.1a core.0a"],
  GB: ["Completo con glúteo B", "La parte de atrás de la pierna lleva el trabajo pesado.", "bisagra.0p gluteo.1p jalon.0p hombro.0a femoral.0a core.1a"],
  GC: ["Completo con glúteo C", "Glúteo desde otro ángulo.", "sentadilla.1p gluteo.0p remo.1p cuadri.1a gluteo.2a lateral.0a"],
  L: ["Cardio y abdomen", "Día suave: suma movimiento sin quitarle recuperación a las pesas.", "cardio.0a core.0a core.1a"],
};

// Las rutinas que más se usan, descritas con palabras propias. "para": quién suele elegirlas; cualquiera puede usarlas.
export const PLANTILLAS = [
  { id: "completo", nombre: "Cuerpo completo", para: "todos", nivel: 1, dias: { 1: ["CA"], 2: ["CA", "CB"], 3: ["CA", "CB", "CC"], 4: ["CA", "L", "CB", "CC"] }, texto: "Trabajas todo el cuerpo cada vez que vas. Es la forma más simple de empezar y la que mejor aguanta si faltas un día." },
  { id: "torso-pierna", nombre: "Torso y pierna", para: "todos", nivel: 1, dias: { 2: ["TA", "PA"], 3: ["TA", "PA", "CC"], 4: ["TA", "PA", "TB", "PB"] }, texto: "Divide el cuerpo en dos y pasas dos veces por cada mitad. Es de las divisiones que más registra la gente en apps de pesas." },
  { id: "epj", nombre: "Empuje, jalón y pierna", para: "todos", nivel: 2, dias: { 3: ["EA", "JA", "PA"], 5: ["EA", "JA", "PA", "TB", "PB"], 6: ["EA", "JA", "PA", "EB", "JB", "PB"] }, texto: "Agrupa los músculos que trabajan juntos. Con tres días pasas una vez por semana por cada uno; con seis, dos veces." },
  { id: "musculo", nombre: "Un músculo por día", para: "hombre", nivel: 2, dias: { 5: ["W1", "W2", "W3", "W4", "W5"] }, texto: "La división clásica de los gyms: un grupo grande cada día, con mucho trabajo. Pide buena asistencia, porque si faltas, ese músculo espera una semana." },
  { id: "clasica", nombre: "Pecho con espalda, estilo clásico", para: "hombre", nivel: 3, clasico: true, dias: { 3: ["K1", "K2", "K3"], 6: ["K1", "K2", "K3", "K1", "K2", "K3"] }, texto: "Pecho con espalda, hombro con brazo y pierna aparte, con barra y mancuernas. Seis días es mucho trabajo: es para quien ya lleva años." },
  { id: "cinco", nombre: "Fuerza 5×5", para: "hombre", nivel: 2, fuerza: true, dias: { 3: ["F1", "F2", "F1"] }, pide: ["barra", "banco"], texto: "Cinco series de cinco en pocos ejercicios de barra. Sirve para subir fuerza en los básicos con sesiones fáciles de recordar." },
  { id: "fuerza-volumen", nombre: "Fuerza y volumen", para: "todos", nivel: 2, fuerza: true, dias: { 4: ["V1", "V2", "V3", "V4"] }, texto: "Dos días pesados y dos con más repeticiones. Para quien quiere subir fuerza sin dejar de ganar músculo." },
  { id: "gluteo-completo", nombre: "Completo con más glúteo", para: "mujer", nivel: 1, dias: { 2: ["GA", "GB"], 3: ["GA", "GB", "GC"] }, texto: "Tres días de cuerpo completo donde glúteo y pierna van primero. Buena para empezar." },
  { id: "gluteo", nombre: "Glúteo y pierna", para: "mujer", nivel: 2, dias: { 4: ["G1", "G3", "G2", "G4"], 5: ["G1", "G3", "G2", "L", "G4"] }, texto: "Tres pasadas de glúteo a la semana, cada una distinta, y torso completo para que el cuerpo avance parejo." },
  { id: "cardio-pesas", nombre: "Pesas y cardio", para: "todos", nivel: 1, dias: { 4: ["CA", "L", "CB", "CC"], 5: ["CA", "L", "CB", "L", "CC"], 6: ["CA", "L", "CB", "L", "CC", "L"] }, texto: "Días de cuerpo completo con días suaves en medio. Popular para bajar grasa y para quien quiere moverse casi diario sin acabar molido." },
  { id: "mixta", nombre: "Cinco días mixta", para: "todos", nivel: 2, dias: { 5: ["TA", "PA", "EB", "JB", "PB"] }, texto: "Torso y pierna al inicio de la semana, y empuje, jalón y pierna al final. Dos pasadas por casi todo en cinco días." },
  { id: "antigua", nombre: "A la antigua, sin máquinas", para: "todos", nivel: 2, clasico: true, equipo: ["barra", "mancuerna", "banco", "colgar"], dias: { 3: ["CA", "CB", "CC"], 4: ["TA", "PA", "TB", "PB"] }, texto: "Barra, mancuernas y peso corporal, con ejercicios de toda la vida como el remo en T, el pulóver y los fondos." },
  { id: "mancuernas", nombre: "Solo mancuernas", para: "todos", nivel: 1, equipo: ["mancuerna", "banco"], dias: { 2: ["CA", "CB"], 3: ["CA", "CB", "CC"], 4: ["TA", "PA", "TB", "PB"] }, texto: "Un par de mancuernas y algo firme donde apoyarte. Funciona en casa o cuando el gym está lleno." },
  { id: "casa", nombre: "En casa sin equipo", para: "todos", nivel: 1, equipo: [], dias: { 2: ["CA", "CB"], 3: ["CA", "CB", "CC"], 4: ["CA", "L", "CB", "CC"] }, texto: "Peso corporal y una mochila cargada con libros. Cuando algo se vuelva fácil, haz más repeticiones o baja más lento." },
];
export const plantilla = (id) => PLANTILLAS.find((x) => x.id === id);

const nivelDe = (p) => Math.min(3, Math.max(1, p.nivel || 1));
const menor = (p) => p.edad != null && p.edad < 18;
export const equipoDe = (p) => p.equipo || Object.keys(EQUIPOS);
const sirve = (e, eq) => e.pide.every((x) => eq.includes(x));

// Opciones de un movimiento con el equipo y el nivel de la persona
function opciones(mov, niv, eq, clasico) {
  const l = P[mov][niv - 1].map((id) => EJ.get(id)).filter((e) => sirve(e, eq));
  // la cuerda no se propone sola: hay que tener una
  const bien = l.filter((e) => e.nivel <= niv && e.id !== "cuerda"), r = bien.length ? bien : l;
  return clasico ? [...r].sort((a, b) => b.clasico - a.clasico) : r;
}
const CUERPO_REPS = { dominadas: "5-10", fondos: "6-12", "remo-invertido": "8-12", "lagartija-diamante": "6-12", "lagartija-pica": "6-10", lagartija: "8-15", "lagartija-rodillas": "8-12", "lagartija-inclinada": "8-15", "curl-nordico": "4-8", "piernas-colgado": "8-15" };
const LARGAS = new Set(["laterales", "pajaros", "pajaros-maquina", "face-pull", "abductores", "aductores", "gemelos-libre", "gemelos-burro", "abduccion-pie", "patada-gluteo", "patada-polea", "sentadilla-libre", "puente", "superman"]);
function receta(e, tipo, fija, p, tpl, cod = "", total = 0) { // [series, repeticiones, descanso]
  const n = p.nivel || 1, meta = p.meta || "musculo", prin = tipo === "p";
  if (e.musculo === "cardio") return [1, cod === "L" ? (n === 1 ? "20-30" : "25-40") : meta === "musculo" || meta === "fuerza" ? "10" : n === 1 ? "10-15" : "15-20", 60];
  let s = prin ? (n >= 3 ? 4 : 3) : n === 1 ? 2 : 3;
  if (n === 4 && !prin && e.musculo !== "abdomen") s = 4;
  if (total >= 6 && s > 3 && !(n === 4 && prin)) s = 3; // seis días ya suman bastante
  if (e.medida === "seg") return [Math.min(3, s), ["20-30", "30-45", "40-60", "45-75"][n - 1], 60];
  if (fija && !menor(p) && e.equipo !== "barra") return [Math.min(4, +fija[0] + (+fija[0] < 3 ? 2 : 0)), "6-8", 120];
  if (fija && !menor(p)) return [+fija[0], fija[1], +fija[1].split("-")[0] <= 5 ? 180 : 120];
  if (CUERPO_REPS[e.id]) return [s, CUERPO_REPS[e.id], prin ? 120 : 75];
  if (!prin && (LARGAS.has(e.id) || e.pide.length === 0)) return [s, "12-20", 60];
  if (e.pide.length === 0) return [s, n >= 3 && e.id === "sentadilla-libre" ? "20-30" : "12-20", 75];
  const fuerza = e.equipo === "barra" && !["V3", "V4"].includes(cod) && (meta === "fuerza" || (tpl && tpl.fuerza));
  let r;
  if (prin) r = menor(p) ? "8-12" : meta === "salud" ? "10-15" : n === 1 ? "8-12" : fuerza ? (n === 2 ? "5-8" : "4-6") : ["musculo", "fuerza"].includes(meta) ? "6-10" : "8-12";
  else r = n === 1 || meta === "salud" ? "10-15" : fuerza ? "8-12" : "10-15";
  const [lo] = r.split("-").map(Number);
  return [s, r, prin ? (lo <= 5 ? 180 : lo <= 6 ? 150 : n === 1 ? 90 : 120) : 75];
}
const REGION = { pecho: "t", espalda: "t", hombro: "t", biceps: "t", triceps: "t", trapecio: "t", cuadriceps: "p", femoral: "p", gluteo: "p", aductor: "p", pantorrilla: "p", abdomen: "x" };
const MOV = { pecho: "pecho", espalda: "remo", hombro: "lateral", biceps: "biceps", triceps: "triceps", trapecio: "trapecio", cuadriceps: "cuadri", femoral: "femoral", gluteo: "gluteo", aductor: "aductor", pantorrilla: "gemelo", abdomen: "core" };

function armaDia(cod, p, tpl, eq, giro, usados, total) {
  const [nombre, nota, slots] = D[cod], n = Math.max(nivelDe(p), tpl.nivel || 1), it = [];
  for (const sl of slots.split(" ")) {
    const m = sl.match(/^([*+]?)([a-z]+)\.(\d)([pa])(?:=(\d+)x([\d-]+))?$/), desde = m[1] === "+" ? 3 : m[1] === "*" ? 2 : 1;
    if ((p.nivel || 1) < desde) continue;
    const ops = opciones(m[2], m[2] === "core" || m[2] === "cardio" ? nivelDe(p) : n, eq, tpl.clasico || p.clasico).filter((e) => !it.some((x) => x.ex === e.id)); if (!ops.length) continue;
    let k = +m[3] + (m[4] === "a" || giro ? giro : 0); // "otra versión" recorre las opciones
    if (n >= 2 && m[4] === "a" && usados.has(ops[k % ops.length].id) && ops.length > 1) { const j = ops.findIndex((e) => !usados.has(e.id)); if (j >= 0) k = j; }
    const e = ops[k % ops.length], [series, reps, descanso] = receta(e, m[4], m[5] && [m[5], m[6]], p, tpl, cod, total);
    usados.add(e.id); it.push({ ex: e.id, series, reps, descanso, origen: "t", bi: false });
  }
  if (n >= 3 || cod === "W5") for (let i = 0; i < it.length - 1; i++) { // brazo en biseries, para ahorrar tiempo
    const a = EJ.get(it[i].ex).musculo, b = EJ.get(it[i + 1].ex).musculo;
    if (!(it[i - 1] && it[i - 1].bi) && ((a === "biceps" && b === "triceps") || (a === "triceps" && b === "biceps"))) it[i].bi = true;
  }
  return { nombre, nota, it, cod };
}
export function volumen(dias) { // series por músculo a la semana; los que ayudan cuentan la mitad
  const v = {}; for (const d of dias) for (const i of d.it) { const e = EJ.get(i.ex); if (!e || e.musculo === "cardio") continue; v[e.musculo] = (v[e.musculo] || 0) + i.series; e.otros.forEach((o) => { if (o !== "cardio") v[o] = (v[o] || 0) + i.series / 2; }); } return v;
}
export const minutosDia = (it) => Math.round((it.reduce((s, i) => { const e = EJ.get(i.ex), r = parseInt(i.reps, 10) || 10; if (e && e.medida === "min") return s + r * 60; return s + i.series * ((e && e.medida === "seg" ? r : 40) + (i.bi ? 15 : i.descanso)) + 45; }, 0) / 60 + 6) / 5) * 5;

const REPARTO = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
const orden = (d) => (d + 6) % 7;
export const repartoDe = (n) => REPARTO[n] || REPARTO[3];
function secuencia(tpl, elegidos) { // usa los días que marcó; si la rutina pide otra cantidad, busca la más cercana
  const n = elegidos.length, tiene = Object.keys(tpl.dias).map(Number), c = tpl.dias[n] ? n : tiene.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) || (Math.abs(b - n) === Math.abs(a - n) && b < a) ? b : a));
  return { cods: tpl.dias[c], dias: c === n ? [...elegidos].sort((a, b) => orden(a) - orden(b)) : REPARTO[c] };
}

export function recomendar(p) {
  const n = Math.min(6, Math.max(1, (p.dias || [1, 3, 5]).length)), niv = p.nivel || 1, meta = p.meta, eq = equipoDe(p), barra = eq.includes("barra") && eq.includes("banco"), gl = (p.enfoque || []).some((x) => x === "gluteo" || x === "femoral");
  if (n === 1) return "completo";
  if (n <= 3 && gl) return "gluteo-completo";
  if (n === 2) return "completo";
  if (n === 3) return meta === "fuerza" && niv >= 2 && barra && !menor(p) ? "cinco" : "completo";
  if (n === 4) { if (gl && niv >= 2) return "gluteo"; if (meta === "fuerza" && niv >= 2 && !menor(p)) return "fuerza-volumen"; if ((meta === "grasa" || meta === "salud") && niv === 1) return "cardio-pesas"; return "torso-pierna"; }
  if (niv === 1 || meta === "salud") return "cardio-pesas";
  if (n === 5) return gl ? "gluteo" : meta === "grasa" && niv === 2 ? "cardio-pesas" : "mixta";
  return "epj";
}

const METAN = { musculo: "Ganar músculo", recomposicion: "Recomposición", grasa: "Bajar grasa", fuerza: "Fuerza", salud: "Salud" };
export function armar(p, id = recomendar(p), giro = 0) {
  const tpl = plantilla(id) || plantilla("completo"), niv = p.nivel || 1, eq = tpl.equipo ? tpl.equipo : equipoDe(p);
  const { cods, dias: donde } = secuencia(tpl, p.dias && p.dias.length ? p.dias : [1, 3, 5]), usados = new Set();
  const dias = Array.from({ length: 7 }, () => ({ nombre: "Descanso", nota: "", it: [] }));
  cods.forEach((c, i) => { dias[donde[i]] = armaDia(c, p, tpl, eq, giro, usados, cods.length); });
  const deps = donde.map((d) => dias[d]);
  // Zonas que quiere trabajar más: un ejercicio extra en el día con más espacio y una serie más en otro
  for (const m of (p.enfoque || []).slice(0, 2)) {
    const cabe = deps.filter((d) => d.cod !== "L" && d.it.some((i) => { const r = REGION[EJ.get(i.ex).musculo]; return m === "abdomen" || r === REGION[m]; })).sort((a, b) => a.it.length - b.it.length);
    const ya = deps.flatMap((d) => d.it).filter((i) => EJ.get(i.ex).musculo === m); if (ya[0] && !(tpl.fuerza && ya[0].descanso >= 180)) ya[0].series = Math.min(5, ya[0].series + 1);
    if (m === "gluteo" && tpl.id.startsWith("gluteo")) continue; // esa rutina ya lo trae
    for (const d of cabe) {
      if (d.it.length >= (niv === 1 ? 7 : 8)) continue;
      const ops = opciones(MOV[m], nivelDe(p), eq, tpl.clasico).filter((e) => !d.it.some((x) => x.ex === e.id)); if (!ops.length) continue;
      const e = ops.find((x) => !usados.has(x.id)) || ops[0], [series, reps, descanso] = receta(e, "a", null, p, tpl); usados.add(e.id);
      const pos = d.it.findIndex((x) => ["abdomen", "cardio"].includes(EJ.get(x.ex).musculo)); d.it.splice(pos < 0 ? d.it.length : pos, 0, { ex: e.id, series, reps, descanso, origen: "t", bi: false }); break;
    }
  }
  // Cardio al final según la meta
  const cada = { grasa: 1, salud: 1, recomposicion: 2 }[p.meta];
  if (cada) deps.forEach((d, i) => { if (d.cod === "L" || i % cada || d.it.length > 8) return; const e = opciones("cardio", nivelDe(p), eq)[(i + giro) % Math.max(1, opciones("cardio", nivelDe(p), eq).length)]; if (e) { const [series, reps, descanso] = receta(e, "a", null, p, tpl); d.it.push({ ex: e.id, series, reps, descanso, origen: "t", bi: false }); } });
  const n = donde.length, mismo = !p.dias || p.dias.length === n;
  return { plantilla: tpl.id, nombre: `${tpl.nombre}, ${n} ${n === 1 ? "día" : "días"}`, regreso: niv === 1 ? "nuevo" : p.pausa ? true : false, dias, donde, volumen: volumen(dias), minutos: Math.max(...deps.map((d) => minutosDia(d.it))), mismo, porque: porque(p, tpl, n, mismo), meta: METAN[p.meta] || "" };
}
function porque(p, tpl, n, mismo) {
  const niv = p.nivel || 1, l = [], nd = (p.dias || []).length;
  if (!mismo) l.push(`Esta rutina es de ${n} días y marcaste ${nd}. La acomodé entre semana; puedes mover los días en Rutina.`);
  l.push(tpl.texto);
  if (niv === 1) l.push("Pocos ejercicios y fáciles de aprender. Las primeras cuatro semanas suben poco a poco.");
  else if (p.pausa) l.push("Como vienes de una pausa, arrancas con cuatro semanas graduales.");
  else if (niv >= 3) l.push("Lleva más series y ejercicios menos comunes, porque tu cuerpo ya necesita más para seguir avanzando.");
  if (niv === 1 && nd >= 5) l.push("Al empezar, más días de pesas no te hacen avanzar más rápido. Por eso hay días suaves en medio.");
  if (p.meta === "grasa") l.push("Las pesas cuidan el músculo mientras bajas grasa, y el cardio va al final para no quitarles energía.");
  if (p.meta === "fuerza" && niv === 1) l.push("Para ganar fuerza primero toca dominar la técnica; por eso todavía no hay series de pocas repeticiones.");
  if (menor(p)) l.push("Antes de los 18 conviene entrenar con alguien que sepa, con repeticiones medias y sin buscar tu máximo.");
  if ((p.enfoque || []).length) l.push(`Hay trabajo extra de ${p.enfoque.map((m) => MUSCULOS[m].toLowerCase()).join(" y ")}.`);
  return l;
}
// Cambios parecidos que sí se pueden hacer con el equipo de la persona
export function parecidos(id, p) {
  const e = EJ.get(id); if (!e) return [];
  const eq = equipoDe(p), fam = Object.keys(P).filter((m) => P[m].some((l) => l.includes(id))), s = new Set(fam.flatMap((m) => P[m].flat())); s.delete(id);
  return [...s].map((x) => EJ.get(x)).filter((x) => sirve(x, eq) && x.musculo === e.musculo && x.nivel <= nivelDe(p) + 1).sort((a, b) => Math.abs(a.nivel - e.nivel) - Math.abs(b.nivel - e.nivel)).slice(0, 5);
}
export const tengo = (e, p) => sirve({ pide: e.pide || [] }, equipoDe(p));
