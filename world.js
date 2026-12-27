/* The three maps: ready-made geometry with light worked out beforehand (soft sun shadows, sky light, light bounced
   between walls, lantern glow), so the game only has to look it up. Files: maps/<id>*.  Surfaces: tex/*.webp.
   Layout and collision stay in content.js / walk.js; the only thing the feet take from here is the height of snow and sand along the walls (land). */
THREE.ColorManagement.enabled = true; // colours written as hex are screen colours; must be set before any is made
window.WORLD = (() => {
const T = window.THREE, V3 = T.Vector3, lib = {}, wait = {}, tex = {};
const un = v => ({ value: v });
const U = { sunDir: un(new V3(0, 1, 0)), sunCol: un(new T.Color(1, 1, 1)), ambK: un(1), tSun: un(null), tAmb: un(null), tEnv: un(null), fogA: un(new T.Color(.6, .6, .6)), fogB: un(new T.Color(1, .9, .7)), fogK: un(.004), skyK: un(1), px: un(800), shK: un(1), fl: un(new T.Vector4()), flC: un(new T.Color(1, .60, .26)),
  gs: un(null), ga: un(null), gaK: un(1), size: un(64), time: un(0), cloud: un(new T.Vector4(0, 0, 0, 0)), wind: un(new V3(.8, .6, .36)), ambS: un(1), tRef: un(null), tN: un(null), refM: un(new T.Matrix4()), refK: un(0), lite: un(0), shN: un(1024), cst: un(Array.from({ length: 8 }, () => new T.Vector4(0, 0, -1, -1))), cstN: un(0), smP: un(new T.Vector4()), smC: un(new V3()), smK: un(new V3(0, 0, 1)), smQ: un(new T.Vector4()), smS: un(new T.Vector4()), smE: un(new V3()), on: un(0), fix: un(new T.Vector4()), sky: un(new T.Color(1, 1, 1)), gnd: un(new T.Color(1, 1, 1)) };
const LOOK = { // per map: exposure, haze and the ground's two surfaces
  cang: { expo: .92, vm: 1.35, fogA: [.66, .50, .56], fogB: [2.3, 1.15, .52], fogK: .0056, wet: .62, cloud: [.028, .010, .34], floor: ['pave', 3.0, 'dirt', 2.6], tintA: [1.22, 1.08, .94], tintB: [1.05, .98, .88], sky: 1.0, glow: [.46, .16, .05] },
  tuyet: { expo: .80, vm: 1.08, fogA: [.62, .74, .95], fogB: [1.25, 1.12, .98], fogK: .0036, ambS: .86, wet: 0, spark: 1, cloud: [.030, .016, .42], floor: ['snow', 4.4, 'pave', 2.8], tintA: [.80, .83, .88], tintB: [1.15, 1.17, 1.22], flat: .45, heap: 1, sky: 1.1, nk: 1.6, glow: [.40, .14, .045] },
  sa: { expo: .84, vm: 1.2, fogA: [.86, .74, .62], fogB: [1.55, 1.15, .75], fogK: .0034, ambS: .52, wet: 0, cloud: [.022, .010, .22], floor: ['sand', 4.0, 'pave', 3.2], tintA: [1, 1, 1], tintB: [2.22, 1.54, .88], flat: .62, dry: 1, heap: 1, sky: 1.0, glow: [.04, .25, .25] },
};
let Q = 1, aniso = 4, small = false; // Q: 0 low, 1 high, 2 everything (relief in stone and brick, wet ground that mirrors); small: phones keep the big pictures at half size to save memory

/* ---------- loading ---------- */
const bytes = PICS.bytes;
const arr = (s, A) => new A(bytes(s).buffer);
const four = a => { const n = a.length / 3, o = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = a[i * 3]; o[i * 4 + 1] = a[i * 3 + 1]; o[i * 4 + 2] = a[i * 3 + 2]; } return o; };
const breathe = () => new Promise(r => setTimeout(r, 0));
const fitOf = (half, max) => (w => !half || !small || max && w <= max ? 1 : max ? max / w : .5); // big pictures at half size on small machines
const texture = (url, o = {}) => PICS.texture(url, { srgb: o.srgb, aniso: o.aniso, fit: fitOf(o.half, o.max), set: t => { t.wrapS = o.clampX ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.wrapT = o.repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping; if (o.red) { t.format = T.RedFormat; t.unpackAlignment = 1; } } });
const surface = n => tex[n] || (tex[n] = Promise.all([texture(`tex/${n}.webp`, { srgb: true, repeat: true, aniso, half: true, max: 1024 }), texture(`tex/${n}_n.webp`, { repeat: true, aniso, half: true, max: 512 })]).catch(e => { delete tex[n]; throw e; }));
function data(u8, n) { const o = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { o[i * 4] = u8[i * 3]; o[i * 4 + 1] = u8[i * 3 + 1]; o[i * 4 + 2] = u8[i * 3 + 2]; o[i * 4 + 3] = 255; } const t = new T.DataTexture(o, n, n, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
/* the small picture of the sky that walls and stones mirror, laid on the six sides of a cube: looked up without any angles */
const SIDE = [(a, b) => [1, -b, -a], (a, b) => [-1, -b, a], (a, b) => [a, 1, b], (a, b) => [a, -1, -b], (a, b) => [a, -b, 1], (a, b) => [-a, -b, -1]];
function cubeOf(d, w, h, n = 64) { // d: colours of the round picture, first row = straight up
  const at = (x, y, k) => d[(Math.min(h - 1, Math.max(0, y)) * w + ((x % w) + w) % w) * 4 + k], faces = SIDE.map(f => { const o = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = f((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1), l = Math.hypot(...v), x = Math.atan2(v[2], v[0]) / (2 * Math.PI) * w - .5, y = (.5 - Math.asin(v[1] / l) / Math.PI) * h - .5, X = Math.floor(x), Y = Math.floor(y), p = x - X, q = y - Y; for (let k = 0; k < 3; k++) o[(j * n + i) * 4 + k] = (at(X, Y, k) * (1 - p) + at(X + 1, Y, k) * p) * (1 - q) + (at(X, Y + 1, k) * (1 - p) + at(X + 1, Y + 1, k) * p) * q + .5; o[(j * n + i) * 4 + 3] = 255; } return new T.DataTexture(o, n, n, T.RGBAFormat); });
  const t = new T.CubeTexture(faces); t.format = T.RGBAFormat; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function load(id, say) {
  if (wait[id]) { if (say) wait[id].say = say; return wait[id]; }
  const job = (async () => {
    const L = LOOK[id]; let done = 0, all = 1; const step = p => { all++; return p.then(v => { done++; if (job.say) job.say(done / all); return v; }); };
    const J = await step(PICS.json(`maps/${id}.json`)), names = [...new Set(J.mesh.map(m => m.mat).concat(L.floor[0], L.floor[2]))];
    const P = f => `maps/${id}_${f}.webp`, heap = L.heap ? PICS.open(P('land')).catch(() => null) : null, fl = PICS.once(P('floor')), ground = PICS.open(fl), [sun, amb, sky, env, mask, ...sf] = await Promise.all([texture(P('sun'), { red: true, clampX: true }), texture(P('amb'), { clampX: true }), texture(P('sky'), { half: true }), PICS.open(P('env')), texture(fl, { clampX: true })].concat(names.map(surface)).map(step));
    const S = {}; names.forEach((n, i) => S[n] = sf[i]); const geos = [];
    for (const m of J.mesh) { await breathe();
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(four(arr(m.pos, Uint16Array)), 4)); g.setAttribute('nrm', new T.BufferAttribute(arr(m.nrm, Int8Array), 4, true)); g.setAttribute('tg', new T.BufferAttribute(arr(m.tan, Int8Array), 4, true));
      g.setAttribute('uvA', new T.BufferAttribute(arr(m.uv, Int16Array), 2)); g.setAttribute('lm', new T.BufferAttribute(arr(m.lm, Uint16Array), 2, true)); g.setAttribute('col', new T.BufferAttribute(arr(m.col, Uint8Array), 4, true)); g.setIndex(new T.BufferAttribute(arr(m.idx, Uint16Array), 1)); if (m.wd) { g.setAttribute('wd', new T.BufferAttribute(bytes(m.wd), 1, true)); m.wd = 1; }
      g.boundingSphere = new T.Sphere(new V3(), 1e6); geos.push({ g, m }); for (const k of ['pos', 'nrm', 'tan', 'uv', 'lm', 'col', 'idx']) delete m[k]; }
    const pic = (i, n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, n, m); return g.getImageData(0, 0, n, m).data; }, hp = await heap, n = hp && hp.width, hd = hp && pic(hp, n), h8 = hp && new Uint8Array(n * n); if (hp) for (let i = 0; i < n * n; i++) h8[i] = hd[i * 4]; const mask0 = await ground, mk = pic(mask0, 128), under = new Uint8Array(128 * 128); for (let i = 0; i < under.length; i++) under[i] = mk[i * 4]; PICS.close(mask0); PICS.close(hp); const cube = cubeOf(pic(env, 256, 128), 256, 128); PICS.close(env);
    const R = lib[id] = { id, J, L, S, sun, amb, sky, env: cube, mask, under, land: hp && { n, half: n * .125 / 2, d: h8, k: .6 / 255 }, geos, gs: data(bytes(J.gs), J.gn), ga: data(bytes(J.ga), J.gn) }; R.vis = J.gs = J.ga = null; return R;
  })();
  if (say) job.say = say; wait[id] = job; job.catch(() => { delete wait[id]; }); return job;
}

/* ---------- shaders ---------- */
{ const n = 256, d = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = Math.sin((i > 127 ? i - n : i) * 12.71 + (j > 127 ? j - n : j) * 31.17) * 4375.85; d[j * n + i] = (h - Math.floor(h)) * 255 + .5; } // chance numbers for cn(): soft noise with one look at a picture instead of four sums of sines
  const t = U.tN.value = new T.DataTexture(d, n, n, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
const CLOUD = `
uniform vec4 cloud; uniform sampler2D tN; float cn(vec2 p) { vec2 i = floor(p), f = fract(p); return textureLod(tN, (i + f * f * (3. - 2. * f) + .5) * .00390625, 0.).r; }
float clouds(vec2 p) { if (cloud.z < .01) return 1.; p = p * .042 + cloud.xy; float n = cn(p) * .66 + cn(p * 2.7 + 5.) * .34; return 1. - cloud.z * smoothstep(.44, .66, n); }`;
/* the smoke the camera stands in (set by FX.smokeStep): smP = its middle and outer radius, 1.12 times the ball that stops bullets and eyes (0 = the camera is in none), smC = its colour, smK = how strong it is, time, how much light gets in.
   Seen from inside it is a room of thin fog with a thick shell exactly where the ball ends: whatever stands in it grows a little pale with the way the light has to go (thick), whatever stands outside is gone, and all of it, the shell too (fx.js), has the same rolling colour (roll),
   so nothing shows where the fog is complete. As in the original one can see who stands in the same smoke, but not out of it. smQ, smS = place and colour of a second smoke (another agent's) the camera stands in at the same time: then one sees only what stands in both. */
const MURK = `uniform vec4 smP, smQ, smS; uniform vec3 smC, smK;
float inBall(vec3 o, vec3 D, float R, float d) { if (D.y < 0. && o.y < .4) { o.y *= .45; D.y *= .45; } float a = dot(D, D), b = dot(o, D) / a, h = b * b - (dot(o, o) - R * R) / a; if (h <= 0.) return 0.; h = sqrt(h); return max(0., min(d, h - b) - max(0., -h - b)); } /* a ball that spreads along the ground: below its middle heights count less than half, as in fx.js */
float thick(vec3 o, vec3 D, float R, float d) { float i = inBall(o, D, R * .77, d), a = inBall(o, D, R * .835, d), b = inBall(o, D, R * .935, d), c = inBall(o, D, R, d); return i * .075 + (a - i) * .8 + (b - a) * 8. + (c - b) * 1.6; }
float roll(vec3 D) { vec3 p = (cameraPosition + D * 1.7) * 1.05 + vec3(smK.y * .05, -smK.y * .16, smK.y * .07); float n = cn(p.xz + p.y * .8) * .52 + cn(p.xy * 2.1 + p.z * 1.6 + 7.) * .31 + cn(p.zy * 4.7 - p.x * 3.1) * .17; n = n * n * (3. - 2. * n); return .58 + .64 * n + .20 * D.y; }
float away(vec3 o, vec3 D, float R) { if (D.y < 0. && o.y < .4) { o.y *= .45; D.y *= .45; } float a = dot(D, D), b = dot(o, D) / a, h = b * b - (dot(o, o) - R * R) / a; return h > 0. ? sqrt(h) - b : 0.; } /* how far it is to the shell */
vec2 mists(vec3 D, float d) { return vec2((1. - exp(-thick(cameraPosition - smP.xyz, D, smP.w, d))) * smK.x, smQ.w > 0. ? (1. - exp(-thick(cameraPosition - smQ.xyz, D, smQ.w, d))) * smS.w : 0.); }
float mist(vec3 D, float d) { vec2 m = mists(D, d); return 1. - (1. - m.x) * (1. - m.y); }
vec3 ofBoth(vec3 D, vec2 m) { if (smQ.w <= 0.) return smC; float k = smoothstep(-.7, .7, away(cameraPosition - smP.xyz, D, smP.w * .88) - away(cameraPosition - smQ.xyz, D, smQ.w * .88)); m *= vec2(1. - k, k); return (smC * m.x + smS.rgb * m.y) / max(.0001, m.x + m.y); } /* two smokes at once: the nearer shell gives the colour */
vec3 murk(vec3 c, vec3 D, float d) { vec2 m = mists(D, d); return mix(c * mix(vec3(1.), mix(vec3(1.), smC / max(.001, max(smC.r, max(smC.g, smC.b))), .30) * smK.z, smK.x), ofBoth(D, m) * roll(D), 1. - (1. - m.x) * (1. - m.y)); } /* the light in it comes through the smoke */`;
/* wind: gusts that travel over the map. w = how freely a point hangs (1 = the free edge of a flag) */
const GUST = `uniform float time; uniform vec3 wind; vec3 gust(vec3 p, float w) { float a = p.x * .21 + p.z * .17, g = .62 + .38 * sin(time * .43 - a * .8) * sin(time * .27 + a * .3), s = sin(time * 2.3 - a * 2.6) * .55 + sin(time * 5.6 - p.x * 5. - p.z * 4.2 + p.y * 2.) * .30 * w; return vec3(wind.x, 0., wind.y) * wind.z * (g * (.42 + .58 * s)) * w + vec3(-wind.y, -.35, wind.x) * wind.z * (g * s * .22) * w; }`;
const COMMON = `${CLOUD}
${MURK}
uniform vec3 sunDir, sunCol, fogA, fogB; uniform float ambK, ambS, fogK, shK, skyK; uniform vec4 fl; uniform vec3 flC; uniform float lite; uniform sampler2D tSun, tAmb; uniform samplerCube tEnv;
varying vec3 vP;
vec3 envAt(vec3 d, float lod) { return pow(textureLod(tEnv, d, lod).rgb, vec3(2.4)) * 6.; }
vec3 haze(vec3 c, vec3 V, float d) { if (smP.w > 0. && length(cameraPosition - V * d - smP.xyz) < smP.w) c = murk(c, -V, d); float s = max(dot(-V, sunDir), 0.); vec3 a = mix(fogA, fogB, s * s * s);
#ifdef FAR
  float f = 1. - exp(-pow(d * fogK * 1.15, 1.1)); vec3 D = normalize(vec3(-V.x, max(-V.y, .03), -V.z)); return mix(c, mix(envAt(D, 0.) * skyK, a, .55 * smoothstep(.16, -.02, D.y)), f);
#else
  float f = 1. - exp(-pow(d * fogK, 1.25)); return mix(c, a, f);
#endif
}`;
const SHADOW = `
#if defined(DYN) && NUM_DIR_LIGHT_SHADOWS > 0
#include <packing>
uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; varying vec4 vS; uniform vec4 cst[8]; uniform int cstN;
float tap(vec2 u, float z) { return step(z, unpackRGBAToDepth(texture2D(directionalShadowMap[0], u))); }
uniform float shN; float bil(vec2 q, float z) { q -= .5; vec2 f = fract(q), b = (floor(q) + .5) / shN; float e = 1. / shN; return mix(mix(tap(b, z), tap(b + vec2(e, 0.), z), f.x), mix(tap(b + vec2(0., e), z), tap(b + vec2(e, e), z), f.x), f.y); }
float dyn() { vec3 c = vS.xyz; if (c.x < .002 || c.y < .002 || c.x > .998 || c.y > .998 || c.z > 1.) return 1.; bool near = false; for (int i = 0; i < 8; i++) { if (i >= cstN) break; vec4 b = cst[i]; if (abs(c.x - b.x) < b.z && abs(c.y - b.y) < b.w) { near = true; break; } } if (!near) return 1.; /* nobody stands between here and the sun */ vec2 q = c.xy * shN; float z = c.z - .0012;
#ifdef RELIEF
  float s = (bil(q + vec2(-.9, -.5), z) + bil(q + vec2(.5, -.9), z) + bil(q + vec2(.9, .5), z) + bil(q + vec2(-.5, .9), z)) * .25;
#else
  float s = bil(q, z);
#endif
  vec2 k = abs(c.xy - .5) * 2.; return mix(s, 1., smoothstep(.85, 1., max(k.x, k.y))); }
#else
float dyn() { return 1.; }
#endif`;
const VERT = `
attribute vec4 nrm, tg, col; attribute vec2 uvA, lm; uniform float uvK; varying vec2 vU, vL; varying vec3 vN, vT, vB, vP; varying vec4 vC; varying float vG;
#if defined(DYN) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS]; varying vec4 vS;
#endif
#ifdef WIND
attribute float wd; ${GUST}
#endif
void main() { vec4 w = modelMatrix * vec4(position, 1.);
#ifdef WIND
  w.xyz += gust(w.xyz, wd);
#endif
  vP = w.xyz; vU = uvA * uvK; vL = lm; vN = nrm.xyz; vG = max(nrm.w, 0.); vT = tg.xyz; vB = cross(vN, vT) * tg.w; vC = vec4(col.rgb * 2., col.a); gl_Position = projectionMatrix * viewMatrix * w;
#if defined(DYN) && NUM_DIR_LIGHT_SHADOWS > 0
  vS = directionalShadowMatrix[0] * vec4(w.xyz + normalize(vN) * .04, 1.);
#endif
}`;
const LIGHT = `
#ifdef RELIEF
float gRel = 1., gCav = 1.;
#endif
vec3 lit(vec3 alb, vec3 N, vec3 G, vec3 V, float rough, float f0, float em, vec2 L, float mir) {
  float sv = texture2D(tSun, L).r * shK * clouds(vP.xz); vec3 a = texture2D(tAmb, L).rgb; vec3 amb = a * a * ambK; amb = mix(vec3(dot(amb, vec3(.34, .46, .20))), amb, ambS);
#ifdef RELIEF
  sv *= gRel; amb *= gCav;
#endif
  float nl = max(dot(N, sunDir), 0.) * smoothstep(-.02, .12, dot(G, sunDir));
#ifdef HQ
  if (lite < .5) { if (sv * nl > .01) sv *= dyn();
  amb *= clamp(1. + 1.1 * dot(N - G, normalize(vec3(sunDir.x * .4, 1., sunDir.z * .4))), .25, 1.8); }
#endif
  vec3 c = alb * (amb + sunCol * (nl * sv)); { float lu = dot(c, vec3(.30, .59, .11)), wh = smoothstep(.34, .62, dot(alb, vec3(.30, .59, .11))); c /= 1. + max(0., lu - .66) * .85 * wh; } // white walls in full sun keep their grain
#ifdef HQ
  if (lite < .5) { vec3 H = normalize(V + sunDir); float nh = max(dot(N, H), 0.), nv = max(dot(N, V), .02), r2 = rough * rough, d = nh * nh * (r2 * r2 - 1.) + 1.; float fr = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rough * .85);
  c += sunCol * min(nl * sv * f0 * r2 * r2 / (d * d) * .25 / max(.08, r2 + .1) * 2.5, 6.);
  if (fr > .03 && mir > -.5) { vec3 R = reflect(-V, N); vec3 e = mix(amb * .22 + fogA * .03, envAt(R, rough * 6.), smoothstep(.02, .30, R.y + mir)); c += e * fr * min(1., dot(amb, vec3(.9)) + .1); } }
#endif
  if (fl.w > 0.) { vec3 k = fl.xyz - vP; float q = dot(k, k); c += alb * flC * (fl.w * max(dot(N, k) / sqrt(q), 0.) / (.6 + q * .35)); }
  return c + alb * em * 1.9;
}`;
const FRAG = `${COMMON}
uniform sampler2D map, bump; uniform float mac, macG, nk; varying vec2 vU, vL; varying vec3 vN, vT, vB; varying vec4 vC; varying float vG;
${SHADOW}
${LIGHT}
#ifdef RELIEF
uniform vec2 rel; // depth of the joints and size of the picture, both in metres
float gL; float hAt(vec2 u) { return textureLod(bump, u, gL).a * 2. - 1.; } // one plain sample a step: the colour is read once afterwards, with all its sharpness
vec2 relief(vec2 u, vec3 v, vec3 l, float k) { vec2 dx = dFdx(u) * 1024., dy = dFdy(u) * 1024.; gL = max(0., .25 * log2(max(dot(dx, dx), .01) * max(dot(dy, dy), .01)) - .6); float n = mix(RSTEP, RSTEP * .45, clamp(v.z * 1.2, 0., 1.)), h = 1., q = 1. / n, H = hAt(u), ph = 1., pH = H, K = rel.x * k / rel.y; vec2 s = -v.xy / max(v.z, .20) * K * q;
  for (int i = 0; i < int(RSTEP); i++) { if (H >= h) break; ph = h; pH = H; h -= q; u += s; H = hAt(u); } float a = max(H - h, 0.), b = max(ph - pH, 0.), f = b / max(a + b, 1e-4); u -= s * (1. - f); h = mix(ph, h, f);
  gCav = mix(1., mix(.42, 1., smoothstep(-.05, .80, h)), k); if (l.z > .04) { vec2 z = l.xy / max(l.z, .16) * K; float m = 0.; for (int i = 1; i <= RSUN; i++) { float t = float(i) / float(RSUN) * (1. - h) + .02; m = max(m, (hAt(u + z * t) - h - t) * (1.25 - float(i) * .6 / float(RSUN))); } gRel = 1. - smoothstep(.02, .30, m) * k; } return u; }
#endif
void main() { vec3 V = cameraPosition - vP; float d = length(V); V /= d; vec3 G = normalize(vN); vec2 uu = vU;
#ifdef RELIEF
  { float k = smoothstep(13., 6., d); if (k > .01 && lite < .5) uu = relief(vU, vec3(dot(V, vT), dot(V, vB), max(dot(V, G), .02)), vec3(dot(sunDir, vT), dot(sunDir, vB), dot(sunDir, G)), k); }
#endif
  vec4 t = texture2D(map, uu); vec3 alb = t.rgb * vC.rgb;
#ifdef MACRO
  alb *= mix(1., clamp(texture2D(map, vU.yx * .173 + .31).g / macG, .6, 1.5), .42);
#endif
#ifdef HQ
  vec3 N = G; float rough = .8; if (lite < .5) { vec3 n = texture2D(bump, uu).xyz; vec2 b = (n.xy * 2. - 1.) * nk; N = normalize(vT * b.x + vB * b.y + G * sqrt(max(.05, 1. - dot(b, b)))); rough = clamp(n.z * (1. - vG * .85), .08, 1.); }
#else
  vec3 N = G; float rough = .8;
#endif
  vec3 c = lit(alb, N, G, V, rough, .04 + vG * .22, vC.a, vL, .10); gl_FragColor = vec4(haze(c, V, d), 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
const FFRAG = `${COMMON}
uniform sampler2D map, bump, map2, bump2, mask, tRef; uniform mat4 refM; uniform vec4 sc; uniform vec2 rel; uniform float size, refK, wet0, spark, time, flatA, dryB; uniform vec3 tA, tB; uniform float nkA; varying vec2 vU, vL; varying vec3 vN, vT, vB; varying vec4 vC; varying float vG;
${SHADOW}
${LIGHT}
#ifdef RELIEF
float gL, gM, gK; vec3 gW; float hAt(vec2 w) { return (gK < .98 ? textureLod(bump, w * sc.z, gL).a * gW.x : 0.) + (gK > .02 ? textureLod(bump2, w * sc.w, gM).a * gW.y : 0.) - gW.z; }
float gH = 1.; vec2 relief(vec2 w, vec3 v, vec3 l, float k) { vec2 dx = dFdx(w) * 1024., dy = dFdy(w) * 1024.; float lo = .25 * log2(max(dot(dx, dx), 1e-4) * max(dot(dy, dy), 1e-4)) - .6, mx = max(rel.x, rel.y); gL = max(0., lo - log2(sc.x)); gM = max(0., lo - log2(sc.y)); gW = vec3((1. - gK) * rel.x, gK * rel.y, 0.) / mx; gW.z = gW.x + gW.y; gW.xy *= 2.;
  float n = mix(RSTEP, RSTEP * .5, clamp(v.z * 1.4, 0., 1.)), h = 1., q = 1. / n, H = hAt(w), ph = 1., pH = H, K = mx * k; vec2 s = -v.xy / max(v.z, .16) * K * q;
  for (int i = 0; i < int(RSTEP); i++) { if (H >= h) break; ph = h; pH = H; h -= q; w += s; H = hAt(w); } float a = max(H - h, 0.), b = max(ph - pH, 0.), f = b / max(a + b, 1e-4); w -= s * (1. - f); h = mix(ph, h, f); gH = h;
  gCav = mix(1., mix(.45, 1., smoothstep(-.05, .80, h)), k); vec2 z = l.xy / max(l.z, .16) * K; float m = 0.; for (int i = 1; i <= RSUN; i++) { float t = float(i) / float(RSUN) * (1. - h) + .02; m = max(m, (hAt(w + z * t) - h - t) * (1.25 - float(i) * .6 / float(RSUN))); } gRel = 1. - smoothstep(.02, .30, m) * k; return w; }
vec3 untone(vec3 c) { const mat3 O = mat3(.64304, .05927, .00596, .31119, .93144, .06393, .04578, .00929, .93012), I = mat3(1.76474, -.14703, -.03634, -.67578, 1.16025, -.16244, -.08896, -.01322, 1.19877); vec3 y = clamp(O * min(pow(c, vec3(2.2)), vec3(.96)), vec3(.0004), vec3(.96)), a = 1. - .983729 * y, b = .0245786 - .432951 * y; return max(I * ((sqrt(b * b + 4. * a * (.0000905 + .238081 * y)) - b) / (2. * a)), vec3(0.)) * .6 / toneMappingExposure; }
vec3 street(vec2 u, float r) { float l = .8 + r * 6.5, s = .004 + r * .10; vec3 c = textureLod(tRef, clamp(u, .001, .999), l).rgb * .30; c += (textureLod(tRef, clamp(u + vec2(0., s), .001, .999), l).rgb + textureLod(tRef, clamp(u - vec2(0., s), .001, .999), l).rgb) * .22; c += (textureLod(tRef, clamp(u + vec2(0., s * 2.2), .001, .999), l + .5).rgb + textureLod(tRef, clamp(u - vec2(0., s * 2.2), .001, .999), l + .5).rgb) * .13; return c; } // wet stone draws lights out into long streaks
#endif
void main() { vec3 V = cameraPosition - vP; float d = length(V); V /= d; vec2 w = vec2(vP.x, -vP.z), q = vP.xz / size + .5; vec3 m = texture2D(mask, q).rgb;
#ifdef RELIEF
  { float k = smoothstep(15., 7., d); gK = smoothstep(.30, .70, m.r); if (k > .01) w = relief(w, vec3(V.x, -V.z, max(V.y, .02)), vec3(sunDir.x, -sunDir.z, sunDir.y), k); }
#endif
  vec2 ua = w * sc.z, ub = w * sc.w;
  vec3 a = texture2D(map, ua).rgb * tA, b = texture2D(map2, ub).rgb * tB; float shd = 0.;
#ifdef HQ
  if (flatA > 0.) { shd = (1. - texture2D(tSun, vec2(q.x * .5, q.y)).r) * flatA; a = mix(a, textureLod(map, ua, 5.5).rgb * tA, shd); }
#endif
  float k = smoothstep(.28, .72, m.r + (a.g - b.g) * .35 + (b.g - .2) * .5 * m.r); vec3 alb = mix(a, b, k) * (.55 + .9 * m.g);
#ifdef HQ
  vec4 n4 = mix(texture2D(bump, ua), texture2D(bump2, ub), k); vec3 n = n4.xyz; n.xy = (n.xy - .5) * mix(nkA * (1. - .6 * shd), 1., k) + .5; n.z = mix(n.z, max(n.z, .85), dryB * k);
#ifdef RELIEF
  float hh = n4.a * 2. - 1., lv = m.b * 1.12, pud = smoothstep(lv + .10, lv - .06, hh) * smoothstep(.03, .10, m.b), wet = clamp(max(wet0 * (.72 + .5 * cn(vP.xz * .23)), smoothstep(.0, .5, m.b)), 0., 1.); // water stands in the joints first, then over the stones
#else
  float pud = smoothstep(.70, .92, m.b), wet = max(smoothstep(.2, .75, m.b), wet0 * .55);
#endif
  
#ifdef RELIEF
  gCav = mix(gCav, 1., shd * (1. - k));
#endif
  vec2 o = (n.xy * 2. - 1.) * (1. - pud * .975); if (pud > .1) o += (vec2(cn(vP.xz * 7. + time * .35), cn(vP.zx * 7. - time * .3)) - .5) * .018 * pud; vec3 N = normalize(vec3(o.x, sqrt(max(.05, 1. - dot(o, o))), -o.y)); float rough = mix(clamp(n.z * (1. - wet * .52), .08, 1.), .04, pud); alb *= mix(1., .62, wet) * mix(1., .80, pud);
#ifdef RELIEF
  float nv = max(dot(N, V), .02), f0 = mix(.035, .024, pud), fr = (f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rough * .8)) * smoothstep(.75, .30, rough) * refK; vec3 c = lit(alb * (1. - fr), N, vec3(0., 1., 0.), V, rough, .04, 0., vec2(q.x * .5, q.y), refK > 0. ? -1. : 0.);
  if (fr > .004) { vec4 r = refM * vec4(vP.x + N.x * .35, 0., vP.z + N.z * .35, 1.); vec2 u = r.xy / r.w; u.x += N.x * .05; u.y += abs(N.z) * .02; c += untone(street(u, rough)) * fr; }
#else
  vec3 c = lit(alb, N, vec3(0., 1., 0.), V, rough, .04, 0., vec2(q.x * .5, q.y), 0.);
#endif
  if (spark > 0. && d < 16.) { vec2 g = vP.xz * 70., i = floor(g); vec4 z = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)), dot(i, vec2(419.2, 371.9)), dot(i, vec2(77.3, 233.1)))) * 43758.5453); vec3 Z = normalize(vec3(z.x - .5, .75, z.y - .5)), H = normalize(V + sunDir); float s = pow(max(dot(Z, H), 0.), 420.) * step(.80, z.z) * smoothstep(.45, .1, length(fract(g) - .5)) * (1. - k) * smoothstep(16., 5., d); c += sunCol * s * 5. * texture2D(tSun, vec2(q.x * .5, q.y)).r; } // grains of snow that catch the sun
#else
  vec3 c = lit(alb, vec3(0., 1., 0.), vec3(0., 1., 0.), V, .8, .04, 0., vec2(q.x * .5, q.y), 0.);
#endif
  gl_FragColor = vec4(haze(c, V, d), 1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;
const DEEP = () => small ? { RSTEP: '8.', RSUN: 3 } : { RSTEP: '15.', RSUN: 5 }; // steps of the relief, down into the joints and towards the sun: on the small dots of a phone nobody sees more than 8 and 3 (tools/bench/relief.js finds the places where it would show most)
const MACRO = { plaster: .47, ashlar: .14, gbrick: .14, sandblock: .24, wood: .06, rock: .6, snow: 0, tile: .07 }, NK = { plaster: .9, tile: 1, cloth: 1, snow: 1.5, trim: 1.1 };
const REL = { gbrick: [.016, 2.4], ashlar: [.024, 3.2], sandblock: [.030, 3.6] }, FREL = { pave: .026, dirt: .012, sand: .020, snow: .012 }; // depth of the relief (m), metres per picture
function shader(R, name, far) {
  const S = R.S[name], k = name.startsWith('trim') ? 'trim' : name, u = T.UniformsUtils.clone(T.UniformsLib.lights); Object.assign(u, U, { map: un(S[0]), bump: un(S[1]), uvK: un(1), mac: un(MACRO[k] ? 1 : 0), macG: un(MACRO[k] || 1), nk: un(NK[k] || 1) });
  const d = {}; if (Q) d.HQ = 1; if (Q && !far) d.DYN = 1; if (far) d.FAR = 1; if (MACRO[k]) d.MACRO = 1; if (Q > 1 && !far && REL[k]) d.RELIEF = 1; Object.assign(d, DEEP()); if (REL[k]) u.rel = un(new T.Vector2(...REL[k])); return new T.ShaderMaterial({ uniforms: u, defines: d, vertexShader: VERT, fragmentShader: FRAG, lights: true, fog: false, name: 'map-' + name });
}
function build(id) { // meshes of a loaded map (made once, kept until another map is played)
  const R = lib[id]; if (!R) return null; const { J, L } = R;
  U.sunDir.value.fromArray(J.sun); U.sunCol.value.setRGB(...J.sunCol); U.ambK.value = J.ambK; U.ambS.value = L.ambS || 1; U.tSun.value = R.sun; U.tAmb.value = R.amb; U.tEnv.value = R.env; U.fogA.value.setRGB(...L.fogA); U.fogB.value.setRGB(...L.fogB); U.fogK.value = L.fogK; U.skyK.value = L.sky; U.gs.value = R.gs; U.ga.value = R.ga; U.gaK.value = J.gaK; U.size.value = J.size;
  if (R.group) return R; const G = new T.Group(); G.name = 'world';
  const add = (g, m, o) => { const x = new T.Mesh(g, m); x.matrixAutoUpdate = false; x.frustumCulled = false; x.renderOrder = o; G.add(x); return x; };
  R.mats = [];
  for (const { g, m } of R.geos) { const M = shader(R, m.mat, m.far); if (m.wd) M.defines.WIND = 1; M.uniforms.uvK.value = m.us; const x = add(g, M, m.far ? 3 : 1); x.position.fromArray(m.lo); x.scale.setScalar(m.sc); x.updateMatrix(); R.mats.push(M); }
  { const fg = new T.PlaneGeometry(J.size, J.size, 8, 8); fg.rotateX(-Math.PI / 2); const n = fg.attributes.position.count; fg.setAttribute('nrm', new T.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 === 1 ? 1 : 0), 4)); fg.setAttribute('tg', new T.BufferAttribute(new Float32Array(n * 4).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 1 : 0), 4)); fg.setAttribute('col', new T.BufferAttribute(new Float32Array(n * 4), 4)); fg.setAttribute('uvA', fg.attributes.uv); fg.setAttribute('lm', fg.attributes.uv);
    const [a, sa, b, sb] = L.floor, u = T.UniformsUtils.clone(T.UniformsLib.lights); Object.assign(u, U, { map: un(R.S[a][0]), bump: un(R.S[a][1]), map2: un(R.S[b][0]), bump2: un(R.S[b][1]), mask: un(R.mask), sc: un(new T.Vector4(sa, sb, 1 / sa, 1 / sb)), tA: un(new T.Color(...L.tintA)), tB: un(new T.Color(...L.tintB)), nkA: un(L.nk || 1), uvK: un(1), rel: un(new T.Vector2(FREL[a], FREL[b])), wet0: un(L.wet || 0), spark: un(L.spark || 0), flatA: un(L.flat || 0), dryB: un(L.dry || 0) }); // flat: ripples of sand and snow lose their strength in the shade, dry: dusty paving mirrors nothing
    const M = new T.ShaderMaterial({ uniforms: u, defines: Object.assign(DEEP(), Q ? Q > 1 ? { HQ: 1, DYN: 1, RELIEF: 1 } : { HQ: 1, DYN: 1 } : {}), vertexShader: VERT, fragmentShader: FFRAG, lights: true, name: 'map-floor' }); R.floor = add(fg, M, 2); R.mats.push(M); }
  { const n = 64, m = 24, p = [], uv = [], ix = [], E = 94 / 180 * Math.PI; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, t = j / m * E; p.push(Math.cos(a) * Math.sin(t) * 420, Math.cos(t) * 420, Math.sin(a) * Math.sin(t) * 420); uv.push(i / n, j / m); if (i < n && j < m) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const M = new T.ShaderMaterial({ uniforms: { map: un(R.sky), k: un(L.sky), fogA: U.fogA, fogB: U.fogB, sunDir: U.sunDir }, side: T.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 vU; varying vec3 vD; void main() { vU = uv; vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: 'uniform sampler2D map; uniform float k; uniform vec3 fogA, fogB, sunDir; varying vec2 vU; varying vec3 vD; void main() { vec3 D = normalize(vD); vec3 c = pow(texture2D(map, vU).rgb, vec3(2.4)) * 6. * k; float s = max(dot(D, sunDir), 0.); c = mix(c, mix(fogA, fogB, s * s * s), .55 * smoothstep(.16, -.02, D.y)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    R.dome = add(g, M, 4); }
  if (J.lamps.length) { const n = J.lamps.length, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(J.lamps.flat(), 3)); const M = new T.ShaderMaterial({ uniforms: { c: un(new T.Color(...L.glow)), px: U.px, time: U.time, wind: U.wind }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: GUST + 'uniform float px; varying float vF; void main() { vec4 p = viewMatrix * vec4(position + gust(position, .19), 1.); vF = clamp((-p.z - 1.) * .4, 0., 1.) * exp(p.z * .012); gl_Position = projectionMatrix * p; gl_PointSize = min(px * 1.9 / -p.z, px * .6); }',
      fragmentShader: 'uniform vec3 c; varying float vF; void main() { float r = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - r); a *= a; gl_FragColor = vec4(c * a * a * (.35 + .65 * a) * vF, 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }); const x = new T.Points(g, M); x.frustumCulled = false; x.renderOrder = 6; G.add(x); R.lampGlow = x; }
  R.group = G; return R;
}
function quality(q) { Q = q; for (const id in lib) { const R = lib[id]; if (!R.mats) continue; R.mats.forEach(M => { if (q) { M.defines.HQ = 1; if (!M.defines.FAR) M.defines.DYN = 1; } else { delete M.defines.HQ; delete M.defines.DYN; } if (q > 1 && M.uniforms.rel && !M.defines.FAR) M.defines.RELIEF = 1; else delete M.defines.RELIEF; M.needsUpdate = true; }); } }

/* ---------- people, rifles and everything that moves take their light from a small grid of the same bake ---------- */
const GRID = `uniform sampler2D gs, ga; uniform float gaK, ambS, size;
vec3 wAt(vec3 vp) { return fix.w > .5 ? fix.xyz : cameraPosition - vp * mat3(viewMatrix); }
float wSun(vec3 p) { vec3 v = texture2D(gs, p.xz / size + .5).rgb; return (p.y < 1. ? mix(v.r, v.g, clamp((p.y - .35) / .65, 0., 1.)) : mix(v.g, mix(v.b, 1., clamp((p.y - 3.) / 4., 0., 1.)), clamp((p.y - 1.) / .7, 0., 1.))) * clouds(p.xz); }
vec3 wAmb(vec3 p) { vec3 a = texture2D(ga, p.xz / size + .5).rgb; a *= a * gaK; return mix(vec3(dot(a, vec3(.34, .46, .20))), a, ambS); } /* as pale as the light on the walls round it, or hands turn violet in the desert's shade */
vec4 grid(vec3 vp) { if (on < .5) return vec4(1.); vec3 p = wAt(vp); return vec4(wAmb(p), wSun(p)); }`;
/* the light of the grid is read once for every corner of a shape (vGr: light from all sides, sun). Large flat things have the define FINE: they read it for every dot */
const VPARS = `#ifndef FINE\nvarying vec4 vGr; uniform float on; uniform vec4 fix;\n${CLOUD}\n${GRID}\n#endif`;
const PARS = `${CLOUD}
${MURK}
uniform float on; uniform vec4 fix, fl; uniform vec3 sky, gnd, flC;
#ifdef FINE
${GRID}
#else
varying vec4 vGr;
#endif`;
function patch(s) {
  Object.assign(s.uniforms, { gs: U.gs, ga: U.ga, gaK: U.gaK, ambS: U.ambS, size: U.size, on: U.on, fix: U.fix, fl: U.fl, flC: U.flC, sky: U.sky, gnd: U.gnd, cloud: U.cloud, tN: U.tN, smP: U.smP, smC: U.smC, smK: U.smK, smQ: U.smQ, smS: U.smS });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VPARS).replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifndef FINE\nvGr = grid(vViewPosition);\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <envmap_common_pars_fragment>', ENVC).replace('#include <cube_uv_reflection_fragment>', '#define textureCubeUV(e, d, r) textureLod(e, d, (r) * 5.)').replace('#include <tonemapping_fragment>', 'if (fix.w > .5) { float q = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (q > .62) gl_FragColor.rgb *= (.62 + (q - .62) * .46) / q; } /* what is in the hands: white paper, ice and enamel keep their drawing in full sun */ if (smP.w > 0. && on > .5 && fix.w < .5) { vec3 q = -vViewPosition * mat3(viewMatrix); float m = length(q); if (length(cameraPosition + q - smP.xyz) < smP.w) gl_FragColor.rgb = murk(gl_FragColor.rgb, q / m, m); }\n#include <tonemapping_fragment>').replace('#include <common>', '#include <common>\n' + PARS).replace('#include <lights_fragment_begin>', '#ifdef FINE\nvec4 vGr = grid(vViewPosition);\n#endif\n' + T.ShaderChunk.lights_fragment_begin.replace(/(getPointLightInfo\( pointLight, geometry, directLight \);[\s\S]*?)RE_Direct\(/, '$1if (directLight.visible) RE_Direct(') /* the lamp at the muzzle is dark most of the time */
    .replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', 'getDirectionalLightInfo( directionalLight, geometry, directLight ); if (on > .5) directLight.color *= vGr.w;')
    .replace(/#if defined\( RE_IndirectSpecular \)/, 'if (on > .5) { vec3 wn = geometry.normal * mat3(viewMatrix); irradiance = (vGr.rgb + (fix.w > .5 ? .05 : 0.)) * max(fix.w, 1.) * PI * mix(gnd, sky, wn.y * .5 + .5); }\n#if defined( RE_IndirectSpecular )'))
    .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance +=', 'if (on < .5) iblIrradiance +=') + `
#if defined( USE_ENVMAP ) && defined( STANDARD )
if (on > .5) { radiance *= clamp(dot(vGr.rgb, vec3(.55)) + .16, .16, 1.15) * max(fix.w, 1.); }
#endif
if (fl.w > 0. && fix.w < .5) { vec3 k = fl.xyz - (cameraPosition - vViewPosition * mat3(viewMatrix)); float q = dot(k, k); reflectedLight.directDiffuse += material.diffuseColor * flC * (fl.w * max(dot(geometry.normal * mat3(viewMatrix), k) / sqrt(q), 0.) / (.6 + q * .35)); }`);
}
/* the smoke round the camera for plain materials of three.js as well (the red rim of the enemies), or they would shine through it */
function veil(s, fade) { // fade: something see-through (the shade under a body) that grows thinner instead of taking the colour of the smoke
  Object.assign(s.uniforms, { cloud: U.cloud, tN: U.tN, smP: U.smP, smC: U.smC, smK: U.smK, smQ: U.smQ, smS: U.smS, smE: U.smE }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVw;').replace(/\}\s*$/, 'vVw = mvPosition.xyz; }');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vVw; uniform vec3 smE;\n${CLOUD}\n${MURK.replace(/cameraPosition/g, 'smE')}`).replace('#include <tonemapping_fragment>', 'if (smP.w > 0.) { vec3 q = vVw * mat3(viewMatrix); float m = length(q); if (length(smE + q - smP.xyz) < smP.w) ' + (fade ? 'gl_FragColor.a *= 1. - mist(q / m, m);' : 'gl_FragColor.rgb = murk(gl_FragColor.rgb, q / m, m);') + ' }\n#include <tonemapping_fragment>'); // smE: three.js does not tell plain materials where the camera is
}
T.MeshStandardMaterial.prototype.onBeforeCompile = patch;
/* What shines in metal: three.js keeps the blurred surroundings in one flat picture and needs some 280 steps for every dot to find its way in it. Here the very same blur is laid on a cube, rougher from size to size (size = roughness * 5), and is found with one look. */
const ENVC = `#ifdef USE_ENVMAP\nuniform float envMapIntensity, flipEnvMap; uniform samplerCube envMap;\n#endif`;
function cubed(renderer, pm) { // pm: from PMREMGenerator; given back afterwards
  const n = 128, h = pm.texture.image.height, mx = Math.log2(h) - 2, c = new T.WebGLCubeRenderTarget(n, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.ShaderMaterial({ uniforms: { envMap: un(pm.texture), r: un(0), f: un(0) }, defines: { ENVMAP_TYPE_CUBE_UV: 1, CUBEUV_TEXEL_WIDTH: (1 / (3 * Math.max(2 ** mx, 112))).toFixed(12), CUBEUV_TEXEL_HEIGHT: (1 / h).toFixed(12), CUBEUV_MAX_MIP: mx.toFixed(1) }, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: '#include <common>\nuniform sampler2D envMap; uniform float r; uniform int f; varying vec2 v;\n#include <cube_uv_reflection_fragment>\nvoid main() { vec3 d = f == 0 ? vec3(1., -v.y, -v.x) : f == 1 ? vec3(-1., -v.y, v.x) : f == 2 ? vec3(v.x, 1., v.y) : f == 3 ? vec3(v.x, -1., -v.y) : f == 4 ? vec3(v.x, -v.y, 1.) : vec3(-v.x, -v.y, -1.); gl_FragColor = vec4(textureCubeUV(envMap, normalize(d), r).rgb, 1.); }' }), q = new T.Mesh(g, m), sc = new T.Scene(), cam = new T.Camera(), was = renderer.getRenderTarget(); q.frustumCulled = false; sc.add(q);
  for (let k = 0; n >> k; k++) for (let f = 0; f < 6; f++) { c.viewport.set(0, 0, n >> k, n >> k); m.uniforms.r.value = Math.min(1, k / 5); m.uniforms.f.value = f; renderer.setRenderTarget(c, f, k); c.texture.generateMipmaps = false; renderer.render(sc, cam); }
  renderer.setRenderTarget(was); g.dispose(); m.dispose(); pm.dispose(); c.texture.mapping = T.CubeUVReflectionMapping; return c;
}
/* light, petals, wisps: see-through cards with two sides. three.js draws such things twice (back, then front) and builds two programs for each; without depth of their own once is enough and looks the same */
{ const set = T.Material.prototype.setValues; T.Material.prototype.setValues = function (v) { set.call(this, v); if (v && v.transparent && v.side === T.DoubleSide && v.depthWrite === false && v.forceSinglePass === undefined) this.forceSinglePass = true; }; }
/* reflections for metal in the player's hands: a small blurred copy of this map's sky over its ground */
const envs = {};
function env(renderer, id) {
  const R = lib[id]; if (!R) return null; if (envs[id]) return envs[id].texture; const pm = new T.PMREMGenerator(renderer);
  const m = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { map: un(R.sky), k: un(R.L.sky), g: un(new T.Color(...R.L.fogA).multiplyScalar(.42)) }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; uniform vec3 g; varying vec3 vD; void main() { vec3 D = normalize(vD); float a = atan(D.z, D.x) * .15915494; vec3 c = pow(textureLod(map, vec2(a, acos(clamp(D.y, -1., 1.)) / 1.640609), 2.).rgb, vec3(2.4)) * 6. * k; gl_FragColor = vec4(mix(g, min(c, vec3(5.)), smoothstep(-.03, .05, D.y)), 1.); }' })), sc = new T.Scene(); sc.add(m);
  envs[id] = cubed(renderer, pm.fromScene(sc, .02, .1, 50)); pm.dispose(); m.geometry.dispose(); m.material.dispose(); return envs[id].texture; // the tool that makes it keeps 6 MB for itself
}
/* give back the graphics memory of the maps that are not being played (their files stay loaded) */
function keep(id) { for (const k in envs) if (k !== id) { envs[k].dispose(); delete envs[k]; } const on = lib[id] ? lib[id].S : {}; for (const k in lib) if (k !== id && lib[k].group) { const R = lib[k]; [R.sun, R.amb, R.sky, R.env, R.mask, R.gs, R.ga].forEach(t => t.dispose()); R.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); R.mats.forEach(m => m.dispose()); if (R.group.parent) R.group.parent.remove(R.group); R.group = R.mats = null; for (const n in R.S) if (!on[n]) R.S[n].forEach(t => t.dispose()); } }
const away = id => textures(id).some(t => t.userData.pic && t.userData.pic.need); // some of its pictures were given back meanwhile
const lost = () => { for (const k in envs) delete envs[k]; }; // the graphics chip forgot everything
const textures = id => { const R = lib[id]; return R ? [R.sun, R.amb, R.sky, R.env, R.mask, R.gs, R.ga].concat(...Object.values(R.S)) : []; };
const FLOOR = { pave: 'stone', dirt: 'dirt', snow: 'snow', sand: 'sand' }; // what lies under a foot on open ground
const floorAt = (id, x, z) => { const R = lib[id]; if (!R || !R.under) return 'stone'; const i = Math.min(127, Math.max(0, (x / R.J.size + .5) * 128 | 0)), j = Math.min(127, Math.max(0, (z / R.J.size + .5) * 128 | 0)); return FLOOR[R.L.floor[R.under[j * 128 + i] > 127 ? 2 : 0]]; };
return { COMMON, GUST, veil, cubed, SMOG: CLOUD + '\n' + MURK, texture, floorAt, land: id => lib[id] && lib[id].land || null, U, load, build, quality, patch, lib, LOOK, env, keep, lost, away, textures, set small(v) { small = v; }, get small() { return small; }, get Q() { return Q; }, set aniso(v) { aniso = v; }, ready: id => !!lib[id] };
})();
