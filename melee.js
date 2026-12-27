/* Close-combat weapons: shapes and pictures (melee/<id>.json, everything of one weapon in one file), the hands that hold them, and every move: drawing, cutting, stabbing and
   each weapon's own dance (key Y). Only looks: cooldown, reach and hits stay in game.js. */
window.MELEE = (() => {
const T = window.THREE, V3 = T.Vector3, Qn = T.Quaternion, lib = {}, jobs = {};
const bytes = PICS.bytes, arr = (s, A) => new A(bytes(s).buffer);
/* the weapons that belong to the rifle lines (v15) are called s-<line>; each is of another kind, and is held, laid out and moved like that kind */
const LINES = { std: 'gam', long: 'dai', loi: 'bua', ngoc: 'kiem', tinh: 'vong', kim: 'trao', hac: 'quat', diep: 'buom', dong: 'riu', muc: 'gay', neon: 'con' }, kind = id => id.slice(0, 2) === 's-' ? LINES[id.slice(2)] || id : id;
const again = {}; function picture(id, n, b64) { // the pictures lie in the weapon's own file; later on they are read from there again
  let first = new Blob([bytes(b64)], { type: 'image/webp' }); const src = async () => { if (first) { const b = first; first = null; return b; } const J = await (again[id] = again[id] || fetch(`melee/${id}.z.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { setTimeout(() => { delete again[id]; }, 6000); return j; }, e => { delete again[id]; throw e; })); /* the three pictures share one reading of the file */ return new Blob([bytes(J.pic[n])], { type: 'image/webp' }); };
  return PICS.texture(src, { srgb: !n, aniso: 8, fit: w => window.WORLD && WORLD.small && w > 1024 ? .5 : 1 });
}
function load(id) {
  return jobs[id] || (jobs[id] = PICS.json(`melee/${id}.json`).then(async J => { const [map, nor, orm] = await Promise.all(J.pic.map((p, i) => picture(id, i, p)));
    const L = { id, J, G: {}, map, nor, orm };
    for (const k in J.parts) { const m = J.parts[k], n = m.n, q = arr(m.pos, Int16Array), p = new Float32Array(n * 3), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = q[i * 4 + j] * m.k;
      g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(arr(m.nor, Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(arr(m.uv, Uint16Array), 2, true)); g.setIndex(new T.BufferAttribute(arr(m.idx, Uint16Array), 1)); g.computeBoundingSphere(); L.G[k] = g; }
    J.pic = J.parts = null; L.mat = material(L); if (kind(id) === 'vong') pair(L); return lib[id] = L;
  }).catch(e => { delete jobs[id]; throw e; }));
}
/* one material per weapon. Pictures: colour; n = slopes of the surface (red, green) and where it glows (blue); m = soft shading, roughness, metal (0-.5) and colour play (.5-1) */
const clock = { value: 0 };
function material(L, o = {}) {
  const J = L.J, m = new T.MeshStandardMaterial({ map: L.map, normalMap: L.nor, roughnessMap: L.orm, metalness: 1, roughness: 1, side: o.side || T.FrontSide }), U = m.userData.U = { mGlow: { value: new T.Color(...(J.glow || [0, 0, 0])) }, mFlow: { value: J.flow || 0 }, mPow: { value: 1 }, mIri: { value: J.iri || 0 }, mTime: clock, mTint: { value: new T.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = s => {
    if (window.WORLD) WORLD.patch(s); Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 mGlow; uniform vec4 mTint; uniform float mFlow, mPow, mIri, mTime; vec3 mOrm, mNt; float mPlay;')
      .replace('#include <roughnessmap_fragment>', 'mOrm = texture2D(roughnessMap, vUv).rgb; float roughnessFactor = roughness * mOrm.g;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = min(mOrm.b * 2., 1.); mPlay = clamp(mOrm.b * 2. - 1., 0., 1.);')
      .replace('#include <normal_fragment_maps>', `mNt = texture2D(normalMap, vUv).rgb; { vec2 k = mNt.xy * 2. - 1.; normal = perturbNormal2Arb(-vViewPosition, normal, vec3(k, sqrt(max(0., 1. - dot(k, k)))), faceDirection); }
if (mPlay > .02) { float nv = abs(dot(normal, normalize(vViewPosition))), h = (1. - nv) * mIri * mPlay, c = cos(h), q = sin(h); vec3 a = vec3(.57735), d = diffuseColor.rgb; diffuseColor.rgb = max(vec3(0.), d * c + cross(a, d) * q + a * dot(a, d) * (1. - c)); if (mTint.a > 0.) { float g = dot(diffuseColor.rgb, vec3(.4, .4, .2)) * 1.7; diffuseColor.rgb = mix(diffuseColor.rgb, mTint.rgb * g, mPlay * mTint.a); } }`)
      .replace('#include <emissivemap_fragment>', 'if (mNt.z > .02) { float f = mFlow > 0. ? .55 + .45 * sin(mTime * 2.6 - (vUv.x * 9. + vUv.y * 4.) * mFlow) : 1.; totalEmissiveRadiance += mGlow * (mNt.z * mNt.z * mPow * f); }')
      .replace('#include <lights_fragment_end>', `#if defined( RE_IndirectSpecular ) // two soft window lights that slide over metal as it turns
{ vec3 r = reflect(-normalize(vViewPosition), normal); float w = .11 + roughnessFactor * .8, q = exp(-pow((r.y - .58) / w, 2.)) * smoothstep(-.9, .5, r.x + .3) + .7 * exp(-pow((r.x + .72) / w, 2.)) * smoothstep(-.7, .2, r.y + .2); radiance *= mix(1., .74 + 2.1 * q, metalnessFactor * smoothstep(.75, .2, roughnessFactor)); }
#endif
#include <lights_fragment_end>`)
      .replace('#include <aomap_fragment>', '{ float oc = mOrm.r; reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= min(1., oc * oc * 1.1 + .06); reflectedLight.directDiffuse *= mix(1., oc, .45); reflectedLight.directSpecular *= mix(oc, 1., .3); }');
  };
  m.customProgramCacheKey = () => 'melee'; return m;
}

/* the left wheel of the pair: wind instead of fire */
function pair(L) { if (L.mat2) return L; L.mat2 = material(L); const U = L.mat2.userData.U; if (L.J.glow2) { L.mat2.color.setRGB(1.25, .82, .58); U.mGlow.value.setRGB(...L.J.glow2); } else { U.mTint.value.set(.10, .95, .85, 1); U.mGlow.value.setRGB(.12, .75, 1); } return L; }
/* the same weapon for the big scene, where nothing else needs a picture of the surroundings to reflect: this one brings its own */
function outside(id, env) { const L = lib[id]; if (!L) return null; if (!L.out) { L.out = Object.assign({}, L, { mat: material(L), mat2: null }); if (kind(id) === 'vong') pair(L.out); } for (const m of [L.out.mat, L.out.mat2]) if (m && m.envMap !== env) { m.envMap = env; m.needsUpdate = true; } return L.out; }
/* ---------- the weapons, put together from their pieces ---------- */
const PI = Math.PI, D2R = PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
const v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), q1 = new Qn(), q2 = new Qn(), m1 = new T.Matrix4(), e1 = new T.Euler();
/* something hanging: a chain of points that falls, swings and pulls the bones of a mesh modelled straight down (-y) */
class Hang {
  constructor(L, part, len, n = 7) {
    const g = L.G[part], p = g.attributes.position; this.n = n; this.d = len / (n - 1); this.P = []; this.O = []; for (let i = 0; i < n; i++) { this.P.push(new V3(0, -i * this.d, 0)); this.O.push(new V3(0, -i * this.d, 0)); }
    if (!g.attributes.skinIndex) { const a = new Uint8Array(p.count * 4), w = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const s = clamp(-p.getY(i) / this.d, 0, n - 1.001), k = Math.floor(s), f = ss(0, 1, s - k); a[i * 4] = k; a[i * 4 + 1] = Math.min(n - 1, k + 1); w[i * 4] = 1 - f; w[i * 4 + 1] = f; } g.setAttribute('skinIndex', new T.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); }
    this.bones = this.P.map(() => new T.Bone()); const inv = this.P.map((_, i) => new T.Matrix4().makeTranslation(0, i * this.d, 0)); this.obj = new T.Group(); this.bones.forEach(b => this.obj.add(b)); const m = this.mesh = new T.SkinnedMesh(g, L.mat); m.frustumCulled = false; m.bind(new T.Skeleton(this.bones, inv), new T.Matrix4()); this.obj.add(m); this.first = true; this.face = new V3(1, 0, 0);
  }
  step(dt, top, face, grav = 7) { // top: where it is tied, face: which way its flat side looks; all in the hands' space
    const P = this.P, O = this.O; if (this.first || P[0].distanceTo(top) > .5) { this.first = false; P.forEach((p, i) => { p.set(top.x, top.y - i * this.d, top.z); O[i].copy(p); }); } const k = Math.min(4, Math.max(1, Math.ceil(dt * 90))), h = Math.min(.05, dt) / k, from = v4.copy(P[0]).clone();
    for (let s = 1; s <= k; s++) { P[0].lerpVectors(from, top, s / k); for (let i = 1; i < P.length; i++) { const p = P[i], o = O[i], dr = Math.pow(.10, h); v1.subVectors(p, o).multiplyScalar(dr); o.copy(p); p.add(v1); p.y -= grav * h * h; }
      for (let r = 0; r < 5; r++) for (let i = 1; i < P.length; i++) { v1.subVectors(P[i], P[i - 1]); const l = v1.length() || 1e-6, c = (l - this.d) / l; if (i === 1) P[i].addScaledVector(v1, -c); else { P[i].addScaledVector(v1, -c * .5); P[i - 1].addScaledVector(v1, c * .5); } } P[0].lerpVectors(from, top, s / k); }
    const f = this.face.copy(face); for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; v1.subVectors(a, b).normalize(); v2.copy(f).addScaledVector(v1, -f.dot(v1)).normalize(); f.copy(v2); v3.crossVectors(v2, v1); m1.makeBasis(v3.negate(), v1, v2.negate()); this.bones[i].quaternion.setFromRotationMatrix(m1.makeBasis(v3.crossVectors(v1, v2), v1, v2)); this.bones[i].position.copy(P[i]); }
  }
}
const part = (L, name, to, mat) => { const m = new T.Mesh(L.G[name], mat || L.mat); m.frustumCulled = false; to.add(m); return m; };
/* Every kit: root = where the hand holds it (handle along z, blade or front to -z, edge to -y), S = its moving parts, set(S) puts them in place, a and b = the two ends of its trail */
/* a weapon of one piece, with or without something that hangs from it. ends: the two ends of its trail, tie: where the cord is tied, hang: its length and number of joints */
const solo = (name, d = {}) => L => { const J = L.J, own = !!L.G[name], g = new T.Group(), e = J.ends || [d.a, d.b], k = { root: g, S: {}, set() {}, a: e[0], b: e[1] }; part(L, own ? name : 'body', g).position.z = own ? d.z || 0 : 0; if (L.G.tassel) { k.hang = new Hang(L, 'tassel', ...(J.hang || d.hang)); k.tie = J.tie || d.tie; } return k; };
const KIT = {
  gam: solo('body'), dai: solo('body'), bua: solo('body'),
  buom(L) { // balisong. S.a: turn of the blade round the held handle (degrees, 0 open, 180 closed), S.b: turn of the free handle against the held one (from a to a + 180)
    const g = new T.Group(), z = -.060, h1 = part(L, 'h1', g), bl = new T.Group(), h2 = new T.Group(); h1.position.set(0, .005, z); g.add(bl); part(L, 'blade', bl).position.set(0, -.005, 0); bl.position.set(0, .005, z); g.add(h2); part(L, 'h2', h2); const la = part(L, 'latch', h2); la.position.set(0, 0, .118); la.rotation.x = -.5;
    return { root: g, S: { a: 0, b: 0 }, set(S) { const A = S.a * D2R; bl.rotation.x = A; const c = Math.cos(A), s = Math.sin(A); h2.position.set(0, .005 - .010 * c, z - .010 * s); h2.rotation.x = S.b * D2R; }, tip(o) { return o.set(0, -.0026, -.112).applyEuler(bl.rotation).add(bl.position); }, a: [0, 0, -.075], b: [0, -.003, L.J.ends ? -.182 : -.172] };
  },
  trao(L) { const g = new T.Group(), s = new T.Group(); const R = L.J.ring; s.position.set(0, R[1] / 1000, R[2] / 1000); g.add(s); part(L, 'body', s).position.copy(s.position).negate(); return { root: g, S: { a: 0 }, set(S) { s.rotation.x = S.a * D2R; }, ends(S, a, b) { const e = L.J.ends; e ? a.fromArray(e[0]) : a.set(0, .004, -.050); e ? b.fromArray(e[1]) : b.set(0, -.047, -.108); a.sub(s.position).applyAxisAngle(X, S.a * D2R).add(s.position); b.sub(s.position).applyAxisAngle(X, S.a * D2R).add(s.position); } }; },
  gay(L) { // staff. S.l: length of the middle part 0..1 (and more: it can grow), S.at: where along the staff the hand is (share of its half length, + = towards the front end)
    const g = new T.Group(), r = new T.Group(); g.add(r); const m = part(L, 'mid', r), a = part(L, 'end', r), b = part(L, L.G.end2 ? 'end2' : 'end', r), H = L.J.half / 1000, [E0, E1] = L.J.ends || [.02, .205]; b.rotation.y = PI; const half = S => H * Math.max(.02, S.l); return { root: g, S: { l: 1, at: 0 }, both: !L.G.end2, half, set(S) { const h = half(S); m.scale.z = h / H; a.position.z = -h; b.position.z = h; r.position.z = S.at * h; }, ends(S, a, b, j) { const h = half(S), o = S.at * h, k = j ? 1 : -1; a.set(0, 0, o + k * (h + E0)); b.set(0, 0, o + k * (h + E1)); }, tail(S) { return S.at * half(S) + half(S) + (L.G.end2 ? .070 : .205); } };
  },
  quat(L) { return fan(L); },
  riu: solo('axe', { z: -.010, a: [0, -.030, -.205], b: [0, -.112, -.215] }), kiem: solo('sword', { tie: [0, 0, .068], hang: [.200, 7], a: [0, 0, -.20], b: [0, 0, -.575] }),
  con(L) { // nunchaku. The loose stick follows S.th (degrees) round the direction S.x S.y S.z as far as S.w says, hangs and swings by itself otherwise; S.l: held by the left hand
    const g = new T.Group(), st = part(L, 'stick', g), n = 8, li = new T.InstancedMesh(L.G.link, L.mat, n), free = new T.Group(), pit = L.J.pitch / 1000, len = pit * (n - .6), far = .292, e1 = new V3(), p = [new V3(), new V3()], o = [new V3(), new V3()], tg = [new V3(), new V3()], ax = new V3(1, 0, 0), d = new V3(), c = new V3(), u = new V3(), w = new V3(), q = new Qn(), qr = new Qn().setFromAxisAngle(new V3(0, 0, 1), PI / 2), m = new T.Matrix4(), one = new V3(1, 1, 1), N = new V3(), R = new V3(); let first = true, last = null;
    st.position.z = -.150; li.frustumCulled = false; part(L, 'stick', free);
    return { root: g, S: { th: 0, x: 0, y: 0, z: 1, h: 0, w: 0, l: 0 }, free: true, extra: [li, free], set() {},
      sim(dt, P, V, s) { const S = P.S; e1.set(0, 0, -.150).applyQuaternion(P.Wq).add(P.Wp); N.set(S.x, S.y, S.z).normalize(); R.set(0, S.h - 1, -S.h); u.copy(R).addScaledVector(N, -R.dot(N)).normalize(); w.crossVectors(N, u); const t = S.th * D2R; d.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); tg[0].copy(e1).addScaledVector(d, len); const lag = last == null ? 0 : clamp((S.th - last) / Math.max(dt, .001) * .00032, -.5, .5); last = S.th; c.copy(u).multiplyScalar(Math.cos(t - lag)).addScaledVector(w, Math.sin(t - lag)); tg[1].copy(tg[0]).addScaledVector(c, far);
        if (S.l > .001) { d.set(0, 0, -.150).applyQuaternion(P.Gq).add(P.Gp); c.set(0, 0, .142).applyQuaternion(P.Gq).add(P.Gp); tg[0].lerp(d, S.l); tg[1].lerp(c, S.l); } const k = Math.max(S.w, S.l);
        if (first || p[0].distanceTo(e1) > .7) { first = false; p[0].copy(e1); p[0].y -= len; p[1].copy(p[0]); p[1].y -= far; o[0].copy(p[0]); o[1].copy(p[1]); }
        const dr = Math.pow(.35, dt); for (let i = 0; i < 2; i++) { v1.subVectors(p[i], o[i]).multiplyScalar(dr); o[i].copy(p[i]); p[i].add(v1); p[i].y -= 9 * dt * dt; if (k > 0) p[i].lerp(tg[i], k); }
        for (let r = 0; r < 6; r++) { v1.subVectors(p[0], e1); let l = v1.length() || 1e-6; if (l > len) p[0].addScaledVector(v1, (len - l) / l); v1.subVectors(p[1], p[0]); l = v1.length() || 1e-6; const f = (l - far) / l; p[0].addScaledVector(v1, f * .3); p[1].addScaledVector(v1, -f * .7); } v1.subVectors(p[0], e1); const l = v1.length(); if (l > len) { v1.multiplyScalar((len - l) / l); p[0].add(v1); p[1].add(v1); }
        const z = d.subVectors(p[1], p[0]).normalize(); if (S.l > .5) c.set(1, 0, 0).applyQuaternion(P.Gq); else c.copy(ax); c.addScaledVector(z, -c.dot(z)).normalize(); ax.copy(c); free.quaternion.setFromRotationMatrix(m1.makeBasis(c, u.crossVectors(z, c), z)); free.position.copy(p[0]);
        v1.set(0, 0, -1).applyQuaternion(P.Wq); const gap = p[0].distanceTo(e1), sag = Math.sqrt(Math.max(0, len * len - gap * gap)) * .5; v2.lerpVectors(e1, p[0], .5); v2.y -= sag; if (gap < len * .6) v2.addScaledVector(v1, sag * .4); // the chain: a soft curve between the two eyes
        const at = (x, out) => out.copy(e1).multiplyScalar((1 - x) * (1 - x)).addScaledVector(v2, 2 * x * (1 - x)).addScaledVector(p[0], x * x); for (let i = 0; i < n; i++) { at((i + .5) / n, v3); at((i + 1) / n, v4); at(i / n, c); v4.sub(c).normalize(); u.copy(ax).addScaledVector(v4, -ax.dot(v4)).normalize(); m1.makeBasis(u, c.crossVectors(v4, u), v4); q.setFromRotationMatrix(m1); if (i % 2) q.multiply(qr); li.setMatrixAt(i, m.compose(v3, q, one)); } li.instanceMatrix.needsUpdate = true; },
      ends(P, a, b) { v1.subVectors(p[1], p[0]); a.copy(p[0]).addScaledVector(v1, L.id === 's-neon' ? .82 : .34); b.copy(p[1]); } };
  },
  vong(L, left) { const g = new T.Group(), s = new T.Group(); g.add(s); part(L, 'wheel', s, left ? L.mat2 : L.mat); s.position.y = -.104; s.children[0].position.y = .104; return { root: g, S: { a: 0 }, set(S) { s.rotation.x = S.a * D2R; }, ends(S, a, b) { const t = S.a * D2R; a.set(0, -.094 * Math.cos(t), -.094 * Math.sin(t)); b.set(0, -.146 * Math.cos(t), -.146 * Math.sin(t)); a.y -= .104; b.y -= .104; } }; },
};
/* folding fan: ribs on one rivet, a pleated leaf worked out from the opening angle. S.o: 0 closed .. 1 open, S.c: which way its middle points (degrees, + = away from the edge side) */
function fan(L) {
  const F = L.J.leaf, n = F.n, g = new T.Group(), f = new T.Group(), ribs = new T.InstancedMesh(L.G.rib, L.mat, n - 2), g1 = part(L, 'guard', f), g2 = part(L, 'guard', f), pleat = part(L, 'pleat', f), ra = F.ra / 1000, rb = F.rb / 1000, t = .00125, RAD = [0, .5, 1], pan = (n - 1) * 2; ribs.frustumCulled = false; f.add(ribs); part(L, 'rivet', f); g.add(f); f.position.z = .052;
  const cnt = pan * 6 * 2, P = new Float32Array(cnt * 3), N = new Float32Array(cnt * 3), U = new Float32Array(cnt * 2), I = []; for (let s = 0; s < 2; s++) for (let i = 0; i < pan; i++) { const o = (s * pan + i) * 6, R = s ? F.back : F.front; for (let e = 0; e < 2; e++) for (let r = 0; r < 3; r++) { const k = o + e * 3 + r, u = (i + e) / pan; U[k * 2] = R[0] + (R[2] - R[0]) * (s ? u : 1 - u); U[k * 2 + 1] = R[3] + (R[1] - R[3]) * RAD[r]; } for (const r of [0, 1]) { const a = o + r, b = o + r + 1, c = o + 3 + r + 1, d = o + 3 + r; s ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); } }
  const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(P, 3), na = new T.BufferAttribute(N, 3); pa.setUsage(T.DynamicDrawUsage); na.setUsage(T.DynamicDrawUsage); geo.setAttribute('position', pa); geo.setAttribute('normal', na); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.setIndex(I); const leaf = new T.Mesh(geo, L.mat); leaf.frustumCulled = false; f.add(leaf); const hang = new Hang(L, 'tassel', .124, 6);
  const q = new Qn(), m = new T.Matrix4(), p = new V3(), one = new V3(1, 1, 1), at = [], edge = new V3(); for (let i = 0; i <= pan; i++) at.push([new V3(), new V3(), new V3()]);
  return { root: g, body: f, S: { o: 0, c: 0 }, hang, tie: [0, 0, .063], last: -1, ends(S, a, b) { const c = S.c * D2R; a.set(0, .100 * Math.sin(c), -.100 * Math.cos(c)); b.set(0, .243 * Math.sin(c), -.243 * Math.cos(c)); a.z += .052; b.z += .052; }, set(S) {
    f.rotation.x = S.c * D2R; const o = clamp(S.o, 0, 1); if (o === this.last) return; this.last = o; const A = F.th * Math.max(o, .004), d = A / (n - 1), x = i => (i - (n - 1) / 2) * t; // seen from +x the angle grows from left to right: the painting is on that side
    for (let i = 0; i < n; i++) { const a = -A / 2 + i * d; q.setFromAxisAngle(X, a); if (i === 0) { g1.position.set(-(n - 1) / 2 * t - .0024, 0, 0); g1.quaternion.copy(q); } else if (i === n - 1) { g2.position.set((n - 1) / 2 * t + .0024, 0, 0); g2.quaternion.copy(q); } else { m.compose(p.set(x(i), 0, 0), q, one); ribs.setMatrixAt(i - 1, m); } } ribs.instanceMatrix.needsUpdate = true;
    leaf.visible = o > .012; pleat.visible = o < .05; const w0 = F.th / (n - 1) / 2 * 1.02, h0 = Math.min(.046, Math.sqrt(Math.max(0, w0 * w0 - d * d / 4))) * ss(0, .12, o); // height of the folds
    for (let i = 0; i <= pan; i++) { const a = -A / 2 + i * d / 2, c = Math.cos(a), s = Math.sin(a), k = i / 2; for (let r = 0; r < 3; r++) { const R = ra + (rb - ra) * RAD[r]; at[i][r].set(x(k) + (i % 2 ? h0 * R : 0), s * R, -c * R); } }
    for (let s = 0; s < 2; s++) for (let i = 0; i < pan; i++) { const o2 = (s * pan + i) * 6; v1.subVectors(at[i][2], at[i][0]); v2.subVectors(at[i + 1][0], at[i][0]); v3.crossVectors(v1, v2).normalize(); if (v3.x < 0) v3.negate(); if (s) v3.negate(); for (let e = 0; e < 2; e++) for (let r = 0; r < 3; r++) { const k = (o2 + e * 3 + r) * 3, z = at[i + e][r]; P[k] = z.x + (s ? -.00135 : .0008); P[k + 1] = z.y; P[k + 2] = z.z; N[k] = v3.x; N[k + 1] = v3.y; N[k + 2] = v3.z; } }
    pa.needsUpdate = na.needsUpdate = true; } };
}

/* ---------- how each weapon is held ----------
   r: thickness of the handle (radius, m); t: how far the handle leans towards the fingers on the thumb side; rev: blade on the side of the little finger; c: where the handle crosses the palm (share of the way to the knuckles); side: how far its middle is moved towards the thumb */
const HOLD = {
  dao: { r: .0150, t: .42, thumb: 'side' }, buom: { r: .0092, t: .40, thumb: 'side' }, trao: { r: .0100, t: .14, thumb: 'lock', rev: true, ring: true, side: -.031 }, gay: { r: .0118, t: .30, thumb: 'wrap' }, quat: { r: .0088, t: .46, thumb: 'along' },
  riu: { r: .0128, t: .36, thumb: 'wrap' }, kiem: { r: .0108, t: .52, thumb: 'side' }, con: { r: .0140, t: .34, thumb: 'wrap' }, vong: { r: .0122, t: .10, thumb: 'wrap' },
  gam: { r: .0142, t: .42, thumb: 'side' }, dai: { r: .0132, t: .30, thumb: 'wrap' }, bua: { r: .0128, t: .34, thumb: 'wrap' }, 's-muc': { r: .0114, t: .32, thumb: 'wrap' }, 's-kim': { r: .0112, t: .14, thumb: 'lock', rev: true, ring: true, side: -.031 },
}, holdOf = id => HOLD[id] || HOLD[kind(id)];
const n0 = new V3(), n1 = new V3(), n2 = new V3(), n3 = new V3(), n4 = new V3();
function palm(A, H) { return [H.side || 0, A.R.F[1][0][1] * (H.c || .84), .0155 + H.r]; }
/* put a hand round a handle whose middle is at P; a = way the blade points, e = way its edge looks (made square to a) */
function hold(A, H, P, a, e) {
  const s = H.rev ? -1 : 1, c = palm(A, H), ct = Math.cos(H.t), st = Math.sin(H.t); n0.copy(a).normalize(); n1.copy(e).addScaledVector(n0, -e.dot(n0)).normalize(); n0.multiplyScalar(s);
  n2.copy(n0).multiplyScalar(ct).addScaledVector(n1, -st); n3.copy(n0).multiplyScalar(st).addScaledVector(n1, ct); n4.crossVectors(n2, n3).multiplyScalar(A.R.m); // thumb side, fingers, out of the palm
  A.set(v1.copy(P).addScaledVector(n2, -c[0]).addScaledVector(n3, -c[1]).addScaledVector(n4, -c[2]), n2.clone(), n3.clone());
}
/* the wrist seen from the weapon: { p, q } */
function holdT(A, H) { const put = A.put; let r = null; A.put = (p, q) => { r = { p: p.clone(), q: q.clone() }; return A; }; hold(A, H, new V3(), new V3(0, 0, -1), new V3(0, -1, 0)); A.put = put; return r; }
const orient = (g, P, a, e) => { v1.copy(a).normalize().negate(); v2.copy(e).addScaledVector(v1, -e.dot(v1)).normalize().negate(); m1.makeBasis(v3.crossVectors(v2, v1), v2, v1); g.quaternion.setFromRotationMatrix(m1); g.position.copy(P); }; // weapon: z = -a, y = -e
const gripOf = (A, H) => { const c = palm(A, H); c[1] -= Math.tan(H.t) * c[0]; c[0] = 0; const p = HANDS.grip(A.R, H.r, c, H.t, H.thumb); if (H.ring) p[1] = [1, 66, 46, 26]; return p; };
/* ---------- on show in the armoury: the weapon laid out so that all of its shape can be seen, turned by the lobby; about a metre wide ---------- */
const SHOW = { // k: size, p: where its middle goes (own axes, m), r: turn (degrees) after it has been laid on its side, S: how its parts stand
  buom: { k: 4.6, p: [0, .004, .036], r: [0, 0, 24], S: { a: 0, b: 0 } }, trao: { k: 4.9, p: [0, .012, .026], r: [0, 0, 14], S: { a: 0 } }, gay: { k: 1.32, p: [0, 0, 0], r: [0, 0, 27], S: { l: .30, at: 0 } }, quat: { k: 2.15, p: [0, 0, .045], r: [0, 0, -90], S: { o: 1, c: 0 } },
  riu: { k: 2.0, p: [0, .045, .095], r: [0, 0, 22], S: {} }, kiem: { k: 1.38, p: [0, 0, .225], r: [0, 0, 22], S: {} }, con: { k: 1.55, p: [0, .055, 0], r: [0, 0, 0], S: { th: -29, x: 1, y: 0, z: 0, h: 1, w: 1, l: 0 } }, vong: { k: 1.8, p: [0, .104, 0], r: [0, 0, 0], S: { a: 0 } },
  gam: { k: 3.2, p: [0, .002, .082], r: [0, 0, 24], S: {} }, dai: { k: .92, p: [0, 0, -.105], r: [0, 0, 24], S: {} }, bua: { k: 2.05, p: [0, 0, .070], r: [0, 0, 24], S: {} }, 's-muc': { k: 1.75, p: [0, 0, .030], r: [0, 0, 27], S: { l: 1, at: 0 } }, 's-kim': { k: 4.0, p: [0, .020, .026], r: [0, 0, 14], S: { a: 0 } }, 's-dong': { k: 1.9, p: [0, .034, .075], r: [0, 0, 22], S: {} },
};
function stand(id, knife) { // knife: the ready made knife of a rifle skin instead
  if (!knife && !lib[id]) return null; const w = SHOW[id] || SHOW[kind(id)] || { k: 3, p: [0, 0, .10], r: [0, 0, 20], S: {} }, out = new T.Group(), tilt = new T.Group(), lay = new T.Group(), put = new T.Group(); out.add(tilt); tilt.add(lay); lay.add(put); lay.rotation.y = PI / 2; tilt.rotation.set(...w.r.map(a => a * D2R)); put.scale.setScalar(w.k); put.position.fromArray(w.p).multiplyScalar(w.k);
  if (knife) { put.add(knife); out.step = () => {}; return out; }
  const kd = kind(id), K = KIT[kd](lib[id]), S = Object.assign({}, K.S, w.S); put.add(K.root); K.set(S); let hang = null;
  if (kd === 'vong') { const B = KIT.vong(lib[id], true); B.set({ a: 0 }); put.add(B.root); K.root.position.z = -.165; B.root.position.z = .165; }
  if (kd === 'con') { K.extra.forEach(o => put.add(o)); K.root.position.set(0, -.07, .19); K.root.quaternion.setFromAxisAngle(X, .50); const P = { S, Wp: K.root.position, Wq: K.root.quaternion, Gp: new V3(), Gq: new Qn() }; for (let i = 0; i < 40; i++) K.sim(.016, P); }
  if (K.hang) { hang = K.hang; out.add(hang.obj); hang.obj.scale.setScalar(1); }
  let a0 = null, sw = 0, sv = 0; const top = new V3(), face = new V3(), inv = new T.Matrix4();
  out.step = dt => { if (!hang) return; // the tassel hangs down whichever way the weapon is turned, and swings a little
    out.updateMatrixWorld(true); inv.copy(out.matrixWorld).invert(); top.fromArray(K.tie).applyMatrix4(K.root.matrixWorld).applyMatrix4(inv); const a = out.rotation.y, da = a0 == null ? 0 : Math.max(-.2, Math.min(.2, a - a0)); a0 = a; sv += (-sw * 40 - sv * 2.6) * Math.min(dt, .05) + da * 2; sw += sv * Math.min(dt, .05);
    const k = w.k, d = v1.set(0, -1, 0).applyQuaternion(q1.setFromRotationMatrix(inv)).clone(), side = v2.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q1).clone(), P = hang.P; face.copy(v3.crossVectors(side, d)).normalize(); let p = top.clone(); const n = P.length, st = hang.d * k;
    for (let i = 0; i < n; i++) { const t = sw * (.35 + i / n) * .8, dir = d.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t)); hang.bones[i].position.copy(p); hang.bones[i].scale.setScalar(k); m1.makeBasis(v3.crossVectors(v4.copy(dir).negate(), face).normalize(), v4.clone(), face); hang.bones[i].quaternion.setFromRotationMatrix(m1); p = p.clone().addScaledVector(dir, st); } };
  return out;
}
/* give back the graphics memory of a weapon that is not in use (phones); its pictures are sent again when it is shown the next time */
const drop = id => { const L = lib[id]; if (L) [L.map, L.nor, L.orm].forEach(t => t.dispose()); };
const kit = (id, L, left) => KIT[kind(id)](L, left);
return { load, lib, outside, material, clock, KIT, kit, kind, LINES, holdOf, Hang, HOLD, hold, holdT, orient, gripOf, stand, SHOW, drop, ready: id => !!lib[id] };
})();
