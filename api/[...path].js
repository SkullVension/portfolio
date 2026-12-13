// Vercel adapter: runs the same admin API as the Cloudflare Pages Function in functions/api.
import { onRequest } from "../functions/api/[[path]].js";

export const config = { runtime: "edge" };

export default function handler(request) {
  const path = new URL(request.url).pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  return onRequest({ request, env: process.env, params: { path } });
}
