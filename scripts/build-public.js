// Copies only public files into dist/ so Vercel never serves backend sources.
// Usage: node scripts/build-public.js   (runs as part of npm run build)
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "dist");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
["_headers", "index.html", "404.html", "robots.txt", "sitemap.xml", "rss.xml"].forEach((f) => fs.copyFileSync(path.join(root, f), path.join(out, f)));
if (fs.existsSync(path.join(root, "_routes.json"))) fs.copyFileSync(path.join(root, "_routes.json"), path.join(out, "_routes.json"));
["admin", "assets", "blog", "css", "js", "projects"].forEach((d) => fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true }));
console.log("Copied public files to dist/");

// Draft posts must never be served: remove them from the published copy.
const bd = path.join(out, "content", "blog");
if (fs.existsSync(bd)) fs.readdirSync(bd).filter((f) => f.endsWith(".md")).forEach((f) => {
  const m = fs.readFileSync(path.join(bd, f), "utf8").replace(/\r\n?/g, "\n").match(/^---\n([\s\S]*?)\n---/);
  if (m && /^draft:\s*true\s*$/im.test(m[1])) fs.rmSync(path.join(bd, f));
});
