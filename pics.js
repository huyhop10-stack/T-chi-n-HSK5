/* Pictures on their way to the graphics chip (v16).
   Unpacked, a picture of 2048 x 2048 takes 16 MB. About thirty of them used to be unpacked at once and then kept: 700 MB, enough for an iPhone to throw the page away in the middle of a match.
   Now the files come side by side, but they are unpacked one after the other, handed to the chip at once, and their copy in the page is let go.
   When the chip has forgotten one (freed on purpose, or the phone was in a pocket) it is fetched again from where it came from. */
(() => {
'use strict';
const T = window.THREE, small = () => !!(window.WORLD && WORLD.small); let busy = 0; const line = [], nap = ms => new Promise(r => setTimeout(r, ms));
function pump() { while (line.length && busy < (small() ? 1 : 3)) { busy++; line.shift()().finally(() => { busy--; pump(); }); } }
const inTurn = f => new Promise((ok, no) => { line.push(() => f().then(ok, no)); pump(); });
async function file(src) { // an address, or a function that brings a Blob
  for (let k = 0; ; k++) try { if (typeof src === 'function') return await src(k); const r = await fetch(src + (k ? '?' + k : '')); if (!r.ok) throw new Error(r.status); return await r.blob(); } catch (e) { if (k >= 2) throw new Error('picture ' + (typeof src === 'function' ? '' : src)); await nap(600 * (k + 1)); }
}
function close(i) { if (!i) return; if (i.close) i.close(); else if (i.getContext) i.width = i.height = 0; else if (i.tagName === 'IMG') { const u = i.src; i.onload = i.onerror = null; i.removeAttribute('src'); if (u.slice(0, 5) === 'blob:') URL.revokeObjectURL(u); } }
/* fit(width, height): how much smaller the picture should be (1 = as it is) */
async function unpack(blob, fit) {
  const i = new Image(); i.src = URL.createObjectURL(blob); try { await i.decode(); } catch (e) { if (!window.createImageBitmap) throw e; close(i); return createImageBitmap(blob); }
  const f = fit ? fit(i.naturalWidth, i.naturalHeight) : 1; if (f >= 1) return i;
  const c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * f); c.height = Math.round(i.naturalHeight * f); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); close(i); return c;
}
const open = async (src, fit) => { const b = await file(src); return inTurn(() => unpack(b, fit)); }; // for whoever wants to read the dots; give it back with close()
const grey = [null, null]; function stub(colour) { const k = colour ? 1 : 0; if (grey[k]) return grey[k]; const c = document.createElement('canvas'); c.width = c.height = 1; if (!k) { const g = c.getContext('2d'); g.fillStyle = '#8080c0'; g.fillRect(0, 0, 1, 1); } return grey[k] = c; } // stands in while a picture is away: nothing at all for colours, a flat surface for the others
let sink = null; const count = { on: 0, again: 0 };
function care(t, src, fit) { // from now on the picture of t is only here while it is needed
  const u = t.userData.pic = { src, fit, gone: false, need: false, p: null }, colour = t.encoding === T.sRGBEncoding;
  t.onUpdate = () => { if (u.gone) { u.need = true; back(t); return; } const i = t.source.data; if (!i || i.width * i.height < 70000) return; u.gone = true; u.need = false; count.on++; t.source.data = stub(colour); close(i); };
  t.addEventListener('dispose', () => { if (u.gone) u.need = true; });
}
function back(t) { // brings the picture of t back if the chip no longer has it
  const u = t && t.userData && t.userData.pic; if (!u || !u.need) return u && u.p || Promise.resolve(); if (u.p) return u.p;
  return u.p = (async () => { try { const b = await file(u.src); await inTurn(async () => { const i = await unpack(b, u.fit); if (!u.need) return close(i); t.dispose(); u.gone = u.need = false; t.source.data = i; t.needsUpdate = true; count.again++; if (sink) sink(t); }); } catch (e) {} finally { u.p = null; } })();
}
async function texture(src, o = {}) {
  const b = await file(src); return inTurn(async () => {
    const t = new T.Texture(await unpack(b, o.fit)); t.flipY = false; t.encoding = o.srgb ? T.sRGBEncoding : T.LinearEncoding; if (o.set) o.set(t); t.anisotropy = o.aniso || 1; care(t, src, o.fit); t.needsUpdate = true; if (sink) { sink(t); await nap(0); } return t; });
}
window.PICS = { open, close, texture, back, count, set sink(f) { sink = f; } }; // sink: stage.js puts a fresh picture on the chip while nobody is playing
})();
