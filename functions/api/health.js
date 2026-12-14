// /api/health: "ok" only when storage and the admin password are configured. UptimeRobot checks this too,
// and that regular ping is what triggers scheduled publishing and the weekly summary (no cron job needed).
import { runTick, siteOrigin, scheduledOff } from "../_lib/shared.js";
export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.TRACKER) return new Response("PROBLEM: the TRACKER KV binding is missing", { status: 500 });
  if (!env.ADMIN_PASSWORD) return new Response("PROBLEM: the ADMIN_PASSWORD variable is missing", { status: 500 });
  try { await env.TRACKER.get("data"); } catch { return new Response("PROBLEM: storage error", { status: 500 }); }
  try { waitUntil(runTick(env, siteOrigin(env, request))); } catch {}
  // Report "down" during maintenance so UptimeRobot records it. Scheduled publishing above still runs.
  if ((await env.TRACKER.get("site:on")) === "0" || await scheduledOff(env)) return new Response("Down for maintenance", { status: 503, headers: { "cache-control": "no-store" } });
  return new Response("ok", { headers: { "cache-control": "no-store" } });
}
