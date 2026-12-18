// X-MOTION: cámara, parallax, profundidad y entradas. Único módulo que escribe transform.
(() => {
  const pick = s => s?.["*"] && { ...s["*"], ...s[location.hostname] };
  if (window.__DCPI_MOTION__) return;
  window.__DCPI_MOTION__ = true;
  const host = location.hostname;
  let stop = () => {};

  function start(c) {
    stop(); stop = () => {};
    if (!c || c.enabled === false || c.motion === false ||
        (!c.force && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const depth = (c.depth ?? 50) / 100 * ((c.intensity ?? 65) / 100);
    const speed = .03 + (c.speed ?? 50) / 100 * .17;
    const ctl = new AbortController(), items = new Map();
    let dirty = true, id, lastY = scrollY, vel = 0, url = location.href, px = 0, py = 0, hover;

    const restore = (el, s) => Object.assign(el.style, s.old);
    function scan() {
      dirty = false;
      for (const [el, s] of items) if (!el.isConnected) { restore(el, s); items.delete(el); }
      // liberar las que quedaron lejos para que siempre haya cupo
      for (const [el, s] of items) { const r = el.getBoundingClientRect(); if (r.bottom < -innerHeight || r.top > innerHeight * 2) { restore(el, s); items.delete(el); } }
      for (const el of document.querySelectorAll(window.__DCPI_CARDS__)) {
        if (items.size >= 60) break;
        const box = el.getBoundingClientRect();
        if (box.bottom < -innerHeight / 2 || box.top > innerHeight * 1.5) continue;
        if (items.has(el) || el.offsetHeight > innerHeight * .8) continue; // no mover reproductores grandes
        if ([...items.keys()].some(o => o.contains(el) || el.contains(o))) continue;
        const { transform, filter, opacity } = el.style;
        items.set(el, { old: { transform, filter, opacity }, in: 0, hx: 0, hy: 0, phase: items.size });
      }
    }
    const observer = new MutationObserver(() => (dirty = true));
    observer.observe(document.body, { childList: true, subtree: true });
    addEventListener("pointermove", e => {
      px = e.clientX; py = e.clientY;
      hover = [...items.keys()].find(el => el.contains(e.target));
    }, { signal: ctl.signal, passive: true });

    let tick = 0;
    function frame(now) {
      id = requestAnimationFrame(frame);
      if (++tick % 15 === 0 || dirty && tick === 1) scan();
      if (location.href !== url) { url = location.href; for (const s of items.values()) s.in = 0; }
      vel += (Math.max(-60, Math.min(60, scrollY - lastY)) - vel) * .15;
      lastY = scrollY;
      // Primero leer todas las posiciones y después escribir.
      const visible = [];
      for (const [el, s] of items) {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && r.height) visible.push([el, s, r]);
      }
      for (const [el, s, r] of visible) {
        s.in += (1 - s.in) * speed;
        const p = (r.top + r.height / 2) / innerHeight - .5, away = 1 - s.in;
        const over = el === hover;
        s.hx += ((over ? (px - r.left) / r.width - .5 : 0) - s.hx) * .15;
        s.hy += ((over ? (py - r.top) / r.height - .5 : 0) - s.hy) * .15;
        const bob = c.float === false ? 0 : Math.sin(now * speed / 80 + s.phase) * 5 * depth;
        const y = p * 36 * depth + bob + away * 90 * depth;
        const rx = -p * 9 * depth + vel * .18 * depth - s.hy * 16 * depth + away * 35 * depth;
        el.style.transform = `perspective(900px) translate3d(0,${y.toFixed(2)}px,${(-away * 250 * depth).toFixed(1)}px) ` +
          `rotateX(${rx.toFixed(2)}deg) rotateY(${(s.hx * 16 * depth).toFixed(2)}deg) scale(${(1 - Math.abs(p) * .08 * depth).toFixed(3)})`;
        const blur = c.motionBlur === false ? 0 : Math.min(3, Math.abs(vel) * .06 * depth + away * 6 * depth);
        el.style.filter = blur > .2 ? `blur(${blur.toFixed(1)}px)` : s.old.filter;
        el.style.opacity = away > .02 ? String(s.in) : s.old.opacity;
      }
    }
    id = requestAnimationFrame(frame);
    stop = () => {
      cancelAnimationFrame(id); ctl.abort(); observer.disconnect();
      for (const [el, s] of items) restore(el, s);
    };
  }
  chrome.storage.local.get("dcpiSites", ({ dcpiSites = {} }) => start(pick(dcpiSites)));
  chrome.storage.onChanged.addListener(({ dcpiSites: ch }) => {
    if (ch && JSON.stringify(pick(ch.oldValue)) !== JSON.stringify(pick(ch.newValue))) start(pick(ch.newValue));
  });
})();
