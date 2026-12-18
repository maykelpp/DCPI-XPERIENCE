// X-AUDIO: sonidos, ambiente y temas al ritmo. No se graba ni se envía nada.
(() => {
  const pick = s => s?.["*"] && { ...s["*"], ...s[location.hostname] };
  if (window.__DCPI_AUDIO__) return;
  window.__DCPI_AUDIO__ = true;
  let config, muted = false, stop = () => {};

  function start() {
    stop(); stop = () => {};
    const c = config;
    const fx = c?.soundEnabled && !muted, showViz = !!c?.viz && c.viz !== "off", rhythm = c?.beat !== false || showViz;
    if (!c || !c.enabled || !(fx || rhythm)) return;
    const ctl = new AbortController(), sources = new Map();
    const calm = !c.force && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctx, out, analyser, timer, raf, vraf, viz, spec, glow, badge, prev, hovered, last = 0, heard = 0, beats = 0;
    const history = [], gaps = [];
    // Bandas del espectro (fftSize 1024 a 48 kHz: cada casilla son unos 47 Hz).
    const BANDS = { all: [1, 60], bass: [1, 8], mid: [8, 60], treble: [60, 300] };

    function tone(from, to, len, level) {
      if (!fx || !ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = { arcade: "square", cristal: "triangle" }[c.soundStyle] || "sine";
      const k = { cristal: 2.2, grave: .35 }[c.soundStyle] || 1;
      o.frequency.setValueAtTime(from * k, t);
      o.frequency.exponentialRampToValueAtTime(to * k, t + len);
      g.gain.setValueAtTime(level, t);
      g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(out); o.start(t); o.stop(t + len);
    }
    const playing = () => [...document.querySelectorAll("video,audio")].filter(m => !m.paused && !m.muted);
    function listen(media) {
      if (!analyser || sources.get(media)?.track.readyState === "live") return;
      try {
        const stream = media.captureStream(), track = stream.getAudioTracks()[0];
        if (!track) return;
        sources.get(media)?.src.disconnect();
        const src = ctx.createMediaStreamSource(stream);
        src.connect(analyser); sources.set(media, { src, track });
      } catch { /* DRM u origen cruzado */ }
    }
    function layer(id, css) {
      const n = document.documentElement.appendChild(document.createElement("div"));
      n.id = id; n.style.cssText = "position:fixed;pointer-events:none;z-index:2147483646;" + css;
      return n;
    }
    function say(text) {
      badge ||= layer("dcpi-tempo", "right:12px;bottom:12px;padding:6px 12px;border-radius:20px;background:#000c;color:#fff;font:600 13px system-ui");
      badge.textContent = text; badge.hidden = !text;
    }
    // 16 efectos en 4 familias. Se reparten con una "bolsa": ninguno se repite hasta usar todos.
    const bag = [];
    const cards = () => [...document.querySelectorAll(window.__DCPI_CARDS__ || "img")].slice(0, 120)
      .filter(el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    const add = (els, frames, ms, step = 0, extra = {}) => els.forEach((el, i) =>
      el.animate(frames, { duration: ms, delay: i * step, easing: "ease-out", composite: "add", ...extra }));
    const root = document.documentElement, jit = n => (Math.random() * 2 - 1) * n;
    const camera = (frames, ms) => {
      root.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
      root.animate(frames, { duration: ms, easing: "ease-out" }).finished.then(() => (root.style.transformOrigin = ""), () => {});
    };
    const P = "perspective(700px) ";
    const effects = {
      shake: {
        temblor: (p, ms) => camera(Array.from({ length: 9 }, () => ({ translate: `${jit(14 * p)}px ${jit(10 * p)}px`, rotate: `${jit(.9 * p)}deg` })).concat({}), ms),
        golpe: (p, ms) => camera([{ scale: 1 }, { scale: 1 + .05 * p }, { scale: 1 }], ms),
        sismo: (p, ms) => add(cards(), Array.from({ length: 7 }, () => ({ translate: `0 ${jit(18 * p)}px` })).concat({}), ms, 8),
        rebote: (p, ms) => add(cards(), [{ translate: `0 ${-26 * p}px` }, {}], ms * 1.4, 18)
      },
      d3: {
        volteo: (p, ms) => add(cards(), [{ transform: P + `rotateY(${180 * p}deg)` }, {}], ms * 1.6, 10),
        puerta: (p, ms) => add(cards(), [{ transform: P + `rotateX(${75 * p}deg)` }, {}], ms * 1.4, 14),
        explosion: (p, ms) => add(cards(), [{ transform: P + `translateZ(${260 * p}px) scale(1.05)` }, {}], ms * 1.3),
        ola: (p, ms) => add(cards(), [{ transform: P + `rotateY(${-45 * p}deg) translateZ(${-140 * p}px)` }, {}], ms * 1.5, 22)
      },
      glitch: {
        rgb: (p, ms) => add(cards(), [{ filter: `drop-shadow(${9 * p}px 0 #f00) drop-shadow(${-9 * p}px 0 #0ff)` }, {}], ms, 0, { composite: "replace" }),
        cortes: (p, ms) => add(cards(), [{ clipPath: "inset(0 0 55% 0)" }, { clipPath: "inset(45% 0 0 0)" }, { clipPath: "inset(0)" }], ms, 0, { composite: "replace" }),
        contraste: (p, ms) => add(cards(), [{ filter: `contrast(${1 + 2 * p}) saturate(${1 + 2 * p})` }, {}], ms, 0, { composite: "replace" }),
        deriva: (p, ms) => cards().forEach(el => el.animate([{ translate: `${jit(24 * p)}px ${jit(24 * p)}px` }, {}], { duration: ms, composite: "add" }))
      },
      color: {
        inversion: (p, ms) => root.animate([{ filter: "invert(1) hue-rotate(180deg)" }, { filter: "none" }], { duration: ms * .5 }),
        matiz: (p, ms) => add(cards(), [{ filter: `hue-rotate(${150 * p}deg) brightness(1.3)` }, {}], ms * 1.5, 14, { composite: "replace" }),
        aura: (p, ms) => add(cards(), [{ boxShadow: `0 0 ${50 * p}px hsl(${Math.random() * 360} 100% 60%)` }, {}], ms * 1.4, 0, { composite: "replace" }),
        destello: (p, ms) => glow.animate([{ opacity: .8 * p + .2 }, { opacity: .15 }], { duration: ms, fill: "forwards" })
      }
    };
    const enabled = () => Object.entries({ shake: c.fxShake, d3: c.fx3d, glitch: c.fxGlitch, color: c.fxColor })
      .filter(([, on]) => on !== false).flatMap(([family]) => Object.keys(effects[family]).map(n => [family, n]));
    function onBeat(now, strength) {
      const gap = now - last;
      if (gap < 1500) { gaps.push(gap); if (gaps.length > 12) gaps.shift(); }
      last = now; beats++;
      const median = [...gaps].sort((a, b) => a - b)[gaps.length >> 2];
      say(median ? `♪ ${Math.round(60000 / median)} BPM` : "♪");
      const hue = Math.floor(Math.random() * 360), ms = Math.min(520, median || 380);
      const power = Math.min(1, .35 + strength * .65) * (c.beatPower ?? 70) / 70;
      glow.style.background = `radial-gradient(ellipse at ${Math.random() * 100}% ${Math.random() * 100}%, hsl(${hue} 100% 55%), transparent 70%), linear-gradient(${hue}deg, hsl(${hue} 100% 35%), hsl(${hue + 120} 100% 25%))`;
      glow.animate([{ opacity: .6 * power }, { opacity: .1 }], { duration: ms, fill: "forwards" });
      if (calm) return;
      if (!bag.length) {
        const list = enabled().sort(() => Math.random() - .5);
        if (list.length > 1 && list[list.length - 1][1] === root.dataset.dcpiFx) list.unshift(list.pop());
        bag.push(...list);
      }
      const next = bag.pop();
      if (!next) return;
      root.dataset.dcpiFx = next[1];
      try { effects[next[0]][next[1]](Math.min(1.2, power), ms); } catch { /* elemento retirado a mitad */ }
    }
    // Golpe = subida brusca de energía en graves y medios respecto al último segundo.
    function analyse() {
      const now = performance.now();
      if (ctx.state !== "running") return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      spec = data;
      const [lo, hi] = BANDS[c.beatBand] || BANDS.all;
      let flux = 0, energy = 0;
      for (let i = lo; i < hi; i++) { energy += data[i]; if (prev) flux += Math.max(0, data[i] - prev[i]); }
      prev = data;
      if (energy > 3.4 * (hi - lo)) heard = now;
      const mean = history.reduce((a, b) => a + b, 0) / (history.length || 1);
      const dev = Math.sqrt(history.reduce((a, b) => a + (b - mean) ** 2, 0) / (history.length || 1));
      history.push(flux); if (history.length > 60) history.shift();
      if (c.beat !== false && flux > mean + dev * 1.3 && flux > 2 * (hi - lo) && now - last > 260) onBeat(now, Math.min(1, (flux - mean) / (dev * 4 + 1)));
    }
    // Visualizador con plantillas: barras, espejo, onda, círculo y puntos.
    function startViz() {
      viz = document.documentElement.appendChild(document.createElement("canvas"));
      viz.id = "dcpi-viz"; viz.hidden = true;
      viz.style.cssText = "position:fixed;left:0;bottom:0;width:100%;pointer-events:none;z-index:2147483646";
      let lastDraw = 0;
      const N = 64, g = viz.getContext("2d");
      const draw = now => {
        vraf = requestAnimationFrame(draw);
        if (now - lastDraw < 33 || viz.hidden || !spec) return;
        lastDraw = now;
        viz.width = innerWidth; viz.height = Math.round(innerHeight * (c.vizSize ?? 35) / 100);
        const [lo, hi] = c.vizBand && c.vizBand !== "all" ? BANDS[c.vizBand] : [1, 200], sens = (c.vizSens ?? 50) / 50;
        const vals = Array.from({ length: N }, (_, i) => Math.min(1, spec[Math.floor(lo * (hi / lo) ** (i / N))] / 255 * sens));
        const w = viz.width / N, mid = viz.height / 2, mode = c.viz;
        const colour = i => c.vizColor === "mono" ? "#fff" : c.vizColor === "dcpi" ? `hsl(${340 + i * .6} 100% 58%)` : `hsl(${(i * 360 / N + now / 20) % 360} 100% 60%)`;
        g.clearRect(0, 0, viz.width, viz.height);
        if (mode === "wave") {
          g.beginPath(); vals.forEach((v, i) => g[i ? "lineTo" : "moveTo"](i * w, mid - (i % 2 ? v : -v) * mid * .9));
          g.lineWidth = 4; g.strokeStyle = colour(0); g.stroke(); return;
        }
        vals.forEach((v, i) => {
          g.fillStyle = colour(i);
          if (mode === "bars") g.fillRect(i * w, viz.height - v * viz.height, w - 3, v * viz.height);
          else if (mode === "mirror") g.fillRect(i * w, mid - v * mid, w - 3, v * viz.height);
          else if (mode === "dots") { g.beginPath(); g.arc(i * w + w / 2, viz.height - v * viz.height, 6, 0, 7); g.fill(); }
          else if (mode === "circle") {
            const ang = i / N * Math.PI * 2, r0 = Math.min(mid, viz.width / 4) * .45, r1 = r0 + v * mid * .9;
            g.strokeStyle = g.fillStyle; g.lineWidth = 5;
            g.beginPath(); g.moveTo(viz.width / 2 + Math.cos(ang) * r0, mid + Math.sin(ang) * r0);
            g.lineTo(viz.width / 2 + Math.cos(ang) * r1, mid + Math.sin(ang) * r1); g.stroke();
          }
        });
      };
      vraf = requestAnimationFrame(draw);
    }
    function unlock() {
      if (ctx) return ctx.resume();
      ctx = new AudioContext(); heard = performance.now();
      out = ctx.createGain(); out.gain.value = (c.volume ?? 40) / 100;
      out.connect(ctx.destination);
      if (fx && c.ambient === "space") for (const f of [55, 82.7, 110.4]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = f; g.gain.value = .06; o.connect(g).connect(out); o.start();
      }
      if (rhythm) {
        analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = .2;
        glow = layer("dcpi-beat", "inset:0;opacity:0;mix-blend-mode:screen");
        raf = setInterval(analyse, 25);
        if (showViz) startViz();
      }
    }
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: ctl.signal, capture: true, passive: true });
    on(window, "pointerdown", e => { unlock(); if (e.target.closest?.("a,button,[role=button]")) tone(660, 330, .14, .2); });
    on(window, "keydown", unlock);
    on(window, "pointerover", e => {
      const b = e.target.closest?.("a,button,[role=button]");
      if (b && b !== hovered) tone(1200, 1000, .05, .04);
      hovered = b;
    });
    on(document, "playing", () => navigator.userActivation?.hasBeenActive && unlock());
    on(document, "visibilitychange", () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()));
    if (navigator.userActivation?.hasBeenActive) unlock();
    if (rhythm) timer = setInterval(() => {
      const media = playing();
      media.forEach(m => ctx && listen(m));
      if (viz) viz.hidden = !media.length || performance.now() - heard > 4000;
      if (!media.length) { if (badge) say(""); if (glow) glow.getAnimations().forEach(a => a.cancel()); }
      else if (!ctx || ctx.state !== "running") say("Haz clic en la página para activar el ritmo");
      else if (performance.now() - heard > 3000 && performance.now() - heard < 9000) {
        // Se reconecta solo: YouTube cambia la fuente del video y el flujo anterior queda mudo.
        media.forEach(m => { sources.get(m)?.src.disconnect(); sources.delete(m); listen(m); });
      } else if (performance.now() - heard >= 9000) say("No puedo leer el audio de este reproductor");
      else if (!beats) say("Escuchando…");
    }, 700);
    stop = () => {
      ctl.abort(); clearInterval(timer); clearInterval(raf); cancelAnimationFrame(vraf); viz?.remove();
      sources.forEach(s => s.src.disconnect()); glow?.remove(); badge?.remove(); ctx?.close();
    };
  }
  chrome.storage.local.get(["dcpiSites", "dcpiMute"], ({ dcpiSites = {}, dcpiMute }) => {
    config = pick(dcpiSites); muted = !!dcpiMute; start();
  });
  chrome.storage.onChanged.addListener(({ dcpiSites, dcpiMute }) => {
    let changed = false;
    if (dcpiMute) { muted = !!dcpiMute.newValue; changed = true; }
    if (dcpiSites && JSON.stringify(pick(dcpiSites.newValue)) !== JSON.stringify(config)) { config = pick(dcpiSites.newValue); changed = true; }
    if (changed) start();
  });
})();
