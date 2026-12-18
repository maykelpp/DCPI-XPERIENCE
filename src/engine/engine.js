(() => {
  const pick = s => s?.["*"] && { ...s["*"], ...s[location.hostname] };
  if (window.__DCPI__) return;
  window.__DCPI__ = true;
  const host = location.hostname;
  // accent, accent2, radius, blur
  const themes = {
    liquid: ["#ff3155", "#7ad7ff", 18, 18], cyber: ["#ff174f", "#00e5ff", 2, 6],
    holo: ["#d68cff", "#72ffe1", 22, 22], chrome: ["#d9e0ea", "#7d8ca8", 10, 12],
    aurora: ["#8de5cf", "#8b7bff", 24, 20], neon: ["#ff2bd6", "#39ff88", 12, 8],
    hud: ["#ff5a36", "#ffd166", 0, 4],
    crimson: ["#ff1f4b", "#ff8a3d", 14, 16], void: ["#ff2bd6", "#6a2bff", 26, 24], obsidian: ["#e6e6ef", "#ff294b", 6, 10], minimal: ["#ff3155", "#888888", 8, 0]
  };
  // Superficies por sitio: [barras, tarjetas/medios]. Sin verificar en sitios reales.
  const sites = {
    "youtube.com": ["#masthead-container #container", "ytd-rich-item-renderer,yt-lockup-view-model,ytd-video-renderer,ytd-compact-video-renderer"],
    "tiktok.com": ["[class*=DivHeaderContainer]", "[data-e2e=recommend-list-item-container] video"],
    "spotify.com": ["[data-testid=top-bar-background-and-in-grid],[data-testid=now-playing-bar]", "[data-testid=card-click-handler],[data-testid=cover-art-image]"],
    "instagram.com": ["nav,header", "article img,article video"],
    "facebook.com": ["[role=banner]", "[role=article] img"],
    "x.com": ["[data-testid=TopNavBar],header[role=banner]", "[data-testid=tweetPhoto]"],
    "twitch.tv": ["nav", ".tw-card,.video-player"],
    "reddit.com": ["reddit-header-large,header", "shreddit-post"]
  };
  const key = Object.keys(sites).find(d => host === d || host.endsWith("." + d));
  const [bars, cards] = sites[key] || ["header,nav", "article img,main img,video,figure"];
  let ctl, nodes = [];

  window.__DCPI_CARDS__ = cards;
  function disable() {
    ctl?.abort(); ctl = null;
    nodes.forEach(n => n.remove()); nodes = [];
    delete document.documentElement.dataset.dcpi;
  }
  function add(tag) {
    const n = document.documentElement.appendChild(document.createElement(tag));
    nodes.push(n); return n;
  }
  function apply(c) {
    disable();
    if (!c || c.enabled === false) return;
    const [a, b, radius, blur] = themes[c.theme] || themes.liquid;
    const k = Math.max(0, Math.min(100, c.intensity ?? 65)) / 100;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches && !c.force;
    const { signal } = (ctl = new AbortController());
    const on = (type, fn) => addEventListener(type, fn, { signal, passive: true, capture: true });
    document.documentElement.dataset.dcpi = c.theme;
    const S = "html[data-dcpi]";
    add("style").textContent = `
      ${S} yt-lockup-view-model{display:block}
      ${S}[dark]{--yt-spec-base-background:color-mix(in srgb,${a} ${32 * k}%,#08080a)!important;--yt-spec-badge-chip-background:${a}55!important}
      ${S}[dark] #masthead-container #background{background:linear-gradient(90deg,${a}aa,${b}77)!important}
      ${S}[dark] ytd-app{background:linear-gradient(160deg,color-mix(in srgb,${a} ${40 * k}%,#08080a),#08080a 45%,color-mix(in srgb,${b} ${35 * k}%,#08080a)) fixed!important}
      ${S} :is(${bars}){backdrop-filter:blur(${blur}px) saturate(${1 + k})!important;
        border-bottom:1px solid ${a}!important;box-shadow:0 4px ${30 * k}px ${a}66!important}
      ${S} :is(${cards}){border-radius:${radius}px!important;
        box-shadow:0 ${12 * k}px ${36 * k}px #0008,0 0 ${20 * k}px ${b}55!important}
      ${S} :is(button,[role=button]):hover{filter:brightness(1.15) drop-shadow(0 0 ${10 * k}px ${a})}
      ${S} ::selection{background:${a};color:#000}
      ${S} ::-webkit-scrollbar-thumb{background:linear-gradient(${a},${b})}`;

    if (c.particles !== false && !calm) {
      const cv = add("canvas"), g = cv.getContext("2d");
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483646";
      const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
      size(); on("resize", size);
      const weak = (navigator.hardwareConcurrency || 4) <= 4;
      const dots = Array.from({ length: Math.round(70 * k * (weak ? .5 : 1)) },
        () => ({ x: Math.random(), y: Math.random(), z: .2 + Math.random() * .8 }));
      let id, last = 0, url = location.href, flash = 1;
      const draw = now => {
        id = requestAnimationFrame(draw);
        if (now - last < 33) return; // 30 FPS
        last = now;
        if (location.href !== url) { url = location.href; flash = 1; } // navegación SPA
        g.clearRect(0, 0, cv.width, cv.height);
        for (const d of dots) {
          d.y = (d.y - .0015 * d.z + 1) % 1;
          g.globalAlpha = d.z * .6; g.fillStyle = d.z > .6 ? a : b;
          g.beginPath(); g.arc(d.x * cv.width, d.y * cv.height, d.z * 2.5, 0, 7); g.fill();
        }
        if (flash > .02) { // barrido de entrada
          g.globalAlpha = flash * k * .5; g.fillStyle = a;
          g.fillRect(0, (1 - flash) * cv.height, cv.width, 60 * flash);
          flash *= .9;
        }
      };
      const run = () => { cancelAnimationFrame(id); if (!document.hidden) id = requestAnimationFrame(draw); };
      document.addEventListener("visibilitychange", run, { signal });
      signal.addEventListener("abort", () => cancelAnimationFrame(id));
      run();
    }
  }
  chrome.storage.local.get("dcpiSites", ({ dcpiSites = {} }) => apply(pick(dcpiSites)));
  chrome.storage.onChanged.addListener(({ dcpiSites: ch }) => {
    if (ch && JSON.stringify(pick(ch.oldValue)) !== JSON.stringify(pick(ch.newValue))) apply(pick(ch.newValue));
  });
})();
