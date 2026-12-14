// Latest GitHub commits for the Changelog page. Optional variables: GITHUB_REPO, and
// GITHUB_TOKEN (read-only; needed for a private repo and helps avoid GitHub's rate limit).
export async function onRequestGet({ env, waitUntil }) {
  const repo = env.GITHUB_REPO || "v1stealth/ukcr-tracker", key = new Request("https://cache.local/api/changes/" + repo);
  const H = { "content-type": "application/json", "cache-control": "public, max-age=300" };
  try { const c = await caches.default.match(key); if (c) return new Response(await c.text(), { headers: H }); } catch {}
  try {
    const head = { "user-agent": "ukcr-tracker", accept: "application/vnd.github+json" };
    if (env.GITHUB_TOKEN) head.authorization = "Bearer " + env.GITHUB_TOKEN;
    const r = await fetch(`https://api.github.com/repos/${repo}/commits?per_page=20`, { headers: head });
    if (!r.ok) return Response.json({ ok: false, status: r.status });
    // Only the message and date are sent to visitors (no names or email addresses).
    const items = (await r.json()).map(c => ({ msg: String(c.commit.message).slice(0, 500), date: c.commit.committer.date }));
    const out = JSON.stringify({ ok: true, items });
    try { waitUntil(caches.default.put(key, new Response(out, { headers: { "cache-control": "s-maxage=600" } }))); } catch {}
    return new Response(out, { headers: H });
  } catch { return Response.json({ ok: false }); }
}
