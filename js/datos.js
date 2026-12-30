// Catálogo base. Todo lo que el usuario cambia vive aparte, en estado.js.
export const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const MUSCULOS = {
  pecho: "Pecho", espalda: "Espalda", hombro: "Hombro", biceps: "Bíceps", triceps: "Tríceps", cuadriceps: "Cuádriceps",
  femoral: "Femoral", gluteo: "Glúteo", aductor: "Aductor", pantorrilla: "Gemelos", abdomen: "Abdomen", trapecio: "Trapecio", cardio: "Cardio",
};
// id: [nombre, músculo principal, otros músculos, animación, equipo, medida, pasos]
const E = {
  "press-banca": ["Press de banca plano", "pecho", "triceps hombro", "banca", "barra", "reps", ["Junta los omóplatos y apoya bien los pies.", "Baja la barra al centro del pecho con los codos a unos 45 grados.", "Empuja hacia arriba y un poco hacia atrás, sin despegar la espalda alta."]],
  "press-inclinado": ["Press inclinado con mancuernas", "pecho", "hombro triceps", "inclinado", "mancuerna", "reps", ["Pon el banco entre 20 y 30 grados.", "Baja las mancuernas a los lados del pecho hasta sentir estiramiento.", "Sube juntándolas sin chocarlas."]],
  "press-maquina": ["Press de pecho en máquina", "pecho", "triceps", "press-maquina", "maquina", "reps", ["Ajusta el asiento para que los agarres queden a media altura del pecho.", "Empuja sin encoger los hombros.", "Regresa lento hasta sentir el estiramiento."]],
  "cruce-poleas": ["Cruce de poleas", "pecho", "", "cruce", "polea", "reps", ["Da un paso al frente con las poleas arriba.", "Junta las manos frente al abdomen, con los codos apenas doblados.", "Aprieta un segundo y abre lento."]],
  "contractora": ["Contractora de pecho (pec deck)", "pecho", "", "pecdeck", "maquina", "reps", ["Codos a la altura del pecho.", "Cierra pensando en juntar los codos, no las manos.", "Abre lento hasta sentir el estiramiento, sin dolor en el hombro."]],
  "lagartija": ["Lagartijas", "pecho", "triceps abdomen", "flexion", "cuerpo", "reps", ["Cuerpo en línea recta de cabeza a talones.", "Baja hasta casi tocar el piso.", "Sube sin dejar caer la cadera."]],
  "fondos": ["Fondos en paralelas", "triceps", "pecho", "fondos", "cuerpo", "reps", ["Inclínate un poco al frente.", "Baja hasta que el codo llegue a unos 90 grados.", "Sube sin encoger los hombros."]],
  "dominadas": ["Dominadas", "espalda", "biceps", "dominada", "cuerpo", "reps", ["Cuélgate con agarre un poco más ancho que los hombros.", "Lleva los codos hacia las costillas hasta pasar la barbilla.", "Baja controlado hasta estirar los brazos."]],
  "jalon": ["Jalón al pecho", "espalda", "biceps", "jalon", "polea", "reps", ["Fija las piernas bajo el rodillo y saca el pecho.", "Lleva la barra a la parte alta del pecho jalando con los codos.", "Sube lento hasta estirar por completo."]],
  "remo-maquina": ["Remo en máquina", "espalda", "biceps", "remo-maquina", "maquina", "reps", ["Pecho pegado al respaldo.", "Jala los codos hacia atrás y junta los omóplatos.", "Regresa lento dejando que la espalda se estire."]],
  "remo-polea": ["Remo sentado en polea", "espalda", "biceps", "remo-polea", "polea", "reps", ["Espalda recta y rodillas un poco dobladas.", "Lleva el agarre al abdomen.", "Estira los brazos sin redondear la espalda baja."]],
  "remo-barra": ["Remo con barra", "espalda", "biceps", "remo-barra", "barra", "reps", ["Inclina el torso con la espalda recta.", "Jala la barra hacia el ombligo.", "Baja controlado sin levantar el torso."]],
  "remo-mancuerna": ["Remo a una mano", "espalda", "biceps", "remo-mancuerna", "mancuerna", "reps", ["Apoya una mano en el banco.", "Lleva el codo hacia la cadera.", "Baja hasta estirar el dorsal."]],
  "pulover-polea": ["Pulóver en polea alta", "espalda", "", "pulover", "polea", "reps", ["Brazos casi rectos y torso un poco inclinado.", "Baja la barra en arco hasta los muslos.", "Sube lento hasta sentir el estiramiento del dorsal."]],
  "face-pull": ["Jalón a la cara", "hombro", "espalda", "facepull", "polea", "reps", ["Polea a la altura de la frente, con cuerda.", "Jala hacia la cara abriendo los codos.", "Aprieta atrás un segundo."]],
  "press-hombro": ["Press de hombro con mancuernas", "hombro", "triceps", "press-hombro", "mancuerna", "reps", ["Respaldo casi vertical y abdomen firme.", "Sube las mancuernas sin arquear la espalda.", "Baja hasta la altura de las orejas."]],
  "press-militar": ["Press militar de pie", "hombro", "triceps", "militar", "barra", "reps", ["Aprieta glúteos y abdomen.", "Sube la barra pegada a la cara.", "Termina con la barra sobre la cabeza."]],
  "laterales": ["Elevaciones laterales", "hombro", "", "lateral", "mancuerna", "reps", ["Codos apenas doblados.", "Sube hasta la altura del hombro, sin balancearte.", "Baja en unos tres segundos."]],
  "pajaros-maquina": ["Pájaros en máquina", "hombro", "espalda", "inverso", "maquina", "reps", ["Siéntate viendo hacia el respaldo.", "Abre los brazos con los codos casi rectos.", "Cierra lento sin soltar la tensión."]],
  "encogimientos": ["Encogimientos con mancuernas", "trapecio", "", "encoger", "mancuerna", "reps", ["Brazos rectos a los lados.", "Sube los hombros hacia las orejas.", "Pausa arriba y baja lento."]],
  "curl-polea": ["Curl en polea baja", "biceps", "", "curl-polea", "polea", "reps", ["Codos pegados a los costados.", "Sube sin mover los hombros.", "Baja lento hasta estirar el brazo."]],
  "curl-barra": ["Curl con barra", "biceps", "", "curl", "barra", "reps", ["Agarre al ancho de los hombros.", "Sube sin balancear el cuerpo.", "Baja en unos tres segundos."]],
  "curl-martillo": ["Curl martillo", "biceps", "", "martillo", "mancuerna", "reps", ["Palmas viéndose entre sí.", "Sube con el codo quieto.", "Baja controlado hasta estirar."]],
  "triceps-polea": ["Extensión de tríceps en polea", "triceps", "", "triceps-polea", "polea", "reps", ["Codos pegados al cuerpo.", "Baja hasta estirar por completo.", "Sube solo el antebrazo."]],
  "triceps-cabeza": ["Extensión sobre la cabeza", "triceps", "", "triceps-cabeza", "mancuerna", "reps", ["Codos apuntando al techo.", "Baja detrás de la cabeza hasta sentir el estiramiento.", "Sube sin abrir los codos."]],
  "press-frances": ["Press francés", "triceps", "", "frances", "barra", "reps", ["Acostado, brazos un poco inclinados hacia atrás.", "Baja la barra hacia la frente doblando solo el codo.", "Estira sin mover los hombros."]],
  "hack": ["Sentadilla hack", "cuadriceps", "gluteo", "hack", "maquina", "reps", ["Espalda y cadera pegadas al respaldo.", "Baja hasta donde controles sin despegar la cadera.", "Empuja con todo el pie."]],
  "sentadilla": ["Sentadilla con barra", "cuadriceps", "gluteo", "sentadilla", "barra", "reps", ["Barra sobre los trapecios y abdomen firme.", "Baja con las rodillas en dirección de los pies.", "Sube empujando el piso."]],
  "prensa": ["Prensa de pierna", "cuadriceps", "gluteo", "prensa", "maquina", "reps", ["Pies al ancho de la cadera.", "Baja sin que la espalda baja se despegue.", "Empuja sin bloquear las rodillas de golpe."]],
  "extension-cuadriceps": ["Extensión de cuádriceps", "cuadriceps", "", "extension", "maquina", "reps", ["Rodilla alineada con el eje de la máquina.", "Estira por completo y aprieta un segundo.", "Baja lento."]],
  "curl-femoral": ["Curl femoral acostado", "femoral", "", "femoral", "maquina", "reps", ["Cadera pegada al banco.", "Lleva los talones hacia el glúteo.", "Baja en unos tres segundos."]],
  "rumano": ["Peso muerto rumano", "femoral", "gluteo espalda", "rumano", "barra", "reps", ["Rodillas apenas dobladas y espalda recta.", "Lleva la cadera hacia atrás con la barra pegada a las piernas.", "Sube apretando el glúteo."]],
  "peso-muerto": ["Peso muerto", "espalda", "gluteo femoral", "muerto", "barra", "reps", ["Barra sobre la mitad del pie.", "Tensa la espalda antes de despegar.", "Sube empujando el piso y termina erguido."]],
  "hip-thrust": ["Hip thrust", "gluteo", "femoral", "hipthrust", "barra", "reps", ["Espalda alta apoyada en el banco.", "Sube la cadera hasta quedar en línea recta.", "Aprieta un segundo arriba."]],
  "zancadas": ["Zancadas con mancuernas", "cuadriceps", "gluteo", "zancada", "mancuerna", "reps", ["Paso largo y torso erguido.", "Baja hasta que la rodilla de atrás casi toque el piso.", "Empuja con el pie de adelante."]],
  "abductores": ["Abductores en máquina", "gluteo", "", "abductor", "maquina", "reps", ["Espalda apoyada.", "Abre las piernas y aprieta un segundo.", "Cierra lento sin que choque el peso."]],
  "aductores": ["Aductores en máquina", "aductor", "", "aductor", "maquina", "reps", ["Empieza con una apertura cómoda.", "Cierra las piernas apretando.", "Abre lento."]],
  "gemelos-smith": ["Gemelos en Smith", "pantorrilla", "", "gemelos-smith", "maquina", "reps", ["Punta del pie sobre un disco o escalón.", "Baja el talón hasta sentir el estiramiento.", "Sube lo más alto que puedas y pausa."]],
  "gemelos": ["Gemelos con mancuernas", "pantorrilla", "", "gemelos", "mancuerna", "reps", ["Punta del pie sobre un escalón.", "Baja el talón lento.", "Sube y aprieta arriba."]],
  "piernas-colgado": ["Elevación de piernas colgado", "abdomen", "", "colgado", "cuerpo", "reps", ["Cuélgate sin balancearte.", "Sube las piernas enrollando la cadera.", "Baja lento."]],
  "crunch": ["Abdominal en el piso", "abdomen", "", "crunch", "cuerpo", "reps", ["Espalda baja pegada al piso.", "Sube solo los hombros, exhalando.", "Baja sin soltar la tensión."]],
  "plancha": ["Plancha", "abdomen", "", "plancha", "cuerpo", "seg", ["Codos bajo los hombros.", "Aprieta glúteos y abdomen.", "Respira sin dejar caer la cadera."]],
  "caminadora": ["Caminadora", "cardio", "", "correr", "cuerpo", "min", ["Empieza suave unos minutos.", "Mantén un ritmo en el que puedas hablar.", "Baja la velocidad antes de terminar."]],
  "bicicleta": ["Bicicleta fija", "cardio", "", "bici", "cuerpo", "min", ["Asiento a la altura de la cadera.", "Pedalea con ritmo constante.", "Termina con unos minutos suaves."]],
};
export const EJERCICIOS = Object.entries(E).map(([id, [nombre, musculo, otros, anim, equipo, medida, pasos]]) => ({ id, nombre, musculo, otros: otros ? otros.split(" ") : [], anim, equipo, medida, pasos }));

// [ejercicio, series, reps, descanso en segundos, origen, biserie con el siguiente]
// origen: "t" elegido · "s" sugerencia · "c" depende de las máquinas del gym
const dia = (nombre, nota, ...it) => ({ nombre, nota, it });
const LIBRE = dia("Descanso", "");
const PECHO = [["press-banca", 3, "8-12", 90, "t", 1], ["press-inclinado", 3, "8-12", 90, "t"], ["cruce-poleas", 3, "8-12", 90, "t", 1], ["contractora", 3, "8-12", 90, "c"]];
const ESPALDA = [["dominadas", 3, "8-12", 90, "t"], ["jalon", 3, "8-12", 90, "t"], ["remo-maquina", 3, "8-12", 90, "t"], ["pulover-polea", 3, "8-12", 90, "c"]];
const BICEPS = [["curl-polea", 3, "8-12", 75, "t"], ["curl-martillo", 3, "8-12", 75, "t"]];
export const RUTINAS_BASE = {
  mejorada: { nombre: "Versión mejorada", regreso: true, dias: [LIBRE,
    dia("Pecho, hombro y tríceps", "Los dos press van separados y con más descanso para que cargues bien en ambos. La biserie queda en laterales con tríceps, que no se estorban.",
      ["press-banca", 3, "6-10", 150, "t"], ["press-inclinado", 3, "8-12", 120, "t"], ["cruce-poleas", 3, "12-15", 75, "t"], ["laterales", 3, "12-20", 60, "s", 1], ["triceps-polea", 3, "10-15", 75, "s"], ["triceps-cabeza", 2, "10-15", 75, "s"]),
    dia("Espalda y bíceps", "El remo sube al segundo lugar para que no llegues cansado. El jalón a la cara cuida el hombro de atrás.",
      ["dominadas", 3, "6-10", 150, "t"], ["remo-maquina", 3, "8-12", 120, "t"], ["jalon", 2, "10-12", 90, "t"], ["pulover-polea", 2, "12-15", 75, "c"], ["face-pull", 2, "15-20", 60, "s"], ["curl-polea", 3, "10-12", 75, "t"], ["curl-martillo", 2, "10-12", 75, "t"]),
    dia("Pierna", "Entra el peso muerto rumano, para trabajar también la parte de atrás. Prensa y extensión llevan una serie menos para compensar.",
      ["hack", 3, "6-10", 150, "t"], ["rumano", 3, "8-10", 150, "s"], ["prensa", 2, "10-15", 120, "t"], ["curl-femoral", 3, "10-12", 75, "t"], ["extension-cuadriceps", 2, "12-15", 75, "t"], ["abductores", 2, "15-20", 60, "t"], ["gemelos-smith", 3, "10-15", 60, "t"]),
    dia("Pecho y espalda", "Biseries de empujar con jalar, al estilo Arnold: un músculo descansa mientras trabaja el otro. Empieza inclinado para darle más a la parte alta del pecho.",
      ["press-inclinado", 3, "8-10", 120, "t", 1], ["remo-maquina", 3, "8-10", 120, "t"], ["contractora", 3, "12-15", 90, "c", 1], ["pulover-polea", 3, "12-15", 90, "c"], ["jalon", 3, "10-12", 90, "t"], ["piernas-colgado", 3, "10-15", 60, "s"]),
    dia("Hombro, bíceps y tríceps", "Hombro completo: frente, lado y atrás. Después, brazo en biseries.",
      ["press-hombro", 3, "8-10", 120, "s"], ["laterales", 3, "12-20", 60, "s"], ["pajaros-maquina", 3, "12-20", 60, "s"], ["curl-barra", 3, "8-12", 75, "s", 1], ["press-frances", 3, "8-12", 75, "s"], ["curl-martillo", 2, "10-12", 60, "t", 1], ["triceps-polea", 2, "12-15", 60, "s"]),
    LIBRE] },
  actual: { nombre: "Rutina original", regreso: false, dias: [LIBRE,
    dia("Pecho, hombro y tríceps", "Este día todavía no tiene ejercicios de hombro ni de tríceps. Agrégalos en Rutina.", ...PECHO),
    dia("Espalda y bíceps", "", ...ESPALDA, ...BICEPS),
    dia("Pierna", "", ["hack", 3, "8-12", 120, "t"], ["prensa", 3, "8-12", 120, "t"], ["curl-femoral", 3, "8-12", 90, "t"], ["extension-cuadriceps", 3, "8-12", 90, "t"], ["abductores", 3, "8-12", 75, "t"], ["gemelos-smith", 3, "8-12", 75, "t"]),
    dia("Pecho y espalda", "Los mismos ejercicios del lunes y del martes.", ...PECHO, ...ESPALDA),
    dia("Hombro, bíceps y tríceps", "Este día todavía no tiene ejercicios de hombro ni de tríceps. Agrégalos en Rutina.", ...BICEPS),
    LIBRE] },
};
// Arranque gradual: menos series y menos peso, y se sube cada semana.
export const REGRESO = [
  { pct: 60, menos: 1, texto: "Usa cerca del 60% de tu peso habitual y termina cada serie sintiendo que podías hacer 4 más." },
  { pct: 70, menos: 1, texto: "Sube a cerca del 70% de tu peso habitual y deja unas 3 repeticiones guardadas." },
  { pct: 80, menos: 0, texto: "Ya con todas las series. Cerca del 80% y deja 2 o 3 repeticiones guardadas." },
  { pct: 90, menos: 0, texto: "Cerca del 90% y deja 2 repeticiones guardadas. La próxima semana ya entrenas normal." },
];

// Alimentos por porción, valores aproximados: [nombre, porción, kcal, proteína, carbohidratos, grasa]
const F = {
  huevo: ["Huevo", "1 pieza", 72, 6.3, 0.4, 4.8], claras: ["Claras de huevo", "100 g", 52, 10.9, 0.7, 0.2],
  pollo: ["Pechuga de pollo cocida", "100 g", 165, 31, 0, 3.6], bistec: ["Bistec de res magro cocido", "100 g", 190, 29, 0, 8],
  molida: ["Carne molida 90/10 cocida", "100 g", 217, 26, 0, 12], atun: ["Atún en agua", "100 g", 116, 25.5, 0, 0.8],
  tilapia: ["Tilapia cocida", "100 g", 128, 26, 0, 2.7], salmon: ["Salmón cocido", "100 g", 206, 22, 0, 12],
  arroz: ["Arroz blanco cocido", "100 g", 130, 2.7, 28, 0.3], frijoles: ["Frijoles cocidos", "100 g", 132, 8.9, 23.7, 0.5],
  lentejas: ["Lentejas cocidas", "100 g", 116, 9, 20, 0.4], tortilla: ["Tortilla de maíz", "1 pieza", 55, 1.4, 11, 0.7],
  avena: ["Avena", "40 g", 156, 6.8, 26.5, 2.8], pan: ["Pan integral", "1 rebanada", 69, 3.6, 11.6, 0.9],
  pasta: ["Pasta cocida", "100 g", 158, 5.8, 30.9, 0.9], papa: ["Papa cocida", "100 g", 87, 1.9, 20, 0.1], camote: ["Camote cocido", "100 g", 76, 1.4, 17.7, 0.1],
  platano: ["Plátano", "1 mediano", 105, 1.3, 27, 0.4], manzana: ["Manzana", "1 mediana", 95, 0.5, 25, 0.3], papaya: ["Papaya", "100 g", 43, 0.5, 11, 0.3], mango: ["Mango", "100 g", 60, 0.8, 15, 0.4],
  aguacate: ["Aguacate", "50 g", 80, 1, 4.3, 7.3], leche: ["Leche entera", "1 vaso (240 ml)", 149, 7.7, 11.7, 7.9], descremada: ["Leche descremada", "1 vaso (240 ml)", 83, 8.3, 12.2, 0.2],
  yogur: ["Yogur griego natural sin grasa", "170 g", 100, 17, 6, 0.7], panela: ["Queso panela", "30 g", 62, 5.5, 1, 4], oaxaca: ["Queso Oaxaca", "30 g", 90, 6.5, 0.8, 6.8],
  cacahuate: ["Crema de cacahuate", "1 cucharada", 94, 3.6, 3.5, 8], almendras: ["Almendras", "28 g", 164, 6, 6.1, 14.2], aceite: ["Aceite de oliva", "1 cucharada", 119, 0, 0, 13.5],
  suero: ["Proteína de suero", "1 medida (30 g)", 120, 24, 3, 1.5], verduras: ["Verduras mixtas", "100 g", 35, 2, 7, 0.3], nopales: ["Nopales cocidos", "100 g", 15, 1.4, 3.3, 0.1], brocoli: ["Brócoli cocido", "100 g", 35, 2.4, 7.2, 0.4],
};
export const ALIMENTOS = Object.entries(F).map(([id, [nombre, porcion, kcal, p, c, g]]) => ({ id, nombre, porcion, kcal, p, c, g }));
export const PLANES_BASE = [
  { nombre: "4 comidas", comidas: [
    ["Desayuno", "08:00", ["huevo", 3], ["tortilla", 3], ["frijoles", 1], ["aguacate", 1]],
    ["Comida", "14:00", ["pollo", 1.5], ["arroz", 2], ["verduras", 1.5], ["aceite", 0.5]],
    ["Colación", "18:00", ["yogur", 1], ["platano", 1], ["avena", 1]],
    ["Cena", "21:00", ["bistec", 1.5], ["tortilla", 3], ["nopales", 1.5], ["frijoles", 1]]] },
  { nombre: "3 comidas", comidas: [
    ["Desayuno", "09:00", ["avena", 2], ["leche", 1], ["platano", 1], ["huevo", 3]],
    ["Comida", "15:00", ["molida", 1.5], ["pasta", 2], ["verduras", 1.5], ["panela", 1]],
    ["Cena", "21:00", ["atun", 1.5], ["papa", 2.5], ["aguacate", 1], ["pan", 2], ["brocoli", 1]]] },
];
