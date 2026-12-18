import { h, button, danger, page, db, save, say, idb, addMedia, download } from "./app.js";
import { splitParts } from "./core.js";
import { convert } from "./convert.js";

const once = (el, ev) => new Promise((ok, ko) => { el.addEventListener(ev, ok, { once: true }); el.addEventListener("error", () => ko(new Error("Vídeo no compatible.")), { once: true }); });
let recording = false;

let prepared = []; // partes listas; se conservan al cambiar de sección

const toData = (blob) => new Promise((ok, ko) => {
  const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsDataURL(blob);
});

// Publica directamente con la función interna (sin vista previa de WhatsApp).
export function publisher(blob) {
  const title = h("input", { placeholder: "Título del estado (opcional)", maxLength: 500 });
  return h("div", {}, title, danger("Publicar estado", () => upload(blob, title.value.trim())));
}

export async function upload(blob, caption = "") {
  if (recording) throw new Error("Espera a que termine la preparación.");
  if (blob.size > 40 * 1024 * 1024) throw new Error("El vídeo supera los 40 MB.");
  say("Publicando...");
  const result = await page(async (data, text) => {
    try {
      const r = await window.WPP.status.sendVideoStatus(data, text ? { caption: text } : {});
      return { status: String((await r?.sendMsgResult)?.messageSendResult ?? r?.sendMsgResult ?? "sin respuesta") };
    } catch (e) { return { error: e.message || String(e) }; }
  }, await toData(blob), caption);
  if (result.error) throw new Error("WhatsApp rechazó el envío: " + result.error);
  say(`Respuesta de WhatsApp: ${result.status}. Comprueba en Mi estado que aparezca y cuánto dura.`);
}

export function video(view) {
  const file = h("input", { type: "file", accept: "video/*" });
  const mode = h("select", {}, [["full", "Completo (hasta 600 s)"], ["fast", "Un estado acelerado (90 s)"], ["split", "Dos partes"]]
    .map(([value, textContent]) => h("option", { value, textContent })));
  const results = h("div");
  const show = () => results.replaceChildren(...prepared.map((p, i) => h("div", { className: "card" },
    h("p", { textContent: `Parte ${i + 1} de ${prepared.length}, ${(p.blob.size / 1048576).toFixed(1)} MB` }),
    publisher(p.blob),
    button("Descargar", () => download(p.blob, p.name)))));
  file.onchange = () => { prepared = []; show(); };
  view.append(file, mode, button("Preparar vídeo", async () => {
    if (recording) throw new Error("Ya hay una preparación en curso.");
    const f = file.files[0];
    if (!f?.type.startsWith("video/")) throw new Error("Elige un vídeo.");
    recording = true; prepared = []; show();
    const url = URL.createObjectURL(f);
    try {
      const probe = h("video", { src: url });
      await once(probe, "loadedmetadata");
      const duration = probe.duration;
      if (duration > 601) throw new Error("El vídeo supera los 600 segundos.");
      const jobs = mode.value === "split" ? splitParts(duration).map((p) => ({ from: p.from, length: p.to - p.from }))
        : [{ length: Math.min(duration, 600), speed: mode.value === "fast" && duration > 90 ? duration / 89.5 : 1 }];
      const done = [];
      for (const [i, job] of jobs.entries()) {
        const label = `Convirtiendo ${i + 1} de ${jobs.length}`;
        say(label + "... puede tardar varios minutos. No cierres el panel.");
        const blob = await convert(f, job, (pct) => say(`${label}: ${pct} %`));
        const name = `estado-parte-${i + 1}.mp4`;
        await addMedia(blob, name, "preparado");
        done.push({ blob, name });
      }
      prepared = done; show();
      say("Listo para publicar.");
    } finally { recording = false; URL.revokeObjectURL(url); }
  }, "primary"), results);
  show();
}

let previewUrls = [];
async function fetchStatus(id) {
  const res = await page(async (msgId) => {
    try {
      const blob = await window.WPP.chat.downloadMedia(msgId);
      return await new Promise((done) => {
        const r = new FileReader(); r.onload = () => done({ data: r.result }); r.readAsDataURL(blob);
      });
    } catch (e) { return { error: e.message || String(e) }; }
  }, id);
  if (res.error) throw new Error(res.error);
  return (await fetch(res.data)).blob();
}

export function downloader(view) {
  const ok = h("input", { type: "checkbox" });
  ok.style.width = "auto";
  const results = h("div");
  const card = (m) => {
    const box = h("div");
    let blob;
    const get = async () => {
      if (!ok.checked) throw new Error("Confirma que tienes autorización.");
      say("Cargando estado...");
      blob ||= await fetchStatus(m.id);
      say("");
      return blob;
    };
    return h("div", { className: "card" },
      h("p", { textContent: `${m.who}: ${m.type === "video" ? "vídeo" : "imagen"}, ${new Date(m.t * 1000).toLocaleString()}` }), box,
      button("Vista previa", async () => {
        const b = await get(), src = URL.createObjectURL(b);
        previewUrls.push(src);
        box.replaceChildren(m.type === "video" ? h("video", { src, controls: true }) : h("img", { src, alt: "Estado" }));
      }),
      button("Descargar", async () => {
        const b = await get();
        const name = `estado-${Date.now()}.${b.type.split("/")[1]?.split(";")[0] || "bin"}`;
        await addMedia(b, name, "estado");
        download(b, name);
        say("Descargado y guardado en la galería.");
      }, "primary"));
  };
  view.append(h("label", {}, ok, " Son míos o tengo autorización de sus autores"),
    button("Ver estados disponibles", async () => {
      const items = await page(() => window.WPP.whatsapp.StatusV3Store.getModelsArray().flatMap((s) =>
        s.getAllMsgs().filter((m) => ["image", "video"].includes(m.type)).map((m) => ({
          id: m.id.toString(), type: m.type, t: m.t, who: s.contact?.name || s.contact?.pushname || s.id.user }))));
      previewUrls.forEach(URL.revokeObjectURL); previewUrls = [];
      results.replaceChildren(...items.sort((a, b) => b.t - a.t).map(card));
      say(items.length ? "" : "No hay estados cargados. Abre la sección Estados de WhatsApp y repite.");
    }, "primary"), results);
}

let urls = [];
export async function list(view, filter, redraw) {
  urls.forEach(URL.revokeObjectURL); urls = [];
  const items = (await idb("getAll")).filter(filter).sort((a, b) => b.date - a.date);
  if (!items.length) view.append(h("p", { textContent: "Todavía no hay archivos." }));
  for (const m of items) {
    const src = URL.createObjectURL(m.blob); urls.push(src);
    const kind = m.blob.type.split("/")[0];
    const preview = kind === "image" ? h("img", { src, alt: m.name }) : ["video", "audio"].includes(kind) ? h(kind, { src, controls: true }) : null;
    view.append(h("div", { className: "card" }, preview,
      h("p", { textContent: `${m.name}, ${new Date(m.date).toLocaleString()}` }),
      button("Descargar", () => download(m.blob, m.name)),
      danger("Eliminar", async () => { await idb("delete", m.id); redraw(); })));
  }
}
export const gallery = (view, chat, redraw) => list(view, (m) => m.source === "estado", redraw);
