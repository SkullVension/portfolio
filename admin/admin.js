/* Admin dashboard: edits content/ through the Cloudflare Functions API at /api */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => (k in e ? (e[k] = v) : e.setAttribute(k, v)));
    kids.flat().forEach((c) => e.append(c));
    return e;
  };
  const api = (method, path, body) =>
    fetch("/api/" + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          if (r.status === 401 && path !== "login") { loginView(); throw Object.assign(new Error("Session expired. Please sign in again."), { status: 401 }); }
          throw Object.assign(new Error(j.error || (r.status === 404 ? "The admin API is not running here. Run: npx wrangler pages dev .   (or deploy to Cloudflare Pages)" : "Request failed")), { status: r.status });
        }
        return j;
      });
  const root = $("#app"), note = $("#note");
  const say = (m, bad) => { note.textContent = m; note.className = bad ? "bad" : "ok"; };
  const dirty = () => say("Unsaved changes - press Save all to publish.", true);
  const field = (label, el) => h("label", {}, label, el);
  const inp = (v, type = "text") => h("input", { type, value: v || "" });
  let projects = [], posts = [], psha = null;

  // Resize to 1200px wide, convert to WebP, commit to assets/img/uploads.
  async function upload(file) {
    const bmp = await createImageBitmap(file), w = Math.min(1200, bmp.width), c = document.createElement("canvas");
    c.width = w; c.height = Math.round((bmp.height * w) / bmp.width);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.85));
    const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(",")[1]); fr.readAsDataURL(blob); });
    const base = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "image";
    return (await api("POST", "upload", { name: base + "-" + Date.now().toString(36) + ".webp", data })).path;
  }

  // Fit tool: choose how any picture fills the 16:9 project card, then get a 1600x900 WebP.
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  function paint(c, bmp, mode, zoom, fx, fy) {
    const W = c.width, H = c.height, g = c.getContext("2d");
    g.fillStyle = "#09070c"; g.fillRect(0, 0, W, H);
    if (mode === "fit") {
      const s0 = Math.max(W / bmp.width, H / bmp.height) * 1.15;
      g.save(); g.filter = "blur(" + Math.round(W / 40) + "px) brightness(.6)";
      g.drawImage(bmp, (W - bmp.width * s0) / 2, (H - bmp.height * s0) / 2, bmp.width * s0, bmp.height * s0); g.restore();
      const s = Math.min(W / bmp.width, H / bmp.height);
      g.drawImage(bmp, (W - bmp.width * s) / 2, (H - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
    } else {
      const s = Math.max(W / bmp.width, H / bmp.height) * zoom, w = bmp.width * s, hh = bmp.height * s;
      g.drawImage(bmp, (W - w) * fx, (H - hh) * fy, w, hh);
    }
  }
  async function fitPicture(file) {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch { say("That file is not a picture this browser can open.", true); return null; }
    return new Promise((resolve) => {
      let mode = "fit", zoom = 1, fx = 0.5, fy = 0.5, drag = false, done = false;
      const view = h("canvas", { width: 960, height: 540, className: "fit-cv" });
      const draw = () => paint(view, bmp, mode, zoom, fx, fy);
      const zin = h("input", { type: "range", min: "1", max: "3", step: "0.05", value: "1", oninput: () => { zoom = Number(zin.value); draw(); } });
      const zl = h("label", { className: "fit-zoom" }, "Zoom", zin);
      const bFit = h("button", { className: "btn", type: "button", onclick: () => setMode("fit") }, "Show whole picture");
      const bFill = h("button", { className: "btn", type: "button", onclick: () => setMode("fill") }, "Fill the card");
      const setMode = (m) => { mode = m; bFit.setAttribute("aria-pressed", String(m === "fit")); bFill.setAttribute("aria-pressed", String(m === "fill")); zl.hidden = m !== "fill"; hint.textContent = m === "fill" ? "Drag the picture to choose which part stays visible." : "Nothing is cut off. Empty space gets a soft blurred copy of the picture."; draw(); };
      const hint = h("p", { className: "fit-hint" });
      const warn = h("p", { className: "fit-warn" }, bmp.width < 800 ? `This picture is small (${bmp.width} x ${bmp.height}) and may look blurry. A screenshot at 1600 x 900 is best.` : "");
      const finish = (v) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
      const use = h("button", { className: "btn pri", type: "button", onclick: async () => {
        const out = document.createElement("canvas"); out.width = 1600; out.height = 900;
        paint(out, bmp, mode, zoom, fx, fy);
        finish(await new Promise((r) => out.toBlob(r, "image/webp", 0.85)));
      } }, "Use this picture");
      const dlg = h("dialog", { className: "fit", oncancel: () => finish(null) }, h("h2", {}, "Fit the picture"), view, hint, warn,
        h("div", { className: "row" }, bFit, bFill), zl, h("div", { className: "row" }, use, h("button", { className: "btn", type: "button", onclick: () => finish(null) }, "Cancel")));
      view.onpointerdown = (e) => { if (mode === "fill") { drag = true; view.setPointerCapture(e.pointerId); } };
      view.onpointerup = view.onpointercancel = () => { drag = false; };
      view.onpointermove = (e) => {
        if (!drag) return;
        const k = view.width / view.clientWidth, s = Math.max(view.width / bmp.width, view.height / bmp.height) * zoom;
        const ox = bmp.width * s - view.width, oy = bmp.height * s - view.height;
        if (ox > 0) fx = clamp01(fx - (e.movementX * k) / ox);
        if (oy > 0) fy = clamp01(fy - (e.movementY * k) / oy);
        draw();
      };
      document.body.append(dlg); dlg.showModal(); setMode("fit");
    });
  }
  async function uploadBlob(blob, name) {
    const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(",")[1]); fr.readAsDataURL(blob); });
    const base = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
    return (await api("POST", "upload", { name: base + "-" + Date.now().toString(36) + ".webp", data })).path;
  }

  function loginView() {
    const email = h("input", { type: "email", id: "em", autocomplete: "username", required: true });
    const pw = h("input", { type: "password", id: "pw", autocomplete: "current-password", required: true });
    root.replaceChildren(h("form", {
      className: "box",
      onsubmit: async (e) => {
        e.preventDefault();
        try { await api("POST", "login", { email: email.value, password: pw.value }); say(""); await load(); } catch (x) { say(x.message, true); }
      },
    }, h("h1", {}, "Admin"), h("label", { htmlFor: "em" }, "Email", email), h("label", { htmlFor: "pw" }, "Password", pw), h("button", { className: "btn pri", type: "submit" }, "Sign in")));
    email.focus();
  }

  async function load() {
    try { const d = await api("GET", "content"); projects = d.projects; posts = d.posts; psha = d.sha || null; shell("projects"); }
    catch (x) { if (x.status === 401) { loginView(); say(""); } else { root.replaceChildren(h("p", { className: "lead" }, x.message)); say(x.message, true); } }
  }

  function shell(tab) {
    const tabs = h("nav", { className: "tabs" },
      ["projects", "blog"].map((t) => h("button", { className: "tab", "aria-pressed": String(t === tab), onclick: () => { syncAll(); shell(t); } }, t[0].toUpperCase() + t.slice(1))),
      h("button", { className: "tab", onclick: async () => { try { await api("POST", "logout"); loginView(); } catch (x) { say(x.message, true); } } }, "Sign out"));
    root.replaceChildren(tabs, tab === "projects" ? projectsView() : blogView());
  }

  const syncAll = () => projects.forEach((p) => p._sync && p._sync());
  const move = (i, d) => { syncAll(); const j = i + d; if (j < 0 || j >= projects.length) return; [projects[i], projects[j]] = [projects[j], projects[i]]; shell("projects"); dirty(); };

  function projectsView() {
    const items = projects.map((p, i) => {
      const f = {
        name: inp(p.name), url: inp(p.url, "url"), source: inp(p.source, "url"), image: inp(p.image), tags: inp((p.tags || []).join(", ")),
        desc: h("textarea", { rows: 3, value: p.desc || "" }),
        group: h("select", {}, [["site", "Website"], ["tool", "Web tool"], ["os", "Source code"]].map(([v, l]) => h("option", { value: v, selected: v === p.group }, l))),
        featured: h("input", { type: "checkbox", checked: !!p.featured }), bot: h("input", { type: "checkbox", checked: !!p.bot }), archived: h("input", { type: "checkbox", checked: !!p.archived }),
      };
      const up = h("input", { type: "file", accept: "image/*", onchange: async () => {
        if (!up.files[0]) return;
        try {
          const blob = await fitPicture(up.files[0]);
          if (!blob) { up.value = ""; return; }
          f.image.value = await uploadBlob(blob, up.files[0].name); say("Picture uploaded. Press Save all to keep it.");
        } catch (x) { say(x.message, true); }
      } });
      p._sync = () => Object.assign(p, {
        name: f.name.value, url: f.url.value, source: f.source.value, image: f.image.value, desc: f.desc.value,
        tags: f.tags.value.split(",").map((t) => t.trim()).filter(Boolean), group: f.group.value, featured: f.featured.checked, bot: f.bot.checked, archived: f.archived.checked, alt: p.alt || "",
      });
      return h("details", { className: "item" }, h("summary", {}, (p.name || "New project") + (p.featured ? "  (homepage)" : "")),
        field("Name", f.name), field("Live link", f.url), field("Source link (GitHub, optional)", f.source), field("Type", f.group),
        field("Description", f.desc), field("Tags (comma separated)", f.tags), field("Image path", f.image), field("Upload image", up),
        h("label", { className: "chk" }, f.featured, "Show on the homepage"), h("label", { className: "chk" }, f.bot, "This is a bot"), h("label", { className: "chk" }, f.archived, "Archived"),
        h("div", { className: "row" },
          h("button", { className: "btn", onclick: () => move(i, -1) }, "Move up"), h("button", { className: "btn", onclick: () => move(i, 1) }, "Move down"),
          h("button", { className: "btn", onclick: () => { if (confirm("Remove " + (p.name || "this project") + " from the list? Press Save all to publish.")) { syncAll(); projects.splice(i, 1); shell("projects"); dirty(); } } }, "Delete")));
    });
    const save = async () => {
      syncAll();
      try { const d = await api("PUT", "projects", { projects, sha: psha }); psha = d.sha || psha; say("Saved. The site updates in about a minute."); } catch (x) { say(x.message, true); }
    };
    return h("div", {}, items,
      h("div", { className: "row bar" },
        h("button", { className: "btn", onclick: () => { syncAll(); projects.push({ name: "", url: "https://", group: "site", desc: "", tags: [], source: "", featured: false, bot: false, archived: false, image: "" }); shell("projects"); dirty(); } }, "Add project"),
        h("button", { className: "btn pri", onclick: save }, "Save all")));
  }

  function blogView() {
    return h("div", {}, h("button", { className: "btn pri", onclick: () => editPost(null) }, "New post"),
      h("ul", { className: "list" }, posts.map((s) => h("li", {}, h("button", { className: "btn", onclick: () => editPost(s) }, s)))));
  }

  async function editPost(slug) {
    let p = { slug: "", sha: null, title: "", date: new Date().toISOString().slice(0, 10), summary: "", draft: true, body: "" };
    if (slug) { try { p = await api("GET", "post?slug=" + encodeURIComponent(slug)); } catch (x) { return say(x.message, true); } }
    let psha = p.sha || null;
    const f = { slug: inp(p.slug), title: inp(p.title), date: inp(p.date, "date"), summary: h("textarea", { rows: 2, value: p.summary }), body: h("textarea", { rows: 16, value: p.body }), draft: h("input", { type: "checkbox", checked: p.draft }) };
    if (slug) f.slug.readOnly = true;
    const up = h("input", { type: "file", accept: "image/*", onchange: async () => {
      if (!up.files[0]) return;
      try { f.body.value += `\n\n![describe the image](/${await upload(up.files[0])})\n`; say("Image added at the end. Change its description."); } catch (x) { say(x.message, true); }
    } });
    const save = async () => {
      try {
        const d = await api("PUT", "post", { slug: f.slug.value.trim(), sha: psha, title: f.title.value, date: f.date.value, summary: f.summary.value, draft: f.draft.checked, body: f.body.value });
        psha = d.sha || psha;
        posts = (await api("GET", "content")).posts;
        if (!slug) await editPost(f.slug.value.trim());
        say("Saved. The site updates in about a minute.");
      } catch (x) { say(x.message, true); }
    };
    const del = async () => {
      if (!confirm("Delete this post?")) return;
      try { await api("DELETE", "post?slug=" + encodeURIComponent(slug)); posts = posts.filter((s) => s !== slug); shell("blog"); say("Deleted."); } catch (x) { say(x.message, true); }
    };
    root.replaceChildren(h("div", { className: "box wide" }, h("h1", {}, slug ? "Edit post" : "New post"),
      field("Slug (the link: lowercase letters, numbers, dashes)", f.slug), field("Title", f.title), field("Date", f.date), field("Summary", f.summary),
      field("Text (Markdown)", f.body), field("Add an image", up), h("label", { className: "chk" }, f.draft, "Draft (hidden from the site)"),
      h("div", { className: "row" }, h("button", { className: "btn pri", onclick: save }, "Save"), slug ? h("button", { className: "btn", onclick: del }, "Delete") : "", h("button", { className: "btn", onclick: () => shell("blog") }, "Back"))));
  }

  load();
})();
