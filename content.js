// Botón que abre el panel.
(() => {
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  const btn = document.createElement("button");
  btn.textContent = "DCPI";
  btn.style.cssText = "position:fixed;right:16px;bottom:90px;z-index:9999;border:1px solid #00FF88;border-radius:18px;padding:10px 16px;background:#070C0F;color:#00FF88;font:600 13px system-ui;cursor:pointer";
  btn.onclick = () => DCPI_MENU();
  root.append(btn);

  document.documentElement.append(host);
})();

// Efectos de fondo elegidos en «Barra y colores».
(() => {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;z-index:10000;opacity:.45;pointer-events:none";
  document.body.append(canvas);
  const fx = DCPI_FX(canvas);
  const apply = async () => {
    const { custom: c = {} } = await chrome.storage.local.get("custom");
    fx(c.fx === "none" ? null : c.fx, c.speed);
  };
  apply();
  chrome.storage.onChanged.addListener((c) => c.custom && apply());
})();

// Ajustes visuales opcionales (pestaña Extras). Solo CSS.
(() => {
  const css = {
    blurList: "#pane-side{filter:blur(6px)}#pane-side:hover{filter:none}",
    blurMsg: "#main .copyable-text{filter:blur(6px)}#main .copyable-text:hover{filter:none}",
    blurAvatar: "#app img[draggable=false]{filter:blur(6px)}",
    blurMedia: "#main img[src^='blob:'],#main video{filter:blur(18px)}#main img[src^='blob:']:hover,#main video:hover{filter:none}",
    blurInput: "#main footer [contenteditable]{filter:blur(5px)}#main footer [contenteditable]:focus{filter:none}",
    blurName: "#main header span[dir=auto]{filter:blur(6px)}",
  };
  const style = document.createElement("style");
  document.documentElement.append(style);
  const apply = () => chrome.storage.local.get("opts").then(({ opts = {} }) => {
    style.textContent = Object.keys(css).filter((k) => opts[k]).map((k) => css[k]).join("\n");
  });
  apply();
  chrome.storage.onChanged.addListener((ch) => ch.opts && apply());
})();

// Personalización (pestaña Personalizar).
(() => {
  const style = document.createElement("style");
  document.documentElement.append(style);
  const names = { Chats: ["Chats"], Estados: ["Estados", "Status", "Actualizaciones"], Canales: ["Canales", "Channels"], Comunidades: ["Comunidades", "Communities"], "Meta AI": ["Meta AI"] };
  const palettes = { rainbow: "#ff5f6d,#ffc371,#47e891,#38bdf8,#c084fc,#ff5f6d", neon: "#00ff88,#00e5ff,#ff00e6,#00ff88", fire: "#ffd000,#ff6a00,#ff0040,#ffd000",
    ocean: "#7df9ff,#3b82f6,#14b8a6,#7df9ff", gold: "#fff1a8,#d4a017,#fff7d6,#b8860b,#fff1a8", candy: "#ff8ad8,#a78bfa,#7dd3fc,#ff8ad8" };
  const nameStyle = (c) => {
    const target = "#pane-side span[title][dir=auto],#main header span[dir=auto]";
    const font = c.namefont ? `${target}{font-family:"${c.namefont}",cursive!important;font-weight:700}` : "";
    const colors = palettes[c.names];
    return font + (colors ? `${target}{background:linear-gradient(90deg,${colors});background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;animation:dcpi-name 4s linear infinite}@keyframes dcpi-name{to{background-position:300% 0;filter:hue-rotate(360deg)}}` : "");
  };
  const apply = () => chrome.storage.local.get("custom").then(({ custom: c = {} }) => {
    const rule = (value, css) => (value ? css(value) : "");
    const nav = 'header:has(button[aria-label^="Chats" i])';
    const bpos = c.nbar && c.nbar !== "original" ? c.nbar : "";
    place(bpos);
    const bar = "clamp(64px,10vh,88px)", icons = "clamp(26px,3.6vmin,36px)", side = c.pos === "right";
    const glass = "border-radius:30px!important;border:1px solid #ffffff40;box-shadow:inset 0 1px 1px #ffffff60,0 10px 34px #000a;background:#111b21e6!important;backdrop-filter:blur(20px)";
    const hidden = `.dcpi-rail{position:fixed!important;z-index:9000;left:0;top:0;bottom:0;width:64px!important;transform:translateX(-58px);transition:transform .25s;background:#0b141af2!important;border-right:6px solid #ffffff30}.dcpi-rail:hover{transform:none}`;
    const float = !bpos ? "" : bpos === "auto" ? hidden : `
      .dcpi-rail{position:fixed!important;z-index:9000;display:flex!important;justify-content:space-evenly!important;align-items:center!important;box-sizing:border-box!important;margin:0!important;overflow:auto;${glass};
        ${side ? `right:8px;left:auto!important;top:50%!important;transform:translateY(-50%);width:${bar}!important;height:auto!important;max-height:92vh;padding:14px 0!important;flex-direction:column!important` : `${bpos}:8px;left:50%!important;transform:translateX(-50%);width:min(760px,94vw)!important;height:${bar}!important;padding:0 16px!important;flex-direction:row!important`}}
      .dcpi-rail{width:${side ? bar : "max-content"}!important;max-width:94vw;gap:clamp(8px,2vw,28px)}
      .dcpi-rail div:has(button){display:contents!important}.dcpi-rail hr,.dcpi-rail div:empty{display:none!important}
      .dcpi-rail button{min-width:52px;min-height:52px}.dcpi-rail svg{width:${icons}!important;height:${icons}!important}
      #app{box-sizing:border-box!important;${side ? `padding-right:calc(${bar} + 16px)` : `padding-${bpos}:calc(${bar} + 16px)`}!important}`;
    style.textContent = [
      float,
      rule(c.isize, (v) => `${nav} svg{width:${v}px!important;height:${v}px!important}`),
      rule(c.nav, (v) => `${nav}{background:${v}!important}`),
      rule(c.icon, (v) => `${nav} span,${nav} svg{color:${v}!important}`),
      rule(c.text, (v) => `#app span,#app .copyable-text{color:${v}!important}`),
      rule(c.out, (v) => `.message-out div:has(>div.copyable-text){background:${v}!important}`),
      rule(c.in, (v) => `.message-in div:has(>div.copyable-text){background:${v}!important}`),
      rule(c.head, (v) => `#main header,#side header{background:${v}!important}`),
      rule(c.list, (v) => `#pane-side{background:${v}!important}`),
      rule(c.radius, (v) => `#side,#main,#main div:has(>div.copyable-text),#pane-side [role=row],#app button{border-radius:${v}px!important}`),
      rule(c.size, (v) => `#main .copyable-text{font-size:${v}px!important}`),
      rule(c.font, (v) => `#app,#app span,#app div{font-family:"${v}",sans-serif!important}`),
      nameStyle(c),
      ...Object.entries(names).filter(([k]) => c["hide" + k]).map(([, list]) => list.map((n) => `[aria-label^="${n}" i]`).join(",") + "{display:none!important}"),
    ].join("\n");
  });
  // Marca la barra real y la columna que ocupaba, para que no quede un hueco.
  let position;
  function place(pos) {
    position = pos;
    const rail = document.querySelector('button[aria-label^="Chats" i]')?.closest("header");
    if (rail?.classList.contains("dcpi-rail") && pos) return;
    document.querySelectorAll(".dcpi-rail,.dcpi-slot").forEach((el) => el.classList.remove("dcpi-rail", "dcpi-slot"));
    if (!pos || !rail) return;
    let slot = rail;
    while (slot.parentElement && slot.parentElement.offsetWidth < 110) slot = slot.parentElement;
    const width = slot.offsetWidth;
    rail.classList.add("dcpi-rail");
    if (slot !== rail) { slot.classList.add("dcpi-slot"); slot.style.minWidth = width + "px"; }
  }
  let waiting;
  new MutationObserver(() => { waiting ||= setTimeout(() => { waiting = 0; if (position) place(position); }, 500); })
    .observe(document.body, { childList: true, subtree: true });
  apply();
  chrome.storage.onChanged.addListener((ch) => ch.custom && apply());
})();

// Sonidos, chispas al pulsar y tinte del tema en las zonas oscuras que quedan.
(() => {
  let c = {}, tint = false;
  const style = document.createElement("style");
  style.dataset.dcpiTheme = "";
  document.documentElement.append(style);
  const paint = () => {
    if (!tint) return;
    for (const el of document.querySelectorAll("#app *:not([data-dt])")) {
      if (el.matches("video,canvas,img") || el.querySelector("video")) { el.dataset.dt = "0"; continue; }
      const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number);
      el.dataset.dt = Math.max(r, g, b) < 55 && a > 0.85 ? "1" : "0";
    }
  };
  const apply = async () => {
    const data = await chrome.storage.local.get(["custom", "theme", "wallAccent"]);
    c = data.custom || {};
    const accent = ""; // sin temas
    tint = !!accent;
    style.textContent = tint ? `#app [data-dt="1"]{background-color:color-mix(in srgb,${accent} 12%,#070b12b8)!important}` : "";
    paint();
  };
  // El observador actúa antes del siguiente dibujado, así no se ve el color original.
  new MutationObserver((changes) => {
    if (changes.some((m) => m.addedNodes.length)) paint();
    for (const m of changes) for (const n of m.addedNodes) if (n.nodeName === "VIDEO") for (let p = n.parentElement; p; p = p.parentElement) if (p.dataset.dt) p.dataset.dt = "0";
  }).observe(document.body, { childList: true, subtree: true });
  addEventListener("pointerdown", (e) => {
    DCPI_SOUND(c.sound, c.volume);
    if (!c.spark) return;
    for (let i = 0; i < 8; i++) {
      const dot = document.createElement("i");
      dot.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:6px;height:6px;border-radius:50%;background:hsl(${i * 45},95%,65%);pointer-events:none;z-index:10002`;
      document.body.append(dot);
      dot.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(i * 0.8) * 40}px,${Math.sin(i * 0.8) * 40}px) scale(0)`, opacity: 0 }], 500).onfinish = () => dot.remove();
    }
  }, true);
  addEventListener("keydown", (e) => { if (c.keys && e.target.isContentEditable) DCPI_SOUND("tecla", c.volume, e.key === "Enter" ? 2 : 1); }, true);
  apply();
  chrome.storage.onChanged.addListener((ch) => (ch.custom || ch.theme || ch.wallAccent) && apply());
})();

// Imágenes PNG propias como decoración. No bloquean los clics.
(() => {
  const box = document.createElement("div");
  box.id = "dcpi-deco";
  document.body.append(box);
  const corners = { tl: "top:8px;left:8px", tr: "top:64px;right:8px", bl: "bottom:70px;left:8px", br: "bottom:120px;right:8px" };
  const apply = async () => {
    const { deco = [] } = await chrome.storage.local.get("deco");
    box.replaceChildren(...deco.map((d) => {
      const img = document.createElement("img");
      img.src = d.data;
      img.style.cssText = `position:fixed;${corners[d.corner] || corners.br};width:${Number(d.size) || 160}px;max-height:40vh;object-fit:contain;pointer-events:none;z-index:9998`;
      return img;
    }));
  };
  apply();
  chrome.storage.onChanged.addListener((c) => c.deco && apply());
})();

// En Estados se desactiva el diseño para no tapar fotos ni vídeos.
(() => {
  let themeStatus = false, off = false;
  const inStatus = () => !themeStatus && ([...document.querySelectorAll("#app h1,#app h2,#app span,#app div")].some((el) =>
    !el.firstElementChild && /^(estados|status|mi estado|my status)$/i.test(el.textContent.trim()) && el.offsetParent && parseFloat(getComputedStyle(el).fontSize) >= 15)
    || [...document.querySelectorAll('#app video,#app img[src^="blob:"]')].some((el) => el.offsetWidth > innerWidth * 0.25 && el.offsetHeight > innerHeight * 0.6));
  const check = () => {
    off = inStatus();
    // Los estilos y el canvas de DCPI cuelgan directamente de <html> o <body>.
    document.querySelectorAll(":root > style[data-dcpi-theme]").forEach((s) => s.sheet && (s.sheet.disabled = off));
    document.querySelectorAll("body > canvas, #dcpi-deco").forEach((el) => (el.style.visibility = off ? "hidden" : ""));
  };
  let frame;
  new MutationObserver(() => { frame ||= requestAnimationFrame(() => { frame = 0; check(); }); }).observe(document.body, { childList: true, subtree: true });
  const read = () => chrome.storage.local.get("themeStatus").then((d) => { themeStatus = !!d.themeStatus; check(); });
  read();
  chrome.storage.onChanged.addListener(() => setTimeout(read, 200));
})();

// Animaciones de nombres y aspecto de la pestaña de Chrome (título e icono).
(() => {
  const style = document.createElement("style");
  document.documentElement.append(style);
  const target = "#pane-side span[title][dir=auto],#main header span[dir=auto]";
  const moves = {
    onda: "50%{transform:translateY(-4px)}", latido: "50%{transform:scale(1.1)}", vaiven: "25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}",
    brillo: "50%{text-shadow:0 0 10px #fff,0 0 20px #a78bfa}", deslizar: "50%{transform:translateX(7px)}", parpadeo: "50%{opacity:.35}",
  };
  let tab = {}, icon = "", original = null;
  const paintTab = () => {
    if (tab.title) {
      const unread = document.title.match(/^\(\d+\)\s*/)?.[0] || "";
      if (original === null) original = document.title;
      if (document.title !== unread + tab.title) document.title = unread + tab.title;
    }
    if (!icon) return;
    document.querySelectorAll('link[rel*="icon"]').forEach((l) => { if (l.href !== icon) l.href = icon; });
  };
  const apply = async () => {
    const { custom: c = {} } = await chrome.storage.local.get("custom");
    style.textContent = moves[c.nameanim] ? `${target}{display:inline-block;animation:dcpi-move 1.8s ease-in-out infinite}@keyframes dcpi-move{${moves[c.nameanim]}}` : "";
    tab = { title: (c.tabtitle || "").slice(0, 40) };
    if (c.tabicon) {
      const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
      canvas.width = canvas.height = 64;
      g.fillStyle = c.tabicon; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 36px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText((c.tabtitle || "D")[0].toUpperCase(), 32, 35);
      icon = canvas.toDataURL();
    } else icon = "";
    paintTab();
  };
  new MutationObserver(paintTab).observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href"] });
  apply();
  chrome.storage.onChanged.addListener((ch) => ch.custom && apply());
})();

