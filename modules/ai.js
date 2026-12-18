// IA local: el audio y las fotos no salen del equipo. Solo se descarga el modelo la primera vez.
import { h, button, say, page } from "./app.js";
import { stickerResult } from "./studio.js";

const loaded = {};
async function model(task, name, options = {}) {
  if (loaded[name]) return loaded[name];
  const { pipeline, env } = await import("../vendor/ai/transformers.min.js");
  env.allowLocalModels = false;
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = new URL("../vendor/ai/", import.meta.url).href;
  return (loaded[name] = await pipeline(task, name, { ...options, progress_callback: (p) => p.status === "progress" && say(`Descargando modelo: ${Math.round(p.progress)} %`) }));
}

export async function transcribe(blob) {
  const context = new AudioContext({ sampleRate: 16000 });
  const audio = (await context.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
  await context.close();
  const run = await model("automatic-speech-recognition", "onnx-community/whisper-base", { dtype: "q8" });
  say("Transcribiendo...");
  return (await run(audio, { language: "spanish", task: "transcribe", chunk_length_s: 30 })).text.trim();
}

export async function voice(view) {
  const file = h("input", { type: "file", accept: "audio/*" }), list = h("div"), out = h("textarea", { placeholder: "Texto transcrito" });
  const show = async (blob) => { out.value = await transcribe(blob); say("Listo. Revisa el texto: puede tener errores."); };
  view.append(h("p", { textContent: "La primera vez descarga un modelo desde huggingface.co. Después procesa en tu equipo." }),
    button("Ver notas de voz del chat abierto", async () => {
      const notes = await page(async () => {
        const chat = window.WPP.chat.getActiveChat();
        if (!chat) return [];
        const all = await window.WPP.chat.getMessages(chat.id, { count: 100 });
        return all.filter((m) => ["ptt", "audio"].includes(m.type)).map((m) => ({ id: m.id.toString(), t: m.t, seconds: m.duration, mine: m.id.fromMe }));
      });
      list.replaceChildren(...notes.reverse().slice(0, 20).map((n) =>
        button(`${n.mine ? "Tú" : "Contacto"} · ${new Date(n.t * 1000).toLocaleString()} · ${n.seconds} s`, async () => {
          say("Obteniendo audio...");
          const data = await page(async (id) => {
            const blob = await window.WPP.chat.downloadMedia(id);
            return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
          }, n.id);
          await show(await (await fetch(data)).blob());
        })));
      say(notes.length ? "" : "Abre un chat que tenga notas de voz.");
    }, "primary"), list, h("label", {}, "O elige un audio", file),
    button("Transcribir archivo", async () => { if (!file.files[0]) throw new Error("Elige un audio."); await show(file.files[0]); }),
    out, button("Copiar texto", async () => { await navigator.clipboard.writeText(out.value); say("Copiado."); }));
}

export function cutout(view) {
  const file = h("input", { type: "file", accept: "image/*" }), out = h("div");
  view.append(h("p", { textContent: "Funciona mejor con personas. Crea un sticker sin fondo." }), file,
    button("Quitar fondo", async () => {
      if (!file.files[0]) throw new Error("Elige una foto.");
      const run = await model("background-removal", "Xenova/modnet", { dtype: "fp32" });
      say("Procesando...");
      const url = URL.createObjectURL(file.files[0]);
      const result = await run(url);
      URL.revokeObjectURL(url);
      const image = (Array.isArray(result) ? result[0] : result).toCanvas();
      const canvas = h("canvas", { width: 512, height: 512 }), k = 512 / Math.max(image.width, image.height);
      canvas.getContext("2d").drawImage(image, (512 - image.width * k) / 2, (512 - image.height * k) / 2, image.width * k, image.height * k);
      stickerResult(out, await new Promise((ok) => canvas.toBlob(ok, "image/webp", 0.85)));
      say("Sticker listo.");
    }, "primary"), out);
}
