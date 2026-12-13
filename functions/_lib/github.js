// Minimal GitHub contents API client. The token never leaves the server.
const API = "https://api.github.com";
const hdr = (env) => ({ Authorization: "Bearer " + env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "skullvension-admin", "X-GitHub-Api-Version": "2022-11-28" });
const ref = (env) => env.GITHUB_BRANCH ? "?ref=" + encodeURIComponent(env.GITHUB_BRANCH) : "";
const withBranch = (env, body) => (env.GITHUB_BRANCH ? { ...body, branch: env.GITHUB_BRANCH } : body);
const url = (env, p) => `${API}/repos/${env.GITHUB_REPO}/contents/${p.split("/").map(encodeURIComponent).join("/")}`;
const fromB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), (c) => c.charCodeAt(0)));

export const toB64 = (u8) => {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};

async function ghErr(r) {
  let m = "";
  try { m = (await r.json()).message || ""; } catch {}
  const hint = r.status === 404 ? " (check GITHUB_REPO, and that the token has Contents access to that repo)" : r.status === 401 || r.status === 403 ? " (check the token: Contents must be Read and write, and it must not be expired)" : "";
  const e = new Error("GitHub error " + r.status + (m ? ": " + m : "") + hint);
  e.gh = true;
  return e;
}
// Throws a clear error when the token cannot see the repo at all (GitHub answers 404 for that).
export async function ghRepoCheck(env) {
  const r = await fetch(`${API}/repos/${env.GITHUB_REPO}`, { headers: hdr(env) });
  if (!r.ok) throw await ghErr(r);
}

async function get(env, path) {
  const r = await fetch(`${url(env, path)}${ref(env)}`, { headers: hdr(env) });
  if (r.status === 404) return null;
  if (!r.ok) throw await ghErr(r);
  return r.json();
}
export async function ghText(env, path) { const f = await get(env, path); return f && !Array.isArray(f) ? { text: fromB64(f.content), sha: f.sha } : null; }
export async function ghList(env, dir) { const f = await get(env, dir); return Array.isArray(f) ? f : []; }
export async function ghPut(env, path, base64, message) {
  const cur = await get(env, path);
  const r = await fetch(url(env, path), { method: "PUT", headers: hdr(env), body: JSON.stringify(withBranch(env, { message, content: base64, ...(cur && cur.sha ? { sha: cur.sha } : {}) })) });
  if (!r.ok) throw await ghErr(r);
  return r.json();
}
export async function ghDelete(env, path, message) {
  const cur = await get(env, path);
  if (!cur) return;
  const r = await fetch(url(env, path), { method: "DELETE", headers: hdr(env), body: JSON.stringify(withBranch(env, { message, sha: cur.sha })) });
  if (!r.ok) throw await ghErr(r);
}
