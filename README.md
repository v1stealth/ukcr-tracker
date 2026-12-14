[README.md](https://github.com/user-attachments/files/36339666/README.md)
# UKCR Tracker

A progress-tracker website for Cloudflare Pages: public pages, an admin editor (`#admin`),
a contact form, an on/off switch, and optional Discord slash commands.
No visitor tracking: no visit logs, no IP/location/device logging, no analytics.

## Folder layout (must stay exactly like this)

```
index.html              the whole front end
preview.png / .jpg      link-preview image for the home page (the .jpg is a small copy of the .png)
_headers                security headers (CSP etc.)
README.md
functions/
  _middleware.js        site on/off + maintenance page
  index.js              "/" with real content pre-rendered (search engines, link previews)
  w/[id].js             shareable week links, e.g. /w/5
  og/[id].js            generated share images, e.g. /og/5.png
  feed.xml.js           Atom feed          rss.xml.js   RSS feed
  sitemap.xml.js        sitemap            robots.txt.js
  api/
    contact.js          contact form -> Discord
    cheer.js            reactions on weeks
    data.js             saves/loads the site content
    discord.js          Discord slash-command endpoint
    health.js           setup check (also triggers scheduled publishing)
    register.js         registers the Discord slash commands
    site.js             on/off switch
    upload.js           admin image upload
    uptime.js           UptimeRobot numbers, 30-day bars, incidents
    img/[id].js         serves uploaded images
  _lib/                 shared code used by the files above (not routes)
```

`functions/` must be at the top level of the repo, and `img/[id].js` keeps its square brackets.

## Deploy

1. Upload everything to your GitHub repo (keep the `functions` folder structure).
2. Cloudflare Pages: Build command = empty, Build output directory = `/` (or empty). Framework = None.
3. Settings > Bindings: add a **KV namespace** binding named exactly `TRACKER`.
4. Settings > Variables and Secrets (Production): add the values below.
5. Redeploy, then open `/api/health`. It should say `ok`.

## Variables / secrets

| Name | Needed? | What it is |
|---|---|---|
| `ADMIN_PASSWORD` | Required | Password for the Edit/admin page |
| `DISCORD_CONTACT_WEBHOOK` | For contact form | Discord webhook that receives contact messages |
| `DISCORD_WEBHOOK` | Optional (recommended) | Admin alerts (login, edits, on/off) plus automatic JSON backups. Use a PRIVATE channel. Visitors are never logged |
| `DISCORD_PUBLIC_KEY` | For slash commands | Discord app > General Information > Public Key |
| `DISCORD_ADMIN_IDS` | For slash commands | Comma-separated Discord user IDs allowed to use commands |
| `DISCORD_APP_ID` | For registering commands | Discord Application ID |
| `DISCORD_BOT_TOKEN` | For registering commands | Discord bot token |
| `DISCORD_GUILD_ID` | Optional | Your server ID (commands appear instantly) |
| `DISCORD_ANNOUNCE_WEBHOOK` | Optional | Public-ish channel for "new week is live" posts and the weekly summary. Falls back to `DISCORD_WEBHOOK` |
| `SITE_URL` | Optional | Your public address (e.g. `https://example.com`) if feeds and share links should use a custom domain |
| `RL_SALT` | Optional | Any random string. Salt for the anonymous rate-limit keys (defaults to your admin password) |
| `UPTIMEROBOT_KEY` | Optional | UptimeRobot READ-ONLY API key |
| `UPTIMEROBOT_MONITOR_ID` | Optional | Which monitor to show |

## Discord slash commands (optional)

1. Discord Developer Portal > your app > set **Interactions Endpoint URL** to `https://YOUR-SITE.pages.dev/api/discord`.
2. Open `https://YOUR-SITE.pages.dev/api/discord` in a browser to check the setup.
3. Log in to the admin page and press the register-commands button (or POST to `/api/register` with the `x-admin-password` header).
4. Commands: `/site on|off|status` (off takes an optional message and `minutes` for a countdown), `/weeks`, `/week`, `/progress`, `/archive`, `/addweek`, `/summary`.
   After updating, press "Register Discord commands" again so `/summary` and the `minutes` option appear.

## Privacy note

The only use of an IP address is a salted, one-way hash used as a short-lived key (15 minutes for admin
login attempts, 60 seconds for the contact form) to block password guessing and spam. The real IP is never stored, shown or sent anywhere.

## Your content is safe across updates

Everything you type in the admin panel (weeks, tasks, About text, settings) is stored in Cloudflare KV
(`TRACKER`), **not** in the site files, so uploading new files does not erase it.

- The last 10 previous versions are kept automatically each time you press Save & publish.
  Admin panel > Dashboard > Backup & restore > "Show saved versions" > Restore, then Save & publish.
- If the site can't load your saved content, it shows a red warning bar and **blocks saving**, so
  placeholder text can never overwrite your real data.
- Still use "Download backup" before big changes.

## Troubleshooting

**`/api/data` or `/api/health` shows 404**: Cloudflare isn't running the backend. Check on GitHub that there is a
folder called `functions` at the top of the repo (next to `index.html`) containing `_middleware.js` and an `api`
folder. Files sitting loose in the repo root (e.g. a lone `data.js`) do nothing. Fix the structure, commit, wait for the deploy.

**`/api/health` says PROBLEM: the TRACKER KV binding is missing**: add the KV binding named `TRACKER` (Settings > Bindings), then redeploy.

**Red warning bar in the admin panel**: your saved data is NOT deleted; the site just can't reach it. Fix the
binding/functions problem above, reload, and the bar disappears.

## Features added in this version

- **Progress chart** on the Home page (one point per day; built on the server, appears after 2+ days of saves).
- **Task due dates** (admin > Weeks > date box next to each task): shows "Due" / "Overdue" on the week page and an alert on the dashboard.
- **Search** box on Home and All Weeks (weeks, tasks, notes).
- **Copy as text** and **Print** buttons on each week page; "Copy text" also in the admin week editor.
- **Auto-backup to Discord** after saves (at most every 5 minutes) and a "Send backup to Discord" button (Controls tab). Needs `DISCORD_WEBHOOK`.
- **Saved versions** (last 10) and a red warning bar + save block if the saved content can't be loaded.
- Dashboard shows "last published" time, a tab-title dot (●) while you have unsaved changes, and extra System checks
  (Backend functions, Saved content).
- Friendlier empty states (no weeks, no tasks, no notes, no About text, no images).

## What's new in this version

- **Follow along**: `/feed.xml` (Atom) and `/rss.xml`; a **What changed** card on the home page; **Stats & streaks**.
- **Share links**: `/w/5` shows a preview with that week's title, progress and a generated image (`/og/5.png`) when pasted into Discord, Slack or X.
- **Cheers**: one-tap reactions on each week. No accounts. A hashed key limits one cheer per minute and one per week/emoji per hour.
- **Goals** page: tasks can be linked to a goal; progress rolls up. Deadlines and goal targets show on the Timeline and Calendar.
- **Changelog & roadmap** page for the site itself (edit it in the admin "Changelog" tab).
- **Status** page: live check, 24h/7d/30d uptime, 30-day bar chart and incident history (needs `UPTIMEROBOT_KEY`).
- **Admin**: draft and scheduled weeks, "Duplicate last week", week templates, recurring tasks/habits, Markdown notes with live preview, weekly reflection questions, goals editor.
- **Weekly Discord summary** (Site & About tab) and "week is live" announcements.
- **Visitors** can pick an accent colour and turn on *Reduce motion* (the 🎨 button). Skeleton loaders replace the blank screen.
- **Maintenance page**: countdown to a "back at" time, auto-return when the site is switched on, progress snapshot, a little game. Set the time in Controls, or `/site off minutes:30`.

### Scheduled publishing and the weekly summary (no cron needed)
Cloudflare Pages has no cron jobs, so these run whenever `/api/health` or the site is requested (checked at most once a minute). Point your UptimeRobot monitor at `/api/health` (every 5 minutes) and they will fire within minutes of the scheduled time.

### Things to know
- **Drafts and scheduled weeks are private.** The public `/api/data` only returns live weeks; the admin page loads the full data separately with your password.
- Cheers and rate-limit counters are separate from your content, so saving never overwrites them.
- Existing content upgrades automatically: nothing is re-announced and no data needs migrating.
