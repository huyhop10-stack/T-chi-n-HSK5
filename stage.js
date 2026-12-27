/* Everything that puts the pictures on screen: renderer, cameras, lights, loading and warming up the graphics chip, and a
   picture sharpness that follows the speed of the machine. No game rules here. */
window.STAGE = (() => {
const T = window.THREE, W = window.WORLD, U = W.U, V3 = T.Vector3, canvas = document.getElementById('c'), LOCAL = /^(localhost|127\.)/.test(location.hostname);
const PHONE = matchMedia('(pointer: coarse)').matches; W.small = PHONE || (navigator.deviceMemory || 8) <= 4; // phones, and computers with little memory: big pictures at half size
/* A browser whose graphics are switched off: say so instead of a lobby where nothing answers */
function noGL() { const d = document.createElement('div'); d.className = 'ov on'; d.id = 'noGL'; d.innerHTML = '<div class="card"><h3>CHƯA MỞ ĐƯỢC ĐỒ HỌA 3D</h3><p>Trình duyệt này đang tắt đồ họa 3D (WebGL) nên game chưa chạy được.</p><p>' + (PHONE ? 'Hãy đóng hẳn trang rồi mở lại. Nếu vẫn vậy, hãy khởi động lại điện thoại.' : 'Trong Chrome hoặc Edge: mở <b>Cài đặt</b>, vào mục <b>Hệ thống</b>, bật <b>tăng tốc đồ họa</b> (graphics acceleration), rồi mở lại trình duyệt. Nếu vẫn vậy, hãy cập nhật trình điều khiển của card màn hình.') + '</p><div class="row"><button class="btn">TẢI LẠI</button></div></div>'; d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d); }
const plainPage = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }, renderer = (() => { try { return new T.WebGLRenderer(Object.assign({ canvas, context: canvas.getContext('webgl2', plainPage) || undefined }, plainPage)); } catch (e) { noGL(); throw e; } })(); // the page only gets the finished picture, and nothing shines through it; edges are smoothed in a buffer of our own, see below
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

/* The map shaders look for a moving shadow only where somebody stands between the ground and the sun: U.cst = these places in the shadow picture (middle, half size).
   Whoever is drawn into the shadow picture is on the list by itself; more than eight share the last place. */
const seen = new Set(), cc = new V3(), ca = new V3(), cb = new T.Vector4(); let casting = false, clean = false, ownNow = false; const direct = renderer.renderBufferDirect;
renderer.renderBufferDirect = function (cam, sc, g, m, o, gr) { if (casting) seen.add(o); return direct.call(renderer, cam, sc, g, m, o, gr); };
function casters() {
  const map = renderer.shadowMap, was = map.render; map.render = function (lights, sc, cam) {
    if (lights.length && map.enabled && (map.autoUpdate || map.needsUpdate)) {
      if (ownNow) { own.g.visible = true; own.skins.forEach(k => k.update()); } seen.clear(); casting = true; try { was.call(map, lights, sc, cam); } finally { casting = false; if (ownNow) own.g.visible = false; } /* the player's own body is only in this picture */
      const L = U.cst.value, M = sun.shadow.matrix, pad = 3 / U.shN.value; let n = 0; for (const skin of [true, false]) for (const o of seen) { if (!!o.isSkinnedMesh !== skin) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; cc.copy(b.center).applyMatrix4(o.matrixWorld); const r = (skin ? Math.max(2.2, b.radius) : b.radius) * o.matrixWorld.getMaxScaleOnAxis() / (2 * SH) + pad; ca.copy(cc).applyMatrix4(M); cb.set(ca.x, ca.y, r, r); let in1 = false; for (let i = 0; i < n && !in1; i++) in1 = Math.abs(ca.x - L[i].x) + r <= L[i].z && Math.abs(ca.y - L[i].y) + r <= L[i].w; if (in1) continue; /* a rifle in somebody's hands */
        if (n < L.length) L[n++].copy(cb); else { const l = L[L.length - 1], x0 = Math.min(l.x - l.z, cb.x - r), x1 = Math.max(l.x + l.z, cb.x + r), y0 = Math.min(l.y - l.w, cb.y - r), y1 = Math.max(l.y + l.w, cb.y + r); l.set((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2); } }
      U.cstN.value = n;
    }
    if (clean) { clean = false; renderer.clear(); } // only now: whoever wipes the picture before the shadows are drawn makes a phone store it empty and fetch it again
  };
}
casters();
const wipe = () => { clean = true; }; // the next scene starts on an empty picture

/* ---- the picture before it goes to the page ----
   Every scene is drawn into a buffer with four samples a dot; settle() makes one of them, post.js works on that and paints the page. The page itself used to have the four samples: then the finished picture had to be copied out of it and painted over it, and a phone
   carried some 200 MB for every single frame between chip and memory. Now it is stored once and read once.
   For three.js this buffer is the screen: setRenderTarget(null) leads here, the same colours and the same programs. */
/* The bones of a body travel to the chip as a small picture. three.js sends them with every render(): in the port twice for one frame, for the mirror in the street and for the scene itself. The second time the chip is already working with them, so a phone breaks off what it is
   drawing, stores the whole picture and fetches it back, some 70 MB each time. Nobody moves in between, once is enough. And all of them go before anything is drawn (bones): older iPhones break off at every one that comes later. */
let shot = 0; { const up = T.Skeleton.prototype.update; T.Skeleton.prototype.update = function () { if (this.shot === shot) return; this.shot = shot; up.call(this); }; }
let buf = null; const setTarget = renderer.setRenderTarget.bind(renderer); renderer.setRenderTarget = (t, f, m) => { if (casting) { const gl = renderer.getContext(); if (renderer.getRenderTarget() === sun.shadow.map && t !== sun.shadow.map) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); } /* how deep things lie in the shadow picture is never read again: a phone need not store it */ setTarget(t || buf && buf.scr || null, f, m); }; const page = () => setTarget(null);
function buffer(w, h, samples = 4) {
  const gl = renderer.getContext(); if (gl.isContextLost()) return; if (buf && buf.w === w && buf.h === h && buf.want === samples) return; const o = { linear: 1, w, h, want: samples, many: 0 }, opt = { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; if (buf) drop();
  const as = t => { t.isXRRenderTarget = true; t.texture.encoding = T.sRGBEncoding; return t; }, n = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES) || 0); while (n > 1 && gl.getError()) ;
  if (n > 1) { o.out = new T.WebGLRenderTarget(w, h, opt); setTarget(o.out); const to = renderer.properties.get(o.out).__webglFramebuffer, st = renderer.state; o.f = gl.createFramebuffer(); o.c = gl.createRenderbuffer(); o.d = gl.createRenderbuffer(); o.to = to;
    gl.bindRenderbuffer(gl.RENDERBUFFER, o.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, o.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    st.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.d); let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) { gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); o.many = n; settle(o); ok = !gl.getError(); } if (ok) { o.scr = as(new T.WebGLRenderTarget(w, h, opt)); renderer.setRenderTargetFramebuffer(o.scr, o.f); o.pic = o.out.texture; } else { o.many = 0; st.bindFramebuffer(gl.FRAMEBUFFER, null); [o.c, o.d].forEach(x => gl.deleteRenderbuffer(x)); gl.deleteFramebuffer(o.f); o.out.dispose(); o.f = o.out = null; } }
  if (!o.many) { o.scr = as(new T.WebGLRenderTarget(w, h, Object.assign({}, opt, { depthBuffer: true }))); o.pic = o.scr.texture; } // a chip that cannot do it: plain edges, everything else as usual
  buf = o; renderer.setRenderTarget(null);
}
function drop() { const gl = renderer.getContext(), o = buf; buf = null; setTarget(null); if (o.f) { gl.deleteFramebuffer(o.f); gl.deleteRenderbuffer(o.c); gl.deleteRenderbuffer(o.d); o.out.dispose(); } else o.scr.dispose(); }
function settle(o) { // the samples of every dot become one; nothing else of the buffer is needed again, and a phone is told so
  if (!o.many) return; const gl = renderer.getContext(), st = renderer.state; st.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o.f); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, o.to); st.setScissorTest(false);
  gl.blitFramebuffer(0, 0, o.w, o.h, 0, 0, o.w, o.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
}

/* ---- size of the picture ---- */
const cap = Math.max(1, Math.min(2, devicePixelRatio || 1)), LV = [.7, .85, 1, 1.15, 1.3, 1.5, 1.75].filter(x => x < cap - .04 && (!PHONE || x >= 1)).concat(cap); // drawn pixels per screen pixel; a phone never gets less than one, it looks like fog there
let lv = 0, mode = 'auto', Q = 1, wantLow = false, fps = 60, saved = {}, save = null; const nearest = r => LV.reduce((b, x, i) => Math.abs(x - r) < Math.abs(LV[b] - r) ? i : b, 0);
const views = []; // called after every change of size
let hand = 55; function resize() { const w = Math.max(1, VIEW.w), h = Math.max(1, VIEW.h); renderer.setPixelRatio(LV[lv]); renderer.setSize(w, h, false); buffer(canvas.width, canvas.height); camera.aspect = vmCam.aspect = w / h; vmCam.fov = hand = w < h ? 70 : 55; if (w < h) vmCam.setViewOffset(w, h, w * .06, -h * .11, w, h); else vmCam.clearViewOffset(); camera.updateProjectionMatrix(); /* upright phone: the rifle smaller and lower, or it would hide half the view */ vmCam.updateProjectionMatrix(); lens(camera.fov); views.forEach(f => f()); }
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
  const o = jobs[id]; if (o && !o.bad) { // a map that was played before: another one took its place on the chip meanwhile, so its pictures come back now, behind the loading sheet, and not one after the other in the first seconds of the round
    if (o.ok && idle() && W.away(id) && (o.again || 0) < 3) { o.again = (o.again || 0) + 1; o.ok = false; o.p = .94; o.end = free = free.then(() => warm(id, o)).catch(() => {}).then(() => { if (!W.away(id)) o.again = 0; o.p = 1; o.ok = true; onReady(id); }); } return o;
  }
  if (idle()) W.keep(id); /* the pictures of the map before go first: two maps at once are 100 MB more than one */ const j = jobs[id] = { p: 0, ok: false, bad: false }, G = gear.load(), all = 1 + 1 + PEOPLE.IDS.length + G.length; let a = 0, b = 0; const up = () => { j.p = Math.min(.97, a * .74 + b / all * .2); };
  const soft = p => p.then(() => { b++; up(); }, () => {}); // the game also works without these
  j.end = (async () => {
    const extra = Promise.all([soft(ARMS.load()), window.LIFE && soft(LIFE.load()), ...PEOPLE.IDS.map(i => soft(PEOPLE.load(i))), ...G.map(soft)]);
    try { await W.load(id, x => { a = x; up(); }); } catch (e) { j.bad = true; return; }
    await Promise.race([extra, nap(8000)]); /* a file that hangs may not hold up the match: whoever comes late comes in at the next round */ await (free = free.then(() => warm(id, j)).catch(e => { if (LOCAL) console.error(e); })); j.p = 1; j.ok = true; onReady(id);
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
  settle(buf); POST.run(id, camera, dir, sun.color, true, buf.pic); renderer.setRenderTarget(null); await nap(4);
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
  if (R) { W.keep(def.id); plant(def.id); group.add(R.group); renderer.toneMappingExposure = R.L.expo; dir.fromArray(R.J.sun).normalize(); [sun, vmSun].forEach(l => l.color.setRGB(...R.J.sunCol)); shine(def.id); scene.background = null; }
  else { renderer.toneMappingExposure = .9; dir.set(-.5, .75, .35).normalize(); [sun, vmSun].forEach(l => l.color.set(def.pal.sun)); vmScene.environment = studio(); scene.background = new T.Color(def.pal.sky[2]); }
  vmSun.position.copy(dir); return !!R;
}
/* what shines in the rifle is made from the picture of the sky. Should that be away (another map took its place, or the chip lost everything), the light of the studio stands in until it is back */
async function shine(id) { const R = W.lib[id], u = R.sky.userData.pic; if (u && u.need) { vmScene.environment = studio(); await PICS.back(R.sky); if (shown !== id || W.lib[id] !== R || u.need) return; } vmScene.environment = W.env(renderer, id); }
/* light of a photo studio, for the armoury and as a stand-in */
let stu = null; function studio() {
  if (stu) return stu; const s = new T.Scene(), box = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color(0x1b2430); box(0xffffff, 9, 6, 3, 0, 6, -1); box(0xbfe8ff, 5, 2, 6, -6, 1, -2); box(0xffc9a0, 4, 2, 6, 6, 1, 1); box(0xffffff, 3, 8, 1.2, 0, 1.5, 7); box(0x2a3440, 1, 14, 14, 0, -5, 0); const p = new T.PMREMGenerator(renderer), on = U.on.value; stu = W.cubed(renderer, p.fromScene(s, .03)).texture; p.dispose(); U.on.value = on; return stu;
}
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); // phones may take the graphics memory back while the game is in the background; the pictures are sent again afterwards
canvas.addEventListener('webglcontextrestored', () => {
  const plain = !shown || vmScene.environment === stu; stu = null; counted = false; casters(); buf = null; buffer(canvas.width, canvas.height); W.lost(); vmScene.environment = studio(); views.forEach(f => f()); if (plain) return;
  for (const t of [W.lib[shown].sky, ...gear.tex()]) { t.dispose(); PICS.back(t); } /* what is nearest comes back first */ shine(shown); });
/* the wet ground mirrors the street: the same scene once more, seen from below, at half size */
let mir = null; const mcam = new T.PerspectiveCamera(), msz = new T.Vector2(), mrot = new T.Matrix4(), look = new V3(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
const pl = new T.Plane(), cp = new T.Vector4(), cq = new T.Vector4(); function cut() { // nothing below the ground may hide the view from down there: the near edge of the picture is laid along the ground
  pl.set(look.set(0, 1, 0), .01).applyMatrix4(mcam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = mcam.projectionMatrix.elements; cq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(cq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
}
function mirror(eye = camera) {
  const L = W.LOOK[shown]; if (Q < 2 || !L || !L.wet) { U.refK.value = 0; if (mir && Q < 2) { mir.dispose(); mir = null; U.tRef.value = null; } return; } renderer.getDrawingBufferSize(msz); const w = Math.max(2, msz.x / 2 | 0), h = Math.max(2, msz.y / 2 | 0);
  if (!mir || mir.width !== w || mir.height !== h) { if (mir) mir.dispose(); mir = new T.WebGLRenderTarget(w, h, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }); mir.isXRRenderTarget = true; mir.texture.encoding = T.sRGBEncoding; U.tRef.value = mir.texture; } // told to be a screen, so the very same shaders are used
  eye.updateMatrixWorld(); mcam.position.set(eye.position.x, -eye.position.y, eye.position.z); mrot.extractRotation(eye.matrixWorld); look.set(0, 0, -1).applyMatrix4(mrot).add(eye.position); look.y = -look.y; mcam.up.set(0, 1, 0).applyMatrix4(mrot); mcam.up.y = -mcam.up.y; mcam.lookAt(look); mcam.up.negate(); mcam.lookAt(look); mcam.near = eye.near; mcam.far = eye.far; mcam.updateMatrixWorld(); mcam.projectionMatrix.copy(eye.projectionMatrix); mcam.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
  U.refM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); cut(); const R = W.lib[shown], hide = [R.floor, window.LIFE && LIFE.flat].concat(window.FX && FX.flat ? FX.flat() : []).filter(Boolean), was = hide.map(o => o.visible), au = renderer.shadowMap.autoUpdate; hide.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; U.refK.value = 0; const tr = U.tRef.value; U.tRef.value = null;
  U.lite.value = 1; renderer.setRenderTarget(mir); renderer.clear(); renderer.render(scene, mcam); U.lite.value = 0; renderer.setRenderTarget(null); U.tRef.value = tr; renderer.shadowMap.autoUpdate = au; hide.forEach((o, i) => { o.visible = was[i]; }); U.refK.value = 1;
}
/* the player's own body: only its shadow and its image in the wet ground are ever seen */
let own = null; function setOwn(g) { if (own) { own.g.removeFromParent(); own.skins.forEach(k => k.dispose()); } own = null; if (!g) return; const skins = []; g.traverse(o => { if (o.isMesh) o.frustumCulled = false; if (o.isSkinnedMesh) skins.push(o.skeleton); }); own = { g, skins }; scene.add(g); }
const bones = sc => { sc.updateMatrixWorld(); sc.matrixWorldAutoUpdate = false; sc.traverseVisible(o => { if (!o.isSkinnedMesh) return; const k = o.skeleton; if (!k.boneTexture) k.computeBoneTexture(); k.update(); renderer.initTexture(k.boneTexture); }); }; // the places of all things are worked out once as well, not again for the mirror
/* three.js files a shadow shader under the number of lights in the picture before. Before the very first one that is none: the rehearsal would build shaders nobody asks for again, and the right ones would follow at the first kill. So the lights are counted once beforehand. */
let counted = false; const count = () => { counted = true; scene.traverse = () => {}; try { renderer.compile(scene, camera); } finally { delete scene.traverse; } };
function draw(two) { // two: also the player's own hands and rifle, on top
  if (renderer.getContext().isContextLost()) return; if (!counted) count(); follow(camera.position.x - Math.sin(camera.rotation.y) * 12, camera.position.z - Math.cos(camera.rotation.y) * 12); bones(scene); if (two) bones(vmScene);
  const t = performance.now() / 1000 % 3600, C = W.LOOK[shown] && W.LOOK[shown].cloud; U.time.value = t; if (C && Q) U.cloud.value.set(t * C[0], t * C[1], C[2], 0); else U.cloud.value.z = 0; mirror();
  wipe(); U.fix.value.set(0, 0, 0, 0); lens(camera.fov); const mine = !!own && own.g.visible; if (mine) own.g.visible = false; ownNow = mine; renderer.render(scene, camera); ownNow = false; if (mine) own.g.visible = true;
  if (two) { renderer.clearDepth(); U.fix.value.set(camera.position.x, camera.position.y - .2, camera.position.z, two); renderer.render(vmScene, vmCam); U.fix.value.set(0, 0, 0, 0); }
  finish(); scene.matrixWorldAutoUpdate = vmScene.matrixWorldAutoUpdate = true;
}
if (window.POST) POST.init(renderer, PHONE, page); const finish = (id = shown, eye = camera) => { shot++; settle(buf); POST.run(id, eye, dir, sun.color, false, buf.pic); renderer.setRenderTarget(null); }; // glow, rays, colours, and onto the page: post.js
addEventListener('resize', resize); lv = nearest(Math.min(cap, 1.5)); resize();
return { renderer, scene, camera, vmScene, vmCam, PHONE, sun, follow, resize, views, lens, setup, pace, beat, hush, calm, prepare, dress, studio, draw, finish, wipe, mirror, setOwn, get buf() { return buf; }, get own() { return own; }, get Q() { return Q; }, get fps() { return fps; }, get hand() { return hand; }, get ratio() { return LV[lv]; }, get shown() { return shown; }, set idle(f) { idle = f; }, set more(f) { more = f; }, set gear(f) { gear = f; }, get idle() { return idle; }, arm, set onReady(f) { onReady = f; }, ready: id => !!(jobs[id] && jobs[id].ok), jobs };
})();
