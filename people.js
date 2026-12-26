/* Realistic people: skinned characters loaded from people/<id>.json + .webp.
   Shapes, faces and walking loops come from the Microsoft Rocketbox avatar library (MIT licence, see LICENSES.txt);
   outfits, accessories, rifle poses and falls were made for this game. */
window.PEOPLE = (() => {
const T = window.THREE, lib = {}, wait = {};
const IDS = ['tovan', 'bacho', 'luctruc', 'halien', 'macngu'];
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const arr = (s, A) => new A(bytes(s).buffer);
const tick = () => new Promise(r => setTimeout(r, 0));

const image = (url, srgb) => PICS.texture(url, { srgb, aniso: 4, fit: w => window.WORLD && WORLD.small && w > 512 ? .5 : 1 });
function quats(b64, n) { const a = arr(b64, Int16Array), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 32767; return f; }
function load(id) {
  if (wait[id]) return wait[id];
  return wait[id] = (async () => {
    const [d, map, nor, hair] = await Promise.all([fetch(`people/${id}.json`).then(r => { if (!r.ok) throw new Error('people ' + id); return r.json(); }), image(`people/${id}.webp`, true), image(`people/${id}_n.webp`), image(`people/${id}_h.webp`, true)]);
    await tick();
    const n = d.n, q = arr(d.pos, Uint16Array), pos = new Float32Array(n * 3), uq = arr(d.uv, Uint16Array), uv = new Float32Array(n * 2), g = new T.BufferGeometry();
    for (let i = 0; i < n * 3; i++) pos[i] = d.lo[i % 3] + q[i] / 65535 * (d.hi[i % 3] - d.lo[i % 3]);
    for (let i = 0; i < n * 2; i++) uv[i] = d.ulo[i % 2] + uq[i] / 65535 * (d.uhi[i % 2] - d.ulo[i % 2]);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('normal', new T.BufferAttribute(arr(d.nor, Int8Array), 3, true)); g.setAttribute('color', new T.BufferAttribute(arr(d.col, Uint8Array), 3, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(arr(d.ji, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(arr(d.jw, Uint8Array), 4, true));
    const ix = arr(d.idx, Uint16Array); g.setIndex(new T.BufferAttribute(ix, 1)); g.addGroup(0, d.split, 0); g.addGroup(d.split, ix.length - d.split, 1);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.5); g.boundingBox = new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1.9, 1));
    for (const k in d.clips) { const c = d.clips[k]; c.q = quats(c.q); c.p = new Float32Array(c.p.flat()); }
    for (const k in d.arms) d.arms[k].q = quats(d.arms[k].q);
    lib[id] = { id, d, g, map, nor, hair, mats: {} };
    return lib[id];
  })().catch(e => { delete wait[id]; throw e; });
}
/* skin and cloth (v15). The second picture holds slopes (red, green), shine (blue) and where bare skin is (alpha). Skin lets a little light through, cloth has a soft edge */
function flesh(s) {
  // white cloth in full sun would be plain white: bright light is held back softly, so that folds stay visible
  s.fragmentShader = s.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;', x => x + ' { float tm = max(max(totalDiffuse.r, totalDiffuse.g), totalDiffuse.b); totalDiffuse /= 1. + max(0., tm - .45) * mix(.85, .30, skinK); }').replace('#include <roughnessmap_fragment>', 'vec4 pN = texture2D(normalMap, vUv); float skinK = clamp((pN.a - .25) * 1.3333, 0., 1.), shine = clamp(pN.b * 4.2, 0., 1.); float roughnessFactor = roughness * mix(mix(1.12, .52, shine), mix(.80, .46, shine), skinK); /*rough*/')
    .replace('#include <normal_fragment_maps>', '{ vec2 k = pN.xy * 2. - 1.; k *= mix(1.7, 1.05, skinK); normal = perturbNormal2Arb(-vViewPosition, normal, vec3(k, sqrt(max(.04, 1. - dot(k, k)))), faceDirection); }')
    .replace('#include <aomap_fragment>', `{ float nv = saturate(dot(normal, geometry.viewDir)), f = pow(1. - nv, 3.); reflectedLight.indirectDiffuse *= 1. + f * mix(1.1, .35, skinK);
#if NUM_DIR_LIGHTS > 0
  float nl = dot(normal, directionalLights[0].direction), lt = on > .5 ? wSun(wAt(vViewPosition)) : 1.; vec3 w = vec3(.40, .15, .07) * skinK, thr = max((nl + w) / (1. + w), 0.) - max(nl, 0.); reflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(material.diffuseColor) * lt * (thr * .55 + f * .10 * max(nl + .35, 0.) * (1. - skinK));
#endif
}`);
}
/* ---- materials: one set for friends, one for enemies (thin red rim so they stay readable) ---- */
function mats(L, enemy) {
  const k = enemy ? 'e' : 'f'; if (L.mats[k]) return L.mats[k];
  const skin = new T.MeshStandardMaterial({ map: L.map, normalMap: L.nor, vertexColors: true, roughness: .78, metalness: 0, envMapIntensity: .55 }); skin.userData.flesh = 1; skin.onBeforeCompile = s => { if (window.WORLD) WORLD.patch(s); flesh(s); }; skin.customProgramCacheKey = () => 'flesh';
  const hair = new T.MeshStandardMaterial({ map: L.hair, vertexColors: true, roughness: .62, side: T.DoubleSide, alphaTest: .42, envMapIntensity: .4 });
  if (enemy) [skin, hair].forEach(m => { m.onBeforeCompile = s => { if (window.WORLD) WORLD.patch(s); if (m === skin) flesh(s); s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', 'float rim = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6); outgoingLight += vec3(.95, .10, .04) * rim * .75;\n#include <output_fragment>'); }; m.customProgramCacheKey = () => m === skin ? 'fleshfoe' : 'foe'; });
  return L.mats[k] = [skin, hair];
}
const outline = (() => { let m; return () => { if (m) return m; m = new T.MeshBasicMaterial({ color: 0xff2a14, side: T.BackSide, fog: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec3 nn = normalize(normalMatrix * objectNormal); float wd = clamp(-mvPosition.z * .0011, .0055, .05); mvPosition.xyz += nn * wd; gl_Position = projectionMatrix * mvPosition; }'); if (window.WORLD) WORLD.veil(s); }; return m; }; })();

/* ---- one character ---- */
function skeleton(d) {
  const bones = d.joints.map(j => { const b = new T.Bone(); b.name = j[0]; return b; }), inv = [];
  d.joints.forEach((j, i) => { const p = j[1] < 0 ? [0, 0, 0] : d.joints[j[1]].slice(2); bones[i].position.set(j[2] - p[0], j[3] - p[1], j[4] - p[2]); if (j[1] >= 0) bones[j[1]].add(bones[i]); inv.push(new T.Matrix4().makeTranslation(-j[2], -j[3], -j[4])); });
  return { bones, sk: new T.Skeleton(bones, inv) };
}
function make(id, opts = {}) {
  const L = lib[id]; if (!L) return null;
  const d = L.d, root = new T.Group(), { bones, sk } = skeleton(d);
  root.add(bones[0]); const mesh = new T.SkinnedMesh(L.g, mats(L, opts.enemy)); root.userData.id = id; mesh.bind(sk, new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  if (opts.enemy) { const o = new T.SkinnedMesh(L.g, [outline(), new T.MeshBasicMaterial({ visible: false })]); o.bind(sk, new T.Matrix4()); o.renderOrder = -.5; root.add(o); }
  const gun = new T.Group(); bones[3].add(gun); if (opts.gun) gun.add(opts.gun);
  const S = { L, d, bones, gun, mesh, sk, ph: Math.random(), sp: 0, cr: 0, aim: opts.aim ?? 0, dir: 0, pitch: 0, t: performance.now(), seed: Math.random() * 9, kick: 0, mw: 0, die: null, q: new Float32Array(bones.length * 4), p: new Float32Array(3) };
  root.userData.P3 = S; pose(root, 0); return root;
}
const A = new Float32Array(22 * 4), B = new Float32Array(22 * 4), pa = new Float32Array(3), pb = new Float32Array(3);
function sample(c, ph, q, p) { // read one loop at phase 0..1
  const f = ((ph % 1) + 1) % 1 * c.f, i = Math.floor(f) % c.f, k = (i + 1) % c.f, t = f - Math.floor(f), n = q.length, a = i * n, b = k * n;
  for (let j = 0; j < n; j++) q[j] = c.q[a + j] + (c.q[b + j] - c.q[a + j]) * t;
  for (let j = 0; j < 3; j++) p[j] = c.p[i * 3 + j] + (c.p[k * 3 + j] - c.p[i * 3 + j]) * t;
}
function mix(q, p, q2, p2, w) { // q <- blend(q, q2, w)
  if (w <= 0) return;
  for (let j = 0; j < q.length; j += 4) { const s = q[j] * q2[j] + q[j + 1] * q2[j + 1] + q[j + 2] * q2[j + 2] + q[j + 3] * q2[j + 3] < 0 ? -w : w; for (let k = 0; k < 4; k++) q[j + k] = q[j + k] * (1 - w) + q2[j + k] * s; }
  for (let k = 0; k < 3; k++) p[k] += (p2[k] - p[k]) * w;
}
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const qa = new T.Quaternion(), qb = new T.Quaternion(), ax = new T.Vector3(1, 0, 0), ay = new T.Vector3(0, 1, 0), ga = new T.Vector3(), gb = new T.Vector3();
/* speed in m/s, crouch 0..1, o = {aim 0..1, air 0..1 (off the ground), dir: direction of travel relative to where the body faces (radians, + = left), pitch, dt} */
function pose(g, speed, crouch = 0, o = {}) {
  const S = g.userData.P3, { d, bones } = S, now = performance.now(), dt = o.dt ?? Math.min(.1, (now - S.t) / 1000); S.t = now;
  if (S.die) return fall(S, dt);
  const e = k => 1 - Math.exp(-dt * k);
  S.sp += (speed - S.sp) * e(11); S.cr += (crouch - S.cr) * e(12); S.aim += ((o.aim ?? 0) - S.aim) * e(9); S.pitch += ((o.pitch || 0) - S.pitch) * e(14); S.kick *= Math.exp(-dt * 11);
  let dir = o.dir || 0, back = Math.abs(dir) > 1.75; if (back) dir = dir > 0 ? dir - Math.PI : dir + Math.PI; let dd = dir - S.dir; S.dir += dd * e(9);
  const mv = ss(.12, 1.1, S.sp), rn = ss(2.1, 3.6, S.sp), st = d.stride.walk * (1 - rn) + (d.stride.run + Math.max(0, S.sp - 3) * .33) * rn;
  S.ph = (S.ph + dt * S.sp / st * (back ? -1 : 1) + 1) % 1;
  const C = d.clips; sample(C.idle, 0, S.q, S.p);
  if (mv > 0) { sample(C.walk, S.ph, A, pa); if (rn > 0) { sample(C.run, S.ph, B, pb); mix(A, pa, B, pb, rn); } mix(S.q, S.p, A, pa, mv); }
  if (S.cr > .01) { sample(C.crouch, 0, A, pa); if (mv > 0) { sample(C.cwalk, S.ph, B, pb); mix(A, pa, B, pb, mv); } mix(S.q, S.p, A, pa, S.cr); }
  for (let i = 0; i < bones.length; i++) { const k = i * 4; bones[i].quaternion.set(S.q[k], S.q[k + 1], S.q[k + 2], S.q[k + 3]).normalize(); }
  S.mw += ((o.melee ? 1 : 0) - S.mw) * e(13); if (S.mw < .004) S.mw = 0; else if (S.mw > .996) S.mw = 1;
  arms(S, S.aim * (1 - rn * (o.aim > .5 ? .25 : 1)));
  bones[0].position.set(S.p[0], S.p[1], S.p[2]);
  // legs turn toward the way the body is moving, the chest keeps aiming
  if (Math.abs(S.dir) > .01) { const a = S.dir * mv; bones[0].quaternion.premultiply(qa.setFromAxisAngle(ay, a)); bones[1].quaternion.premultiply(qb.copy(bones[0].quaternion).invert().multiply(qa.setFromAxisAngle(ay, -a)).multiply(bones[0].quaternion)); }
  S.air = (S.air || 0) + ((o.air || 0) - (S.air || 0)) * e(15); if (S.air > .01) for (const [i, a] of [[10, .95], [11, -1.25], [12, .30], [18, .35], [19, -.80], [20, .35]]) bones[i].quaternion.premultiply(qa.setFromAxisAngle(ax, a * S.air)); // in the air: legs drawn up
  const br = Math.sin(now / 1000 * 1.7 + S.seed) * .010 * (1 - mv * .6), pt = S.pitch * .5;
  bones[2].quaternion.premultiply(qa.setFromAxisAngle(ax, br + pt + S.kick * .10)); bones[3].quaternion.premultiply(qa.setFromAxisAngle(ax, br * .5 + pt)); bones[5].quaternion.premultiply(qa.setFromAxisAngle(ax, -br - pt * .5));
}
const BACK = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(.86, .51, 0), new T.Vector3(0, 0, 1), new T.Vector3(.51, -.86, 0)));
function arms(S, w) {
  const a = S.d.arms.low, b = S.d.arms.aim; S.d.armj.forEach((j, i) => { const k = i * 4; qa.set(a.q[k], a.q[k + 1], a.q[k + 2], a.q[k + 3]).normalize(); qb.set(b.q[k], b.q[k + 1], b.q[k + 2], b.q[k + 3]).normalize(); qa.slerp(qb, w); const B = S.bones[j].quaternion; S.mw ? B.copy(qa.slerp(qb.copy(B), S.mw)) : B.copy(qa); }); // with a close-combat weapon the arms swing with the steps instead, and reach() takes over from there
  S.gun.position.copy(ga.fromArray(a.g).lerp(gb.fromArray(b.g), w)); S.gun.quaternion.copy(qa.fromArray(a.r).slerp(qb.fromArray(b.r), w)); S.gun.position.z += S.kick * .02; if (S.mw) { S.gun.position.lerp(gb.set(.03, .02, .20), S.mw); S.gun.quaternion.slerp(BACK, S.mw); } // the rifle hangs on the back meanwhile
}
/* ---- one arm reaches for a point: wrist at P, hand bone turned by Q (both in the body's own space), w: how much of it. Returns how far the wrist fell short ---- */
const J3 = (d, i) => new T.Vector3(d.joints[i][2], d.joints[i][3], d.joints[i][4]), rS = new T.Vector3(), rD = new T.Vector3(), rE = new T.Vector3(), rP = new T.Vector3(), rQ = new T.Quaternion(), rU = new T.Quaternion(), rF = new T.Quaternion(), rH = new T.Quaternion(), r1 = new T.Quaternion(), r2 = new T.Quaternion(), rM = new T.Vector3(), rv = new T.Vector3(), rw = new T.Vector3();
function where(S, i, p, q) { // place and turn of a joint in the body's space
  const l = []; for (let k = i; k >= 0; k = S.d.joints[k][1]) l.unshift(k); p.set(0, 0, 0); q.identity(); for (const k of l) { p.add(rv.copy(S.bones[k].position).applyQuaternion(q)); q.multiply(S.bones[k].quaternion); } return p;
}
function reach(g, s, P, Q, w) {
  const S = g.userData.P3, B = S.bones, [u, f, h] = s === 'R' ? [15, 16, 17] : [7, 8, 9], K = (S.d.ik = S.d.ik || {})[s] = S.d.ik[s] || (() => { const a = J3(S.d, u), b = J3(S.d, f), c = J3(S.d, h), x = b.clone().sub(a), y = c.clone().sub(b); return { a: x.length(), c: y.length(), u0: x.normalize(), f0: y.normalize() }; })(); rM.set(0, 0, 0); if (w < .004) return rM;
  where(S, u, rS, rQ); rQ.multiply(r1.copy(B[u].quaternion).invert()); rD.subVectors(P, rS); let l = rD.length(); const m = (K.a + K.c) * .94; if (l > m) { rM.copy(rD).multiplyScalar((m - l) / l); rD.multiplyScalar(m / l); l = m; } l = Math.max(l, Math.abs(K.a - K.c) + .03); rD.normalize();
  const x = (l * l + K.a * K.a - K.c * K.c) / (2 * l), y = Math.sqrt(Math.max(0, K.a * K.a - x * x)); rP.set(s === 'R' ? .62 : -.62, -1, .30); rP.addScaledVector(rD, -rP.dot(rD)).normalize(); rE.copy(rD).multiplyScalar(x).addScaledVector(rP, y); // elbow, from the shoulder
  rU.setFromUnitVectors(rv.copy(K.u0).applyQuaternion(rQ), rw.copy(rE).normalize()).multiply(rQ); rF.setFromUnitVectors(rv.copy(K.f0).applyQuaternion(rU), rw.copy(rD).multiplyScalar(l).sub(rE).normalize()).multiply(rU);
  r1.copy(rF).invert().multiply(Q); let a = 2 * Math.atan2(r1.x * K.f0.x + r1.y * K.f0.y + r1.z * K.f0.z, r1.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; rF.multiply(r2.setFromAxisAngle(K.f0, a * .55)); // the forearm turns along with the hand
  rH.copy(rF).invert().multiply(Q); rF.premultiply(r1.copy(rU).invert()); rU.premultiply(r1.copy(rQ).invert()); w >= 1 ? (B[u].quaternion.copy(rU), B[f].quaternion.copy(rF), B[h].quaternion.copy(rH)) : (B[u].quaternion.slerp(rU, w), B[f].quaternion.slerp(rF, w), B[h].quaternion.slerp(rH, w)); return rM;
}
/* how the hand of this body sits on a handle, learnt from how it holds the rifle's grip. T: the wrist seen from a knife (hands.js, melee.js) -> turn of the hand bone seen from that wrist, for both hands */
function fist(S, HT) {
  const a = S.d.arms.aim, q = {}, U = new T.Vector3(0, .951, -.309), n = U.clone().negate(), x = new T.Vector3(1, 0, 0); S.d.armj.forEach((j, i) => q[j] = new T.Quaternion(a.q[i * 4], a.q[i * 4 + 1], a.q[i * 4 + 2], a.q[i * 4 + 3]).normalize());
  const h = new T.Quaternion(); for (const j of [14, 15, 16, 17]) if (q[j]) h.multiply(q[j]); const wq = new T.Quaternion(...a.r).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(n, x), n))).multiply(HT.q), R = h.invert().multiply(wq); // wrist seen from the hand bone
  const m = new T.Matrix4().makeRotationFromQuaternion(R), l = new T.Matrix4().makeScale(-1, 1, 1).multiply(m).multiply(new T.Matrix4().makeScale(1, 1, -1)), L = new T.Quaternion().setFromRotationMatrix(l); return { R: R.clone().invert(), L: L.invert() };
}
/* ---- falling down ---- */
function die(g, from = 0) { // from: angle the shot came from, relative to the body (0 = front)
  const S = g.userData.P3; if (!S || S.die) return; const C = S.d.clips, k = Object.keys(C).filter(x => x.startsWith('die')); if (!k.length) return;
  const back = Math.abs(from) < 1.9, set = k.filter(x => x.startsWith(back ? 'dieB' : 'dieF')); S.die = { c: C[(set.length ? set : k)[Math.random() * (set.length || k.length) | 0]], t: 0, q0: S.bones.map(b => b.quaternion.clone()), p0: S.bones[0].position.clone() };
  const gp = new T.Vector3(), gq = new T.Quaternion(); S.gun.updateWorldMatrix(true, false); S.gun.getWorldPosition(gp); S.gun.getWorldQuaternion(gq); g.worldToLocal(gp); gq.premultiply(g.getWorldQuaternion(new T.Quaternion()).invert()); g.add(S.gun); S.gun.position.copy(gp); S.gun.quaternion.copy(gq); S.drop = { v: new T.Vector3((Math.random() - .5) * .8, .9, back ? .5 : -.6), w: new T.Vector3(Math.random() * 3 - 1.5, Math.random() * 4 - 2, 2.5) };
}
function fall(S, dt) {
  const D = S.die, c = D.c, n = S.bones.length * 4; D.t += dt; const f = Math.min(c.f - 1.001, D.t * 30), i = Math.floor(f), t = f - i, w = ss(0, .12, D.t);
  for (let j = 0; j < S.bones.length; j++) { const a = i * n + j * 4, b = a + n; qa.set(c.q[a], c.q[a + 1], c.q[a + 2], c.q[a + 3]).normalize(); qb.set(c.q[b], c.q[b + 1], c.q[b + 2], c.q[b + 3]).normalize(); qa.slerp(qb, t); S.bones[j].quaternion.copy(D.q0[j]).slerp(qa, w); }
  const q = k => c.p[i * 3 + k] + (c.p[i * 3 + 3 + k] - c.p[i * 3 + k]) * t; S.bones[0].position.copy(D.p0).lerp(ga.set(q(0), q(1), q(2)), w);
  const G = S.gun, d = S.drop; if (d && G.position.y > .05) { d.v.y -= 9.8 * dt; G.position.addScaledVector(d.v, dt); G.rotation.x += d.w.x * dt; G.rotation.y += d.w.y * dt; G.rotation.z += d.w.z * dt; if (G.position.y <= .05) { G.position.y = .045; G.rotation.x = 0; G.rotation.z = Math.PI / 2; } }
}
function overlay(g, mat) { const S = g.userData.P3, m = new T.SkinnedMesh(S.L.g, [mat, mat]); m.bind(S.sk, new T.Matrix4()); g.add(m); return m; }
function kick(g) { const S = g && g.userData.P3; if (S) S.kick = 1; }
return { IDS, flesh, load, make, pose, reach, where, fist, die, kick, overlay, lib, mats, skeleton, ready: id => !!lib[id] };
})();
