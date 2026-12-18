# Firma, ZIP y escritura de archivos con el ZIP real compilado (carpeta simulada con OPFS).
import pathlib, base64, subprocess, sys
from playwright.sync_api import sync_playwright
site, core = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent / "src/update/core.js"
zip_b = site.joinpath(next(p.name for p in site.glob("*.zip"))).read_bytes()
sig = next(site.glob("*.sig")).read_bytes()
key = pathlib.Path(sys.argv[2]).read_text().split('"')[1]
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(); errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.fulfill(body="<p>x</p>", content_type="text/html")); page.goto("https://ext.test/")
    page.add_script_tag(path=str(core))
    r = page.evaluate("""async ([z, s, k]) => {
      const u = a => Uint8Array.from(atob(a), c => c.charCodeAt(0)), U = DCPI_UPDATER, zip = u(z), sig = u(s);
      const bad = zip.slice(); bad[100] ^= 1;
      const files = await U.unzip(zip), root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle("ext", { create: true });
      await U.apply(dir, files);
      const m = JSON.parse(await (await (await dir.getFileHandle("manifest.json")).getFile()).text());
      const nested = await (await (await (await dir.getDirectoryHandle("src")).getDirectoryHandle("engine")).getFileHandle("audio.js")).getFile();
      return { ok: await U.verify(zip, sig, k), tampered: await U.verify(bad, sig, k), none: await U.verify(zip, sig, ""),
        version: m.version, n: files.length, audio: (await nested.text()).includes("X-AUDIO"),
        slip: [U.safe("../x"), U.safe("/etc/x"), U.safe("a/b.js")] };
    }""", [base64.b64encode(zip_b).decode(), base64.b64encode(sig).decode(), key])
    print(r)
    assert r["ok"] and not r["tampered"] and not r["none"] and r["audio"] and r["slip"] == [False, False, True], r
    assert not errors, errors; b.close(); print("OK actualizador: firma, zip y escritura")
