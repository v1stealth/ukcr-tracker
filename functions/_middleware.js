// Site on/off switch. When the flag "site:on" is "0", visitors get a maintenance page (HTTP 503).
// Optional values: "site:msg" (message), "site:until" (back-at time, ms) and "site:since" (when it went offline).
// Set them with /site off message:"Back at 6pm" minutes:30, or from the admin page.
import { maintenancePage } from "./_lib/maintenance.js";
import { publicView, overall, avg, stOf, scheduledOff } from "./_lib/shared.js";

let cache = { t: 0, on: true, msg: "", until: 0, since: 0, progress: null };
async function state(env) {
  if (!env.TRACKER) return { on: true };
  if (Date.now() - cache.t < 5000) return cache;
  try {
    let [v, m, u, s] = await Promise.all([env.TRACKER.get("site:on"), env.TRACKER.get("site:msg"), env.TRACKER.get("site:until"), env.TRACKER.get("site:since")]);
    const plan = v !== "0" ? await scheduledOff(env) : null; if (plan) { m = plan.msg; u = String(plan.to); s = String(plan.from); }
    const on = v !== "0" && !plan; let progress = null, accent = "#5b8cff", title = "";
    if (!on) { try { const d = JSON.parse(await env.TRACKER.get("data")), pv = publicView(d), W = pv.WEEKS, t = W.flatMap(w => w.tasks || []);   // a small progress snapshot to show while offline
      const cur = W.find(w => String(w.id) === String(pv.SITE.currentWeek)) || W[W.length - 1]; accent = pv.SITE.accent || accent;
      progress = { overall: overall(W), done: t.filter(x => stOf(x) === "done").length, total: t.length, title: cur ? cur.title : pv.SITE.title || "Progress" }; } catch {} }
    cache = { t: Date.now(), on, msg: m || "", until: +u || 0, since: +s || 0, progress, accent };
  } catch {}
  return cache;
}

export async function onRequest({ request, env, next }) {
  const s = await state(env);
  if (s.on) return next();
  const path = new URL(request.url).pathname;
  if (["/api/site", "/api/discord", "/api/health"].includes(path)) return next();
  if (path.startsWith("/api/")) return new Response("Site is offline", { status: 503 });
  const wait = s.until > Date.now() ? Math.max(60, Math.ceil((s.until - Date.now()) / 1000)) : 3600;
  return new Response(maintenancePage(s), { status: 503, headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "retry-after": String(wait) } });
}
