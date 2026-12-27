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
const once = src => { let p = null; return k => p && !k ? p : p = fetch(src + (k ? '?' + k : '')).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }); }; // a small file that two want at the same time travels once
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
/* ---- shapes: json files whose long lists of numbers travel as steps from one to the next, all of them squeezed together once (tools/pack/pack.py). json(address) = the file with these lists as plain bytes again ---- */
const raw = s => { const b = atob(s), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; };
async function swell(u) { if (window.DecompressionStream) try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch (e) {} return byHand(u); }
function byHand(s) { // for browsers from before 2023
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  let out = new Uint8Array(s.length * 8), n = 0, p = 2, b = 0, c = 0, end = 0; const bits = k => { while (c < k) { b |= s[p++] << c; c += 8; } const v = b & (1 << k) - 1; b >>>= k; c -= k; return v; }, room = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o; } };
  const tree = L => { const N = new Uint16Array(16), O = new Uint16Array(17), S = new Uint16Array(L.length); L.forEach(l => { N[l]++; }); N[0] = 0; for (let i = 1; i < 16; i++) O[i + 1] = O[i] + N[i]; L.forEach((l, i) => { if (l) S[O[l]++] = i; }); return { N, S }; }, sym = t => { let k = 0, f = 0, x = 0; for (let l = 1; l < 16; l++) { k |= bits(1); const m = t.N[l]; if (k - f < m) return t.S[x + k - f]; x += m; f = f + m << 1; k <<= 1; } throw new Error('squeezed file'); };
  while (!end) { end = bits(1); const kind = bits(2); if (!kind) { b = c = 0; const l = s[p] | s[p + 1] << 8; p += 4; room(l); out.set(s.subarray(p, p + l), n); n += l; p += l; continue; } let lt, dt;
    if (kind === 1) { const L = []; for (let i = 0; i < 288; i++) L.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lt = tree(L); dt = tree(Array(30).fill(5)); } else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, C = Array(19).fill(0); for (let i = 0; i < hc; i++) C[OR[i]] = bits(3); const ct = tree(C), L = []; while (L.length < hl + hd) { const k = sym(ct); if (k < 16) L.push(k); else { const v = k === 16 ? L[L.length - 1] : 0; for (let r = k === 16 ? 3 + bits(2) : k === 17 ? 3 + bits(3) : 11 + bits(7); r--;) L.push(v); } } lt = tree(L.slice(0, hl)); dt = tree(L.slice(hl)); }
    for (;;) { const k = sym(lt); if (k < 256) { room(1); out[n++] = k; continue; } if (k === 256) break; const i = k - 257, l = LB[i] + bits(i < 8 || i === 28 ? 0 : (i >> 2) - 1), j = sym(dt), d = DB[j] + bits(j < 4 ? 0 : (j >> 1) - 1); room(l); for (let q = 0; q < l; q++, n++) out[n] = out[n - d]; } }
  return out.subarray(0, n);
}
function steps(z, [t, w, n, o]) { const two = t > 1, out = two ? new Uint16Array(n) : new Uint8Array(n); for (let k = 0, i = o; k < w; k++) { let a = 0; for (let j = k; j < n; j += w, i++) { const v = two ? z[i] | z[i + n] << 8 : z[i]; a += v >>> 1 ^ -(v & 1); out[j] = a; } } return new Uint8Array(out.buffer); } // t: kind of number, w: how many belong together, n: how many in all, o: where they begin
async function json(src) {
  const J = JSON.parse(await (await file(src.replace(/\.json$/, '.z.json'))).text()); if (!J.$pack) return J; const z = await swell(raw(J.$pack)); delete J.$pack;
  const go = o => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object') if (v.$) o[k] = steps(z, v.$); else go(v); } return o; }; return go(J);
}
const bytes = s => typeof s === 'string' ? raw(s) : s; // a list that came as base64, or already as bytes
window.PICS = { json, bytes, byHand, once, open, close, texture, back, count, set sink(f) { sink = f; } }; // sink: stage.js puts a fresh picture on the chip while nobody is playing
})();
