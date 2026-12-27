/* Where the controls of a phone sit (v19, asked for by the user: move every button, two profiles).
   A layout is { id: [ax, x, ay, y, k] }: the middle of the thing, x points from the l(eft) edge, the r(ight) edge or the c(entre), y from the t(op) or the b(ottom), k = how big (1 = as usual).
   Measured from the nearest edge, a layout made on one phone keeps its shape on a wider or a lower screen. Nothing in it = as the style sheet says.
   PADS.apply(layout) puts everything in its place; PADS.edit({...}) is the screen where the fingers move the buttons. */
window.PADS = (() => {
'use strict';
const $ = id => document.getElementById(id), touchy = 'ontouchstart' in window;
const ITEMS = { bFire: ['Bắn', 84], bAds: ['Ống ngắm', 56], bJump: ['Nhảy', 56], bCr: ['Ngồi', 56], bRl: ['Nạp đạn', 56], bSw: ['Đổi vũ khí', 56], bPs: ['Tạm dừng', 44], stick: ['Cần di chuyển', 112], abil: ['Kỹ năng', 0] };
let now = null;
const wide = () => VIEW.w > VIEW.h, r1 = x => Math.round(x * 10) / 10, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* the safe edges of the phone in points, as the style sheet knows them */
function safe() { let p = $('padSafe'); if (!p) { p = document.createElement('div'); p.id = 'padSafe'; p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:var(--st) var(--sr) var(--sb) var(--sl)'; document.body.append(p); } const s = getComputedStyle(p), f = k => parseFloat(s[k]) || 0; return { t: f('paddingTop'), r: f('paddingRight'), b: f('paddingBottom'), l: f('paddingLeft') }; }
/* the place of an element in the game's own frame (which may lie on its side inside the page) */
function rect(e) { const r = e.getBoundingClientRect(); if (!VIEW.turned) return { x: r.left, y: r.top, w: r.width, h: r.height }; return VIEW.flipped ? { x: innerHeight - r.bottom, y: r.left, w: r.height, h: r.width } : { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width }; }
function css(id, L) {
  const [ax, x, ay, y, k] = L, X = ax === 'l' ? `${x}px + var(--sl)` : ax === 'r' ? `100% - ${x}px - var(--sr)` : `50% + ${x}px`, Y = ay === 't' ? `${y}px + var(--st)` : `100% - ${y}px - var(--sb)`, at = `left:calc(${X});top:calc(${Y});right:auto;bottom:auto;`;
  if (id === 'abil') return at + `transform:translate(-50%,-50%) scale(${k});will-change:auto`; /* a layer of its own would be painted at the usual size and then stretched */ if (id === 'stick') return at + `--k:${k}`; const m = r1(ITEMS[id][1] * k / -2); return at + `--k:${k};margin:${m}px 0 0 ${m}px`;
}
const good = L => Array.isArray(L) && L.length === 5 && 'lrc'.includes(L[0]) && 'tb'.includes(L[2]) && [L[1], L[3], L[4]].every(Number.isFinite) && L[4] > .4 && L[4] < 2.5;
/* from a middle in the game's frame to a layout entry, and back */
const toL = (cx, cy, k) => { const s = safe(), w = VIEW.w, h = VIEW.h, ax = cx < w * .4 ? 'l' : cx > w * .6 ? 'r' : 'c', ay = cy < h * .4 ? 't' : 'b'; return [ax, r1(ax === 'l' ? cx - s.l : ax === 'r' ? w - cx - s.r : cx - w / 2), ay, r1(ay === 't' ? cy - s.t : h - cy - s.b), k]; };
function apply(layout) {
  now = layout || null; const on = now && wide();
  for (const id in ITEMS) { const e = $(id); if (!e) continue; const L = on && good(now[id]) ? now[id] : null, c = L ? css(id, L) : ''; e._rest = c; if (e._pad !== c) { e._pad = c; e.style.cssText = c; } }
}
const rest = id => { const e = $(id); e.style.cssText = e._rest || ''; }; // the stick goes back to its place when the finger is lifted
/* which half of the screen moves: the one where the stick rests */
const mirrored = () => !!(now && wide() && good(now.stick) && (now.stick[0] === 'r' || now.stick[0] === 'c' && now.stick[1] > 0));
const stickK = () => now && wide() && good(now.stick) ? now.stick[4] : 1;
addEventListener('resize', () => apply(now));

/* ---- the screen where the buttons are moved ---- */
let E = null; // { draft: [a, b], at, sel, drag, done }
function edit(o) { // o = { layouts: [a, b], at: 0 or 1, abil: html of the four abilities, done(layouts, at) or done(null) }
  if (E) return; const copy = L => L ? JSON.parse(JSON.stringify(L)) : {}; E = { draft: [copy(o.layouts[0]), copy(o.layouts[1])], at: o.at ? 1 : 0, sel: null, drag: null, done: o.done, was: now, abil: $('abil').innerHTML }; if (o.abil) $('abil').innerHTML = o.abil;
  document.body.classList.add('padedit'); $('padEd').classList.add('on'); show(E.at);
}
function close(save) { const x = E; if (!x) return; E = null; pick(null); for (const id in ITEMS) $(id).classList.remove('sel', 'clash'); under(); document.body.classList.remove('padedit'); $('padEd').classList.remove('on', 'busy'); $('abil').innerHTML = x.abil; apply(x.was); x.done(save ? x.draft.map(L => Object.keys(L).length ? L : null) : null, x.at); }
function show(i) { E.at = i; [...$('padWho').children].forEach((b, j) => b.classList.toggle('on', j === i)); apply(E.draft[i]); pick(E.sel && $(E.sel) ? E.sel : null); clash(); }
function pick(id) { if (E) E.sel = id; for (const k in ITEMS) $(k).classList.toggle('sel', k === id); const L = E && id && E.draft[E.at][id]; $('padSize').disabled = !id; $('padSize').value = L ? L[4] : 1; $('padName').textContent = id ? ITEMS[id][0] + ', cỡ:' : 'Kéo từng nút tới chỗ bạn muốn'; $('padEd').classList.toggle('some', !!id); }
/* everything gets its own entry as soon as one thing is moved: a layout never mixes with a later change of the usual places */
function fill() { const D = E.draft[E.at]; for (const id in ITEMS) if (!good(D[id])) { const r = rect($(id)); if (r.w) D[id] = toL(r.x + r.w / 2, r.y + r.h / 2, 1); } return D; }
function place(id, cx, cy, k) { const D = fill(), e = $(id), was = D[id], r = rect(e), q = k / was[4], w = r.w * q, h = r.h * q, s = safe(); cx = clamp(cx, w / 2 + 2 + s.l * .5, VIEW.w - w / 2 - 2 - s.r * .5); cy = clamp(cy, h / 2 + 2, VIEW.h - h / 2 - 2); D[id] = toL(cx, cy, k); apply(D); }
const FIXED = ['mm', 'clock', 'sUs', 'sThem', 'hpN', 'amN']; // what cannot be moved: a button on top of it hides it
function under() { const F = FIXED.map(k => [$(k), $(k) && rect($(k))]).filter(x => x[0] && x[1].w), bad = new Set(), hot = new Set(); for (const id in ITEMS) { if (id === 'stick') continue; const a = rect($(id)); if (!a.w) continue; const cx = a.x + a.w / 2, cy = a.y + a.h / 2; for (const [e, b] of F) { const dx = Math.max(b.x - cx, 0, cx - b.x - b.w), dy = Math.max(b.y - cy, 0, cy - b.y - b.h), over = id === 'abil' ? Math.min(a.w / 2 - dx, a.h / 2 - dy) : a.w / 2 - Math.hypot(dx, dy); if (over > 7) { bad.add(id); hot.add(e.closest('#hud>*')); } } } for (const k of ['mm', 'top', 'hp', 'ammo']) $(k).classList.toggle('hot', !!E && hot.has($(k))); return bad; }
function clash() { const R = Object.keys(ITEMS).map(id => [id, rect($(id))]), low = under(); for (const [id, a] of R) $(id).classList.toggle('clash', low.has(id) || id !== 'stick' && a.w > 0 && R.some(([o, b]) => { if (o === id || o === 'stick' || !b.w) return false; const dx = Math.max(0, Math.abs(a.x + a.w / 2 - b.x - b.w / 2) - (a.w + b.w) / 2), dy = Math.max(0, Math.abs(a.y + a.h / 2 - b.y - b.h / 2) - (a.h + b.h) / 2); if (dx || dy) return false; if (id === 'abil' || o === 'abil') return true; return Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) < (a.w + b.w) / 2 - 3; })); }
function hit(x, y) { let best = null, d0 = 1e9; for (const id in ITEMS) { const r = rect($(id)); if (!r.w) continue; const dx = Math.max(0, Math.abs(x - r.x - r.w / 2) - r.w / 2), dy = Math.max(0, Math.abs(y - r.y - r.h / 2) - r.h / 2), d = Math.hypot(dx, dy) * 100 + Math.hypot(x - r.x - r.w / 2, y - r.y - r.h / 2) * .1 + (id === 'stick' ? 40 : 0); if (Math.hypot(dx, dy) < 12 && d < d0) { d0 = d; best = id; } } return best; }
const start = (x, y) => { const id = hit(x, y); if (!id) { pick(null); return; } pick(id); fill(); const r = rect($(id)); E.drag = { id, dx: r.x + r.w / 2 - x, dy: r.y + r.h / 2 - y, k: E.draft[E.at][id][4] }; pick(id); $('padEd').classList.add('busy'); };
const drag = (x, y) => { const d = E && E.drag; if (d) place(d.id, x + d.dx, y + d.dy, d.k); };
const drop = () => { if (!E) return; E.drag = null; $('padEd').classList.remove('busy'); clash(); };
function init() {
  const ed = $('padEd'), bar = $('padBar'); if (!ed) return; const free = e => E && !bar.contains(e.target);
  if (touchy) {
    ed.addEventListener('touchstart', e => { if (!free(e)) return; if (e.cancelable) e.preventDefault(); if (e.touches.length === 1) start(...VIEW.xy(e.touches[0])); }, { passive: false });
    ed.addEventListener('touchmove', e => { if (E && E.drag) { if (e.cancelable) e.preventDefault(); drag(...VIEW.xy(e.touches[0])); } }, { passive: false }); for (const k of ['touchend', 'touchcancel']) ed.addEventListener(k, e => { if (E && E.drag && !e.touches.length) drop(); });
  } else { ed.addEventListener('pointerdown', e => { if (!free(e)) return; e.preventDefault(); start(...VIEW.xy(e)); }); addEventListener('pointermove', e => { if (E && E.drag) drag(...VIEW.xy(e)); }); addEventListener('pointerup', () => { if (E && E.drag) drop(); }); }
  $('padWho').onclick = e => { const b = e.target.closest('button'); if (b && E) show([...$('padWho').children].indexOf(b)); };
  $('padSize').oninput = e => { if (!E || !E.sel) return; const r = rect($(E.sel)); place(E.sel, r.x + r.w / 2, r.y + r.h / 2, +e.target.value); clash(); };
  $('padStd').onclick = () => { if (!E) return; E.draft[E.at] = {}; E.sel = null; show(E.at); }; $('padMove').onclick = () => bar.classList.toggle('low'); $('padNo').onclick = () => close(false); $('padOk').onclick = () => close(true);
}
init();
return { apply, edit, close, rest, mirrored, stickK, rect, ITEMS, good, get open() { return !!E; }, get draft() { return E && E.draft; } };
})();
