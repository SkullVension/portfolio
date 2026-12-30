// Static generator: content/ -> data files and pages. No dependencies.
// Usage: node scripts/build.js   (Cloudflare Pages build command: npm run build)
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, t) => { const f = path.join(root, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const norm = (t) => String(t).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
const validDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = Date.parse(d + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d;
};
const MAIL = "skullvension@proton.me";
const GL = { site: "Website", tool: "Web tool", os: "Source code" };

// ---------- Markdown ----------
const inl = (s) => {
  const tok = [];
  const hold = (h) => { tok.push(h); return "\uE000" + (tok.length - 1) + "\uE001"; };
  let t = String(s).replace(/`([^`]+)`/g, (_, c) => hold("<code>" + esc(c) + "</code>"));
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(((?:https:\/\/|\/(?!\/))[^)\s]*)\)/g, (_, alt, u) => hold('<img src="' + u + '" alt="' + alt + '" loading="lazy">'));
  t = t.replace(/\[([^\]]+)\]\(((?:https:\/\/|\/(?!\/)|#|mailto:)[^)\s]*)\)/g, (_, label, u) => hold('<a href="' + u + '" rel="noopener noreferrer">' + label + '</a>'));
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return t.replace(/\uE000(\d+)\uE001/g, (_, i) => tok[+i]);
};
function md(src) {
  let o = "", p = [], ul = [], code = null;
  const fp = () => { if (p.length) { o += "<p>" + inl(p.join(" ")) + "</p>\n"; p = []; } };
  const fu = () => { if (ul.length) { o += "<ul>" + ul.map((x) => "<li>" + inl(x) + "</li>").join("") + "</ul>\n"; ul = []; } };
  for (const l of norm(src).split("\n")) {
    if (code) { if (l.startsWith("```")) { o += "<pre><code>" + esc(code.join("\n")) + "</code></pre>\n"; code = null; } else code.push(l); continue; }
    if (l.startsWith("```")) { fp(); fu(); code = []; continue; }
    let m;
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) { fp(); fu(); const n = m[1].length + 1; o += `<h${n}>${inl(m[2])}</h${n}>\n`; }
    else if ((m = l.match(/^[-*]\s+(.*)/))) { fp(); ul.push(m[1]); }
    else if (!l.trim()) { fp(); fu(); }
    else { fu(); p.push(l); }
  }
  fp(); fu();
  return o;
}
function front(t) {
  const s = norm(t), m = s.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/), d = {};
  if (!m) return { d, body: s };
  m[1].split("\n").forEach((l) => { const i = l.indexOf(":"); if (i > 0) d[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, ""); });
  return { d, body: m[2] };
}
const nice = (d) => validDate(d) ? new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "Date TBD";

// Keep the no-JS mailto fallbacks in index.html in sync with MAIL.
const hp = path.join(root, "index.html"), html = fs.readFileSync(hp, "utf8");
const nextHtml = html.replace(/mailto:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "mailto:" + MAIL);
if (nextHtml !== html) fs.writeFileSync(hp, nextHtml);

// ---------- Page shell ----------
const SITE = (process.env.SITE_URL || "https://skullvension.pages.dev").replace(/\/+$/, ""); // set SITE_URL at build time to match the deployment
// Keep canonical/OG/RSS URLs in index.html and 404.html, and the robots.txt sitemap, in sync with SITE.
for (const f of ["index.html", "404.html"]) {
  const fp = path.join(root, f);
  if (!fs.existsSync(fp)) continue;
  const s = fs.readFileSync(fp, "utf8");
  const n = s.replace(/https:\/\/skullvension\.pages\.dev/g, SITE);
  if (n !== s) fs.writeFileSync(fp, n);
}
const rb = path.join(root, "robots.txt"), rs = fs.readFileSync(rb, "utf8");
const rn = rs.replace(/^Sitemap:.*$/m, `Sitemap: ${SITE}/sitemap.xml`);
if (rn !== rs) fs.writeFileSync(rb, rn);
const CSS = ["base/base.css", "components/buttons.css", "components/cards.css", "components/tags.css", "pages/content.css"];
const page = ({ title, desc, body, script, path: pth }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | SkullVension</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)} | SkullVension">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="SkullVension">
<meta property="og:type" content="website">
${pth ? `<link rel="canonical" href="${SITE}${pth}">\n<meta property="og:url" content="${SITE}${pth}">\n` : ""}<link rel="alternate" type="application/rss+xml" title="SkullVension blog" href="${SITE}/rss.xml">
<meta property="og:image" content="${SITE}/assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="SKULL VENSION. Full stack developer.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#09070c">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Manrope:wght@400;600;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
${CSS.map((c) => `<link rel="stylesheet" href="/css/${c}">`).join("\n")}
</head>
<body>
<header class="ph"><a class="btn" href="/">&larr; SkullVension</a><nav aria-label="Pages"><a href="/projects/">Projects</a><a href="/blog/">Blog</a></nav></header>
<main class="pm">
${body}
</main>
<footer class="pf">SkullVension</footer>
${script ? `<script src="${script}" defer></script>` : ""}
</body>
</html>
`;

// ---------- Projects ----------
const allPr = JSON.parse(read("content/projects.json")).projects;
const pr = allPr.filter((p) => !p.archived);
const archived = allPr.filter((p) => p.archived);
const BOTS = pr.filter((p) => p.bot).map((p) => p.name);
const FEATURED = pr.filter((p) => p.featured).map((p) => p.name);
const SRC = {};
pr.forEach((p) => { if (p.source) SRC[p.name] = p.source; });
write("js/data/projects.js", "/* GENERATED by scripts/build.js from content/projects.json. Edit the content file, not this one. */\nwindow.SITE_DATA=" +
  JSON.stringify({ GL, P: pr.map((p) => [p.name, p.url, p.group, p.desc, p.tags, p.image || "", p.alt || ""]), SRC, BOTS, FEATURED, MAIL }, null, 1) + ";\n");

const pcard = (p) => {
  const tags = p.tags.concat(p.source ? ["Public code"] : []).map((t) => `<span>${esc(t)}</span>`).join("");
  return `<div class="card" data-g="${p.group}"${p.source ? ' data-os="1"' : ""}${p.bot ? ' data-bot="1"' : ""}>` +
    `<div class="thumb${p.image ? " has" : ""}"${p.image ? "" : ' aria-hidden="true"'}>${p.image ? `<img src="/${esc(p.image)}" alt="${esc(p.alt || "")}" width="1200" height="675" loading="lazy">` : "image soon"}</div>` +
    `<a class="cl" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(p.name)} (opens in a new tab)"><span class="gl">${GL[p.group]}</span><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p></a>` +
    `<span class="tg">${tags}</span>` +
    (p.source ? `<a class="src" href="${esc(p.source)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(p.name)} source code on GitHub (opens in a new tab)">Source on GitHub &#8599;</a>` : "") + `</div>`;
};
const cnt = { all: pr.length, site: pr.filter((p) => p.group === "site").length, tool: pr.filter((p) => p.group === "tool").length, os: pr.filter((p) => p.source).length, bot: BOTS.length };
const FL = [["all", "All"], ["site", "Websites"], ["tool", "Tools"], ["os", "Source Code"], ["bot", "Bots"]];
write("projects/index.html", page({
  path: "/projects/", title: "Projects", desc: "Websites, web tools, source code and Discord bots by SkullVension.",
  script: "/js/pages/projects.js",
  body: `<h1>Projects</h1>\n<p class="lead">Websites, tools, source code and bots.</p>\n<div class="fl" id="flt" role="group" aria-label="Filter projects">${FL.map(([k, l], i) => `<button data-f="${k}" aria-pressed="${i === 0}">${l} (${cnt[k]})</button>`).join("")}</div>\n<div class="cg-p" id="pgrid">\n${pr.map(pcard).join("\n")}\n</div>${archived.length ? `\n<details class="arch"><summary>Archive (${archived.length})</summary>\n<div class="cg-p">\n${archived.map(pcard).join("\n")}\n</div></details>` : ""}`,
}));

// ---------- Blog ----------
const dir = path.join(root, "content/blog");
const posts = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
  const { d, body } = front(fs.readFileSync(path.join(dir, f), "utf8"));
  return { slug: f.slice(0, -3), title: d.title || f.slice(0, -3), date: d.date || "", summary: d.summary || "", draft: /^true$/i.test(d.draft || ""), html: md(body) };
}).filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
const blogRoot = path.join(root, "blog");
fs.mkdirSync(blogRoot, { recursive: true });
const MARK = "<!-- GENERATED by scripts/build.js -->";
fs.readdirSync(blogRoot, { withFileTypes: true }).forEach((e) => {
  if (!e.isDirectory()) return;
  const f = path.join(blogRoot, e.name, "index.html");
  if (fs.existsSync(f) && fs.readFileSync(f, "utf8").includes(MARK)) fs.rmSync(path.join(blogRoot, e.name), { recursive: true, force: true });
});
fs.rmSync(path.join(blogRoot, "index.html"), { force: true });
const bcard = (p) => `<a class="card" href="/blog/${p.slug}/"><span class="gl">${nice(p.date)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`;
write("blog/index.html", page({
  path: "/blog/", title: "Blog", desc: "Posts by SkullVension.",
  body: `${MARK}\n<h1>Blog</h1>\n<p class="lead">Notes and write-ups.</p>\n<div class="cg-p">\n${posts.length ? posts.map(bcard).join("\n") : "<p class=\"lead\">No posts yet.</p>"}\n</div>`,
}));
posts.forEach((p) => write(`blog/${p.slug}/index.html`, page({
  path: `/blog/${p.slug}/`, title: p.title, desc: p.summary,
  body: `${MARK}\n<article class="post"><p class="meta">${nice(p.date)}</p><h1>${esc(p.title)}</h1><div class="prose">\n${p.html}</div><p class="back"><a class="btn" href="/blog/">&larr; All posts</a></p></article>`,
})));
write("js/data/blog.js", "/* GENERATED by scripts/build.js from content/blog. */\nwindow.BLOG=" +
  JSON.stringify(posts.map((p) => ({ slug: p.slug, title: p.title, summary: p.summary, date: nice(p.date) })), null, 1) + ";\n");
// ---------- Sitemap ----------
const urls = [["/", ""], ["/projects/", ""], ["/blog/", ""]].concat(posts.map((p) => [`/blog/${p.slug}/`, /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : ""]));
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `  <url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);
// ---------- RSS feed ----------
const rssDate = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + "T00:00:00Z").toUTCString() : "");
write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n  <title>SkullVension blog</title>\n  <link>${SITE}/blog/</link>\n  <description>Posts by SkullVension.</description>\n  <language>en</language>\n  <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>\n${posts.map((p) => `  <item>\n    <title>${esc(p.title)}</title>\n    <link>${SITE}/blog/${p.slug}/</link>\n    <guid isPermaLink="true">${SITE}/blog/${p.slug}/</guid>\n${rssDate(p.date) ? `    <pubDate>${rssDate(p.date)}</pubDate>\n` : ""}    <description>${esc(p.summary)}</description>\n  </item>`).join("\n")}\n</channel>\n</rss>\n`);
console.log(`Built ${pr.length} projects (${FEATURED.length} featured, ${archived.length} archived) and ${posts.length} post(s)`);
