import { h, run } from "./app.js";

// Desenfoques para que nadie lea tu pantalla. Se ven al pasar el ratón.
const toggles = { blurList: "Desenfocar lista de chats", blurMsg: "Desenfocar mensajes", blurAvatar: "Desenfocar fotos de perfil",
  blurMedia: "Desenfocar fotos y vídeos", blurInput: "Ocultar lo que escribo", blurName: "Desenfocar nombre del chat" };

export async function extras(view) {
  const { opts = {} } = await chrome.storage.local.get("opts");
  view.append(h("div", { className: "card" }, Object.entries(toggles).map(([key, label]) => {
    const box = h("input", { type: "checkbox", checked: !!opts[key], className: "switch" });
    box.onchange = run(async () => { opts[key] = box.checked; await chrome.storage.local.set({ opts }); });
    return h("label", { className: "row" }, label, box);
  })));
}
