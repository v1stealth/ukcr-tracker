// "/w/5" : shareable link for one week. Link previews (Discord, X, Slack...) get that week's title, progress and image.
// People opening it are sent straight to that week inside the app.
import { servePage } from "../_lib/page.js";
import { isLive } from "../_lib/shared.js";
export async function onRequestGet({ request, env, params }) {
  const id = String(params.id || "").replace(/[^0-9a-z_-]/gi, "");
  let missing = false;
  try { const d = JSON.parse(await env.TRACKER.get("data")); missing = !(d && d.WEEKS.some(w => String(w.id) === id && isLive(w))); } catch {}
  return servePage(env, request, { week: id, notFound: missing });
}
