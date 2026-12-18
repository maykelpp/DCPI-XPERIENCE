import { h, button, danger, say, page, idb, download } from "./app.js";
import { csv } from "./core.js";

const bar = (label, value, max) => h("div", {}, h("span", { textContent: `${label}: ${value}` }), h("meter", { max: max || 1, value }));
const card = (title, ...kids) => h("div", { className: "card" }, h("b", { textContent: title }), ...kids);

// Lee quién vio mis estados activos y lo suma al historial local.
async function refresh() {
  const found = await page(async () => {
    const out = [];
    for (const m of (await window.WPP.status.getMyStatus())?.getAllMsgs() || []) {
      const info = await window.WPP.chat.getMessageACK(m.id.toString());
      out.push({ id: m.id.toString(), t: m.t, type: m.type, viewers: (info.participants || []).filter((p) => p.readAt || p.playedAt).map((p) => {
        const id = (p.wid || p.id)?.toString() || "", c = window.WPP.whatsapp.ContactStore.get(id);
        return { id, name: c?.name || c?.pushname || id.split("@")[0], at: p.readAt || p.playedAt };
      }) });
    }
    return out;
  });
  const { statusLog = {} } = await chrome.storage.local.get("statusLog");
  for (const s of found) {
    const merged = new Map([...(statusLog[s.id]?.viewers || []), ...s.viewers].map((v) => [v.id, v]));
    statusLog[s.id] = { ...s, viewers: [...merged.values()] };
  }
  await chrome.storage.local.set({ statusLog });
}

export async function analytics(view, _, redraw) {
  const { statusLog = {} } = await chrome.storage.local.get("statusLog");
  const all = Object.values(statusLog).sort((a, b) => b.t - a.t);
  const totals = new Map();
  all.forEach((s) => s.viewers.forEach((v) => totals.set(v.name, (totals.get(v.name) || 0) + 1)));
  const max = Math.max(0, ...all.map((s) => s.viewers.length));
  const date = (t) => new Date(t * 1000).toLocaleString();
  view.append(h("p", { textContent: "Solo mis estados. Con las confirmaciones de lectura apagadas, WhatsApp no entrega quién vio." }),
    button("Actualizar", async () => { say("Consultando..."); await refresh(); redraw(); }, "primary"),
    card(`${all.length} estados en el historial`, ...all.slice(0, 20).map((s) => bar(date(s.t), s.viewers.length, max))),
    card("Quién me ve más", ...[...totals].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, n]) => bar(name, n, all.length))),
    ...all.slice(0, 20).map((s) => h("details", { className: "card" }, h("summary", { textContent: `${date(s.t)} · ${s.type} · ${s.viewers.length} vistas` }),
      ...s.viewers.sort((a, b) => a.at - b.at).map((v) => h("p", { textContent: `${v.name} · ${date(v.at)}` })))),
    button("Exportar CSV", () => download(new Blob(["\ufeff" + csv([["Estado", "Nombre", "Visto"], ...all.flatMap((s) => s.viewers.map((v) => [date(s.t), v.name, date(v.at)]))])], { type: "text/csv" }), "dcpi-vistas.csv")),
    danger("Borrar historial", async () => { await chrome.storage.local.remove("statusLog"); redraw(); }));
}

export async function dashboard(view) {
  const media = await idb("getAll");
  const { statusLog = {}, people = {} } = await chrome.storage.local.get(["statusLog", "people"]);
  const chats = await page(() => {
    const list = window.WPP.whatsapp.ChatStore.getModelsArray();
    return { total: list.length, unread: list.filter((c) => c.unreadCount > 0).length, groups: list.filter((c) => c.id.server === "g.us").length };
  }).catch(() => null);
  const stat = (label, value) => h("div", { className: "card" }, h("b", { className: "big", textContent: value }), h("p", { textContent: label }));
  view.append(h("div", { className: "grid" },
    stat("Conversaciones", chats?.total ?? "-"), stat("Sin leer", chats?.unread ?? "-"), stat("Grupos", chats?.groups ?? "-"),
    stat("Estados registrados", Object.keys(statusLog).length), stat("Vistas acumuladas", Object.values(statusLog).reduce((n, s) => n + s.viewers.length, 0)),
    stat("Contactos favoritos", Object.values(people).filter((p) => p.fav).length), stat("Archivos en biblioteca", media.length),
    stat("MB usados", (media.reduce((n, m) => n + m.blob.size, 0) / 1048576).toFixed(1))));
}
