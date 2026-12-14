// "/" : the app page with real content pre-rendered (for search engines, link previews and a flash-free first paint).
import { servePage } from "./_lib/page.js";
export async function onRequestGet({ request, env }) { return servePage(env, request); }
