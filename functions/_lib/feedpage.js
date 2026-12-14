// Readable pages for /feed.xml, /rss.xml and /sitemap.xml when opened in a browser.
// Feed readers and search engines still get the raw XML.
import { esc, publicView, siteOrigin } from "./shared.js";
import { feedItems } from "./feed.js";

const PAGES = {
  "/feed.xml": ["Atom feed", "Follow new weeks and updates. Copy the link below into a feed reader such as Feedly."],
  "/rss.xml": ["RSS feed", "Follow new weeks and updates. Copy the link below into a feed reader such as Feedly."],
  "/sitemap.xml": ["Sitemap", "Every page on this site."]
};

export function wantsPage(request) {
  const url = new URL(request.url);
  return request.method === "GET" && Object.hasOwn(PAGES, url.pathname) && !url.searchParams.has("raw")
    && (request.headers.get("accept") || "").includes("text/html");
}

export async function feedPage(env, request) {
  const path = new URL(request.url).pathname, origin = siteOrigin(env, request), [name, intro] = PAGES[path];
  let pv = null; try { const raw = await env.TRACKER.get("data"); pv = raw ? publicView(JSON.parse(raw)) : null; } catch {}
  const W = (pv && pv.WEEKS) || [], S = (pv && pv.SITE) || {};
  const accent = /^#[0-9a-f]{6}$/i.test(S.accent || "") ? S.accent : "#5b8cff";
  const day = t => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const row = (href, title, sub) => `<a class="card" href="${esc(href)}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</a>`;
  let body;
  if (path === "/sitemap.xml") {
    body = row("/", "Home") + W.map(w => row(`/w/${w.id}`, w.title, w.dates)).join("");
  } else {
    const items = pv && pv.WEEKS ? feedItems(pv, origin) : [];
    body = `<div class="card sub"><code id="u">${esc(origin + path)}</code><button id="c">Copy feed link</button></div><h2>Latest updates</h2>` +
      (items.map(i => row(i.link.slice(origin.length), i.title, day(i.t))).join("") || "<p>No updates yet.</p>");
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} · ${esc(S.title || "Tracker")}</title>
<style>body{margin:0;background:#0f1117;color:#e8eaf0;font:16px/1.55 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:32px 18px}a{color:${accent}}h1{margin:18px 0 4px}p,span{color:#9aa1b2}
.card{display:block;background:#181b24;border:1px solid #272b38;border-radius:14px;padding:14px 16px;margin:10px 0;text-decoration:none;color:inherit}a.card:hover{border-color:${accent}}.card span{display:block;font-size:14px}
.sub{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}code{word-break:break-all}button{background:${accent};color:#fff;border:0;border-radius:9px;padding:9px 14px;font:inherit;cursor:pointer}</style></head>
<body><main><a href="/">&larr; Back to the tracker</a><h1>${name}</h1><p>${intro}</p>${body}<p><a href="${path}?raw=1">View raw XML</a></p></main>
<script>var c=document.getElementById("c");if(c)c.onclick=function(){navigator.clipboard.writeText(document.getElementById("u").textContent).then(function(){c.textContent="Copied"},function(){c.textContent="Select the link and copy it"})}</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "vary": "accept" } });
}
