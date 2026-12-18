importScripts("src/clean.js");
const UPDATE_URL = ""; // lo rellena tools/build.mjs
const ALL = ["http://*/*", "https://*/*"];
const FILES = ["engine/engine", "engine/motion", "engine/fx", "engine/audio", "studio/packs", "studio/effects"].map(f => `src/${f}.js`);
async function register() {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  await chrome.scripting.unregisterContentScripts();
  if (await chrome.permissions.contains({ origins: ALL }))
    await chrome.scripting.registerContentScripts([{ id: "dcpi-all", matches: ALL, js: FILES, runAt: "document_idle" }]);
}
async function activate() {
  await register();
  for (const t of await chrome.tabs.query({ url: ALL }))
    chrome.scripting.executeScript({ target: { tabId: t.id }, files: FILES }).catch(() => {});
}
async function tidy() {
  const { dcpiSites } = await chrome.storage.local.get("dcpiSites");
  if (dcpiSites) await chrome.storage.local.set({ dcpiSites: self.dcpiClean(dcpiSites) });
}
const newer = (a, b) => { const x = a.split("."), y = b.split("."); for (let i = 0; i < 3; i++) { const d = (+x[i] || 0) - (+y[i] || 0); if (d) return d > 0; } return false; };
// Solo avisa de una versión nueva; no descarga ni ejecuta nada.
async function checkUpdate() {
  if (!UPDATE_URL) return;
  try {
    const info = await (await fetch(UPDATE_URL + "/latest.json", { cache: "no-store" })).json();
    const fresh = newer(info.version, chrome.runtime.getManifest().version);
    await chrome.storage.local.set({ dcpiUpdate: fresh ? info : null });
    chrome.action.setBadgeText({ text: fresh ? "NEW" : "" });
  } catch { /* sin conexión: se reintenta en 12 h */ }
}
chrome.runtime.onInstalled.addListener(() => { register(); tidy(); chrome.alarms.create("dcpi-update", { periodInMinutes: 720 }); checkUpdate(); });
chrome.runtime.onStartup.addListener(() => { tidy(); checkUpdate(); });
chrome.alarms.onAlarm.addListener(a => a.name === "dcpi-update" && checkUpdate());
chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  if (msg?.type === "DCPI_ACTIVATE") {
    activate().then(() => reply({ ok: true }), e => reply({ ok: false, error: e.message }));
    return true;
  }
});

// Página de registro de "Stickers con sonido".
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.waas === "openLog") chrome.tabs.create({ url: chrome.runtime.getURL("vendor/audio-stickers/registro.html") });
});
// Se retiraron las imágenes decorativas incluidas en versiones anteriores.
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === "update") chrome.storage.local.remove("deco"); });
