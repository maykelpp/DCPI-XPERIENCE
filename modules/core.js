// Funciones puras (probadas con Node).
export const clean = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
export const fill = (tpl, name) => tpl.replaceAll("{nombre}", () => name || "");
export const smart = (note) => ({
  tasks: note.split("\n").filter((l) => /^\s*(-|pendiente:)/i.test(l)),
  dates: note.match(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g) || [],
  tags: note.match(/#[\p{L}\p{N}_]+/gu) || [],
});
// Resumen extractivo: elige las frases con palabras más frecuentes.
export function summarize(text, n = 3) {
  const s = text.replace(/\[[^\]]*\][^:\n]*:/g, "").split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  const words = (x) => x.toLowerCase().match(/\p{L}{4,}/gu) || [];
  const freq = new Map();
  s.flatMap(words).forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
  const score = (x) => words(x).reduce((a, w) => a + freq.get(w), 0) / (words(x).length || 1);
  const top = new Set([...s].sort((a, b) => score(b) - score(a)).slice(0, n));
  return s.filter((x) => top.has(x)).join("\n");
}
export const csv = (rows) => rows.map((r) => r.map((c) => {
  let v = String(c ?? "");
  if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; // evita fórmulas en Excel
  return `"${v.replaceAll('"', '""')}"`;
}).join(",")).join("\r\n");
export function segment(duration, start, max) {
  const from = Math.min(Math.max(Number(start) || 0, 0), duration);
  return { from, to: Math.min(duration, from + Math.min(max, 180)) };
}
// Divide un vídeo (máximo 600 s) en tramos que WhatsApp admite.
export function splitParts(duration, max = 90) {
  const total = Math.min(duration, 600), out = [];
  for (let from = 0; total - from >= 1; from += max) out.push({ from, to: Math.min(total, from + max) });
  return out;
}
// Un perfil importado acaba dentro de CSS: solo se aceptan valores conocidos y seguros.
export function safeProfile(p = {}) {
  const ok = (v) => /^(#[0-9a-f]{6}|\d{1,3}|true|false|Verdana|Georgia|Consolas|Comic Sans MS|none|stars|snow|bubbles|rain|hearts|bottom|top|right|universo|navidad|verde|aurora|oceano|foto|[a-z]{3,12}|Segoe Script|Impact|Trebuchet MS|Ink Free|Gabriola|original)$/i.test(String(v));
  const pick = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => /^[\w ]+$/.test(k) && typeof v !== "object" && ok(v)));
  const { custom, ...rest } = p;
  const { theme, alpha, blur } = pick(rest);
  return { theme: theme ?? "", alpha: alpha ?? 15, blur: blur ?? 24, custom: pick(custom) };
}
