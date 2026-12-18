import { h, button, danger, say, page, addMedia, download } from "./app.js";
import { stickerAnim, imageAudio } from "./convert.js";
import { publisher } from "./estados.js";

export const menu = (title, ...kids) => h("details", { className: "card" }, h("summary", { textContent: title }), ...kids);
const pick = (accept) => h("input", { type: "file", accept });
const need = (input) => { if (!input.files[0]) throw new Error("Elige un archivo."); return input.files[0]; };
const toData = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });

export function stickerResult(box, blob) {
  if (blob.size > 500 * 1024) throw new Error("El sticker pesa más de 500 KB. Usa un vídeo más corto o sencillo.");
  box.replaceChildren(h("img", { src: URL.createObjectURL(blob), alt: "Sticker" }),
    button("Descargar", () => download(blob, "sticker.webp")),
    danger("Enviar al chat abierto", async () => {
      const res = await page(async (data) => {
        try {
          const chat = window.WPP.chat.getActiveChat();
          if (!chat) return { error: "Abre un chat primero." };
          await window.WPP.chat.sendFileMessage(chat.id, data, { type: "sticker" });
          return {};
        } catch (e) { return { error: e.message || String(e) }; }
      }, await toData(blob));
      if (res.error) throw new Error(res.error);
      say("Sticker enviado.");
    }));
}
function videoResult(box, blob) {
  box.replaceChildren(h("video", { src: URL.createObjectURL(blob), controls: true }),
    button("Descargar", () => download(blob, "video-dcpi.mp4")), publisher(blob));
}

export function studio(view) {
  const st = h("div"), av = h("div");
  const clip = pick("video/*"), cover = pick("image/*"), sound = pick("audio/*,video/*");
  view.append(
    menu("Stickers con sonido", h("p", { textContent: "Proyecto de Shirtep. Usa una función que WhatsApp está probando." }),
      button("Abrir panel en WhatsApp", async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.url?.startsWith("https://web.whatsapp.com/")) throw new Error("Activa la pestaña de WhatsApp Web.");
        await chrome.tabs.sendMessage(tab.id, { waas: "togglePanel" });
      }, "primary")),
    menu("Sticker animado sin sonido", h("p", { textContent: "El animado usa los primeros 6 segundos." }),
      h("label", { textContent: "De un vídeo (animado)" }), clip, button("Crear animado", async () => {
        say("Creando sticker..."); stickerResult(st, await stickerAnim(need(clip))); say("");
      }), st),
    menu("Audio con imagen (vídeo de hasta 180 s)", h("label", { textContent: "Imagen" }), cover, h("label", { textContent: "Audio o vídeo con sonido" }), sound,
      button("Crear vídeo", async () => {
        say("Creando vídeo, puede tardar varios minutos...");
        const blob = await imageAudio(need(cover), need(sound));
        await addMedia(blob, "audio-imagen.mp4", "preparado");
        videoResult(av, blob); say("Listo.");
      }, "primary"), av));
}
