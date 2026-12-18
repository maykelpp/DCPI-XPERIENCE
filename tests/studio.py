# Los 80 efectos se aplican sin errores y las animaciones siguen tras 200 tarjetas.
import pathlib
from playwright.sync_api import sync_playwright
src = pathlib.Path(__file__).parent.parent / "src"
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.fulfill(body="<main>" + "<img style='display:block;width:300px;height:200px'>" * 200 + "</main>", content_type="text/html"))
    page.goto("http://demo.test/")
    page.evaluate("""window.db={dcpiSites:{'*':{enabled:true,force:true}},dcpiPacks:[]};window.L=[];
      window.chrome={storage:{local:{get:(k,f)=>f?f(db):Promise.resolve(db)},onChanged:{addListener:f=>L.push(f)}}}""")
    for f in ("engine/engine.js", "engine/motion.js", "studio/packs.js", "studio/effects.js"): page.add_script_tag(path=str(src / f))
    page.evaluate("L.forEach(f=>f({dcpiSites:{newValue:db.dcpiSites}}))")
    for y in range(0, 42000, 3000): page.evaluate(f"scrollTo(0,{y})"); page.wait_for_timeout(350)
    page.evaluate("scrollTo(0,document.body.scrollHeight)")
    page.wait_for_function("document.querySelector('main').lastChild.style.transform.includes('perspective')", timeout=5000)
    ids = page.evaluate("Object.entries(DCPI_PACKS).flatMap(([g,a])=>a.map((_,i)=>g+i))")
    assert len(ids) == 80
    for i in ids:
        page.evaluate(f"db.dcpiPacks=['{i}'];L.forEach(f=>f({{dcpiPacks:{{}}}}))"); page.wait_for_timeout(60)
        ok = page.evaluate("!!document.querySelector('#dcpi-pack')") if i[0] == "u" else page.evaluate("[...document.querySelectorAll('style')].some(s=>/:is\\(/.test(s.textContent)&&/dcpi-|:hover\\{|html::after/.test(s.textContent))")
        assert ok, i
    assert not errors, errors; b.close(); print("OK studio: 80 efectos y 200 tarjetas")
