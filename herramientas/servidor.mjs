// Servidor local mínimo: npm start y abre http://localhost:8080
import http from "node:http"; import { readFile } from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url";
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), puerto = Number(process.env.PORT) || 8080;
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };
http.createServer(async (q, r) => {
  try { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(raiz, p); if (!f.startsWith(raiz + path.sep)) throw 0; const d = await readFile(f); r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); r.end(d); }
  catch { r.writeHead(404); r.end("No existe"); }
}).listen(puerto, () => console.log(`Abre http://localhost:${puerto}`));
