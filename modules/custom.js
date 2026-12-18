import { h, button, danger, run, say, download } from "./app.js";
import { safeProfile } from "./core.js";
import { applyPanel } from "./theme.js";
import { menu } from "./studio.js";

export async function custom(view, _, redraw) {
  const { custom: c = {}, deco = [] } = await chrome.storage.local.get(["custom", "deco"]);
  const png = h("input", { type: "file", accept: "image/png" }), size = h("input", { type: "range", min: 60, max: 420, value: 160 });
  const corner = h("select", {}, [["br", "Abajo derecha"], ["bl", "Abajo izquierda"], ["tr", "Arriba derecha"], ["tl", "Arriba izquierda"]].map(([value, textContent]) => h("option", { value, textContent })));
  const save = () => chrome.storage.local.set({ custom: c });
  const field = (label, key, props) => {
    const input = h("input", props);
    if (c[key] != null) input.value = c[key];
    input.onchange = run(async () => { c[key] = input.value; await save(); say("Aplicado."); });
    return h("label", { className: "row" }, label, input);
  };
  const select = (label, key, options) => {
    const s = h("select", {}, options.map(([value, textContent]) => h("option", { value, textContent })));
    s.value = c[key] || "";
    s.onchange = run(async () => { c[key] = s.value; await save(); });
    return h("label", {}, label, s);
  };
  const hide = (name) => {
    const box = h("input", { type: "checkbox", checked: !!c["hide" + name], className: "switch" });
    box.onchange = run(async () => { c["hide" + name] = box.checked; await save(); });
    return h("label", { className: "row" }, "Ocultar " + name, box);
  };
  const flag = (label, key) => {
    const box = h("input", { type: "checkbox", checked: !!c[key], className: "switch" });
    box.onchange = run(async () => { c[key] = box.checked; await save(); });
    return h("label", { className: "row" }, label, box);
  };
  const color = { type: "color" };
  const add = async (blob) => {
    const { deco: list = [] } = await chrome.storage.local.get("deco");
    if (list.length >= 4) throw new Error("Máximo 4 imágenes. Pulsa Quitar todas para cambiarlas.");
    const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    await chrome.storage.local.set({ deco: [...list, { data, corner: corner.value, size: Number(size.value) }] });
    say("Imagen añadida.");
  };
  const inStatus = h("input", { type: "checkbox", className: "switch", checked: !!(await chrome.storage.local.get("themeStatus")).themeStatus });
  inStatus.onchange = run(() => chrome.storage.local.set({ themeStatus: inStatus.checked }));
  view.append(h("label", { className: "row" }, "Aplicar tema también en Estados", inStatus),
    menu("Imágenes PNG sobre WhatsApp", png, corner, h("label", {}, "Tamaño", size),
      button("Añadir mi PNG", async () => {
        const f = png.files[0];
        if (f?.type !== "image/png" || f.size > 1024 * 1024) throw new Error("Elige un PNG de hasta 1 MB.");
        await add(f);
      }), button("Quitar todas", async () => { await chrome.storage.local.remove("deco"); redraw(); })),
    menu("Barra de navegación", select("Barra lateral", "nbar", [["", "Original"], ["auto", "Oculta (aparece en el borde)"], ["bottom", "Abajo flotante"], ["top", "Arriba flotante"], ["right", "Derecha flotante"]]), field("Tamaño de iconos", "isize", { type: "range", min: 16, max: 36 }), field("Color de fondo", "nav", color), field("Color de iconos", "icon", color), ...["Chats", "Estados", "Canales", "Comunidades", "Meta AI"].map(hide)),
    menu("Sonidos y efectos", select("Sonido al pulsar", "sound", [["", "Sin sonido"], ["suave", "Suave"], ["burbuja", "Burbuja"], ["arcade", "Arcade"]]),
      field("Volumen", "volume", { type: "range", min: 5, max: 100 }), flag("Sonido al escribir", "keys"), flag("Chispas al pulsar", "spark"),
      button("Probar sonido", () => DCPI_SOUND(c.sound || "suave", c.volume))),
    menu("Pestaña de Chrome", field("Título de la pestaña", "tabtitle", { maxLength: 40, placeholder: "Mi WhatsApp" }), field("Color del icono", "tabicon", { type: "color" })),
    menu("Nombres de contactos", select("Movimiento", "nameanim", [["", "Sin movimiento"], ["onda", "Onda"], ["latido", "Latido"], ["vaiven", "Vaivén"], ["brillo", "Brillo"], ["deslizar", "Deslizar"], ["parpadeo", "Parpadeo"]]), select("Animación multicolor", "names", [["", "Sin color"], ["rainbow", "Arcoíris"], ["neon", "Neón"], ["fire", "Fuego"], ["ocean", "Océano"], ["gold", "Oro"], ["candy", "Caramelo"]]),
      select("Tipo de letra del nombre", "namefont", [["", "Original"], ...["Segoe Script", "Impact", "Georgia", "Consolas", "Comic Sans MS", "Trebuchet MS", "Ink Free", "Gabriola"].map((f) => [f, f])])),
    menu("Colores", field("Texto", "text", color), field("Burbuja mía", "out", color), field("Burbuja recibida", "in", color), field("Cabeceras", "head", color), field("Lista de chats", "list", color)),
    menu("Formas y letra", field("Redondeo", "radius", { type: "range", min: 0, max: 30 }), field("Tamaño de letra", "size", { type: "range", min: 12, max: 22 }),
      select("Tipo de letra", "font", [["", "Original"], ["Verdana", "Verdana"], ["Georgia", "Georgia"], ["Consolas", "Consolas"], ["Comic Sans MS", "Comic Sans"]])),
    menu("Fondo animado", select("Animación", "fx", [["", "La del tema"], ["none", "Ninguna"], ["stars", "Estrellas"], ["snow", "Nieve"], ["bubbles", "Burbujas"], ["rain", "Lluvia"], ["confetti", "Confeti"], ["fireflies", "Luciérnagas"], ["matrix", "Matrix"]]),
      field("Velocidad", "speed", { type: "range", min: 1, max: 5 })),
    button("Restablecer todo", async () => { await chrome.storage.local.remove("custom"); redraw(); }));
}

const presets = { Minimalista: { theme: "", custom: { fx: "none", radius: "8" } },
  AMOLED: { theme: "", custom: { fx: "none", list: "#000000", head: "#000000", nav: "#000000" } },
};

export async function profiles(view, _, redraw) {
  const { profiles = {} } = await chrome.storage.local.get("profiles");
  const name = h("input", { placeholder: "Nombre del perfil", maxLength: 40 });
  const file = h("input", { type: "file", accept: "application/json" });
  const store = async () => { await chrome.storage.local.set({ profiles }); redraw(); };
  const use = async (p) => { await chrome.storage.local.set(safeProfile(p)); await applyPanel(); say("Perfil aplicado."); };
  file.onchange = run(async () => {
    const data = JSON.parse(await file.files[0].text());
    for (const [key, p] of Object.entries(data)) profiles[key.slice(0, 40)] = safeProfile(p);
    await store();
  });
  view.append(name, button("Guardar diseño actual", async () => {
    if (!name.value.trim()) throw new Error("Escribe un nombre.");
    profiles[name.value.trim()] = safeProfile(await chrome.storage.local.get(["theme", "alpha", "blur", "custom"]));
    await store();
  }, "primary"),
  ...Object.entries({ ...presets, ...profiles }).map(([key, p]) => h("div", { className: "card row" }, key,
    h("span", {}, button("Usar", () => use(p)), profiles[key] ? danger("Borrar", async () => { delete profiles[key]; await store(); }) : null))),
  button("Exportar perfiles", () => download(new Blob([JSON.stringify(profiles)], { type: "application/json" }), "dcpi-perfiles.json")),
  h("label", {}, "Importar perfiles", file));
}
