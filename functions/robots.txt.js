// "/robots.txt"
export const onRequestGet = () => new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n`, { headers: { "content-type": "text/plain;charset=utf-8", "cache-control": "public, max-age=3600" } });
