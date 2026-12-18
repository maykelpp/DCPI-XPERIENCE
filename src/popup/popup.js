const $ = id => document.getElementById(id);
const inputs = () => [...document.querySelectorAll(".controls input, .controls select")].filter(i => i.id !== "mute");
const read = () => Object.fromEntries(inputs().map(i => [i.id === "sound" ? "soundEnabled" : i.id,
  i.type === "checkbox" ? i.checked : i.type === "range" ? Number(i.value) : i.value]));
let on = false;
async function save(enabled) {
  on = enabled;
  const { dcpiSites = {} } = await chrome.storage.local.get("dcpiSites");
  await chrome.storage.local.set({ dcpiSites: { ...dcpiSites, "*": { ...read(), enabled } } });
  $("status").textContent = enabled ? "ACTIVE" : "OFF";
}
async function init() {
  const { dcpiSites = {}, dcpiMute } = await chrome.storage.local.get(["dcpiSites", "dcpiMute"]);
  const c = dcpiSites["*"] || {};
  for (const i of inputs()) {
    const v = c[i.id === "sound" ? "soundEnabled" : i.id];
    if (v !== undefined) i[i.type === "checkbox" ? "checked" : "value"] = v;
  }
  $("mute").checked = !!dcpiMute;
  on = !!c.enabled; $("status").textContent = on ? "ACTIVE" : "OFF";
  $("siteName").textContent = "Una sola configuración para todas las webs";
  $("warn").hidden = !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
$("activate").addEventListener("click", async () => {
  if (!(await chrome.permissions.request({ origins: ["http://*/*", "https://*/*"] }))) return;
  await save(true);
  const res = await chrome.runtime.sendMessage({ type: "DCPI_ACTIVATE" });
  $("message").textContent = res?.ok ? "Activado. Haz un clic en la web para que suene." : "Error: " + res?.error;
});
$("disable").addEventListener("click", () => save(false));
document.querySelector(".controls").addEventListener("change", async e => {
  if (e.target.id === "mute") return chrome.storage.local.set({ dcpiMute: e.target.checked });
  // El tema principal manda: se quita el tema del Studio que lo tapaba.
  if (e.target.id === "theme") {
    const { dcpiPacks = [] } = await chrome.storage.local.get("dcpiPacks");
    await chrome.storage.local.set({ dcpiPacks: dcpiPacks.filter(id => id[0] !== "t") });
  }
  if (on) save(true);
});
$("intensity").addEventListener("input", () => $("intensityValue").textContent = $("intensity").value + "%");
$("wa").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url?.startsWith("https://web.whatsapp.com/"))
    chrome.tabs.sendMessage(tab.id, { type: "menu" }).catch(() => $("message").textContent = "Recarga WhatsApp Web (F5).");
  else chrome.tabs.create({ url: "https://web.whatsapp.com/" });
});
async function sites() {
  let { dcpiSites = {}, dcpiUpdate } = await chrome.storage.local.get(["dcpiSites", "dcpiUpdate"]);
  const clean = self.dcpiClean(dcpiSites);
  if (Object.keys(clean).length !== Object.keys(dcpiSites).length) { dcpiSites = clean; await chrome.storage.local.set({ dcpiSites }); }
  $("update").hidden = !dcpiUpdate;
  if (dcpiUpdate) { $("updateLink").href = chrome.runtime.getURL("src/update/update.html"); $("updateLink").textContent = "Actualizar a la versión " + dcpiUpdate.version; }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = ""; try { host = new URL(tab.url).hostname; } catch { /* página interna */ }
  const web = !!host && tab.url.startsWith("http"), entry = dcpiSites[host] || {};
  $("pause").hidden = $("rhythmSite").hidden = !web;
  $("pause").textContent = (entry.enabled === false ? "Reanudar en " : "Pausar en ") + host;
  $("rhythmSite").textContent = (entry.beat === false ? "Activar ritmo en " : "Quitar ritmo en ") + host;
  const write = async (site, next) => {
    const all = { ...dcpiSites };
    Object.keys(next).length ? (all[site] = next) : delete all[site];
    await chrome.storage.local.set({ dcpiSites: all }); sites();
  };
  const flip = key => { const n = { ...entry }; n[key] === false ? delete n[key] : (n[key] = false); write(host, n); };
  $("pause").onclick = () => flip("enabled");
  $("rhythmSite").onclick = () => flip("beat");
  $("paused").replaceChildren(...Object.keys(dcpiSites).filter(h => h !== "*").map(h => {
    const li = document.createElement("li"), btn = document.createElement("button");
    li.append(h + (dcpiSites[h].enabled === false ? " (pausada)" : " (sin ritmo)")); btn.textContent = "Reanudar";
    btn.onclick = () => write(h, {}); li.append(btn); return li;
  }));
}
chrome.tabs.onActivated.addListener(sites); chrome.tabs.onUpdated.addListener((_i, c) => c.url && sites());
const TEMPLATES = {
  club: { viz: "bars", vizColor: "dcpi", vizBand: "bass", vizSize: 40, vizSens: 65, beatBand: "bass", beatPower: 90, fxShake: true, fx3d: true, fxGlitch: false, fxColor: true },
  neon: { viz: "mirror", vizColor: "rainbow", vizBand: "all", vizSize: 45, vizSens: 55, beatBand: "all", beatPower: 70, fxShake: false, fx3d: true, fxGlitch: true, fxColor: true },
  cine: { viz: "circle", vizColor: "dcpi", vizBand: "all", vizSize: 70, vizSens: 50, beatBand: "bass", beatPower: 60, fxShake: true, fx3d: true, fxGlitch: false, fxColor: false },
  suave: { viz: "wave", vizColor: "mono", vizBand: "mid", vizSize: 25, vizSens: 45, beatBand: "mid", beatPower: 35, fxShake: false, fx3d: false, fxGlitch: false, fxColor: true },
  solo: { viz: "bars", vizColor: "rainbow", vizBand: "all", vizSize: 50, vizSens: 60, beat: false }
};
function fill(values) {
  for (const [k, v] of Object.entries(values)) {
    const i = $(k === "soundEnabled" ? "sound" : k);
    if (i && i.id !== "importFile") i[i.type === "checkbox" ? "checked" : "value"] = v;
  }
  document.querySelector(".controls").dispatchEvent(new Event("change", { bubbles: true }));
}
$("template").addEventListener("change", e => { if (TEMPLATES[e.target.value]) fill(TEMPLATES[e.target.value]); });
$("export").addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(read(), null, 2)], { type: "application/json" }));
  link.download = "plantilla-dcpi.json"; link.click(); URL.revokeObjectURL(link.href);
});
$("import").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async e => {
  try { fill(JSON.parse(await e.target.files[0].text())); $("message").textContent = "Plantilla importada."; }
  catch { $("message").textContent = "El archivo no es una plantilla válida."; }
});
init(); sites();
