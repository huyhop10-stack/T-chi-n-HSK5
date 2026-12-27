/* The light rifle that people seen from outside carry (arms/low.json), and two plain things for the player's own hands should the files of the chosen rifle or blade not be here (yet).
   The first rifle, knives and arms of this game used to live here too; they ran along unseen under the new ones until v24. */
window.ARMS = (() => {
const T = window.THREE, V3 = T.Vector3; let D = null, job = null;
const bytes = PICS.bytes, arr = (s, A) => new A(bytes(s).buffer);
const load = () => job || (job = PICS.json('arms/low.json').then(J => { D = Object.entries(J.lo).map(([k, m]) => ({ body: k === 'body' || k === 'mbody', p: arr(m.pos, Int16Array), n: arr(m.nor, Int8Array), a: arr(m.ao, Uint8Array), i: arr(m.idx, Uint16Array) })); return D; }).catch(e => { job = null; throw e; }));
const PAINT = { bronze: 0x4a9480, paper: 0xf0ece2, storm: 0x1d2c58, jadefly: 0x3fae88, ink: 0xd8d3c8, scale: 0x9a1f14, nebula: 0x4b2a8a, jade: 0x66cfae, neon: 0x2a1026, gold: 0xe0b34a }, geo = {}; let mat = null;
function rifleLow(k) { // one draw, colours stored per point
  if (!D) return null; mat = mat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25 });
  if (!geo[k.id]) { const P = [], N = [], C = [], I = [], bc = new T.Color(k.tex ? PAINT[k.tex] : 0x4a505a), dc = new T.Color(0x24272c);
    for (const m of D) { const c = m.body ? bc : dc, o = P.length / 3, n = m.p.length / 4; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { P.push(m.p[i * 4 + j] / 32000); N.push(m.n[i * 4 + j] / 127); } const s = .35 + .65 * m.a[i] / 255; C.push(c.r * s, c.g * s, c.b * s); } for (const i of m.i) I.push(i + o); }
    const g = geo[k.id] = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); }
  const m = new T.Mesh(geo[k.id], mat); m.castShadow = true; return m;
}
function knife(k) {
  const g = new T.Group(), st = k.style; // blade towards -z
  const steel = new T.MeshStandardMaterial({ color: k.metal ? 0xf0c860 : 0xd3d8de, metalness: .96, roughness: .24, emissive: k.glow, emissiveIntensity: .03 }), grip = new T.MeshStandardMaterial({ color: k.tex ? PAINT[k.tex] : k.id === 'std' ? 0x4a515c : k.body, roughness: .5, metalness: .15 }), acc = new T.MeshStandardMaterial({ color: k.acc, emissive: k.glow, emissiveIntensity: .6, roughness: .32, metalness: .5 });
  const PROF = { bronze: [[0, -.02], [.05, -.045], [.2, -.03], [.25, 0], [.2, .03], [.05, .045], [0, .02]], paper: [[0, -.02], [.09, -.03], [.18, -.012], [.29, 0], [.17, .02], [.1, .035], [0, .022]], storm: [[0, -.015], [.06, -.025], [.1, .005], [.15, -.02], [.2, .01], [.28, -.005], [.22, .025], [.16, .005], [.11, .03], [.05, .012], [0, .02]], butterfly: [[0, -.012], [.18, -.014], [.24, 0], [.2, .012], [.1, .02], [0, .016]] }, pf = PROF[st] || [[0, -.018], [.2, -.022], [.27, 0], [.24, .012], [.16, .028], [0, .03]];
  // ground blade: a flat core and a bevel running to the edge all round
  { const cx = pf.reduce((a, p) => a + p[0], 0) / pf.length, inn = pf.map(([x, y]) => [x + (cx - x) * .08, y * .42]), P = [], q = (a, b, c) => P.push(...a, ...b, ...c), v = ([x, y], w) => [w, y, -x]; const n = pf.length;
    for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = v(pf[i], 0), b = v(pf[j], 0), c = v(inn[j], s * .0032), d = v(inn[i], s * .0032); s > 0 ? (q(a, c, b), q(a, d, c)) : (q(a, b, c), q(a, c, d)); }
      const sh = T.ShapeUtils.triangulateShape(inn.map(p => new T.Vector2(...p)), []); for (const [a, b, c] of sh) { const A = v(inn[a], s * .0032), B = v(inn[b], s * .0032), C = v(inn[c], s * .0032); s > 0 ? q(A, C, B) : q(A, B, C); } }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bg.computeVertexNormals(); steel.side = T.DoubleSide; const b = new T.Mesh(bg, steel); b.position.z = -.05; g.add(b); }
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const guard = add(new T.CapsuleGeometry(.008, .062, 4, 12), acc, 0, .005, -.046); guard.scale.set(1.5, 1, 1.05);
  const hp = [[.001, 0], [.0145, .001], [.0165, .012], [.0145, .030], [.0162, .052], [.0150, .075], [.0170, .100], [.0150, .112], [.001, .113]].map(p => new T.Vector2(...p)), handle = add(new T.LatheGeometry(hp, 20), grip, 0, .003, -.038); handle.rotation.x = Math.PI / 2; handle.scale.set(.82, 1, 1.12);
  for (let i = 0; i < 4; i++) { const r = add(new T.TorusGeometry(.0155, .0018, 8, 22), acc, 0, .003, -.018 + i * .022); r.scale.set(.86, 1.14, 1); }
  const pom = add(new T.SphereGeometry(.0175, 18, 12), steel, 0, .003, .080); pom.scale.set(.85, 1.1, .8);
  if (st === 'bronze') { steel.color.set(0x5aa48c); steel.roughness = .42; guard.scale.set(2, 1.35, 1.2); const r = add(new T.TorusGeometry(.021, .0055, 10, 26), acc, 0, .003, .108); r.rotation.y = Math.PI / 2; }
  if (st === 'paper') { steel.color.set(0xf6f3ec); steel.metalness = 0; steel.roughness = .85; steel.flatShading = true; const p = add(new T.ConeGeometry(.007, .028, 4), acc, 0, .003, -.340); p.rotation.x = -Math.PI / 2; }
  if (st === 'storm') { steel.color.set(0x8af4ff); steel.emissive.set(0x1ab8ff); steel.emissiveIntensity = .7; steel.metalness = .4; }
  if (st === 'butterfly') { steel.color.set(0x7fe6c2); steel.emissive.set(0x2fae86); steel.emissiveIntensity = .2; steel.metalness = .3; steel.roughness = .12; [-1, 1].forEach(s => add(new T.BoxGeometry(.008, .024, .115), acc, s * .0165, .003, .022)); }
  return g;
}
/* the player's own view while not even the hands are here: the light rifle by itself, and the plain knife. As soon as there are hands, guns.js puts the light rifle into them and dance.js the knife */
function view(cam) {
  const gunR = new T.Group(), knR = new T.Group(), lamp = new T.PointLight(0xffb066, 0, 2.2, 1.6), Vw = { gunR, knR, lamp, gun: null, id: '' }; cam.add(gunR, knR, lamp); gunR.visible = knR.visible = false; let kick = 0, drop = 0, t = 0, was = null, turn = 0;
  Vw.set = (skin, on) => { const id = on ? skin.id + !!D : ''; if (id === Vw.id) return; Vw.id = id; knR.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); gunR.clear(); knR.clear(); Vw.gun = null; gunR.visible = knR.visible = false; if (!on) return; if (Vw.gun = rifleLow(skin)) { Vw.gun.userData = { port: new V3(.03, .057, -.07) }; gunR.add(Vw.gun); } knR.add(knife(skin)); };
  Vw.fire = () => { kick = 1; }; Vw.turn = () => { turn = turn || 1e-3; }; /* a simple turn of the knife instead of its dance */ Vw.land = v => { drop = Math.min(.05, v * .006); };
  Vw.at = (p, big, out) => { gunR.updateMatrixWorld(true); out.copy(p); if (Vw.gun) Vw.gun.localToWorld(out); out.applyMatrix4(cam.matrixWorldInverse); const k = Math.tan(big.fov * Math.PI / 360) / Math.tan(cam.fov * Math.PI / 360); out.x *= k; out.y *= k; return out.applyMatrix4(big.matrixWorld); }; // a point on the rifle in the big scene, as it appears on screen (the two cameras have different lenses)
  Vw.step = (dt, s) => { if (!Vw.id) return; t += dt; kick *= Math.exp(-dt * 14); drop *= Math.exp(-dt * 9); const nx = Math.max(.5, Math.min(1, cam.aspect * .8)), bx = Math.sin(s.bob) * .0085 * s.sp, by = -Math.abs(Math.cos(s.bob)) * .010 * s.sp + Math.sin(t * 1.5) * .0012 - drop, down = s.reload >= 0 ? Math.sin(Math.PI * s.reload) * .30 : 0, sw = Math.max(0, s.swap); gunR.visible = s.gun && !s.hide && s.ads < .55 && !!Vw.gun; knR.visible = !s.gun && !s.hide && !s.bare; lamp.intensity = kick > .75 && gunR.visible ? 5 : 0; lamp.position.set(.1, .0, -.75);
    gunR.position.set(.118 * nx + bx, -.152 + by - .26 * sw - down, -.335 + kick * .03); gunR.rotation.set(kick * .05 - .75 * sw - down * 1.6, .05, .35 * sw); knR.position.set(.17 * nx - s.swing * (s.heavy ? .08 : .24) + bx, -.165 + by - .30 * sw, -.36 - s.swing * (s.heavy ? .20 : .04)); knR.rotation.set(.62 - s.swing * (s.heavy ? 1 : .3), .3 + s.swing * (s.heavy ? 0 : 1.2), .16 - s.swing * (s.heavy ? 0 : .9)); if (turn) { turn += dt / 1.6; if (turn >= 1 || s.gun || s.swing > 0) turn = 0; const u = Math.sin(Math.PI * turn), e = T.MathUtils.smootherstep(turn, .2, .7); knR.position.x -= .1 * u; knR.position.y += .05 * u; knR.rotation.x += .5 * u; knR.rotation.y += .6 * u; if (knR.children[0]) knR.children[0].rotation.z = Math.PI * e * (turn ? 1 : 0); } };
  Vw.show = on => { if (on) was = [gunR.visible, knR.visible]; [gunR.visible, knR.visible] = on ? [true, true] : was; }; return Vw;
}
return { load, rifleLow, knife, view, get ready() { return !!D; } };
})();
