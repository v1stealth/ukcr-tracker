// Atom + RSS feed builders (items come from the public "what changed" activity list).
import { esc, publicView, avg, stOf, siteOrigin } from "./shared.js";

export function feedItems(pv, origin) {
  const byId = new Map(pv.WEEKS.map(w => [String(w.id), w]));
  let ev = (pv.ACTIVITY || []).filter(e => byId.has(String(e.w)));
  if (!ev.length) ev = pv.WEEKS.filter(w => w.updated).map(w => ({ t: w.updated, k: "edit", w: w.id, ti: w.title }));
  return ev.sort((a, b) => b.t - a.t).slice(0, 30).map(e => {
    const w = byId.get(String(e.w)), link = `${origin}/w/${w.id}`;
    const title = e.k === "new" ? `New week: ${w.title}` : e.k === "done" ? `${w.title}: ${e.n} task${e.n === 1 ? "" : "s"} completed${(e.names || []).length ? " (" + e.names.join(", ") + ")" : ""}` : `${w.title} updated`;
    const html = `<p><b>${avg(w)}% complete</b>${w.dates ? " · " + esc(w.dates) : ""}</p>${w.summary ? `<p>${esc(w.summary)}</p>` : ""}` +
      ((w.tasks || []).length ? `<ul>${w.tasks.map(t => `<li>${stOf(t) === "done" ? "✅" : stOf(t) === "blocked" ? "🛑" : "🔸"} ${esc(t.name)} — ${+t.progress || 0}%</li>`).join("")}</ul>` : "") + `<p><a href="${esc(link)}">Open this week</a></p>`;
    return { id: `${link}#${e.k}-${e.t}`, link, t: e.t, title, html };
  });
}

const iso = t => new Date(t).toISOString();
export function atom(pv, origin) {
  const S = pv.SITE || {}, it = feedItems(pv, origin), upd = it.length ? it[0].t : (pv.updatedAt || Date.now());
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>${esc(S.title || "Tracker")}</title><subtitle>${esc(S.tagline || "")}</subtitle>
<link rel="self" type="application/atom+xml" href="${esc(origin)}/feed.xml"/><link rel="alternate" type="text/html" href="${esc(origin)}/"/>
<id>${esc(origin)}/</id><updated>${iso(upd)}</updated><generator>UKCR Tracker</generator>
${it.map(i => `<entry><title>${esc(i.title)}</title><link rel="alternate" href="${esc(i.link)}"/><id>${esc(i.id)}</id><updated>${iso(i.t)}</updated><content type="html">${esc(i.html)}</content></entry>`).join("\n")}
</feed>`;
}
export function rss(pv, origin) {
  const S = pv.SITE || {}, it = feedItems(pv, origin), upd = it.length ? it[0].t : (pv.updatedAt || Date.now());
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(S.title || "Tracker")}</title><link>${esc(origin)}/</link><description>${esc(S.tagline || "Progress updates")}</description>
<atom:link href="${esc(origin)}/rss.xml" rel="self" type="application/rss+xml"/><lastBuildDate>${new Date(upd).toUTCString()}</lastBuildDate>
${it.map(i => `<item><title>${esc(i.title)}</title><link>${esc(i.link)}</link><guid isPermaLink="false">${esc(i.id)}</guid><pubDate>${new Date(i.t).toUTCString()}</pubDate><description>${esc(i.html)}</description></item>`).join("\n")}
</channel></rss>`;
}

export async function feedResponse(env, request, kind) {
  const origin = siteOrigin(env, request);
  let pv = null; try { const raw = await env.TRACKER.get("data"); pv = raw ? publicView(JSON.parse(raw)) : null; } catch {}
  if (!pv || !pv.WEEKS) pv = { SITE: { title: "Tracker" }, WEEKS: [], ACTIVITY: [] };
  const body = kind === "rss" ? rss(pv, origin) : atom(pv, origin);
  return new Response(body, { headers: { "content-type": kind === "rss" ? "application/rss+xml;charset=utf-8" : "application/atom+xml;charset=utf-8", "cache-control": "public, max-age=300" } });
}
