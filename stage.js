/* Everything that puts the pictures on screen: renderer, cameras, lights, loading and warming up the graphics chip, and a
   picture sharpness that follows the speed of the machine. No game rules here. */
window.STAGE = (() => {
const T = window.THREE, W = window.WORLD, U = W.U, V3 = T.Vector3, canvas = document.getElementById('c'), LOCAL = /^(localhost|127\.)/.test(location.hostname);
const PHONE = matchMedia('(pointer: coarse)').matches; W.small = PHONE || (navigator.deviceMemory || 8) <= 4; // phones, and computers with little memory: big pictures at half size
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.debug.checkShaderErrors = LOCAL; // asking for errors makes the browser wait for every shader
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = PHONE ? T.PCFShadowMap : T.PCFSoftShadowMap; W.aniso = Math.min(PHONE ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 1, .05, 900), vmScene = new T.Scene(), vmCam = new T.PerspectiveCamera(55, 1, .01, 10); vmScene.add(vmCam);
// one sun and one sky light in each scene; in a finished map the sky light comes from the map's own light grid instead
const hemi = new T.HemisphereLight(0xdfe8ff, 0x9a8770, .8), sun = new T.DirectionalLight(0xfff1dd, 1), vmHemi = new T.HemisphereLight(0xdfe8ff, 0x8a7a66, .8), vmSun = new T.DirectionalLight(0xfff1dd, 1), dir = new V3(-.5, .75, .35).normalize(), SH = 20;
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 120 });
scene.add(hemi, sun, sun.target); vmScene.add(vmHemi, vmSun);
const sx = new V3(), sy = new V3(), tg = new V3();
function follow(x, z) { // the shadow window goes where the player looks, in whole shadow pixels so edges do not crawl
  const t = SH * 2 / U.shN.value; tg.set(x, 0, z); sx.set(0, 1, 0).cross(dir).normalize(); sy.crossVectors(dir, sx); const a = Math.round(tg.dot(sx) / t) * t, b = Math.round(tg.dot(sy) / t) * t, c = tg.dot(dir);
  sun.target.position.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, b).addScaledVector(dir, c); sun.position.copy(sun.target.position).addScaledVector(dir, 60);
}

/* ---- size of the picture ---- */
const cap = Math.max(1, Math.min(2, devicePixelRatio || 1)), LV = [.7, .85, 1, 1.15, 1.3, 1.5, 1.75].filter(x => x < cap - .04 && (!PHONE || x >= 1)).concat(cap); // drawn pixels per screen pixel; a phone never gets less than one, it looks like fog there
let lv = 0, mode = 'auto', Q = 1, wantLow = false, fps = 60, saved = {}, save = null; const nearest = r => LV.reduce((b, x, i) => Math.abs(x - r) < Math.abs(LV[b] - r) ? i : b, 0);
const views = []; // called after every change of size
let hand = 55; function resize() { const w = Math.max(1, VIEW.w), h = Math.max(1, VIEW.h); renderer.setPixelRatio(LV[lv]); renderer.setSize(w, h, false); camera.aspect = vmCam.aspect = w / h; vmCam.fov = hand = w < h ? 70 : 55; if (w < h) vmCam.setViewOffset(w, h, w * .06, -h * .11, w, h); else vmCam.clearViewOffset(); camera.updateProjectionMatrix(); /* upright phone: the rifle smaller and lower, or it would hide half the view */ vmCam.updateProjectionMatrix(); lens(camera.fov); views.forEach(f => f()); }
function lens(fov) { U.px.value = canvas.height / 2 / Math.tan(fov * Math.PI / 360); }
function level(i) { i = Math.max(0, Math.min(LV.length - 1, i)); if (i === lv) return; lv = i; resize(); }
const keep = () => { if (saved.r === LV[lv]) return; saved.r = LV[lv]; if (save) save(saved); }; // what suits this machine, for the next visit
function quality(q) { lean = false; if (window.POST) POST.on = !!q; if (q === Q) return; Q = q; W.quality(q); if (window.LIFE) { if (!q) LIFE.clear(); else if (shown && W.lib[shown]) plant(shown); } renderer.shadowMap.enabled = sun.castShadow = !!q; const n = q > 1 ? 2048 : 1024; if (U.shN.value !== n) { U.shN.value = n; sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } if (window.FX) FX.hq = !!q; }
function setup(m, old, cb) { // m: auto, high or low; old: what suited this machine last time
  mode = m; save = cb; saved = Object.assign({}, old); if (saved.v !== 16) { saved.v = 16; delete saved.q; delete saved.r; } if (saved.q != null && Date.now() - (saved.t || 0) > 4e7) delete saved.q; /* another day, another try */ wantLow = false; quality(m === 'low' ? 0 : m === 'high' ? 2 : saved.q != null ? saved.q : full()); const usual = Math.min(cap, 1.5), start = m === 'high' ? cap : m === 'low' ? Math.min(cap, 1.15) : Math.max(saved.r || usual, Math.min(usual, 1)); lv = nearest(start); fresh(); resize();
}
/* Automatic sharpness. Every second and a half the frame times are averaged, without the longest and shortest (single hitches do not count).
   Slow twice in a row: one try with clearly fewer pixels. If that helps, stay there and feel the way up again; if it does not, the sharpness comes back at once
   and lighter looks are asked for at the next round. A step up is always tried again after a while, so one bad moment can never spoil the picture for the rest of the evening.
   Some screens show 30 pictures a second whatever we draw (iPhone on battery saver, pages inside other pages): the menu, which costs nothing, tells which (beat),
   or a match in which every single frame takes the same 33 ms. There 30 counts as good. */
let F = [], sum = 0, slow = 0, good = 0, hold = 6, test = null, up = null, quiet = 0, long = 0, beatMs = 16.7, same = 0, B = [], maybe = false, quick = 0, fine = 0, rise = 120, wantUp = false, hard = false; const TRY = 6;
function fresh() { F = []; sum = slow = good = same = 0; hold = TRY; test = up = null; }
function hush(t) { quiet = Math.max(quiet, t); } // game.js: the next t seconds say nothing about this machine (start of a round, finishing move)
function beat(dt) { if (dt > .2) return; B.push(dt); if (B.length < 45) return; B.sort((a, b) => a - b); beatMs = B[22] * 1000; B = []; }
function pace(dt) {
  if (dt > .2 && ++long < 6) { F = []; sum = 0; return; } if (dt <= .2) long = 0; F.push(dt); sum += dt; if (quiet > 0) { quiet -= dt; F = []; sum = 0; return; } if (sum < 1.5) return;
  F.sort((a, b) => a - b); const i0 = F.length * .08 | 0, i1 = Math.max(i0 + 1, F.length * .92 | 0), ms = F.slice(i0, i1).reduce((a, b) => a + b, 0) / (i1 - i0) * 1000, t = sum, F0 = F[i0], even = F0 > .030 && F[i1 - 1] < .0365; fps = 1000 / ms; F = []; sum = 0; if (mode !== 'auto') return;
  quick = F0 < .022 ? 40 : quick - 1; if (even && (PHONE || quick < 0)) { if (++same > 3) { beatMs = 33.3; wantLow = maybe = false; if (test) { level(test.from); test = null; return; } } } else { same = 0; if (ms < 25) beatMs = Math.min(beatMs, 16.7); } const bad = ms > Math.max(19.5, Math.min(34, beatMs) * 1.17);
  if (test) { // did fewer pixels help?
    if (bad && !test.n) { test.n = 1; test.a = ms; return; } const { from, ms: was } = test, now = test.n ? (test.a + ms) / 2 : ms; test = null; slow = good = 0; if (bad && now > was * .86) { level(from); if (Q && ms > 26) wantLow = maybe = true; slow = -20; return; } hold = Math.min(240, hold * 2); if (Q > 1 && LV[lv] < .99) { wantLow = hard = true; maybe = false; } if (bad) slow = 1; else keep(); return;
  }
  if (bad) {
    good = fine = 0; wantUp = false; if (++slow < 2) return; slow = 0;
    if (up !== null) { level(up); up = null; hold = Math.min(240, hold * 2); return; } // that was one step too many
    if (lv > 0) { test = { from: lv, ms }; level(lv - 2); } else if (ms > 26 && Q) wantLow = maybe = true;
  } else { slow = Math.min(slow, 0); good += t; if (maybe && good > 5) wantLow = maybe = false; /* it was only a bad moment */ if (LV[lv] >= Math.min(cap, 1.5) && Q < full() && !hard) { fine += t; if (fine > rise) wantUp = true; } if (up !== null && good > 4) { up = null; keep(); } if (good > hold && lv + 1 < LV.length) { good = 0; up = lv; level(lv + 1); } }
}
const full = () => W.small ? 1 : 2; // the looks this kind of machine starts with
let lean = false; // a phone in the middle of a match: every other look means some thirty new programs for the graphics chip, seconds of waiting and more memory than an iPhone may have left. So it only drops what can be dropped at once; the lighter looks come with the next visit
function calm() { if (PHONE) { wantUp = false; if (!wantLow || lean) return false; wantLow = maybe = false; lean = true; saved.q = Math.max(0, Q - 1); saved.t = Date.now(); if (save) save(saved); if (window.POST) POST.on = false; if (window.LIFE) LIFE.clear(); fresh(); level(nearest(1.15)); return false; }
  if (wantUp && !wantLow) { wantUp = false; fine = 0; rise = 1e9; saved.q = Q + 1; fresh(); if (save) save(saved); quality(saved.q); return true; } if (!wantLow) return false; wantLow = maybe = false; fine = 0; saved.q = Math.max(0, Q - 1); saved.t = Date.now(); fresh(); level(nearest(Math.min(cap, saved.q ? 1.15 : 1))); if (save) save(saved); quality(saved.q); return true; } // the big change waits for the start of a round

/* ---- loading ---- */
const jobs = {}, nap = ms => new Promise(r => setTimeout(r, ms)); let free = Promise.resolve(), onReady = () => {};
const only = (sc, list) => ({ isScene: true, environment: sc.environment, fog: null, traverseVisible: f => sc.traverseVisible(o => { if (o.isLight) f(o); }), traverse: f => list.forEach(o => o.traverse(f)) }); // just these objects under the scene's lights
function prepare(id) { // everything a match on this map needs. { p: 0..1, ok: ready, end: promise that always resolves }
  if (jobs[id] && !jobs[id].bad) return jobs[id]; const j = jobs[id] = { p: 0, ok: false, bad: false }, G = gear.load(), all = 1 + 1 + PEOPLE.IDS.length + G.length; let a = 0, b = 0; const up = () => { j.p = Math.min(.97, a * .74 + b / all * .2); };
  const soft = p => p.then(() => { b++; up(); }, () => {}); // the game also works without these
  j.end = (async () => {
    const extra = Promise.all([soft(ARMS.load()), window.LIFE && soft(LIFE.load()), ...PEOPLE.IDS.map(i => soft(PEOPLE.load(i))), ...G.map(soft)]);
    try { await W.load(id, x => { a = x; up(); }); } catch (e) { j.bad = true; return; }
    await extra; await (free = free.then(() => warm(id, j)).catch(e => { if (LOCAL) console.error(e); })); j.p = 1; j.ok = true; onReady(id);
  })(); return j;
}
let gear = { load: () => [], tex: () => [] }; // from game.js: the chosen hands and close-combat weapon, and their pictures
let more = () => [[], []]; // from game.js: one of each thing it puts in the big scene and in the hands' scene
let idle = () => true; // false while a match is running: then nothing heavy is done in the background
PICS.sink = t => { if (idle() && !renderer.getContext().isContextLost()) renderer.initTexture(t); };
async function warm(id, j) { // hand the pictures to the graphics chip one by one, so the first seconds of a match do not stutter
  if (!idle()) return; W.keep(id); let k = 0; const list = W.textures(id).concat(...PEOPLE.IDS.filter(PEOPLE.ready).map(i => { const L = PEOPLE.lib[i]; return [L.map, L.nor, L.hair]; })); list.push(...gear.tex(), ...(window.LIFE ? LIFE.tex() : []));
  for (const t of list) { if (!idle()) return; await PICS.back(t); if (!idle()) return; renderer.initTexture(t); j.p = .94 + .03 * ++k / list.length; await nap(4); }
  const R = W.build(id); plant(id); for (const m of R.group.children) { if (!idle()) return; renderer.compile(only(scene, [m]), camera); await nap(4); }
  if (window.POST) POST.run(id, camera, dir, sun.color, true); await nap(4);
  const c = PEOPLE.make(PEOPLE.IDS.find(PEOPLE.ready), {}), [big, hands] = more(); for (const o of [c].concat(big).filter(Boolean)) { renderer.compile(only(scene, [o]), camera); await nap(4); }
  vmScene.environment = W.env(renderer, id); for (const o of hands) { if (!idle()) return; renderer.compile(only(vmScene, [o]), vmCam); await nap(4); }
  for (const o of FX.samples()) { renderer.compile(only(scene, [o]), camera); await nap(4); }
}
async function arm(list, tex, big = []) { // a weapon chosen after all that: get it ready too
  if (!idle()) return; for (const t of tex) { await PICS.back(t); if (!idle()) return; renderer.initTexture(t); await nap(4); } if (!vmScene.environment) vmScene.environment = studio(); for (const o of list) { if (!idle()) return; renderer.compile(only(vmScene, [o]), vmCam); await nap(4); }
  for (const o of big) { if (!idle()) return; renderer.compile(only(scene, [o]), camera); await nap(4); }
}
/* ---- put a map on show; false while its files are not there yet ---- */
const plant = id => { if (lean) return; const d = window.HC && HC.MAPS.find(m => m.id === id), R = W.lib[id]; if (window.LIFE && d && R && R.group) LIFE.set(d, R.group); }; // trees, birds, petals: life.js
var shown = '';
function dress(def, group) {
  const R = W.ready(def.id) ? W.build(def.id) : null; U.on.value = R ? 1 : 0; shown = R ? def.id : '';
  if (R) { W.keep(def.id); plant(def.id); group.add(R.group); renderer.toneMappingExposure = R.L.expo; dir.fromArray(R.J.sun).normalize(); [sun, vmSun].forEach(l => l.color.setRGB(...R.J.sunCol)); vmScene.environment = W.env(renderer, def.id); scene.background = null; }
  else { renderer.toneMappingExposure = .9; dir.set(-.5, .75, .35).normalize(); [sun, vmSun].forEach(l => l.color.set(def.pal.sun)); vmScene.environment = studio(); scene.background = new T.Color(def.pal.sky[2]); }
  vmSun.position.copy(dir); return !!R;
}
/* light of a photo studio, for the armoury and as a stand-in */
let stu = null; function studio() {
  if (stu) return stu; const s = new T.Scene(), box = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color(0x1b2430); box(0xffffff, 9, 6, 3, 0, 6, -1); box(0xbfe8ff, 5, 2, 6, -6, 1, -2); box(0xffc9a0, 4, 2, 6, 6, 1, 1); box(0xffffff, 3, 8, 1.2, 0, 1.5, 7); box(0x2a3440, 1, 14, 14, 0, -5, 0); const p = new T.PMREMGenerator(renderer), on = U.on.value; stu = p.fromScene(s, .03).texture; p.dispose(); U.on.value = on; return stu;
}
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); // phones may take the graphics memory back while the game is in the background; the pictures are sent again afterwards
canvas.addEventListener('webglcontextrestored', () => { stu = null; W.lost(); if (shown) vmScene.environment = W.env(renderer, shown); views.forEach(f => f()); });
/* the wet ground mirrors the street: the same scene once more, seen from below, at half size */
let mir = null; const mcam = new T.PerspectiveCamera(), msz = new T.Vector2(), mrot = new T.Matrix4(), look = new V3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const pl = new T.Plane(), cp = new T.Vector4(), cq = new T.Vector4(); function cut() { // nothing below the ground may hide the view from down there: the near edge of the picture is laid along the ground
  pl.set(look.set(0, 1, 0), .01).applyMatrix4(mcam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = mcam.projectionMatrix.elements; cq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(cq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
}
function mirror(eye = camera) {
  const L = W.LOOK[shown]; if (Q < 2 || !L || !L.wet) { U.refK.value = 0; if (mir && Q < 2) { mir.dispose(); mir = null; U.tRef.value = null; } return; } renderer.getDrawingBufferSize(msz); const w = Math.max(2, msz.x >> 1), h = Math.max(2, msz.y >> 1);
  if (!mir || mir.width !== w || mir.height !== h) { if (mir) mir.dispose(); mir = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); mir.isXRRenderTarget = true; mir.texture.encoding = T.sRGBEncoding; U.tRef.value = mir.texture; } // told to be a screen, so the very same shaders are used
  eye.updateMatrixWorld(); mcam.position.set(eye.position.x, -eye.position.y, eye.position.z); mrot.extractRotation(eye.matrixWorld); look.set(0, 0, -1).applyMatrix4(mrot).add(eye.position); look.y = -look.y; mcam.up.set(0, 1, 0).applyMatrix4(mrot); mcam.up.y = -mcam.up.y; mcam.lookAt(look); mcam.up.negate(); mcam.lookAt(look); mcam.near = eye.near; mcam.far = eye.far; mcam.updateMatrixWorld(); mcam.projectionMatrix.copy(eye.projectionMatrix); mcam.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
  U.refM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); cut(); const R = W.lib[shown], hide = [R.floor, window.LIFE && LIFE.flat].concat(window.FX && FX.flat ? FX.flat() : []).filter(Boolean), was = hide.map(o => o.visible), au = renderer.shadowMap.autoUpdate; hide.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; U.refK.value = 0; const tr = U.tRef.value; U.tRef.value = null;
  ownShow(true); renderer.setRenderTarget(mir); renderer.clear(); renderer.render(scene, mcam); renderer.setRenderTarget(null); ownShow(false); U.tRef.value = tr; renderer.shadowMap.autoUpdate = au; hide.forEach((o, i) => { o.visible = was[i]; }); U.refK.value = 1;
}
/* the player's own body: only its shadow and its image in the wet ground are ever seen */
let own = null; const ownShow = v => { if (own) for (const m of own.mats) m.colorWrite = m.depthWrite = v; };
function setOwn(g) { if (own) own.g.removeFromParent(); own = null; if (!g) return; const mats = [], c = m => { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; mats.push(k); return k; }; g.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(c) : c(o.material); o.frustumCulled = false; } }); own = { g, mats }; scene.add(g); ownShow(false); }
function draw(two) { // two: also the player's own hands and rifle, on top
  const t = performance.now() / 1000 % 3600, C = W.LOOK[shown] && W.LOOK[shown].cloud; U.time.value = t; if (C && Q) U.cloud.value.set(t * C[0], t * C[1], C[2], 0); else U.cloud.value.z = 0; mirror();
  renderer.clear(); U.fix.value.set(0, 0, 0, 0); lens(camera.fov); follow(camera.position.x - Math.sin(camera.rotation.y) * 12, camera.position.z - Math.cos(camera.rotation.y) * 12); renderer.render(scene, camera);
  if (two) { renderer.clearDepth(); U.fix.value.set(camera.position.x, camera.position.y - .2, camera.position.z, two); renderer.render(vmScene, vmCam); U.fix.value.set(0, 0, 0, 0); }
  finish();
}
if (window.POST) POST.init(renderer, PHONE); const finish = (id = shown, eye = camera) => { if (window.POST) POST.run(id, eye, dir, sun.color); }; // glow, rays, colours: post.js
addEventListener('resize', resize); lv = nearest(Math.min(cap, 1.5)); resize();
return { renderer, scene, camera, vmScene, vmCam, PHONE, sun, follow, resize, views, lens, setup, pace, beat, hush, calm, prepare, dress, studio, draw, finish, mirror, setOwn, get own() { return own; }, get Q() { return Q; }, get fps() { return fps; }, get hand() { return hand; }, get ratio() { return LV[lv]; }, get shown() { return shown; }, set idle(f) { idle = f; }, set more(f) { more = f; }, set gear(f) { gear = f; }, get idle() { return idle; }, arm, set onReady(f) { onReady = f; }, ready: id => !!(jobs[id] && jobs[id].ok), jobs };
})();
