import { h, button, danger, say, page, run } from "./app.js";

export async function contacts(view) {
  const list = await page(() => window.WPP.whatsapp.ChatStore.getModelsArray().filter((c) => ["c.us", "lid"].includes(c.id.server))
    .map((c) => ({ id: c.id.toString(), name: c.contact?.name || c.contact?.pushname || c.formattedTitle || c.id.user })));
  const { people = {} } = await chrome.storage.local.get("people");
  const search = h("input", { placeholder: "Buscar por nombre, etiqueta o nota" }), box = h("div"), detail = h("div");
  const open = async (c) => {
    say("Cargando ficha...");
    const info = await page(async (id) => {
      const safe = async (fn) => { try { return await fn(); } catch { return null; } };
      const W = window.WPP.contact, model = await safe(() => W.get(id));
      const photo = await safe(() => W.getProfilePictureUrl(id, true));
      const about = await safe(() => W.getStatus(id));
      const business = await safe(() => W.getBusinessProfile(id));
      const groups = (await safe(() => W.getCommonGroups(id))) || [];
      return { photo: photo || "", about: about?.status || about || "", number: model?.phoneNumber?.user || (id.endsWith("@c.us") ? id.split("@")[0] : ""),
        business: [business?.description, business?.email, business?.address, ...(business?.website || []).map((w) => w.url || w)].filter((x) => typeof x === "string" && x),
        groups: groups.map((g) => window.WPP.whatsapp.ChatStore.get(g.toString())?.formattedTitle || g.user) };
    }, c.id);
    const p = (people[c.id] ||= { note: "", tags: "", fav: false });
    const save = run(() => chrome.storage.local.set({ people }));
    const note = h("textarea", { value: p.note, maxLength: 3000, placeholder: "Nota privada", oninput: () => { p.note = note.value; save(); } });
    const tags = h("input", { value: p.tags, maxLength: 200, placeholder: "Etiquetas", oninput: () => { p.tags = tags.value; save(); } });
    const fav = h("input", { type: "checkbox", className: "switch", checked: p.fav, onchange: () => { p.fav = fav.checked; save(); draw(); } });
    detail.replaceChildren(h("div", { className: "card" },
      info.photo.startsWith("https://") ? h("img", { src: info.photo, alt: "Foto de perfil", className: "avatar" }) : null, h("h3", { textContent: c.name }),
      h("p", { textContent: info.number ? "+" + info.number : "Número no disponible" }), h("p", { textContent: String(info.about || "Sin descripción") }),
      ...info.business.map((t) => h("p", { textContent: t })), h("p", { textContent: "Grupos en común: " + (info.groups.join(", ") || "ninguno") }),
      h("label", { className: "row" }, "Favorito", fav), tags, note,
      // Función del móvil que la web no ofrece: compartir ubicación.
      danger("Enviarle mi ubicación actual", async () => {
        const pos = await new Promise((ok, ko) => navigator.geolocation.getCurrentPosition(ok, () => ko(new Error("No se pudo obtener la ubicación.")), { enableHighAccuracy: true }));
        await page(async (id, lat, lng) => { await window.WPP.chat.sendLocationMessage(id, { lat, lng }); }, c.id, pos.coords.latitude, pos.coords.longitude);
        say("Ubicación enviada.");
      })));
    say("");
  };
  const draw = () => {
    const q = search.value.toLowerCase();
    const found = list.filter((c) => `${c.name} ${people[c.id]?.tags || ""} ${people[c.id]?.note || ""}`.toLowerCase().includes(q))
      .sort((a, b) => !!people[b.id]?.fav - !!people[a.id]?.fav || a.name.localeCompare(b.name));
    box.replaceChildren(...found.slice(0, 60).map((c) => button((people[c.id]?.fav ? "Favorito · " : "") + c.name, () => open(c))));
  };
  search.oninput = draw; draw();
  view.append(search, detail, box);
}
