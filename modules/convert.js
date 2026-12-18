// Convierte a MP4 H.264/AAC con ffmpeg.wasm, con ajustes como los de HandBrake.
import { FFmpeg } from "../vendor/ffmpeg/classes.js";

let engine;
async function load() {
  if (engine) return engine;
  const ff = new FFmpeg();
  const url = (f) => new URL("../vendor/ffmpeg/" + f, import.meta.url).href;
  await ff.load({ coreURL: url("ffmpeg-core.js"), wasmURL: url("ffmpeg-core.wasm") });
  return (engine = ff);
}

// Si ffmpeg no puede leer el original (p. ej. AV1), el navegador lo decodifica
// en tiempo real a un archivo intermedio y se vuelve a convertir.
export async function convert(file, job, onProgress) {
  try { return await attempt(file, job, onProgress, false); }
  catch { /* segunda vía */ }
  const copy = await rerecord(file, job, onProgress);
  return attempt(copy, { length: job.length, speed: job.speed }, onProgress, true);
}

async function rerecord(file, { from = 0, length = 600 }, onProgress = () => {}) {
  const video = document.createElement("video"), url = URL.createObjectURL(file);
  const event = (target, name) => new Promise((ok, ko) => {
    target.addEventListener(name, ok, { once: true });
    target.addEventListener("error", () => ko(new Error("El navegador tampoco puede leer este vídeo.")), { once: true });
  });
  try {
    video.src = url; video.volume = 0;
    await event(video, "loadedmetadata");
    if (from) { video.currentTime = from; await event(video, "seeked"); }
    const end = Math.min(video.duration, from + length);
    await video.play();
    const rec = new MediaRecorder(video.captureStream(), { mimeType: "video/webm;codecs=vp8,opus", videoBitsPerSecond: 2500000 });
    const parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const stopped = event(rec, "stop");
    rec.start(1000);
    await new Promise((ok) => {
      const timer = setInterval(() => {
        onProgress(Math.min(99, Math.floor((100 * (video.currentTime - from)) / (end - from))));
        if (video.currentTime >= end || video.ended || video.paused) { clearInterval(timer); ok(); }
      }, 200);
    });
    const complete = video.currentTime >= end - 1;
    if (rec.state !== "inactive") rec.stop();
    await stopped; video.pause();
    if (!complete) throw new Error("La preparación se interrumpió. No cierres el panel.");
    return new File(parts, "intermedio.webm", { type: "video/webm" });
  } finally { URL.revokeObjectURL(url); }
}

async function attempt(file, { from = 0, length = 600, speed = 1 } = {}, onProgress = () => {}, light) {
  if (file.size > 500 * 1024 * 1024) throw new Error("El archivo original supera los 500 MB.");
  const ff = await load();
  // Ajusta la calidad para que el resultado quede por debajo de 40 MB.
  const kbps = Math.min(1400, Math.floor((36 * 8192) / (length / speed)) - 96), side = light ? 640 : kbps < 700 ? 854 : 1280;
  const progress = ({ time }) => onProgress(Math.max(0, Math.min(99, Math.round(time / 1e4 / (length / speed)))));
  const log = [];
  const record = ({ message }) => { log.push(message); if (log.length > 40) log.shift(); };
  ff.on("progress", progress);
  ff.on("log", record);
  let failed = false;
  try {
    // WORKERFS lee el archivo sin copiarlo entero en memoria.
    await ff.createDir("/src").catch(() => {});
    await ff.mount("WORKERFS", { files: [new File([file], "in")] }, "/src");
    const scale = `scale='if(gt(iw,ih),min(${side},iw),-2)':'if(gt(iw,ih),-2,min(${side},ih))',scale=trunc(iw/2)*2:trunc(ih/2)*2`;
    // Menos filtros: solo se acelera cuando hace falta.
    const video = speed === 1 ? scale : `${scale},setpts=PTS/${speed}`;
    const encode = ["-vf", video, "-r", "30", ...(speed === 1 ? [] : ["-af", `atempo=${speed}`]),
      "-c:v", "libx264", "-preset", light ? "ultrafast" : "veryfast", "-profile:v", "main", "-bf", "0", "-pix_fmt", "yuv420p", "-b:v", `${kbps}k`,
      "-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "96k"];
    const code = await ff.exec(["-ss", String(from), "-t", String(length), "-i", "/src/in",
      "-map", "0:v:0", "-map", "0:a:0?", "-sn", "-dn", ...encode, "-map_metadata", "-1", "-map_chapters", "-1", "-movflags", "+faststart", "out.mp4"]);
    if (code !== 0) throw new Error("código " + code);
    return new Blob([await ff.readFile("out.mp4")], { type: "video/mp4" });
  } catch (e) {
    failed = true;
    const why = log.filter((l) => /error|invalid|memory|unsupported|abort/i.test(l)).slice(-2).join(" | ");
    throw new Error(`No se pudo convertir: ${why || e.message || e}`);
  } finally {
    ff.off("progress", progress);
    ff.off("log", record);
    if (failed) { ff.terminate(); engine = null; }
    else { await ff.unmount("/src"); await ff.deleteFile("out.mp4"); }
  }
}

// Ejecuta ffmpeg con varios archivos de entrada (/src/a, /src/b).
export const cancel = () => { engine?.terminate(); engine = null; };
export async function ffrun(files, args, out, type, onProgress) {
  const ff = await load();
  await ff.createDir("/src").catch(() => {});
  await ff.mount("WORKERFS", { files: files.map((f, i) => new File([f], "ab"[i])) }, "/src");
  if (onProgress) ff.on("progress", ({ progress }) => onProgress(Math.max(0, Math.min(99, Math.round(progress * 100)))));
  try {
    if ((await ff.exec([...args, out])) !== 0) throw new Error("No se pudo crear el archivo.");
    return new Blob([await ff.readFile(out)], { type });
  } catch (e) { ff.terminate(); engine = null; throw e; }
  finally { if (engine) { await ff.unmount("/src"); await ff.deleteFile(out).catch(() => {}); } }
}
export const stickerAnim = (video) => ffrun([video], ["-t", "6", "-i", "/src/a", "-vf",
  "fps=10,scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:-1:-1:color=#00000000",
  "-c:v", "libwebp", "-loop", "0", "-an", "-q:v", "35"], "s.webp", "image/webp");
export const imageAudio = (image, audio) => ffrun([image, audio], ["-loop", "1", "-framerate", "24", "-i", "/src/a", "-i", "/src/b",
  "-map", "0:v:0", "-map", "1:a:0", "-t", "180", "-vf", "scale=720:720:force_original_aspect_ratio=decrease,pad=720:720:-1:-1",
  "-c:v", "libx264", "-preset", "ultrafast", "-tune", "stillimage", "-profile:v", "main", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-ar", "44100", "-b:a", "128k", "-shortest", "-movflags", "+faststart"], "v.mp4", "video/mp4");
