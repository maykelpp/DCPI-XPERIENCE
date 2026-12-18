// Muestra el menú DCPI como ventana flotante sobre WhatsApp y recibe archivos grandes.
(() => {
  const origin = chrome.runtime.getURL("").slice(0, -1);
  const host = document.createElement("div"), root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `<style>div{position:fixed;inset:0;z-index:10001;background:#0007;display:grid;place-items:center}div[hidden]{display:none}
    iframe{width:min(780px,94vw);height:min(500px,90vh);border:1px solid #4fd1c5aa;border-radius:28px;box-shadow:0 24px 80px #000c;color-scheme:dark}</style><div hidden></div>`;
  const back = root.querySelector("div");
  document.documentElement.append(host);
  const toggle = (show = back.hidden) => {
    if (show && !back.firstChild) {
      const frame = document.createElement("iframe");
      frame.allow = "clipboard-write; autoplay";
      frame.src = origin + "/modules/panel.html";
      back.append(frame);
    }
    back.hidden = !show;
  };
  self.DCPI_MENU = toggle;
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg?.type === "menu" || msg?.waas === "togglePanel") { toggle(msg.type === "menu"); reply?.({}); }
  });
  addEventListener("message", (e) => {
    if (e.origin !== origin) return;
    if (e.data?.dcpi === "close") toggle(false);
  });
})();
