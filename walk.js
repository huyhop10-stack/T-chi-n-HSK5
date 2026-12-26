/* How a player moves among real things (v14): walks up steps, slides round corners, jumps onto low blocks, takes hold of an
   edge and climbs what is higher, sinks into nothing and gets stuck on nothing. Plain numbers only, so it can be tested without
   a page (tools/tests/walk.js). Boxes: { x, z, hx, hz, top, y0 (where it begins, 0 = on the ground), t: 'w' wall, 'c' crate,
   'l' low block, 'p' pillar, temp: made by an ability }. */
(root => {
const R = .34, FOOT = .21, STEP = .47, AIR = .32, TALL = 1.8, LOW = 1.15, GRAV = 17, JUMP = 5.9; // body radius; how far from an edge a foot still stands; what is stepped over on the ground and in the air; heights of the body
const REACH = 1.6, GRAB = .30; // how far above the feet an edge may be to pull oneself up in the air; how close to it one must be
const sgn = v => v < 0 ? -1 : 1, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* ---------- the shape of things: the boxes of content.js as they really look; m = what they are made of ---------- */
const SACK = { cang: ['-16,16', '15,16'], sa: ['18,22', '-16,-14', '16,-14'] }, WOOD = { cang: ['0,-12'], tuyet: ['-27,24', '27,24'] }, STONE = { sa: ['-22,-20', '22,-20'] };
function stuff(id, x, z, t) { const k = x + ',' + z, is = L => (L[id] || []).includes(k); return is(SACK) ? 'sack' : is(STONE) ? 'stone' : t === 'c' || is(WOOD) ? 'wood' : t === 'w' ? 'tile' : 'stone'; }
function shape(id, [x, z, sx, sz, h, t]) {
  const m = stuff(id, x, z, t), b = (kx, kz, y0, top) => ({ x, z, hx: kx, hz: kz, y0, top, t, pad: t === 'w' ? id === 'sa' ? .13 : .08 : 0, m: id === 'tuyet' && t !== 'w' ? 'snow' : m }), // pad: posts, sills and lamps stick out of a wall by this much
     hx = sx / 2, hz = sz / 2;
  if (t === 'p') return id === 'sa' ? [b(1.48, 1.48, 0, .42), b(1.31, 1.31, .42, 2.6), b(1.5, 1.5, 2.6, 3.05)] : [b(.98, .98, 0, .31), b(.88, .88, .31, .52), b(.82, .82, .52, 1.75), b(.96, .96, 1.75, 2.18), b(.60, .60, 2.18, 2.62), b(.79, .79, 2.62, 3)];
  if (id === 'tuyet' && t !== 'w') return [b(hx + .02, hz + .02, 0, h + (h > 2.2 ? .08 : h > 1.5 ? .09 : sx * sz > 7 ? .07 : .045))]; // snow lies on top
  if (t === 'w' && h < 5.5) return [b(hx, hz, 0, id === 'cang' ? h + .22 : id === 'tuyet' ? h + .75 : h)]; // tiled roofs
  return [b(hx, hz, 0, h)];
}

/* ---------- the ground: flat, but snow and sand lie heaped up along the walls ---------- */
let L = null; // { n, half, d: heights in cells of .125 m }
const land = (x, z) => { if (!L) return 0; const u = (x + L.half) / .125 - .5, v = (z + L.half) / .125 - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= L.n - 1 || j >= L.n - 1) return 0; const a = u - i, b = v - j, k = j * L.n + i; return ((L.d[k] * (1 - a) + L.d[k + 1] * a) * (1 - b) + (L.d[k + L.n] * (1 - a) + L.d[k + L.n + 1] * a) * b) * L.k; };

/* ---------- helpers ---------- */
let D = 0, NX = 0, NZ = 0; // result of far(): distance of a point from a box seen from above (negative inside) and the way out
function far(b, x, z) { const dx = x - b.x, dz = z - b.z, ex = Math.abs(dx) - b.hx, ez = Math.abs(dz) - b.hz; if (ex > 0 && ez > 0) { D = Math.hypot(ex, ez); NX = ex / D * sgn(dx); NZ = ez / D * sgn(dz); } else if (ex > ez) { D = ex; NX = sgn(dx); NZ = 0; } else { D = ez; NX = 0; NZ = sgn(dz); } return D; }
let ON_ = null; // what the last under() found: a box or null (the ground)
function under(B, x, z, lim) { let g = land(x, z); ON_ = null; for (const b of B) if (b.top <= lim && b.top > g && far(b, x, z) < FOOT) { g = b.top; ON_ = b; } return g; } // the highest thing below lim that carries a foot here
const room = (B, x, z, y0, y1, r, but) => { for (const b of B) if (b !== but && b.top > y0 && (b.y0 || 0) < y1 && far(b, x, z) < r) return false; return true; };

/* ---------- a state: { x, y, z, vx, vy, vz, ground, low (crouching), off (the eye is still this much away from where the feet are), climb, air (seconds) } ---------- */
/* an edge one could go up to: the way (wx, wz) must point at it */
function ledge(B, s, wx, wz, reach = REACH, near = GRAB) {
  let best = null; for (const b of B) { if (b.t === 'w' || b.t === 'p' || b.temp) continue; const up = b.top - s.y; if (up < .26 || up > reach || best && best.up <= up) continue; if (far(b, s.x, s.z) > R + near || D < -.02) continue; let nx = NX, nz = NZ; if (nx && nz) { if (Math.abs(nx) > Math.abs(nz)) { nx = sgn(nx); nz = 0; } else { nz = sgn(nz); nx = 0; } } if (-(wx * nx + wz * nz) < .5) continue;
    const ex = nx ? b.x + nx * b.hx : clamp(s.x, b.x - b.hx + .12, b.x + b.hx - .12), ez = nz ? b.z + nz * b.hz : clamp(s.z, b.z - b.hz + .12, b.z + b.hz - .12), into = Math.min(.36, nx ? b.hx : b.hz), tx = ex - nx * into, tz = ez - nz * into; // the edge, and where the feet will stand
    if (!room(B, tx, tz, b.top + .06, b.top + TALL, R * .9, b) || !room(B, s.x, s.z, s.y + TALL + .02, b.top + TALL, R * .8, b)) continue; best = { b, up, nx, nz, ex, ez, tx, tz, y: b.top }; }
  return best;
}
function startClimb(s, e) { s.climb = { ...e, t: 0, T: e.up < .75 ? .24 + .18 * e.up : .27 + .26 * e.up, x0: s.x, y0: s.y, z0: s.z, v: Math.hypot(s.vx, s.vz), hang: e.up > .75 }; s.vx = s.vy = s.vz = 0; s.ground = false; return s.climb; }
function doClimb(B, s, dt, wx, wz, max) {
  const c = s.climb; c.t += dt; const k = clamp(c.t / c.T, 0, 1), up = c.hang ? .10 * ss(0, .22, k) + .90 * ss(.16, .86, k) : ss(0, .85, k), go = ss(c.hang ? .52 : .2, 1, k); s.y = c.y0 + (c.y - c.y0) * up; s.x = c.x0 + (c.tx - c.x0) * go; s.z = c.z0 + (c.tz - c.z0) * go;
  if (k < 1) return false; s.climb = null; s.y = c.y; s.ground = true; s.air = 0; const v = Math.min(max, Math.max(1.6, c.v * .8)); s.vx = -c.nx * v * .4 + wx * v * .6; s.vz = -c.nz * v * .4 + wz * v * .6; return true;
}
/* moves one frame. o: { wx, wz (wanted way, length 0-1), max (speed), jump (seconds since the key was pressed), acc (true: the way decides the speed) }. Returns what happened: { land: speed, step: height, jump, climb: 1 begins / 2 done, hit } */
const EV = { land: 0, step: 0, jump: false, climb: 0 };
function step(B, s, dt, o) {
  EV.land = EV.step = EV.climb = 0; EV.jump = false; const wl = Math.hypot(o.wx, o.wz), ux = wl > .01 ? o.wx / wl : 0, uz = wl > .01 ? o.wz / wl : 0; s.off *= Math.exp(-dt * 13); if (Math.abs(s.off) < .0005) s.off = 0;
  if (s.climb) { if (doClimb(B, s, dt, o.wx, o.wz, o.max)) EV.climb = 2; return EV; }
  if (o.acc !== false) { const tx = o.wx * o.max, tz = o.wz * o.max, a = (s.ground ? wl > .01 ? 55 : 70 : 9) * dt, dx = tx - s.vx, dz = tz - s.vz, d = Math.hypot(dx, dz); if (s.ground || wl > .01) { if (d <= a) { s.vx = tx; s.vz = tz; } else { s.vx += dx / d * a; s.vz += dz / d * a; } } }
  if (o.jump < .13 && (s.ground || s.air < .09 && s.vy <= 0)) { s.vy = JUMP; s.ground = false; s.air = .1; EV.jump = true; }
  const n = clamp(Math.ceil(Math.hypot(s.vx, s.vz) * dt / .12), 1, 16), h = dt / n;
  for (let i = 0; i < n; i++) {
    const x0 = s.x, z0 = s.z, up = s.ground ? STEP : s.vy > 2.5 ? .02 : AIR, tall = s.low ? LOW : TALL; s.x += s.vx * h; s.z += s.vz * h;
    for (let it = 0; it < 4; it++) { let hit = false; for (const b of B) { if (b.top <= s.y + up || (b.y0 || 0) >= s.y + tall || far(b, s.x, s.z) >= R + (b.pad || 0) - 1e-4) continue; const r = R + (b.pad || 0), pen = r - D, nx = NX, nz = NZ, was = r - far(b, x0, z0), out = pen - Math.max(0, was - 3 * h); if (out <= 1e-4) continue; // deeper than this step can have caused: let out gently
      s.x += nx * out; s.z += nz * out; hit = true; const vn = s.vx * nx + s.vz * nz; if (vn < 0) { s.vx -= nx * vn; s.vz -= nz * vn; } } if (!hit) break; }
    if (s.ground) { const g = under(B, s.x, s.z, s.y + STEP), d = g - s.y; if (d > -STEP) { if (Math.abs(d) > 1e-5) { s.y = g; s.off -= d; if (Math.abs(d) > .1) EV.step = d; } } else { s.ground = false; s.air = 0; s.vy = 0; } }
    if (!s.ground) { const y0 = s.y; s.y += s.vy * h - GRAV * h * h / 2; s.vy -= GRAV * h; s.air += h; if (s.vy > 0) { for (const b of B) if ((b.y0 || 0) >= y0 + tall - .02 && (b.y0 || 0) < s.y + tall && far(b, s.x, s.z) < R * .8) { s.y = b.y0 - tall; s.vy = 0; } }
      const g = under(B, s.x, s.z, y0 + (s.vy < 2.5 ? AIR : .001)); if (s.y <= g && (s.vy <= 0 || g > y0)) { if (g > y0 + .02) s.off -= g - y0; EV.land = Math.max(.01, -s.vy); s.y = g; s.vy = 0; s.ground = true; s.air = 0; } }
  }
  if (!s.ground && wl > .3 && s.vy > -7) { const e = ledge(B, s, ux, uz); if (e && (e.up > AIR || s.vy < 0)) { startClimb(s, e); EV.climb = 1; } }
  return EV;
}
/* how far a ray goes before it meets a box (or the ground); returns the distance, HIT holds the box and the side */
const HIT = { b: null, nx: 0, ny: 0, nz: 0 };
function ray(B, ox, oy, oz, dx, dy, dz, max) {
  let best = max; HIT.b = null; HIT.nx = HIT.ny = HIT.nz = 0; for (const b of B) { let t0 = 0, t1 = best, a = 0, sg = 0; const lo = [b.x - b.hx, b.y0 || 0, b.z - b.hz], hi = [b.x + b.hx, b.top, b.z + b.hz], o = [ox, oy, oz], d = [dx, dy, dz]; let ok = true;
    for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < lo[i] || o[i] > hi[i]) { ok = false; break; } continue; } let u = (lo[i] - o[i]) / d[i], v = (hi[i] - o[i]) / d[i]; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; a = i; sg = -sgn(d[i]); } if (v < t1) t1 = v; if (t0 > t1) { ok = false; break; } }
    if (ok && t0 < best && t0 > 0) { best = t0; HIT.b = b; HIT.nx = a === 0 ? sg : 0; HIT.ny = a === 1 ? sg : 0; HIT.nz = a === 2 ? sg : 0; } }
  return best;
}
const api = { R, FOOT, STEP, TALL, LOW, REACH, shape, land, under, far: (b, x, z) => far(b, x, z), room, ledge, step, ray, HIT, get on() { return ON_; }, set ground(g) { L = g; }, get ground() { return L; }, state: (x, z) => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, ground: true, low: false, off: 0, climb: null, air: 0 }) };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WALK = api;
})(typeof window !== 'undefined' ? window : globalThis);
