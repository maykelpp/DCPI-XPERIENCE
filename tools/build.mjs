// Uso: BASE_URL=https://USUARIO.github.io/REPO EXT_KEY="$(cat key.pem)" node tools/build.mjs
// Genera site/: dcpi-xperience-X.zip (descomprimible), .crx firmado, update.xml y latest.json.
import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";

const base = (process.env.BASE_URL || "").replace(/\/$/, "");
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const name = `dcpi-xperience-${manifest.version}`;
let pem = process.env.EXT_KEY || (fs.existsSync("key.pem") ? fs.readFileSync("key.pem", "utf8") : "");
if (!pem) {
  if (process.env.CI) throw new Error("Falta el secreto EXT_KEY: sin la misma clave cambiaría el ID de la extensión.");
  pem = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
  fs.writeFileSync("key.pem", pem);
  console.log("Clave nueva creada en key.pem. Guárdala y no la subas a ningún repositorio.");
}
const der = crypto.createPublicKey(pem).export({ type: "spki", format: "der" });
const id = [...crypto.createHash("sha256").update(der).digest().subarray(0, 16)]
  .map(b => "abcdefghijklmnop"[b >> 4] + "abcdefghijklmnop"[b & 15]).join("");

fs.rmSync("dist", { recursive: true, force: true });
fs.rmSync("site", { recursive: true, force: true });
fs.mkdirSync("site", { recursive: true });
const skip = new Set(["tests", "tools", ".github", "dist", "site", "node_modules", "chrome-theme", "key.pem", ".git"]);
fs.cpSync(".", "dist/ext", { recursive: true, filter: src => !skip.has(src.split(/[\\/]/)[0]) && !src.endsWith(".py") });
const out = JSON.parse(fs.readFileSync("dist/ext/manifest.json", "utf8"));
if (base) out.update_url = `${base}/update.xml`;
fs.writeFileSync("dist/ext/manifest.json", JSON.stringify(out, null, 2));
const bg = "dist/ext/src/background.js";
fs.writeFileSync(bg, fs.readFileSync(bg, "utf8").replace('const UPDATE_URL = "";', `const UPDATE_URL = "${base}";`));

const storeBuild = !!process.env.STORE; // la tienda no admite código que se reescribe a sí mismo
if (storeBuild) { fs.rmSync("dist/ext/src/update", { recursive: true, force: true }); fs.writeFileSync(bg, fs.readFileSync(bg, "utf8").replace(`const UPDATE_URL = "${base}";`, 'const UPDATE_URL = "";')); }
else fs.writeFileSync("dist/ext/src/update/key.js", `self.DCPI_PUBKEY = "${der.toString("base64")}";\n`);
execSync(`npx --yes crx3 --keyPath key.pem --crxPath site/${name}.crx dist/ext`, { stdio: "inherit" });
execSync(`cd dist/ext && zip -qr ../../site/${name}.zip .`);
fs.writeFileSync("site/update.xml", `<?xml version="1.0" encoding="UTF-8"?>
<gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
  <app appid="${id}"><updatecheck codebase="${base}/${name}.crx" version="${manifest.version}"/></app>
</gupdate>
`);
const zip = fs.readFileSync(`site/${name}.zip`);
fs.writeFileSync(`site/${name}.zip.sig`, crypto.sign("sha256", zip, pem));
fs.writeFileSync("site/latest.json", JSON.stringify({ version: manifest.version, url: `${base}/${name}.zip`, sig: `${base}/${name}.zip.sig` }));
fs.writeFileSync("site/index.html", `<!doctype html><meta charset="utf-8"><title>DCPI XPERIENCE</title><a href="${name}.zip">Descargar ${manifest.version}</a>`);
console.log(`Versión ${manifest.version}\nID de la extensión: ${id}\nArchivos en site/`);
