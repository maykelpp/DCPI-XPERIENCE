import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { clean, fill, smart, summarize, csv, segment, splitParts, safeProfile } from "../modules/core.js";

test("limpieza y plantillas", () => {
  assert.equal(clean("  abcd ", 3), "abc");
  assert.equal(fill("Hola {nombre}", "$& Ana"), "Hola $& Ana");
});
test("notas inteligentes", () => {
  const s = smart("- llamar 15/12 #venta");
  assert.deepEqual([s.tasks.length, s.dates, s.tags], [1, ["15/12"], ["#venta"]]);
});
test("resumen básico", () => assert.equal(summarize("Reunión mañana. Sí. Reunión confirmada.", 2).split("\n").length, 2));
test("CSV sin fórmulas", () => assert.equal(csv([['=1+1', 'a"b']]), `"'=1+1","a""b"`));
test("duración máxima", () => {
  assert.deepEqual(segment(500, 10, 999), { from: 10, to: 190 });
  assert.deepEqual(segment(40, -5, 90), { from: 0, to: 40 });
});
test("archivos del manifest", () => {
  const m = JSON.parse(readFileSync("manifest.json"));
  [m.background.service_worker, m.action.default_popup, ...Object.values(m.icons), ...m.content_scripts[0].js]
    .forEach((f) => assert.ok(existsSync(f), f));
});
test("división en partes de 90 s", () => {
  assert.deepEqual(splitParts(180), [{ from: 0, to: 90 }, { from: 90, to: 180 }]);
  assert.equal(splitParts(90.4).length, 1);
  assert.equal(splitParts(600).length, 7);
});
test("perfil importado sin inyección CSS", () => {
  const p = safeProfile({ theme: "aurora", custom: { nav: "red}body{display:none", out: "#00ff88" } });
  assert.deepEqual(p.custom, { out: "#00ff88" });
});
