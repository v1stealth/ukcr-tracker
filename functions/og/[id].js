// "/og/5.png" : generated share image for week 5 ("/og/home.png" for the whole site).
import { publicView, avg, overall, stOf, siteOrigin } from "../_lib/shared.js";
import { card } from "../_lib/png.js";

const ago = t => { const m = Math.round((Date.now() - t) / 60000), h = Math.round(m / 60), d = Math.round(h / 24); return m < 2 ? "just now" : m < 60 ? m + " min ago" : h < 48 ? h + " h ago" : d + " days ago"; };
export async function onRequestGet({ request, env, params, waitUntil }) {
  const id = String(params.id || "").replace(/\.png$/i, "");
  const cache = caches.default, key = new Request(new URL(request.url).toString());
  try { const c = await cache.match(key); if (c) return c; } catch {}
  let pv = null; try { const raw = await env.TRACKER.get("data"); pv = raw ? publicView(JSON.parse(raw)) : null; } catch {}
  const S = (pv && pv.SITE) || {}, host = new URL(siteOrigin(env, request)).host;
  let args;
  const w = pv && id !== "home" ? pv.WEEKS.find(x => String(x.id) === id) : null;
  if (w) { const done = (w.tasks || []).filter(t => stOf(t) === "done").length;
    args = { kicker: S.title || "Tracker", title: w.title, pct: avg(w), line: `${done}/${(w.tasks || []).length} tasks done${w.updated ? " · updated " + ago(w.updated) : ""}`, accent: S.accent, site: host }; }
  else { const W = pv ? pv.WEEKS : [], t = W.flatMap(x => x.tasks || []);
    args = { kicker: "Progress tracker", title: S.title || "Tracker", pct: overall(W), line: `${t.filter(x => stOf(x) === "done").length}/${t.length} tasks done across ${W.length} weeks`, accent: S.accent, site: host }; }
  const png = await card(args);
  const res = new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=600, s-maxage=600" } });
  try { waitUntil(cache.put(key, res.clone())); } catch {}
  return res;
}
