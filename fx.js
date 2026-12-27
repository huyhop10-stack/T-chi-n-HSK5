/* Small effects: bullet streaks, sparks and dust, bullet marks, cartridge cases, muzzle flash, falling snow, floating dust,
   and the look of the smoke, wall and slowing-field abilities. Looks only: what blocks a shot or a view is decided in game.js. */
window.FX = (() => {
const T = window.THREE, V3 = T.Vector3, un = v => ({ value: v }), W = () => window.WORLD, U = { time: un(0) }, rnd = (a, b) => a + Math.random() * (b - a);
/* What stands or lies in the smoke the camera is in grows as pale as everything else there (MURK in world.js). w = its place in the world; what only lies on the ground (thin) fades away, the ground below it has the colour of the smoke already */
const fogU = o => W() ? Object.assign(o, { cloud: W().U.cloud, tN: W().U.tN, smP: W().U.smP, smC: W().U.smC, smK: W().U.smK, smQ: W().U.smQ, smS: W().U.smS }) : o, fogG = () => W() ? W().SMOG : '', fogE = (w, thin) => W() ? `
  if (smP.w > 0. && length(${w} - smP.xyz) < smP.w) { vec3 mq = ${w} - cameraPosition; float ml = max(.01, length(mq)); ${thin ? 'gl_FragColor.a *= 1. - mist(mq / ml, ml);' : 'gl_FragColor.rgb = murk(gl_FragColor.rgb, mq / ml, ml);'} }` : '';
const END = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n', NOISE = `
precision mediump sampler3D; uniform sampler3D nz;
float n3(vec3 p) { return textureLod(nz, p * .125, 0.).g; } // soft noise, one bump per unit
float puff(vec3 p) { return textureLod(nz, p, 0.).r; } // round billows, 1 in the middle of each
`;
/* a small block of noise that repeats without seams: R = cloud billows, G = soft noise */
const nz = un(null); function noiseBlock() {
  const n = 32, D = new Uint8Array(n * n * n * 2), R = new Float32Array(n * n * n), cells = f => { const c = []; for (let i = 0; i < f * f * f; i++) c.push([Math.random(), Math.random(), Math.random()]); return c; }, lat = Float32Array.from({ length: 512 }, Math.random);
  for (const [f, w] of [[3, .6], [6, .28], [11, .12]]) { const c = cells(f), q = n / f; let k = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { const X = x / q, Y = y / q, Z = z / q, i = X | 0, j = Y | 0, l = Z | 0; let m = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const p = c[(l + a + f) % f * f * f + (j + b + f) % f * f + (i + e + f) % f], dx = i + e + p[0] - X, dy = j + b + p[1] - Y, dz = l + a + p[2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } R[k] += w * Math.max(0, 1 - Math.sqrt(m)); } }
  const at = (x, y, z) => lat[(z & 7) * 64 + (y & 7) * 8 + (x & 7)], s = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t; let k = 0, lo = 9, hi = 0; for (const v of R) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { const X = x / 4, Y = y / 4, Z = z / 4, i = X | 0, j = Y | 0, l = Z | 0, u = s(X - i), v = s(Y - j), w = s(Z - l), g = L(L(L(at(i, j, l), at(i + 1, j, l), u), L(at(i, j + 1, l), at(i + 1, j + 1, l), u), v), L(L(at(i, j, l + 1), at(i + 1, j, l + 1), u), L(at(i, j + 1, l + 1), at(i + 1, j + 1, l + 1), u), v), w); D[k * 2] = (R[k] - lo) / (hi - lo) * 255; D[k * 2 + 1] = g * 255; }
  const t = new T.Data3DTexture(D, n, n, n); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; nz.value = t;
}
let scene = null, dust = new T.Color(.6, .55, .5), HQ = true;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; };

/* ---- soft particles: dust puffs, sparks, muzzle smoke. One draw for all of them ---- */
const N = 220, P = Array.from({ length: N }, () => ({ on: false })), dat = new Float32Array(N * 12); let pg = null, pi = 0, pm = null;
const puffs = () => canvas(256, 256, (g) => { // four different puffs
  for (let q = 0; q < 4; q++) { const ox = (q & 1) * 128 + 64, oy = (q >> 1) * 128 + 64; g.save(); g.beginPath(); g.rect(ox - 64, oy - 64, 128, 128); g.clip(); for (let i = 0; i < 46; i++) { const a = Math.random() * 7, r = Math.random() ** .7 * 34, s = 9 + Math.random() * 17, x = ox + Math.cos(a) * r, y = oy + Math.sin(a) * r, k = g.createRadialGradient(x, y, 0, x, y, s), c = 150 + Math.random() * 105 | 0; k.addColorStop(0, `rgba(${c},${c},${c},.20)`); k.addColorStop(1, `rgba(${c},${c},${c},0)`); g.fillStyle = k; g.fillRect(ox - 64, oy - 64, 128, 128); } g.restore(); }
});
function part(o) { const p = P[pi]; pi = (pi + 1) % N; Object.assign(p, { on: true, t: 0, life: .5, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: .05, s1: .3, a: .6, r: 1, g: 1, b: 1, add: 0, grav: 0, drag: 2, rot: Math.random() * 6, vr: rnd(-1, 1), kind: Math.random() * 4 | 0 }, o); return p; }

/* ---- streaks: every shot leaves a short line of light that races along its path ---- */
const TN = 16, S = Array.from({ length: TN }, () => ({ t: 9 })), sa = new Float32Array(TN * 3), sb = new Float32Array(TN * 3), sc = new Float32Array(TN * 4); let si = 0, sg = null;
function streak(a, b, color, w = 1) { const s = S[si], c = new T.Color(color), l = a.distanceTo(b); if (c.r + c.g + c.b < .15) c.set(0x8d9298); // too dark to be a streak of light
  s.t = 0; s.d = Math.min(.16, .035 + l / 420); sa.set([a.x, a.y, a.z], si * 3); sb.set([b.x, b.y, b.z], si * 3); sc.set([c.r * w, c.g * w, c.b * w, 0], si * 4); si = (si + 1) % TN; }

/* ---- footprints in snow and sand ---- */
const FN = 72; let prints = null, fi = 0; const fb = new Float32Array(FN * 2).fill(-99);
function print(x, y, z, yaw, side, snow) { // side: -1 left foot, 1 right foot
  if (!prints) return; const c = Math.cos(yaw), s = Math.sin(yaw); m4.makeRotationY(yaw + side * -.10); m4.setPosition(x + c * .10 * side, y + .012, z - s * .10 * side); prints.setMatrixAt(fi, m4); fb[fi * 2] = U.time.value; fb[fi * 2 + 1] = snow ? 1 : 0; prints.instanceMatrix.needsUpdate = prints.geometry.attributes.born.needsUpdate = true; fi = (fi + 1) % FN; prints.visible = true;
}
/* ---- bullet marks and cartridge cases ---- */
const MN = 40, CN = 14; let marks = null, mi = 0, cases = null, ci = 0; const cs = Array.from({ length: CN }, () => ({ t: 0 })), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new V3(), o4 = new V3(1, 1, 1), z4 = new V3(0, 0, 1), born = new Float32Array(MN).fill(-99);
function mark(p, n) { q4.setFromUnitVectors(z4, n).multiply(new T.Quaternion().setFromAxisAngle(z4, Math.random() * 6)); m4.compose(v4.copy(p).addScaledVector(n, .012), q4, o4.setScalar(rnd(.8, 1.25))); marks.setMatrixAt(mi, m4); born[mi] = U.time.value; marks.instanceMatrix.needsUpdate = marks.geometry.attributes.born.needsUpdate = true; mi = (mi + 1) % MN; o4.setScalar(1); }
function shell(p, v) { const c = cs[ci]; c.p = p.clone(); c.v = v.clone(); c.r = [Math.random() * 6, Math.random() * 6, Math.random() * 6]; c.w = [rnd(-22, 22), rnd(-14, 14), rnd(-22, 22)]; c.t = 1.4; c.i = ci; ci = (ci + 1) % CN; }

function init(sc0) {
  scene = sc0; noiseBlock();
  { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); pg = new T.InstancedInterleavedBuffer(dat, 12); pg.setUsage(T.DynamicDrawUsage); g.setAttribute('ip', new T.InterleavedBufferAttribute(pg, 4, 0)); g.setAttribute('ic', new T.InterleavedBufferAttribute(pg, 4, 4)); g.setAttribute('ix', new T.InterleavedBufferAttribute(pg, 4, 8)); g.instanceCount = 0;
    const t = puffs(); pm = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { map: un(t) }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 ip, ic, ix; varying vec2 vU; varying vec4 vC; varying vec2 vK; void main() { vec4 m = viewMatrix * vec4(ip.xyz, 1.); float c = cos(ix.x), s = sin(ix.x); vec2 q = mat2(c, s, -s, c) * position.xy * vec2(1., ix.w); m.xy += q * ip.w; vC = ic; vK = vec2(ix.y, ix.z); vU = position.xy * .5 + .5; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform sampler2D map; varying vec2 vU, vK; varying vec4 vC; void main() { vec4 t; if (vK.y > .5) { vec2 q = vU * 2. - 1.; float r = max(0., 1. - length(q)); t = vec4(1., 1., 1., r * r + smoothstep(.75, .95, r)); } else t = texture2D(map, (vU + vec2(mod(vK.x, 2.), floor(vK.x * .5))) * .5); float a = t.a * vC.a; vec3 c = vC.rgb * (.55 + .45 * t.r); gl_FragColor = vec4(c, 1.);${END} gl_FragColor.rgb *= a; gl_FragColor.a = vK.y > .5 ? 0. : a; }` }));
    pm.frustumCulled = false; pm.renderOrder = 20; scene.add(pm); }
  { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = [['sa', sa, 3], ['sb', sb, 3], ['sc', sc, 4]]; for (const [n, a, k] of A) { const b = new T.InstancedBufferAttribute(a, k); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); } g.instanceCount = TN; sg = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { px: un(800) }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec3 sa, sb; attribute vec4 sc; uniform float px; varying float vX, vY; varying vec3 vC; void main() { float h = sc.w * 1.35, t = max(0., h - .35), x = mix(t, min(1., h), position.y); vec4 a = viewMatrix * vec4(mix(sa, sb, x), 1.), d = viewMatrix * vec4(sb - sa, 0.); vec3 s = normalize(cross(d.xyz, a.xyz) + 1e-6); float w = max(.010, -a.z * 1.1 / px); a.xyz += s * position.x * w; vX = position.x; vY = position.y; vC = sc.rgb * step(1e-4, sc.w) * step(sc.w, .999); gl_Position = projectionMatrix * a; }',
      fragmentShader: 'varying float vX, vY; varying vec3 vC; void main() { float k = (1. - vX * vX) * vY; gl_FragColor = vec4(mix(vC, vec3(1.), k * k * .6) * k, 1.);\n#include <encodings_fragment>\n}' })); sg.frustumCulled = false; sg.renderOrder = 21; scene.add(sg); }
  { const g = new T.PlaneGeometry(.11, .11); g.setAttribute('born', new T.InstancedBufferAttribute(born, 1)); const t = canvas(64, 64, g => { const k = g.createRadialGradient(32, 32, 2, 32, 32, 30); k.addColorStop(0, 'rgba(10,9,8,1)'); k.addColorStop(.18, 'rgba(14,12,11,1)'); k.addColorStop(.26, 'rgba(120,112,100,.75)'); k.addColorStop(.45, 'rgba(70,64,58,.35)'); k.addColorStop(1, 'rgba(60,55,50,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(25,22,20,.55)'; for (let i = 0; i < 7; i++) { const a = Math.random() * 7, r = 11 + Math.random() * 14; g.lineWidth = .6 + Math.random(); g.beginPath(); g.moveTo(32 + Math.cos(a) * 7, 32 + Math.sin(a) * 7); g.lineTo(32 + Math.cos(a + .3) * r, 32 + Math.sin(a + .3) * r); g.stroke(); } });
    // drawn a little nearer than the wall it sits on, because plaster and stone stick out of the plain box used for hits
    marks = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: fogU({ map: un(t), time: U.time }), transparent: true, depthWrite: false, vertexShader: 'attribute float born; uniform float time; varying vec2 vU; varying float vA; varying vec3 vP; void main() { vU = uv; vP = (instanceMatrix * vec4(position, 1.)).xyz; vA = clamp((24. - time + born) * .4, 0., 1.); vec4 m = viewMatrix * instanceMatrix * vec4(position, 1.); m.xyz *= 1. - min(.5, .16 / max(.3, -m.z)); gl_Position = projectionMatrix * m; }', fragmentShader: `uniform sampler2D map; varying vec2 vU; varying float vA; varying vec3 vP; ${fogG()}\nvoid main() { vec4 t = texture2D(map, vU); gl_FragColor = vec4(t.rgb * .7, t.a * vA);${fogE('vP', 1)} }` }), MN);
    m4.makeScale(0, 0, 0); for (let i = 0; i < MN; i++) marks.setMatrixAt(i, m4); marks.frustumCulled = false; marks.renderOrder = 7; scene.add(marks); }
  { const g = new T.PlaneGeometry(.155, .34); g.rotateX(-Math.PI / 2); g.setAttribute('born', new T.InstancedBufferAttribute(fb, 2)); // a pressed-in sole: dark inside, a bright rim where the sun catches it
    prints = new T.InstancedMesh(g, new T.ShaderMaterial({ uniforms: fogU({ time: U.time }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'attribute vec2 born; uniform float time; varying vec2 vU; varying vec2 vA; varying vec3 vP; void main() { vU = uv * 2. - 1.; vP = (instanceMatrix * vec4(position, 1.)).xyz; vA = vec2(clamp((30. - time + born.x) * .2, 0., 1.), born.y); vec4 m = viewMatrix * instanceMatrix * vec4(position, 1.); m.xyz *= .996; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec2 vU, vA; varying vec3 vP; ${fogG()}\nfloat sole(vec2 p) { vec2 a = (p - vec2(.02, .34)) / vec2(.80, .58), b = (p - vec2(0., -.60)) / vec2(.60, .36); float w = mix(.40, .62, smoothstep(-.5, .3, p.y)); float m = max(abs(p.x) / w, abs(p.y + .15) / .55); return min(min(length(a), length(b)), m); } void main() { float d = sole(vU), i = smoothstep(1.02, .78, d), r = smoothstep(1.22, 1.06, d) * smoothstep(.92, 1.06, d), t = .75 + .25 * step(.5, fract(vU.y * 5.)); vec3 c = mix(vec3(.60, .56, .53), vec3(.67, .74, .87), vA.y); gl_FragColor = vec4(.5 * mix(vec3(1.), c, i * t * vA.x) * (1. + r * .20 * vA.x), 1.);${fogE('vP', 1).replace('gl_FragColor.a *= 1. - mist(mq / ml, ml);', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.5), mist(mq / ml, ml));')} }`, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor }), FN); // darkens or brightens what is there, so it fits sun and shade
    m4.makeScale(0, 0, 0); for (let i = 0; i < FN; i++) prints.setMatrixAt(i, m4); prints.frustumCulled = false; prints.renderOrder = 6; prints.visible = false; scene.add(prints); }
  { cases = new T.InstancedMesh(new T.CylinderGeometry(.0045, .005, .026, 8), new T.MeshStandardMaterial({ color: 0xd9a84a, roughness: .35, metalness: .4 }), CN); m4.makeScale(0, 0, 0); for (let i = 0; i < CN; i++) cases.setMatrixAt(i, m4); cases.frustumCulled = false; scene.add(cases); }
}
const SOIL = { snow: [.90, .93, 1.0, 1.15], sand: [.88, .69, .45, 1.2], dirt: [.52, .43, .36, .9], stone: [.60, .56, .52, .45], wood: [.58, .48, .36, .4], sack: [.80, .72, .58, .8], tile: [.55, .52, .50, .4] };
/* a bullet arrives: kind 'wall' (dust, chips, a mark), 'body' (cloth dust), 'smoke' (a swirl) */
function hit(p, n, kind = 'wall', m = '') { // m: what was hit (wood, snow, sand ...)
  const s = kind !== 'body' && SOIL[m], d = s ? { r: s[0], g: s[1], b: s[2] } : dust, soft = m === 'snow' || m === 'sand' || m === 'sack', k = kind === 'body' ? .55 : soft ? 1.5 : 1;
  if (kind !== 'smoke') for (let i = 0; i < (HQ ? 5 : 3); i++) part({ x: p.x + n.x * .05, y: p.y + n.y * .05, z: p.z + n.z * .05, vx: n.x * rnd(.5, 1.9) + rnd(-.5, .5), vy: n.y * rnd(.5, 1.9) + rnd(-.1, .8), vz: n.z * rnd(.5, 1.9) + rnd(-.5, .5), s0: .03, s1: rnd(.16, .34) * k, life: rnd(.35, .75), a: .42 * k, r: d.r, g: d.g, b: d.b, drag: 3.4, grav: -.2 });
  if (soft) { if (m === 'sack') mark(p, n); return; }
  if (kind === 'wall' || kind === 'knife') { for (let i = 0; i < (HQ ? 6 : 3); i++) part({ x: p.x + n.x * .04, y: p.y + n.y * .04, z: p.z + n.z * .04, vx: n.x * rnd(1, 4) + rnd(-2, 2), vy: n.y * rnd(1, 4) + rnd(-.6, 2.4), vz: n.z * rnd(1, 4) + rnd(-2, 2), s0: .012, s1: .004, life: rnd(.16, .38), a: 1, r: 1, g: .72, b: .34, add: 1, grav: 9, drag: .6 }); if (kind === 'wall') mark(p, n); }
}
/* feet on snow, sand or dust: k = how hard (0-1) */
function foot(x, y, z, what, k, dx = 0, dz = 0) { const c = SOIL[what] || SOIL.stone, n = Math.round((HQ ? 9 : 5) * k * c[3] + .4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(.4, 1.5) * (.4 + k); part({ x: x + Math.cos(a) * .12, y: y + .05, z: z + Math.sin(a) * .12, vx: Math.cos(a) * v - dx * .5, vy: rnd(.15, .8) * (.35 + k), vz: Math.sin(a) * v - dz * .5, s0: .04, s1: rnd(.14, .34) * (.6 + k * .6), life: rnd(.35, .8), a: .34 * Math.min(1, .5 + k), r: c[0], g: c[1], b: c[2], drag: 3.6, grav: .5 }); } }
// light and smoke at the muzzle of a rifle somewhere in the world
function muzzle(p, dir, own) {
  if (!own) { part({ x: p.x, y: p.y, z: p.z, s0: .20, s1: .26, life: .06, a: 1, r: 1, g: .72, b: .36, add: 1, drag: 0 }); part({ x: p.x + dir.x * .12, y: p.y + dir.y * .12, z: p.z + dir.z * .12, s0: .10, s1: .15, life: .05, a: 1, r: 1, g: .95, b: .8, add: 1, drag: 0 }); }
  for (let i = 0; i < (HQ ? 2 : 1); i++) part({ x: p.x + dir.x * .1, y: p.y + dir.y * .1, z: p.z + dir.z * .1, vx: dir.x * rnd(.5, 2) + rnd(-.2, .2), vy: dir.y * 1.2 + rnd(.1, .45), vz: dir.z * rnd(.5, 2) + rnd(-.2, .2), s0: .025, s1: rnd(.10, .20), life: rnd(.3, .6), a: .16, r: .75, g: .73, b: .70, drag: 4 });
  if (W()) { W().U.fl.value.set(p.x, p.y, p.z, 7); flT = .055; }
}
let flT = 0;
function step(dt) {
  U.time.value += dt; let n = 0;
  if (flT > 0) { flT -= dt; if (flT <= 0 && W()) W().U.fl.value.w = 0; }
  for (const p of P) { if (!p.on) continue; p.t += dt; const k = p.t / p.life; if (k >= 1) { p.on = false; continue; } const e = Math.exp(-p.drag * dt); p.vx *= e; p.vy = p.vy * e - p.grav * dt; p.vz *= e; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.y < .01) { p.y = .01; p.vy *= -.35; }
    const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) ** 2), a = p.a * (p.add ? 1 - k * k : (1 - k) * Math.min(1, k * 12)); dat.set([p.x, p.y, p.z, s, p.r, p.g, p.b, a, p.rot, p.kind, p.add, 1], n * 12); n++; }
  pm.geometry.instanceCount = n; pm.visible = n > 0; if (n) { pg.updateRange.count = n * 12; pg.needsUpdate = true; }
  let on = false; S.forEach((s, i) => { if (s.t > 1) return; s.t += dt / (s.d || .1); sc[i * 4 + 3] = Math.min(1, s.t + .02); on = true; }); sg.visible = on; if (on) for (const k of ['sa', 'sb', 'sc']) sg.geometry.attributes[k].needsUpdate = true; if (W()) sg.material.uniforms.px.value = W().U.px.value;
  let mv = false; cs.forEach(c => { if (c.t <= 0) return; c.t -= dt; mv = true; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < .01 && c.v.y < 0) { c.p.y = .01; c.v.y *= -.32; c.v.x *= .5; c.v.z *= .5; c.w = c.w.map(x => x * .4); } for (let j = 0; j < 3; j++) c.r[j] += c.w[j] * dt; m4.compose(c.p, q4.setFromEuler(e4.set(...c.r)), o4.setScalar(Math.min(1, c.t * 4))); cases.setMatrixAt(c.i, m4); }); o4.setScalar(1); cases.visible = mv; if (mv) cases.instanceMatrix.needsUpdate = true;
  if (air) air.visible = true;
}
function clear() { P.forEach(p => p.on = false); S.forEach((s, i) => { s.t = 9; sc[i * 4 + 3] = 0; }); cs.forEach(c => c.t = 0); born.fill(-99); fb.fill(-99); if (prints) { prints.visible = false; prints.geometry.attributes.born.needsUpdate = true; } if (marks) marks.geometry.attributes.born.needsUpdate = true; flT = 0; if (W()) W().U.fl.value.w = 0; }

/* ---- snow, or dust in the sunlight: moved entirely by the graphics chip, always around the camera ---- */
let air = null;
const airMat = (id, sn) => new T.ShaderMaterial({ uniforms: { time: U.time, px: W() ? W().U.px : un(800), col: un(sn ? new T.Color(1.5, 1.55, 1.65) : new T.Color(...({ cang: [1.6, .95, .5], sa: [1.7, 1.25, .75] }[id] || [1, 1, 1]))), B: un(sn ? new V3(26, 13, 26) : new V3(16, 7, 16)), v: un(sn ? new V3(.45, -1.25, .25) : new V3(.10, .02, .06)), s: un(sn ? .030 : .008), al: un(sn ? .85 : .42) }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float time, px, s; uniform vec3 B, v; varying float vA; void main() { vec3 q = position * B + v * time * (.7 + .6 * fract(position.x * 17.)); q.xz += sin(time * (.5 + position.y) + position.zx * 40.) * .35; vec3 o = cameraPosition - B * .5; o.y = 0.; q = mod(q - o, B) + o; vec4 p = viewMatrix * vec4(q, 1.); float d = -p.z; gl_Position = projectionMatrix * p; float z = s * (.55 + .9 * fract(position.z * 31.)) * px * 2. / max(.2, d); gl_PointSize = clamp(z, 1., 26.); vA = min(1., z) * smoothstep(.25, 1., d) * smoothstep(B.x * .5, B.x * .3, d); }',
    fragmentShader: `uniform vec3 col; uniform float al; varying float vA; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .25, r) * vA * al; if (a < .01) discard; gl_FragColor = vec4(col, a);${END}}` });
function weather(def, group) {
  if (air) { air.geometry.dispose(); air.material.dispose(); air = null; } const id = def.id; dust = new T.Color(...({ cang: [.50, .42, .37], tuyet: [.86, .90, .98], sa: [.86, .66, .42] }[id] || [.6, .55, .5]));
  const sn = !!def.snow, n = sn ? (HQ ? 2200 : 900) : HQ ? 260 : 0; if (!n) return; const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = airMat(id, sn); air = new T.Points(g, m); air.frustumCulled = false; air.renderOrder = 8; group.add(air);
}

const INK = 0xd9a830; // Mặc Ngữ's smoke and puddle are made of ink: black with a touch of gold
/* ---- smoke ability: a ball of rolling smoke, dense wherever game.js stops bullets and thin wisps just outside of that. From inside it is a wall of smoke all around (v21) ---- */
/* What one sees and what stops bullets and eyes (a ball in game.js, radius r) must be the same thing: until v22 the picture was half a metre bigger, and enemies nobody could see shot out of its rim.
   So the front of the billows stands in and out around r, and every point of the picture knows how far away that front is (gl_FragDepth): whoever stands before it is seen, whoever stands behind it is not.
   Each smoke has two parts: the billows, seen from outside, and the room, seen by whoever stands in it (MURK in world.js: thin fog up to a shell at r, everything in it grows pale, nothing beyond it shows).
   Where the camera walks through the dense shell one melts into the other: there both show nothing but smoke. */
const ball = new T.SphereGeometry(1, 28, 18);
/* Whoever stands right before a smoke sees nothing but smoke, yet the whole street behind it was painted first: the dearest moment of a match. So the heart of a dense smoke is drawn before everything else, as a plain ball in the middle colour of that smoke:
   what is behind it need not be painted at all. The billows in front of it let nothing through there. Not while the effects of a kill are on show: some of them shine through smoke. */
function smoke(col, r) {
  const c = new T.Color(col), ink = col === INK, lit = ink ? new T.Color(.075, .070, .090) : new T.Color(c.r * 1.12 + .05, c.g * .74 + .03, c.b + .04), shd = ink ? new T.Color(.004, .004, .007) : new T.Color(c.r * .40 + .02, c.g * .24 + .015, c.b * .3 + .03);
  const w = W(), make = room => new T.ShaderMaterial({ uniforms: fogU({ nz, time: U.time, R: un(r), C: un(new V3()), fade: un(1), lit: un(lit), shd: un(shd), gold: un(ink ? c : new T.Color(0)), sunDir: w ? w.U.sunDir : un(new V3(0, 1, 0)), seed, ins, own, inky: un(ink ? 1 : 0), room: un(room) }), defines: { STEPS: HQ ? 22 : 13 }, transparent: true, depthWrite: false, side: T.BackSide, extensions: { fragDepth: true },
    // vC: depth and w of this point and of the camera itself, from which the depth of every other point on the ray follows (also for the mirror of the wet street)
    vertexShader: 'varying vec3 vP, vC; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; vC = vec3(gl_Position.zw, projectionMatrix[3][2]); }',
    fragmentShader: `uniform float time, R, fade, seed, ins, own, inky, room; uniform vec3 C, lit, shd, gold, sunDir; varying vec3 vP, vC; ${NOISE}${w ? w.SMOG : ''}
float billow(vec3 s) {
  if (inky > .5) s += (vec3(n3(s * 11.), n3(s * 11. + 3.7), n3(s * 11. + 9.1)) - .5) * .20; // ink in water: pulled into threads
#if STEPS > 16
  else s += (vec3(n3(s * 16.), n3(s * 16. + 3.7), n3(s * 16. + 9.1)) - .5) * .11; return puff(s) * .54 + puff(s * 2.3 + .37) * .29 + puff(s * 5.1 + .71) * .17;
#else
  else s += (n3(s * 13.) - .5) * vec3(.09, -.06, .08); return puff(s) * .56 + puff(s * 2.3 + .37) * .29 + puff(s * 5.1 + .71) * .15;
#endif
}
// how deep a point lies in the billows (below 0 = outside), in radii; u = where it is in the ball, s = where in the noise
float edge(vec3 p, out vec3 u, out vec3 s, out float n) { u = p / R; s = p * .09 * vec3(1., 1. - .45 * inky, 1.) + vec3(seed, seed * .7 - time * .030, time * .016); u.y *= u.y < 0. ? .45 : 1.; float e = 1.075 - length(u); n = e > -.20 ? billow(s) : 0.; return e + (n - .5) * (n > .5 ? .37 : .32); } // bulges stand out further than hollows go in
void main() { vec3 q = vP - cameraPosition, o = cameraPosition - C; float tv = length(q), A = 0., tf = tv, b, c, h; vec3 V = q / tv, S = vec3(0.);
  if (room > .5) { b = dot(o, V); c = dot(o, o) - R * R * 1.2; h = b * b - c; tf = h > 0. ? -b + sqrt(h) : tv;
    A = ${w ? '1. - exp(-thick(o, V, R * 1.12, 99.))' : '.96'}; A *= 1. - pow(1. - ins, 4.); S = ${w ? 'mix(shd, lit, .46) * roll(V); if (smQ.w > 0.) { vec2 m = mists(V, 99.); S = ofBoth(V, m) * roll(V); A = 1. - (1. - A) * (1. - m.y); tf = min(tf, away(cameraPosition - smQ.xyz, V, smQ.w * .98)); }' : 'mix(shd, lit, .46);'} }
  else { float rr = R * 1.27; b = dot(o, V); c = dot(o, o) - rr * rr; h = b * b - c; if (h <= 0.) discard; h = sqrt(h); float t0 = max(0., -b - h), t1 = -b + h, fl = abs(V.y) > .0001 ? -cameraPosition.y / V.y : -1.; if (fl > 0.) { if (cameraPosition.y > 0.) t1 = min(t1, fl); else t0 = max(t0, fl); } if (t1 <= t0) discard;
    // long steps until the ray meets the billows, one look in between to find where exactly, then short steps from there on: only the front of dense smoke can be seen. Without the search one sees the steps as fine lines
    float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + time * 7.13), big = clamp((t1 - t0) / 9., .10, .13 * R), sm = .037 * R, t = t0, tp = t0, ep = -1., T = 1., z = 0., li = 0., n; bool fine = false, lamp = true; vec3 L = vec3(0.), u, s;
    for (int i = 0; i < STEPS; i++) { if (t > t1) break; float e = edge(o + V * t, u, s, n);
      if (!fine) { if (e > 0.) { if (t > t0) { float m = mix(tp, t, clamp(-ep / max(.001, e - ep), .08, .92)), em = edge(o + V * m, u, s, n); t = em > 0. ? mix(tp, m, clamp(-ep / max(.001, em - ep), 0., 1.)) : mix(m, t, clamp(-em / max(.001, e - em), 0., 1.)); } fine = true; t += sm * (.55 + .5 * j); continue; } ep = e; tp = t; t += i == 0 ? big * (.35 + .65 * j) : big; continue; }
      float d = clamp(e * 4.4, 0., 1.); d *= d * 14.;
      if (d > .004) { if (lamp) { lamp = false; li = (n - billow(s + sunDir * .04)) * 2.8; } /* the light at the front goes for what lies right behind it, too */ float k = exp(-d * sm), l = clamp(.40 + li + .42 * dot(u, sunDir) + .20 * u.y, 0., 1.), g = T * (1. - k); vec3 q2 = mix(shd, lit, l) * (.5 + .65 * n);
        if (inky > .5) { float f = abs(n3(s * 21. + 2.) - .5); q2 = mix(shd, lit, l * l * (.35 + .9 * n)) + gold * (smoothstep(.05, .0, f) * smoothstep(.45, .75, n) * .24); }
        L += g * q2; z += g * t; T *= k; if (T < .05) break; }
      else if (e < -.10) { fine = false; ep = e; tp = t; }
      t += sm; }
    A = 1. - T; if (A < .004) discard; S = L / A; tf = z / A; A = min(1., A / .95) * (1. - ins * ins); }
${w ? '  if (smP.w > 0. && own < .5) S = murk(S, V, tf); // another smoke, seen from inside of this one\n' : ''}
  A *= fade; if (A < .004) discard; float kd = tf / tv; gl_FragDepthEXT = clamp(((vC.z + (vC.x - vC.z) * kd) / max(.0001, vC.y * kd)) * .5 + .5, 0., 1.); gl_FragColor = vec4(S, A);${END}}` });
  const seed = un(Math.random() * 40), ins = un(0), own = un(0), x = new T.Mesh(ball, make(0)), y = new T.Mesh(ball, make(1)); x.renderOrder = 13; y.renderOrder = 12; x.frustumCulled = y.frustumCulled = false; y.visible = false; x.add(y); x.userData.room = y; const h = x.userData.heart = new T.Mesh(ball, new T.MeshBasicMaterial({ color: shd.clone().lerp(lit, .46).multiplyScalar(.82) })); h.scale.setScalar(.78 / 1.3); /* .8 is the most: up to there no ray gets through, tried with 146,000 of them */ h.renderOrder = -20; h.visible = false; x.add(h); return x;
}
let in1 = null, in2 = null; // the smoke the camera stands deepest in, and a second one
function smokeNone() { in1 = in2 = null; const u = W() && W().U; if (u) { u.smP.value.w = u.smQ.value.w = 0; u.smK.value.y = U.time.value; } } // called every frame before the smokes
function smokeStep(x, cam, pos, r, grow, fade) { // x: mesh from smoke(); called every frame
  const u = x.material.uniforms, y = x.userData.room, v = y.material.uniforms, R = Math.max(.01, r * grow), dy = cam.position.y - pos.y, q = Math.hypot(cam.position.x - pos.x, dy < 0 ? dy * .45 : dy, cam.position.z - pos.z) / R, k = Math.min(1, Math.max(0, (1 - q) / .08)), w = W() ? k * k * (3 - 2 * k) : 0;
  for (const o of [u, v]) { o.C.value.copy(pos); o.R.value = R; o.fade.value = fade; } u.ins.value = w; u.own.value = 0; x.position.copy(pos); x.scale.setScalar(R * 1.3); x.material.visible = w < 1; y.visible = false; x.userData.heart.visible = !w && fade >= 1 && q < 3 && !(window.VFX && VFX.shows.length); if (!w) return;
  const e = { q, u, y, pos, R, on: fade * (1 - (1 - w) ** 4), light: u.inky.value ? .5 : .94 }; if (!in1 || q < in1.q) { in2 = in1; in1 = e; } else if (!in2 || q < in2.q) in2 = e;
  const M = W().U, tone = (o, c) => { const a = o.u.shd.value, b = o.u.lit.value; c.x = a.r + (b.r - a.r) * .46; c.y = a.g + (b.g - a.g) * .46; c.z = a.b + (b.b - a.b) * .46; };
  in1.u.own.value = 1; in1.y.visible = true; M.smP.value.set(in1.pos.x, in1.pos.y, in1.pos.z, in1.R * 1.12); tone(in1, M.smC.value); M.smK.value.x = in1.on; M.smK.value.z = in2 ? 1 - (1 - in1.light * in2.light) * .8 : in1.light; M.smE.value.copy(cam.position);
  if (in2) { in2.u.own.value = 0; in2.y.visible = false; M.smQ.value.set(in2.pos.x, in2.pos.y, in2.pos.z, in2.R * 1.12); tone(in2, M.smS.value); M.smS.value.w = in2.on; }
}
/* ---- wall ability: layers of gauze pulled tight, with light running along the seams ---- */
function wall(m, col, sx, sz, h) {
  m.material = new T.ShaderMaterial({ uniforms: fogU({ nz, time: U.time, col: un(new T.Color(col)), grow: un(0), S: un(new V3(sx, h, sz)), sunDir: W() ? W().U.sunDir : un(new V3(0, 1, 0)) }), transparent: true, depthWrite: true, side: T.FrontSide, vertexShader: 'uniform float grow; uniform vec3 S; varying vec3 vL, vP, vN; void main() { vL = position / S + .5; vec3 p = position; p.y = (p.y + S.y * .5) * grow - S.y * .5; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time; uniform vec3 col, S, sunDir; varying vec3 vL, vP, vN; ${NOISE}${fogG()}
void main() { vec2 q = vec2(abs(vN.x) > .5 ? vL.z * S.z : vL.x * S.x, abs(vN.y) > .5 ? vL.z * S.z : vL.y * S.y); float r0 = q.y / .30 + q.x * .035, id0 = floor(r0), row = r0 + sin(q.x * 1.3 + id0 * 2.4) * .07, id = floor(row), f = fract(row), h = fract(sin(id * 91.7) * 437.5);
  float n = n3(vec3(q.x * 1.1, q.y * 6., h * 9.)) * .6 + n3(vec3(q.x * 3.7, q.y * 15., h * 5.)) * .4, sh = mix(.60, 1.04, smoothstep(0., .30, f)) * (1. - .30 * smoothstep(.90, 1., f)); vec2 w = q * 95.; float wv = mix(sin(w.x * 3.1416) * sin(w.y * 3.1416), 0., smoothstep(.25, .8, max(fwidth(w.x), fwidth(w.y))));
  vec3 c = mix(vec3(.86, .83, .80), col, .07 + .12 * h) * sh * (.74 + .42 * n) * (1. + .16 * wv) * (.52 + .62 * max(0., dot(vN, sunDir))); float seam = smoothstep(.07, .0, min(f, 1. - f)), run = .25 + pow(.5 + .5 * sin(q.x * 1.5 - time * 2. + id * 1.7), 4.); vec2 e = vec2(min(vL.x, 1. - vL.x) * S.x, min(vL.z, 1. - vL.z) * S.z); float ed = smoothstep(.10, 0., min(abs(vN.x) > .5 ? e.y : e.x, (1. - vL.y) * S.y));
  gl_FragColor = vec4(c + col * (seam * run * 1.1 + ed * .9 + .05), 1.);${fogE('vP')}${END}}` });
  return m.material.uniforms.grow;
}
/* ---- slowing field on the ground: rings of light, or a puddle of ink ---- */
function zone(r, col) {
  const m = new T.Mesh(new T.CircleGeometry(r * 1.02, 64), new T.ShaderMaterial({ uniforms: fogU({ nz, time: U.time, col: un(new T.Color(col)), R: un(r), k: un(0) }), defines: col === INK ? { INK: 1 } : {}, transparent: true, depthWrite: false, blending: T.NormalBlending, vertexShader: 'varying vec2 vP; varying vec3 vV; void main() { vP = position.xy; vec4 v = modelViewMatrix * vec4(position, 1.); vV = cameraPosition - (modelMatrix * vec4(position, 1.)).xyz; v.xyz *= 1. - min(.3, .05 / max(.4, -v.z)); gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float time, R, k; uniform vec3 col; varying vec2 vP; varying vec3 vV; ${NOISE}${fogG()}
void main() { float d = length(vP) / R, a = atan(vP.y, vP.x);
#ifdef INK
  float w = n3(vec3(vP * .9, 3.)) * .6 + n3(vec3(vP * 2.3, 7.)) * .4, e = k - d - w * .16; if (e < 0.) discard; vec3 s = vec3(vP * 1.7, time * .25); float g = n3(s) - n3(s + vec3(.18, .1, 0.)), F = pow(1. - normalize(vV).y, 3.); float line = smoothstep(.05, .0, abs(n3(vec3(vP * .8 + g, time * .12)) - .5)) * .8 + smoothstep(.03, .0, abs(e - .035));
  gl_FragColor = vec4(vec3(.008, .008, .012) + vec3(.42, .46, .55) * F * (.55 + g * 2.4) + col * line * .55, smoothstep(0., .03, e) * .93);
#else
  if (d > k) discard; float n = n3(vec3(vP * 1.2, time * .35)) * .6 + n3(vec3(vP * 3.1, time * .5)) * .4; float ring = smoothstep(.03, .0, abs(d - k * .985)) + .55 * smoothstep(.02, .0, abs(fract(d * 3. - time * .22) - .5) * .33) * (1. - d * .5) + .5 * smoothstep(.012, .0, abs(d - .72)) * step(.35, fract(a * 3.8197 + time * .05)); float f = .20 + .30 * smoothstep(.35, .75, n);
  gl_FragColor = vec4(col * (1. + ring * .8), clamp(f + ring * .75, 0., .95));
#endif
${fogE('(cameraPosition - vV)', 1)}${END}}` }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 5; return m;
}
/* soft dark patch under people: the only shadow when real ones are switched off, and what ties the feet to the ground in the shade otherwise */
const shadeInSmoke = s => W().veil(s, true); let blobG = null, blobM = null; function blob() {
  if (!blobM) { blobG = new T.PlaneGeometry(1.3, 1.3); blobM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvas(64, 64, g => { const k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(0,0,0,.72)'); k.addColorStop(.35, 'rgba(0,0,0,.42)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }) }); }
  if (W()) blobM.onBeforeCompile = shadeInSmoke; blobM.opacity = HQ ? .62 : 1; const m = new T.Mesh(blobG, blobM); m.rotation.x = -Math.PI / 2; m.position.y = .03; m.renderOrder = 4; return m;
}
const samples = () => { const c = new T.Color(0x88aaff), w = new T.Mesh(new T.BoxGeometry(1, 1, 1)); wall(w, c, 1, 1, 1); return [pm, sg, marks, prints, cases, smoke(0x88aaff, 1), w, zone(1, c), zone(1, INK), new T.Mesh(ball, airMat('sa'))]; }; // one of each, to prepare the shaders
const flat = () => [marks, prints]; // lies on the ground: never seen in it
return { flat, samples, init, step, clear, hit, foot, print, streak, muzzle, shell, weather, smoke, smokeStep, smokeNone, wall, zone, blob, part, U, set hq(v) { HQ = v; } };
})();
