/* What it looks like when an ability is used (v23): the roar, the flare, the great stroke of ink, and something thrown. Looks only: what an ability does is in game.js.
   All of it is drawn with the particles of vfx.js, so there is nothing new for the graphics chip to get ready for. p = where it starts, d = which way (THREE.Vector3, d of length 1), mine = seen by whoever does it. */
window.CAST = (() => {
'use strict';
const T = window.THREE, V3 = T.Vector3, UP = new V3(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), A = v => [v.x, v.y, v.z], add = o => VFX.add(o), many = (n, f) => { n = Math.max(1, Math.round(n * (VFX.small() ? .5 : 1))); for (let i = 0; i < n; i++) f(i); }, INK = [.010, .010, .016];
const sides = d => { const r = new V3().crossVectors(d, UP); if (r.lengthSq() < .01) r.set(1, 0, 0); r.normalize(); return [r, new V3().crossVectors(r, d).normalize()]; };
const frame = (p, d) => { const [r, u] = sides(d); return { at: (f, x = 0, y = 0) => { const q = p.clone().addScaledVector(d, f).addScaledVector(r, x).addScaledVector(u, y); q.y = Math.max(.05, q.y); return A(q); }, to: (f, x = 0, y = 0) => A(new V3().addScaledVector(d, f).addScaledVector(r, x).addScaledVector(u, y)) }; };

/* a roar: rings of pressed air run away from the mouth, dust is torn along the ground, three claws flash up */
function roar(p, d, mine) {
  const m = p.clone().addScaledVector(d, mine ? .9 : .4), F = frame(m, d), S = new VFX.Show(m, 1);
  S.at(0, () => { VFX.light(F.at(1.4), [1, .55, .20], 24, 5); if (mine) VFX.flash([1, .62, .28], .10);
    for (let i = 0; i < 6; i++) add({ k: i % 3 ? 'ring' : 'shock', p: F.at(1.2 + i * .5, 0, mine ? -.12 : 0), v: F.to(20 - i * 2.4), s: .7, s1: 5.2 + i * .9, t: .55, d: i * .055, c: [1, .66, .30], c1: [1, .24, .05], a: .46 - i * .04, dr: 2.0, in: .10, out: .3 });
    add({ k: 'glow', p: F.at(1.6), s: .5, s1: 3.4, t: .30, c: [1, .52, .16], a: .30 });
    many(34, () => { const a = rnd(-1, 1), q = F.at(rnd(.6, 3), a * 1.3); q[1] = rnd(.08, .35); add({ k: 'puff', p: q, v: F.to(rnd(4, 14), a * rnd(1, 6), rnd(.1, .9)), s: .25, s1: rnd(1, 2), t: rnd(.5, 1.1), d: rnd(0, .12), c: [.78, .70, .60], add: 0, a: .34, dr: 2.8, vr: rnd(-1, 1) }); }); });
  for (let i = 0; i < 2; i++) S.at(.06 + i * .10, () => add({ k: 'claw', p: F.at(mine ? 2.6 : 1.5, i ? .45 : -.45, .10), s: 1.5, s1: 2.5, t: .36, r: i ? 2.2 : -.65, c: [1, .95, .82], c1: [1, .22, .06], a: .95, in: .02, out: .3 }));
}

/* a flare: a spark flies out, bursts into white light and rains down; far = how far it gets */
function flare(p, d, far, mine) {
  const q = p.clone().addScaledVector(d, far), D = Math.min(.30, .07 + far * .013), S = new VFX.Show(q, D + 1.7), h = new V3(), Q = A(q); q.y = Math.max(.6, q.y);
  S.run(0, D, k => { h.lerpVectors(p, q, k); h.y += Math.sin(k * Math.PI) * .3; add({ k: 'glow', p: A(h), s: .42, s1: .10, t: .13, c: [1, .95, .74] }); add({ k: 'puff', p: A(h), s: .06, s1: .4, t: .8, c: [.86, .86, .84], add: 0, a: .4 }); });
  S.at(D, () => { VFX.flash([1, .98, .90], mine ? .5 : .3); VFX.light(Q, [1, .96, .84], 90, 2.4, .25); add({ k: 'star', p: Q, s: .8, s1: 5.5, t: .55, c: [1, 1, .95], r: 0, out: .2 }); add({ k: 'glow', p: Q, s: 7, s1: 2.4, t: 1.1, c: [1, .95, .76], a: .9 }); add({ k: 'shock', p: Q, s: .5, s1: 8, t: .5, c: [1, 1, .9], c1: [1, .8, .4], a: .6 });
    many(46, () => { const v = new V3(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 9)); add({ k: 'spark', p: Q, v: [v.x, v.y + 1.5, v.z], s: rnd(.05, .10), s1: .015, t: rnd(.7, 1.5), c: [1, .97, .82], c1: [1, .58, .18], g: 6, dr: 1.3, m: 'along', st: .10 }); }); });
  S.run(D, D + 1.2, k => { if (Math.random() < .7) add({ k: 'star', p: [Q[0] + rnd(-.1, .1), Q[1] - k * k * .9, Q[2] + rnd(-.1, .1)], s: 1.8 * (1 - k * .8), t: .07, c: [1, .97, .84], a: .8 * (1 - k), r: rnd(0, 1) }); });
}

/* one great stroke of the brush across everything one sees, wet and thick in the middle, dry at its end */
function stroke(p, d, mine, far = 9) { // far: how much room there is in front; close to a wall it is drawn nearer and smaller, which looks the same
  const Z = Math.min(1, Math.max(.18, (far - .5) / 6)), wide = mine ? 6.4 : 3.6, F0 = frame(p, d), F = { at: (f, x, y) => F0.at(f * Z, x * Z, y * Z), to: (f, x, y) => F0.to(f * Z, x * Z, y * Z) }, add = o => VFX.add(Object.assign(o, { s: o.s * Z, s1: o.s1 == null ? undefined : o.s1 * Z })), S = new VFX.Show(p, 1.8), n = VFX.small() ? 30 : 46, at = k => [(k * 2 - 1) * wide, -.55 + 1.7 * k + 1.0 * Math.sin(k * Math.PI)], D = .30;
  for (let i = 0; i < n; i++) { const k = i / (n - 1), [x, y] = at(k), w = .45 + 1.5 * Math.sin(Math.PI * Math.min(1, k * .85 + .10));
    S.at(k * D, () => { add({ k: 'puff', p: F.at(5.6, x, y), s: w * 1.9, s1: w * 2.3, t: 1.25 - k * .3, c: INK, add: 0, a: .98, in: .02, out: .5 }); if (i % 3 === 0) add({ k: 'blot', p: F.at(5.5, x + rnd(-.2, .2), y + rnd(-.3, .3)), s: w * 1.05, s1: w * 1.35, t: 1.2 - k * .3, c: INK, add: 0, a: .96, in: .02, out: .55 });
      if (k > .45) add({ k: 'stroke', p: F.at(5.4, x + .3, y + .1), s: w * 2.4, s1: w * 2.6, t: 1.0, r: .42 - k * .5, c: INK, add: 0, a: .9, in: .02, out: .5 });
      many(3, () => add({ k: 'blot', p: F.at(5.3, x, y), v: F.to(rnd(-1, 1), rnd(-2.5, 4), rnd(-1, 4.5)), s: rnd(.05, .20), t: rnd(.5, 1.1), c: INK, add: 0, a: .95, g: 7 })); if (i % 4 === 0) add({ k: 'spark', p: F.at(5.2, x, y), v: F.to(0, rnd(1, 4), rnd(0, 2)), s: .07, s1: .01, t: .8, c: [1, .78, .30], m: 'along', st: .2, g: 3 }); }); }
}
/* what it does to somebody: ink in the face, or stars */
function hit(p, ink) { const q = [p.x, p.y + 1.62, p.z]; if (ink) { add({ k: 'blot', p: q, s: .5, s1: 1.5, t: .9, c: INK, add: 0, a: .96, in: .02 }); many(12, () => add({ k: 'blot', p: q, v: [rnd(-3, 3), rnd(0, 4), rnd(-3, 3)], s: rnd(.05, .16), t: rnd(.4, .9), c: INK, add: 0, a: .95, g: 8 })); } else { add({ k: 'star', p: q, s: .4, s1: 1.7, t: .35, c: [1, .96, .75] }); many(8, () => add({ k: 'spark', p: q, v: [rnd(-3, 3), rnd(0, 3), rnd(-3, 3)], s: .06, s1: .01, t: rnd(.3, .6), c: [1, .90, .5], m: 'along', st: .15 })); } }

/* thrown from the hand a to the ground b, in a bow; gives the seconds it takes */
function toss(a, b, col, ink) {
  const far = a.distanceTo(b), D = Math.min(.34, .09 + far * .011), bow = Math.min(1.5, .2 + far * .06), S = new VFX.Show(b, D + .1), q = new V3(), c = new T.Color(col), C = ink ? INK : [c.r, c.g * .85, c.b], G = [b.x, .07, b.z];
  S.run(0, D, k => { q.lerpVectors(a, b, k); q.y += 4 * bow * k * (1 - k); const Q = A(q); if (ink) add({ k: 'blot', p: Q, s: .30, s1: .16, t: .22, c: INK, add: 0, a: .96, in: .01 }); else { add({ k: 'glow', p: Q, s: .50, s1: .12, t: .12, c: C, a: 1 }); add({ k: 'star', p: Q, s: .22, t: .05, c: [1, .95, .8] }); } add({ k: 'puff', p: Q, s: .10, s1: .42, t: .5, c: ink ? INK : C, add: 0, a: .45, in: .02 }); });
  S.at(D, () => { add({ k: ink ? 'blot' : 'shock', p: G, m: 'flat', s: .6, s1: ink ? 3.4 : 5, t: .4, c: C, add: ink ? 0 : 1, a: .7 }); many(12, () => { const v = rnd(0, 6.28), w = rnd(3, 6); add({ k: 'puff', p: [G[0], .2, G[2]], v: [Math.cos(v) * w, rnd(.3, 1.6), Math.sin(v) * w], s: .3, s1: 1.1, t: rnd(.35, .6), c: ink ? INK : C, add: 0, a: .5, dr: 4 }); }); });
  return D;
}
return { roar, flare, stroke, hit, toss };
})();
