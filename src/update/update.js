(async () => {
  const $ = id => document.getElementById(id), U = self.DCPI_UPDATER;
  const current = chrome.runtime.getManifest();
  const { dcpiUpdate } = await chrome.storage.local.get("dcpiUpdate");
  const db = () => new Promise((ok, no) => { const r = indexedDB.open("dcpi-update", 1); r.onupgradeneeded = () => r.result.createObjectStore("h"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const stored = async (value) => { const d = await db(), s = d.transaction("h", value ? "readwrite" : "readonly").objectStore("h"); return new Promise(ok => { const q = value ? s.put(value, "dir") : s.get("dir"); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); }); };
  const say = t => ($("msg").textContent = t);
  if (!self.DCPI_PUBKEY) return ($("info").textContent = "Esta copia no incluye clave de actualización: instala la versión compilada desde tu servidor.");
  $("info").textContent = dcpiUpdate ? `Versión instalada ${current.version}. Disponible: ${dcpiUpdate.version}.` : `Versión instalada ${current.version}. No hay una versión nueva.`;
  $("go").hidden = !dcpiUpdate;

  async function folder() {
    let dir = await stored();
    if (dir && (await dir.requestPermission({ mode: "readwrite" })) === "granted") return dir;
    say("Elige la carpeta donde está instalada la extensión (la que contiene manifest.json).");
    dir = await showDirectoryPicker({ mode: "readwrite", id: "dcpi" });
    const manifest = JSON.parse(await (await (await dir.getFileHandle("manifest.json")).getFile()).text());
    if (manifest.name !== current.name) throw new Error("Esa no es la carpeta de DCPI XPERIENCE.");
    await stored(dir);
    return dir;
  }
  $("go").onclick = async () => {
    try {
      const dir = await folder();
      say("Descargando…");
      const info = await (await fetch(dcpiUpdate.url.replace(/[^/]+$/, "latest.json"), { cache: "no-store" })).json();
      const [zip, sig] = await Promise.all([info.url, info.sig].map(async u => new Uint8Array(await (await fetch(u, { cache: "no-store" })).arrayBuffer())));
      if (!(await U.verify(zip, sig, self.DCPI_PUBKEY))) throw new Error("La firma no coincide. No se instaló nada.");
      const files = await U.unzip(zip);
      const version = JSON.parse(new TextDecoder().decode(files.find(f => f.path === "manifest.json").data)).version;
      if (version !== info.version) throw new Error("La versión del paquete no coincide con la anunciada.");
      if (version.localeCompare(current.version, undefined, { numeric: true }) <= 0) throw new Error("Esa versión no es más nueva.");
      say("Instalando " + version + "…");
      await U.apply(dir, files);
      say("Listo. Recargando la extensión…");
      setTimeout(() => chrome.runtime.reload(), 800);
    } catch (e) { say("No se pudo actualizar: " + e.message); }
  };
})();
