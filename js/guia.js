// Textos del cuestionario y de la guía. Consejos generales para adultos sanos, no consejo médico.
export const NIVELES = [
  { n: 1, nombre: "Voy empezando", nota: "Nunca he entrenado o llevo menos de 6 meses.", mas: "Ejercicios fáciles de aprender, pocas series y pesos que suben poco a poco.", anim: "goblet" },
  { n: 2, nombre: "Intermedio", nota: "De 6 meses a 2 años, y conozco los básicos.", mas: "Entran los ejercicios de barra y más series por músculo.", anim: "press-mancuernas" },
  { n: 3, nombre: "Avanzado", nota: "Más de 2 años entrenando seguido.", mas: "Más volumen, más variedad y brazo en biseries.", anim: "sentadilla" },
  { n: 4, nombre: "Experto", nota: "Más de 5 años y controlo mi técnica.", mas: "Lo mismo que avanzado, con una serie más en casi todo. Úsalo solo si te recuperas bien.", anim: "muerto" },
];
export const METAS = [
  { id: "musculo", nombre: "Ganar masa muscular", nota: "Crecer músculo, aunque suba un poco la báscula.", mas: "Entrenas cerca de tu límite, con 6 a 15 repeticiones, y comes un poco más de lo que gastas. Se nota en meses, no en semanas.", anim: "banca", zonas: { pecho: 1, triceps: 0.5 } },
  { id: "recomposicion", nombre: "Recomposición", nota: "Ganar músculo y bajar grasa a la vez, con el peso casi igual.", mas: "Comes más o menos lo que gastas, con suficiente proteína. Funciona mejor si vas empezando, si vuelves de una pausa o si tienes grasa por bajar. La báscula casi no se mueve: fíjate en tus medidas, en fotos y en los pesos que levantas.", anim: "remo-mancuernas", zonas: { espalda: 1, biceps: 0.5 } },
  { id: "grasa", nombre: "Bajar grasa", nota: "Perder grasa despacio y cuidar el músculo.", mas: "Un recorte pequeño de comida, pesas para no perder músculo y cardio al final. Bajar rápido casi siempre cuesta músculo y energía.", anim: "cuerda", zonas: { pantorrilla: 0.8, cuadriceps: 0.5 } },
  { id: "fuerza", nombre: "Ganar fuerza", nota: "Levantar más peso en los ejercicios básicos.", mas: "Pocas repeticiones, más peso y descansos de 2 a 3 minutos en los ejercicios grandes. La técnica va primero.", anim: "muerto", zonas: { espalda: 1, gluteo: 0.6, femoral: 0.6 } },
  { id: "salud", nombre: "Salud y condición", nota: "Sentirme mejor, con más energía y menos sedentarismo.", mas: "Todo el cuerpo con pesos cómodos y algo de cardio. La constancia pesa más que el esfuerzo de un solo día.", anim: "caminar", zonas: { gluteo: 0.6, cuadriceps: 0.6, pantorrilla: 0.6 } },
];
// [título, texto, para quién] niv: niveles; meta: metas. Sin filtro, para todos.
export const TEMAS = [
  { id: "empezar", titulo: "Antes de empezar", puntos: [
    ["Calienta 5 a 10 minutos", "Camina o pedalea suave y haz una o dos series ligeras del primer ejercicio."],
    ["Aprende el movimiento con poco peso", "Si no lo controlas al bajar, es demasiado. El 3D se puede girar y poner en lento para ver cada ángulo."],
    ["Avísale a un médico si algo te limita", "Una lesión, dolor en el pecho, un embarazo o una enfermedad cambian lo que te conviene hacer."]] },
  { id: "peso", titulo: "Cómo elegir el peso", puntos: [
    ["Guarda 2 o 3 repeticiones", "Termina la serie sintiendo que podías hacer 2 o 3 más. No hace falta llegar al fallo para avanzar."],
    ["Sube cuando llegues al tope", "Si tu ejercicio pide 8 a 12 y haces 12 en todas las series, sube el peso más pequeño que tengas. La app te lo recuerda."],
    ["Si la técnica se rompe, para", "Balancearte o hacer medias repeticiones es señal de que sobra peso."]] },
  { id: "semana", titulo: "Series, días y descanso", puntos: [
    ["Cada músculo, dos veces por semana", "Repartir el trabajo suele rendir más que juntarlo todo en un día."],
    ["Unas 10 series por músculo a la semana", "Es una buena referencia para ganar músculo. Al empezar, con menos también avanzas."],
    ["Descansa entre series", "De 2 a 3 minutos en los ejercicios pesados y de 1 a 1.5 en los pequeños."],
    ["Deja al menos un día libre", "El músculo se recupera entre sesiones. Dormir 7 a 9 horas ayuda más que otro día de gym."]] },
  { id: "comida", titulo: "Comida", puntos: [
    ["Proteína en cada comida", "Huevo, pollo, pescado, res, yogur, frijoles o lentejas. Repártela en 3 o 4 comidas."],
    ["Cambios pequeños", "Si quieres subir o bajar de peso, mueve tus calorías cerca de un 10% y revisa en dos o tres semanas."],
    ["No te saltes comidas para compensar", "Un día distinto no arruina nada. Sigue con tu siguiente comida normal."],
    ["Ve con un nutriólogo si lo necesitas", "Sobre todo con diabetes, embarazo, lactancia, una relación difícil con la comida o si tienes menos de 18."]] },
  { id: "equipo", titulo: "Si tu gym tiene poco equipo", puntos: [
    ["Las máquinas no son obligatorias", "Con barra, mancuernas o tu peso también ganas músculo y fuerza."],
    ["Cambia, no te saltes", "En cada ejercicio hay versiones más fáciles y más difíciles, y cambios que usan el equipo que marcaste."],
    ["Con poco peso, baja más lento", "Tres o cuatro segundos de bajada y una pausa abajo hacen difícil un peso ligero."]] },
  { id: "dolor", titulo: "Molestia normal o señal de alto", puntos: [
    ["Normal", "Músculos adoloridos uno o dos días después, sobre todo al empezar o al cambiar de ejercicio."],
    ["Para", "Dolor agudo, en una articulación, que baja por el brazo o la pierna, o mareo. Deja el ejercicio y consúltalo."],
    ["Urgencia", "Dolor en el pecho, falta de aire que no se quita o desmayo: llama a emergencias."]] },
];
export const GLOSARIO = [["Serie", "Un grupo de repeticiones seguidas."], ["Repetición", "Un movimiento completo, de ida y vuelta."], ["Biserie", "Dos ejercicios seguidos, sin descanso en medio."], ["Al fallo", "Hasta no poder hacer otra repetición con buena técnica."], ["Volumen", "Cuántas series haces por músculo en la semana."], ["Progresión", "Subir poco a poco el peso o las repeticiones."]];
export function consejoDelDia(p, n) { // cambia cada día y va con el nivel y la meta
  const l = [["Mira el ejercicio antes de cargar", "Gíralo con el dedo y ponlo en lento."], ["Anota aunque sea poco", "Con dos o tres sesiones guardadas, la app ya te sugiere pesos."], ["¿Máquina ocupada?", "Dentro del entrenamiento puedes cambiar el ejercicio por uno parecido."]];
  if (!p.nivel || p.nivel === 1) l.push(["Ir seguido gana", "Tres sesiones cortas por semana rinden más que una larguísima."], ["Sin prisa con el peso", "Los tendones se adaptan más lento que los músculos."]);
  if (p.nivel >= 2) l.push(["Sube lo mínimo", "2.5 kilos más ya cuentan. Subir poco te deja subir muchas veces."], ["Cuida la bajada", "Bajar en unos tres segundos suma trabajo sin sumar peso."]);
  if (p.nivel >= 3) l.push(["Baja el ritmo una semana", "Si llevas dos o tres semanas estancado y cansado, haz una con la mitad de las series."]);
  if (p.meta === "grasa" || p.meta === "recomposicion") l.push(["No te peses diario con prisa", "El agua mueve la báscula. Mira la tendencia de varias semanas."]);
  if (p.meta === "musculo") l.push(["Si tu peso no sube", "Agrega una colación al día y revisa en dos semanas."]);
  if (p.meta === "fuerza") l.push(["Descansa de verdad", "En los ejercicios pesados, 3 minutos entre series no es flojera."]);
  if (p.meta === "salud") l.push(["Súmale pasos", "Caminar los días sin pesas también cuenta."]);
  return l[n % l.length];
}
