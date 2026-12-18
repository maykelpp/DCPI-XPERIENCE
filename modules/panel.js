import { h, say, load } from "./app.js";
import { analytics, dashboard } from "./analytics.js";
import { contacts } from "./contacts.js";
import { voice, cutout } from "./ai.js";
import { video, downloader } from "./estados.js";
import { studio } from "./studio.js";
import { editor } from "./editor.js";
import { library } from "./library.js";
import { custom, profiles } from "./custom.js";
import { extras } from "./extras.js";
import { applyPanel } from "./theme.js";

const views = [["Resumen", dashboard], ["Estadísticas", analytics], ["Contactos", contacts], ["Publicar estado", video], ["Guardar estados", downloader], ["Transcribir voz", voice], ["Quitar fondo", cutout], ["Stickers", studio], ["Editor", editor], ["Biblioteca", library],
  ["Barra y colores", custom], ["Perfiles", profiles], ["Ocultar pantalla", extras]];
let current = 0, turn = 0;
const close = () => parent.postMessage({ dcpi: "close" }, "https://web.whatsapp.com");

async function draw() {
  const mine = ++turn, [title, render] = views[current];
  const view = h("section", {}, h("h2", { textContent: title }));
  document.querySelector("main").replaceChildren(view);
  document.querySelectorAll("nav button").forEach((b, i) => b.setAttribute("aria-current", i === current));
  say("");
  try { await render(view, null, () => mine === turn && draw()); } catch (e) { say(e.message); }
}
const buttons = views.map(([name], i) => h("button", { textContent: name, onclick: () => { current = i; draw(); } }));
const titles = { 0: "Actividad", 3: "Multimedia", 10: "Apariencia", 12: "Privacidad" };
document.querySelector("nav").append(...buttons.flatMap((b, i) => (titles[i] ? [h("small", { textContent: titles[i] }), b] : [b])));
document.getElementById("back").onclick = close;
addEventListener("keydown", (e) => e.key === "Escape" && close());
await load();
await applyPanel();
document.body.dataset.anim = (await chrome.storage.local.get("anim")).anim || "slide";
chrome.storage.onChanged.addListener((c) => c.anim && (document.body.dataset.anim = c.anim.newValue));
draw();
