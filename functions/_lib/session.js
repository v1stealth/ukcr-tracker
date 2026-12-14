// Signed 12-hour sessions for "Log in with Discord", plus the admin activity log.
const enc = new TextEncoder();
const admins = env => String(env.DISCORD_ADMIN_IDS || "").split(/[,\s]+/).filter(Boolean);
export const isAdminId = (env, id) => admins(env).includes(String(id));
async function sign(env, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.DISCORD_CLIENT_SECRET + "|" + env.ADMIN_PASSWORD), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");
}
export async function makeToken(env, id) { const body = `d.${Date.now() + 432e5}.${id}`; return `${body}.${await sign(env, body)}`; }
export async function sessionId(env, token) {
  const [t, exp, id, mac] = String(token || "").split(".");
  if (t !== "d" || !mac || !env.DISCORD_CLIENT_SECRET || !env.ADMIN_PASSWORD || !(+exp > Date.now()) || !isAdminId(env, id)) return null;
  return mac === await sign(env, `d.${exp}.${id}`) ? id : null;
}
export async function logAdmin(env, request, action) {
  try {
    const id = await sessionId(env, request.headers.get("x-admin-password"));
    const list = JSON.parse(await env.TRACKER.get("adminlog")) || [];
    list.unshift({ t: Date.now(), action, who: id ? "Discord " + id : "Password" });
    await env.TRACKER.put("adminlog", JSON.stringify(list.slice(0, 100)));
  } catch {}
}
