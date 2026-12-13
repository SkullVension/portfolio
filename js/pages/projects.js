/* /projects page: filter buttons */
(() => {
  "use strict";
  const btns = [...document.querySelectorAll("#flt button")];
  const cards = [...document.querySelectorAll("#pgrid .card")];
  btns.forEach((b) => b.addEventListener("click", () => {
    btns.forEach((x) => x.setAttribute("aria-pressed", x === b));
    const f = b.dataset.f;
    cards.forEach((c) => { c.hidden = !(f === "all" || (f === "os" ? c.dataset.os : f === "bot" ? c.dataset.bot : c.dataset.g === f)); });
  }));
})();
