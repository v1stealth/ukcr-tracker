// GET: is the site on (plus the maintenance message and "back at" time)?
// POST {on:true|false, message?, until? (ms timestamp), minutes?} (admin password): turn it on/off.
import { checkAdmin, authMsg } from "../_lib/shared.js";

export async function onRequestGet({ env }) {
  const [v, m, u, s] = await Promise.all([env.TRACKER.get("site:on"), env.TRACKER.get("site:msg"), env.TRACKER.get("site:until"), env.TRACKER.get("site:since")]);
  return Response.json({ on: v !== "0", message: m || "", until: +u || 0, since: +s || 0, now: Date.now() }, { headers: { "cache-control": "no-store" } });
}
export async function onRequestPost({ request, env }) {
  const st = await checkAdmin(request, env);
  if (st !== 200) return new Response(authMsg(st), { status: st });
  const { on, message, until, minutes } = await request.json().catch(() => ({}));
  if (typeof on !== "boolean") return new Response("Bad data", { status: 400 });
  if (message != null && typeof message !== "string") return new Response("Bad data", { status: 400 });
  const now = Date.now(), msg = on ? "" : String(message || "").trim().slice(0, 200);
  let back = 0;
  if (!on) { if (+minutes > 0) back = now + Math.min(+minutes, 43200) * 60000; else if (+until > now) back = Math.min(+until, now + 30 * 864e5); }
  await env.TRACKER.put("site:on", on ? "1" : "0");
  if (msg) await env.TRACKER.put("site:msg", msg); else await env.TRACKER.delete("site:msg");
  if (back) await env.TRACKER.put("site:until", String(back)); else await env.TRACKER.delete("site:until");
  if (on) await env.TRACKER.delete("site:since"); else if (!(await env.TRACKER.get("site:since"))) await env.TRACKER.put("site:since", String(now));
  if (env.DISCORD_WEBHOOK) await fetch(env.DISCORD_WEBHOOK, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ content: on ? "✅ Site turned **ON** (admin panel)" : "🛑 Site turned **OFF** (admin panel)" + (msg ? `\nMessage: ${msg}` : "") + (back ? `\nBack at: <t:${Math.floor(back / 1000)}:f>` : ""), allowed_mentions: { parse: [] } }) }).catch(() => {});
  return Response.json({ on, message: msg, until: back });
}
