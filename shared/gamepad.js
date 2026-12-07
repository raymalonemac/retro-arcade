/* RETRO//ARCADE game controllers.
   Turns any controller the browser can see into the arcade keys every game already uses,
   so the games themselves don't change. Load it before scores.js:
     <script src="../../shared/gamepad.js"></script>
   - Controllers with the standard layout (Xbox, PlayStation, Switch Pro, MFi…) work right away.
   - Any other controller can be set up once on controller.html; the setup is saved in this
     browser and used by every game on the site.
   - Controllers that act as a keyboard can be set up there too (their keys get translated). */
(function () {
  if (window.ArcadePad) return;

  // Each action sends one arcade key. 'play' sends a coin, then start.
  var ACTIONS = {
    up:    { code: 'ArrowUp',    key: 'ArrowUp',    label: 'Up' },
    down:  { code: 'ArrowDown',  key: 'ArrowDown',  label: 'Down' },
    left:  { code: 'ArrowLeft',  key: 'ArrowLeft',  label: 'Left' },
    right: { code: 'ArrowRight', key: 'ArrowRight', label: 'Right' },
    fire:  { code: 'Space',      key: ' ',          label: 'Fire' },
    bomb:  { code: 'KeyX',       key: 'x',          label: 'Bomb / boost' },
    play:  { code: 'Digit1',     key: '1',          label: 'Start' },
    coin:  { code: 'Digit5',     key: '5',          label: 'Coin' },
    music: { code: 'KeyM',       key: 'm',          label: 'Music' },
    back:  { code: 'Escape',     key: 'Escape',     label: 'Leave full screen' }
  };
  var ORDER = ['up', 'down', 'left', 'right', 'fire', 'bomb', 'play', 'coin', 'music', 'back'];

  // Bindings: { t:'b', i:button, a:action } or { t:'a', i:axis, d:+1|-1, th:threshold, a:action }
  function stick(i, a1, a2) { return [{ t: 'a', i: i, d: -1, th: -0.5, a: a1 }, { t: 'a', i: i, d: 1, th: 0.5, a: a2 }]; }
  var STANDARD = [
    { t: 'b', i: 12, a: 'up' }, { t: 'b', i: 13, a: 'down' }, { t: 'b', i: 14, a: 'left' }, { t: 'b', i: 15, a: 'right' },
    { t: 'b', i: 0, a: 'fire' }, { t: 'b', i: 2, a: 'fire' }, { t: 'b', i: 1, a: 'bomb' }, { t: 'b', i: 3, a: 'bomb' },
    { t: 'b', i: 5, a: 'bomb' }, { t: 'b', i: 4, a: 'music' }, { t: 'b', i: 9, a: 'play' }, { t: 'b', i: 8, a: 'coin' },
    { t: 'b', i: 16, a: 'back' }
  ].concat(stick(0, 'left', 'right'), stick(1, 'up', 'down'));
  // Best guess for controllers without the standard layout, until they're set up.
  var GUESS = [
    { t: 'b', i: 0, a: 'fire' }, { t: 'b', i: 2, a: 'fire' }, { t: 'b', i: 1, a: 'bomb' }, { t: 'b', i: 3, a: 'bomb' },
    { t: 'b', i: 9, a: 'play' }, { t: 'b', i: 8, a: 'coin' }
  ].concat(stick(0, 'left', 'right'), stick(1, 'up', 'down'));

  /* ---------- saved setups ---------- */
  var LS = 'arcade.controls.v1';
  function load() { try { var s = JSON.parse(localStorage.getItem(LS) || '{}'); return { pads: s.pads || {}, keys: s.keys || {} }; } catch (e) { return { pads: {}, keys: {} }; } }
  var store = load();
  function save() { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) {} }
  addEventListener('storage', function (e) { if (e.key === LS) store = load(); });

  function bindsFor(p) {
    return store.pads[p.id] || (p.mapping === 'standard' ? STANDARD : GUESS);
  }

  /* ---------- sending keys to the game ---------- */
  var emitting = false;
  function send(type, a) {
    var A = ACTIONS[a]; if (!A) return;
    emitting = true;
    try {
      document.dispatchEvent(new KeyboardEvent(type, { code: A.code, key: A.key, bubbles: true, cancelable: true }));
    } finally { emitting = false; }
  }
  var held = {};                       // action -> number of inputs holding it
  function press(a) {
    held[a] = (held[a] || 0) + 1;
    if (held[a] > 1) return;
    if (a === 'play') { send('keydown', 'coin'); send('keyup', 'coin'); }
    send('keydown', a);
  }
  function release(a) {
    if (!held[a]) return;
    if (--held[a] > 0) return;
    send('keyup', a);
  }
  function releaseAll() { Object.keys(held).forEach(function (a) { if (held[a]) { held[a] = 1; release(a); } }); }

  /* ---------- reading controllers ---------- */
  var prev = {};                       // pad index -> { id, on: [bool per binding] }
  var api = {
    ACTIONS: ACTIONS, ORDER: ORDER, STANDARD: STANDARD,
    paused: false,                     // the setup screen pauses the game keys while it listens
    pads: function () { return navigator.getGamepads ? Array.prototype.filter.call(navigator.getGamepads(), Boolean) : []; },
    bindsFor: bindsFor,
    hasSetup: function (id) { return !!store.pads[id]; },
    savePad: function (id, binds) { store.pads[id] = binds; save(); prev = {}; releaseAll(); },
    resetPad: function (id) { delete store.pads[id]; save(); prev = {}; releaseAll(); },
    keys: function () { return store.keys; },
    saveKeys: function (map) { store.keys = map; save(); },
    resetKeys: function () { store.keys = {}; save(); },
    active: function (b, p) {
      if (b.t === 'b') { var x = p.buttons[b.i]; return !!x && (x.pressed || x.value > 0.5); }
      var v = p.axes[b.i]; if (v === undefined) return false;
      return b.d > 0 ? v > b.th : v < b.th;
    }
  };

  function poll() {
    var pads = api.pads(), seen = {};
    pads.forEach(function (p) {
      seen[p.index] = 1;
      var P = prev[p.index];
      if (!P || P.id !== p.id) {
        if (P) P.on.forEach(function (on, k) { if (on) release(P.binds[k].a); });
        P = prev[p.index] = { id: p.id, binds: bindsFor(p), on: [] };
        hello(p);
      }
      P.binds.forEach(function (b, k) {
        var on = !api.paused && api.active(b, p);
        if (on !== !!P.on[k]) { P.on[k] = on; on ? press(b.a) : release(b.a); }
      });
    });
    Object.keys(prev).forEach(function (i) {
      if (seen[i]) return;
      prev[i].on.forEach(function (on, k) { if (on) release(prev[i].binds[k].a); });
      delete prev[i];
    });
    requestAnimationFrame(poll);
  }
  if (navigator.getGamepads) requestAnimationFrame(poll);
  addEventListener('blur', function () { prev = {}; releaseAll(); });

  /* ---------- controllers that act as a keyboard ---------- */
  function onKey(e) {
    if (emitting || api.paused) return;
    var a = store.keys[e.code || e.key];
    if (!a || !ACTIONS[a]) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    e.type === 'keydown' ? press(a) : release(a);
  }
  addEventListener('keydown', onKey, true);
  addEventListener('keyup', onKey, true);

  /* ---------- a short note when a controller connects (games only) ---------- */
  var shown = {};
  function hello(p) {
    if (shown[p.id] || document.body.hasAttribute('data-no-pad-note')) return;
    shown[p.id] = 1;
    var ready = p.mapping === 'standard' || store.pads[p.id];
    var name = p.id.replace(/\s*\(.*$/, '').replace(/\s*(Extended Gamepad|Gamepad)$/i, '').slice(0, 32) || 'Controller';
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;' +
      'padding:9px 16px;border-radius:6px;background:rgba(6,3,16,.88);border:1px solid ' + (ready ? '#3dffd0' : '#ffd27a') + ';' +
      'color:#f2ecff;font:12px/1.5 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;' +
      'pointer-events:none;transition:opacity .6s;text-align:center;max-width:90vw';
    el.textContent = ready ? name + ' ready · Start to play' : name + ' connected · set it up at retro-arcade/controller.html';
    document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; }, ready ? 3000 : 6000);
    setTimeout(function () { el.remove(); }, ready ? 3700 : 6700);
  }

  window.ArcadePad = api;
})();
