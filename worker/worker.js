// Cloudflare Worker: RETRO//ARCADE high scores + play counts (D1 database bound as DB).
// Pages send plain-text JSON (no preflight). The player's country comes from Cloudflare itself.
//   POST /score  { game, name, score }  -> saves a 3-letter score, returns { ok, rank, top }
//   POST /play   { game }               -> counts one game start
//   GET  /top?game=ID                   -> { top: [{ name, country, score, ts }] }  (top 5)
//   GET  /stats                         -> public numbers for stats.html (no addresses, no cookies)
// Tables are created automatically the first time it runs. IPs are only kept as a short one-way hash
// for rate limiting.

const GAMES = ['deepline', 'shardfield', 'voltrider', 'hivestorm', 'steelhorizon', 'starhold', 'tether'];
const MAX_SCORE = 50000000;                      // anything above this is not a real score
const BOT = /bot|crawl|spider|slurp|headless|preview|fetch|curl|wget|python|httpclient/i;

let ready = false;
async function init(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS scores (id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT NOT NULL, name TEXT NOT NULL, country TEXT, score INTEGER NOT NULL, ts INTEGER NOT NULL, ip TEXT)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS scores_top ON scores (game, score DESC, ts)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plays (id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT NOT NULL, country TEXT, day TEXT NOT NULL, ts INTEGER NOT NULL, ip TEXT)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS plays_day ON plays (day)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS plays_ip ON plays (ip, ts)')
  ]);
  ready = true;
}
async function hashIp(request) {
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('arcade:' + ip));
  return [...new Uint8Array(d)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}
const json = (o, status, cors) => new Response(JSON.stringify(o), { status: status || 200, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
async function top5(env, game) {
  return (await env.DB.prepare('SELECT name, country, score, ts FROM scores WHERE game = ?1 ORDER BY score DESC, ts ASC LIMIT 5').bind(game).all()).results;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = { 'Access-Control-Allow-Origin': '*' };
    if (request.method === 'OPTIONS')
      return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Allow-Headers': '*' } });
    await init(env);
    const now = Date.now(), country = (request.cf && request.cf.country) || '';

    if (request.method === 'POST' && (url.pathname === '/score' || url.pathname === '/play')) {
      if (BOT.test(request.headers.get('User-Agent') || '')) return json({ ok: false }, 403, cors);
      let b = {};
      try { b = JSON.parse(await request.text()); } catch (e) { return json({ ok: false, error: 'bad request' }, 400, cors); }
      const game = String(b.game || '');
      if (!GAMES.includes(game)) return json({ ok: false, error: 'unknown game' }, 400, cors);
      const ip = await hashIp(request);

      if (url.pathname === '/play') {
        const recent = await env.DB.prepare('SELECT COUNT(*) n FROM plays WHERE ip = ?1 AND ts > ?2').bind(ip, now - 10000).first();
        if (recent.n < 5) await env.DB.prepare('INSERT INTO plays (game, country, day, ts, ip) VALUES (?1, ?2, ?3, ?4, ?5)')
          .bind(game, country, new Date(now).toISOString().slice(0, 10), now, ip).run();
        return new Response(null, { status: 204, headers: cors });
      }

      const name = String(b.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
      const score = Math.floor(Number(b.score));
      if (name.length !== 3 || !isFinite(score) || score <= 0 || score > MAX_SCORE) return json({ ok: false, error: 'bad score' }, 400, cors);
      const recent = await env.DB.prepare('SELECT COUNT(*) n FROM scores WHERE ip = ?1 AND ts > ?2').bind(ip, now - 30000).first();
      if (recent.n >= 3) return json({ ok: false, error: 'slow down' }, 429, cors);
      await env.DB.prepare('INSERT INTO scores (game, name, country, score, ts, ip) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(game, name, country, score, now, ip).run();
      const better = await env.DB.prepare('SELECT COUNT(*) n FROM scores WHERE game = ?1 AND score > ?2').bind(game, score).first();
      return json({ ok: true, rank: better.n + 1, country, top: await top5(env, game) }, 200, cors);
    }

    if (request.method === 'GET' && url.pathname === '/top') {
      const game = url.searchParams.get('game') || '';
      if (!GAMES.includes(game)) return json({ top: [] }, 400, cors);
      return json({ top: await top5(env, game) }, 200, cors);
    }

    if (request.method === 'GET' && url.pathname === '/stats') {
      const all = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results;
      const one = async (sql, ...a) => await env.DB.prepare(sql).bind(...a).first();
      const today = new Date(now).toISOString().slice(0, 10);
      const since30 = new Date(now - 29 * 86400000).toISOString().slice(0, 10);
      const tops = {};
      for (const g of GAMES) tops[g] = await top5(env, g);
      return json({
        totals: {
          plays: (await one('SELECT COUNT(*) n FROM plays')).n,
          today: (await one('SELECT COUNT(*) n FROM plays WHERE day = ?1', today)).n,
          week: (await one('SELECT COUNT(*) n FROM plays WHERE ts > ?1', now - 7 * 86400000)).n,
          scores: (await one('SELECT COUNT(*) n FROM scores')).n,
          countries: (await one("SELECT COUNT(DISTINCT country) n FROM (SELECT country FROM plays UNION SELECT country FROM scores) WHERE country <> ''")).n
        },
        perGame: await all('SELECT game, COUNT(*) plays FROM plays GROUP BY game ORDER BY plays DESC'),
        days: await all('SELECT day, COUNT(*) plays FROM plays WHERE day >= ?1 GROUP BY day ORDER BY day', since30),
        countries: await all("SELECT country, COUNT(*) plays FROM plays WHERE country <> '' GROUP BY country ORDER BY plays DESC LIMIT 12"),
        recent: await all('SELECT game, name, country, score, ts FROM scores ORDER BY ts DESC LIMIT 12'),
        tops
      }, 200, cors);
    }
    return new Response('RETRO//ARCADE score server', { headers: cors });
  }
};
