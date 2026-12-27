/* The player's own hands with moving fingers, for melee weapons. Shapes: people/<id>_arm.json (right arm of the same person; the
   left one is its mirror image). Everything here is in the space of the hands' camera: x right, y up, -z forward, metres. */
window.HANDS = (() => {
const T = window.THREE, V3 = T.Vector3, Qn = T.Quaternion, M4 = T.Matrix4, D2R = Math.PI / 180, lib = {}, jobs = {};
const bytes = PICS.bytes, arr = (s, A) => new A(bytes(s).buffer);
const basis = (l, d, n) => new Qn().setFromRotationMatrix(new M4().makeBasis(l, d, n));
function load(id) {
  return jobs[id] || (jobs[id] = PICS.json(`people/${id}_arm.json`).then(J => {
    const n = J.n, q = arr(J.pos, Uint16Array), nr = arr(J.nor, Int8Array), c = arr(J.col, Uint8Array), ix = arr(J.idx, Uint16Array), uv = new T.BufferAttribute(arr(J.uv, Uint16Array), 2, true), ji = new T.BufferAttribute(arr(J.ji, Uint8Array), 4), jw = new T.BufferAttribute(arr(J.jw, Uint8Array), 4, true), col = new Uint8Array(n * 3); for (let i = 0; i < n; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c[i];
    const L = lib[id] = { id, side: {} };
    for (const s of 'RL') { const m = s === 'R' ? 1 : -1, g = new T.BufferGeometry(), p = new Float32Array(n * 3), nn = new Int8Array(n * 3), tri = new Uint16Array(ix);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const k = i * 3 + j; p[k] = (J.lo[j] + q[k] / 65535 * (J.hi[j] - J.lo[j])) * (j ? 1 : m); nn[k] = nr[k] * (j ? 1 : m); }
      if (m < 0) for (let i = 0; i < tri.length; i += 3) { const a = tri[i]; tri[i] = tri[i + 1]; tri[i + 1] = a; }
      g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3, true)); g.setAttribute('uv', uv); g.setAttribute('color', new T.BufferAttribute(col, 3, true)); g.setAttribute('skinIndex', ji); g.setAttribute('skinWeight', jw); g.setIndex(new T.BufferAttribute(tri, 1)); g.boundingSphere = new T.Sphere(new V3(), 9);
      const J0 = J.joints.map(j => new V3(j[1] * m, j[2], j[3])), tip = J.tips.map(t => new V3(t[0] * m, t[1], t[2])), H = J0[2], f = k => J0[3 + k * 3]; // finger k = 0 thumb .. 4 little
      const d = new V3(), l = new V3().subVectors(f(1), f(4)).normalize(); for (let k = 1; k < 5; k++) d.add(f(k)).sub(H); d.normalize(); l.addScaledVector(d, -l.dot(d)).normalize(); const nrm = new V3().crossVectors(l, d).multiplyScalar(m); // l: towards the thumb, d: from the wrist to the knuckles, nrm: out of the palm
      const R = { m, g, J0, tip, par: J.joints.map(j => j[0]), l, d, n: nrm, ax: new V3().crossVectors(d, nrm), sp: new V3().crossVectors(d, l), a: J0[0].distanceTo(J0[1]), c: J0[1].distanceTo(J0[2]) };
      R.loc = p => { const v = new V3().subVectors(p, H); return [v.dot(l), v.dot(d), v.dot(nrm)]; }; // a point seen from the wrist: towards the thumb, along the hand, out of the palm
      R.F = [1, 2, 3, 4].map(k => [f(k), J0[4 + k * 3], J0[5 + k * 3], tip[k]].map(R.loc)); R.th = [f(0), J0[4], J0[5], tip[0]].map(R.loc); L.side[s] = R;
      R.rest = R.F.map(F => { let p = 0; return [0, 1, 2].map(i => { const a = Math.atan2(F[i + 1][2] - F[i][2], F[i + 1][1] - F[i][1]) / D2R, r = a - p; p = a; return r; }); }); // how far the fingers are bent already in the shape itself
      const td = new V3().subVectors(tip[0], J0[4]).normalize(), pad = new V3().addScaledVector(l, -.62).addScaledVector(d, .10).addScaledVector(nrm, .75); pad.addScaledVector(td, -pad.dot(td)).normalize(); R.tax = new V3().crossVectors(td, pad); R.hinge = m > 0 ? [R.tax.dot(l), R.tax.dot(d), R.tax.dot(nrm)] : L.side.R.hinge; } // the hinge of the thumb
    return L;
  }).catch(e => { delete jobs[id]; throw e; }));
}
/* ---- finger poses: thumb [out in front of the palm, towards the fingers, bend, bend], then for each finger [spread, bend, bend, bend], in degrees ---- */
const fist = (a, b, c, s = 0) => [[s, a, b, c], [0, a + 2, b + 2, c], [-s * .6, a + 4, b + 3, c], [-s * 1.4, a + 5, b + 2, c]];
const POSE = {
  relax: [[18, 4, 14, 16], [2, 26, 30, 18], [0, 30, 34, 20], [-1, 34, 36, 22], [-3, 38, 38, 22]],
  open: [[4, -14, 6, 4], [8, 8, 14, 8], [1, 6, 14, 8], [-6, 8, 15, 9], [-14, 12, 16, 10]],
  reach: [[26, -4, 14, 14], [7, 26, 34, 18], [1, 26, 36, 20], [-5, 29, 37, 20], [-12, 33, 37, 21]], // ready to catch something round
  flat: [[16, 10, 8, 8], [-2, 4, 4, 2], [-1, 4, 4, 2], [1, 4, 4, 2], [2, 5, 5, 3]],
  sword: [[58, 34, 34, 46], [-3, 2, 3, 2], [2, 2, 3, 2], [0, 84, 96, 50], [-1, 84, 94, 50]], // two fingers straight, the others held by the thumb
  point: [[52, 30, 30, 40], [0, 10, 14, 8], [0, 82, 90, 50], [0, 84, 90, 50], [0, 84, 88, 50]],
  pinch: [[46, 14, 16, 18], [0, 50, 46, 22], [0, 50, 42, 22], [-3, 40, 34, 20], [-7, 34, 30, 18]],
  ring: [[14, -10, 12, 10], [1, 74, 14, 8], [0, 14, 22, 14], [-6, 14, 22, 14], [-13, 18, 24, 14]], // the first finger through a ring, the rest out of the way
};
/* the thumb bends until its tip and its last joint come as close as they can to two points (seen from the wrist, right hand) */
const rot = (v, a, w) => { const c = Math.cos(w), s = Math.sin(w), k = (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * (1 - c); return [v[0] * c + (a[1] * v[2] - a[2] * v[1]) * s + a[0] * k, v[1] * c + (a[2] * v[0] - a[0] * v[2]) * s + a[1] * k, v[2] * c + (a[0] * v[1] - a[1] * v[0]) * s + a[2] * k]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], len2 = a => a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
function thumbAt(R, v) { // joints of the thumb for the angles v
  const h = R.hinge, t = R.th, base = x => rot(rot(x, [0, 1, 0], -v[0] * D2R), [0, 0, 1], v[1] * D2R), a = add(t[0], base(sub(t[1], t[0]))), b = add(a, base(rot(sub(t[2], t[1]), h, v[2] * D2R))); return [a, b, add(b, base(rot(rot(sub(t[3], t[2]), h, v[3] * D2R), h, v[2] * D2R)))]; }
function thumbTo(R, tip, joint, k = .5) {
  const lo = [0, -30, -8, -10], hi = [80, 48, 62, 78]; let v = [45, 12, 24, 24], step = 16; const cost = v => { const [, b, c] = thumbAt(R, v); return len2(sub(c, tip)) + k * len2(sub(b, joint)) + 2e-9 * (v[2] - v[3]) ** 2; }; let best = cost(v);
  while (step > .5) { let ok = false; for (let i = 0; i < 4; i++) for (const s of [step, -step]) { const u = v.slice(); u[i] = Math.max(lo[i], Math.min(hi[i], u[i] + s)); const c = cost(u); if (c < best) { best = c; v = u; ok = true; } } if (!ok) step /= 2; } return v; }
const THUMB = { wrap: [26, 24, 19, 47, -24, 11], along: [66, -8, 9, 50, -30, 11], side: [44, 34, 10, 52, -10, 11], lock: [18, 40, 21, 42, -10, 12] }; // where tip and last joint touch the handle: mm towards the thumb side, angle round the handle, mm outside it
/* fingers closed around a round handle of radius r (metres) whose axis passes c = [thumb side, along fingers, out of palm], leaning t radians towards the fingers on the thumb side */
function grip(R, r, c, t = 0, thumb = 'wrap') {
  const G = THUMB[thumb], on = (l, a, o) => [l / 1000, c[1] + Math.tan(t) * (l / 1000 - c[0]) + (r + o / 1000) * Math.sin(a * D2R), c[2] + (r + o / 1000) * Math.cos(a * D2R)], out = [G ? thumbTo(R, on(G[0], G[1], G[2]), on(G[3], G[4], G[5])) : thumb], tn = Math.tan(t), thick = [.0085, .0078, .007];
  for (const F of R.F) { const cd = c[1] + tn * (F[0][0] - c[0]), cn = c[2]; let x = F[0][1], y = F[0][2], a = 0; const A = [0];
    for (let i = 0; i < 3; i++) { const dx = F[i + 1][1] - F[i][1], dy = F[i + 1][2] - F[i][2], len = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), R0 = r + thick[i]; let best = 0;
      for (let k = 0; k <= 100; k += 2) { const th = a0 + a + k * D2R, ex = Math.cos(th), ey = Math.sin(th), s = Math.max(0, Math.min(len, (cd - x) * ex + (cn - y) * ey)), dist = Math.hypot(x + ex * s - cd, y + ey * s - cn); if (dist < R0 && k > (i ? 0 : 4) && s > len * .12) break; best = k; }
      best = Math.min(best, [82, 98, 62][i]); A.push(best + R.rest[R.F.indexOf(F)][i]); a += best * D2R; x += Math.cos(a0 + a) * len; y += Math.sin(a0 + a) * len; }
    out.push(A); }
  return out;
}
const mixPose = (a, b, w, o) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) o[i][j] = a[i][j] + (b[i][j] - a[i][j]) * w; return o; }, blank = () => [0, 0, 0, 0, 0].map(() => [0, 0, 0, 0]);

/* ---- one arm ---- */
const t1 = new V3(), t2 = new V3(), t3 = new V3(), h1 = new V3(), E = new V3(), S = new V3(), q1 = new Qn(), q2 = new Qn(), q3 = new Qn(), q4 = new Qn(), mA = new M4(), mB = new M4();
const frame = (u, h, m) => { t3.copy(h).addScaledVector(u, -h.dot(u)).normalize(); return m.makeBasis(u, t3, t2.crossVectors(u, t3)); };
function make(id, s) {
  const L = lib[id], P = window.PEOPLE && PEOPLE.lib[id]; if (!L || !P) return null; const R = L.side[s], bones = R.J0.map(() => new T.Bone()), inv = [];
  R.J0.forEach((p, i) => { const q = R.par[i]; bones[i].position.copy(p); if (q >= 0) { bones[i].position.sub(R.J0[q]); bones[q].add(bones[i]); } inv.push(new M4().makeTranslation(-p.x, -p.y, -p.z)); });
  const mesh = new T.SkinnedMesh(R.g, PEOPLE.mats(P)[0]), root = new T.Group(); root.add(bones[0], mesh); mesh.bind(new T.Skeleton(bones, inv), new M4()); mesh.frustumCulled = false;
  const u0 = new V3().subVectors(R.J0[1], R.J0[0]).normalize(), f0 = new V3().subVectors(R.J0[2], R.J0[1]).normalize(), hx = new V3().crossVectors(u0, f0).normalize(), Fu = new M4(), Ff = new M4(); frame(u0, hx, Fu); frame(f0, hx, Ff); Fu.invert(); Ff.invert();
  const B0 = basis(R.l, R.d, R.m > 0 ? R.n : t1.copy(R.n).negate()).invert(), Qw = new Qn(), A = { root, mesh, bones, R, s, pose: blank(), shoulder: new V3(.155 * R.m, -.235, .06), pole: new V3(.55 * R.m, -1, .25), f: new V3(0, 0, -1) }; // f: way the forearm points
  // wrist at p, thumb side pointing along l, fingers along d (both in camera space)
  A.set = (p, l, d) => { t1.copy(l).normalize(); h1.copy(d).addScaledVector(t1, -d.dot(t1)).normalize(); mA.makeBasis(t1, h1, t2.crossVectors(t1, h1)); Qw.setFromRotationMatrix(mA); return A.put(p, Qw); };
  A.put = (p, Q) => { // Q turns the axes (thumb side, along fingers, their cross product) into camera space
    S.copy(A.shoulder); t1.subVectors(p, S); let D = t1.length(); const max = (R.a + R.c) * .985; if (D > max) { S.addScaledVector(t1, (D - max) / D); D = max; } t1.normalize(); // too far: the shoulder comes along
    const x = (D * D + R.a * R.a - R.c * R.c) / (2 * D), y = Math.sqrt(Math.max(0, R.a * R.a - x * x)); t2.copy(A.pole).addScaledVector(t1, -A.pole.dot(t1)).normalize(); E.copy(S).addScaledVector(t1, x).addScaledVector(t2, y);
    const u = t1.subVectors(E, S).normalize(), f = E.subVectors(p, E).normalize(); A.f.copy(f); h1.crossVectors(u, f).normalize(); q1.setFromRotationMatrix(frame(u, h1, mA).multiply(Fu)); q2.setFromRotationMatrix(frame(f, h1, mB).multiply(Ff));
    q3.copy(Q).multiply(B0); // the hand
    q4.copy(q2).invert().multiply(q3); let tw = 2 * Math.atan2(q4.x * f0.x + q4.y * f0.y + q4.z * f0.z, q4.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI; // turning the hand turns the forearm too
    A.tw = A.tw == null ? tw : A.tw + Math.atan2(Math.sin(tw - A.tw), Math.cos(tw - A.tw)); A.tw = Math.max(-3.6, Math.min(3.6, A.tw)); q2.multiply(q4.setFromAxisAngle(f0, A.tw * .62));
    bones[0].position.copy(S); bones[0].quaternion.copy(q1); bones[1].quaternion.copy(q1.invert()).multiply(q2); bones[2].quaternion.copy(q2.invert()).multiply(q3); return A;
  };
  A.fingers = P => {
    for (let k = 0; k < 5; k++) { const v = P[k], b = 3 + k * 3;
      if (!k) { bones[b].quaternion.setFromAxisAngle(R.n, v[1] * D2R * R.m).multiply(q4.setFromAxisAngle(R.d, -v[0] * D2R * R.m)); bones[b + 1].quaternion.setFromAxisAngle(R.tax, v[2] * D2R); bones[b + 2].quaternion.setFromAxisAngle(R.tax, v[3] * D2R); }
      else { const r = R.rest[k - 1]; bones[b].quaternion.setFromAxisAngle(R.sp, v[0] * D2R).multiply(q4.setFromAxisAngle(R.ax, (v[1] - r[0]) * D2R)); bones[b + 1].quaternion.setFromAxisAngle(R.ax, (v[2] - r[1]) * D2R); bones[b + 2].quaternion.setFromAxisAngle(R.ax, (v[3] - r[2]) * D2R); } }
    return A; };
  A.fingers(POSE.relax); return A;
}
/* takes something that is no longer in anybody's hands off the graphics chip: its bones (a small picture) and, if asked, its shapes. Should it be used once more, three.js brings it back by itself */
const free = (o, shapes) => { if (o) o.traverse(x => { if (x.isSkinnedMesh) x.skeleton.dispose(); if (shapes && x.geometry) x.geometry.dispose(); }); };
return { free, load, make, grip, thumbTo, mixPose, blank, fist, POSE, lib, ready: id => !!lib[id] };
})();
