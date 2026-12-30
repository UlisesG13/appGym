// Guarda la app completa en el teléfono para que abra sin internet. Los datos del usuario no pasan por aquí.
const VERSION = "gym-3";
const ARCHIVOS = ["./", "index.html", "manifest.webmanifest", "css/app.css", "fonts/titulos.woff2", "js/app.js", "js/datos.js", "js/estado.js", "js/plan.js", "js/guia.js", "js/nube.js", "js/escena.js", "js/poses.js", "js/cuerpo.js", "js/cuerpo-m.js", "icons/icono-180.png", "icons/icono-192.png", "icons/icono-512.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("gym-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" && (await c.match("index.html"))) || fetch(e.request)));
});
