import { logAdmin } from "../_lib/session.js";
import { CK, publicView, checkAdmin, authMsg, hook, getHist, saveData, sendBackup, runTick, siteOrigin, summaryPayload, announce } from "../_lib/shared.js";

// Public GET: visitors only get LIVE weeks (no drafts, nothing scheduled for later). Cached ~5s at the edge.
export async function onRequestGet({ request, env, waitUntil }) {
  const h = { "content-type": "application/json", "cache-control": "no-store" };
  try { const c = await caches.default.match(CK()); if (c) return new Response(await c.text(), { headers: h }); } catch {}
  let v = "null";
  try { const raw = await env.TRACKER.get("data"); if (raw) v = JSON.stringify(publicView(JSON.parse(raw))); }
  catch { return new Response("Storage error", { status: 500 }); }
  try { waitUntil(caches.default.put(CK(), new Response(v, { headers: { "cache-control": "s-maxage=5" } }))); } catch {}
  try { waitUntil(runTick(env, siteOrigin(env, request))); } catch {}   // publishes scheduled weeks / weekly summary when due
  return new Response(v, { headers: h });
}

// Admin POST (password in the x-admin-password header). One endpoint, several actions.
export async function onRequestPost({ request, env, waitUntil }) {
  const st = await checkAdmin(request, env, { alert: true });
  if (st !== 200) return new Response(authMsg(st), { status: st });
  let body; try { body = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
  if (!body || typeof body !== "object") return new Response("Bad request", { status: 400 });
  const origin = siteOrigin(env, request), nostore = { "cache-control": "no-store" };
  if (body.check) { await hook(env, `🔑 Admin logged in`); return new Response("ok"); }
  if (body.full) return new Response((await env.TRACKER.get("data")) || "null", { headers: { "content-type": "application/json", ...nostore } });   // admin sees drafts too
  const H = async () => getHist(env);
  if (body.history) return Response.json((await H()).map(x => ({ t: x.t, weeks: ((x.d && x.d.WEEKS) || []).length })), { headers: nostore });
  if (body.version != null) { const x = (await H())[+body.version]; return x ? Response.json(x.d, { headers: nostore }) : new Response("No such version", { status: 404 }); }
  if (body.backup) {
    if (!env.DISCORD_WEBHOOK) return new Response("DISCORD_WEBHOOK isn't set in Cloudflare.", { status: 400 });
    let cur = null; try { cur = JSON.parse(await env.TRACKER.get("data")); } catch {}
    if (!cur) return new Response("Nothing saved yet to back up.", { status: 404 });
    return (await sendBackup(env, cur, "manual")) ? new Response("ok") : new Response("Discord rejected the backup.", { status: 502 });
  }
  if (body.summary) {   // "Send weekly summary now"
    if (!env.DISCORD_ANNOUNCE_WEBHOOK && !env.DISCORD_WEBHOOK) return new Response("Set DISCORD_WEBHOOK (or DISCORD_ANNOUNCE_WEBHOOK) in Cloudflare first.", { status: 400 });
    let cur = null; try { cur = JSON.parse(await env.TRACKER.get("data")); } catch {}
    if (!cur) return new Response("Nothing saved yet.", { status: 404 });
    await announce(env, summaryPayload(cur, origin)); return new Response("ok");
  }
  if (JSON.stringify(body).length > 2_000_000) return new Response("Too much data (over 2 MB).", { status: 413 });
  let prev = null; try { prev = JSON.parse(await env.TRACKER.get("data")); } catch {}
  const out = await saveData(env, prev, body, { waitUntil, origin });
  if (!out) return new Response("Bad data", { status: 400 });
  await logAdmin(env, request, "Published changes");
  return Response.json(out, { headers: nostore });
}
