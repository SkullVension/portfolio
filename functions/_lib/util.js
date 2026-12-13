// Shared helpers for the admin API (Cloudflare Pages Functions).
const enc = new TextEncoder();

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });

export const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Length-independent comparison: always scan the longer string.
export const same = (a, b) => {
  const x = String(a ?? ""), y = String(b ?? ""), n = Math.max(x.length, y.length);
  let r = 0;
  for (let i = 0; i < n; i++) r |= (i < x.length ? x.charCodeAt(i) : 0) ^ (i < y.length ? y.charCodeAt(i) : 0);
  return r === 0;
};

// Login throttling: prefer a native rate-limit binding, then KV, then a
// mandatory per-isolate fixed-window limiter so there is never an unlimited path.
const WINDOW = 15 * 60 * 1000, LIMIT = 5, buckets = new Map();
const tooMany = () => Object.assign(new Error("Too many attempts. Try again in 15 minutes."), { status: 429 });
export async function loginGuard(request, env) {
  // CF-Connecting-IP can be forged on Vercel, so trust only the header the platform itself sets.
  const ip = (env.VERCEL
    ? request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim()
    : request.headers.get("CF-Connecting-IP")) || "unknown";
  if (env.LOGIN_RATE_LIMIT && typeof env.LOGIN_RATE_LIMIT.limit === "function") {
    const r = await env.LOGIN_RATE_LIMIT.limit({ key: ip });
    if (!r.success) throw tooMany();
    return { fail: async () => {}, clear: async () => {} };
  }
  if (env.LOGIN_KV) {
    const key = "fail:" + ip, read = async () => { const v = await env.LOGIN_KV.get(key); try { return v ? JSON.parse(v) : null; } catch { return null; } };
    const cur = await read();
    if (cur && cur.count >= LIMIT && cur.reset > Date.now()) throw tooMany();
    return {
      fail: async () => {
        const c = await read(), reset = c && c.reset > Date.now() ? c.reset : Date.now() + WINDOW;
        await env.LOGIN_KV.put(key, JSON.stringify({ count: c && c.reset > Date.now() ? c.count + 1 : 1, reset }), { expirationTtl: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) });
      },
      clear: async () => { await env.LOGIN_KV.delete(key); },
    };
  }
  const now = Date.now();
  if (buckets.size > 10000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  const cur = buckets.get(ip);
  if (cur && cur.reset > now && cur.count >= LIMIT) throw tooMany();
  return {
    fail: async () => {
      const c = buckets.get(ip), reset = c && c.reset > Date.now() ? c.reset : Date.now() + WINDOW;
      buckets.set(ip, { count: c && c.reset > Date.now() ? c.count + 1 : 1, reset });
    },
    clear: async () => { buckets.delete(ip); },
  };
}

async function hmac(secret, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

export async function makeSession(env, hours = 8) {
  const sid = b64u(crypto.getRandomValues(new Uint8Array(16)));
  const body = b64u(enc.encode(JSON.stringify({ exp: Date.now() + hours * 3600e3, sid })));
  return body + "." + (await hmac(env.SESSION_SECRET, body));
}

export async function readSession(request, env) {
  const m = (request.headers.get("Cookie") || "").match(/(?:^|; )sv_session=([^;]+)/);
  if (!m || String(env.SESSION_SECRET || "").length < 32) return false;
  const [body, sig] = m[1].split(".");
  if (!body || !sig || !(await same(sig, await hmac(env.SESSION_SECRET, body)))) return false;
  try {
    const s = JSON.parse(new TextDecoder().decode(unb64u(body)));
    if (!(s.exp > Date.now())) return false;
    if (env.SESSION_KV && s.sid && (await env.SESSION_KV.get("rev:" + s.sid))) return false;
    return true;
  } catch { return false; }
}

export async function revokeSession(request, env) {
  if (!env.SESSION_KV) return;
  const m = (request.headers.get("Cookie") || "").match(/(?:^|; )sv_session=([^;]+)/);
  if (!m || !env.SESSION_SECRET) return;
  const [body, sig] = m[1].split(".");
  if (!body || !sig || !(await same(sig, await hmac(env.SESSION_SECRET, body)))) return;
  try {
    const s = JSON.parse(new TextDecoder().decode(unb64u(body)));
    if (s.sid) await env.SESSION_KV.put("rev:" + s.sid, "1", { expirationTtl: Math.max(1, Math.ceil((s.exp - Date.now()) / 1000)) });
  } catch {}
}

// stored format: pbkdf2$100000$<saltBase64>$<hashBase64> (made by scripts/hash-password.js)
export async function checkPassword(password, stored) {
  const [kind, iter, salt, hash] = String(stored || "").split("$");
  const n = Number(iter);
  // Cloudflare rejects PBKDF2 above 100000 iterations, so require exactly that.
  if (kind !== "pbkdf2" || !salt || !hash || n !== 100000) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: n }, key, 256);
  return same(btoa(String.fromCharCode(...new Uint8Array(bits))), hash);
}
