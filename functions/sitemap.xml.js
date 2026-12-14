// "/sitemap.xml" : lists the home page and every live week.
import { publicView, siteOrigin, esc } from "./_lib/shared.js";
export async function onRequestGet({ request, env }) {
  const o = siteOrigin(env, request); let W = [];
  try { const raw = await env.TRACKER.get("data"); W = raw ? publicView(JSON.parse(raw)).WEEKS : []; } catch {}
  const u = (loc, t) => `<url><loc>${esc(loc)}</loc>${t ? `<lastmod>${new Date(t).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u(o + "/")}${W.map(w => u(`${o}/w/${w.id}`, w.updated)).join("")}</urlset>`,
    { headers: { "content-type": "application/xml;charset=utf-8", "cache-control": "public, max-age=3600" } });
}
