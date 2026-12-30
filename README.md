# appGym

App web para el iPhone: rutina por día, ejercicios en 3D que se giran con el dedo, registro de series y pesos, progreso, peso corporal y menús. Sin dependencias en producción y sin servidor: todo se guarda en el teléfono.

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
| `js/datos.js` | Ejercicios, las dos rutinas, arranque gradual, alimentos y menús |
| `js/estado.js` | Guardado (IndexedDB y copia en localStorage), respaldo, progresión, cálculos |
| `js/poses.js` | Esqueleto, cinemática inversa, postura y equipo de cada ejercicio |
| `js/escena.js` | Motor WebGL propio: piel, sombras, cámara y músculos resaltados |
| `js/cuerpo.js` | Malla del cuerpo, generada con `herramientas/cuerpo.py` |
| `js/app.js` | Pantallas y acciones |
| `js/nube.js` | Copia opcional cuando se abre como página de Claude |
| `sw.js` | Modo sin conexión. Cambia `VERSION` en cada publicación para que los teléfonos se actualicen |

### Agregar un ejercicio

1. En `js/poses.js` agrega una entrada a `POSES`: `q(t)` da la postura (0 inicio, 1 final), `eq(sk, t)` el equipo y `v` el ángulo inicial de la cámara.
2. En `js/datos.js` agrega el ejercicio con su músculo, equipo y pasos.

## Datos

Cada cambio se escribe al momento en dos lugares del teléfono y al abrir se usa el más reciente. Se pierden solo si borras la app de tu inicio o los datos de Safari. Para eso está Datos > Guardar respaldo, que crea un archivo `.json` con todo, y Abrir respaldo, que lo restaura.

Calorías y nutrientes son aproximados. La rutina y las metas son una guía general, no consejo médico.

Tipografía de títulos: Sofia Sans Extra Condensed, licencia OFL (`fonts/LICENCIA-OFL.txt`).
