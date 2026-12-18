(() => {
  const pickSite = s => s?.["*"] && { ...s["*"], ...s[location.hostname] };
  if (window.__DCPI_PACKS_RUN__) return;
  window.__DCPI_PACKS_RUN__ = true;
  const host = location.hostname, P = self.DCPI_PACKS;
  let stop = () => {};
  async function start() {
    const { dcpiSites = {}, dcpiPacks = [] } = await chrome.storage.local.get(["dcpiSites", "dcpiPacks"]);
    stop(); stop = () => {};
    const site = pickSite(dcpiSites);
    if (!site?.enabled || !dcpiPacks.length || (!site.force && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const pick = g => dcpiPacks.filter(id => id[0] === g).map(id => P[g][id.slice(1)]).filter(Boolean);
    const S = `:is(${window.__DCPI_CARDS__})`, anim = [], timeline = [], range = [];
    let css = "";
    for (const [, from] of pick("p")) { css += `@keyframes dcpi-in{from{transform:${from};opacity:0}}`; anim.push("dcpi-in linear both"); timeline.push("view()"); range.push("entry 0% cover 28%"); }
    for (const [, frames, s] of pick("l")) { css += `@keyframes dcpi-loop{${frames}}`; anim.push(`dcpi-loop ${s}s ease-in-out infinite`); timeline.push("auto"); range.push("normal"); }
    if (anim.length) css += `${S}{animation:${anim}!important;animation-timeline:${timeline}!important;animation-range:${range}!important;animation-composition:add!important}`;
    for (const [, hover] of pick("c")) css += `${S}{transition:translate .3s,scale .3s,rotate .3s,filter .3s,box-shadow .3s,border-radius .3s}${S}:hover{${hover.split(";").join("!important;")}!important}`;
    for (const [, a, b] of pick("t")) css += `html::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:2147483640;mix-blend-mode:soft-light;background:linear-gradient(135deg,${a},transparent 50%,${b})}
      ${S}{box-shadow:0 10px 30px ${b}88,0 0 0 1px ${a}!important}header,nav{border-bottom:2px solid ${a}!important}::-webkit-scrollbar-thumb{background:${a}}`;
    const style = document.documentElement.appendChild(document.createElement("style"));
    style.textContent = css;
    const fx = pick("u").slice(-3), ctl = new AbortController();
    let cv, id, last = 0;
    if (fx.length) {
      cv = document.documentElement.appendChild(document.createElement("canvas"));
      cv.id = "dcpi-pack";
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483641";
      const g = cv.getContext("2d"), rnd = (n = 1) => Math.random() * n;
      const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
      size();
      let dots = [];
      const make = ([, ch, color, mode, , s], x = rnd(cv.width), y = rnd(cv.height)) => {
        const v = mode === "fall" ? [rnd(1) - .5, 2 + rnd(4)] : mode === "rise" ? [rnd(1) - .5, -1 - rnd(2)]
          : mode === "click" ? [rnd(12) - 6, rnd(12) - 6] : [rnd(2) - 1, rnd(2) - 1];
        dots.push({ x, y, vx: v[0], vy: v[1], ch, mode, s: s * (.5 + rnd()), c: color === "rainbow" ? `hsl(${rnd(360)} 100% 65%)` : color,
          life: mode === "trail" || mode === "click" ? 1 : Infinity });
      };
      for (const f of fx) if (!["trail", "click"].includes(f[3])) for (let i = 0; i < f[4]; i++) make(f);
      const on = (t, h) => addEventListener(t, h, { signal: ctl.signal, passive: true, capture: true });
      on("resize", size);
      on("pointermove", e => dots.length < 500 && fx.filter(f => f[3] === "trail").forEach(f => make(f, e.clientX, e.clientY)));
      on("pointerdown", e => fx.filter(f => f[3] === "click").forEach(f => { for (let i = 0; i < f[4]; i++) make(f, e.clientX, e.clientY); }));
      const draw = now => {
        id = requestAnimationFrame(draw);
        if (now - last < 33) return;
        last = now;
        g.clearRect(0, 0, cv.width, cv.height);
        dots = dots.filter(d => (d.life -= .025) > 0);
        for (const d of dots) {
          d.x += d.vx; d.y += d.vy;
          if (d.life === Infinity) { d.x = (d.x + cv.width) % cv.width; d.y = (d.y + cv.height) % cv.height; }
          g.globalAlpha = Math.min(1, d.life); g.fillStyle = g.strokeStyle = d.c; g.font = `${d.s}px sans-serif`;
          g.fillText(d.ch, d.x, d.y);
          if (d.mode === "link") for (const o of dots) if (o.mode === "link" && Math.hypot(o.x - d.x, o.y - d.y) < 110) {
            g.globalAlpha = .2; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(o.x, o.y); g.stroke();
          }
        }
      };
      id = requestAnimationFrame(draw);
    }
    stop = () => { ctl.abort(); cancelAnimationFrame(id); cv?.remove(); style.remove(); };
  }
  let queue = start();
  chrome.storage.onChanged.addListener(c => { if (c.dcpiSites || c.dcpiPacks) queue = queue.then(start); });
})();
