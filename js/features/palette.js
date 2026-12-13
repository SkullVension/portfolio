/* Command palette: Ctrl+K (or Cmd+K) */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { P, SRC, GL, MAIL } = window.SITE_DATA;
  const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = (id) => () => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }); };
  const open = (u) => () => {
    const s = String(u || "");
    if (/^https:\/\//i.test(s)) window.open(s, "_blank", "noopener,noreferrer");
    else if (window.UI) window.UI.toast("Invalid link");
  };
  const press = (id) => () => {
    const b = document.getElementById(id);
    if (b && !b.disabled) b.click();
    else if (id === "code-btn" && window.UI) window.UI.toast("Available after the build");
  };
  const term = (c) => () => { go("terminal")(); setTimeout(() => window.TERM && window.TERM.run(c), 400); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(MAIL); if (window.UI) window.UI.toast("Email copied"); }
    catch (e) { if (window.UI) window.UI.toast(MAIL); }
  };
  // [label, group, action]
  const CMDS = [
    ["Go to About", "Section", go("about")],
    ["Go to Projects", "Section", go("projects")],
    ["Go to Terminal", "Section", go("terminal")],
    ["Go to Contact", "Section", go("contact")],
    ["Go to Blog", "Section", go("blog")],
    ["All projects", "Page", () => { location.href = "projects/"; }],
    ["All blog posts", "Page", () => { location.href = "blog/"; }],
    ...P.map((p) => ["Open " + p[0], GL[p[2]], open(p[1])]),
    ...P.filter((p) => SRC[p[0]]).map((p) => ["Source: " + p[0], "GitHub", open(SRC[p[0]])]),
    ["Copy email", "Contact", copy],
    ["Send email", "Contact", () => { location.href = "mailto:" + MAIL; }],
    ["Join Discord", "Contact", open("https://discord.com/invite/7tSPQjtkhz")],
    ["GitHub profile", "Contact", open("https://github.com/skullvension")],
    ["Instagram", "Contact", open("https://www.instagram.com/skullvension/")],
    ["X (Twitter)", "Contact", open("https://x.com/skullvension")],
    ["Run neofetch", "Terminal", term("neofetch")],
    ["Run skull", "Terminal", term("skull")],
    ["Run projects", "Terminal", term("projects")],
    ["Matrix rain", "Fun", () => window.FX && window.FX.rain()],
    ["Falling skulls", "Fun", () => window.FX && window.FX.skulls()],
    ["Toggle code drawer", "Site", press("code-btn")],
    ["Replay build", "Site", press("replay")],
    ["Show site now", "Site", press("skip")],
  ];
  let root, inp, list, sel = 0, items = [], last;

  function trap(back) {
    const f = [inp, ...$$("li[data-i]", list)].filter(Boolean);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    f[i < 0 ? 0 : (i + (back ? f.length - 1 : 1)) % f.length].focus();
  }

  function build() {
    root = document.createElement("div");
    root.id = "pal";
    root.hidden = true;
    root.innerHTML = '<div class="pal-box" role="dialog" aria-modal="true" aria-label="Command palette">' +
      '<input class="pal-in" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" placeholder="Type a command or project" autocomplete="off" spellcheck="false" aria-label="Search commands">' +
      '<ul id="pal-list" role="listbox"></ul><div class="pal-ft">Up and down to move, Enter to run, Esc to close</div></div>';
    document.body.append(root);
    inp = $(".pal-in", root);
    list = $("#pal-list", root);
    inp.addEventListener("input", () => render(inp.value));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); pick(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); pick(sel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); run(sel); }
      else if (e.key === "Escape") close();
      else if (e.key === "Tab") { e.preventDefault(); trap(e.shiftKey); }
    });
    root.addEventListener("keydown", (e) => {
      if (e.target === inp) return;
      if (e.key === "Tab") { e.preventDefault(); trap(e.shiftKey); }
      else if (e.key === "Escape") close();
      else if (e.key === "ArrowDown") { e.preventDefault(); pick(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); pick(sel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); run(sel); }
    });
    root.addEventListener("mousedown", (e) => { if (e.target === root) close(); });
    list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) run(+li.dataset.i); });
  }
  function render(q) {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    items = CMDS.filter((c) => w.every((x) => (c[0] + " " + c[1]).toLowerCase().includes(x))).slice(0, 50);
    sel = 0;
    list.innerHTML = items.length
      ? items.map((c, i) => '<li role="option" tabindex="-1" id="po' + i + '" data-i="' + i + '" aria-selected="' + (i === 0) + '"><span>' + esc(c[0]) + "</span><em>" + esc(c[1]) + "</em></li>").join("")
      : '<li class="none">No matches</li>';
    inp.setAttribute("aria-activedescendant", items.length ? "po0" : "");
  }
  function pick(n) {
    if (!items.length) return;
    sel = (n + items.length) % items.length;
    const lis = $$("li", list);
    lis.forEach((li, i) => li.setAttribute("aria-selected", i === sel));
    lis[sel].scrollIntoView({ block: "nearest" });
    inp.setAttribute("aria-activedescendant", lis[sel].id);
  }
  function run(i) { const c = items[i]; if (!c) return; close(); setTimeout(c[2], 60); }
  function show() { if (!root) build(); last = document.activeElement; root.hidden = false; inp.value = ""; render(""); inp.focus(); }
  function close() { if (!root || root.hidden) return; root.hidden = true; if (last && last.focus) last.focus(); }

  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      root && !root.hidden ? close() : show();
    }
  });
  window.PAL = { open: show };
})();
