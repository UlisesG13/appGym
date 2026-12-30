import { JSDOM } from "jsdom"; import { readFileSync } from "node:fs"; import "fake-indexeddb/auto";
export function navegador({ claude } = {}) {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/<script.*<\/script>/, "");
  const d = new JSDOM(html, { url: "https://gym.test/", pretendToBeVisual: true }), w = d.window;
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.scrollTo = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; w.CSS = { escape: (s) => s };
  if (claude) w.claude = claude;
  Object.assign(globalThis, { window: w, document: w.document, localStorage: w.localStorage, matchMedia: w.matchMedia, FormData: w.FormData, requestAnimationFrame: w.requestAnimationFrame, cancelAnimationFrame: w.cancelAnimationFrame, CSS: w.CSS, location: w.location, IntersectionObserver: class { observe() {} } });
  Object.defineProperty(globalThis, "navigator", { value: { ...w.navigator, userAgent: "prueba" }, configurable: true });
  return w;
}
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
