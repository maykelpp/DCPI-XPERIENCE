// Actualizador: verifica la firma del ZIP, lo descomprime y escribe los archivos en la carpeta de la extensión.
(() => {
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const safe = p => p && !p.startsWith("/") && !p.includes("\\") && !p.split("/").some(x => x === ".." || x === "");
  async function verify(zip, sig, pubKey) {
    if (!pubKey) return false;
    const key = await crypto.subtle.importKey("spki", b64(pubKey), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, zip);
  }
  async function inflate(data) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function unzip(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), files = [];
    let end = bytes.length - 22;
    while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error("ZIP no válido");
    let p = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0; n--) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error("ZIP dañado");
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
      const nameLen = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), note = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
      const path = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extra + note;
      if (path.endsWith("/")) continue;
      if (!safe(path)) throw new Error("Ruta peligrosa en el ZIP: " + path);
      const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = bytes.subarray(start, start + size);
      files.push({ path, data: method === 0 ? raw : await inflate(raw) });
    }
    return files;
  }
  // manifest.json va al final: si algo falla antes, la versión antigua sigue siendo la que arranca.
  async function apply(dir, files) {
    const ordered = [...files.filter(f => f.path !== "manifest.json"), ...files.filter(f => f.path === "manifest.json")];
    for (const { path, data } of ordered) {
      const parts = path.split("/"), name = parts.pop();
      let d = dir;
      for (const part of parts) d = await d.getDirectoryHandle(part, { create: true });
      const w = await (await d.getFileHandle(name, { create: true })).createWritable();
      await w.write(data); await w.close();
    }
  }
  self.DCPI_UPDATER = { verify, unzip, apply, safe };
})();
