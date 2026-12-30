// Admin API: login, session, and content edits that commit to GitHub.
// Only content/projects.json, content/blog/*.md and assets/img/uploads/* can be written.
import { json, makeSession, readSession, revokeSession, checkPassword, same, loginGuard } from "../_lib/util.js";
import { ghText, ghList, ghPut, ghDelete, ghRepoCheck, toB64 } from "../_lib/github.js";

const te = new TextEncoder();
const bad = (m) => Object.assign(new Error(m), { status: 400 });
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const text = (v, max) => { const s = str(v, max); if (/[<>\u0000-\u001f]/.test(s)) throw bad("Text cannot contain HTML tags or control characters"); return s; };
const https = (v, max, host) => {
  const s = str(v, max); let u;
  try { u = new URL(s); } catch { throw bad("Invalid link"); }
  if (u.protocol !== "https:" || u.username || u.password || (host && u.hostname !== host)) throw bad("Link must use https" + (host ? " and point to " + host : ""));
  return s;
};
const validDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = Date.parse(d + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d;
};
const readBody = async (request) => {
  let b;
  try { b = await request.json(); } catch { throw bad("Bad request"); }
  if (!b || typeof b !== "object" || Array.isArray(b)) throw bad("Bad request");
  return b;
};
const cookie = (v, age) => `sv_session=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

function cleanProjects(list) {
  if (!Array.isArray(list) || list.length > 100) throw bad("Invalid project list");
  return list.map((p) => {
    if (!p || typeof p !== "object") throw bad("Invalid project entry");
    const name = text(p.name, 80), url = https(p.url, 300), source = p.source ? https(p.source, 300, "github.com") : "", image = str(p.image, 200);
    if (!name) throw bad("Each project needs a name");
    if (!["site", "tool", "os"].includes(p.group)) throw bad("Invalid type for " + name);
    if (image && (!/^assets\/img\/[\w./-]+$/.test(image) || image.includes(".."))) throw bad("Invalid image path for " + name);
    const tags = (Array.isArray(p.tags) ? p.tags : []).map((t) => text(t, 30)).filter(Boolean).slice(0, 6);
    return { name, url, group: p.group, desc: text(p.desc, 400), tags, source, featured: !!p.featured, bot: !!p.bot, archived: !!p.archived, image, alt: text(p.alt || "", 300) };
  });
}
const line = (v) => String(v).replace(/[\r\n]+/g, " ").trim();
function composePost(p) {
  const title = text(p.title, 120), summary = text(p.summary, 300), date = str(p.date, 10);
  if (!title || !validDate(date)) throw bad("A post needs a title and a valid date");
  const body = typeof p.body === "string" ? p.body.slice(0, 100000).trim() : "";
  return `---\ntitle: ${line(title)}\ndate: ${date}\nsummary: ${line(summary)}\n${p.draft ? "draft: true\n" : ""}---\n${body}\n`;
}
function parsePost(slug, t, sha) {
  const m = t.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/), d = {};
  if (m) m[1].split("\n").forEach((l) => { const i = l.indexOf(":"); if (i > 0) d[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  return { slug, sha: sha || null, title: d.title || slug, date: d.date || "", summary: d.summary || "", draft: d.draft === "true", body: m ? m[2].trim() : t };
}

async function login(request, env) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASS_HASH || String(env.SESSION_SECRET || "").length < 32) return json({ error: "Login is not configured (SESSION_SECRET must be at least 32 characters)" }, 500);
  const guard = await loginGuard(request, env);
  if (Number(request.headers.get("content-length") || 0) > 4096) return json({ error: "Bad request" }, 400);
  const b = await readBody(request);
  const email = String(b.email || "").trim().toLowerCase(), pw = String(b.password || "");
  if (email.length > 254 || pw.length > 256) return json({ error: "Bad request" }, 400);
  const okEmail = await same(email, env.ADMIN_EMAIL.trim().toLowerCase());
  let okPass;
  try { okPass = await checkPassword(pw, env.ADMIN_PASS_HASH); }
  catch (e) { console.error("password check failed:", e && e.message); return json({ error: "Password check failed on the server. Regenerate ADMIN_PASS_HASH with scripts/hash-password.js (100000 iterations)." }, 500); }
  if (!(okEmail && okPass)) {
    await guard.fail();
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: "Wrong email or password" }, 401);
  }
  await guard.clear();
  return json({ ok: true }, 200, { "Set-Cookie": cookie(await makeSession(env), 8 * 3600) });
}

export async function onRequest({ request, env: rawEnv, params }) {
  // Pasted variables often carry a trailing space or newline, which breaks GitHub URLs and tokens.
  const env = { ...rawEnv };
  for (const k of ["GITHUB_TOKEN", "GITHUB_REPO", "GITHUB_BRANCH", "ADMIN_EMAIL", "ADMIN_PASS_HASH"]) if (typeof env[k] === "string") env[k] = env[k].trim();
  const url = new URL(request.url), method = request.method, route = [].concat(params.path || []).join("/");
  try {
    if (method !== "GET" && request.headers.get("Origin") !== url.origin) return json({ error: "Bad origin" }, 403);
    if (route === "login" && method === "POST") return await login(request, env);
    if (route === "logout" && method === "POST") { await revokeSession(request, env); return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) }); }
    if (!(await readSession(request, env))) return json({ error: "Not signed in" }, 401);
    if (route === "me") return json({ ok: true });
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ error: "GITHUB_TOKEN and GITHUB_REPO are not set in Cloudflare" }, 500);

    if (route === "content" && method === "GET") {
      const pj = await ghText(env, "content/projects.json");
      if (!pj) await ghRepoCheck(env);
      const files = (await ghList(env, "content/blog")).filter((f) => f.name.endsWith(".md"));
      return json({ projects: pj ? JSON.parse(pj.text).projects : [], sha: pj ? pj.sha : null, posts: files.map((f) => f.name.slice(0, -3)) });
    }
    if (route === "projects" && method === "PUT") {
      const body = await readBody(request);
      const list = cleanProjects(body.projects);
      // Refuse to overwrite a list the admin did not load: stops a stale or empty page from wiping the file.
      const cur = await ghText(env, "content/projects.json");
      if ((body.sha || null) !== (cur ? cur.sha : null)) return json({ error: "The projects on GitHub changed, or they never loaded here. Reload the admin page and try again. Nothing was saved." }, 409);
      const saved = await ghPut(env, "content/projects.json", toB64(te.encode(JSON.stringify({ projects: list }, null, 2) + "\n")), "Admin: update projects");
      return json({ ok: true, sha: saved && saved.content ? saved.content.sha : null });
    }
    if (route === "post") {
      if (method === "GET" || method === "DELETE") {
        const slug = url.searchParams.get("slug") || "";
        if (!SLUG.test(slug)) return json({ error: "Invalid slug" }, 400);
        if (method === "DELETE") { await ghDelete(env, `content/blog/${slug}.md`, "Admin: delete post " + slug); return json({ ok: true }); }
        const f = await ghText(env, `content/blog/${slug}.md`);
        return f ? json(parsePost(slug, f.text, f.sha)) : json({ error: "Not found" }, 404);
      }
      if (method === "PUT") {
        const b = await readBody(request), slug = str(b.slug, 80);
        if (!SLUG.test(slug)) return json({ error: "Slug: lowercase letters, numbers and dashes only" }, 400);
        const cur = await ghText(env, `content/blog/${slug}.md`);
        if ((b.sha || null) !== (cur ? cur.sha : null)) return json({ error: "The post on GitHub changed, or a post with this slug already exists. Reload and try again. Nothing was saved." }, 409);
        const saved = await ghPut(env, `content/blog/${slug}.md`, toB64(te.encode(composePost(b))), "Admin: save post " + slug);
        return json({ ok: true, sha: saved && saved.content ? saved.content.sha : null });
      }
    }
    if (route === "upload" && method === "POST") {
      const b = await readBody(request);
      const name = str(b.name, 80).toLowerCase().replace(/[^a-z0-9._-]/g, "-").replace(/^\.+/, "") || "image", data = String(b.data || "");
      const ext = (name.match(/\.(png|jpe?g|webp|gif)$/) || [])[1];
      if (!ext) throw bad("Only png, jpg, webp or gif images");
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 !== 0 || data.length > 5600000) throw bad("Image is too large (max 4 MB)");
      let u8;
      try { u8 = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)); } catch { throw bad("Invalid image data"); }
      if (!u8.length || u8.length > 4 * 1024 * 1024) throw bad("Image is too large (max 4 MB)");
      const sig = (a) => u8.length >= a.length && a.every((v, i) => u8[i] === v);
      const ok = ext === "png" ? sig([137, 80, 78, 71, 13, 10, 26, 10])
        : (ext === "jpg" || ext === "jpeg") ? sig([255, 216, 255])
        : ext === "gif" ? sig([71, 73, 70, 56])
        : sig([82, 73, 70, 70]) && u8.length >= 12 && String.fromCharCode(...u8.slice(8, 12)) === "WEBP";
      if (!ok) throw bad("File contents do not match the image type");
      await ghPut(env, `assets/img/uploads/${name}`, toB64(u8), "Admin: upload " + name);
      return json({ ok: true, path: `assets/img/uploads/${name}` });
    }
    return json({ error: "Not found" }, 404);
  } catch (e) {
    if (e.status && e.status < 500) return json({ error: e.message || "Bad request" }, e.status);
    if (e.gh) return json({ error: e.message }, 502);
    console.error("Admin API error", e);
    return json({ error: "Server error" }, 500);
  }
}
