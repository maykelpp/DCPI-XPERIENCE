(async () => {
  const me = await chrome.tabs.getCurrent();
  const list = document.querySelector("main");
  for (const t of await chrome.tabs.query({ currentWindow: true })) {
    if (t.id === me?.id) continue;
    const card = list.appendChild(document.createElement("article"));
    card.tabIndex = 0;
    const img = card.appendChild(document.createElement("img"));
    img.src = t.favIconUrl || "/assets/icon128.png"; img.alt = ""; img.draggable = false;
    card.appendChild(document.createElement("div")).textContent = t.title || t.url;
    const close = card.appendChild(document.createElement("button"));
    close.textContent = "Cerrar";
    const remove = async () => { await chrome.tabs.remove(t.id); card.remove(); };
    const open = () => chrome.tabs.update(t.id, { active: true });
    let y = null, swiped = false;
    card.onpointerdown = e => { y = e.clientY; swiped = false; };
    card.onpointerup = e => { if (y !== null && Math.abs(y - e.clientY) > 90) { swiped = true; remove(); } y = null; };
    card.onclick = e => { if (e.target === close) remove(); else if (!swiped) open(); };
    card.onkeydown = e => { if (e.key === "Enter" && e.target === card) open(); };
  }
})();
