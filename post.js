/* The last touch on every picture (v15): light that spills over from lanterns, neon and fire, rays of the low sun, a colour mood for
   each map, a little sharpening and a darker rim. The finished picture is copied from the screen, worked on in small sizes and drawn
   back, so nothing else had to change. Switched off with the light graphics setting. */
window.POST = (() => {
const T = window.THREE, un = v => ({ value: v }), V2 = T.Vector2, V3 = T.Vector3;
const VS = 'varying vec2 v; void main() { v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const mat = (f, u) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v; ' + f, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false });
const N = 6; // sizes of the glow: 1/2 .. 1/64
/* what spills over: bright things, coloured ones (lanterns, neon, fire) more than white ones (snow, plaster) */
const pick = mat(`uniform sampler2D t; uniform vec2 px, th; vec4 s(vec2 o) { vec3 c = texture2D(t, v + o * px).rgb; float a = max(c.r, max(c.g, c.b)), b = min(c.r, min(c.g, c.b)), k = smoothstep(th.x, 1., a); c = c * c * k * mix(th.y, 1., smoothstep(.12, .55, (a - b) / max(a, .01))); return vec4(c, 1.) / (1. + dot(c, vec3(.33))); }
void main() { vec4 c = s(vec2(0.)) * 2. + s(vec2(-1.)) + s(vec2(1.)) + s(vec2(-1., 1.)) + s(vec2(1., -1.)); gl_FragColor = vec4(c.rgb / c.a, 1.); }`, { t: un(null), px: un(new V2()), th: un(new V2(.8, .35)) });
const down = mat(`uniform sampler2D t; uniform vec2 px; vec3 s(float x, float y) { return texture2D(t, v + vec2(x, y) * px).rgb; }
void main() { vec3 a = s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.), b = s(-2., -2.) + s(2., -2.) + s(-2., 2.) + s(2., 2.), c = s(0., -2.) + s(0., 2.) + s(-2., 0.) + s(2., 0.); gl_FragColor = vec4(a * .125 + b * .03125 + c * .0625 + s(0., 0.) * .125, 1.); }`, { t: un(null), px: un(new V2()) });
const up = mat(`uniform sampler2D t, o; uniform vec2 px; uniform float k; vec3 s(float x, float y) { return texture2D(t, v + vec2(x, y) * px).rgb; }
void main() { vec3 c = s(0., 0.) * 4. + (s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.)) * 2. + s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.); gl_FragColor = vec4(c / 16. * k + texture2D(o, v).rgb, 1.); }`, { t: un(null), o: un(null), px: un(new V2()), k: un(1) });
/* rays: the bright sky round the sun, smeared away from it */
const sky = mat(`uniform sampler2D t; uniform vec2 sun; uniform float asp; void main() { vec3 c = texture2D(t, v).rgb; float l = dot(c, vec3(.3, .5, .2)), r = length((v - sun) * vec2(asp, 1.)); gl_FragColor = vec4(c * c * smoothstep(.55, .95, l) * smoothstep(.85, .05, r), 1.); }`, { t: un(null), sun: un(new V2()), asp: un(1.7) });
const ray = mat(`uniform sampler2D t; uniform vec2 sun; uniform float l, off; void main() { vec2 d = (sun - v) * l / 12.; vec2 p = v + d * off; vec3 c = vec3(0.); float w = 0., k = 1.; for (int i = 0; i < 12; i++) { c += texture2D(t, clamp(p, .002, .998)).rgb * k; w += k; k *= .93; p += d; } gl_FragColor = vec4(c / w, 1.); }`, { t: un(null), sun: un(new V2()), l: un(.6), off: un(0) });
const last = mat(`uniform sampler2D t, b, r; uniform vec2 px; uniform float kB, kR, sat, con, vig, time, shp, asp; uniform vec3 sh, hi, sunC;
float h(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() { vec3 c = texture2D(t, v).rgb, n = texture2D(t, v + vec2(0., px.y)).rgb, s = texture2D(t, v - vec2(0., px.y)).rgb, e = texture2D(t, v + vec2(px.x, 0.)).rgb, w = texture2D(t, v - vec2(px.x, 0.)).rgb;
  vec3 lo = min(c, min(min(n, s), min(e, w))), hg = max(c, max(max(n, s), max(e, w))); vec3 a = sqrt(clamp(min(lo, 1. - hg) / max(hg, .001), 0., 1.)) * shp; c = clamp((c - (n + s + e + w) * a * .2) / (1. - a * .8), 0., 1.);
  c = c * c; vec3 g = texture2D(b, v).rgb * kB; c += g * (1. - c * .55); c += texture2D(r, v).rgb * sunC * kR; c = sqrt(c);
  float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, sat); c *= mix(sh, hi, smoothstep(.05, .85, l)); c = mix(c, c * c * (3. - 2. * c), con);
  vec2 q = (v - .5) * vec2(mix(1., asp, .35), 1.); c *= 1. - vig * smoothstep(.18, 1.05, dot(q, q) * 2.6); c += (h(gl_FragCoord.xy + time) - .5) * .011; gl_FragColor = vec4(c, 1.); }`,
  { t: un(null), b: un(null), r: un(null), px: un(new V2()), kB: un(.5), kR: un(0), sat: un(1), con: un(0), vig: un(.2), time: un(0), shp: un(.5), asp: un(1.7), sh: un(new V3(1, 1, 1)), hi: un(new V3(1, 1, 1)), sunC: un(new V3(1, 1, 1)) });
/* moods. th: from which brightness on things glow, white: how much of that for white things; glow, rays: strength; sat, con: colour and contrast; sh, hi: tint of dark and bright parts; vig: darker rim */
const MOOD = {
  cang: { th: .70, white: .30, glow: .62, rays: .55, sat: 1.10, con: .20, vig: .30, sh: [.93, .97, 1.08], hi: [1.04, 1.0, .955] },
  tuyet: { th: .86, white: .10, glow: .42, rays: .34, sat: 1.10, con: .22, vig: .20, sh: [.93, .985, 1.09], hi: [1.015, 1.0, .985] },
  sa: { th: .84, white: .16, glow: .45, rays: .50, sat: 1.06, con: .18, vig: .22, sh: [1.02, .99, .985], hi: [1.03, 1.0, .955] },
  '': { th: .72, white: .30, glow: .55, rays: 0, sat: 1.06, con: .14, vig: .28, sh: [.95, .985, 1.05], hi: [1.02, 1.0, .98] },
};
let R = null, on = true, w = 0, h = 0, pic = null, sizes = [], rays = [], phone = false; const tri = new T.Mesh(new T.BufferGeometry(), null), sc = new T.Scene(), cam = new T.Camera(), sz = new V2(), zero = new V2(), sp = new V3(), fw = new V3();
tri.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.frustumCulled = false; sc.add(tri); sc.matrixAutoUpdate = false;
function init(renderer, small) { R = renderer; phone = small; }
function free() { if (pic) pic.dispose(); sizes.concat(rays).forEach(t => t.dispose()); pic = null; sizes = []; rays = []; w = h = 0; }
function fit() {
  R.getDrawingBufferSize(sz); if (sz.x === w && sz.y === h && pic) return; free(); w = sz.x; h = sz.y; pic = new T.FramebufferTexture(w, h, T.RGBAFormat); pic.minFilter = pic.magFilter = T.LinearFilter; pic.generateMipmaps = false;
  const type = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType, rt = (a, b) => new T.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), k = phone && w > 1400 ? 3 : 2;
  for (let i = 0; i < N; i++) sizes.push(rt(w / (k << i), h / (k << i))); rays = [rt(w / 6, h / 6), rt(w / 6, h / 6)]; last.uniforms.px.value.set(1 / w, 1 / h); last.uniforms.asp.value = sky.uniforms.asp.value = w / h;
}
const pass = (m, to) => { tri.material = m; R.setRenderTarget(to); R.render(sc, cam); };
/* id: the map on show ('' = a studio), eye: the camera, sun: way to the sun, col: its colour */
function run(id, eye, sun, col, all) { // all: draw every step once, whether it is needed or not, so that the graphics chip knows them
  if (!on || !R) return; fit(); const M = MOOD[id] || MOOD[''], L = last.uniforms; R.state.activeTexture(R.getContext().TEXTURE0); R.copyFramebufferToTexture(zero, pic); /* three.js copies into whatever hangs on the unit used last: make sure it is ours */ const sm = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  pick.uniforms.t.value = pic; pick.uniforms.px.value.set(1 / w, 1 / h); pick.uniforms.th.value.set(M.th, M.white); pass(pick, sizes[0]);
  for (let i = 1; i < N; i++) { const a = sizes[i - 1]; down.uniforms.t.value = a.texture; down.uniforms.px.value.set(1 / a.width, 1 / a.height); pass(down, sizes[i]); }
  // back up: every size takes the wider glow below it along; two chains of targets are not needed, the sum goes into the next smaller's place
  let from = sizes[N - 1]; for (let i = N - 2; i >= 0; i--) { const to = back(i); up.uniforms.t.value = from.texture; up.uniforms.o.value = sizes[i].texture; up.uniforms.px.value.set(1 / from.width, 1 / from.height); up.uniforms.k.value = .92; pass(up, to); from = to; } L.b.value = from.texture;
  let k = 0; if (M.rays && sun && eye) { eye.getWorldDirection(fw); const f = fw.dot(sun); if (f > .05) { sp.copy(eye.position).addScaledVector(sun, 100).project(eye); const x = sp.x * .5 + .5, y = sp.y * .5 + .5, o = Math.max(Math.abs(x - .5), Math.abs(y - .5)); k = M.rays * Math.max(0, Math.min(1, (1.25 - o) / .6)) * Math.min(1, f * 2);
    if (k > .01) { sky.uniforms.t.value = pic; sky.uniforms.sun.value.set(x, y); pass(sky, rays[0]); ray.uniforms.sun.value.set(x, y); ray.uniforms.t.value = rays[0].texture; ray.uniforms.l.value = .30; pass(ray, rays[1]); ray.uniforms.t.value = rays[1].texture; ray.uniforms.l.value = .85; pass(ray, rays[0]); } } }
  if (all) { sky.uniforms.t.value = pic; pass(sky, rays[0]); ray.uniforms.t.value = rays[0].texture; pass(ray, rays[1]); }
  L.t.value = pic; L.r.value = rays[0].texture; L.kR.value = k > .01 ? k : 0; L.kB.value = M.glow / N * 2.2; L.sat.value = M.sat; L.con.value = M.con; L.vig.value = M.vig; L.sh.value.fromArray(M.sh); L.hi.value.fromArray(M.hi); if (col) L.sunC.value.set(col.r, col.g, col.b).multiplyScalar(1 / Math.max(col.r, col.g, col.b, .01)); L.time.value = (L.time.value + 7.31) % 97; L.shp.value = phone ? .35 : .5; pass(last, null); R.shadowMap.autoUpdate = sm;
}
let backs = []; const back = i => { const s = sizes[i]; if (!backs[i] || backs[i].width !== s.width || backs[i].height !== s.height) { if (backs[i]) backs[i].dispose(); backs[i] = s.clone(); } return backs[i]; };
return { init, run, free, MOOD, get on() { return on; }, set on(v) { on = v; if (!v) { free(); backs.forEach(b => b && b.dispose()); backs = []; } }, get info() { return { w, h, n: sizes.length }; } };
})();
