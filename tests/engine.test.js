const assert = require("assert"), fs = require("fs"), vm = require("vm");
let change, live = 0;
const root = { dataset: {}, appendChild: n => (live++, n) };
vm.runInNewContext(fs.readFileSync(__dirname + "/../src/engine/engine.js", "utf8"), {
  window: {}, location: { hostname: "example.com" }, AbortController,
  document: { documentElement: root, createElement: () => ({ remove: () => live-- }) },
  matchMedia: () => ({ matches: true }), addEventListener() {},
  chrome: { storage: { local: { get: (_, cb) => cb({}) }, onChanged: { addListener: f => (change = f) } } }
});
const set = c => change({ dcpiSites: { newValue: { "*": c } } });
set({ enabled: true, theme: "neon" });
set({ enabled: true, theme: "hud" });
assert.strictEqual(root.dataset.dcpi, "hud");
assert.strictEqual(live, 1);
set({ enabled: false });
assert.strictEqual(live, 0);
assert.strictEqual(root.dataset.dcpi, undefined);
console.log("OK");
