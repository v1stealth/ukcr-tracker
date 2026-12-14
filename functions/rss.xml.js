// "/rss.xml" : the same updates as RSS 2.0.
import { feedResponse } from "./_lib/feed.js";
export const onRequestGet = ({ request, env }) => feedResponse(env, request, "rss");
