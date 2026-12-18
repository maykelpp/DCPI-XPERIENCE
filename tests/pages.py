# Panel lateral completo sin errores (API de Chrome simuladas).
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent
stub = """window.saved={dcpiSites:{'*':{enabled:true,theme:'void'},'old.com':{enabled:true,theme:'x'}}};window.chrome={permissions:{},runtime:{},storage:{local:{get:async()=>structuredClone(window.saved),set:async v=>Object.assign(window.saved,v)}},
tabs:{query:async()=>[{id:1,title:'Uno'}],getCurrent:async()=>undefined,onActivated:{addListener(){}},onUpdated:{addListener(){}}}}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--allow-file-access-from-files"]); page = b.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e))); page.add_init_script(stub)
    page.goto((root / "src/panel/panel.html").as_uri())
    f = page.frame_locator("iframe"); f.locator("#status:text('ACTIVE')").wait_for()
    f.locator("summary").first.click(); f.locator("details").first.evaluate("d=>d.open=true")
    f.locator("#theme").select_option("crimson")
    f.locator("#pause").wait_for(state="hidden")  # sin pestaña http no se ofrece pausar
    f.locator("#rhythmSite").wait_for(state="hidden")
    inner = page.frames[1]
    inner.wait_for_function("window.saved && !('old.com' in window.saved.dcpiSites)")  # se limpió lo antiguo
    page.click("text=Efectos"); f.locator("main button").first.wait_for()
    page.click("text=Pestañas"); f.locator("article").wait_for()
    assert not errors, errors; b.close(); print("OK panel lateral")
