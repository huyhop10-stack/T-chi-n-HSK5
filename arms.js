/* Rifles, knives and the player's own arms. The rifle was modelled for this game (arms/rifle.json: shape, arms/rifle.webp:
   soft shading, worn edges, markings); every skin line keeps its own colours, pattern and ornaments. The arms are the real
   arms of the chosen agent (people.js), so the sleeves and hands match the character. */
window.ARMS = (() => {
const T = window.THREE, V3 = T.Vector3, Qn = T.Quaternion; let D = null, atlas = null, job = null;
const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }, arr = (s, A) => new A(bytes(s).buffer);
async function image(url) { const i = new Image(); i.src = url; await i.decode(); return i; }
function load() {
  return job || (job = (async () => {
    const [J, im] = await Promise.all([fetch('arms/rifle.json').then(r => { if (!r.ok) throw new Error('rifle'); return r.json(); }), image('arms/rifle.webp')]);
    atlas = new T.Texture(im); atlas.flipY = false; atlas.anisotropy = 4; atlas.needsUpdate = true;
    const G = { hi: {}, lo: {} }; for (const l of ['hi', 'lo']) for (const k in J[l]) { const m = J[l][k], n = m.n, q = arr(m.pos, Int16Array), p = new Float32Array(n * 3), uv = new Float32Array(n * 2), g = new T.BufferGeometry();
      for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) p[i * 3 + j] = q[i * 4 + j] / 32000; uv[i * 2] = p[i * 3 + 2] * 2.2; uv[i * 2 + 1] = (p[i * 3 + 1] - Math.abs(p[i * 3])) * 2.2; }
      g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(arr(m.nor, Int8Array), 4, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(arr(m.idx, Uint16Array), 1));
      if (m.uv) g.setAttribute('at', new T.BufferAttribute(arr(m.uv, Uint16Array), 2, true)); if (m.ao) g.userData.ao = arr(m.ao, Uint8Array); g.computeBoundingSphere(); G[l][k] = g; }
    D = { G, lens: J.lens }; return D;
  })().catch(e => { job = null; throw e; }));
}

/* ---------- skin patterns (drawn here, 4x the size of the first version) ---------- */
function skinTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.scale(4, 4);
  const R = Math.random;
  if (kind === 'ink') { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#111'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const w = 4 + R() * 18, a = [0, 0, 0, 0, 0, 0, 0, 0].map(() => R() * 256); for (let k = 0; k < 14; k++) { g.lineWidth = w * (.15 + R() * .5); g.globalAlpha = .12 + R() * .4; g.beginPath(); const o = (R() - .5) * w * .7; g.moveTo(a[0] + o, a[1] + o); g.bezierCurveTo(a[2] + o, a[3], a[4] + o, a[5] + o, a[6] + o, a[7]); g.stroke(); } } g.globalAlpha = 1; g.fillStyle = '#b3261e'; g.fillRect(200, 200, 34, 34); g.fillStyle = '#f3efe6'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('墨', 217, 218); }
  if (kind === 'scale') { g.fillStyle = '#6a0c0c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 270; y += 11) for (let x = (y / 11 % 2) * 8; x < 270; x += 16) { const gr = g.createRadialGradient(x, y + 2, 1, x, y, 8); gr.addColorStop(0, '#c8301c'); gr.addColorStop(1, '#7c120d'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 8, 0, Math.PI); g.fill(); g.strokeStyle = '#ffc23a'; g.lineWidth = .9; g.stroke(); } }
  if (kind === 'nebula') { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#120a3a'); gr.addColorStop(.5, '#4b1f8a'); gr.addColorStop(1, '#0d3a7a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { const x = R() * 256, y = R() * 256, r = 18 + R() * 50, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, ['rgba(255,120,220,.30)', 'rgba(90,150,255,.28)', 'rgba(255,190,120,.16)'][i % 3]); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); } for (let i = 0; i < 420; i++) { const s = R() < .06 ? 1.3 : .45 + R() * .4; g.fillStyle = `rgba(255,255,255,${.3 + R() * .7})`; g.beginPath(); g.arc(R() * 256, R() * 256, s / 2, 0, 7); g.fill(); } }
  if (kind === 'jade') { g.fillStyle = '#5cc6a6'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 30; i++) { const x = R() * 256, y = R() * 256, rg = g.createRadialGradient(x, y, 0, x, y, 30 + R() * 40); rg.addColorStop(0, i % 2 ? 'rgba(30,130,100,.35)' : 'rgba(190,250,225,.30)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); } for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(230,255,245,${.12 + R() * .35})`; g.lineWidth = .3 + R() * 1.4; g.beginPath(); g.moveTo(R() * 256, 0); g.bezierCurveTo(R() * 256, 80, R() * 256, 170, R() * 256, 256); g.stroke(); } }
  if (kind === 'neon') { g.fillStyle = '#0c0c14'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ff2fa8'; g.lineWidth = 1.6; for (let x = -256; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 256, 0); g.stroke(); } g.strokeStyle = '#2ff3ff'; g.lineWidth = 1.2; for (let y = 16; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }
  if (kind === 'gold') { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#c2932c'); gr.addColorStop(.5, '#ffdf8c'); gr.addColorStop(1, '#c2932c'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(110,70,0,.55)'; g.lineWidth = .8; for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const o = (y / 32 % 2) * 16; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + o, y + 16, 5 + i * 5, 0, 7); g.stroke(); } } }
  if (kind === 'bronze') { // verdigris bronze with square-spiral (leiwen) bands
    g.fillStyle = '#3f8f7a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${R() < .5 ? '120,200,170' : '60,60,34'},${R() * .25})`; const s = .5 + R() * 2.4; g.fillRect(R() * 256, R() * 256, s, s); }
    g.strokeStyle = '#c9a14a'; g.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) for (let x = 0; x < 256; x += 16) { const y = 22 + row * 62; g.save(); g.translate(x, y); g.scale(.5, .5); g.lineWidth = 3; g.beginPath(); g.moveTo(4, 24); g.lineTo(4, 4); g.lineTo(26, 4); g.lineTo(26, 20); g.lineTo(10, 20); g.lineTo(10, 10); g.lineTo(20, 10); g.lineTo(20, 15); g.stroke(); g.restore(); g.fillStyle = 'rgba(201,161,74,.8)'; g.fillRect(x, y - 3, 16, 1.4); g.fillRect(x, y + 15, 16, 1.4); }
  }
  if (kind === 'paper') { // folded paper with crease facets and a red seal
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,140,120,${R() * .13})`; g.beginPath(); g.moveTo(R() * 256, R() * 256); g.lineTo(R() * 256, R() * 256); g.lineTo(R() * 256, R() * 256); g.fill(); }
    g.strokeStyle = 'rgba(120,110,90,.32)'; g.lineWidth = .6; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(R() * 256, 0); g.lineTo(R() * 256, 256); g.stroke(); }
    g.fillStyle = '#d2352a'; g.fillRect(190, 190, 44, 44); g.fillStyle = '#f6f3ec'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹤', 212, 213);
  }
  if (kind === 'storm') { // night-blue alloy with branching lightning
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1226'); gr.addColorStop(1, '#1b2a55'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const bolt = (x, y, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { x += 9 + R() * 11; y += (R() - .5) * 26; g.lineTo(x, y); if (R() < .3 && w > .7) { bolt(x, y, 3, w * .5); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
    g.shadowColor = '#58e8ff'; g.shadowBlur = 24; g.strokeStyle = '#8af4ff'; for (const y of [36, 100, 168, 226]) bolt(-10, y, 20, 1.6); g.shadowBlur = 0;
  }
  if (kind === 'jadefly') { // jade with gold butterfly filigree
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 180); gr.addColorStop(0, '#5fd6ad'); gr.addColorStop(1, '#1f8a66'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(220,255,240,${.10 + R() * .25})`; g.lineWidth = .3 + R() * 1.3; g.beginPath(); g.moveTo(R() * 256, 0); g.bezierCurveTo(R() * 256, 90, R() * 256, 170, R() * 256, 256); g.stroke(); }
    g.strokeStyle = '#f2c94c'; g.lineWidth = 1.3;
    for (const [x, y] of [[36, 40], [110, 74], [186, 34], [232, 110], [70, 140], [150, 160], [30, 214], [112, 226], [206, 206]]) { [-1, 1].forEach(s => { g.beginPath(); g.ellipse(x + s * 9, y - 5, 9, 6.4, s * .6, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x + s * 7, y + 7, 6, 4.8, -s * .5, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y + 11); g.stroke(); }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
}
const texCache = {}, tex = k => k ? (texCache[k] = texCache[k] || skinTex(k)) : null;

/* ---------- materials ---------- */
// the rifle's own picture: r = soft shading, g = worn edges, b = cut and painted markings
function worn(m, wear, amt) {
  m.onBeforeCompile = s => {
    WORLD.patch(s); s.uniforms.atlas = { value: atlas }; s.uniforms.wearC = { value: new T.Color(wear) }; s.uniforms.wearK = { value: amt };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 at; varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = at;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D atlas; uniform vec3 wearC; uniform float wearK; varying vec2 vA;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 wk = texture2D(atlas, vA).rgb; float wr = wk.g * wearK, mk = (wk.b - .502) * 2.; if (abs(mk) < .03) mk = 0.; diffuseColor.rgb = mix(diffuseColor.rgb, wearC, wr); diffuseColor.rgb = mk > 0. ? mix(diffuseColor.rgb, vec3(.78), mk) : diffuseColor.rgb * (1. + mk * .9);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .38, wr); roughnessFactor = mix(roughnessFactor, .8, abs(mk) * .6);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .9, wr) * (1. - abs(mk) * .7);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat oc = wk.r * wk.r * .85 + .15; reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= oc; reflectedLight.directDiffuse *= mix(1., oc, .5); reflectedLight.directSpecular *= oc;');
  };
  m.customProgramCacheKey = () => 'worn'; return m;
}
const mc = {}; // one set of materials per skin
function mats(k) {
  if (mc[k.id]) return mc[k.id]; const t = tex(k.tex), glow = k.tex === 'nebula' || k.tex === 'neon' || k.tex === 'storm';
  const body = worn(new T.MeshStandardMaterial({ color: t ? 0xffffff : k.id === 'std' ? 0x4a515c : k.body, map: t, roughness: k.metal ? .30 : k.glass ? .14 : k.tex === 'paper' || k.tex === 'ink' ? .62 : .46, metalness: k.metal ? .92 : k.tex ? .05 : .35, emissive: glow ? 0xffffff : k.glow, emissiveMap: glow ? t : null, emissiveIntensity: glow ? .55 : .02 }), k.metal ? 0xfff0c8 : k.tex === 'paper' || k.tex === 'ink' ? 0xb9ad98 : 0xa9adb3, k.glass ? .25 : k.tex ? .5 : .75);
  const dark = worn(new T.MeshStandardMaterial({ color: k.id === 'dong' ? 0x453a26 : k.id === 'kim' ? 0x3b352b : 0x3a3d43, roughness: .44, metalness: .4 }), 0xa4a7ad, .6);
  const acc = worn(new T.MeshStandardMaterial({ color: k.acc, emissive: k.glow, emissiveIntensity: 1.1, roughness: .35, metalness: .3 }), 0xffffff, .15);
  return mc[k.id] = { body, dark, acc, t };
}
let lensM = null; const lens = () => { if (lensM) return lensM; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let k = g.createRadialGradient(64, 60, 6, 64, 64, 64); k.addColorStop(0, '#0b1118'); k.addColorStop(.55, '#101c2c'); k.addColorStop(.8, '#24406a'); k.addColorStop(.93, '#4b3f7c'); k.addColorStop(1, '#0a0c10'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); k = g.createRadialGradient(44, 36, 2, 44, 36, 34); k.addColorStop(0, 'rgba(190,225,255,.55)'); k.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return lensM = new T.MeshBasicMaterial({ map: t }); };

/* ---------- rifles ---------- */
function rifle(k) { // full detail, for the player's own view and the armoury
  if (!D) return null; const g = new T.Group(), M = mats(k), H = D.G.hi, L = D.lens, add = (p, geo, m) => { const x = new T.Mesh(geo, m); p.add(x); return x; };
  add(g, H.body, M.body); add(g, H.dark, M.dark); add(g, H.acc, M.acc); const mag = new T.Group(); add(mag, H.mbody, M.body); add(mag, H.mdark, M.dark); add(mag, H.macc, M.acc); g.add(mag);
  const f = add(g, new T.CircleGeometry(L.lf[2] / 1000, 28), lens()), b = add(g, new T.CircleGeometry(L.lb[2] / 1000, 28), lens()); f.position.set(0, L.lf[1] / 1000, -L.lf[0] / 1000); f.rotation.y = Math.PI; b.position.set(0, L.lb[1] / 1000, -L.lb[0] / 1000);
  g.userData = { mag, muzzle: new V3(0, .055, -.545), port: new V3(.03, .057, -.07), tex: M.t, body: M.body }; ornaments(g, k); return g;
}
const loGeo = {}; let loMat = null;
function rifleLow(k) { // light version held by people seen from outside: one draw, colours stored per point
  if (!D) return null; loMat = loMat || new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25 });
  if (!loGeo[k.id]) { const P = [], N = [], C = [], I = [], bc = new T.Color(k.tex ? { bronze: 0x4a9480, paper: 0xf0ece2, storm: 0x1d2c58, jadefly: 0x3fae88, ink: 0xd8d3c8, scale: 0x9a1f14, nebula: 0x4b2a8a, jade: 0x66cfae, neon: 0x2a1026, gold: 0xe0b34a }[k.tex] : 0x4a505a), dc = new T.Color(0x24272c);
    for (const p in D.G.lo) { const g = D.G.lo[p], a = g.userData.ao, c = p === 'body' || p === 'mbody' ? bc : dc, o = P.length / 3, q = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); const s = .35 + .65 * a[i] / 255; C.push(c.r * s, c.g * s, c.b * s); } for (const i of g.index.array) I.push(i + o); }
    const g = loGeo[k.id] = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); }
  const m = new T.Mesh(loGeo[k.id], loMat); m.castShadow = true; return m;
}
function ornaments(g, k) { // what makes the four story lines special
  const st = k.style; if (!st) return; const M = mats(k), gold = M.gold = M.gold || new T.MeshStandardMaterial({ color: k.acc, metalness: .95, roughness: .28, emissive: k.glow, emissiveIntensity: .08 }), add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  if (st === 'bronze') { [-.428, -.4395, -.451].forEach(z => add(new T.TorusGeometry(.0125, .0042, 8, 24), gold, 0, .055, z)); [-.022, .022].forEach(x => { const d = add(new T.TorusGeometry(.0165, .0062, 10, 32), gold, x * .82, .046, .184); d.rotation.y = Math.PI / 2; }); const c = add(new T.ConeGeometry(.008, .024, 4), gold, 0, .103, -.372); c.rotation.y = Math.PI / 4; add(new T.TorusGeometry(.0208, .003, 8, 28), gold, 0, .124, -.074); }
  if (st === 'paper') { const pm = M.pap = M.pap || new T.MeshStandardMaterial({ color: 0xf6f3ec, side: T.DoubleSide, flatShading: true, roughness: .85 }), tri = p => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); return q; };
    [-1, 1].forEach(s => { add(tri([0, 0, 0, s * .085, .040, .055, 0, .012, -.10, s * .085, .040, .055, s * .11, .030, -.004, 0, .012, -.10, 0, 0, 0, 0, -.006, .07, s * .085, .040, .055]), pm, s * .024, .058, -.27); }); const n = add(new T.ConeGeometry(.009, .075, 4), pm, 0, .112, -.352); n.rotation.x = -Math.PI / 2.7; const t = add(new T.ConeGeometry(.005, .02, 4), M.acc, 0, .127, -.394); t.rotation.x = -Math.PI / 2; }
  if (st === 'storm') { [-1, 1].forEach(s => { for (const z of [-.20, -.29]) { const sh = new T.Shape(); [[0, 0], [.05, .008], [.026, .022], [.072, .040], [0, .026]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const f = add(new T.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: false }), M.acc, s * .0245, .034, z); f.rotation.y = s > 0 ? Math.PI / 2 : Math.PI / 2; } }); [-.427, -.439, -.451].forEach(z => add(new T.TorusGeometry(.0128, .0032, 8, 24), M.acc, 0, .055, z)); }
  if (st === 'butterfly') { const w = M.wing = M.wing || new T.MeshStandardMaterial({ color: 0x7fe6c2, transparent: true, opacity: .82, side: T.DoubleSide, emissive: 0x2fae86, emissiveIntensity: .35, roughness: .15 }); [-1, 1].forEach(s => [[.052, .034, .016, -.045], [.036, .026, -.012, .012]].forEach(([a, b, y, z]) => { const o = add(new T.CircleGeometry(1, 30), w, s * .030, .056 + y, -.02 + z); o.scale.set(a, b, 1); o.rotation.set(.35, s * Math.PI / 2, 0, 'YXZ'); const r = add(new T.TorusGeometry(1, .07, 6, 30), gold, 0, 0, 0); r.position.copy(o.position); r.scale.set(a, b, .05); r.rotation.copy(o.rotation); })); }
}

/* ---------- knives: one per skin line, blade towards -z ---------- */
function knife(k) {
  const g = new T.Group(), t = tex(k.tex), st = k.style;
  const steel = new T.MeshStandardMaterial({ color: k.metal ? 0xf0c860 : 0xd3d8de, metalness: .96, roughness: .24, emissive: k.glow, emissiveIntensity: .03 }), grip = new T.MeshStandardMaterial({ color: t ? 0xffffff : k.id === 'std' ? 0x4a515c : k.body, map: t, roughness: .5, metalness: .15 }), acc = new T.MeshStandardMaterial({ color: k.acc, emissive: k.glow, emissiveIntensity: .6, roughness: .32, metalness: .5 });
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

/* ---------- the player's own arms ---------- */
const ARM = { L: [7, 8, 9], R: [15, 16, 17] };
function hands(id, sides = 'LR') { // skinned arms in the rifle's space: right hand on the grip, left hand under the handguard
  const L = window.PEOPLE && PEOPLE.lib[id]; if (!L) return null; const d = L.d, { bones, sk } = PEOPLE.skeleton(d), want = new Set(); for (const s of sides) ARM[s].forEach(j => want.add(j));
  const src = L.g, key = 'arm' + sides; if (!L[key]) { const ji = src.attributes.skinIndex.array, jw = src.attributes.skinWeight.array, ix = src.index.array, ok = i => { let w = 0; for (let k = 0; k < 4; k++) if (want.has(ji[i * 4 + k])) w += jw[i * 4 + k]; return w > 140; }, out = [], sp = d.split; for (let t = 0; t < sp; t += 3) if (ok(ix[t]) && ok(ix[t + 1]) && ok(ix[t + 2])) out.push(ix[t], ix[t + 1], ix[t + 2]);
    const g = L[key] = new T.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(out); g.boundingSphere = new T.Sphere(new V3(), 9); }
  const m = new T.SkinnedMesh(L[key], PEOPLE.mats(L)[0]), root = new T.Group(); root.add(bones[0]); m.bind(sk, new T.Matrix4()); m.frustumCulled = false; root.add(m);
  const a = d.arms.aim; d.armj.forEach((j, i) => bones[j].quaternion.set(a.q[i * 4], a.q[i * 4 + 1], a.q[i * 4 + 2], a.q[i * 4 + 3]).normalize());
  const G = new T.Matrix4().compose(new V3(...a.g), new Qn(...a.r), new V3(1, 1, 1)), p3 = new V3(); bones[0].updateMatrixWorld(true); p3.setFromMatrixPosition(bones[3].matrixWorld); // chest joint, still at rest
  root.matrixAutoUpdate = false; root.matrix.copy(G.clone().invert().multiply(new T.Matrix4().makeTranslation(-p3.x, -p3.y, -p3.z))); root.updateMatrixWorld(true);
  const H = { root, mesh: m, bones, arm: {} }; for (const s of 'LR') { const [u, f, h] = ARM[s].map(j => bones[j]), P = b => new V3().setFromMatrixPosition(b.matrixWorld), Q = b => new Qn().setFromRotationMatrix(b.matrixWorld); H.arm[s] = { b: [u, f, h], S: P(u), E: P(f), H: P(h), qp: Q(u.parent), qU: Q(u), qF: Q(f), qH: Q(h) }; const A = H.arm[s]; A.a = A.S.distanceTo(A.E); A.c = A.E.distanceTo(A.H); }
  return H;
}
const t1 = new V3(), t2 = new V3(), t3 = new V3(), E = new V3(), q1 = new Qn(), q2 = new Qn(), q3 = new Qn();
function reach(H, s, to, rot, S0, pole) { // bend one arm so its wrist is at `to` (rifle space) with the hand turned by `rot`; S0 = shoulder, pole = way the elbow points
  const A = H.arm[s], S = S0 || A.S; if (!A.s0) A.s0 = A.b[0].position.clone(); if (S0) A.b[0].position.copy(A.s0).add(t2.subVectors(S0, A.S).applyQuaternion(q1.copy(A.qp).invert())); else A.b[0].position.copy(A.s0);
  t1.subVectors(to, S); let l = t1.length(); const m = (A.a + A.c) * .998; if (l > m) { t1.multiplyScalar(m / l); l = m; } const x = (l * l + A.a * A.a - A.c * A.c) / (2 * l), y = Math.sqrt(Math.max(0, A.a * A.a - x * x)); t1.normalize();
  if (pole) t2.copy(pole); else t2.subVectors(A.E, A.S); t2.addScaledVector(t1, -t2.dot(t1)).normalize(); E.copy(S).addScaledVector(t1, x).addScaledVector(t2, y); t3.copy(S).addScaledVector(t1, l);
  q1.setFromUnitVectors(t1.subVectors(A.E, A.S).normalize(), t2.subVectors(E, S).normalize()).multiply(A.qU); q2.setFromUnitVectors(t1.subVectors(A.H, A.E).normalize(), t2.subVectors(t3, E).normalize()).multiply(A.qF); q3.copy(rot).multiply(A.qH);
  A.b[0].quaternion.copy(A.qp).invert().multiply(q1); A.b[1].quaternion.copy(q1).invert().multiply(q2); A.b[2].quaternion.copy(q2).invert().multiply(q3);
}

/* ---------- the player's own view: sway, recoil, reload, raising the scope, knife moves ---------- */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ez = x => x * x * (3 - 2 * x), mixv = (a, b, t) => a + (b - a) * t;
class Spring { constructor(k, d) { this.x = this.v = 0; this.k = k; this.d = d; } step(dt, to = 0) { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; } }
const key = (p, K) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = ez(clamp((p - a[0]) / (b[0] - a[0]), 0, 1)); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t); };
// reload, 0..1 over the original 1.8 s. rifle: x y z, then turns x y z. left hand: how far from its place under the handguard
const R_GUN = [[0, 0, 0, 0, 0, 0, 0], [.11, -.020, .070, .02, .22, .16, -.42], [.30, -.022, .080, .02, .26, .18, -.50], [.55, -.020, .072, .02, .23, .16, -.44], [.585, -.020, .094, .02, .27, .16, -.44], [.66, -.012, .040, .02, .14, .08, -.10], [.74, -.01, .012, .02, .05, -.04, .16], [.79, -.01, .006, .036, .09, -.04, .16], [.90, 0, 0, 0, .015, 0, .02], [1, 0, 0, 0, 0, 0, 0]];
const R_HAND = [[0, 0, 0, 0, 0, 0, 0], [.13, -.012, -.135, .118, .1, 0, -.35], [.19, -.012, -.135, .118, .1, 0, -.35], [.32, -.10, -.42, .26, .1, 0, -.5], [.40, -.10, -.42, .26, .1, 0, -.5], [.555, -.012, -.152, .124, .1, 0, -.35], [.585, -.012, -.132, .118, .1, 0, -.35], [.68, -.035, .045, .10, 0, 0, .5], [.735, -.035, .05, .13, 0, 0, .5], [.79, -.035, .05, .19, 0, 0, .5], [.92, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0]];
const HIP = [.118, -.152, -.335], EYE = [0, -.124, -.120]; // rifle at the hip; rifle with the back of the scope in front of the eye
let flashT = null; function flashTex() { if (flashT) return flashT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); const s = g.createRadialGradient(0, 0, 0, 0, 0, 70); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(.25, 'rgba(255,224,150,.9)'); s.addColorStop(.6, 'rgba(255,150,50,.35)'); s.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = s; g.fillRect(-128, -128, 256, 256); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + (Math.random() - .5) * .3, l = 78 + Math.random() * 44, w = 9 + Math.random() * 9; g.save(); g.rotate(a); const k = g.createLinearGradient(0, 0, l, 0); k.addColorStop(0, 'rgba(255,240,200,.95)'); k.addColorStop(.5, 'rgba(255,170,70,.55)'); k.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * .5, -w * .5, l, 0); g.quadraticCurveTo(l * .5, w * .5, 0, w); g.fill(); g.restore(); }
  flashT = new T.CanvasTexture(c); return flashT; }
function view(cam) {
  const gunR = new T.Group(), knR = new T.Group(), spin = new T.Group(); cam.add(gunR, knR); knR.add(spin); gunR.visible = knR.visible = false;
  const fm = new T.MeshBasicMaterial({ map: flashTex(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }), fl = new T.Group(), f1 = new T.Mesh(new T.PlaneGeometry(.26, .26), fm), f2 = new T.Mesh(new T.PlaneGeometry(.30, .15), fm); f2.rotation.y = Math.PI / 2; f2.position.z = -.08; fl.add(f1, f2); fl.visible = false; const lamp = new T.PointLight(0xffb066, 0, 2.2, 1.6); cam.add(lamp);
  const K = { z: new Spring(430, 27), rx: new Spring(360, 23), ry: new Spring(300, 20), rz: new Spring(300, 17), sx: new Spring(150, 19), sy: new Spring(150, 19), ld: new Spring(170, 17), tl: new Spring(90, 16) };
  const Vw = { gunR, knR, lamp, gun: null, hands: null, kHand: null, knife: null, id: '', flash: 0, rl: 0, rp: 0, t: 0, rest: new V3(.10, -.11, 0), pole: new V3(-.35, -.35, 0) }, rot = new Qn(), eul = new T.Euler(), to = new V3(), sh = new V3(), pl = new V3(), t9 = new V3(), im = new T.Matrix4();
  Vw.set = (skin, agent, bare) => { // (re)build when the skin or the agent changes, or when their files have arrived; bare: guns.js shows the rifle, only the knife is needed here
    const id = skin.id + '|' + agent + '|' + !!bare + '|' + !!D + '|' + !!(window.PEOPLE && PEOPLE.ready(agent)); if (id === Vw.id) return; Vw.id = id; if (Vw.gun) gunR.remove(Vw.gun); if (Vw.knife) spin.remove(Vw.knife); if (Vw.hands) gunR.remove(Vw.hands.root); if (Vw.kHand) knR.remove(Vw.kHand);
    Vw.gun = bare ? null : rifle(skin); if (Vw.gun) { gunR.add(Vw.gun); fl.position.copy(Vw.gun.userData.muzzle); fl.position.z -= .02; Vw.gun.add(fl); } Vw.knife = knife(skin); spin.add(Vw.knife);
    Vw.hands = bare ? null : hands(agent, 'LR'); if (Vw.hands) { gunR.add(Vw.hands.root); const A = Vw.hands.arm.L; Vw.SL = A.S.clone().add(Vw.rest); Vw.PL = new V3().subVectors(A.E, A.S).normalize().add(Vw.pole).normalize(); reach(Vw.hands, 'L', A.H, new Qn(), Vw.SL, Vw.PL); }
    const h = hands(agent, 'R'); Vw.kHand = null; if (h) { const A = h.arm.R, g = new T.Group(), ax = new V3(0, .951, -.309); reach(h, 'R', A.H.clone().add(new V3(.03, .02, .03)), new Qn()); h.root.updateMatrixWorld(true); // the fist that held the pistol grip now holds the handle; the grip's axis becomes the blade's
      g.add(h.root); const w = new T.Group(); w.add(g); g.position.set(0, .050, -.018); const m = new T.Matrix4().makeBasis(new V3(1, 0, 0), new V3().crossVectors(ax.clone().negate(), new V3(1, 0, 0)), ax.clone().negate()); w.quaternion.setFromRotationMatrix(m.invert()); const o = new T.Group(); o.add(w); o.position.set(0, .003, .012); o.rotation.z = -.55; Vw.kHand = o; knR.add(o); }
  };
  Vw.fire = () => { K.z.v += 1.5; K.rx.v += 2.6; K.ry.v += (Math.random() - .5) * 1.3; K.rz.v += (Math.random() - .5) * 2.4; Vw.flash = .05; f1.rotation.z = Math.random() * 6; const s = .8 + Math.random() * .5; f1.scale.setScalar(s); f2.scale.set(.8 + Math.random() * .6, 1, 1); };
  Vw.land = v => { K.ld.v -= Math.min(1.1, v * .11); };
  // point on the rifle in the big scene, as it appears on screen (the two cameras have different lenses)
  Vw.at = (p, big, out) => { gunR.updateMatrixWorld(true); out.copy(p); if (Vw.gun) Vw.gun.localToWorld(out); out.applyMatrix4(cam.matrixWorldInverse); const k = Math.tan(big.fov * Math.PI / 360) / Math.tan(cam.fov * Math.PI / 360); out.x *= k; out.y *= k; return out.applyMatrix4(big.matrixWorld); };
  Vw.step = (dt, s) => {
    Vw.t += dt; const a = ez(clamp(s.ads / .72, 0, 1)), h = 1 - a, m = clamp(s.sp, 0, 1), nx = clamp(cam.aspect * .8, .5, 1);
    const sx = K.sx.step(dt, clamp(s.lx * .010, -.035, .035)), sy = K.sy.step(dt, clamp(s.ly * .010, -.03, .03)), ld = K.ld.step(dt, clamp(-s.vy * .004, -.03, .03)), tl = K.tl.step(dt, s.side * .045), kz = K.z.step(dt), krx = K.rx.step(dt), kry = K.ry.step(dt), krz = K.rz.step(dt);
    const br = Math.sin(Vw.t * 1.5) * .0012, bx = Math.sin(s.bob) * .0085 * m, by = -Math.abs(Math.cos(s.bob)) * .010 * m + .005 * m, w = s.swap, dr = ez(w);
    if (Vw.flash > 0) Vw.flash -= dt; fl.visible = Vw.flash > 0; if (Vw.gun) lamp.intensity = Vw.flash > 0 ? 5 : 0; if (Vw.flash > 0) lamp.position.set(gunR.position.x, gunR.position.y + .12, gunR.position.z - .42);
    const rel = s.reload >= 0; Vw.rl += ((rel ? 1 : 0) - Vw.rl) * Math.min(1, dt * (rel ? 30 : 12)); if (rel) Vw.rp = s.reload; const rg = key(Vw.rp, R_GUN), rh = key(Vw.rp, R_HAND), rw = Vw.rl;
    gunR.visible = s.gun && !s.hide && s.ads < .72 && !!Vw.gun; const q = h * .85 + .15;
    gunR.position.set(mixv(HIP[0] * nx, EYE[0], a) + (bx + sx) * q + rg[0] * rw, mixv(HIP[1], EYE[1], a) + (by + br - sy) * q + ld * q - s.crouch * .008 * h + rg[1] * rw - .26 * dr, mixv(HIP[2], EYE[2], a) + kz * (1 - .5 * a) + rg[2] * rw + .06 * dr);
    gunR.rotation.set(krx * (1 - .6 * a) + sy * 1.4 * q + by * .6 + ld * 1.2 * q + rg[3] * rw - .75 * dr, .035 * h + kry * h - sx * 1.5 * q + rg[4] * rw, krz * h - tl * q + bx * 1.6 * h + rg[5] * rw + .35 * dr);
    if (Vw.hands && gunR.visible) { const A = Vw.hands.arm.L; if (rw > .004) { to.set(A.H.x + rh[0] * rw, A.H.y + rh[1] * rw, A.H.z + rh[2] * rw); 
      // where the shoulder would be if the rifle were not turned for the reload, seen from the turned rifle
      gunR.updateMatrix(); im.copy(gunR.matrix).invert(); sh.copy(Vw.SL).applyEuler(eul.set(0, .035 * h, 0)).add(pl.set(HIP[0] * nx, HIP[1], HIP[2])).applyMatrix4(im); sh.lerpVectors(Vw.SL, sh, rw); pl.set(-.55, -1, .1).transformDirection(im);
      pl.lerpVectors(Vw.PL, pl, rw).normalize(); reach(Vw.hands, 'L', to, rot.setFromEuler(eul.set(rh[3] * rw, rh[4] * rw, rh[5] * rw)), sh, pl); Vw.was = true; } else if (Vw.was) { reach(Vw.hands, 'L', A.H, rot.identity(), Vw.SL, Vw.PL); Vw.was = false; } }
    if (Vw.gun) { const g = Vw.gun.userData.mag, on = rw > .5 && Vw.rp > .19 && Vw.rp < .575; g.visible = !(on && Vw.rp > .33 && Vw.rp < .40); g.position.set(on ? rh[0] + .01 : 0, on ? rh[1] + .133 : 0, on ? rh[2] - .118 : 0); }
    const s1 = s.swing, hv = s.heavy, fp = s.flo; knR.visible = !s.gun && !s.hide && !s.bare;
    knR.position.set((.17 * nx) - s1 * (hv ? .08 : .24) + bx * 1.3 + sx + fp.x, -.165 + by * 1.2 + br - sy + ld - .30 * dr + s1 * .04 + fp.y, -.36 - s1 * (hv ? .20 : .04) + fp.z); knR.rotation.set(.62 - s1 * (hv ? 1.0 : .30) + sy + fp.rx, .30 + s1 * (hv ? 0 : 1.2) - sx + fp.ry, .16 - s1 * (hv ? 0 : .9) - tl + fp.rz); spin.rotation.set(fp.bx, fp.by, fp.bz);
  };
  Vw.show = on => { fl.visible = on; if (on) Vw.seen = [gunR.visible, knR.visible]; [gunR.visible, knR.visible] = on ? [true, true] : Vw.seen; }; // everything at once, for the unseen first drawing
  return Vw;
}
return { load, rifle, rifleLow, knife, hands, reach, view, get ready() { return !!D; }, tex };
})();
