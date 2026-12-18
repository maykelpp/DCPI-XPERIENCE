import { h, button, danger, say, idb, addMedia, download } from "./app.js";
import { zipSync } from "../vendor/ai/fflate.js";
import { convert } from "./convert.js";
import { publisher } from "./estados.js";

const sources = { "": "Todo", estado: "Estados", preparado: "Convertidos", archivo: "Archivos", sticker: "Stickers" };
let urls = [];

export async function library(view) {
  const search = h("input", { placeholder: "Buscar por nombre, título o creador" });
  const filter = h("select", {}, Object.entries(sources).map(([value, textContent]) => h("option", { value, textContent })));
  const order = h("select", {}, ["Recientes", "Nombre", "Tamaño"].map((t) => h("option", { textContent: t })));
  const file = h("input", { type: "file", multiple: true, accept: "image/*,video/*,audio/*" });
  const box = h("div");
  const card = (m) => {
    const kind = m.blob.type.split("/")[0], src = URL.createObjectURL(m.blob);
    urls.push(src);
    const name = h("input", { value: m.name, maxLength: 120 });
    name.onchange = () => idb("put", Object.assign(m, { name: name.value.trim() || m.name }));
    const from = h("input", { type: "number", min: 0, value: 0 }), to = h("input", { type: "number", min: 1, value: 600 });
    const extra = kind === "video" ? [h("label", {}, "Desde (s)", from), h("label", {}, "Hasta (s)", to),
      button("Recortar y convertir", async () => {
        const start = Number(from.value), length = Math.min(600, Number(to.value) - start);
        if (!(start >= 0 && length >= 1)) throw new Error("Revisa el tramo.");
        const out = await convert(m.blob, { from: start, length }, (p) => say(`Convirtiendo: ${p} %`));
        await addMedia(out, "convertido.mp4", "preparado", m.meta);
        say("Convertido."); await draw();
      })] : [];
    return h("div", { className: "card" },
      h(kind === "image" ? "img" : kind === "audio" ? "audio" : "video", { src, controls: true, alt: m.name }), name,
      h("p", { textContent: `${sources[m.source] || m.source} · ${(m.blob.size / 1048576).toFixed(1)} MB · ${new Date(m.date).toLocaleString()}${m.meta?.author ? " · " + m.meta.author : ""}` }),
      extra, button("Descargar", () => download(m.blob, m.name)),
      // Solo lo convertido con éxito puede publicarse, con doble confirmación.
      m.source === "preparado" && m.blob.type === "video/mp4" ? publisher(m.blob) : null,
      danger("Eliminar", async () => { await idb("delete", m.id); await draw(); }));
  };
  async function draw() {
    urls.forEach(URL.revokeObjectURL); urls = [];
    const q = search.value.toLowerCase(), all = await idb("getAll");
    const items = all.filter((m) => (!filter.value || m.source === filter.value) && `${m.name} ${m.meta?.title || ""} ${m.meta?.author || ""}`.toLowerCase().includes(q))
      .sort((a, b) => order.value === "Nombre" ? a.name.localeCompare(b.name) : order.value === "Tamaño" ? b.blob.size - a.blob.size : b.date - a.date);
    box.replaceChildren(h("p", { textContent: `${items.length} archivos. En total ocupan ${(all.reduce((s, m) => s + m.blob.size, 0) / 1048576).toFixed(1)} MB.` }), ...items.map(card));
  }
  search.oninput = filter.onchange = order.onchange = draw;
  file.onchange = async () => { for (const f of file.files) await addMedia(f, f.name, "archivo"); await draw(); };
  view.append(search, filter, order, h("label", {}, "Importar", file), button("Descargar todo en ZIP", async () => {
    const all = await idb("getAll");
    if (!all.length) throw new Error("La biblioteca está vacía.");
    if (all.reduce((n, m) => n + m.blob.size, 0) > 400 * 1024 * 1024) throw new Error("Supera los 400 MB. Elimina archivos grandes.");
    say("Creando ZIP...");
    const entries = {};
    for (const [i, m] of all.entries()) entries[`${i + 1}-${m.name.replace(/[\\/:*?"<>|]/g, "_")}`] = new Uint8Array(await m.blob.arrayBuffer());
    download(new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" }), "dcpi-biblioteca.zip");
    say("ZIP listo.");
  }), box);
  await draw();
}
