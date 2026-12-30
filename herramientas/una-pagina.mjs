// Junta todo en un solo HTML legible (dist/gym.html), sin service worker ni manifest. Sirve para publicarla como página de Claude.
import { readFile, writeFile, mkdir } from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url";
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), lee = (f, e = "utf8") => readFile(path.join(raiz, f), e);
const orden = ["datos", "plan", "estado", "guia", "poses", "cuerpo", "cuerpo-m", "escena", "nube", "app"];
const partes = [], v = (n) => "$" + n.replace("-", "_");
for (const n of orden) { // cada módulo queda en su propia función: conserva nombres y evita choques
  let s = await lee(`js/${n}.js`); const imp = [], exp = [];
  s = s.replace(/^import\s+\{([^}]*)\}\s+from\s+"\.\/([\w-]+)\.js";\s*$/gm, (_, a, m) => { imp.push(`const { ${a.split(",").map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/\s+as\s+/, ": ")).join(", ")} } = ${v(m)};`); return ""; })
    .replace(/^import\s+\*\s+as\s+(\w+)\s+from\s+"\.\/([\w-]+)\.js";\s*$/gm, (_, a, m) => { imp.push(`const ${a} = ${v(m)};`); return ""; })
    .replace(/^export\s+\{([^}]*)\};\s*$/gm, (_, a) => { exp.push(...a.split(",").map((x) => x.trim()).filter(Boolean)); return ""; })
    .replace(/^export\s+((?:async\s+)?function|const|let|class)\s+(\w+)/gm, (_, k, v) => { exp.push(v); return `${k} ${v}`; });
  if (/^(import|export)\b/m.test(s)) throw new Error(`Quedó un import o export en ${n}.js`);
  partes.push(`// ===== ${n}.js =====\nconst ${v(n)} = (() => {\n${imp.join("\n")}\n${s.trim()}\nreturn { ${exp.map((v) => `get ${v}() { return ${v}; }`).join(", ")} };\n})();`);
}
const fuente = `data:font/woff2;base64,${await lee("fonts/titulos.woff2", "base64")}`;
const css = (await lee("css/app.css")).replace("../fonts/titulos.woff2", fuente);
let h = await lee("index.html");
h = h.replace(/<link rel="(manifest|apple-touch-icon|icon|stylesheet)"[^>]*>\n?/g, "").replace("<title>Gym</title>", '<title>Gym</title>\n<meta name="claude:search" content="App del gym para el teléfono, en español. Muestra cada ejercicio con un cuerpo en 3D que se gira con el dedo, registra series, pesos y descansos, grafica el progreso, guarda el peso corporal y organiza menús diarios con calorías y proteína. Fondo azul fuerte con acentos amarillos.">');
h = h.replace("</head>", () => `<style>\n${css}</style>\n</head>`).replace(/<script type="module" src="js\/app\.js"><\/script>/, () => `<script>window.GYM_EN_CLAUDE = true;</script>\n<script type="module">\n${partes.join("\n\n")}\n</script>`);
await mkdir(path.join(raiz, "dist"), { recursive: true }); await writeFile(path.join(raiz, "dist/gym.html"), h); console.log("dist/gym.html", Math.round(h.length / 1024), "KB");
