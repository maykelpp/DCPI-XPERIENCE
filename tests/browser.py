# Motores reales en Chromium; solo chrome.storage está simulado. No prueba permisos ni service worker.
import pathlib
from playwright.sync_api import sync_playwright
src = pathlib.Path(__file__).parent.parent / "src/engine"
stub = """window.L=[];window.chrome={runtime:{sendMessage:async()=>[{duration:2,syncedLyrics:'[00:00.00] linea de prueba'}]},storage:{local:{get:(k,f)=>f({})},onChanged:{addListener:f=>L.push(f)}}};
window.set=(n,o)=>L.forEach(f=>f({dcpiSites:{newValue:{'*':n},oldValue:{'*':o}}}))"""
html = "<header>h</header><main>" + "<img style='display:block;width:300px;height:200px'>" * 12 + "</main>"
import io, wave, math, struct
buf = io.BytesIO()
with wave.open(buf, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
    w.writeframes(b"".join(struct.pack("<h", int((28000 if i % 4000 < 900 else 0) * math.sin(i * .12))) for i in range(64000)))
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); errors = []
    page.on("console", lambda m: m.text.startswith("DCPI") and errors.append(m.text))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.fulfill(body=buf.getvalue(), content_type="audio/wav") if r.request.url.endswith(".wav") else r.fulfill(body=html, content_type="text/html"))
    page.goto("http://demo.test/")
    page.evaluate(stub)
    for f in ("engine.js", "motion.js", "fx.js", "audio.js"): page.add_script_tag(path=str(src / f))
    page.evaluate("set({enabled:true,theme:'neon',intensity:80})")
    img = "document.querySelector('img').style.transform"
    page.wait_for_function(img + ".includes('perspective')")
    page.wait_for_selector("#dcpi-fx", state="attached")
    before = page.evaluate(img); page.mouse.wheel(0, 300); page.wait_for_timeout(400)
    assert page.evaluate(img) != before
    page.evaluate("document.querySelector('main').appendChild(document.createElement('img')).style.cssText='display:block;height:50px'")
    page.evaluate("scrollTo(0, document.body.scrollHeight)")
    page.wait_for_function("document.querySelector('main').lastChild.style.transform.includes('perspective')")
    page.evaluate("set({enabled:true,beat:true,force:true,viz:'bars',beatBand:'bass',shaders:false,particles:false,motion:false},{enabled:true})")
    page.mouse.click(600, 400)
    page.evaluate("const a=document.body.appendChild(new Audio('/t.wav'));a.loop=true;a.play()")
    page.wait_for_function("/\\d+ BPM/.test(document.querySelector('#dcpi-tempo')?.textContent)", timeout=10000)
    page.wait_for_timeout(4000)
    bpm = int(page.inner_text("#dcpi-tempo").split()[1]); print("tempo detectado:", bpm)
    assert 105 <= bpm <= 135, bpm
    page.wait_for_function("(()=>{const c=document.querySelector('#dcpi-viz');return c&&!c.hidden&&c.width>0&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)})()", timeout=8000)
    seen = page.evaluate("""new Promise(r => { const out = []; const id = setInterval(() => { const v = document.documentElement.dataset.dcpiFx; if (v && v !== out.at(-1)) out.push(v); if (out.length >= 8) { clearInterval(id); r(out); } }, 40); setTimeout(() => { clearInterval(id); r(out); }, 9000); })""")
    print("efectos:", seen); assert len(set(seen)) >= 5 and all(a != b for a, b in zip(seen, seen[1:])), seen
    page.evaluate("set({enabled:true},{enabled:true}); set({enabled:false},{enabled:true})")
    page.evaluate("L.forEach(f=>f({dcpiSites:{newValue:{'*':{enabled:true,beat:true,viz:'bars'},'demo.test':{enabled:false}},oldValue:{'*':{enabled:true}}}}))")
    page.wait_for_function("!document.querySelector('#dcpi-viz') && !document.querySelector('#dcpi-tempo') && !document.querySelector('#dcpi-beat')")
    page.evaluate("L.forEach(f=>f({dcpiSites:{newValue:{'*':{enabled:true,beat:true,viz:'bars'},'demo.test':{beat:false}},oldValue:{'*':{enabled:true}}}}))")
    page.evaluate("set({enabled:false},{enabled:true})")
    assert page.evaluate("[...document.querySelectorAll('img')].every(i=>!i.style.transform&&!i.style.filter&&!i.style.opacity)")
    assert not page.evaluate("document.querySelector('#dcpi-beat')") and not errors, errors
    print("OK navegador: cámara, scroll, contenido nuevo, shader, ritmo y restauración")
    b.close()
