(async () => {
  const P = DCPI_PACKS, $ = s => document.querySelector(s);
  let { dcpiPacks: on = [] } = await chrome.storage.local.get("dcpiPacks");
  const levels = { "Clásicas": ["c"], Pro: ["p"], Premium: ["t", "l"], Ultra: ["u"] };
  const hints = { "Clásicas": "Al pasar el ratón. Una a la vez.", Pro: "Entradas 3D al desplazarte. Una a la vez.", Premium: "10 temas y 10 movimientos continuos. Uno de cada.", Ultra: "Partículas, estelas y clics. Hasta tres." };
  let level = "Clásicas";
  const save = () => { chrome.storage.local.set({ dcpiPacks: on }); draw(); };
  function draw() {
    $("#hint").textContent = hints[level];
    document.querySelectorAll("nav button").forEach(b => b.setAttribute("aria-current", b.textContent === level));
    $("main").replaceChildren(...levels[level].flatMap(g => P[g].map((row, i) => {
      const b = document.createElement("button"), id = g + i;
      b.textContent = row[0]; b.setAttribute("aria-pressed", on.includes(id));
      b.onclick = () => {
        if (on.includes(id)) on = on.filter(x => x !== id);
        else {
          const same = on.filter(x => x[0] === g), drop = same.slice(0, same.length - (g === "u" ? 2 : 0));
          on = [...on.filter(x => !drop.includes(x)), id];
        }
        save();
      };
      return b;
    })));
  }
  for (const name of Object.keys(levels)) {
    const b = $("nav").appendChild(document.createElement("button"));
    b.textContent = name; b.onclick = () => { level = name; draw(); };
  }
  $("#clear").onclick = () => { on = []; save(); };
  draw();
})();
