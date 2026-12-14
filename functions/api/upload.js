// Admin-only image upload. Images are stored in the TRACKER KV namespace and served at /api/img/<id>.
import { checkAdmin, authMsg } from "../_lib/shared.js";
const TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };

export async function onRequestPost({ request, env }) {
  const st = await checkAdmin(request, env);
  if (st !== 200) return new Response(authMsg(st), { status: st });
  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!TYPES[type]) return new Response("Only PNG, JPG, GIF or WebP images.", { status: 415 });
  const buf = await request.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) return new Response("Image is over 5 MB.", { status: 413 });
  const id = crypto.randomUUID().replace(/-/g, "") + "." + TYPES[type];
  await env.TRACKER.put("img:" + id, buf, { metadata: { type } });
  return Response.json({ url: "/api/img/" + id });
}
