// X-EFFECTS: capa WebGL sobre la página. Ilumina encima; no deforma el contenido real.
(() => {
  const pick = s => s?.["*"] && { ...s["*"], ...s[location.hostname] };
  if (window.__DCPI_FX__) return;
  window.__DCPI_FX__ = true;
  const host = location.hostname;
  const FRAG = `precision mediump float;
  uniform vec2 res, mouse; uniform float t, glow, trail, glitch; uniform vec2 path[8];
  void main(){
    vec2 uv = gl_FragCoord.xy / res, a = vec2(res.x / res.y, 1.);
    float edge = pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 4.);
    float wave = sin(uv.x*5. + t + sin(uv.y*4. - t*.7)*2.);   // flujo líquido
    vec3 c = mix(vec3(1.,.08,.3), vec3(.15,.6,1.), .5 + .5*wave) * edge * glow * .55;
    for (int i = 0; i < 8; i++) {                               // estela con separación RGB
      vec2 d = (uv - path[i]) * a; float f = trail * (1. - float(i)/8.) * .006;
      c += f / (vec3(length(d + vec2(.008,0.)), length(d), length(d - vec2(.008,0.))) + .025) * .35;
    }
    float band = step(.82, fract(sin(floor(uv.y*28.) + floor(t*18.)) * 43758.5));
    c += vec3(step(.5, fract(uv.x*3. + t*9.)), 0., step(.5, fract(uv.x*2. - t*7.))) * band * glitch * .6;
    gl_FragColor = vec4(c, 1.);
  }`;
  let stop = () => {};

  function start(c) {
    stop(); stop = () => {};
    if (!c || c.enabled === false || c.shaders === false ||
        (!c.force && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const cv = document.createElement("canvas");
    cv.id = "dcpi-fx";
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483647;mix-blend-mode:screen";
    const gl = cv.getContext("webgl", { antialias: false, powerPreference: "low-power" });
    if (!gl) return console.warn("DCPI: WebGL no disponible");
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn("DCPI shader:", gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(prog, n);
    const res = u("res"), time = u("t"), gli = u("glitch"), path = u("path");
    const k = (c.intensity ?? 65) / 100;
    gl.uniform1f(u("glow"), (c.glow ?? 50) / 100 * k * 2);
    gl.uniform1f(u("trail"), (c.trail ?? 50) / 100 * k * 2);
    document.documentElement.appendChild(cv);

    const ctl = new AbortController(), pts = new Float32Array(16).fill(-9);
    let id, last = 0, mx = -9, my = -9, url = location.href, burst = 1;
    const size = () => { // media resolución para ahorrar GPU
      cv.width = innerWidth / 2; cv.height = innerHeight / 2;
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(res, cv.width, cv.height);
    };
    const draw = now => {
      id = requestAnimationFrame(draw);
      if (now - last < 33) return;
      last = now;
      if (location.href !== url) { url = location.href; burst = 1; }
      pts.copyWithin(2, 0, 14); pts[0] = mx; pts[1] = my;
      gl.uniform2fv(path, pts);
      gl.uniform1f(time, (now / 1000) % 600);
      gl.uniform1f(gli, c.glitch === false ? 0 : burst * k);
      burst = burst > .02 ? burst * .88 : 0;
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const run = () => { cancelAnimationFrame(id); if (!document.hidden) id = requestAnimationFrame(draw); };
    const opt = { signal: ctl.signal, passive: true };
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; }, opt);
    addEventListener("resize", size, opt);
    document.addEventListener("visibilitychange", run, opt);
    stop = () => {
      cancelAnimationFrame(id); ctl.abort();
      gl.getExtension("WEBGL_lose_context")?.loseContext(); cv.remove();
    };
    cv.addEventListener("webglcontextlost", () => stop(), opt);
    size(); run();
  }
  chrome.storage.local.get("dcpiSites", ({ dcpiSites = {} }) => start(pick(dcpiSites)));
  chrome.storage.onChanged.addListener(({ dcpiSites: ch }) => {
    if (ch && JSON.stringify(pick(ch.oldValue)) !== JSON.stringify(pick(ch.newValue))) start(pick(ch.newValue));
  });
})();
