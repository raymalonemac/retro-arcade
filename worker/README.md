# RETRO//ARCADE score server (Cloudflare Worker + D1)

Free on Cloudflare's plan. It stores the 3-letter high scores (with the player's country, which
Cloudflare provides) and counts game starts for the stats page. No cookies, no addresses: IPs are
only kept as a short one-way hash to slow down spam.

1. Cloudflare dashboard → **Storage & Databases → D1** → Create database, name it `arcade-scores`.
   (No SQL needed: the Worker creates its tables on first run.)
2. **Workers & Pages → Create → Worker**, name it `retro-arcade-scores` → Deploy → **Edit code**,
   paste `worker.js`, **Deploy**.
3. Worker → **Settings → Bindings → Add → D1 database**: variable name `DB`, pick `arcade-scores`.
4. Copy the Worker address (for example `https://retro-arcade-scores.YOURNAME.workers.dev`) into
   `shared/config.js` in this repo, and push.

Until step 4 is done, every game keeps its top 5 on the device it's played on.

Check it works: open `https://retro-arcade-scores.YOURNAME.workers.dev/stats` and you should see JSON.
