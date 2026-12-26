/* The frame the game is drawn in (v16). Normally it is the page. On a phone held upright (or whose screen is locked upright) the whole game can lie on its side inside the page:
   an iPhone never lets a page hide the bar of the app round it, but lying down the bar sits at one end of the phone and takes nothing from the height of the picture.
   Everything that asks for the size of the screen or for the place of a finger must ask VIEW; the style sheet asks the body (container queries, cqw/cqh, --sl --sr --st --sb for the safe edges). */
(() => {
'use strict';
const R = document.documentElement; let on = false, flip = false;
const upright = () => innerHeight > innerWidth;
window.VIEW = {
  get w() { return on ? innerHeight : innerWidth; }, get h() { return on ? innerWidth : innerHeight; },
  get turned() { return on; }, get flipped() { return flip; }, upright,
  xy: e => !on ? [e.clientX, e.clientY] : flip ? [innerHeight - e.clientY, e.clientX] : [e.clientY, innerWidth - e.clientX], // a finger, in the game's own frame
  set(t, f) { t = !!t; f = !!f; if (t === on && f === flip) return false; on = t; flip = f; R.classList.toggle('turn', on); R.classList.toggle('flip', on && flip); dispatchEvent(new Event('resize')); return true; },
  // true when something round the page takes room away: then there is something to gain
  get framed() { const s = Math.min(screen.width, screen.height), l = Math.max(screen.width, screen.height); return upright() ? innerHeight < l * .97 : innerHeight < s * .97 || innerWidth < l * .97; },
};
/* While the game lies on its side browsers disagree about the way a finger scrolls a list or drags a slider there (parts of the settings did not move at all, sliders stayed where they were touched).
   So there the browser keeps its hands off (touch-action: none in the style sheet) and both are done here. */
let F = null, run = 0;
const room = (e, y) => { const s = getComputedStyle(e), o = y ? s.overflowY : s.overflowX; return (o === 'auto' || o === 'scroll') && (y ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth) > 1; };
const mover = (e, y) => { for (; e && e !== R; e = e.parentElement) if (room(e, y)) return e; return null; };
const slide = (r, x) => { const b = r.getBoundingClientRect(), a = flip ? innerHeight - b.bottom : b.top, t = 16, lo = +r.min || 0, hi = r.max === '' ? 100 : +r.max, st = +r.step || 1, k = Math.max(0, Math.min(1, (x - a - t / 2) / Math.max(1, b.height - t)));
  const v = Math.min(hi, lo + Math.round(k * (hi - lo) / st) * st); if (Math.abs(+r.value - v) < 1e-9) return; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); };
const push = (e, y, d) => { const was = y ? e.scrollTop : e.scrollLeft; if (y) e.scrollTop = was + d; else e.scrollLeft = was + d; return (y ? e.scrollTop : e.scrollLeft) !== was; };
document.addEventListener('touchstart', e => {
  run++; F = null; if (!on || e.touches.length !== 1 || !e.target.closest || e.target.closest('#touch,#abil,#arDrag')) return; const [x, y] = window.VIEW.xy(e.touches[0]), r = e.target.closest('input[type=range]');
  if (r) { F = { r }; slide(r, x); e.preventDefault(); } else F = { x, y, x0: x, y0: y, t: e.timeStamp, v: 0, up: mover(e.target, true), side: mover(e.target, false), e: null };
}, { capture: true, passive: false });
document.addEventListener('touchmove', e => {
  if (!F || !on) return; const [x, y] = window.VIEW.xy(e.touches[0]); if (F.r) { slide(F.r, x); if (e.cancelable) e.preventDefault(); return; }
  if (!F.e) { const dx = Math.abs(x - F.x0), dy = Math.abs(y - F.y0); if (Math.max(dx, dy) < 8) return; F.down = dy >= dx; F.e = F.down ? F.up : F.side; if (!F.e) { F = null; return; } }
  const d = F.down ? F.y - y : F.x - x, dt = Math.max(1, e.timeStamp - F.t); push(F.e, F.down, d); F.v += (d / dt - F.v) * Math.min(1, dt / 40); F.x = x; F.y = y; F.t = e.timeStamp; if (e.cancelable) e.preventDefault();
}, { capture: true, passive: false });
const letGo = e => { const f = F; F = null; if (!f) return; if (f.r) { if (e.changedTouches && e.changedTouches[0]) slide(f.r, window.VIEW.xy(e.changedTouches[0])[0]); f.r.dispatchEvent(new Event('change', { bubbles: true })); return; } if (!f.e || e.type !== 'touchend') return; { const [x, y] = window.VIEW.xy(e.changedTouches[0]); push(f.e, f.down, f.down ? f.y - y : f.x - x); } if (e.timeStamp - f.t > 80) return;
  let v = Math.max(-4, Math.min(4, f.v)), last = 0; const me = ++run; const step = t => { if (me !== run) return; const dt = last ? Math.min(40, t - last) : 16; last = t; if (Math.abs(v) < .02 || !push(f.e, f.down, v * dt) && last && Math.abs(v * dt) >= 1) return; v *= Math.exp(-dt / 325); requestAnimationFrame(step); }; requestAnimationFrame(step); };
document.addEventListener('touchend', letGo, true); document.addEventListener('touchcancel', letGo, true);
})();
