// Utilidades compartidas: DOM seguro, puente con WhatsApp y persistencia.
export function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.flat().filter((k) => k != null)); // los textos nunca se interpretan como HTML
  return el;
}
export const say = (t) => (document.getElementById("status").textContent = t);
export const run = (fn) => async (...a) => { try { say(""); await fn(...a); } catch (e) { say(e.message); } };
export const button = (label, fn, className = "") => h("button", { textContent: label, onclick: run(fn), className });
// Borrado con confirmación en dos clics.
export function danger(label, fn) {
  let armed = false;
  const b = button(label, async () => {
    if (!armed) { armed = true; b.textContent = "Pulsa otra vez para confirmar"; return; }
    await fn();
  });
  return b;
}
// Ejecuta una función dentro de la página, donde vive WPPConnect (window.WPP).
export async function page(func, ...args) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.startsWith("https://web.whatsapp.com/")) throw new Error("Activa la pestaña de WhatsApp Web.");
  const target = { tabId: tab.id };
  const [ready] = await chrome.scripting.executeScript({ target, world: "MAIN", func: () => !!window.WPP?.isReady });
  if (!ready.result) throw new Error("WPPConnect no está listo. Recarga WhatsApp Web y espera a que carguen los chats.");
  const [out] = await chrome.scripting.executeScript({ target, world: "MAIN", args, func });
  if (out.error) throw new Error(out.error.message || String(out.error));
  return out.result;
}
export const db = { contacts: {}, replies: [], used: 0, ai: 0, videos: 0, blur: false };
export const load = async () => Object.assign(db, (await chrome.storage.local.get("db")).db);
export const save = () => chrome.storage.local.set({ db });
export const contact = (name) => {
  if (!Object.hasOwn(db.contacts, name))
    Object.defineProperty(db.contacts, name, { value: { note: "", tags: "", stage: "Nuevo" }, enumerable: true, writable: true, configurable: true });
  return db.contacts[name];
};
export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  h("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
// IndexedDB para archivos.
const open = () => new Promise((ok, ko) => {
  const r = indexedDB.open("dcpi", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("media", { keyPath: "id" });
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
export async function idb(method, arg) {
  const base = await open();
  return new Promise((ok, ko) => {
    const tx = base.transaction("media", "readwrite");
    const req = tx.objectStore("media")[method](arg);
    tx.oncomplete = () => { base.close(); ok(req.result); };
    tx.onerror = tx.onabort = () => { base.close(); ko(tx.error); };
  });
}
export const addMedia = (blob, name, source, meta) =>
  idb("put", { id: crypto.randomUUID(), blob, name, source, meta, date: Date.now() });
