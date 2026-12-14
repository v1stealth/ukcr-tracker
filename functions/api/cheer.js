// Reactions ("cheers") on weeks. No accounts and no tracking: a hashed, short-lived key limits spam.
//   GET  /api/cheer              -> { "5": { clap: 3, fire: 1 }, ... }
//   POST /api/cheer {w, e}       -> adds one reaction (e = clap | fire | heart | party)
import { hid, isLive } from "../_lib/shared.js";
const EMO = ["clap", "fire", "heart", "party"];
const CKEY = () => new Request("https://cache.local/api/cheer");
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function onRequestGet({ env, waitUntil }) {
  try { const c = await caches.default.match(CKEY()); if (c) return new Response(await c.text(), { headers: { "content-type": "application/json", "cache-control": "no-store" } }); } catch {}
  let v = "{}"; try { v = (await env.TRACKER.get("cheers")) || "{}"; } catch {}
  try { waitUntil(caches.default.put(CKEY(), new Response(v, { headers: { "cache-control": "s-maxage=20" } }))); } catch {}
  return new Response(v, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return new Response("Forbidden", { status: 403 });
  let b; try { b = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
  const w = String(b && b.w || "").replace(/[^0-9a-z_-]/gi, "").slice(0, 20), e = b && b.e;
  if (!w || !EMO.includes(e)) return new Response("Bad request", { status: 400 });
  let d = null; try { d = JSON.parse(await env.TRACKER.get("data")); } catch {}
  if (!d || !(d.WEEKS || []).some(x => String(x.id) === w && isLive(x))) return new Response("No such week", { status: 404 });
  if (d.SITE && d.SITE.cheersOff) return new Response("Cheers are turned off.", { status: 403 });
  const h = await hid(request, env, "cheer");
  try {
    if (await env.TRACKER.get(`rl:ch:${h}`)) return new Response("Slow down: try again in a minute.", { status: 429 });
    if (await env.TRACKER.get(`rl:cw:${h}:${w}:${e}`)) return new Response("You already sent that one. Thank you!", { status: 429 });
    await env.TRACKER.put(`rl:ch:${h}`, "1", { expirationTtl: 60 });
    await env.TRACKER.put(`rl:cw:${h}:${w}:${e}`, "1", { expirationTtl: 3600 });
  } catch {}
  let all = {}; try { all = JSON.parse(await env.TRACKER.get("cheers")) || {}; } catch {}
  (all[w] = all[w] || {})[e] = (all[w][e] || 0) + 1;
  try { await env.TRACKER.put("cheers", JSON.stringify(all)); await caches.default.delete(CKEY()); } catch { return new Response("Couldn't save", { status: 500 }); }
  return J(all[w]);
}
