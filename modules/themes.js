// Fondos generados con CSS (sin imágenes externas). Lo usan la página y el panel.
(() => {
  self.DCPI_FX = (canvas) => {
    const g = canvas.getContext("2d");
    const p = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.5, v: Math.random() + 0.3 }));
    let kind, frame, rate = 1;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const draw = (t) => {
      canvas.width = innerWidth; canvas.height = innerHeight;
      for (const d of p) {
        if (["snow", "hearts", "confetti", "matrix"].includes(kind)) d.y = (d.y + (d.v * rate) / 900) % 1;
        if (kind === "rain") d.y = (d.y + (d.v * rate) / 120) % 1;
        if (kind === "fireflies") d.x = (d.x + Math.sin(t / 1500 + d.v * 9) / 1500 + 1) % 1;
        if (kind === "bubbles") d.y = (d.y - (d.v * rate) / 1200 + 1) % 1;
        g.globalAlpha = kind === "stars" ? 0.35 + 0.65 * Math.abs(Math.sin((t * rate) / 900 * d.v + d.x * 9)) : 0.6;
        if (kind === "rain") { g.fillStyle = "#9ecbff"; g.fillRect(d.x * canvas.width, d.y * canvas.height, 1, d.r * 9); continue; }
        if (kind === "hearts") { g.fillStyle = "#ff6b9d"; g.font = `${d.r * 8}px serif`; g.fillText("\u2665", d.x * canvas.width, d.y * canvas.height); continue; }
        if (kind === "confetti") { g.fillStyle = `hsl(${d.v * 280},90%,65%)`; g.fillRect(d.x * canvas.width, d.y * canvas.height, d.r * 3, d.r * 5); continue; }
        if (kind === "matrix") { g.fillStyle = "#22c55e"; g.font = `${8 + d.r * 5}px monospace`; g.fillText(String.fromCharCode(0x30a0 + ((t / 120 + d.x * 90) % 90 | 0)), d.x * canvas.width, d.y * canvas.height); continue; }
        g.beginPath(); g.arc(d.x * canvas.width, d.y * canvas.height, kind === "bubbles" ? d.r * 3 : d.r, 0, 7);
        g.fillStyle = g.strokeStyle = kind === "fireflies" ? "#fde68a" : "#fff";
        kind === "bubbles" ? g.stroke() : g.fill();
      }
      if (!still.matches) frame = requestAnimationFrame(draw);
    };
    return (next, speed = 1) => { rate = Number(speed) || 1; cancelAnimationFrame(frame); kind = next; g.clearRect(0, 0, canvas.width, canvas.height); if (kind) frame = requestAnimationFrame(draw); };
  };
})();
// Sonidos generados (sin archivos de audio).
(() => {
  let audio;
  self.DCPI_SOUND = (style, volume = 40, pitch = 1) => {
    if (!style) return;
    audio ||= new AudioContext();
    const [wave, from, to, time] = { suave: ["sine", 660, 880, 0.09], burbuja: ["sine", 300, 900, 0.12], arcade: ["square", 440, 1320, 0.08], tecla: ["triangle", 180, 90, 0.05] }[style];
    const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    osc.type = wave; osc.frequency.setValueAtTime(from * pitch, now); osc.frequency.exponentialRampToValueAtTime(to * pitch, now + time);
    gain.gain.setValueAtTime(volume / 400, now); gain.gain.exponentialRampToValueAtTime(0.001, now + time);
    osc.connect(gain).connect(audio.destination); osc.start(now); osc.stop(now + time);
  };
})();
