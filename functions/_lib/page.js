// Serves index.html with real content injected, so link previews, search engines and no-JS visitors see the site.
// The browser app then takes over using the embedded boot data (no blank flash, no extra request).
import { esc, publicView, avg, overall, stOf, siteOrigin } from "./shared.js";
import { md } from "./md.js";

const bar = p => `<div class="bar"><span style="width:${p}%;transition:none"></span></div>`;
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
export const jsonForScript = s => s.replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function homeHtml(pv) {
  const S = pv.SITE || {}, W = pv.WEEKS || [], rev = [...W].reverse();
  const card = w => `<div class="card"><div class="row"><div><b>${esc(w.title)}</b><div class="muted">${esc(w.dates || "")}${w.summary ? " · " + esc(w.summary) : ""}</div></div><a class="btn" href="/w/${esc(w.id)}">View in depth</a></div><div style="margin-top:12px">${bar(avg(w))}</div></div>`;
  const sec = (t, l) => l.length ? `<h2>${t}</h2>${l.map(card).join("")}` : "";
  return `<div class="hero"><h1>${esc(S.title)}</h1><p>${esc(S.tagline)}</p></div>
<div class="card"><b>Overall progress: ${overall(W)}%</b><div class="muted">${W.flatMap(w => w.tasks || []).length} tasks across ${W.length} week${W.length === 1 ? "" : "s"}</div><div style="margin-top:10px">${bar(overall(W))}</div></div>
${sec("Current weeks", rev.filter(w => !w.archived))}${sec("Past weeks", rev.filter(w => w.archived))}`;
}

export function weekHtml(w) {
  const tasks = (w.tasks || []).map(t => `<div class="task"><div class="top"><span class="tn"><b>${esc(t.name)}</b> <span class="badge ${stOf(t)}">${{ todo: "Not started", progress: "In progress", done: "Done", blocked: "Blocked" }[stOf(t)]}</span></span><span class="muted">${+t.progress || 0}%</span></div>${bar(+t.progress || 0)}${t.note ? `<div class="muted" style="margin-top:6px">${esc(t.note)}</div>` : ""}</div>`).join("");
  return `<div class="row"><a class="btn" href="/">&larr; Home</a></div><h2 style="margin-top:18px">${esc(w.title)}</h2><div class="muted" style="margin-bottom:14px">${esc(w.dates || "")}</div>
<div class="status" style="margin-bottom:18px"><b>Overall</b>${bar(avg(w))}<span class="pct">${avg(w)}%</span></div>
<div class="card">${tasks || '<div class="empty">No tasks added for this week yet.</div>'}</div>
${w.notes && String(w.notes).trim() ? `<div class="card notes"><h3 style="margin-bottom:12px">In-depth overview</h3>${md(w.notes)}</div>` : ""}`;
}

function seoBlock({ title, description, url, image, type = "website", site }) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">`;
}

/* week = a live week object to preview (for /w/<id>), or null for the home page.  */
export async function servePage(env, request, { week = null, notFound = false } = {}) {
  const origin = siteOrigin(env, request);
  let d = null; try { const raw = env.TRACKER && await env.TRACKER.get("data"); d = raw ? JSON.parse(raw) : null; } catch {}
  const pv = d && Array.isArray(d.WEEKS) ? publicView(d) : null;
  const res = await env.ASSETS.fetch(new Request(new URL("/", request.url).toString()));   // fresh request: no conditional headers
  if (!res.ok) return res;
  let html = await res.text();
  // Function responses don't get the _headers file, so the same security headers are set here.
  const h = { "content-type": "text/html;charset=utf-8", "cache-control": "no-cache", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "x-frame-options": "DENY",
    "content-security-policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://api.lanyard.rest; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
  if (!pv || !pv.SITE) return new Response(html, { status: 200, headers: h });
  const S = pv.SITE, site = S.title || "Tracker", w = week ? pv.WEEKS.find(x => String(x.id) === String(week)) : null;
  let seo, main;
  if (w) {
    const done = (w.tasks || []).filter(t => stOf(t) === "done").length;
    const desc = clip(`${avg(w)}% complete · ${done}/${(w.tasks || []).length} tasks done. ${w.summary || ""} ` + (w.tasks || []).slice(0, 6).map(t => `${stOf(t) === "done" ? "✅" : "🔸"} ${t.name}`).join("  "), 300);
    seo = seoBlock({ title: `${w.title} · ${avg(w)}% · ${site}`, description: desc, url: `${origin}/w/${w.id}`, image: `${origin}/og/${w.id}.png?v=${w.updated || pv.updatedAt || 0}`, type: "article", site });
    main = weekHtml(w);
  } else {
    const o = overall(pv.WEEKS);
    seo = seoBlock({ title: site, description: clip(`${S.tagline || "Progress tracker"} · ${o}% complete across ${pv.WEEKS.length} week${pv.WEEKS.length === 1 ? "" : "s"}.`, 300), url: origin + "/", image: `${origin}/preview.jpg`, site });
    main = homeHtml(pv);
  }
  html = html.replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta name="description"[^>]*>\s*/g, "")
    .replace(/<meta (?:property="og:|name="twitter:)[^>]*>\s*/g, "")
    .replace("<!--SEO-->", seo)
    .replace(/<main id="app"[^>]*>[\s\S]*?<\/main>/, `<main id="app" data-pre="1">${main}</main>`)
    .replace("<!--BOOT-->", `<script id="boot" type="application/json">${jsonForScript(JSON.stringify(pv))}</script>`);
  return new Response(html, { status: notFound ? 404 : 200, headers: h });
}
