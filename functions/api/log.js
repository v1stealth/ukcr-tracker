// Admin activity log (admins only).
import { checkAdmin, authMsg } from "../_lib/shared.js";
export async function onRequestGet({ request, env }) {
  const st = await checkAdmin(request, env);
  if (st !== 200) return new Response(authMsg(st), { status: st });
  let list = []; try { list = JSON.parse(await env.TRACKER.get("adminlog")) || []; } catch {}
  return Response.json(list, { headers: { "cache-control": "no-store" } });
}
