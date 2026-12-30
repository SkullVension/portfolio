/* Fun effects: matrix rain, falling skulls, Konami code */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Red code rain over the whole page for a few seconds.
  function rain(ms = 4000) {
    if (reduced) return false;
    const c = document.createElement("canvas");
    c.className = "fx-rain";
    c.setAttribute("aria-hidden", "true");
    let w = (c.width = innerWidth), h = (c.height = innerHeight);
    const s = 16, x = c.getContext("2d");
    const drops = Array.from({ length: Math.ceil(w / s) }, () => Math.random() * -50);
    const glyphs = "01<>/{}$#ABCDEF";
    const resize = () => {
      const nw = innerWidth, nh = innerHeight;
      if (nw === w && nh === h) return;
      w = c.width = nw; h = c.height = nh;
      while (drops.length < Math.ceil(w / s)) drops.push(Math.random() * -50);
      drops.length = Math.ceil(w / s);
    };
    addEventListener("resize", resize);
    document.body.append(c);
    const t0 = performance.now();
    (function frame() {
      x.fillStyle = "rgba(9,7,12,.12)";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#ff2d41";
      x.font = s + "px monospace";
      drops.forEach((v, i) => {
        x.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * s, v * s);
        drops[i] = v * s > h && Math.random() > 0.975 ? 0 : v + 1;
      });
      if (performance.now() - t0 < ms) requestAnimationFrame(frame);
      else { removeEventListener("resize", resize); c.style.opacity = 0; setTimeout(() => c.remove(), 700); }
    })();
    return true;
  }

  // Skulls falling from the top of the screen.
  function skulls(n = 30) {
    if (reduced) return false;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "skull-fall";
      s.textContent = "\u{1F480}";
      s.setAttribute("aria-hidden", "true");
      s.style.left = Math.random() * 100 + "vw";
      s.style.fontSize = 16 + Math.random() * 22 + "px";
      s.style.animationDuration = 2.2 + Math.random() * 2.2 + "s";
      s.style.animationDelay = Math.random() * 1.2 + "s";
      document.body.append(s);
      setTimeout(() => s.remove(), 5800);
    }
    return true;
  }

  // Konami code: up up down down left right left right B A
  const K = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let k = 0;
  addEventListener("keydown", (e) => {
    if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    k = key === K[k] ? k + 1 : key === K[0] ? 1 : 0;
    if (k === K.length) {
      k = 0;
      skulls(40);
      if (window.UI) window.UI.toast("Cheat code accepted");
      if (window.TERM && window.TERM.token) window.TERM.token();
    }
  });

  window.FX = { rain, skulls };
})();
