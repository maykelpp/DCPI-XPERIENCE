# Panel y script de WhatsApp en Chromium con API de Chrome simuladas (no es WhatsApp real).
import pathlib, mimetypes
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent
stub = """window.chrome={runtime:{getURL:p=>'http://ext.test/'+p,onMessage:{addListener(){}}},tabs:{query:async()=>[]},
storage:{local:{get:async()=>({}),set:async()=>{},remove:async()=>{}},onChanged:{addListener(){}}}}"""
def serve(route):
    path = root / route.request.url.split("ext.test/")[1].split("?")[0]
    if path.is_file(): route.fulfill(path=str(path), content_type=mimetypes.guess_type(path)[0] or "text/javascript")
    else: route.fulfill(body="<div id='app'></div>", content_type="text/html")
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e))); page.add_init_script(stub); page.route("http://ext.test/**", serve)
    page.goto("http://ext.test/modules/panel.html"); page.wait_for_selector("nav button")
    names = page.locator("nav button").all_inner_texts()
    assert "Temas" not in names and "Transcribir voz" in names, names
    for i in range(len(names)):
        page.locator("nav button").nth(i).click(); page.wait_for_timeout(250)
    page.goto("http://ext.test/fake"); 
    for f in ("modules/themes.js", "modules/menu-host.js", "content.js"): page.add_script_tag(path=str(root / f))
    page.wait_for_timeout(1500)
    assert not errors, errors; b.close(); print("OK WhatsApp:", len(names), "secciones")
