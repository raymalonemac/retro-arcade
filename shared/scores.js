/* RETRO//ARCADE high scores, shared by every game.
   - Watches the game (window.__arcadeState) for game starts and game overs.
   - Game over with a top-5 score: classic 3-letter initials entry (keyboard, mouse or touch).
   - Title screen: TOP 5 board with country flags.
   - Talks to the score server set in shared/config.js; without one, scores stay on this device.
   Load with: <script src="../../shared/config.js"></script><script src="../../shared/scores.js" data-game="ID"></script> */
(function () {
  var me = document.currentScript, GAME = me && me.getAttribute('data-game');
  if (!GAME) return;
  var NO_SCORES = me.getAttribute('data-noscores') === '1';    // e.g. puzzle games: count plays only
  function api() { return (window.ARCADE_SCORES_URL || '').replace(/\/+$/, ''); }
  var LS = 'arcade-top-' + GAME;

  /* ---------- helpers ---------- */
  function flag(cc) {
    cc = String(cc || '').toUpperCase();
    if (!/^[A-Z]{2}$/.test(cc)) return '🏳️';
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65);
  }
  function localCountry() { var r = (navigator.language || '').split('-')[1]; return r && r.length === 2 ? r.toUpperCase() : ''; }
  function loadLocal() { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } }
  function saveLocal(l) { try { localStorage.setItem(LS, JSON.stringify(l)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }

  var top = loadLocal();
  function fetchTop() {
    if (!api()) { top = loadLocal(); renderBoard(); return; }
    fetch(api() + '/top?game=' + GAME, { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (d) { top = d.top || []; renderBoard(); }).catch(function () { top = loadLocal(); renderBoard(); });
  }
  function qualifies(score) { return score > 0 && (top.length < 5 || score > top[top.length - 1].score); }
  function addLocal(entry) {
    var l = loadLocal(); l.push(entry);
    l.sort(function (a, b) { return b.score - a.score || a.ts - b.ts; }); l = l.slice(0, 5); saveLocal(l); top = l;
  }
  function submit(name, score, done) {
    var entry = { name: name, score: score, country: localCountry(), ts: Date.now() };
    if (!api()) { addLocal(entry); done(entry); return; }
    fetch(api() + '/score', { method: 'POST', body: JSON.stringify({ game: GAME, name: name, score: score }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.top) { top = d.top; entry.country = d.country || entry.country; } else addLocal(entry); done(entry); })
      .catch(function () { addLocal(entry); done(entry); });
  }
  function countPlay() {
    if (!api()) return;
    try { fetch(api() + '/play', { method: 'POST', keepalive: true, body: JSON.stringify({ game: GAME }) }); } catch (e) {}
  }

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#wrap{position:relative}',
    '.hs-board{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:20;pointer-events:none;',
    ' min-width:280px;padding:12px 18px 10px;border-radius:14px;background:rgba(8,6,20,.62);border:1px solid rgba(255,255,255,.14);',
    ' backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#fff;',
    ' box-shadow:0 10px 40px rgba(0,0,0,.45);opacity:0;transition:opacity .4s ease}',
    '.hs-board.show{opacity:1}',
    '.hs-board h4{margin:0 0 8px;text-align:center;font-size:13px;letter-spacing:.35em;color:#ffd27a;text-shadow:0 0 12px rgba(255,210,122,.6)}',
    '.hs-row{display:grid;grid-template-columns:28px 34px 56px 1fr;align-items:center;gap:6px;font-size:16px;line-height:1.7}',
    '.hs-row .r{color:#8a86a8}.hs-row .f{font-size:18px}.hs-row .n{letter-spacing:.2em;font-weight:700}.hs-row .s{text-align:right;color:#5fe8ff;font-weight:700}',
    '.hs-row.me{color:#ffe14f;animation:hsblink .5s steps(1) infinite}@keyframes hsblink{50%{opacity:.35}}',
    '.hs-empty{text-align:center;font-size:12px;color:#8a86a8;padding:6px 0}',
    '.hs-entry{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;',
    ' background:rgba(4,3,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#fff;touch-action:none}',
    '.hs-card{text-align:center;padding:26px 30px;border-radius:20px;background:rgba(14,10,32,.9);border:1px solid rgba(95,232,255,.35);box-shadow:0 0 50px rgba(95,232,255,.15)}',
    '.hs-card .t{font-size:clamp(20px,4vw,34px);font-weight:800;letter-spacing:.12em;color:#ffe14f;text-shadow:0 0 18px rgba(255,225,79,.6)}',
    '.hs-card .sc{margin:6px 0 4px;font-size:clamp(18px,3.4vw,28px);color:#5fe8ff;font-weight:700}',
    '.hs-card .p{font-size:12px;letter-spacing:.3em;color:#a9a5c8;margin-bottom:16px}',
    '.hs-slots{display:flex;gap:14px;justify-content:center;align-items:center}',
    '.hs-slot{display:flex;flex-direction:column;align-items:center;gap:6px}',
    '.hs-slot button{width:56px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font-size:18px;cursor:pointer}',
    '.hs-slot button:active{background:rgba(95,232,255,.25)}',
    '.hs-ch{width:56px;height:70px;display:flex;align-items:center;justify-content:center;font-size:46px;font-weight:800;border-radius:12px;',
    ' background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.15);cursor:pointer}',
    '.hs-ch.on{border-color:#5fe8ff;color:#5fe8ff;box-shadow:0 0 18px rgba(95,232,255,.45);animation:hsblink .7s steps(1) infinite}',
    '.hs-flag{font-size:44px;margin-left:6px}',
    '.hs-ok{margin-top:18px;padding:12px 34px;border-radius:12px;border:2px solid #ffe14f;background:transparent;color:#ffe14f;font:800 18px ui-monospace,Menlo,monospace;letter-spacing:.25em;cursor:pointer}',
    '.hs-ok:active{background:rgba(255,225,79,.2)}',
    '.hs-help{margin-top:12px;font-size:11px;color:#8a86a8;letter-spacing:.06em}'
  ].join('');
  document.head.appendChild(css);

  var wrap = null;
  function host() { return wrap || (wrap = document.getElementById('wrap') || document.body); }

  /* ---------- TOP 5 board (title screen) ---------- */
  var board = document.createElement('div');
  board.className = 'hs-board';
  var highlight = -1;
  function renderBoard() {
    var rows = top.map(function (t, i) {
      return '<div class="hs-row' + (i === highlight ? ' me' : '') + '"><span class="r">' + (i + 1) + '.</span><span class="f">' + flag(t.country) +
        '</span><span class="n">' + esc(t.name) + '</span><span class="s">' + fmt(t.score) + '</span></div>';
    }).join('');
    board.innerHTML = '<h4>TOP 5</h4>' + (rows || '<div class="hs-empty">NO SCORES YET · BE THE FIRST</div>');
  }
  renderBoard();

  /* ---------- initials entry ---------- */
  var CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var entry = null;
  function openEntry(score) {
    var last = 'AAA';
    try { last = localStorage.getItem('arcade-initials') || 'AAA'; } catch (e) {}
    entry = { score: score, name: last.split(''), pos: 0, el: document.createElement('div'), t: Date.now() };
    entry.el.className = 'hs-entry';
    entry.el.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    entry.el.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    host().appendChild(entry.el);
    drawEntry();
  }
  function drawEntry() {
    var e = entry;
    e.el.innerHTML = '<div class="hs-card"><div class="t">NEW HIGH SCORE!</div><div class="sc">' + fmt(e.score) + '</div><div class="p">ENTER YOUR INITIALS</div>' +
      '<div class="hs-slots">' + e.name.map(function (c, i) {
        return '<div class="hs-slot"><button data-up="' + i + '">▲</button><div class="hs-ch' + (i === e.pos ? ' on' : '') + '" data-pos="' + i + '">' + c +
          '</div><button data-dn="' + i + '">▼</button></div>';
      }).join('') + '<span class="hs-flag">' + flag(localCountry()) + '</span></div>' +
      '<button class="hs-ok">OK</button><div class="hs-help">↑ ↓ change · ← → move · type letters · Enter to save</div></div>';
    e.el.querySelectorAll('[data-up]').forEach(function (b) { b.onclick = function () { cycle(+b.dataset.up, 1); }; });
    e.el.querySelectorAll('[data-dn]').forEach(function (b) { b.onclick = function () { cycle(+b.dataset.dn, -1); }; });
    e.el.querySelectorAll('[data-pos]').forEach(function (b) { b.onclick = function () { entry.pos = +b.dataset.pos; drawEntry(); }; });
    e.el.querySelector('.hs-ok').onclick = finish;
  }
  function cycle(i, d) { var k = CH.indexOf(entry.name[i]); entry.name[i] = CH[(k + d + CH.length) % CH.length]; entry.pos = i; drawEntry(); }
  function finish() {
    if (!entry) return;
    var e = entry, name = e.name.join('');
    entry = null;
    try { localStorage.setItem('arcade-initials', name); } catch (er) {}
    e.el.querySelector('.hs-card').innerHTML = '<div class="t">SAVING…</div>';
    submit(name, e.score, function (saved) {
      highlight = -1;
      for (var i = 0; i < top.length; i++) if (top[i].name === name && top[i].score === e.score) { highlight = i; break; }
      renderBoard();
      e.el.querySelector('.hs-card').innerHTML = '<div class="t">HALL OF FAME</div><div style="margin-top:14px;text-align:left">' + board.innerHTML.replace('<h4>TOP 5</h4>', '') + '</div>';
      setTimeout(function () { if (e.el.parentNode) e.el.parentNode.removeChild(e.el); highlight = -1; renderBoard(); }, 4500);
    });
  }
  // the entry screen takes the keyboard while it's open (before the game sees the keys)
  window.addEventListener('keydown', function (ev) {
    if (!entry) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var k = ev.key, c = ev.code;
    if (c === 'ArrowUp') cycle(entry.pos, 1);
    else if (c === 'ArrowDown') cycle(entry.pos, -1);
    else if (c === 'ArrowLeft') { entry.pos = Math.max(0, entry.pos - 1); drawEntry(); }
    else if (c === 'ArrowRight') { entry.pos = Math.min(2, entry.pos + 1); drawEntry(); }
    else if (c === 'Enter' || c === 'Space') { if (entry.pos < 2 && c === 'Space') { entry.pos++; drawEntry(); } else finish(); }
    else if (c === 'Backspace') { entry.pos = Math.max(0, entry.pos - 1); drawEntry(); }
    else if (k && k.length === 1 && /[a-z0-9]/i.test(k)) { entry.name[entry.pos] = k.toUpperCase(); if (entry.pos < 2) entry.pos++; drawEntry(); }
  }, true);
  window.addEventListener('keyup', function (ev) { if (entry) { ev.stopImmediatePropagation(); } }, true);

  /* ---------- watch the game ---------- */
  var prev = 'attract', lastScore = 0;
  function tick() {
    var st = null;
    try { st = window.__arcadeState && window.__arcadeState(); } catch (e) {}
    if (st) {
      if (st.mode === 'play' && prev !== 'play') countPlay();
      if (st.mode === 'play' && typeof st.score === 'number') lastScore = st.score;
      if (!NO_SCORES && prev === 'play' && st.mode === 'over' && !entry) {
        var sc = typeof st.score === 'number' ? st.score : lastScore;
        if (qualifies(sc)) openEntry(sc);
      }
      prev = st.mode;
      var showBoard = !NO_SCORES && st.mode === 'attract' && !entry;
      if (showBoard && !board.parentNode) host().appendChild(board);
      board.classList.toggle('show', showBoard);
    }
    if (entry && Date.now() - entry.t > 45000) finish();              // don't block the machine forever
  }
  setInterval(tick, 150);
  fetchTop();
  setInterval(function () { if (prev === 'attract' && !entry) fetchTop(); }, 60000);
})();
