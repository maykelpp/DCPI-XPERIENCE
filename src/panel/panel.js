const frame = document.querySelector("iframe"), buttons = [...document.querySelectorAll("button")];
function show(b) {
  frame.src = b.dataset.p;
  buttons.forEach(x => x.setAttribute("aria-current", x === b));
}
buttons.forEach(b => b.onclick = () => show(b));
show(buttons[0]);
