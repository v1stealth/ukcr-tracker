// "/feed.xml" : Atom feed of new weeks and updates.
import { feedResponse } from "./_lib/feed.js";
export const onRequestGet = ({ request, env }) => feedResponse(env, request, "atom");
