// Real uptime + 30-day bars + incident history from UptimeRobot. Needs the UPTIMEROBOT_KEY secret (use the READ-ONLY API key).
// Optional: UPTIMEROBOT_MONITOR_ID = the ID of the one monitor to show (recommended if you have more than one monitor).
const CKEY = () => new Request("https://cache.local/api/uptime");
const H = { "content-type": "application/json", "cache-control": "public, max-age=120" };

export async function onRequestGet({ env, waitUntil }) {
  if (!env.UPTIMEROBOT_KEY) return Response.json({ ok: false });
  try { const c = await caches.default.match(CKEY()); if (c) return new Response(await c.text(), { headers: H }); } catch {}
  try {
    const now = Math.floor(Date.now() / 1000), D = 86400, ranges = [];
    for (let k = 29; k >= 0; k--) ranges.push(`${now - (k + 1) * D}_${now - k * D}`);   // 30 rolling 24h windows, oldest first
    const params = { api_key: env.UPTIMEROBOT_KEY, format: "json", custom_uptime_ratios: "1-7-30", all_time_uptime_ratio: "1", custom_uptime_ranges: ranges.join("-"), logs: "1", logs_limit: "40", logs_types: "1-2" };
    const id = String(env.UPTIMEROBOT_MONITOR_ID || "").trim();
    if (id) params.monitors = id;
    const r = await fetch("https://api.uptimerobot.com/v2/getMonitors", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params) });
    const list = (await r.json()).monitors || [];
    // With no ID set, ignore any monitor named like "admin" and use the first remaining one.
    const m = id ? list[0] : (list.find(x => !/admin/i.test(x.friendly_name || "")) || list[0]);
    if (!m) return Response.json({ ok: false });
    const [d1, d7, d30] = String(m.custom_uptime_ratio || "").split("-");
    const days = String(m.custom_uptime_ranges || "").split("-").map(x => (x === "" || isNaN(+x)) ? null : +x);
    const incidents = (m.logs || []).filter(l => l.type === 1).sort((a, b) => b.datetime - a.datetime).slice(0, 10)
      .map((l, i) => ({ start: l.datetime * 1000, seconds: +l.duration || 0, reason: String((l.reason && l.reason.detail) || "").slice(0, 80), ongoing: i === 0 && m.status !== 2 && m.status !== 1 && false }));
    const out = JSON.stringify({ ok: true, status: m.status, d1, d7, d30, all: m.all_time_uptime_ratio, days, incidents, name: String(m.friendly_name || "").slice(0, 60), t: Date.now() });
    try { waitUntil(caches.default.put(CKEY(), new Response(out, { headers: { "cache-control": "s-maxage=120" } }))); } catch {}
    return new Response(out, { headers: H });
  } catch { return Response.json({ ok: false }); }
}
