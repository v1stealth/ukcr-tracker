import { sessionId } from "./session.js";
// Shared helpers for the Pages Functions. This file is NOT a route (it exports no onRequest handlers).

export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const ISO = /^\d{4}-\d\d-\d\d$/;
export const CK = () => new Request("https://cache.local/api/data");

/* ---------- week visibility (draft / scheduled) ---------- */
export const isLive = (w, now = Date.now()) => !!w && !w.draft && !(+w.publishAt > now);
export const stOf = t => ["todo", "progress", "done", "blocked"].includes(t && t.status) ? t.status : ((+t.progress || 0) >= 100 ? "done" : (+t.progress || 0) > 0 ? "progress" : "todo");
export const avg = w => (w.tasks && w.tasks.length) ? Math.round(w.tasks.reduce((a, t) => a + (+t.progress || 0), 0) / w.tasks.length) : 0;
export const overall = weeks => { const t = weeks.flatMap(w => w.tasks || []); return t.length ? Math.round(t.reduce((a, x) => a + (+x.progress || 0), 0) / t.length) : 0; };

// What visitors may see: no drafts, no not-yet-published weeks, no admin-only lists.
export function publicView(d, now = Date.now()) {
  if (!d || !Array.isArray(d.WEEKS)) return d;
  const WEEKS = d.WEEKS.filter(w => isLive(w, now));
  const ids = new Set(WEEKS.map(w => String(w.id)));
  const out = { ...d, WEEKS };
  delete out.TEMPLATES; delete out.RECURRING; delete out.ANNOUNCED;
  if (Array.isArray(d.ACTIVITY)) out.ACTIVITY = d.ACTIVITY.filter(e => ids.has(String(e.w)));
  return out;
}

/* ---------- stats (weeks completed, tasks done, average, streaks) ---------- */
export function computeStats(weeks, hist, dayKey) {
  dayKey = dayKey || (t => new Date(t).toISOString().slice(0, 10));
  const tasks = weeks.flatMap(w => w.tasks || []);
  const done = tasks.filter(t => stOf(t) === "done").length;
  const f = weeks.map(w => ((w.tasks || []).length && avg(w) >= 100) ? 1 : 0);
  let best = 0, run = 0; for (const x of f) { run = x ? run + 1 : 0; if (run > best) best = run; }
  let end = f.length - 1; if (end >= 0 && !f[end] && !weeks[end].archived) end--;   // an unfinished current week doesn't break the streak yet
  let curW = 0; for (let i = end; i >= 0 && f[i]; i--) curW++;
  const days = [...new Set((hist || []).filter(p => p && p.t).map(p => dayKey(p.t)))].sort();
  const dn = s => Math.round(Date.parse(s + "T00:00:00Z") / 864e5);
  let bestD = 0, runD = 0, prev = null;
  for (const s of days) { const n = dn(s); runD = prev !== null && n - prev === 1 ? runD + 1 : 1; prev = n; if (runD > bestD) bestD = runD; }
  let curD = 0; if (prev !== null && dn(dayKey(Date.now())) - prev <= 1) curD = runD;
  return { tasks: tasks.length, done, weeks: weeks.length, complete: f.reduce((a, b) => a + b, 0), avg: overall(weeks), bestWeekStreak: best, curWeekStreak: curW, bestDayStreak: bestD, curDayStreak: curD };
}

/* ---------- auth + rate limiting ---------- */
// Anonymous, short-lived key for rate limiting. The real IP is never stored. Use a separate RL_SALT secret if you like.
export async function hid(request, env, extra = "") {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + ":" + (env.RL_SALT || env.ADMIN_PASSWORD || "salt") + ":" + extra));
  return [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, "0")).join("");
}
export function safeEq(a, b) {   // constant-time-ish string compare
  const enc = new TextEncoder(), x = enc.encode(String(a == null ? "" : a)), y = enc.encode(String(b == null ? "" : b));
  let d = x.length ^ y.length; const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
export const hook = (env, content) => env.DISCORD_WEBHOOK ? fetch(env.DISCORD_WEBHOOK, { method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ content, allowed_mentions: { parse: [] } }) }).catch(() => {}) : null;
// Public-facing posts (new week live, weekly summary). Uses DISCORD_ANNOUNCE_WEBHOOK if set, else the private DISCORD_WEBHOOK.
export const announce = (env, payload) => { const u = env.DISCORD_ANNOUNCE_WEBHOOK || env.DISCORD_WEBHOOK;
  return u ? fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ allowed_mentions: { parse: [] }, ...payload }) }).catch(() => {}) : null; };

// 200 = ok, 401 = wrong password, 429 = locked out for 15 minutes. Failed tries are counted per (hashed) visitor.
export async function checkAdmin(request, env, { alert = false } = {}) {
  if (!env.TRACKER) return 503;
  const fk = "fail:" + await hid(request, env);
  let fails = 0; try { fails = +(await env.TRACKER.get(fk)) || 0; } catch {}
  if (fails >= 8) return 429;
  const given = request.headers.get("x-admin-password");
  if (!env.ADMIN_PASSWORD || (!safeEq(given, env.ADMIN_PASSWORD) && !(await sessionId(env, given)))) {
    try { await env.TRACKER.put(fk, String(fails + 1), { expirationTtl: 900 }); } catch {}
    if (alert) await hook(env, `🔐 Failed admin login (attempt ${fails + 1})`);
    return 401;
  }
  if (fails) { try { await env.TRACKER.delete(fk); } catch {} }
  return 200;
}
export const authMsg = st => st === 429 ? "Too many attempts. Try again in 15 minutes." : st === 503 ? "The TRACKER storage isn't set up." : "Unauthorized";

/* ---------- saving: stamps, history, activity, announcements ---------- */
const KEYS = ["SITE", "WEEKS", "ABOUT", "TEMPLATES", "GOALS", "RECURRING", "LOG"];
const strip = w => { const { updated, ...r } = w; return JSON.stringify(r); };
const sig = b => JSON.stringify({ S: b.SITE, W: (b.WEEKS || []).map(strip), A: b.ABOUT, T: b.TEMPLATES, G: b.GOALS, R: b.RECURRING, L: b.LOG });

// Only known keys are kept; server-owned fields (HISTORY, ACTIVITY, ANNOUNCED, updatedAt) can't be set by the browser.
export function cleanBody(b) {
  if (!b || typeof b !== "object" || !b.SITE || typeof b.SITE !== "object" || !Array.isArray(b.WEEKS)) return null;
  const o = {}; for (const k of KEYS) if (b[k] !== undefined) o[k] = b[k];
  o.ABOUT = typeof o.ABOUT === "string" ? o.ABOUT : "";
  o.WEEKS = o.WEEKS.filter(w => w && typeof w === "object").map(w => {
    w.tasks = (Array.isArray(w.tasks) ? w.tasks : []).filter(t => t && typeof t === "object");
    w.tasks.forEach(t => { t.progress = Math.min(100, Math.max(0, +t.progress || 0)); });
    const n = +w.publishAt; if (Number.isFinite(n) && n > 0) w.publishAt = n; else delete w.publishAt;
    if (w.draft) w.draft = true; else delete w.draft;
    return w;
  });
  for (const k of ["TEMPLATES", "GOALS", "RECURRING"]) o[k] = Array.isArray(o[k]) ? o[k].filter(x => x && typeof x === "object") : [];
  if (o.LOG && typeof o.LOG === "object") o.LOG = { changelog: Array.isArray(o.LOG.changelog) ? o.LOG.changelog : [], roadmap: Array.isArray(o.LOG.roadmap) ? o.LOG.roadmap : [] }; else delete o.LOG;
  return o;
}

// Mutates `body`: stamps "updated" on changed weeks, builds the progress history, the "what changed" feed and the announce list.
export function finalize(prev, body, now = Date.now()) {
  const pm = new Map(((prev && prev.WEEKS) || []).map(w => [String(w.id), w]));
  body.WEEKS = body.WEEKS.map(w => { const { updated, ...rest } = w, p = pm.get(String(w.id));
    if (p && strip(p) === strip(w)) return p.updated ? { ...rest, updated: p.updated } : rest;
    return { ...rest, updated: now }; });
  body.updatedAt = prev && prev.WEEKS && sig(prev) === sig(body) ? (prev.updatedAt || now) : now;

  const ov = b => overall((b.WEEKS || []).filter(w => isLive(w, now))), day = x => new Date(x).toISOString().slice(0, 10);
  let hs = prev && Array.isArray(prev.HISTORY) ? prev.HISTORY.slice() : (prev && prev.WEEKS ? [{ t: prev.updatedAt || now, o: ov(prev) }] : []);
  const pt = { t: now, o: ov(body) };
  if (hs.length && day(hs[hs.length - 1].t) === day(now)) hs[hs.length - 1] = pt; else hs.push(pt);
  body.HISTORY = hs.slice(-180);

  // "What changed" feed. Existing installs: weeks that were already live are marked as announced silently (no spam on upgrade).
  const events = Array.isArray(prev && prev.ACTIVITY) ? prev.ACTIVITY.slice() : [];
  const ann = new Set(prev ? (Array.isArray(prev.ANNOUNCED) ? prev.ANNOUNCED.map(String) : (prev.WEEKS || []).filter(w => isLive(w, now)).map(w => String(w.id)))
    : body.WEEKS.filter(w => isLive(w, now)).map(w => String(w.id)));   // first ever save: nothing is "new"
  const newly = [];
  const add = e => { e.t = now; const l = events[0];
    if (l && String(l.w) === String(e.w) && l.k === e.k && e.k !== "new" && now - l.t < 6 * 3600e3) {
      if (e.k === "done") { l.n = (l.n || 0) + e.n; l.names = [...new Set([...(l.names || []), ...(e.names || [])])].slice(0, 3); }
      l.t = now; l.ti = e.ti;
    } else events.unshift(e); };
  for (const w of body.WEEKS) {
    if (!isLive(w, now)) continue;
    const id = String(w.id), p = pm.get(id);
    if (!ann.has(id)) { ann.add(id); newly.push(w); add({ k: "new", w: w.id, ti: w.title }); continue; }
    if (!p) continue;
    const before = new Map((p.tasks || []).map(t => [t.name, stOf(t)]));
    const nd = (w.tasks || []).filter(t => stOf(t) === "done" && before.get(t.name) !== "done");
    if (nd.length) add({ k: "done", w: w.id, ti: w.title, n: nd.length, names: nd.slice(0, 3).map(t => t.name) });
    else if (strip(p) !== strip(w)) add({ k: "edit", w: w.id, ti: w.title });
  }
  body.ACTIVITY = events.slice(0, 40); body.ANNOUNCED = [...ann];
  return newly;
}

// Used by the scheduler: marks weeks whose publish time has passed as announced and adds them to the feed.
export function applyAnnouncements(d, now = Date.now()) {
  if (!d || !Array.isArray(d.WEEKS)) return { changed: false, newly: [] };
  if (!Array.isArray(d.ANNOUNCED)) { d.ANNOUNCED = d.WEEKS.filter(w => isLive(w, now)).map(w => String(w.id)); return { changed: true, newly: [] }; }
  const ann = new Set(d.ANNOUNCED.map(String)), newly = [];
  for (const w of d.WEEKS) if (isLive(w, now) && !ann.has(String(w.id))) { ann.add(String(w.id)); newly.push(w); (d.ACTIVITY = d.ACTIVITY || []).unshift({ t: now, k: "new", w: w.id, ti: w.title }); }
  if (newly.length) { d.ACTIVITY = d.ACTIVITY.slice(0, 40); d.ANNOUNCED = [...ann]; d.updatedAt = now; }
  return { changed: newly.length > 0, newly };
}

export const siteOrigin = (env, request) => (env.SITE_URL ? String(env.SITE_URL).replace(/\/+$/, "") : new URL(request.url).origin);
export const weekEmbed = (w, origin, site) => ({
  title: "🆕 New week: " + String(w.title || "Untitled").slice(0, 200), url: `${origin}/w/${w.id}`, color: 0x5b8cff,
  description: (String(w.summary || "") + ((w.tasks || []).length ? "\n\n" + w.tasks.slice(0, 10).map(t => `${stOf(t) === "done" ? "✅" : "🔸"} ${t.name}`).join("\n") : "")).slice(0, 1800),
  footer: { text: (site && site.title) || "Tracker" }, timestamp: new Date().toISOString() });

async function getHist(env) { try { return JSON.parse(await env.TRACKER.get("data:hist")) || []; } catch { return []; } }
export { getHist };

export const sendBackup = async (env, data, why) => {
  if (!env.DISCORD_WEBHOOK) return false;
  const fd = new FormData();
  fd.append("payload_json", JSON.stringify({ content: `💾 Backup (${why}) · ${(data.WEEKS || []).length} weeks`, allowed_mentions: { parse: [] } }));
  fd.append("files[0]", new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `tracker-backup-${new Date().toISOString().slice(0, 10)}.json`);
  try { return (await fetch(env.DISCORD_WEBHOOK, { method: "POST", body: fd })).ok; } catch { return false; }
};

// Validates, stamps and stores. Returns the stored object (full, admin view) or null for bad data.
export async function saveData(env, prev, rawBody, { waitUntil, origin, via } = {}) {
  const body = cleanBody(rawBody); if (!body) return null;
  const now = Date.now(), newly = finalize(prev, body, now);
  if (prev && prev.WEEKS && prev.SITE && sig(prev) !== sig(body)) {   // keep the previous version (last 10)
    try { const h = await getHist(env); h.unshift({ t: now, d: prev }); await env.TRACKER.put("data:hist", JSON.stringify(h.slice(0, 10))); } catch {}
  }
  await env.TRACKER.put("data", JSON.stringify(body));
  try { await caches.default.delete(CK()); } catch {}
  const bg = [];
  try {   // automatic Discord backup, at most once every 5 minutes
    if (env.DISCORD_WEBHOOK) { const last = +(await env.TRACKER.get("bk:t")) || 0;
      if (now - last > 300000) { await env.TRACKER.put("bk:t", String(now), { expirationTtl: 3600 }); bg.push(sendBackup(env, body, "auto")); } }
  } catch {}
  if (origin) for (const w of newly) bg.push(announce(env, { embeds: [weekEmbed(w, origin, body.SITE)] }));
  bg.push(hook(env, via ? `✏️ Site edited (${via})` : `✏️ Site edited`));
  const all = Promise.all(bg.filter(Boolean));
  try { waitUntil ? waitUntil(all) : await all; } catch {}
  return body;
}

/* ---------- weekly summary (Discord) ---------- */
export function localParts(ms, tz) {
  let f; try { f = new Intl.DateTimeFormat("en-GB", { timeZone: tz || "UTC", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }); }
  catch { f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }); }
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour };
}
const SP = "▁▂▃▄▅▆▇█";
export const spark = v => v.map(x => SP[Math.min(7, Math.max(0, Math.floor((+x || 0) / 12.5001)))]).join("");
export const textBar = p => "█".repeat(Math.round(p / 10)) + "░".repeat(10 - Math.round(p / 10)) + ` ${p}%`;

export function summaryPayload(d, origin, now = Date.now()) {
  const pv = publicView(d, now), W = pv.WEEKS, S = pv.SITE || {}, hist = (pv.HISTORY || []).filter(p => p && p.t);
  const o = overall(W), st = computeStats(W, hist), tz = S.timezone || "UTC";
  const base = [...hist].reverse().find(p => p.t <= now - 7 * 864e5) || hist[0];
  const delta = base && hist.length > 1 ? o - base.o : 0;
  const cur = W.find(w => String(w.id) === String(S.currentWeek)) || W[W.length - 1];
  const wins = (pv.ACTIVITY || []).filter(e => e.k === "done" && e.t > now - 7 * 864e5).flatMap(e => e.names || []).slice(0, 8);
  const blocked = W.flatMap(w => (w.tasks || []).filter(t => stOf(t) === "blocked").map(t => t.name)).slice(0, 5);
  const fields = [{ name: "Overall progress", value: `\`${textBar(o)}\`` + (delta ? `\n${delta > 0 ? "▲ +" : "▼ "}${delta} points in the last 7 days` : "") }];
  if (cur) fields.push({ name: "This week", value: `**${cur.title}**\n\`${textBar(avg(cur))}\` · ${(cur.tasks || []).filter(t => stOf(t) === "done").length}/${(cur.tasks || []).length} tasks done`.slice(0, 1000) });
  fields.push({ name: "Totals", value: `✅ ${st.done}/${st.tasks} tasks · 📅 ${st.complete}/${st.weeks} weeks complete\n🔥 Week streak ${st.curWeekStreak} (best ${st.bestWeekStreak}) · Update streak ${st.curDayStreak} day${st.curDayStreak === 1 ? "" : "s"} (best ${st.bestDayStreak})` });
  if (wins.length) fields.push({ name: "Recent wins", value: wins.map(x => "• " + x).join("\n").slice(0, 1000) });
  if (blocked.length) fields.push({ name: "Blocked", value: blocked.map(x => "🛑 " + x).join("\n").slice(0, 1000) });
  const sp = spark(hist.slice(-14).map(p => p.o));
  return { embeds: [{ title: `📊 Weekly summary · ${S.title || "Tracker"}`, url: origin + "/", color: 0x2ee6a0, description: sp ? `Progress trend  \`${sp}\`` : undefined, fields, footer: { text: `Timezone ${tz}` }, timestamp: new Date(now).toISOString() }] };
}

/* ---------- scheduler (no cron needed: UptimeRobot's /api/health ping and normal traffic trigger it) ---------- */
let lastTick = 0;
export async function runTick(env, origin, { force = false } = {}) {
  if (!env.TRACKER) return;
  const now = Date.now(); if (!force && now - lastTick < 60000) return; lastTick = now;
  try {
    if (!force) { if (await env.TRACKER.get("tick:lock")) return; await env.TRACKER.put("tick:lock", "1", { expirationTtl: 60 }); }
    const raw = await env.TRACKER.get("data"); if (!raw) return;
    const d = JSON.parse(raw);
    const r = applyAnnouncements(d, now);
    if (r.changed) {   // scheduled weeks have just gone live
      await env.TRACKER.put("data", JSON.stringify(d));
      try { await caches.default.delete(CK()); } catch {}
      for (const w of r.newly) await announce(env, { embeds: [weekEmbed(w, origin, d.SITE)] });
    }
    const S = d.SITE || {};
    if (S.summaryOn && origin) {
      const tz = S.timezone || "UTC", day = Number.isInteger(+S.summaryDay) ? +S.summaryDay : 0, hr = Number.isFinite(+S.summaryHour) ? +S.summaryHour : 18;
      const t = localParts(now, tz), y = localParts(now - 864e5, tz);
      const cand = (t.wd === day && t.hour >= hr) ? t.date : (y.wd === day ? y.date : null);
      const last = await env.TRACKER.get("summary:last");
      if (cand && (!last || last < cand)) { await env.TRACKER.put("summary:last", cand); await announce(env, summaryPayload(d, origin, now)); }
    }
  } catch {}
}

/* ---------- scheduled maintenance (set in Admin > Site controls) ---------- */
export async function scheduledOff(env) {
  try {
    const S = JSON.parse(await env.TRACKER.get("data")).SITE || {}, from = +S.maintFrom, to = +S.maintTo, now = Date.now();
    if (!(from && to > from && now >= from && now < to)) return null;
    if ((await env.TRACKER.get("site:skip")) === String(from)) return null;   // owner switched the site back on early
    return { from, to, msg: String(S.maintMsg || "").slice(0, 200) };
  } catch { return null; }
}
