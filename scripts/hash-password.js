// Makes the ADMIN_PASS_HASH value for Cloudflare. The password is read from stdin
// so it never appears in shell history or in the process list.
// Usage: node scripts/hash-password.js   (or pipe a password into it)
const { webcrypto: c } = require("crypto");
const readline = require("readline");
const ITER = 100000; // Cloudflare Workers/Pages refuse PBKDF2 above 100000 iterations

async function readPassword() {
  if (!process.stdin.isTTY) {
    let s = "";
    for await (const chunk of process.stdin) s += chunk;
    return s.replace(/\r?\n$/, "");
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const s = await new Promise((r) => rl.question("New admin password (12+ characters): ", r));
  rl.close();
  return s;
}

(async () => {
  const pw = await readPassword();
  if (pw.length < 12) { console.error("Password must be at least 12 characters"); process.exit(1); }
  const salt = c.getRandomValues(new Uint8Array(16));
  const key = await c.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await c.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITER }, key, 256);
  const b64 = (u) => Buffer.from(u).toString("base64");
  console.log(`pbkdf2$${ITER}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
})();
