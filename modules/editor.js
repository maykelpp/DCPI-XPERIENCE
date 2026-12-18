import { h, button, say, idb, addMedia, download } from "./app.js";
import { convert, ffrun, cancel } from "./convert.js";

const ratios = { "": 0, "1:1": 1, "9:16": 9 / 16, "16:9": 16 / 9 };
const even = (n) => Math.round(n / 2) * 2;
function size(w, h0, ratio) {
  if (ratios[ratio]) [w, h0] = ratios[ratio] > 1 ? [720, 720 / ratios[ratio]] : [720 * ratios[ratio], 720];
  const k = Math.min(1, 720 / Math.max(w, h0));
  return [even(w * k), even(h0 * k)];
}
function caption(g, w, h0, text) {
  if (!text) return;
  let px = Math.round(h0 / 14);
  g.font = `bold ${px}px sans-serif`;
  px = Math.min(px, Math.floor((px * w * 0.92) / g.measureText(text).width));
  Object.assign(g, { font: `bold ${px}px sans-serif`, textAlign: "center", lineWidth: px / 6, strokeStyle: "#000", fillStyle: "#fff" });
  g.strokeText(text, w / 2, h0 - px); g.fillText(text, w / 2, h0 - px);
}
async function image(file, o) {
  const img = await createImageBitmap(file), turn = Number(o.rotate), side = turn % 180 !== 0;
  const [w, h0] = o.format === "sticker" ? [512, 512] : size(side ? img.height : img.width, side ? img.width : img.height, o.ratio);
  const canvas = h("canvas", { width: w, height: h0 }), g = canvas.getContext("2d");
  g.save(); g.translate(w / 2, h0 / 2); g.rotate((turn * Math.PI) / 180);
  g.filter = { gray: "grayscale(1)", invert: "invert(1)" }[o.effect] || "none";
  if (o.effect === "mirror") g.scale(-1, 1);
  const [bw, bh] = side ? [h0, w] : [w, h0], k = (o.format === "sticker" ? Math.min : Math.max)(bw / img.width, bh / img.height);
  g.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
  g.restore(); caption(g, w, h0, o.text);
  const type = "image/" + (o.format === "sticker" ? "webp" : o.format);
  return new Promise((ok) => canvas.toBlob(ok, type, 0.82));
}
export async function edit(file, o, progress) {
  if (file.type.startsWith("image/")) return image(file, o);
  const speed = Number(o.speed), volume = o.mute ? 0 : Number(o.volume) / 100;
  const length = Math.max(1, Number(o.to) - Number(o.from));
  const cut = ["-ss", String(Number(o.from)), "-t", String(length), "-i", "/src/a"];
  const sound = `volume=${volume},atempo=${speed}`;
  const audio = { mp3: ["libmp3lame", "audio/mpeg"], m4a: ["aac", "audio/mp4"], wav: ["pcm_s16le", "audio/wav"] }[o.format];
  if (audio) return ffrun([file], [...cut, "-vn", "-af", sound, "-c:a", audio[0]], "o." + o.format, audio[1], progress);
  const video = document.createElement("video");
  video.src = URL.createObjectURL(file);
  await new Promise((ok, ko) => { video.onloadedmetadata = ok; video.onerror = () => ko(new Error("No se puede leer el vídeo.")); });
  const sticker = o.format === "sticker";
  const [w, h0] = sticker ? [512, 512] : size(video.videoWidth, video.videoHeight, o.ratio);
  URL.revokeObjectURL(video.src);
  const layer = h("canvas", { width: w, height: h0 });
  caption(layer.getContext("2d"), w, h0, o.text);
  const text = await new Promise((ok) => layer.toBlob(ok, "image/png"));
  const effect = { gray: ",hue=s=0", invert: ",negate", mirror: ",hflip" }[o.effect] || "";
  const graph = `[0:v]scale=${w}:${h0}:force_original_aspect_ratio=decrease,pad=${w}:${h0}:-1:-1${effect},setpts=PTS/${speed}[v];[v][1:v]overlay=0:0,format=yuv420p[out]`;
  const args = [...cut, "-i", "/src/b", "-filter_complex", graph, "-map", "[out]"];
  if (sticker) return ffrun([file, text], [...args, "-t", "6", "-r", "10", "-c:v", "libwebp", "-loop", "0", "-q:v", "35"], "o.webp", "image/webp", progress);
  return ffrun([file, text], [...args, "-map", "0:a:0?", "-af", sound, "-r", "30", "-c:v", "libx264", "-preset", "ultrafast", "-profile:v", "main",
    "-b:v", "1200k", "-c:a", "aac", "-ar", "44100", "-movflags", "+faststart"], "o.mp4", "video/mp4", progress);
}
function beep() {
  const audio = new AudioContext(), tone = audio.createOscillator();
  tone.connect(audio.destination); tone.frequency.value = 880; tone.start(); tone.stop(audio.currentTime + 0.15);
}

export async function editor(view) {
  const items = (await idb("getAll")).sort((a, b) => b.date - a.date);
  const source = h("select", {}, h("option", { value: "", textContent: "Elegir de la biblioteca" }), items.map((m) => h("option", { value: m.id, textContent: m.name })));
  const file = h("input", { type: "file", accept: "image/*,video/*,audio/*" });
  const f = {}, form = h("div"), out = h("div");
  const field = (key, label, el) => { f[key] = el; return h("label", { className: "row" }, label, el); };
  const number = (value, min, max) => h("input", { type: "number", value, min, max, step: "any" });
  const list = (pairs) => h("select", {}, pairs.map(([value, textContent]) => h("option", { value, textContent })));
  let current;
  const build = (picked) => {
    current = picked; out.replaceChildren();
    const kind = picked?.type.split("/")[0];
    if (!kind) return form.replaceChildren();
    const formats = { video: [["mp4", "Vídeo MP4"], ["sticker", "Sticker animado"], ["mp3", "Solo audio MP3"]], audio: [["mp3", "MP3"], ["m4a", "M4A"], ["wav", "WAV"]],
      image: [["jpeg", "JPG"], ["png", "PNG"], ["webp", "WebP"], ["sticker", "Sticker"]] }[kind];
    const visual = kind === "audio" ? [] : [field("ratio", "Formato de pantalla", list(Object.keys(ratios).map((r) => [r, r || "Original"]))),
      field("effect", "Efecto", list([["", "Ninguno"], ["gray", "Blanco y negro"], ["invert", "Invertir"], ["mirror", "Espejo"]])),
      field("text", "Subtítulo", h("input", { maxLength: 80 }))];
    const extra = kind === "image" ? [field("rotate", "Girar", list([["0", "No"], ["90", "90°"], ["180", "180°"], ["270", "270°"]]))]
      : [field("from", "Desde (s)", number(0, 0)), field("to", "Hasta (s)", number(60, 1)), field("speed", "Velocidad", number(1, 0.5, 4)),
        field("volume", "Volumen %", number(100, 0, 300)), field("mute", "Silenciar", h("input", { type: "checkbox", className: "switch" }))];
    form.replaceChildren(field("format", "Guardar como", list(formats)), ...visual, ...extra);
  };
  source.onchange = () => build(items.find((m) => m.id === source.value)?.blob);
  file.onchange = () => build(file.files[0]);
  view.append(source, file, form, button("Crear vista previa", async () => {
    if (!current) throw new Error("Elige un archivo.");
    const o = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.type === "checkbox" ? el.checked : el.value]));
    say("Procesando...");
    const progress = (p) => say(`Procesando: ${p} %`);
    let blob;
    try { blob = await edit(current, o, progress); }
    catch (e) {
      if (!current.type.startsWith("video/") || !e.message.startsWith("No se pudo crear")) throw e;
      blob = await edit(await convert(current, { length: 600 }, progress), o, progress); // p. ej. AV1
    }
    const kind = blob.type.split("/")[0], ext = blob.type.split("/")[1].replace("mpeg", "mp3");
    const name = `editado-${Date.now()}.${ext}`;
    await addMedia(blob, name, o.format === "sticker" ? "sticker" : blob.type === "video/mp4" ? "preparado" : "archivo");
    out.replaceChildren(h(kind === "image" ? "img" : kind === "audio" ? "audio" : "video", { src: URL.createObjectURL(blob), controls: true, alt: "Resultado" }),
      button("Descargar", () => download(blob, name)));
    say("Listo y guardado en la biblioteca."); beep();
  }, "primary"), button("Cancelar proceso", () => { cancel(); say("Cancelado."); }), out);
}
