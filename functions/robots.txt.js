// "/robots.txt" (generated so the sitemap link can be an absolute URL).
import { siteOrigin } from "./_lib/shared.js";
export const onRequestGet = ({ request, env }) => new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteOrigin(env, request)}/sitemap.xml\n`, { headers: { "content-type": "text/plain;charset=utf-8", "cache-control": "public, max-age=3600" } });
