// /api/auth/login and /api/auth/callback : "Log in with Discord" for IDs listed in DISCORD_ADMIN_IDS.
import { isAdminId, makeToken, logAdmin } from "../../_lib/session.js";
import { siteOrigin } from "../../_lib/shared.js";

export async function onRequestGet({ request, env, params }) {
  if (!env.DISCORD_APP_ID || !env.DISCORD_CLIENT_SECRET || !env.ADMIN_PASSWORD) return new Response("Discord login isn't set up yet.", { status: 503 });
  const url = new URL(request.url), redirect_uri = siteOrigin(env, request) + "/api/auth/callback";
  if (params.step === "login") {
    const state = crypto.randomUUID();
    return new Response(null, { status: 302, headers: {
      location: "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: env.DISCORD_APP_ID, response_type: "code", scope: "identify", redirect_uri, state }),
      "set-cookie": `oauth=${state}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax` } });
  }
  const state = url.searchParams.get("state"), code = url.searchParams.get("code");
  if (params.step !== "callback" || !code || !state || !(request.headers.get("cookie") || "").split("; ").includes("oauth=" + state)) return new Response("Login failed. Please try again.", { status: 400 });
  const tok = await (await fetch("https://discord.com/api/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.DISCORD_APP_ID, client_secret: env.DISCORD_CLIENT_SECRET, grant_type: "authorization_code", code, redirect_uri }) })).json();
  if (!tok.access_token) return new Response("Discord didn't accept the login.", { status: 401 });
  const me = await (await fetch("https://discord.com/api/users/@me", { headers: { authorization: "Bearer " + tok.access_token } })).json();
  if (!me.id || !isAdminId(env, me.id)) return new Response("That Discord account isn't an admin.", { status: 403 });
  const token = await makeToken(env, me.id);
  await logAdmin(env, new Request(url, { headers: { "x-admin-password": token } }), "Logged in");
  return new Response(`<!doctype html><script>sessionStorage.setItem("pw",${JSON.stringify(token)});location.replace("/#admin")</script>`, { headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store" } });
}
