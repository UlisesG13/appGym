# appGym

App web de gym para el teléfono, para cualquier nivel. Al abrirla pregunta género, medidas, experiencia, equipo, días y meta, y con eso arma una rutina. Trae 98 ejercicios en 3D que se giran con el dedo, con figura de mujer o de hombre, 14 rutinas de las más usadas, registro de series y pesos, progreso, menús y una guía con consejos.

Sin dependencias en producción y sin servidor: las respuestas y los registros se guardan en el teléfono.

## Probarla en tu compu

```bash
npm start            # http://localhost:8080
npm install && npm test
```

## Ponerla en el iPhone

Necesita una dirección `https`. Sirve cualquier hospedaje de archivos estáticos: sube el contenido de esta carpeta tal cual, no hay que compilar.

- GitHub Pages: súbela a un repositorio público y en Settings > Pages elige la rama `main` y la carpeta raíz.
- Netlify, Cloudflare Pages o Vercel: arrastra la carpeta o conecta el repositorio, sin comando de compilación.

Después abre la dirección en Safari, toca Compartir > Agregar a inicio y ábrela una vez desde el ícono con internet. A partir de ahí funciona sin conexión.

La dirección es pública, pero tus datos no viajan: se quedan en el teléfono.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Ejercicios con pasos, error común, versión fácil y difícil, y equipo; arranque gradual, alimentos y menús |
| `js/plan.js` | Arma la rutina según nivel, días, meta, equipo y zonas; catálogo de rutinas y cambios parecidos |
| `js/guia.js` | Textos del cuestionario, consejos y palabras del gym |
| `js/estado.js` | Guardado (IndexedDB y copia en localStorage), respaldo, progresión, cálculos |
| `js/poses.js` | Esqueleto, cinemática inversa, postura y equipo de cada ejercicio |
| `js/escena.js` | Motor WebGL propio: piel, sombras, cámara y músculos resaltados |
| `js/cuerpo.js`, `js/cuerpo-m.js` | Mallas de las dos figuras, generadas con `herramientas/cuerpo.py` |
| `js/app.js` | Pantallas y acciones |
| `js/nube.js` | Copia opcional cuando se abre como página de Claude |
| `sw.js` | Modo sin conexión. Cambia `VERSION` en cada publicación para que los teléfonos se actualicen |

### Agregar un ejercicio

1. En `js/poses.js` agrega una entrada a `POSES`: `q(t)` da la postura (0 inicio, 1 final), `eq(sk, t)` el equipo y `v` el ángulo inicial de la cámara.
2. En `js/datos.js` agrega el ejercicio a `E` (músculo, equipo y pasos) y a `T` (nivel, error común, alternativas y equipo que pide).
3. Para que entre en las rutinas, súmalo a su movimiento en `P`, dentro de `js/plan.js`.

## Datos

Cada cambio se escribe al momento en dos lugares del teléfono y al abrir se usa el más reciente. Se pierden solo si borras la app de tu inicio o los datos de Safari. Para eso está Datos > Guardar respaldo, que crea un archivo `.json` con todo, y Abrir respaldo, que lo restaura.

Calorías y nutrientes son aproximados. Las rutinas y los consejos son una guía general para adultos sanos, no consejo médico. No se dan metas de comida a menores de 18, no se propone bajar de peso a quien ya está en la parte baja de lo saludable y ningún recorte pasa del 10%.

Tipografía de títulos: Sofia Sans Extra Condensed, licencia OFL (`fonts/LICENCIA-OFL.txt`).
