// Từ Chiến HSK5 — tactical FPS where every gunfight is an HSK5 vocab question.
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('hsk5fps-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('hsk5fps-' + k, JSON.stringify(v)); } catch (e) {} }
};
const KB_DEF = { fire: 'Mouse0', ads: 'Mouse2', gun: 'Digit1', knife: 'Digit3', fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', walk: 'ShiftLeft', crouch: 'KeyZ', jump: 'Space', reload: 'KeyR', inspect: 'KeyY', ab1: 'KeyQ', ab2: 'KeyE', ab3: 'KeyC', ult: 'KeyX', a1: 'Digit1', a2: 'Digit2', a3: 'Digit3', a4: 'Digit4' };
const XH_DEF = { c: '#2de1c2', ol: 1, olO: 0.5, olT: 1, dot: 0, dotT: 2, dotO: 1, in: [1, 6, 2, 3, 1], out: [0, 2, 2, 10, 0.35], mv: 1, fe: 1 };
const S = Object.assign({ sens: .4, adsSens: 1, vol: 0.7, diff: 1, lessons: [...Array(18).keys()], first: 7, speak: true }, store.get('set', {}));
S.kb = Object.assign({}, KB_DEF, S.kb || {});
S.xh = Object.assign(JSON.parse(JSON.stringify(XH_DEF)), S.xh || {});
const K = a => !!keys[S.kb[a]];
const ANS = ['a1', 'a2', 'a3', 'a4'];
const actOf = (k, duelCtx) => Object.keys(S.kb).find(a => S.kb[a] === k && ANS.includes(a) === !!duelCtx);
// Sensitivity uses Valorant's scale: 0.07 degrees per mouse count × sens (before v4 it was 0.126°, so the same number felt ~1.8× faster).
if (!S.sensV) { S.sensV = 2; if (S.sens >= 1) S.sens = .4; } // numbers now mean the same as in Valorant; an untouched old default becomes 0.4
S.tsens = S.tsens || 1;
// phone support and the online match (null in solo)
let TOUCH = matchMedia('(pointer: coarse)').matches, ON = null; const TM = { x: 0, y: 0, m: 0 };
const locked = () => TOUCH ? !document.getElementById('pause').classList.contains('on') : document.pointerLockElement === canvas;
const saveS = () => store.set('set', S);
let MISS = store.get('miss', {});

/* ---------------- words & questions ---------------- */
let W = [], LESSONS = [], PYD = {}, CH = {}, RO = [];
const VPY = {};
const normPy = p => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v').toLowerCase().replace(/[^a-z]/g, '');
fetch('words.json').then(r => r.json()).then(d => {
  const bare = s => s.replace(/[()（）]/g, ''); // the word list writes 屋(子); the player reads 屋子
  W = d.W.map(a => ({ w: bare(a[0]), p: bare(a[1]), m: a[2], l: a[3], s: a[4], sv: a[5], f: a[6], pos: posOf(a[2]), mw: /lượng/.test((KIND_OF.exec(a[2]) || [''])[0]), gl: glosses(a[2]), one: !!a[4] && a[4].split(a[6]).length === 2 })); // one: the sentence can lose this word without showing it a second time
  for (const a of d.W) if (MISS[a[0]] && bare(a[0]) !== a[0]) { MISS[bare(a[0])] = MISS[a[0]]; delete MISS[a[0]]; }
  LESSONS = d.L; PYD = d.PY; CH = d.C;
  RO = d.RO.map(r => ({ zh: r[0], vi: r[1], l: r[2], ch: r[3], p: r[4], ok: [r[3], ...(r[5] || []).map(o => o.map(i => r[3][i]))].map(a => a.join('')) })); // ok: every order that is right Chinese
  for (const w of W) { const k = normPy(w.p); (VPY[k] = VPY[k] || []).push(w.w); }
  $('loadMsg').textContent = W.length + ' từ sẵn sàng'; $('loadMsg').classList.add('ok');
  buildMenu();
}).catch(() => { $('loadMsg').textContent = 'Không tải được từ vựng. Hãy tải lại trang.'; });
const KIND_OF = /^((?:[^\s.;,\/()]{1,6}\.\s*[\/,]\s*)*[^\s.;,\/()]{1,6}\.)\s*/; // "đgt./tt. làm ồn; ồn ào": what kind of word it is, then the meaning
function posOf(m) { const x = KIND_OF.exec(m); return x ? x[1].split('.')[0] : ''; }
const meaning = m => m.replace(KIND_OF, '').trim() || m;
// as an answer to choose from: without the explanations in brackets, or the longest answer is always the right one
const short = w => { let s = meaning(w.m), t; while ((t = s.replace(/\s*\([^()]*\)/g, '')) !== s) s = t; return (w.pos === 'lượng' ? '(lượng từ) ' : '') + (s.replace(/^[\s;,]+|[\s;,]+$/g, '').replace(/\s+([;,])/g, '$1') || meaning(w.m)); };
const glosses = m => meaning(m).toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,\/]/).map(s => s.trim()).filter(Boolean), KIN = ['立刻 立即 赶紧 连忙 迅速 便', '唉 哎', '以 从而 因而', '达到 实现', '忽视 轻视', '推广 宣传', '始终 依然', '高档 豪华', '时刻 瞬间', '感受 体会', '古代 近代 现代', '精神 决心', '组 群', '根 支', '挡 拦 阻止 阻碍', '如今 目前 现代', '确认 确定', '持续 连续', '试验 实验', '差异 差距', '强烈 激烈', '形势 状态', '接待 招待', '糟糕 烂', '悄悄 暗暗', '事实 现实', '样式 形式 形状 方式 模式', '理论 道理', '显示 表明 反映 表现', '成就 成果 果实', '说不定 或许 似乎 仿佛 似的', '忽然 居然', '采取 采用 运用 应用', '平常 通常 日常', '规则 规律', '描写 形容 叙述', '夜 半夜', '士兵 军队', '不得了 格外 极其 不行 相当', '伤害 危害', '显得 似乎', '食物 粮食', '兄弟 舅舅', '形成 组成 造成 产生', '独特 突出'].map(s => s.split(' ')), alike = (a, b) => a.gl.some(g => b.gl.includes(g)) || KIN.some(k => k.includes(a.w) && k.includes(b.w)); // two words that mean the same (or nearly: KIN) never stand in one question
let recent = [];
// two players fighting each other share the room creator's lessons and answer time
const duelSet = () => ON && ON.mode === 'duel' && ON.g && Array.isArray(ON.g.ls) ? ON.g : null;
const lessonsNow = () => (duelSet() || { ls: S.lessons }).ls;
const timeNow = () => { const g = duelSet(); return g ? Math.max(.5, Math.min(2, +g.df || 1)) : S.diff; };
function poolW() { const L = lessonsNow(), p = W.filter(w => L.includes(w.l)); return p.length >= 8 ? p : W; }
function pickWord(needSent) {
  const fit = w => !needSent || w.one; let p = poolW().filter(w => !recent.includes(w.w) && fit(w));
  if (!p.length) p = poolW().filter(fit); if (!p.length) p = W.filter(fit);
  let tot = 0; const ws = p.map(w => (tot += 1 + 3 * (MISS[w.w] || 0)));
  const r = Math.random() * tot; const w = p[ws.findIndex(x => x >= r)] || p[0];
  recent.push(w.w); if (recent.length > 40) recent.shift();
  return w;
}
function distract(w, n, key) {
  const long = x => x.w.length > 3, unit = x => key === 'm' ? x.pos === 'lượng' : x.mw, fair = x => long(x) === long(w) && unit(x) === unit(w), pool = poolW().filter(fair), seen = new Set([w[key]]), out = []; // an idiom among idioms, a measure word among measure words, or the look of it gives it away
  for (const src of [shuffle(pool.filter(x => x.pos === w.pos || unit(w))), shuffle(pool.slice()), shuffle(W.filter(fair)), shuffle(W.slice())])
    for (const x of src) { if (out.length >= n) break; if (!seen.has(x[key]) && x.w !== w.w && !alike(x, w) && !out.some(y => alike(x, y))) { seen.add(x[key]); out.push(x); } }
  return out;
}
// tier: easy (headshot) · mid (body shot / spotted face to face) · hard (shot from behind)
const TIER = {
  easy: { label: 'HEADSHOT', cls: 'amb', kinds: ['m', 'h'] },
  mid: { label: 'ĐỐI ĐẦU', cls: 'mid', kinds: ['f', 'f', 'h2'] },
  hard: { label: 'BỊ ĐÁNH LÉN', cls: '', kinds: ['type', 'type', 'match', 'order'] }
};
// four choices: k = m (its meaning) · h (find the word) · f (fill the blank); list = the four words in the order shown
function quizOf(k, w, list) {
  const q = k === 'm' ? { prompt: 'Nghĩa của từ này là gì?', big: w.w } : k === 'h' ? { prompt: 'Từ nào có nghĩa là:', big: meaning(w.m), bigVi: true } : { prompt: 'Điền từ thích hợp vào chỗ trống', big: w.s.replace(w.f, '＿＿＿'), sent: true, vi: w.sv }; // without the translation two words may fit
  q.opts = list.map(x => k === 'm' ? { t: short(x), zh: false, ok: x === w } : { t: k === 'f' && x === w ? w.f : x.w, zh: true, ok: x === w });
  return Object.assign(q, { kind: 'mcq', w, k, list });
}
// a four-choice question as a few numbers for the other device, and back (null if it does not fit our word list)
const packQ = q => [q.k, q.tier === 'easy' ? 1 : 0, W.indexOf(q.w), q.list.map(x => W.indexOf(x)), r2(q.time)];
function unpackQ(a) {
  const [k, easy, i, list, time] = Array.isArray(a) ? a : [], w = W[i], ws = (Array.isArray(list) ? list : []).map(j => W[j]);
  if (!['m', 'h', 'f'].includes(k) || !w || ws.length !== 4 || !ws.every(Boolean) || !ws.includes(w) || (k === 'f' && !w.s)) return null;
  recent.push(w.w); if (recent.length > 40) recent.shift();
  return Object.assign(quizOf(k, w, ws), { tier: easy ? 'easy' : 'mid', time: Math.max(5, Math.min(40, num(time))) });
}
function makeQ(tier) {
  let kind = pick(TIER[tier].kinds);
  if (kind === 'order' && !roPool().length) kind = 'type';
  let q;
  if (kind === 'match') {
    const ws = []; while (ws.length < 4) { const w = pickWord(false); if (!ws.some(x => x.w === w.w || alike(x, w))) ws.push(w); }
    q = { kind, prompt: 'Nối từ với nghĩa đúng (bấm từ bên trái rồi bấm nghĩa bên phải)', left: ws.map((w, i) => ({ t: w.w, i })), right: shuffle(ws.map((w, i) => ({ t: short(w), i }))), done: [], sel: -1, w: ws[0], ws, time: 22 };
  } else if (kind === 'order') {
    const r = pick(roPool());
    q = { kind, prompt: 'Sắp xếp các cụm thành câu đúng', ro: r, chunks: shuffle(r.ch.map((t, i) => ({ t, i }))), got: [], vi: r.vi, w: null, time: 16 + r.ch.length * 2.5 };
    q.w = W.find(w => r.zh.includes(w.w) && lessonsNow().includes(w.l)) || W.find(w => r.zh.includes(w.w)) || W[0];
  } else if (kind === 'type') {
    const w = pickWord(true);
    q = { kind, prompt: 'Gõ pinyin của từ còn thiếu, chọn chữ Hán rồi ' + (TOUCH ? 'bấm Bắn' : 'nhấn Enter'), big: w.s.replace(w.f, '＿＿＿'), vi: w.sv, hint: meaning(w.m), w, comp: '', time: 26 };
  } else {
    const k = kind === 'h2' ? 'h' : kind;
    const w = pickWord(k === 'f');
    q = quizOf(k, w, shuffle([w, ...distract(w, 3, k === 'm' ? 'm' : 'w')]));
    q.time = tier === 'easy' ? 12 : k === 'f' ? 13 : 10;
  }
  q.tier = tier; q.time *= timeNow();
  return q;
}
function roPool() { const L = lessonsNow(), p = RO.filter(r => L.includes(r.l) && r.ch.length >= 3 && r.ch.length <= 7); return p.length ? p : RO; }
// pinyin → hanzi candidates (vocab first, then dictionary, then single characters)
function imeCands(s) {
  s = s.toLowerCase().replace(/[^a-z]/g, ''); if (!s) return [];
  const out = [], add = x => { if (x && !out.includes(x)) out.push(x); };
  (PYD[s] || '').split(',').forEach(add);
  (VPY[s] || []).forEach(add);
  (CH[s] || '').split('').slice(0, TOUCH ? 24 : 12).forEach(add);
  if (out.length < 9) for (const k in VPY) { if (out.length >= 9) break; if (k.startsWith(s)) VPY[k].forEach(add); }
  if (out.length < 9) for (const k in PYD) { if (out.length >= 9) break; if (k.startsWith(s) && k.length <= s.length + 6) PYD[k].split(',').forEach(add); }
  return out.slice(0, TOUCH ? 24 : 9); // a phone has no number keys, there the row can be pushed along
}

/* ---------------- audio (all synthesized) ---------------- */
let AC, master, nbuf, crumb = () => {}; // crumb: see BBOX
let verb = null;
/* an iPhone calls the sound 'interrupted' after a call, a locked screen or another app, and does not always start it again by itself */
function wakeSound() { if (AC && AC.state !== 'running' && AC.state !== 'closed' && !($('pause').classList.contains('on') && FIN && !ON)) { const r = AC.resume(); if (r && r.catch) r.catch(() => {}); } }
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if (!AC && state !== 'menu') audioInit(); else wakeSound(); }, true); // a page that was loaded again goes straight into the match, nobody has pressed a button there yet
document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeSound(); });
function audioInit() {
  if (AC) { wakeSound(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = S.vol;
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
    master.connect(comp); comp.connect(AC.destination);
    // short hall for kill-sound tails
    const len = AC.sampleRate * 2.2 | 0, ir = AC.createBuffer(2, len, AC.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb = AC.createConvolver(); verb.buffer = ir; const vg = AC.createGain(); vg.gain.value = .55; verb.connect(vg); vg.connect(master);
    nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
SHOTS.out = () => AC && [AC, master]; // the recorded sounds of the rifle skins (shots.js); SFX below steps in where they are missing
function noise(dur, o = {}) {
  if (!AC) return; const t = AC.currentTime + (o.delay || 0);
  const s = AC.createBufferSource(); s.buffer = nbuf; s.playbackRate.value = o.rate || 1;
  const f = AC.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.f || 1000; f.Q.value = o.q || 1;
  if (o.fEnd) f.frequency.exponentialRampToValueAtTime(o.fEnd, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.4, t + (o.a || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(o.dest || master); if (o.wet && verb) g.connect(verb); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function tone(freq, dur, o = {}) {
  if (!AC) return; const t = AC.currentTime + (o.delay || 0);
  const s = AC.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(freq, t);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.2, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(g); g.connect(o.dest || master); if (o.wet && verb) g.connect(verb); s.start(t); s.stop(t + dur + 0.05);
}
const SFX = {
  shot(d = 0) { noise(0.22, { type: 'lowpass', f: 3500, fEnd: 400, g: 0.7, delay: d }); tone(140, 0.12, { type: 'triangle', to: 50, g: 0.6, delay: d }); noise(0.05, { f: 5000, q: 0.5, g: 0.35, delay: d }); },
  enemyShot(d = 0) { noise(0.25, { type: 'lowpass', f: 2000, fEnd: 300, g: 0.5, delay: d }); tone(100, 0.15, { type: 'square', to: 45, g: 0.25, delay: d }); },
  burst() { for (let i = 0; i < 3; i++) this.shot(i * 0.09); },
  step(m, k = 1) { // what the foot stands on: stone, wood, snow, sand, dirt, sack, tile
    if (m === 'wood') { noise(.09, { f: rnd(150, 210), q: 3.5, g: .42 * k }); noise(.05, { f: rnd(620, 820), q: 3, g: .13 * k }); }
    else if (m === 'snow') { noise(.13, { type: 'highpass', f: rnd(1500, 2100), fEnd: 700, g: .10 * k }); noise(.08, { f: rnd(480, 640), q: 1.2, g: .17 * k, delay: .02 }); noise(.05, { type: 'highpass', f: 3200, g: .05 * k, delay: .075 }); }
    else if (m === 'sand' || m === 'sack') { noise(.13, { f: rnd(700, 950), q: .7, g: .13 * k }); noise(.06, { f: rnd(200, 280), q: 1.5, g: .16 * k }); }
    else if (m === 'dirt') { noise(.08, { f: rnd(260, 400), q: 2, g: .22 * k }); noise(.07, { f: rnd(1300, 1800), q: 1, g: .06 * k, delay: .01 }); }
    else { noise(.05, { f: rnd(300, 460), q: 2.6, g: .24 * k }); noise(.022, { f: rnd(2100, 2900), q: 1.6, g: .10 * k }); noise(.03, { f: rnd(1500, 2000), q: 2, g: .04 * k, delay: .045 }); } },
  land(m, k = .6) { noise(.13, { f: m === 'wood' ? 130 : 200, q: 1.4, g: .30 + .28 * k }); SFX.step(m, 1.15 + k * .5); noise(.10, { f: 520, fEnd: 260, q: .9, g: .07 + .07 * k, delay: .03 }); },
  jump(m) { SFX.step(m, .6); noise(.14, { f: 700, fEnd: 1500, q: .8, g: .07 }); },
  grab(m, hang) { noise(.045, { f: m === 'wood' ? 420 : 760, q: 1.4, g: .30 }); if (hang) noise(.045, { f: m === 'wood' ? 380 : 700, q: 1.4, g: .24, delay: .055 }); noise(hang ? .34 : .18, { f: 520, fEnd: 1300, q: .8, g: .10, delay: .05 }); if (hang) { SFX.scrape(m, .16); SFX.scrape(m, .30); } },
  scrape(m, d) { noise(.10, { f: m === 'wood' ? 340 : 950, fEnd: m === 'wood' ? 240 : 600, q: 1.1, g: .14, delay: d }); },
  reload() { tone(800, 0.05, { type: 'square', g: 0.08 }); tone(500, 0.06, { type: 'square', g: 0.08, delay: 0.5 }); tone(1200, 0.04, { type: 'square', g: 0.1, delay: 1.4 }); },
  empty() { tone(1500, 0.03, { type: 'square', g: 0.06 }); },
  kill(n, sk) {
    const c = (sk || skin).kill; n = Math.max(1, Math.min(5, n));
    killPunch(n, c.notes);
    if (c.style && KILLSTY[c.style]) { KILLSTY[c.style](n, c.notes); return; }
    const bright = 1 + (n - 1) * .35; // each kill: higher, sharper, denser
    for (let i = 0; i < n; i++) {
      const f = c.notes[i], d = i * .05, last = i === n - 1, g = (last ? .2 : .1) * (1 + n * .06), dur = c.pluck ? .25 : last ? .55 + n * .08 : .3;
      tone(f, dur, { type: c.wave, g, delay: d, a: .002 });
      c.harm.forEach((h, j) => tone(f * h, dur * .7, { type: 'sine', g: g * .35 * bright / (j + 1), delay: d }));
      if (c.synth) tone(f * 1.012, dur, { type: c.wave, g: g * .6, delay: d });
      if (c.bell && last) tone(f * .5, 1.4, { type: 'sine', g: .12, delay: d });
    }
    if (c.gong) tone(c.notes[0] / 4, 1.2 + n * .2, { type: 'triangle', g: .14 + n * .02 });
    if (c.sparkle) for (let i = 0; i < n * 2; i++) tone(c.notes[4] * rnd(1.5, 3), .15, { g: .04, delay: rnd(.05, .4) });
    noise(.12 + n * .05, { type: 'highpass', f: c.noise, g: .05 + n * .03 });
    tone(c.notes[n - 1] * 2, .08, { type: 'square', g: .04 * n, delay: .01 }); // transient bite grows
    if (n >= 5) { [0, 2, 4].forEach((i, k) => tone(c.notes[i] * 2, 1.2, { type: c.wave, g: .09, delay: .32 + k * .06 })); tone(c.notes[0] / 2, 1.4, { type: 'sawtooth', g: .1, delay: .3 }); noise(1, { f: 800, fEnd: 9000, g: .12, delay: .25 }); }
  },
  roar() { tone(96, .95, { type: 'sawtooth', to: 46, g: .30 }); tone(63, 1.05, { type: 'square', to: 37, g: .15 }); noise(1.0, { type: 'lowpass', f: 950, fEnd: 150, g: .55 }); for (let i = 0; i < 8; i++) noise(.07, { type: 'lowpass', f: 640 - i * 48, g: .28 - i * .024, delay: .04 + i * .082 }); },
  brush() { noise(.42, { f: 420, fEnd: 2600, q: .7, g: .42 }); noise(.5, { type: 'lowpass', f: 500, fEnd: 120, g: .35, delay: .06 }); tone(82, .6, { type: 'sine', to: 44, g: .34, delay: .16 }); },
  toss() { noise(.20, { f: 650, fEnd: 2300, q: 1.1, g: .16 }); },
  flash() { noise(.5, { type: 'highpass', f: 4000, g: .25 }); tone(2400, .4, { type: 'sine', to: 600, g: .12 }); },
  smoke() { noise(1.2, { type: 'lowpass', f: 900, fEnd: 200, g: .3 }); },
  wall() { tone(220, .5, { type: 'triangle', to: 440, g: .18 }); noise(.4, { f: 300, g: .25 }); },
  stealth() { tone(600, .8, { type: 'sine', to: 150, g: .15 }); noise(.8, { type: 'highpass', f: 5000, fEnd: 1500, g: .08 }); },
  revive() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 1, { type: 'sine', g: .14, delay: i * .1 })); },
  lockIn() { tone(160, .5, { type: 'sawtooth', to: 80, g: .2 }); noise(.4, { type: 'lowpass', f: 1500, g: .3 }); tone(880, .3, { type: 'square', g: .08, delay: .05 }); },
  draw(w) { if (w === 'knife') { noise(.25, { f: 3000, fEnd: 7000, q: 2, g: .12 }); tone(2600, .3, { type: 'sine', to: 3400, g: .05 }); } else { tone(300, .06, { type: 'square', g: .1 }); noise(.08, { f: 1200, q: 2, g: .2, delay: .12 }); tone(900, .04, { type: 'square', g: .08, delay: .22 }); } },
  slash(h) { noise(h ? .35 : .22, { f: 900, fEnd: h ? 5000 : 3500, q: 1.2, g: h ? .45 : .32 }); },
  thud(m) { noise(.09, { f: m === 'wood' ? 240 : 420, q: 1.6, g: .34 }); noise(.05, { f: 1500, q: 1.2, g: .10 }); },
  clink() { tone(3200, .12, { type: 'triangle', g: .12 }); tone(4700, .08, { type: 'sine', g: .06 }); noise(.05, { type: 'highpass', f: 6000, g: .1 }); },
  stab() { noise(.15, { type: 'lowpass', f: 700, g: .5 }); tone(160, .2, { type: 'sine', to: 70, g: .3 }); },
  typeKey() { tone(1800 + Math.random() * 400, .02, { type: 'square', g: .03 }); },
  ace() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.9, { type: 'triangle', g: 0.15, delay: i * 0.08 })); },
  hurt() { tone(220, 0.4, { type: 'sawtooth', to: 60, g: 0.25 }); noise(0.4, { type: 'lowpass', f: 600, g: 0.4 }); },
  alert() { tone(880, 0.12, { type: 'square', g: 0.12 }); tone(660, 0.18, { type: 'square', g: 0.12, delay: 0.12 }); noise(0.6, { type: 'highpass', f: 3000, fEnd: 8000, g: 0.06 }); },
  ambush() { tone(330, 0.3, { type: 'sine', to: 660, g: 0.2 }); },
  tick() { tone(1400, 0.04, { type: 'square', g: 0.06 }); },
  wrong() { tone(180, 0.35, { type: 'square', g: 0.15 }); tone(120, 0.45, { type: 'square', g: 0.15, delay: 0.15 }); },
  dash() { noise(0.35, { f: 600, fEnd: 3000, q: 1, g: 0.35 }); },
  shield() { tone(440, 0.6, { type: 'sine', to: 880, g: 0.15 }); tone(660, 0.6, { g: 0.1, delay: 0.1 }); },
  shieldBreak() { noise(0.5, { type: 'highpass', f: 2000, g: 0.3 }); tone(900, 0.4, { type: 'triangle', to: 200, g: 0.15 }); },
  radar() { for (let i = 0; i < 3; i++) tone(1200, 0.5, { g: 0.12, delay: i * 0.25 }); },
  ult() { tone(55, 1.6, { type: 'sawtooth', to: 110, g: 0.25 }); tone(220, 1.2, { type: 'triangle', to: 880, g: 0.12, delay: 0.3 }); noise(1.4, { f: 300, fEnd: 4000, g: 0.15 }); },
  roundStart() { tone(392, 0.25, { type: 'square', g: 0.1 }); tone(392, 0.25, { type: 'square', g: 0.1, delay: 0.35 }); tone(784, 0.6, { type: 'square', g: 0.12, delay: 0.7 }); tone(196, 0.9, { type: 'sawtooth', g: 0.1, delay: 0.7 }); },
  win() { [392, 494, 587, 784].forEach((f, i) => { tone(f, 1.2, { type: 'triangle', g: 0.14, delay: i * 0.12 }); tone(f / 2, 1.2, { type: 'sawtooth', g: 0.04, delay: i * 0.12 }); }); },
  lose() { [392, 349, 311, 233].forEach((f, i) => tone(f, 0.9, { type: 'triangle', g: 0.14, delay: i * 0.18 })); tone(58, 1.6, { type: 'sawtooth', g: 0.12, delay: 0.5 }); },
  click() { tone(900, 0.03, { type: 'square', g: 0.05 }); }
};
// Shared impact layer under every kill sound: thump + crack, heavier each kill; kill 5 adds a riser into a big hit with a hall tail.
function killPunch(n, N) {
  tone(160 + n * 10, .22 + n * .04, { to: 42, g: .32 + n * .06, a: .002 });
  noise(.035, { type: 'highpass', f: 3500, g: .22 + n * .04 });
  noise(.09, { f: 900 + n * 200, q: 1.2, g: .14 + n * .03 });
  if (n >= 3) tone(N[0] / 2, .5 + n * .1, { type: 'triangle', g: .08 + n * .02, wet: true });
  if (n >= 5) {
    noise(.32, { f: 300, fEnd: 7000, q: .8, g: .25, a: .25 }); // riser
    const d = .34;
    tone(200, .9, { to: 32, g: .7, delay: d, a: .002 }); noise(.05, { type: 'highpass', f: 2500, g: .45, delay: d });
    noise(1.6, { type: 'highpass', f: 2800, g: .22, delay: d, wet: true });
    [0, 2, 4].forEach((k, j) => { tone(N[k], 1.6, { type: 'sawtooth', g: .07, delay: d + j * .015, wet: true }); tone(N[k] * 1.007, 1.6, { type: 'sawtooth', g: .05, delay: d + j * .015, wet: true }); tone(N[k] * 2, 1.2, { g: .06, delay: d + .05 + j * .04, wet: true }); });
  }
}
// Original kill-sound voices for the four new skin lines: each kill higher, brighter, denser; kill 5 gets a finale.
const bell = (f, d, g, dur = 1.6) => { [[1, 1], [2.76, .45], [5.4, .22], [8.9, .1]].forEach(([h, a]) => tone(f * h, dur / (h > 1 ? h * .6 : 1), { g: g * a, delay: d, a: .002 })); };
const pluck = (f, d, g) => { tone(f, .5, { type: 'triangle', g, delay: d, a: .001 }); tone(f * 2, .25, { type: 'sine', g: g * .4, delay: d, a: .001 }); tone(f * 3.01, .12, { type: 'sine', g: g * .2, delay: d, a: .001 }); noise(.03, { f: f * 4, q: 3, g: g * .6, delay: d }); };
const KILLSTY = {
  bronze(n, N) { // temple bells
    for (let i = 0; i < n; i++) bell(N[i], i * .07, .09 + n * .015, 1.2 + n * .15);
    tone(N[0] / 4, .9 + n * .2, { type: 'sine', g: .08 + n * .02 });
    if (n >= 5) { [0, 2, 4, 2, 4].forEach((k, j) => bell(N[k] * 2, .38 + j * .09, .07, 1.8)); tone(N[0] / 8, 2.2, { type: 'triangle', g: .18, delay: .3 }); noise(1.4, { type: 'lowpass', f: 400, g: .2, delay: .3 }); }
  },
  paper(n, N) { // paper swish + plucked strings
    noise(.18 + n * .03, { f: 2500, fEnd: 7000, q: .8, g: .1 + n * .03 });
    for (let i = 0; i < n; i++) pluck(N[i], .05 + i * .06, .12 + n * .02);
    if (n >= 5) { for (let j = 0; j < 7; j++) pluck(N[j % 5] * (j > 4 ? 2 : 1), .4 + j * .05, .1); for (let j = 0; j < 6; j++) noise(.08, { f: 5000, q: 2, g: .08, delay: .4 + j * .07 }); }
  },
  storm(n, N) { // electric zap rising, thunder at five
    const top = N[n - 1];
    tone(top * 4, .12 + n * .03, { type: 'sawtooth', to: top * .5, g: .08 + n * .02 });
    tone(top * 2, .18, { type: 'square', to: top * 6, g: .05 + n * .01, delay: .02 });
    noise(.15 + n * .05, { type: 'bandpass', f: 3000 + n * 900, q: 4, g: .15 + n * .04 });
    for (let i = 0; i < n; i++) noise(.03, { type: 'highpass', f: 6000, g: .12, delay: .04 + i * .045 });
    if (n >= 5) { noise(2.2, { type: 'lowpass', f: 300, fEnd: 60, g: .5, delay: .25 }); tone(55, 1.8, { type: 'sawtooth', to: 30, g: .2, delay: .25 }); tone(N[4] * 2, .6, { type: 'sawtooth', to: N[4] * 8, g: .06, delay: .2 }); }
  },
  butterfly(n, N) { // glass chimes + wing flutter
    for (let i = 0; i < n; i++) { const d = i * .05; tone(N[i], .9, { g: .1, delay: d, a: .001 }); tone(N[i] * 2.01, .5, { g: .05, delay: d }); tone(N[i] * 3.98, .25, { g: .03, delay: d }); }
    for (let j = 0; j < 2 + n; j++) noise(.04, { f: 1800, q: 1.5, g: .05 + n * .01, delay: .02 + j * .055 });
    if (n >= 5) for (let j = 0; j < 12; j++) tone(N[0] * Math.pow(2, j / 5), .7, { g: .06, delay: .3 + j * .045 });
  }
};
function speak(t) {
  if (!S.speak || !window.speechSynthesis) return;
  crumb('speak'); try { const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
}

/* ---------------- drawing: stage.js (camera, light, loading), world.js (maps), people.js, arms.js, fx.js ---------------- */
const canvas = $('c'), { renderer, scene, camera, vmScene, vmCam } = STAGE;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t; }
FX.init(scene); VFX.init(scene);

/* ---------------- map ---------------- */
const MAPS = HC.MAPS, AGENTS = HC.AGENTS, SKINS = HC.SKINS, MELEES = HC.MELEES;
let mapDef = MAPS[0], mapGroup = null, HALF = 30, worldOn = false;
const boxes = [], solid = [];
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .95 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// The boxes decide where a player can go and what stops a bullet, exactly as before. What is seen is the finished map from world.js; until its files are here the plain boxes are shown.
function buildMap(def) {
  mapDef = def; const pal = def.pal, size = def.size; HALF = size / 2 - 2;
  if (mapGroup) { scene.remove(mapGroup); mapGroup.children.forEach(o => { if (o.geometry && o.name !== 'world') o.geometry.dispose(); }); }
  mapGroup = new THREE.Group(); scene.add(mapGroup);
  boxes.length = 0; solid.length = 0; floor.scale.set(size, size, 1); floor.updateMatrixWorld(); floor.material.color.set(pal.floor);
  const s = size / 2 - 1, mat = {}; for (const [t, c] of [['w', pal.wall], ['c', pal.crate], ['l', pal.low], ['p', pal.low]]) mat[t] = new THREE.MeshStandardMaterial({ color: c, roughness: .9 });
  [[0, -s, size, 2, 7, 'w'], [0, s, size, 2, 7, 'w'], [-s, 0, 2, size, 7, 'w'], [s, 0, 2, size, 7, 'w']].concat(def.boxes).flatMap(b => WALK.shape(def.id, b)).forEach(b => { // the shapes as they look, see walk.js
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.hx * 2, b.top - b.y0, b.hz * 2), mat[b.t]); m.position.set(b.x, (b.top + b.y0) / 2, b.z); m.receiveShadow = true; mapGroup.add(m); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.userData.m = b.m;
    boxes.push(b); solid.push(m);
  });
  def.sites.forEach(([t, x, z]) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), siteMat(t)); d.rotation.x = -Math.PI / 2; d.position.set(x, .02, z); d.renderOrder = 4; d.receiveShadow = true; mapGroup.add(d); });
  FX.weather(def, mapGroup); mmBase = null; dressMap();
}
function dressMap() { worldOn = STAGE.dress(mapDef, mapGroup); WALK.ground = worldOn ? WORLD.land(mapDef.id) : null; mapGroup.children.forEach(m => { if (m.geometry && m.geometry.type === 'BoxGeometry') m.visible = !worldOn; }); floor.visible = !worldOn; }
const siteMats = {}; // A, B and C painted on the ground, worn by weather and footsteps
function siteMat(t) {
  return siteMats[t] = siteMats[t] || new THREE.MeshStandardMaterial({ defines: { STANDARD: '', FINE: 1 }, roughness: .9, transparent: true, depthWrite: false, map: canvasTex(512, 512, (g, w) => {
    g.strokeStyle = g.fillStyle = '#f4f0e6'; g.lineWidth = 15; g.strokeRect(24, 24, w - 48, w - 48); g.lineWidth = 5; g.strokeRect(48, 48, w - 96, w - 96); g.font = '600 300px Oswald,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, w / 2 + 20);
    const r = (a, b) => a + Math.random() * (b - a); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.globalAlpha = r(.1, .8); g.beginPath(); g.arc(r(0, w), r(0, w), r(.5, 4) * r(.3, 1), 0, 7); g.fill(); } for (let i = 0; i < 60; i++) { g.globalAlpha = r(.05, .35); g.beginPath(); g.ellipse(r(0, w), r(0, w), r(10, 60), r(4, 22), r(0, 3), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.globalAlpha = .82; g.fillRect(0, 0, w, w); }) });
}

/* ---------------- the player's own rifle, knife and arms ---------------- */
let skin = SKINS[0], agent = AGENTS[0]; const VW = GUNS.view(vmCam, ARMS.view(vmCam));
/* close combat (v12): the weapon is a choice of its own (S.melee), 'dao' = the one that belongs to the rifle line (HC.SETS, v15): armOf gives the weapon that is really meant. DV shows it in the player's hands with its own
   way of being drawn, cutting, stabbing and dancing (Y); cooldown, reach and points stay as they were. While its files are not here yet, the simple knife of VW steps in. */
const DV = DANCE.view(vmCam), meleeOf = id => MELEES.find(m => m.id === id) || MELEES[0], armOf = (id, sk) => { const m = meleeOf(id); return m.id === 'dao' ? HC.SETS[sk] || HC.SETS.std : m; }, daoOf = k => Object.assign({ make: () => ARMS.knife(k) }, k); let melee = MELEES[0]; DV.snd = DANCE.sounds({ tone, noise });
const act3 = { n: 0, k: 0 }, DO = ['cut', 'stab', 'dance']; // what the other device plays on this player's body: a counter and the last move
const move3 = k => { act3.n++; act3.k = k; return DV.play(DO[k]); };
let seen = null, seeing = 0, tryGun = null; // tryGun: the rifle skin that is being tried in the armoury
function buildVM() { skin = SKINS.find(k => k.id === S.skin) || SKINS[0]; agent = AGENTS.find(a => a.id === S.agent) || AGENTS[0]; melee = armOf(S.melee, skin.id); const was = DV.key + VW.key; VW.set(tryGun || skin, agent.id); HOLDS.set(agent.id); if (!seen && !seeing) inHands(DV, melee, agent.id, skin); return DV.key + VW.key !== was; } // seen, seeing: another weapon is (soon) being tried in the armoury
const inHands = (D, m, a, k) => D.set(MELEE.ready(m.id) ? m.id : 'dao', a, daoOf(k)); // until the files of the weapon are here, the simple knife stands in
// the files of the chosen hands and weapon (and of the other player's weapon); resolves when they are here, or cannot be had
const soft = p => Promise.resolve(p).catch(() => {});
const peerArm = () => ON && ON.peer && armOf(ON.peer.me, (peerSkin() || skin).id);
function gear() { const a = S.agent, m = armOf(S.melee, S.skin).id, o = (peerArm() || {}).id; return [HANDS.load(a), GUNS.load(S.skin), KILLS.load(S.skin), SHOTS.load(S.skin), BADGE.load(S.skin), MELEE.load(m), o && MELEE.load(o), ...peerGear()].filter(Boolean); }
const peerGear = () => { const k = ON && ON.peer && SKINS.some(x => x.id === ON.peer.sk) && ON.peer.sk; return k ? [GUNS.own(k) && GUNS.shape(k), KILLS.load(k), SHOTS.load(k)] : []; }; // the other player's rifle, shots and finisher
let gearAt = 0, armed = true, gearLate = false; // armed: hands and weapon are here, or cannot be had; gearLate: they came during a match, the next pause puts them in the hands
async function newGear() { const n = ++gearAt; armed = false; await Promise.all([PEOPLE.load(S.agent), ...gear()].map(soft)); if (n !== gearAt) return; if (!STAGE.idle()) { armed = gearLate = true; return; } buildVM(); kits(); await soft(STAGE.arm([...VW.parts(), ...DV.parts()], gearTex(), VFX.root.children.slice())); if (n === gearAt) armed = true; const keep = [S.skin, ON && ON.peer && ON.peer.sk, (seen || seeing) && skView]; SHOTS.drop(keep); KILLS.free(keep); if (STAGE.PHONE) { for (const k of SKINS) if (k.id !== S.skin && !(lobbyMode === 'gun' && k.id === skView)) GUNS.drop(k.id); } }
const tidy = (...more) => { if (!STAGE.PHONE) return; const use = [armOf(S.melee, S.skin).id, (peerArm() || {}).id, ...more]; for (const id in MELEE.lib) if (!use.includes(id)) MELEE.drop(id); for (const k of SKINS) if (k.id !== S.skin && !(lobbyMode === 'gun' && k.id === skView)) GUNS.drop(k.id); }; // a phone keeps only what is in use
const gearTex = () => GUNS.textures(S.skin).concat(meleeTex(), KILLS.textures([S.skin, ON && ON.peer && ON.peer.sk])), meleeTex = () => [melee.id, (peerArm() || {}).id].map((id, i, a) => a.indexOf(id) === i && MELEE.lib[id]).filter(Boolean).flatMap(L => [L.map, L.nor, L.orm]);

/* ---------------- people ---------------- */
// the realistic body when its files are here, the simple one from content.js otherwise; both face -z and stand on y = 0
function buildBody(def, foe, sk) {
  if (!PEOPLE.ready(def.id)) return HC.buildAgent(def.look, { enemy: foe });
  const g = PEOPLE.make(def.id, { enemy: foe, gun: sk && GUNS.has(sk.id) && GUNS.low(sk.id) || ARMS.rifleLow(sk || SKINS.find(k => k.id === 'std')) }); g.add(g.userData.blob = FX.blob()); return g;
}
/* the player's own body is never seen directly, but it throws a shadow and wet streets mirror it */
let mineKey = '';
function selfMake() { const k = PEOPLE.ready(agent.id) && STAGE.Q ? agent.id + skin.id + GUNS.has(skin.id) : ''; if (k === mineKey) return; mineKey = k; STAGE.setOwn(k ? PEOPLE.make(agent.id, { gun: GUNS.has(skin.id) && GUNS.low(skin.id) || ARMS.rifleLow(skin) }) : null); rehearsal = true; }
function selfStep(dt, on) { const o = STAGE.own; if (!o) return; const g = o.g; g.visible = on; if (!on) return; const sp = Math.hypot(P.vel.x, P.vel.z), f = fwd(); g.position.copy(P.pos).addScaledVector(f, -.10); g.rotation.set(0, P.yaw, 0); PEOPLE.pose(g, P.ground ? sp : 0, P.crouch, { dt, aim: P.weapon === 'gun' ? 1 : 0, pitch: P.pitch, dir: sp > .4 ? angDiff(Math.atan2(-P.vel.x, -P.vel.z), P.yaw) : 0, air: P.ground ? 0 : 1, melee: P.weapon === 'knife' }); }
function moveBody(g, walk, speed, crouch, o) { const air = o.air || 0; if (g.userData.blob) g.userData.blob.visible = air < .4; if (speed > .3 && air < .1 && state !== 'menu') track(g.userData.tr = g.userData.tr || { x: g.position.x, z: g.position.z }, g.position.x, g.position.y, g.position.z, g.rotation.y); if (g.userData.P3) PEOPLE.pose(g, speed, crouch, o); else HC.animAgent(g, walk, speed, crouch); }
// a body goes down away from the shot that came from (x, z)
function dropBody(g, x, z) { if (g.userData.blob) g.userData.blob.visible = false; if (g.userData.P3) PEOPLE.die(g, angDiff(Math.atan2(x - g.position.x, z - g.position.z) + Math.PI, g.rotation.y)); }
function fallBody(e, dt) { const g = e.g, w = g.userData.show; e.deathT += dt; if (g.userData.P3) PEOPLE.pose(g, 0, 0, { dt }); else g.rotation.x = Math.max(-Math.PI / 2, -e.deathT * 5); if (w) { if (w.t >= w.D) { scene.remove(g); w.body.end(); e.deathT = -1; } return; } // the effect of the rifle skin takes the body away
  if (e.deathT > 3) g.position.y -= dt * .5; if (e.deathT > 5) { scene.remove(g); e.deathT = -1; } }

/* ---------------- enemies ---------------- */
const eGhost = new THREE.MeshBasicMaterial({ color: 0xff5a36, transparent: true, opacity: .5, depthTest: false, toneMapped: false });
const starTex = canvasTex(128, 128, g => { for (const [w, c] of [[13, 'rgba(20,14,4,.75)'], [7, '#ffe96a']]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.lineCap = 'round'; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(64, 64, 24 + i * 24, i * 2.4, i * 2.4 + 3.6); g.stroke(); } for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5, x = 64 + Math.cos(a) * 44, y = 64 + Math.sin(a) * 44, r = w > 9 ? 15 : 11; g.beginPath(); for (let j = 0; j < 10; j++) { const b = j * Math.PI / 5, q = j % 2 ? r * .45 : r; g.lineTo(x + Math.sin(b) * q, y - Math.cos(b) * q); } g.closePath(); g.fill(); } } });
// dizzy: stars turn over the head, the farther away the bigger, and the body sways
function starry(e, dt) { const k = Math.max(.62, Math.min(1.7, camera.position.distanceTo(e.g.position) * .062)); e.fx.material.rotation += dt * 3.4; e.fx.scale.setScalar(k); e.fx.position.y = 1.92 + k * .42; }
let enemies = [];
const bury = g => { scene.remove(g); const b = g.userData.P3; if (b && b.sk) b.sk.dispose(); g.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); /* the name over the partner's head */ }; // the bones of a body are a small picture on the chip: without this every round left some behind (three.js makes it anew should the body come back)
const HITBOX = new THREE.BoxGeometry(.8, 1.95, .8), UNSEEN = new THREE.MeshBasicMaterial({ visible: false });
function clothe(e) { // body, outline seen through walls, the box that is hit, stars over the head
  const g = e.g = buildBody(e.def, true, e.sk);
  const ghost = e.ghost = g.userData.P3 ? PEOPLE.overlay(g, eGhost) : new THREE.Mesh(new THREE.CapsuleGeometry(.35, 1.1, 4, 10), eGhost); if (!g.userData.P3) { ghost.position.y = .95; g.add(ghost); } ghost.renderOrder = 10; ghost.visible = false;
  const hit = e.hit = new THREE.Mesh(HITBOX, UNSEEN); hit.position.y = .97; hit.userData.enemy = e; g.add(hit);
  const fx = e.fx = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, toneMapped: false })); fx.position.y = 2.1; fx.scale.setScalar(.6); fx.visible = false; g.add(fx);
}
function makeEnemy(spot, i, def, sk) {
  const [a, b] = spot; const sw = Math.random() < .5;
  const e = { a: new THREE.Vector2(...(sw ? b : a)), b: new THREE.Vector2(...(sw ? a : b)), toB: true, alive: true, detect: 0, alerted: 0, yaw: 0, deathT: 0, name: def.name, walk: Math.random() * 6, pause: rnd(0, 2), seen: false, blind: 0, marked: false, def, sk };
  clothe(e); const t = Math.random(); e.g.position.set(e.a.x + (e.b.x - e.a.x) * t, 0, e.a.y + (e.b.y - e.a.y) * t); scene.add(e.g); return e;
}
// the files of the people came after this round had been set up: change the simple bodies for the real ones
function freshBodies() {
  if (!ARMS.ready) return false; let n = 0;
  for (const e of enemies) if (e.alive && !e.g.userData.P3 && PEOPLE.ready(e.def.id)) { n++; const o = e.g; clothe(e); e.g.position.copy(o.position); e.g.rotation.y = o.rotation.y; e.g.visible = o.visible; scene.remove(o); scene.add(e.g); if (e.peer) mvSet(e.g); }
  if (ON && ON.av && !ON.av.userData.P3 && state === 'buy' && PEOPLE.ready(AGENTS[agentIx(ON.peer && ON.peer.a)].id)) { n++; mateMake(); }
  return n > 0;
}

/* ---------------- game state ---------------- */
const P = { pos: new THREE.Vector3(0, 0, 27), vel: new THREE.Vector3(), yaw: 0, pitch: 0, ground: true, crouch: 0, hp: 100, shield: false, dash: 0, dashDir: new THREE.Vector3(), stepT: 0, ammo: 25, reserve: 75, reload: 0, recoil: 0, sway: 0, fireCD: 0, ads: 0, weapon: 'gun', swap: 0, knifeCD: 0, swing: 0, swingHeavy: false, flo: null };
const keys = {};
let capture = null;
let state = 'menu'; // menu | buy | play | duel | dead | over | end
let M = null; // match
let duel = null, roundTimer = 0, buyT = 0, radarT = 0, learnT = 0, shake = 0, aimLerp = null, endT = 0;
const AB = { ch: {}, ult: 0, ultOn: false, two: false, timeMul: 1, revive: false, tok: {}, killT: -99 };
let gtime = 0;
const smokes = [], zones = [], walls = [];

// the map of the next match; a surprise map is drawn early so that its files can be loaded early
let randMap = null, fixMap = null; const nextMap = () => fixMap || MAPS.find(m => m.id === S.map) || (randMap = randMap || pick(MAPS));
/* A match alone is noted at the beginning and at the end of every round: an iPhone throws a page away when it needs the memory for another app. Whoever opens the game again within half an hour may go on with the round that was running. */
const noteSolo = n => { if (!ON && M) store.set('solo', { t: Date.now(), map: mapDef.id, ag: S.agent, n, ult: AB.ult, res: P.reserve, M: { us: M.us, them: M.them, kills: M.kills, deaths: M.deaths, right: M.right, wrong: M.wrong, missed: M.missed, ambush: M.ambush } }); };
setInterval(() => { if (ON || !M || state === 'menu' || state === 'end' || document.hidden) return; const o = store.get('solo', null); if (o) { o.t = Date.now(); store.set('solo', o); } }, 10000);
function newMatch(old) {
  M = Object.assign({ round: 0, us: 0, them: 0, kills: 0, deaths: 0, right: 0, wrong: 0, missed: [], ambush: 0 }, old && old.M); if (old) M.round = old.n - 1;
  AB.ult = old ? old.ult | 0 : 0; P.reserve = old ? Math.max(50, old.res | 0) : 75;
  buildMap(nextMap()); randMap = fixMap = null; buildVM();
  $('end').classList.remove('on');
  startRound();
}
function startRound() {
  M.round++; STAGE.hush(3); enemies.forEach(e => bury(e.g)); if (STAGE.calm() || M.round === 1) rehearsal = true; if (buildVM()) rehearsal = true; if (!DV.ready && armed) newGear(); if (!worldOn && STAGE.ready(mapDef.id)) dressMap(); selfMake(); if (ON) mateMake();
  const n = ON ? (ON.mode === 'coop' ? ON.g.foes.length : 1) : Math.min(5, 3 + Math.floor((M.round - 1) / 2));
  clearFx(); FX.clear();
  const foes = shuffle(AGENTS.filter(a => a.id !== agent.id));
  enemies = ON ? netFoes() : shuffle(mapDef.spots.slice()).slice(0, n).map((s, i) => makeEnemy(s, i, foes[i % foes.length]));
  M.rk = 0; M.rn = n;
  P.pos.set(mapDef.spawn[0] + rnd(-3, 3), 0, mapDef.spawn[1] - 1.5); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.hp = 100; P.shield = false; P.stealth = 0; P.crouch = 0; P.ammo = 25; P.reserve = Math.max(P.reserve, 50); P.reload = 0; P.weapon = 'gun'; DV.stop(0); P.ads = 0; P.swap = 0; if (ON) netSpawn();
  agent.ab.forEach(a => AB.ch[a.k] = a.n); AB.tok = {}; AB.killT = -99; AB.ultOn = false; AB.two = false; AB.timeMul = 1; AB.revive = false; radarT = 0;
  roundTimer = 100; buyT = 4; state = 'buy'; duel = null;
  ['duel', 'dead'].forEach(i => $(i).classList.remove('on'));
  $('vig').style.boxShadow = '';
  banner('VÒNG ' + (ON && M.no || M.round), mapDef.name + ' · ' + M.us + ' : ' + M.them + ' · ' + (ON && ON.mode === 'duel' ? 'đấu với ' + enemies[0].name : n + ' địch'), '');
  SFX.roundStart(); hudAll(); if (!ON) noteSolo(M.round);
  if (!locked()) { if (ON && !TOUCH) { lockPointer(); setTimeout(() => { if (ON && !locked() && (state === 'buy' || state === 'play')) showPause(true); }, 450); } else showPause(true); }
}
function endRound(win, why) {
  if (state === 'over' || state === 'end') return;
  state = 'over';
  if (!ON) win ? M.us++ : M.them++;
  const left = finLeft(); // seconds until the finisher is over: only then the result is announced
  afterFin(() => { banner(win ? 'THẮNG VÒNG' : 'THUA VÒNG', why || '', win ? 'win' : 'lose'); win ? SFX.win() : SFX.lose(); });
  hudAll();
  const done = M.us >= S.first || M.them >= S.first;
  endT = left ? left + 2 : done ? 3.2 : 3.6; M.done = done; if (done) store.set('solo', null); else noteSolo(M.round + 1);
}
function endMatch() {
  state = 'end'; store.set('back', null); if (!ON) store.set('solo', null); document.exitPointerLock && document.exitPointerLock();
  const win = M.us > M.them;
  $('endBig').textContent = win ? 'CHIẾN THẮNG' : 'THẤT BẠI'; $('endBig').className = 'big t ' + (win ? 'w' : 'l');
  $('endScore').textContent = M.us + ' : ' + M.them;
  const acc = M.right + M.wrong ? Math.round(100 * M.right / (M.right + M.wrong)) : 0;
  $('endStats').innerHTML = [[M.kills, 'Hạ gục'], [M.deaths, 'Bị hạ'], [M.right + M.wrong ? acc + '%' : '–', 'Trả lời đúng'], [M.ambush, 'Headshot']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  const seen = new Set();
  const ms = M.missed.concat(M.late || []).filter(w => !seen.has(w.w) && seen.add(w.w));
  $('missList').innerHTML = ms.length ? ms.map(w => `<div class="${w.sent ? 'sent' : ''}"><span class="zh">${esc(w.w)}</span><span style="color:var(--teal)">${esc(w.p)}</span><span>${esc(w.m)} <span class="small">· Bài ${w.l + 1}${w.late ? ' · chưa kịp trả lời' : ''}</span></span></div>`).join('') : `<p class="small">${win && M.right ? 'Không sai từ nào. Xuất sắc!' : 'Không có từ nào phải ôn lại.'}</p>`;
  $('end').classList.add('on'); $('hud').style.display = 'none'; if (!ON || ON.host) want();
  win ? SFX.ace() : SFX.lose();
}

/* ---------------- HUD ---------------- */
let banTO;
function banner(big, sub, cls) {
  const b = $('banner'); b.className = 'hud ' + (cls || ''); $('bBig').textContent = big; $('bSub').textContent = sub;
  void b.offsetWidth; b.classList.add('show');
}
$('banner').addEventListener('animationend', e => { if (e.target.id === 'banner') e.target.classList.remove('show'); }); // or it stays above the picture as a sheet nobody sees
const IC = (p, c = '#2de1c2') => `<svg viewBox="0 0 28 28" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  dash: IC('<path d="M3 14h14M11 7l8 7-8 7M22 6v16"/>'), updraft: IC('<path d="M14 24V6M7 12l7-7 7 7M6 22c3-2 5-2 8 0s5 2 8 0"/>'),
  smoke: IC('<circle cx="10" cy="15" r="6"/><circle cx="18" cy="13" r="7"/>'), wall: IC('<rect x="4" y="6" width="20" height="16"/><path d="M4 14h20M11 6v8M17 14v8"/>'),
  blind: IC('<circle cx="14" cy="14" r="4"/><path d="M14 2v5M14 21v5M2 14h5M21 14h5M6 6l3 3M19 19l3 3M22 6l-3 3M6 22l3-3"/>'), stealth: IC('<path d="M4 18c4-8 16-8 20 0"/><path d="M4 6l20 18" />'),
  shield: IC('<path d="M14 3l10 4v7c0 6-5 10-10 11C9 24 4 20 4 14V7z"/>'), slow: IC('<circle cx="14" cy="14" r="10"/><path d="M14 8v6l4 3"/>'),
  radar: IC('<circle cx="14" cy="14" r="10"/><circle cx="14" cy="14" r="5"/><path d="M14 14L22 6"/>'), mark: IC('<path d="M14 3v6M14 19v6M3 14h6M19 14h6"/><circle cx="14" cy="14" r="6"/>'),
  ult: IC('<path d="M2 14c4-7 20-7 24 0-4 7-20 7-24 0z"/><circle cx="14" cy="14" r="4" fill="#ff5a36"/>', '#ff5a36')
};
function hudAbil() {
  const html = agent.ab.map(a => {
    const v = AB.ch[a.k] | 0, win = a.afterKill && gtime - AB.killT < 4 && !AB.tok[a.k];
    const on = (a.type === 'shield' && P.shield) || (a.type === 'radar' && radarT > 0) || (a.type === 'stealth' && P.stealth > 0);
    const ready = a.afterKill ? win : v > 0;
    const pips = a.afterKill ? `<i class="${win ? 'f' : ''}"></i>` : Array.from({ length: a.n }, (_, i) => `<i class="${i < v ? 'f' : ''}"></i>`).join('');
    return `<div class="${on ? 'on' : ready ? '' : 'off'}" title="${esc(a.desc)}"><span class="k t">${esc(keyName(S.kb[a.k]))}</span>${ICONS[a.type]}<span class="nm">${esc(a.name)}</span><span class="pips">${pips}</span></div>`;
  });
  const u = agent.ult;
  html.push(`<div class="${AB.ultOn ? 'on' : AB.ult >= u.cost ? '' : 'off'}" title="${esc(u.desc)}"><span class="k t">${esc(keyName(S.kb.ult))}</span>${ICONS.ult}<span class="nm">${esc(u.name)}</span><span class="pips">${Array.from({ length: u.cost }, (_, i) => `<i class="${i < AB.ult ? 'f' : ''}"></i>`).join('')}</span></div>`);
  $('abil').innerHTML = html.join('');
}
const hudAmmo = () => { $('ammo').classList.toggle('me', P.weapon === 'knife'); $('amN').textContent = P.weapon === 'knife' ? melee.hud : P.reload > 0 ? '…' : P.ammo; };
function hudAll() {
  if (!TOUCH) $('tip').innerHTML = `<b>${esc(keyName(S.kb.jump))}</b><svg aria-hidden="true"><use href="#i-climb"/></svg>Trèo lên`;
  $('sUs').textContent = M.us; $('sThem').textContent = M.them;
  $('alive').innerHTML = enemies.map(e => `<b class="${e.alive ? '' : 'x'}"></b>`).join('');
  $('hpN').textContent = P.hp; $('shieldI').style.display = P.shield ? 'block' : 'none';
  hudAmmo(); document.querySelector('#ammo .m').textContent = P.weapon === 'knife' ? '' : '/ ' + P.reserve;
  $('slots').innerHTML = `<span class="${P.weapon === 'gun' ? 'on' : ''}"><b>${esc(keyName(S.kb.gun))}</b> Súng</span><span class="${P.weapon === 'knife' ? 'on' : ''}"><b>${esc(keyName(S.kb.knife))}</b> ${esc(melee.kind)}</span>` + (P.weapon === 'knife' ? `<span><b>${esc(keyName(S.kb.inspect))}</b> Múa</span>` : '');
  if (TOUCH) { const k = P.weapon === 'knife', pic = (id, i, t) => { const b = $(id); if (b._i === i) return; b._i = i; b.querySelector('use').setAttribute('href', '#i-' + i); b.setAttribute('aria-label', t); }; pic('bSw', k ? 'gun' : 'knife', k ? 'Cầm súng' : 'Rút ' + melee.kind.toLowerCase()); pic('bFire', k ? 'cut' : 'fire', k ? 'Chém' : 'Bắn'); pic('bAds', k ? 'stab' : 'ads', k ? 'Đâm' : 'Ngắm'); pic('bRl', k ? 'dance' : 'load', k ? 'Múa' : 'Nạp đạn'); $('bRl').dataset.a = k ? 'inspect' : 'reload'; } // pictures instead of words
  hudAbil();
}
function feed(html, bad) { const d = document.createElement('div'); d.innerHTML = html; if (bad) d.className = 'bad'; $('feed').prepend(d); setTimeout(() => d.remove(), 6000); while ($('feed').children.length > 5) $('feed').lastChild.remove(); }
function killBanner(n, ace, last) { // the picture of the rifle skin with one mark for every kill of this round (badge.js)
  BADGE.show(skin.id, n, M.rn, { ace, last });
}
function learnCard(w, ok) {
  const L = $('learn');
  L.style.borderColor = ok ? 'var(--teal)' : 'var(--red)'; L.classList.toggle('long', w.w.length > 6); // a whole sentence after an ordering question
  L.innerHTML = `<span class="w zh">${esc(w.w)}</span> <span class="p">${esc(w.p)}</span><div class="m">${esc(w.m)}</div>${w.s ? `<div class="x zh">${esc(w.s)}</div><div class="x">${esc(w.sv)}</div>` : ''}`;
  L.classList.add('show'); learnT = 5;
}
const warnEls = [];
for (let i = 0; i < 5; i++) { const d = document.createElement('i'); $('warns').appendChild(d); warnEls.push(d); }

/* ---------------- minimap ---------------- */
const mm = $('mm').getContext('2d'); let mmBase = null, mmAt = 0;
function mmStatic(s) { // walls, crates and site letters never change during a match
  const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.translate(180, 180); g.scale(s, s);
  for (const b of boxes) if (!b.temp) { g.fillStyle = b.t === 'w' ? '#c9b089' : b.t === 'c' ? '#2b6f86' : '#6d5a47'; g.fillRect(b.x - b.hx, b.z - b.hz, b.hx * 2, b.hz * 2); }
  g.fillStyle = '#ffffff66'; g.font = 'bold 5px sans-serif'; mapDef.sites.forEach(([t, x, z]) => g.fillText(t, x - 1.5, z + 2)); return c;
}
function drawMinimap() {
  const s = 360 / mapDef.size; mm.clearRect(0, 0, 360, 360); mm.drawImage(mmBase = mmBase || mmStatic(s), 0, 0); mm.save(); mm.translate(180, 180); mm.scale(s, s);
  mm.fillStyle = '#c9b089'; for (const w of walls) mm.fillRect(w.b.x - w.b.hx, w.b.z - w.b.hz, w.b.hx * 2, w.b.hz * 2);
  for (const s2 of smokes) { mm.fillStyle = '#9aa3ad88'; mm.beginPath(); mm.arc(s2.m.position.x, s2.m.position.z, s2.r, 0, 7); mm.fill(); }
  for (const e of enemies) if (e.alive && (radarT > 0 || e.detect > 0.05 || e.seen || e.marked)) { mm.fillStyle = '#ff5a36'; mm.beginPath(); mm.arc(e.g.position.x, e.g.position.z, 1.1, 0, 7); mm.fill(); }
  if (ON) netMap(mm);
  mm.translate(P.pos.x, P.pos.z); mm.rotate(-P.yaw);
  mm.fillStyle = '#2de1c244'; mm.beginPath(); mm.moveTo(0, 0); mm.arc(0, 0, 12, -Math.PI / 2 - .6, -Math.PI / 2 + .6); mm.fill();
  mm.fillStyle = '#2de1c2'; mm.beginPath(); mm.moveTo(0, -1.8); mm.lineTo(1.3, 1.3); mm.lineTo(-1.3, 1.3); mm.fill();
  mm.restore();
}

/* ---------------- crosshair ---------------- */
const xhCtx = $('xh').getContext('2d');
function drawXH(ctx, size, x, err) {
  ctx.clearRect(0, 0, size, size);
  const c = size / 2, rects = [];
  for (const [L, dyn] of [[x.in, 1], [x.out, 0]]) {
    const [on, l0, t, o, a] = L; if (!on || l0 <= 0 || t <= 0) continue;
    const off = Math.round(o + (dyn ? err : err * 0.6)), l = l0 + (dyn ? Math.round(Math.min(5, err * .08)) : 0);
    const h = Math.floor(t / 2);
    rects.push([c - h, c - off - l, t, l, a], [c - h, c + off, t, l, a], [c - off - l, c - h, l, t, a], [c + off, c - h, l, t, a]);
  }
  if (x.dot) { const h = Math.floor(x.dotT / 2); rects.push([c - h, c - h, x.dotT, x.dotT, x.dotO]); }
  else if (err > 8) rects.push([c - 1, c - 1, 2, 2, Math.min(.9, (err - 8) / 8)]); // the lines are far apart: a dot keeps the middle
  if (x.ol) { ctx.fillStyle = '#000'; for (const [rx, ry, w, h, a] of rects) { ctx.globalAlpha = x.olO * a; ctx.fillRect(rx - x.olT, ry - x.olT, w + 2 * x.olT, h + 2 * x.olT); } }
  ctx.fillStyle = x.c; for (const [rx, ry, w, h, a] of rects) { ctx.globalAlpha = a; ctx.fillRect(rx, ry, w, h); }
  ctx.globalAlpha = 1;
}
/* in the scope the lines of the reticle stand where those of the crosshair would be: there a thin ring shows how far a bullet may stray */
function drawRing(ctx, size, x, r) { ctx.clearRect(0, 0, size, size); for (const [c, w, a] of [['#000', 3.5, .35], [x.c, 1.5, .95]]) { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(size / 2, size / 2, Math.min(r, size / 2 - 3), 0, 2 * Math.PI); ctx.stroke(); } ctx.globalAlpha = 1; }
const xhCode = x => [x.c.slice(1), [x.ol, x.olO, x.olT].join(','), [x.dot, x.dotT, x.dotO].join(','), x.in.join(','), x.out.join(','), [x.mv, x.fe].join(',')].join(';');
function xhParse(s) {
  const p = s.trim().replace(/^#/, '').split(';'); if (p.length < 6 || !/^[0-9a-f]{6}$/i.test(p[0])) return null;
  const n = i => p[i].split(',').map(Number); if ([1, 2, 3, 4, 5].some(i => n(i).some(isNaN))) return null;
  const [ol, olO, olT] = n(1), [dot, dotT, dotO] = n(2), [mv, fe] = n(5);
  return { c: '#' + p[0], ol, olO, olT, dot, dotT, dotO, in: n(3), out: n(4), mv, fe };
}

/* ---------------- input ---------------- */
// Raw input (no Windows pointer acceleration) when the browser supports it; plain pointer lock otherwise.
let rawInput = false, noRaw = false, primed = 0;
/* A browser lets a page catch the mouse only after a click, but gives it back without one if the page itself had let go of it. An online round starts whenever the partner is ready: so the mouse is caught at the click before that and let go at once. */
function primeMouse() { if (TOUCH) return; primed = 1; lockPointer(); }
function lockPointer() {
  if (TOUCH) { showPause(false); return; }
  const plain = () => { try { const r = canvas.requestPointerLock(); rawInput = false; if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  if (noRaw) return plain(); // this machine does not know raw input: not to be asked again every time
  try { const r = canvas.requestPointerLock({ unadjustedMovement: true }); if (r && r.then) r.then(() => { rawInput = true; }, e => { noRaw = !!e && e.name === 'NotSupportedError'; plain(); }); else plain(); } catch (e) { plain(); }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) { fullScreen(); if (primed && state === 'menu') { primed = 0; document.exitPointerLock(); return; } primed = 0; if (ON) ON.caught = true; showPause(false); }
  else if (state === 'play' || state === 'buy' || FIN && state === 'over') showPause(true);
});
function showPause(on) { const go = !!ON && !TOUCH && !ON.caught; if (on && TOUCH) FG.drop(); $('pause').classList.toggle('go', go); $('pause').firstElementChild.textContent = go ? 'BẤM CHUỘT ĐỂ VÀO TRẬN' : ON ? 'TRẬN VẪN ĐANG CHẠY' : 'TẠM DỪNG'; if (AC && on && FIN && !ON) AC.suspend(); $('pause').classList.toggle('on', on); if (!on) wakeSound(); if (on) $('pInfo').textContent = 'Đang chạy ' + Math.round(STAGE.fps) + ' khung hình mỗi giây · độ nét ' + STAGE.ratio.toFixed(2).replace('.', ',') + (STAGE.Q ? '' : ' · đồ họa nhẹ'); }
canvas.addEventListener('mousedown', e => { if (!locked() && (state === 'play' || state === 'buy')) { audioInit(); lockPointer(); } });
/* A browser hands out the mouse again only about a second after Esc. So on a computer the pause stays until the mouse is really caught ('pointerlockchange' takes it away), or the match would go on without it (v25) */
let catching = 0; const needsMouse = () => state === 'play' || state === 'buy' || state === 'over'; function catchMouse() { const t0 = performance.now(), id = ++catching, go = () => { if (id !== catching || !$('pause').classList.contains('on') || document.pointerLockElement) return; if (!needsMouse() || performance.now() - t0 > 2600) return showPause(false); lockPointer(); setTimeout(go, 320); }; go(); }
$('resume').onclick = () => { audioInit(); if (TOUCH) { if (state !== 'duel') lockPointer(); showPause(false); } else if (needsMouse()) catchMouse(); else { fullScreen(); showPause(false); } }; $('dPs').onclick = () => { if (!ON && duel && !duel.locked) { SFX.click(); showPause(true); } };
$('pause').addEventListener('click', e => { if (e.target === $('pause') && $('pause').classList.contains('go')) { audioInit(); lockPointer(); } }); // 'go': nothing but the mouse is missing
$('quit').onclick = () => { if (ON) return netLeave(); store.set('solo', null); state = 'menu'; clearFx(); duel = null; ['duel', 'dead'].forEach(i => $(i).classList.remove('on')); showPause(false); $('hud').style.display = 'none'; $('menu').classList.add('on'); enemies.forEach(e => bury(e.g)); enemies = []; };
$('quit').addEventListener('click', e => { const b = $('quit'); if (b.sure) return; e.stopImmediatePropagation(); b.sure = true; b.textContent = 'BẤM LẦN NỮA ĐỂ RỜI TRẬN'; setTimeout(() => { b.sure = false; b.textContent = 'VỀ SẢNH'; }, 3000); }, true);
document.addEventListener('mousemove', e => {
  if (VFX.CAM.on || !locked() || !(state === 'play' || state === 'buy' || state === 'over')) return;
  const mx = e.movementX, my = e.movementY;
  if (!rawInput && (Math.abs(mx) > 300 || Math.abs(my) > 300)) return; // drop the spurious jumps some browsers send without raw input
  const k = 0.07 * Math.PI / 180 * S.sens * (1 + (S.adsSens * ADS_K - 1) * P.ads);
  P.yaw -= mx * k; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch - e.movementY * k));
});
document.addEventListener('mousedown', e => {
  if (TOUCH) return; const code = 'Mouse' + e.button; // a finger is no mouse: some browsers send a click after a touch, and the rifle went off with every ability
  if (capture) { e.preventDefault(); capture(code); return; }
  keys[code] = true; if (FIN && FIN.cine) { skipFin(); return; }
  if (locked() && inHand()) pressAct(actOf(code));
});
document.addEventListener('mouseup', e => { keys['Mouse' + e.button] = false; });
document.addEventListener('contextmenu', e => { if (state !== 'menu' || TOUCH || document.pointerLockElement) e.preventDefault(); });
document.addEventListener('wheel', e => { if (inHand() && locked()) switchWeapon(P.weapon === 'gun' ? 'knife' : 'gun'); }, { passive: true });
const inHand = () => state === 'play' || state === 'buy' || state === 'over', SHOWY = ['gun', 'knife', 'inspect']; // weapons may be changed and shown off while a round is about to begin or has just ended
function pressAct(act) {
  if (!act || VFX.CAM.on || state !== 'play' && !SHOWY.includes(act)) return;
  if (act === 'fire') attack(false);
  if (act === 'ads' && P.weapon === 'knife') attack(true);
  if (act === 'gun') switchWeapon('gun');
  if (act === 'knife') switchWeapon('knife');
  if (act === 'ab1' || act === 'ab2' || act === 'ab3') useAbility(act);
  if (act === 'ult') useUlt();
  if (act === 'reload') startReload();
  if (act === 'inspect') startFlourish();
  if (act === 'jump') { P.jq = gtime; if (TOUCH && CLB.can) P.auto = .8; } // walk.js jumps as soon as there is ground, and climbs when there is an edge
}
document.addEventListener('keydown', e => {
  const k = e.code; if (!e.repeat) (keys._downAt || (keys._downAt = {}))[k] = performance.now(); keys[k] = true;
  if (capture) { e.preventDefault(); keys[k] = false; capture(k); return; }
  if (k === 'Escape' && document.pointerLockElement && document.fullscreenElement) { document.exitPointerLock(); return; } // the browser left Esc to the game: the mouse comes free, and that is the pause
  if (state === 'duel') { const p = $('pause').classList.contains('on'); if (k === 'Escape' && !ON && duel && !duel.locked) { if (!e.repeat) showPause(!p); return; } if (p && !ON) { e.preventDefault(); return; } duelKey(e, k, actOf(k, true)); return; }
  if (FIN && FIN.cine) { if (!e.repeat && (k === 'Space' || k === 'Enter')) skipFin(); return; }
  const act = actOf(k);
  if (state === 'dead' && (k === 'Space' || k === 'Enter')) { $('deadNext').click(); return; }
  if (!inHand()) return;
  if (!e.repeat) pressAct(act);
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function fwd() { return new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); }
function wishDir() {
  const f = fwd(), r = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), d = new THREE.Vector3();
  if (K('fwd')) d.add(f); if (K('back')) d.sub(f); if (K('right')) d.add(r); if (K('left')) d.sub(r); if (TM.m) d.addScaledVector(f, -TM.y).addScaledVector(r, TM.x);
  return d.lengthSq() ? d.normalize() : d;
}
let gunSnd = null; const gunSound = (k, o) => { SHOTS.stop(gunSnd, .06); return gunSnd = SHOTS.one(skin.id, k, o); }; // drawing, reloading, looking at the rifle: one at a time
function startReload() { if (P.weapon !== 'gun' || P.reload > 0 || P.ammo === 25 || P.reserve <= 0) { if (TOUCH && P.weapon === 'gun' && P.ammo === 25) startFlourish(); return; } P.reload = 1.8; gunSound('reload') || SFX.reload(); hudAll(); }

/* ---------------- shooting & duels ---------------- */
const ray = new THREE.Raycaster(), UP = new THREE.Vector3(0, 1, 0);
const ADS_FOV = 32, ADS_K = Math.tan(ADS_FOV * Math.PI / 360) / Math.tan(46 * Math.PI / 360); // 2.5x zoom; ADS_K keeps the aiming speed felt on screen as it was with the original 1.7x
/* How far a bullet may stray from the crosshair (v26, the user: "khi đứng yên thì đường đạn ổn định vào tâm ngắm", on the move it strays by chance, "giống như CS2 hoặc Valorant"). Half angle of a cone in radians.
   On the ground and slower than STILL (a quarter of the running speed): 0, every bullet goes where the crosshair is, shot after shot. Walking about 2 degrees, running 6, crouched .8; most in the air, and for a moment after a hard landing. The crosshair opens with it. */
const STILL = 1.7, LANDED = .2;
function spread() {
  const sp = Math.hypot(P.vel.x, P.vel.z); let s = sp <= STILL ? 0 : sp < 3.1 ? (sp - STILL) * .025 : Math.min(.16, .035 + (sp - 3.1) * .0205);
  if (P.crouch > .5) s *= .6; if (!P.ground) s = Math.max(s, .2); else if (P.sway > 0) s = Math.max(s, .12 * P.sway / LANDED);
  return s * (1 + .2 * Math.min(2.5, Math.max(0, P.recoil - 1))) * (1 - .5 * P.ads);
}
function aimPoint(maxD, minD = 0) {
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ'));
  ray.set(camera.position, dir); ray.far = maxD;
  const h = ray.intersectObjects(solid.concat(floor), false)[0];
  let d = h ? h.distance - .4 : maxD; if (d < minD) { const f = Math.max(.05, Math.hypot(dir.x, dir.z)); ray.set(camera.position, new THREE.Vector3(dir.x / f, 0, dir.z / f)); ray.far = minD * f + .5; const q = ray.intersectObjects(solid, false)[0]; d = Math.max(d, q ? Math.min(minD, Math.max(.5, q.distance - .5) / f) : minD); } // never behind a wall one stands close to
  const p = camera.position.clone().addScaledVector(dir, d); p.y = 0;
  p.x = Math.max(-HALF, Math.min(HALF, p.x)); p.z = Math.max(-HALF, Math.min(HALF, p.z)); return p;
}
function inView(e, maxA) { const rel = angDiff(Math.atan2(e.g.position.x - P.pos.x, e.g.position.z - P.pos.z) + Math.PI, P.yaw); return Math.abs(rel) < maxA; }
function blindEnemies(cone, dur) {
  let n = 0, hitI = null; eyeP.set(P.pos.x, P.pos.y + 1.5, P.pos.z);
  for (const e of enemies) if (e.alive && (!cone || (inView(e, 1.0) && e.g.position.distanceTo(P.pos) < 40 && los(eyeP, eyeE.set(e.g.position.x, 1.6, e.g.position.z))))) { e.blind = dur; e.detect = 0; n++; (hitI = hitI || []).push(enemies.indexOf(e)); CAST.hit(e.g.position, dur > 5); }
  if (hitI) net('blind', hitI, dur);
  return n;
}
const later = []; // what happens as soon as something thrown has landed: { t: seconds, f }
const handAt = () => new THREE.Vector3(-.28, -.24, -.55).applyQuaternion(camera.quaternion).add(camera.position), lookDir = () => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
function throwTo(p, col, f, from) { const D = CAST.toss(from || handAt(), new THREE.Vector3(p.x, .15, p.z), col, col === 0xd9a830); if (!from) { VW.toss && VW.toss(); SFX.toss(); } later.push({ t: D, f }); }
function useAbility(k) {
  const a = agent.ab.find(x => x.k === k); if (!a) return;
  if (a.afterKill) { if (gtime - AB.killT > 4 || AB.tok[k]) { feed('Chỉ dùng được ngay sau khi hạ địch', true); return; } AB.tok[k] = true; }
  else { if ((AB.ch[k] | 0) <= 0) return; AB.ch[k]--; }
  const col = agent.look.accent;
  switch (a.type) {
    case 'dash': P.dash = .2; { const d = wishDir(); P.dashDir.copy(d.lengthSq() > 0 ? d : fwd()); } SFX.dash(); $('dash').style.opacity = 1; break;
    case 'updraft': P.vel.y = 10.5; P.ground = false; SFX.dash(); break;
    case 'smoke': { const p = aimPoint(a.big ? 40 : 28, 4), r = a.big ? 4.3 : 3.4, t = a.big ? 9 : 7; throwTo(p, col, () => { spawnSmoke(p, r, t, col); SFX.smoke(); }); net('smoke', r2(p.x), r2(p.z), r, t, col); } break;
    case 'wall': { const p = aimPoint(14, 3); spawnWall(p, col); net('wall', r2(p.x), r2(p.z), col, Math.abs(Math.sin(P.yaw)) > Math.abs(Math.cos(P.yaw)) ? 1 : 0); } SFX.wall(); break;
    case 'blind': { const n = blindEnemies(true, 3); if (agent.id === 'bacho') { SFX.roar(); shake = Math.max(shake, .30); CAST.roar(camera.position, lookDir(), true); } else { SFX.flash(); ray.set(camera.position, lookDir()); ray.far = 15; const h = ray.intersectObjects(solid.concat(floor), false)[0]; CAST.flare(handAt(), lookDir(), Math.max(1.5, h ? h.distance - .8 : 15), true); } feed(n ? `${a.name}: ${n} địch bị lóa` : `${a.name}: không trúng ai`, !n); break; }
    case 'stealth': P.stealth = 4; SFX.stealth(); break;
    case 'shield': P.shield = true; SFX.shield(); feed(a.name + ': đỡ được 1 câu sai'); break;
    case 'slow': { const p = aimPoint(22, 2); throwTo(p, col, () => { spawnZone(p, 5, 9, col); SFX.smoke(); }); net('slow', r2(p.x), r2(p.z), col); } break;
    case 'radar': radarT = 5; SFX.radar(); break;
    case 'mark': { const e = enemies.filter(x => x.alive && !x.marked).sort((x, y) => x.g.position.distanceTo(P.pos) - y.g.position.distanceTo(P.pos))[0]; if (e) { e.marked = true; net('mark', enemies.indexOf(e)); feed(`${a.name}: ${esc(e.name)}`); } SFX.radar(); break; }
  }
  hudAll();
}
function useUlt() {
  const u = agent.ult; if (AB.ult < u.cost || AB.ultOn) return;
  AB.ult = 0; AB.ultOn = true; SFX.ult();
  if (u.type === 'twoOpt') AB.two = true;
  if (u.type === 'time') AB.timeMul = 1.6;
  if (u.type === 'revive') AB.revive = true;
  if (u.type === 'blindAll') { blindEnemies(false, 8); SFX.brush(); ray.set(camera.position, lookDir()); ray.far = 9; const h = ray.intersectObjects(solid.concat(floor), false)[0]; CAST.stroke(camera.position, lookDir(), true, h ? h.distance : 9); }
  banner(u.name.toUpperCase(), u.desc, 'win'); hudAbil();
}
const RAYS = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); // the invisible ball that blocks bullets and eyes
const dense = () => smokes.filter(s => s.t > 0).map(s => s.m); // the smokes nobody can see or shoot through
function spawnSmoke(p, r, dur, col) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), RAYS), v = FX.smoke(col, r); m.visible = false; m.userData.soft = true;
  m.position.set(p.x, r * .55, p.z); m.scale.setScalar(.01); scene.add(m, v); smokes.push({ m, v, r, t: dur, max: dur }); FX.smokeStep(v, camera, m.position, r, .01, 1);
}
function spawnWall(p, col, az) {
  const alongZ = az != null ? az : Math.abs(Math.sin(P.yaw)) > Math.abs(Math.cos(P.yaw));
  const sx = alongZ ? .6 : 6, sz = alongZ ? 6 : .6, h = 3.2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz)), g = FX.wall(m, col, sx, sz, h); m.userData.soft = true;
  m.position.set(p.x, h / 2, p.z); m.castShadow = true; scene.add(m);
  const b = { x: p.x, z: p.z, hx: sx / 2, hz: sz / 2, y0: 0, top: h, t: 'w', m: 'stone', temp: true }; boxes.push(b); solid.push(m); walls.push({ m, b, g, t: 12 });
}
function spawnZone(p, r, dur, col) { const m = FX.zone(r, col); m.position.set(p.x, .04, p.z); scene.add(m); zones.push({ m, r, t: dur }); }
const dropZone = z => { scene.remove(z.m); z.m.geometry.dispose(); }, dropWall = w => { scene.remove(w.m); w.m.geometry.dispose(); boxes.splice(boxes.indexOf(w.b), 1); solid.splice(solid.indexOf(w.m), 1); };
function clearFx() {
  later.length = 0;
  endKills();
  smokes.forEach(s => scene.remove(s.m, s.v)); smokes.length = 0; zones.forEach(dropZone); zones.length = 0; walls.forEach(dropWall); walls.length = 0;
}
function updateFx(dt) {
  for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].f();
  for (let i = smokes.length - 1; i >= 0; i--) { const s = smokes[i]; s.t -= dt; { const k = Math.min(1, (s.max - s.t) * 2.5); s.m.scale.setScalar(k * (2 - k)); } if (s.t <= -.45) { scene.remove(s.m, s.v); smokes.splice(i, 1); } }
  for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i], k = z.m.material.uniforms.k; z.t -= dt; k.value = Math.min(1, k.value + dt * 3, z.t * 3); if (z.t <= 0) { dropZone(z); zones.splice(i, 1); } }
  for (let i = walls.length - 1; i >= 0; i--) { const w = walls[i]; w.t -= dt; w.g.value = Math.min(1, w.g.value + dt * 5, w.t * 5); if (w.t <= 0) { dropWall(w); walls.splice(i, 1); } }
  if (P.stealth > 0) { P.stealth -= dt; if (P.stealth <= 0) hudAbil(); }
}
function attack(heavy) { if (P.swap > .15 || P.climb) return; P.weapon === 'knife' ? knifeAttack(heavy) : (!heavy && fire()); }
function switchWeapon(w) {
  if (P.weapon === w || !inHand() || ON && ON.dead) return;
  P.weapon = w; P.swap = .35; P.reload = 0; hudAll(); if (w !== 'knife') DV.stop(0); SHOTS.stop(gunSnd, .06); if (w === 'gun' ? !gunSound('draw') : !DV.play('draw')) SFX.draw(w);
}
/* Y: the rifle is looked at from all sides, the blade dances */
function startFlourish() {
  if (!inHand() || P.swap > 0 || ON && ON.dead) return; if (P.weapon === 'gun') { if (P.reload <= 0 && P.ads < .3 && VW.name !== 'inspect' && VW.play && VW.play('inspect')) gunSound('inspect'); return; } // the rifle is looked at from all sides
  if (P.swing > 0) return; if (!DV.ready) VW.turn(); else if (DV.name !== 'dance') move3(2);
}
function knifeAttack(heavy) {
  if (P.knifeCD > 0) return;
  P.knifeCD = heavy ? .9 : .45; P.swing = 1; P.swingHeavy = heavy; if (!move3(heavy ? 1 : 0)) SFX.slash(heavy);
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ'));
  ray.set(camera.position, dir); ray.far = heavy ? 3.2 : 2.6;
  const h = ray.intersectObjects(solid.concat(enemies.filter(e => e.alive).map(e => e.hit)), false)[0];
  if (!h) return;
  if (h.object.userData.enemy) { duelKnife = true; startDuel(h.object.userData.enemy, 'easy'); }
  else { const m = h.object.userData.m; m && m !== 'stone' && m !== 'tile' ? SFX.thud(m) : SFX.clink(); if (!h.object.userData.soft) FX.hit(h.point, h.face.normal, 'knife', m); }
}
let duelKnife = false, strays = 0; // strays: shots fired on the run one after the other, without a hit
function fire() {
  if (P.reload > 0 || P.fireCD > 0 || P.climb) return;
  if (P.ammo <= 0) { P.fireCD = .3; SFX.empty(); startReload(); return; }
  const kick = P.recoil * .006; P.ammo--; P.fireCD = 0.115; P.recoil = Math.min(P.recoil + 1, 6);
  if (VW.name === 'inspect' || VW.name === 'draw') SHOTS.stop(gunSnd, .06); SHOTS.shot(skin.id) || SFX.shot();
  const s = spread(), r = Math.tan(s * Math.sqrt(Math.random())), a = rnd(0, 2 * Math.PI); // anywhere in the cone, no place likelier than another
  const dir = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -1).normalize().applyEuler(new THREE.Euler(P.pitch + kick, P.yaw, 0, 'YXZ')); // where the crosshair is, also while the rifle climbs
  ray.set(camera.position, dir); ray.far = 200;
  const targets = solid.concat(floor, dense(), enemies.filter(e => e.alive).map(e => e.hit));
  const h = ray.intersectObjects(targets, false)[0];
  const end = h ? h.point : camera.position.clone().addScaledVector(dir, 80);
  shotLook(end); if (h) { const u = h.object.userData; if (u.enemy) FX.hit(h.point, dir.clone().negate(), 'body'); else if (!u.soft) { const heap = soil(h.point, dir); FX.hit(h.point, heap || h.object === floor ? UP : h.face.normal, 'wall', heap ? mapDef.id === 'tuyet' ? 'snow' : 'sand' : h.object === floor ? under(h.point.x, h.point.z, 0) : u.m); } }
  if (ON) { ON.sn++; ON.se = [r2(end.x), r2(end.y), r2(end.z)]; }
  strays = s < .06 || h && h.object.userData.enemy ? 0 : strays + 1; if (strays === 7 && (S.stillTip | 0) < 3) { S.stillTip = (S.stillTip | 0) + 1; saveS(); feed('Đứng yên rồi bắn thì đạn vào đúng tâm ngắm'); }
  if (P.ammo === 0) startReload(); hudAmmo();
  for (const e of enemies) if (e.alive && e.blind <= 0 && e.g.position.distanceTo(P.pos) < 28) { e.at = 0; e.alerted = 3; e.detect = Math.min(.9, e.detect + .25); }
  if (h && h.object.userData.enemy) {
    const e = h.object.userData.enemy, head = h.point.y - e.g.position.y > (e.cr ? 1.05 : 1.5);
    startDuel(e, head || e.marked || e.blind > 0 ? 'easy' : 'mid');
  }
}
/* what a shot looks like: kick, muzzle flash, streak, cartridge case */
const TIP = new THREE.Vector3(0, .055, -.545), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
function shotLook(end) {
  VW.fire(); VW.muzzle(camera, v1, TIP); v2.subVectors(end, v1).normalize(); SHOTS.look(skin.id, v1, end, v1.distanceTo(end) < 60); FX.muzzle(v1, v2, true); flashOf(skin.id);
  if (P.ads < .6) { v3.set(rnd(1.3, 2), rnd(1.4, 2.2), rnd(-.2, .5)).applyQuaternion(camera.quaternion).add(P.vel); FX.shell(VW.port(camera, v2, TIP), v3); }
}
// somebody else shoots: from the tip of their rifle to a point
// the light of a muzzle has the colour of the rifle's fire
const flashOf = id => { const c = id && SHOTS.LOOK[id]; WORLD.U.flC.value.setRGB(...(c && id !== 'std' ? c[1] : [1, .60, .26])); };
function bodyShot(g, end, color, id) { const G = g.userData.P3; if (G) G.gun.localToWorld(v1.copy(TIP)); else v1.set(g.position.x, g.position.y + 1.35, g.position.z); PEOPLE.kick(g); id ? SHOTS.look(id, v1, end) : FX.streak(v1, end, color); FX.muzzle(v1, v2.subVectors(end, v1).normalize()); flashOf(id); }
const foeShot = e => bodyShot(e.g, v3.set(P.pos.x + rnd(-.35, .35), P.pos.y + rnd(.9, 1.5), P.pos.z + rnd(-.35, .35)), 0xffd9a0);

/* ---------------- duels ---------------- */
function applyTwo(q) {
  if (q.kind === 'mcq') q.opts.filter(o => !o.ok).slice(0, 2).forEach(o => o.gone = true);
  if (q.kind === 'match') q.done.push(q.left[0].i);
  if (q.kind === 'order') q.got.push(q.chunks.findIndex(c => !c.i));
  if (q.kind === 'type') q.showPy = true;
}
function newDuelQ(tier, mul = 1, given) {
  $('duel').classList.remove('tell');
  const q = given || makeQ(tier); let t = q.time * AB.timeMul * mul;
  if (AB.two) { applyTwo(q); if (q.kind !== 'mcq') t *= 1.3; }
  duel.q = q; duel.t = duel.tmax = t; duel.locked = false; duel.lastTick = 99;
  duel.readyAt = performance.now() + GUARD_MS; duel.lim = duel.readyAt - duel.at + t * 1000; renderDuel(); $('duel').classList.add('wait');
}
// Anti-misclick: answers are ignored until GUARD_MS passed AND the mouse button was pressed again after that.
const GUARD_MS = 900; let downAt = 0;
const duelReady = () => duel && performance.now() >= duel.readyAt;
document.addEventListener('mousedown', () => { downAt = performance.now(); }, true);
function startDuel(e, tier, from) { // from = the other player hit us: { did, q: their question, or null when we were shot in the back }
  if (state !== 'play') return;
  const pvp = !!ON && ON.mode === 'duel', back = pvp && !from && netBack(e);
  state = 'duel'; e.wasDueling = true; $('learn').classList.remove('show');
  duel = { e, tier, from, back, same: pvp && (from ? !!from.q : !back), at: performance.now() };
  newDuelQ(tier, 1, from && from.q); if (ON) netStartDuel(e, from && from.did);
  if (tier === 'easy' && !from) M.ambush++;
  const d = new THREE.Vector3().subVectors(e.g.position, P.pos);
  aimLerp = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(1.55 - (P.crouch > .5 ? 1.05 : 1.6), Math.hypot(d.x, d.z)), t: 0, y0: P.yaw, p0: P.pitch };
  e.yaw = Math.atan2(P.pos.x - e.g.position.x, P.pos.z - e.g.position.z) + Math.PI;
  tier === 'easy' && !from ? SFX.ambush() : SFX.alert(); if (tier === 'hard') { SFX.enemyShot(); shake = .25; if (!e.peer) foeShot(e); }
  $('dPs').hidden = !!ON; $('turnTip').classList.remove('on'); $('duel').classList.add('on'); if (TOUCH) FG.drop(); // both hands are needed for the answer
  document.exitPointerLock && document.exitPointerLock();
}
function renderDuel() {
  const { q, tier } = duel, T = TIER[tier];
  const ty = $('dTy'); ty.textContent = (duel.from && tier !== 'hard' ? TIER.mid.label : T.label) + ' · ' + duel.e.name; ty.className = 'ty t ' + T.cls;
  $('duel').querySelector('.box').className = 'box ' + tier + ' q-' + q.kind;
  const B = $('dBody'); let h = `<div id="qtext">${esc(q.prompt)}<span id="qtag"></span></div>`;
  if (q.kind === 'mcq') {
    if (q.big) h += `<div id="qbig" class="${q.bigVi ? 'sent' : 'zh' + (q.sent ? ' sent' : '')}">${esc(q.big)}</div>` + (q.vi ? `<div class="vi">${esc(q.vi)}</div>` : '');
    h += `<div id="opts">${q.opts.map((o, i) => `<button data-i="${i}" class="${o.gone ? 'gone' : ''}"><b>${i + 1}</b><span class="${o.zh ? 'zh' : ''}">${esc(o.t)}</span></button>`).join('')}</div>`;
  } else if (q.kind === 'type') {
    const [a, b] = q.big.split('＿＿＿');
    h += `<div id="qbig" class="zh sent">${esc(a)}<span class="blank">${esc(q.comp) || '＿＿＿'}</span>${esc(b || '')}</div><div class="vi">${esc(q.vi)}</div>
      <div class="hint">Nghĩa: ${esc(q.hint)}${q.showPy ? ` · Pinyin: <b>${esc(q.w.p)}</b>` : ''}</div>
      <div class="row"><input id="pyIn" class="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ pinyin không dấu, vd: juran"><button class="sbtn" data-act="submit">${TOUCH ? 'Bắn' : 'Bắn (Enter)'}</button></div>
      <div id="cands"></div><div class="small">Space hoặc 1–9 chọn chữ · Backspace khi ô trống để xóa chữ · Enter để nộp</div>`;
  } else if (q.kind === 'match') {
    h += `<div class="match"><div>${q.left.map((x, i) => `<button data-l="${x.i}" class="zh ${q.done.includes(x.i) ? 'ok' : q.sel === x.i ? 'sel' : ''}"><b>${i + 1}</b>${esc(x.t)}</button>`).join('')}</div><div>${q.right.map((x, i) => `<button data-r="${x.i}" class="${q.done.includes(x.i) ? 'ok' : ''}"><b>${'ABCD'[i]}</b>${esc(x.t)}</button>`).join('')}</div></div><div class="small">Phím 1–4 chọn từ, A–D chọn nghĩa</div>`;
  } else if (q.kind === 'order') {
    h += `<div class="vi">${esc(q.vi)}</div><div id="qbig" class="zh sent built">${q.got.map((j, n) => `<button data-u="${n}" class="zh" aria-label="Gỡ ${esc(q.chunks[j].t)}">${esc(q.chunks[j].t)}</button>`).join('') || '…'}</div>
      <div id="opts" class="chunks">${q.chunks.map((c, i) => `<button data-o="${i}" class="zh ${q.got.includes(i) ? 'gone' : ''}"><b>${i + 1}</b><span>${esc(c.t)}</span></button>`).join('')}</div><div class="hint">${TOUCH ? 'Xếp đủ cả câu mới chấm. Chạm vào mảnh đã xếp để gỡ ra.' : 'Phím 1–9 chọn mảnh, Backspace gỡ mảnh cuối. Xếp đủ cả câu mới chấm.'}</div>`;
  }
  B.innerHTML = h; duelTag();
  if (q.kind === 'type') { const I = $('pyIn'); if (!duelReady()) I.readOnly = true; I.addEventListener('input', () => drawCands()); I.addEventListener('keydown', typeKey); drawCands();
    if (TOUCH) { I.inputMode = 'none'; I.readOnly = true; I.tabIndex = -1; const pad = document.createElement('div'); pad.id = 'pad'; pad.innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm<'].map(r => '<div>' + [...r].map(c => `<button data-pk="${c === '<' ? 'del' : c}">${c === '<' ? '⌫' : c}</button>`).join('') + '</div>').join(''); B.append(pad); }
  }
}
function duelTag(t) { const g = $('qtag'); if (g) g.textContent = t || (duel.same ? 'Hai người cùng một câu' : duel.back ? 'Bắn sau lưng: đối thủ gặp câu khó hơn' : duel.from && duel.tier === 'hard' ? 'Bị bắn từ sau lưng: câu khó hơn' : ''); }
function drawCands() { const q = duel && duel.q; if (!q || q.kind !== 'type') return; const s = $('pyIn').value; q.cands = imeCands(s); $('cands').innerHTML = q.cands.map((c, i) => `<button data-c="${i}" class="zh">${TOUCH ? '' : `<b>${i + 1}</b>`}${esc(c)}</button>`).join(''); $('cands').scrollLeft = 0; }
function pickCand(i) { const q = duel.q; const c = q.cands && q.cands[i]; if (!c) return false; q.comp += c; $('pyIn').value = ''; SFX.typeKey(); refreshBlank(); drawCands(); return true; }
function refreshBlank() { const b = $('dBody').querySelector('.blank'); if (b) b.textContent = duel.q.comp || '＿＿＿'; }
function typeKey(e) {
  const q = duel && duel.q; if (!q || duel.locked || e.key === 'Escape') return; const I = e.target;
  e.stopPropagation(); if (!ON && $('pause').classList.contains('on')) { e.preventDefault(); return; }
  if (/^[1-9]$/.test(e.key) && I.value) { e.preventDefault(); pickCand(+e.key - 1); return; }
  if (e.key === ' ') { e.preventDefault(); if (I.value) pickCand(0); return; }
  if (e.key === 'Backspace' && !I.value && q.comp) { e.preventDefault(); q.comp = [...q.comp].slice(0, -1).join(''); refreshBlank(); return; }
  if (e.key === 'Enter') { e.preventDefault(); submitType(); return; }
  SFX.typeKey();
}
function submitType() {
  const q = duel.q, I = $('pyIn');
  if (I.value) { if (/[\u3400-\u9fff]/.test(I.value)) { q.comp += I.value.replace(/[^\u3400-\u9fff]/g, ''); I.value = ''; } else pickCand(0); }
  if (!q.comp) return;
  refreshBlank(); resolve(q.comp === q.w.f, q.comp);
}
$('dBody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || state !== 'duel' || !duel || duel.locked) return;
  if (!duelReady() || downAt < duel.readyAt) return;
  const q = duel.q;
  if (b.dataset.i != null) answer(+b.dataset.i);
  else if (b.dataset.c != null) { pickCand(+b.dataset.c); if (!TOUCH) $('pyIn').focus(); }
  else if (b.dataset.pk) { const I = $('pyIn'); if (b.dataset.pk !== 'del') I.value += b.dataset.pk; else if (I.value) I.value = I.value.slice(0, -1); else { q.comp = [...q.comp].slice(0, -1).join(''); refreshBlank(); } SFX.typeKey(); drawCands(); }
  else if (b.dataset.act === 'submit') submitType();
  else if (b.dataset.l != null) { const i = +b.dataset.l; if (!q.done.includes(i)) { q.sel = i; SFX.click(); renderDuel(); } }
  else if (b.dataset.r != null) matchPick(+b.dataset.r);
  else if (b.dataset.o != null) orderPick(+b.dataset.o);
  else if (b.dataset.u != null) orderBack(+b.dataset.u);
});
function matchPick(r) {
  const q = duel.q; if (q.sel < 0 || q.done.includes(r)) return;
  if (r === q.sel) { q.done.push(r); q.sel = -1; SFX.typeKey(); renderDuel(); if (q.done.length === q.left.length) resolve(true); }
  else { q.w = q.ws[q.sel]; resolve(false, q.left.find(x => x.i === q.sel).t + ' ≠ ' + q.right.find(x => x.i === r).t); }
}
function orderPick(i) {
  const q = duel.q; if (!q.chunks[i] || q.got.includes(i)) return; q.got.push(i); SFX.typeKey(); renderDuel(); if (q.got.length < q.chunks.length) return;
  const s = q.got.map(j => q.chunks[j].t).join(''), right = q.ro.ok.includes(s); $('dBody').querySelector('.built').classList.add(right ? 'ok' : 'no'); resolve(right, s);
}
function orderBack(n) { const q = duel.q; q.got.splice(n, 1); SFX.typeKey(); renderDuel(); }
function duelKey(e, k, act) {
  const q = duel && duel.q; if (!q || duel.locked) return;
  if (e.repeat || !duelReady() || (keys._downAt && keys._downAt[k] < duel.readyAt)) return;
  if (q.kind === 'mcq') { const ai = ['a1', 'a2', 'a3', 'a4'].indexOf(act); if (ai >= 0) answer(ai); else if (/^Numpad[1-4]$/.test(k)) answer(+k[6] - 1); }
  else if (q.kind === 'match') { if (/^Digit[1-4]$/.test(k)) { const x = q.left[+k[5] - 1]; if (x && !q.done.includes(x.i)) { q.sel = x.i; renderDuel(); } } const r = 'ABCD'.indexOf(k.replace('Key', '')); if (/^Key[A-D]$/.test(k) && q.right[r]) matchPick(q.right[r].i); }
  else if (q.kind === 'order') { if (/^Digit[1-9]$/.test(k)) orderPick(+k[5] - 1); else if (k === 'Backspace' && q.got.length) orderBack(q.got.length - 1); }
  else if (q.kind === 'type' && document.activeElement !== $('pyIn')) $('pyIn').focus();
}
function answer(i) {
  if (!duel || duel.locked) return;
  const o = duel.q.opts[i]; if (!o || o.gone) return;
  const btns = $('opts').children;
  btns[i].classList.add(o.ok ? 'ok' : 'no');
  if (!o.ok) Array.from(btns).forEach((b, j) => { if (duel.q.opts[j].ok) b.classList.add('ok'); });
  resolve(o.ok, o.t);
}
function resolve(ok, chosen) {
  audioInit();
  const q = duel.q, D = duel; duel.locked = true; duel.ms = Math.round(Math.min(!ok && chosen == null ? 1e9 : performance.now() - duel.at, duel.lim)); // how long this player needed, on their own clock
  if (ok) {
    M.right++; (q.ws || [q.w]).forEach(w => { MISS[w.w] = Math.max(0, (MISS[w.w] || 0) - 1); }); store.set('miss', MISS);
    setTimeout(() => { if (duel === D && !(ON && netHold(true))) winDuel(); }, 300); if (!TOUCH) lockPointer(); return;
  }
  SFX.wrong(); M.wrong++; M.missed.push(q.kind === 'order' ? { w: q.ro.zh, p: '', m: q.ro.vi, l: q.ro.l, sent: true } : q.w);
  if (q.kind !== 'order') { MISS[q.w.w] = (MISS[q.w.w] || 0) + 1; store.set('miss', MISS); }
  if (P.shield) {
    P.shield = false; SFX.shieldBreak(); feed('Lá chắn đã vỡ! Câu hỏi mới', true); hudAll();
    const go = () => { if (duel === D && D.q === q) { duel.same = duel.back = false; newDuelQ(duel.tier, .85); } }; if (ON && ON.mode === 'duel') { if (q.kind !== 'order') learnCard(q.w, false); setTimeout(go, 800); return; } // against the other player the clock runs
    setTimeout(() => { if (duel !== D || D.q !== q) return; const w = q.kind === 'order' ? { w: q.ro.zh, p: '', m: q.ro.vi } : q.w; $('duel').classList.add('tell'); $('dBody').innerHTML = `<div id="qtext">Lá chắn đã đỡ cho bạn. Đáp án đúng là:</div><div id="qbig" class="zh ${w.w.length > 6 ? 'sent' : ''}">${esc(w.w)}</div><div class="vi"><b style="color:var(--teal)">${esc(w.p)}</b> ${esc(w.m)}</div>${w.s ? `<div class="zh" style="font-size:18px">${esc(w.s)}</div><div class="vi" style="margin-top:0">${esc(w.sv)}</div>` : ''}<div class="row"><button class="sbtn" id="shNext">CÂU TIẾP THEO</button></div>`; $('shNext').onclick = go; setTimeout(go, ON ? 7000 : 12000); }, 900);
  } else setTimeout(() => { if (duel === D && !(ON && netHold(false, chosen))) loseDuel(chosen); }, 700);
}
function timeoutDuel() { if (duel.q.kind === 'mcq') Array.from($('opts').children).forEach((b, j) => { if (duel.q.opts[j].ok) b.classList.add('ok'); }); resolve(false, null); }
function winDuel() {
  const { e, q } = duel; duel = null; $('duel').classList.remove('on');
  const kn = duelKnife; if (kn) { SFX.stab(); P.swing = 1; P.swingHeavy = true; move3(1); AB.ult = Math.min(agent.ult.cost, AB.ult + 1); feed('Hạ bằng ' + esc(melee.kind.toLowerCase()) + ': +1 điểm tối thượng'); } else if (SHOTS.shot(skin.id)) { SHOTS.shot(skin.id, { delay: .085 }); SHOTS.shot(skin.id, { delay: .17 }); } else SFX.burst();
  if (!kn) { const c = e.g.position.clone(); c.y += 1.25; for (let i = 0; i < 3; i++) setTimeout(() => { if (state !== 'play') return; const p = c.clone().add(v3.set(rnd(-.15, .15), rnd(-.2, .2), rnd(-.15, .15))); shotLook(p); FX.hit(p, v2.negate(), 'body'); }, i * 85); }
  duelKnife = false; killEnemy(e);
  learnCard(q.kind === 'order' ? { w: q.ro.zh, p: '', m: q.ro.vi } : q.w, true); setTimeout(() => speak(q.kind === 'order' ? q.ro.zh : q.w.w), 350);
  state = 'play';
  if (!locked()) lockPointer();
  setTimeout(() => { if (state === 'play' && !locked()) showPause(true); }, 500);
}
function killEnemy(e) {
  if (ON && ON.mode === 'coop') { if (!e.alive) return; net('kill', enemies.indexOf(e)); }
  e.alive = false; e.deathT = 0.001; e.ghost.visible = false; e.fx.visible = false; dropBody(e.g, P.pos.x, P.pos.z);
  crumb('kill'); M.kills++; M.rk++; AB.ult = Math.min(agent.ult.cost, AB.ult + 1);
  AB.killT = gtime; AB.tok = {};
  agent.ab.forEach(a => { if (a.refillOnKill) AB.ch[a.k] = Math.min(a.n, (AB.ch[a.k] | 0) + 1); });
  const ace = M.rk === M.rn && M.rn >= 3, last = enemies.every(x => !x.alive);
  slay(e.g, skin, { n: M.rk, last, ace }); killBanner(M.rk, ace, last);
  feed(`<b style="color:var(--teal)">Bạn</b> <span class="kgun" style="color:${skin.banner}">⟶</span> <span style="color:var(--red)">${esc(e.name)}</span>`);
  if (AB.ult === agent.ult.cost && !AB.ultOn) setTimeout(() => feed('Tối thượng sẵn sàng: ' + (TOUCH ? 'chạm ô ' + esc(agent.ult.name) : 'nhấn ' + esc(keyName(S.kb.ult)))), 900);
  hudAll(); setTimeout(hudAbil, 4100);
  if (!ON && enemies.every(x => !x.alive)) setTimeout(() => endRound(true, ace ? 'ACE! Hạ sạch đối thủ' : 'Đã hạ toàn bộ địch'), 1100);
}
/* ---- what the rifle skin does to whoever is down (kills.js): a short effect for every kill, a finisher with a camera of its own for the last enemy ----
   Looks and sound only. The round is already decided; only its announcement waits until the finisher is over. */
const KQ = [], BODIES = [], finDo = []; let FIN = null; // kills whose effect is about to begin; bodies being shown; what waits for the end of the finisher; the finisher that is running
if (!['auto', 'all', 'off'].includes(S.turn)) S.turn = 'auto'; S.fin = ['cine', 'spot'].includes(S.fin) ? S.fin : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'spot' : 'cine';
const FIN_LONG = 4.8, finLeft = () => FIN ? Math.max(.05, FIN.D - FIN.t) : KQ.some(k => k.last) ? FIN_LONG : 0, afterFin = f => finLeft() ? finDo.push(f) : f();
// how far the camera can go from p towards the angle a before something higher than a crate is in the way
const freeFrom = p => a => { const d = [Math.sin(a), Math.cos(a)]; let m = 9; for (const b of boxes) { if (b.top < p.y + 1.15) continue; const h = [b.hx + .28, b.hz + .28], o = [p.x - b.x, p.z - b.z]; if (Math.abs(o[0]) < h[0] && Math.abs(o[1]) < h[1]) continue; let t0 = 0, t1 = m; for (let i = 0; i < 2; i++) { if (Math.abs(d[i]) < 1e-5) { if (Math.abs(o[i]) > h[i]) t1 = -1; continue; } const u = (-h[i] - o[i]) / d[i], v = (h[i] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 < t1) m = t0; } return m; };
const panOf = p => { const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); return d < 1 ? 0 : Math.max(-1, Math.min(1, ((p.x - P.pos.x) * Math.cos(P.yaw) - (p.z - P.pos.z) * Math.sin(P.yaw)) / d)) * .8; };
/* g: the body; k: whose rifle skin; o.n: which kill of the round, o.last: the finisher, o.cine === false: never take the camera, o.far: heard from that far away */
function slay(g, k, o = {}) { KQ.push(Object.assign({ g, k: k || skin, n: 1, t: .15 }, o)); }
function slayNow(o) {
  const { g, k, n, last } = o, h = last && KILLS.has(k.id) ? SHOTS.one(k.id, 'fin', { vol: .95 }) : SHOTS.kill(k.id, n, { far: o.far }); if (!h) { SFX.kill(n, k); if (o.ace) setTimeout(() => SFX.ace(), 620); } else if (last && S.speak && h.C) { const v = h.g.gain, t = h.C.currentTime; v.setValueAtTime(.5, t); v.setValueAtTime(.5, t + 1.3); v.linearRampToValueAtTime(.95, t + 1.9); } // the word is spoken first
  const cine = last && o.cine !== false && S.fin === 'cine' && !$('dead').classList.contains('on'), w = KILLS.has(k.id) && (last || !FIN) && KILLS.go(k.id, g, { last, eye: camera.position.clone(), q: camera.quaternion.clone(), f0: camera.fov, free: freeFrom(g.position), cam: cine, say: BADGE.title }); if (w) BODIES.push(w.body);
  if (!last) return; if (!w) { if (!ON && state === 'over') endT = Math.min(endT, 3.2); return finDo.splice(0).forEach(f => f()); } smokes.forEach(s => { s.t = Math.min(s.t, .1); }); STAGE.hush(6); crumb('fin'); FIN = { t: 0, D: w.D, show: w, snd: h, cine, id: k.id }; if (cine) { document.body.classList.add('cine'); $('finSkip').textContent = TOUCH ? 'Chạm để bỏ qua' : 'Space hoặc chuột để bỏ qua'; keys[S.kb.ads] = false; $('bAds').classList.remove('on'); }
}
function stepKills(dt) { for (const q of KQ.slice()) if ((q.t -= dt) <= 0) { KQ.splice(KQ.indexOf(q), 1); slayNow(q); } if (FIN && (FIN.t += dt) >= FIN.D) endFin(); }
function endFin(cut) { if (seen && seen.gun) return trialEnd(cut); const f = FIN; if (!f) return; FIN = null; document.body.classList.remove('cine'); BADGE.untitle(); if (cut) { f.show.stop(); VFX.CAM.on = false; VFX.dim(0); SHOTS.stop(f.snd, .3); if (!ON && state === 'over') endT = Math.min(endT, 2); } finDo.splice(0).forEach(f => f()); if (f.cine && M && (state === 'over' || state === 'play')) learnCard(BADGE.saying(f.id), true); }
function skipFin() { if (FIN && FIN.t > 1) endFin(true); }
function endKills() { KQ.length = finDo.length = 0; if (FIN) { SHOTS.stop(FIN.snd, .3); FIN = null; } document.body.classList.remove('cine'); VFX.clear(); BODIES.splice(0).forEach(b => b.end()); BADGE.clear(); BADGE.untitle(); if (ON && ON.mine) { ON.mine.visible = false; ON.fall = null; } }
function aboutWrong(q, t) { // the word that was taken for the right one
  if (q.kind === 'mcq') { const x = q.list[q.opts.findIndex(o => o.t === t)]; return !x ? '' : q.k === 'm' ? ` (nghĩa của ${x.w} ${x.p})` : ` ${x.p}, nghĩa là ${meaning(x.m)}`; }
  const x = q.kind === 'type' && W.find(w => w.w === t || w.f === t); return x ? ` ${x.p}, nghĩa là ${meaning(x.m)}` : '';
}
function loseDuel(chosen) {
  const { e, q, late } = duel, duel_ = duel; duelKnife = false;
  if (AB.revive) {
    AB.revive = false; duel = null; $('duel').classList.remove('on');
    SFX.enemyShot(); setTimeout(() => SFX.revive(), 300); e.blind = 4; e.detect = 0; e.wasDueling = false; if (ON && ON.mode === 'coop') net('blind', [enemies.indexOf(e)], 4);
    banner('TÁI SINH', 'Bạn được hồi sinh, đối thủ bị choáng 4 giây', 'win'); state = 'play'; lockPointer();
    setTimeout(() => { if (state === 'play' && !locked()) showPause(true); }, 500); return;
  }
  duel = null; $('duel').classList.remove('on'); if (late && !duel_.right && chosen == null) (M.late = M.late || []).push(q.kind === 'order' ? { w: q.ro.zh, p: '', m: q.ro.vi, l: q.ro.l, sent: true, late: 1 } : Object.assign({}, q.w, { late: 1 }));
  if (!e.peer || !peerBang(3)) { SFX.enemyShot(); SFX.enemyShot(.1); SFX.enemyShot(.2); } setTimeout(() => SFX.hurt(), 250); for (let i = 0; i < 3; i++) setTimeout(() => { if (e.alive && state === 'dead') foeShot(e); }, i * 100);
  P.hp = 0; M.deaths++; state = 'dead'; if (ON) { ON.dead = true; if (ON.mode === 'coop') net('down', enemies.indexOf(e)); } shake = .5; hudAll();
  feed(`<span style="color:var(--red)">${esc(e.name)}</span> ⟶ Bạn`, true);
  let html = `<p class="small">${late ? lateText(duel_) : chosen == null ? 'Hết giờ!' : (q.kind === 'order' ? 'Bạn xếp: ' : q.kind === 'type' ? 'Bạn gõ: ' : 'Bạn chọn: ') + esc(chosen) + esc(aboutWrong(q, chosen))}</p>`;
  if (q.kind === 'order') html += `<div class="zh deadS">${esc(q.ro.zh)}</div><p class="small">${esc(q.ro.vi)}</p>`;
  else { const w = q.w; html += `<div class="deadW"><span class="zh">${esc(w.w)}</span><i>${esc(w.p)}</i></div><div>${esc(w.m)}</div>${w.s ? `<p class="zh" style="margin:10px 0 0">${esc(w.s)}</p><p class="small" style="margin:2px 0 0">${esc(w.sv)}</p>` : ''}`; }
  $('deadInfo').innerHTML = html;
  const rd = M.round, card = () => { if (ON ? !ON.dead || M.round !== rd : state !== 'dead') return; $('dead').classList.add('on'); speak(q.kind === 'order' ? q.ro.zh : q.w.w); };
  if (e.peer && ON.mine) { fallMine(e); if (q.kind !== 'order') learnCard(q.w, false); afterFin(card); } else setTimeout(card, 700);
}
$('deadNext').onclick = () => { if (ON) { $('dead').classList.remove('on'); ON.spec = true; lockPointer(); if (ON.mode === 'coop' && mateAlive()) feed('Đang xem ' + esc(nameOf(ON.peer))); return; } if (state !== 'dead') return; $('dead').classList.remove('on'); lockPointer(); endRound(false, 'Bạn đã bị hạ'); };

/* ---------------- moving among things: walk.js does the sums, here is what is seen, heard and felt of it ---------------- */
let e0 = { climb: 0 }; const ME = WALK.state(0, 27), CLB = { g: 0, roll: 0, nod: 0, near: 0, can: false, at: 0 }, HOLDS = CLIMB.view(vmCam); // ME: the player as walk.js knows them; CLB.g: how far the weapon is lowered while climbing, near: something right in front of the muzzle, can: there is an edge to go up to
const under = (x, z, y) => { WALK.under(boxes, x, z, y + .12); const b = WALK.on; return b ? b.m || 'stone' : WALK.land(x, z) > .03 ? mapDef.id === 'tuyet' ? 'snow' : 'sand' : worldOn ? WORLD.floorAt(mapDef.id, x, z) : 'stone'; }; // what lies under a foot
const soil = (p, dir) => { if (!WALK.ground || p.y > .7 || WALK.land(p.x, p.z) < p.y + .015) return false; for (let i = 0; i < 80 && WALK.land(p.x, p.z) > p.y; i++) p.addScaledVector(dir, -.02); return true; }; // a bullet stops where it meets heaped-up snow or sand, not at the wall behind it
const airOf = g => { const y = g.position.y - WALK.under(boxes, g.position.x, g.position.z, g.position.y + .1); return Math.max(0, Math.min(1, (y - .05) / .2)); }; // is somebody off the ground?
const apart = (g, r, dt) => { const dx = P.pos.x - g.x, dz = P.pos.z - g.z, d = Math.hypot(dx, dz); if (d > r || d < .001 || Math.abs(P.pos.y - g.y) > 1.6) return; const k = Math.min(8, (r - d) * 40) * dt / d; P.pos.x += dx * k; P.pos.z += dz * k; }; // people do not walk through each other
function updatePlayer(dt, canMove) {
  const s = ME; if (Math.hypot(P.pos.x - s.x, P.pos.y - s.y, P.pos.z - s.z) > 1.5) { s.climb = null; s.off = 0; s.air = 0; } // put somewhere else: a new round
  P.crouch += (K('crouch') && !s.climb || P.crouch > .5 && !s.climb && !WALK.room(boxes, P.pos.x, P.pos.z, P.pos.y + 1.2, P.pos.y + WALK.TALL, WALK.R * .9) ? 1 - P.crouch : -P.crouch) * Math.min(1, dt * 12);
  const walk = K('walk') || (TM.m > 0 && TM.m < .6);
  const maxS = (P.crouch > .5 ? 2.6 : walk ? 3.1 : P.weapon === 'knife' ? 7.2 : 6.75) * (1 - .3 * P.ads) * (ON && zones.some(z => z.foe && Math.hypot(z.m.position.x - P.pos.x, z.m.position.z - P.pos.z) < z.r) ? .5 : 1);
  const wish = canMove ? wishDir() : new THREE.Vector3(), dashing = P.dash > 0; if (P.auto > 0) { P.auto -= dt; if (canMove && !wish.lengthSq() && !s.climb) wish.copy(fwd()).multiplyScalar(.8); if (e0.climb === 1) P.auto = 0; } if (dashing) { P.vel.x = P.dashDir.x * 30; P.vel.z = P.dashDir.z * 30; }
  if (!s.climb) { for (const e of enemies) if (e.alive) apart(e.g.position, .68, dt); if (ON && ON.av && ON.av.visible && mateAlive()) apart(ON.av.position, .68, dt); }
  s.x = P.pos.x; s.y = P.pos.y; s.z = P.pos.z; s.vx = P.vel.x; s.vy = P.vel.y; s.vz = P.vel.z; s.ground = P.ground; s.low = P.crouch > .5;
  const e = e0 = WALK.step(boxes, s, dt, { wx: wish.x, wz: wish.z, max: maxS, jump: canMove ? gtime - (P.jq || -9) : 9, acc: !dashing }), lim = HALF - WALK.R;
  P.pos.set(Math.max(-lim, Math.min(lim, s.x)), s.y, Math.max(-lim, Math.min(lim, s.z))); s.x = P.pos.x; s.z = P.pos.z; P.vel.set(s.vx, s.vy, s.vz); P.ground = s.ground; P.climb = !!s.climb;
  if (dashing) { P.dash -= dt; if (P.dash <= 0) { P.vel.x *= .25; P.vel.z *= .25; $('dash').style.opacity = 0; } }
  const sf = e.jump || e.land > 2 || e.climb || e.step ? under(s.x, s.z, e.climb === 1 ? s.climb.y : s.y) : '';
  if (e.jump) { P.jq = -9; SFX.jump(sf); } if (e.step) { dipV -= .10; SFX.step(sf); }
  if (e.land) { VW.land(e.land); if (e.land > 2) { P.sway = LANDED; dipV -= Math.min(10, e.land) * .055; SFX.land(sf, Math.min(1, e.land / 8)); FX.foot(s.x, s.y, s.z, sf, Math.min(1, e.land / 8)); } }
  if (e.climb === 1) { P.jq = -9; P.ads = Math.min(P.ads, .3); keys[S.kb.ads] = false; $('bAds').classList.remove('on'); SFX.grab(sf, s.climb.hang); CLB.side = Math.random() < .5 ? -1 : 1; } else if (e.climb === 2) { if ((S.climbs | 0) < 4) { S.climbs = (S.climbs | 0) + 1; saveS(); } dipV -= .22; SFX.step(sf); FX.foot(s.x, s.y, s.z, sf, .3); }
  const sp = Math.hypot(P.vel.x, P.vel.z);
  if (P.ground && sp > 4.5 && P.dash <= 0) { P.stepT -= dt * sp; if (P.stepT <= 0) { P.stepT = 2.5; const f = under(s.x, s.z, s.y); SFX.step(f); if (f === 'snow' || f === 'sand' || f === 'dirt') FX.foot(s.x, s.y, s.z, f, .22, P.vel.x * .1, P.vel.z * .1); for (const e of enemies) if (e.alive && e.g.position.distanceTo(P.pos) < 14) { e.at = 0; e.alerted = 2.5; } } }
  if (P.ground) track(P.tr = P.tr || { x: s.x, z: s.z }, s.x, s.y, s.z, sp > .5 ? Math.atan2(-P.vel.x, -P.vel.z) : P.yaw); P.loud = sp > 4.5;
}
// everybody leaves footprints in snow and sand: w remembers how far somebody went and which foot is next
function track(w, x, y, z, yaw, dt) { const d = Math.hypot(x - w.x, z - w.z); w.x = x; w.z = z; if (d > 2) return; w.d = (w.d || 0) + d; if (w.d < .82) return; w.d = 0; w.s = w.s === 1 ? -1 : 1; if (Math.abs(y - WALK.land(x, z)) > .05) return; const f = under(x, z, y); if (f === 'snow' || f === 'sand') FX.print(x, y, z, yaw, w.s, f === 'snow'); }
// the hands and the weapon react to what is close: lowered while climbing, drawn back in front of a wall
function handsNear(dt, dn) {
  const c = ME.climb, e = k => 1 - Math.exp(-dt * k), q = camera.quaternion, d = v1.set(0, 0, -1).applyQuaternion(q), r = v2.set(1, 0, 0).applyQuaternion(q), o = camera.position, far = (x, y) => WALK.ray(boxes, o.x + r.x * x, o.y + r.y * x - y, o.z + r.z * x, d.x, d.y, d.z, 1.3);
  CLB.g += ((c ? c.hang ? 1 : .5 : 0) - CLB.g) * e(c ? 22 : 9); const k = c ? Math.sin(Math.min(1, c.t / c.T) * Math.PI) : 0; CLB.roll += (k * .045 * (CLB.side || 1) - CLB.roll) * e(16); CLB.nod += (k * (c && c.hang ? .17 : .06) - CLB.nod) * e(14);
  const w = dn || c ? 0 : Math.max(0, Math.min(1, 1 - (Math.min(far(0, 0), far(.13, .12)) - .52) / .50)); CLB.near += (w - CLB.near) * e(w > CLB.near ? 16 : 10); if (CLB.near < .002) CLB.near = 0; HOLDS.step(c, camera);
  if (gtime > CLB.at) { CLB.at = gtime + .12; const f = fwd(), can = !c && !dn && state === 'play' && !!WALK.ledge(boxes, ME, f.x, f.z, P.ground ? 2.55 : 1.6, .85); if (can !== CLB.can) { CLB.can = can; if (TOUCH) $('bJump').classList.toggle('up', can); else $('tip').classList.toggle('on', can && (S.climbs | 0) < 4); } }
}

/* ---------------- enemy AI ---------------- */
const eyeE = new THREE.Vector3(), eyeP = new THREE.Vector3(), tmp = new THREE.Vector3();
function los(from, to) {
  tmp.subVectors(to, from); const d = tmp.length(); tmp.normalize();
  ray.set(from, tmp); ray.far = d;
  return ray.intersectObjects(smokes.length ? solid.concat(dense()) : solid, false).length === 0;
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
const aimUp = g => Math.atan2(eyeP.y - .15 - g.position.y - 1.4, Math.max(1, Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z))); // rifle raised or lowered towards the player
function updateEnemies(dt, active) {
  eyeP.set(P.pos.x, P.pos.y + (P.crouch > .5 ? 1.05 : 1.6), P.pos.z);
  let warnI = 0;
  for (const e of enemies) {
    const g = e.g;
    if (!e.alive) {
      if (e.deathT > 0) fallBody(e, dt);
      continue;
    }
    e.ghost.visible = radarT > 0 || e.marked;
    e.fx.visible = e.blind > 0; if (e.blind > 0) { starry(e, dt); if (active) e.blind -= dt; }
    if (!active) { g.rotation.y = e.yaw; const d = duel && duel.e === e; moveBody(g, e.walk, 0, 0, { dt, aim: d || state === 'dead' && e.wasDueling || e.alerted > 0 ? 1 : 0, pitch: d ? aimUp(g) : 0 }); continue; }
    g.position.y = WALK.land(g.position.x, g.position.z); eyeE.set(g.position.x, g.position.y + 1.6, g.position.z);
    const dist = eyeE.distanceTo(eyeP);
    const toP = Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z) + Math.PI;
    const facing = Math.abs(angDiff(toP, e.yaw)) < (e.alerted > 0 ? 3.2 : 1.05);
    const see = e.blind <= 0 && P.stealth <= 0 && dist < 40 && facing && los(eyeE, eyeP);
    e.seen = see && Math.abs(angDiff(toP + Math.PI, P.yaw)) < 1.2; // visible to player roughly
    if (see) {
      let rate = 1 / 0.85;
      if (dist < 10) rate *= 1.6; else if (dist > 25) rate *= .6;
      if (P.crouch > .5 || !P.loud) rate *= .6;
      if (Math.hypot(P.vel.x, P.vel.z) < .3) rate *= .7;
      if (zones.some(z => z.m.position.distanceTo(tmp.set(g.position.x, .04, g.position.z)) < z.r)) rate *= .4;
      e.detect += rate * dt;
      e.yaw += angDiff(toP, e.yaw) * Math.min(1, dt * (e.detect > .3 ? 6 : 1.5));
    } else {
      e.detect = Math.max(0, e.detect - dt * .5);
      if (e.alerted > 0) { e.alerted -= dt; e.yaw += angDiff(toP, e.yaw) * Math.min(1, dt * 3); }
    }
    // patrol
    const moving = !see && e.alerted <= 0 && e.detect < .2 && e.blind <= 0;
    if (moving) {
      if (e.pause > 0) e.pause -= dt;
      else {
        const tgt = e.toB ? e.b : e.a; const dx = tgt.x - g.position.x, dz = tgt.y - g.position.z, d = Math.hypot(dx, dz);
        if (d < .2) { e.toB = !e.toB; e.pause = rnd(1, 3); }
        else { const sp = 1.7 * dt; g.position.x += dx / d * sp; g.position.z += dz / d * sp; const wy = Math.atan2(dx, dz) + Math.PI; e.yaw += angDiff(wy, e.yaw) * Math.min(1, dt * 6); e.walk += dt * 7; }
      }
    }
    moveBody(g, e.walk, moving && e.pause <= 0 ? 1.7 : 0, 0, { dt, aim: e.detect > .15 || e.alerted > 0 ? 1 : 0, pitch: see ? aimUp(g) : 0 });
    g.rotation.y = e.yaw;
    if (e.detect > 0.05 && warnI < warnEls.length) {
      const rel = angDiff(Math.atan2(g.position.x - P.pos.x, g.position.z - P.pos.z) + Math.PI, P.yaw);
      const el = warnEls[warnI++]; el.style.opacity = Math.min(1, e.detect * 1.2);
      el.style.transform = `rotate(${-rel}rad) translateY(-70px) scaleX(${0.6 + e.detect})`;
    }
    if (e.detect >= 1 && state === 'play') { startDuel(e, inView(e, 1.1) ? 'mid' : 'hard'); return; }
  }
  for (let i = warnI; i < warnEls.length; i++) warnEls[i].style.opacity = 0;
}

/* ---------------- main loop ---------------- */
function duelTick(dt) {
      if (duelReady()) { if ($('duel').classList.contains('wait')) { $('duel').classList.remove('wait'); if (duel.q.kind === 'type' && $('pyIn')) { $('pyIn').value = ''; if (!TOUCH) { $('pyIn').readOnly = false; $('pyIn').focus({ preventScroll: true }); } } } /* on a phone the field is never entered: an iPhone would zoom in on it */ if (!duel.locked || ON && ON.mode === 'duel') duel.t -= dt; }
      const r = Math.max(0, duel.t / duel.tmax);
      const bi = $('barI'); put(bi, 'transform', `scaleX(${r.toFixed(3)})`); put(bi, 'background', r < .3 ? 'var(--red)' : 'var(--teal)');
      put($('dTm'), 'text', Math.max(0, duel.t).toFixed(1));
      if (duel.t < 3 && Math.ceil(duel.t) !== duel.lastTick) { duel.lastTick = Math.ceil(duel.t); SFX.tick(); }
      if (duel.t <= 0 && !duel.locked) timeoutDuel();
}
let last = performance.now(), bob = 0, bobA = 0, dip = 0, dipV = 0, lookY = 0, lookP = 0, xhK = null; const scopeEl = $('scope');
const put = (el, k, v) => { const o = el._put || (el._put = {}); if (o[k] !== v) { o[k] = v; if (k === 'text') el.textContent = v; else el.style[k] = v; } }; // touch the page only when something really changed
const work = { ms: 0, n: 0, late: 0 }; // for the black box: how long the game itself works on a frame, and how many frames came more than 50 ms late
function frame(now) { requestAnimationFrame(frame); const a = performance.now(); beat(now); work.ms += performance.now() - a; work.n++; }
let hudAds = false, still = 0; function beat(now) {
  lieDown();
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; if (raw > .066 && raw < 5) work.late++; if (crumb.step) crumb.step(raw);
  gtime += dt;
  if (state === 'menu') { if (lobbyMode) renderLobby(dt); else STAGE.beat(raw); return; } // the menu itself is a still picture
  if (state !== 'end') STAGE.pace(raw);
  const stop = $('pause').classList.contains('on'), paused = stop && !ON;
  if (!paused) {
    if (ON) { onlineFrame(dt, stop); if (state === 'menu') return; }
    else if (state === 'buy') { buyT -= dt; if (buyT <= 0) { state = 'play'; banner('BẮT ĐẦU', 'Tìm và hạ toàn bộ địch', 'win'); } updatePlayer(dt, false); updateEnemies(dt, false); }
    else if (state === 'play') {
      updatePlayer(dt, !VFX.CAM.on); updateEnemies(dt, true);
      if (!finLeft()) roundTimer -= dt; if (roundTimer <= 0) { roundTimer = 0; endRound(false, 'Hết giờ'); }
    } else if (state === 'duel') {
      duelTick(dt);
      updateEnemies(dt, false);
    } else if (state === 'dead') { updateEnemies(dt, false); }
    else if (state === 'over') { if (P.hp > 0) updatePlayer(dt, !VFX.CAM.on); updateEnemies(dt, false); endT -= dt; if (endT <= 0) { M.done ? endMatch() : startRound(); } }
    if (radarT > 0) { radarT -= dt; if (radarT <= 0) hudAbil(); }
    if (state !== 'duel') updateFx(dt);
    if (learnT > 0) { learnT -= dt; if (learnT <= 0) $('learn').classList.remove('show'); }
    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) { const n = Math.min(25 - P.ammo, P.reserve); P.ammo += n; P.reserve -= n; hudAll(); } }
    P.fireCD -= dt; P.recoil = Math.max(0, P.recoil - dt * 8); P.sway = Math.max(0, P.sway - dt);
    if (state === 'play' && P.weapon === 'gun' && K('fire') && P.fireCD <= 0 && P.swap <= .15 && locked() && !VFX.CAM.on) fire(); // hold to fire
  }
  if (aimLerp) { aimLerp.t = Math.min(1, aimLerp.t + dt * 5); const k = 1 - (1 - aimLerp.t) ** 3; P.yaw = aimLerp.y0 + angDiff(aimLerp.yaw, aimLerp.y0) * k; P.pitch = aimLerp.p0 + (aimLerp.pitch - aimLerp.p0) * k; if (aimLerp.t >= 1) aimLerp = null; }
  if (state === 'end') return;
  // camera
  const dn = state === 'dead' || state === 'over' && P.hp <= 0 || (ON && ON.dead);
  const eye = dn ? .4 : 1.6 - P.crouch * .55;
  const sp = Math.hypot(P.vel.x, P.vel.z); if (P.ground) bob += dt * sp * 1.6;
  bobA += ((P.ground ? Math.min(1, sp / 6) : 0) - bobA) * Math.min(1, dt * 12); dipV += (-dip * 170 - dipV * 19) * dt; dip += dipV * dt;
  shake = Math.max(0, shake - dt);
  camera.position.set(P.pos.x + (Math.random() - .5) * shake * .2, P.pos.y + (dn ? 0 : ME.off) + eye + dip + Math.sin(bob * 2) * .03 * bobA, P.pos.z);
  camera.rotation.set(P.pitch + P.recoil * 0.006 - CLB.nod, P.yaw, dn ? .5 : CLB.roll, 'YXZ'); if (ON) netCam(); if (!paused) handsNear(dt, dn);
  // ADS, weapon swap, knife swing
  const wantAds = (state === 'play' || state === 'duel' && TOUCH) && !VFX.CAM.on && K('ads') && P.weapon === 'gun' && P.reload <= 0 && P.swap <= 0 && !P.climb && locked();
  P.ads += ((wantAds ? 1 : 0) - P.ads) * Math.min(1, dt * 14);
  if (P.swap > 0) P.swap = Math.max(0, P.swap - dt); P.knifeCD -= dt; P.swing = Math.max(0, P.swing - dt * 3.2);
  const fov = 72 - (72 - ADS_FOV) * P.ads; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); vmCam.fov = STAGE.hand - 12 * P.ads; vmCam.updateProjectionMatrix(); }
  if (hudAds !== P.ads > .5) $('hud').classList.toggle('ads', hudAds = P.ads > .5);
  vmCam.rotation.copy(camera.rotation); { const o = dn ? 0 : Math.round(Math.max(0, Math.min(1, (P.ads - .52) / .22)) * 50) / 50; put(scopeEl, 'opacity', o); put(scopeEl, 'visibility', o ? 'visible' : 'hidden'); } /* a layer as big as the screen costs an iPhone some 25 MB even when nothing is seen of it */ // looking through the scope: the rifle itself is out of the way
  const k = Math.max(dt, .004), yr = angDiff(P.yaw, lookY) / k, pr = (P.pitch - lookP) / k; lookY = P.yaw; lookP = P.pitch;
  const side = (P.vel.x * Math.cos(P.yaw) - P.vel.z * Math.sin(P.yaw)) / 6.75; if (!paused) VW.step(dt, { gun: P.weapon === 'gun', ads: P.ads, reload: P.reload > 0 ? 1 - P.reload / 1.8 : -1, swap: P.swap / .35, sp: bobA, bob, crouch: P.crouch, lx: yr, ly: pr, side, vy: P.vel.y, hide: dn, bare: DV.ready, swing: P.swing, heavy: P.swingHeavy, dyaw: yr * k, dpitch: pr * k, wall: CLB.near, climb: CLB.g });
  if (!paused) DV.step(dt, { on: P.weapon === 'knife' && !dn, wall: CLB.near, climb: CLB.g, sp: bobA, bob, lx: yr, ly: pr, side, vy: P.vel.y, crouch: P.crouch, dyaw: yr * k, dpitch: pr * k });
  if (!paused) stepKills(dt); const cine = VFX.camStep(camera, paused ? 0 : dt); // the camera of a finisher leaves the player for a while
  FX.smokeNone(); for (const s of smokes) FX.smokeStep(s.v, camera, s.m.position, s.r, s.m.scale.x, Math.max(0, Math.min(1, (s.t + .45) / .9)));
  if (!paused) { FX.step(dt); VFX.step(dt, camera); BADGE.step(dt); }
  put($('vig'), 'background', dn && !(ON && ON.spec) ? 'radial-gradient(70% 85% at 50% 50%, rgba(120,10,0,.12) 25%, rgba(200,24,10,.62))' : P.stealth > 0 ? 'radial-gradient(75% 90% at 50% 50%, transparent 45%, rgba(130,50,235,.5))' : 'none');
  // crosshair
  const wide = S.xh.mv && P.weapon === 'gun' ? Math.min(92, Math.tan(spread()) / Math.tan(camera.fov * Math.PI / 360) * VIEW.h / 2) : 0; // as wide as the bullets may stray on this screen
  const err = Math.min(48, wide) /* wider than that the lines are lost on a big screen */ + (S.xh.fe ? P.recoil * 2 : 0), xk = dn ? -1 : P.weapon === 'knife' ? 0 : P.ads > .6 ? wide > 1 ? 1000 + Math.round(wide * 2) / 2 : -1 : Math.round(err * 2) / 2; // in the scope only while it strays
  if (xk !== xhK) { xhK = xk; if (xk < 0) xhCtx.clearRect(0, 0, 200, 200); else if (xk >= 1000) drawRing(xhCtx, 200, S.xh, xk - 1000); else drawXH(xhCtx, 200, S.xh, xk); }
  // clock
  const t = Math.ceil(state === 'buy' ? buyT : roundTimer); put($('clock'), 'text', state === 'buy' ? '0:0' + Math.max(0, t) : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
  put($('clock'), 'color', state !== 'buy' && roundTimer < 15 ? 'var(--red)' : '');
  if (now - mmAt > 30) { mmAt = now; drawMinimap(); }
  if (state === 'buy' || state === 'over') { // whatever arrived late: the map, the people, the chosen weapon
    if (!worldOn && STAGE.ready(mapDef.id)) { dressMap(); rehearsal = true; }
    if (freshBodies()) rehearsal = true; selfMake();
    if (gearLate && P.weapon === 'gun') { gearLate = false; buildVM(); rehearsal = true; hudAll(); }
  }
  const vm = worldOn ? WORLD.LOOK[mapDef.id].vm : 1; if (!paused) selfStep(dt, !dn && !cine && state !== 'end' && !(ON && (ON.fall || ON.spec))); if (rehearsal) rehearse(vm);
  if (TOUCH && paused) { STAGE.hush(.3); if (++still & 1) return; } // nobody plays during a pause: only the leaves move behind its dark sheet, thirty pictures a second will do and the phone cools down
  STAGE.draw(cine ? 0 : vm);
}
/* Every effect is drawn once in the first frame of a match, hidden under the real picture of that same frame.
   Otherwise the first shot, the first smoke and so on would each stutter while the graphics chip gets ready for them. */
let rehearsal = false, keepBody = null; const keeper = () => { if (keepBody || !PEOPLE.ready(AGENTS[0].id)) return; const g = buildBody(AGENTS[0], true); if (g.userData.P3) { keepBody = new VFX.Body(g); keepBody.g = g; } }; // one body in the clothes of the kill effects stays for good, or their three shaders would be built anew at every kill
const kits = () => [S.skin, ON && ON.peer && ON.peer.sk].forEach(k => k && KILLS.has(k) && KILLS.kit(k)); // the dragon, the phoenix ... get their parts from the rifle's own file, which may come later than the rest
function rehearse(vm) {
  rehearsal = false; keeper(); kits(); const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), at = (k, y) => P.pos.clone().addScaledVector(f, k).setY(y), cull = [], shown = [], things = [];
  scene.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; cull.push(o); } }); const none = []; // the parts of the map behind the player too
  for (const o of enemies.flatMap(e => [e.ghost, e.fx]).concat(ON ? [ON.mine, ON.av] : [])) if (o && !o.visible) { o.visible = true; shown.push(o); } // one's own body, too: it is seen when one is beaten in a duel
  for (const c of [0xffb020, 0xd9a830]) { const s = FX.smoke(c, 1), z = FX.zone(2, c); FX.smokeStep(s, camera, at(5, 1), 1, 1, 1); z.position.copy(at(5, .05)); z.material.uniforms.k.value = .8; things.push(s, z); }
  { const w = new THREE.Mesh(new THREE.BoxGeometry(2, 1, .3)); FX.wall(w, 0xff6f9c, 2, .3, 1).value = 1; w.position.copy(at(5, .6)); things.push(w); }
  scene.add(...things); FX.hit(at(4, 1), UP, 'wall'); FX.hit(at(4, 1), UP, 'body'); FX.print(P.pos.x, 0, P.pos.z, 0, 1, true); FX.streak(at(2, 1), at(6, 1), 0xffffff); FX.muzzle(at(3, 1), f); FX.shell(at(3, 1), UP); FX.step(.002); VW.show(true); DV.show(true); HOLDS.show(true); if (ON) MV.show(true);
  SHOTS.samples(); VFX.show(true); const b = keepBody && enemies.map(e => e.g.userData.P3).find(Boolean), bm = b && b.mesh.material; if (b) b.mesh.material = keepBody.S.mesh.material; // the effects of the rifle skins, and a body in their hands
  for (const s of [scene, vmScene]) s.traverse(o => { const q = o.geometry; if (q && q.isInstancedBufferGeometry && !q.instanceCount) { q.instanceCount = 1; none.push(q); } }); /* shells, splinters, petals: none are there yet, and what is not drawn the chip does not get to know */
  STAGE.draw(vm); none.forEach(q => { q.instanceCount = 0; });
  if (b) b.mesh.material = bm; VFX.show(false); VW.show(false); DV.show(false); HOLDS.show(false); if (ON) MV.show(false); FX.clear(); FX.step(0); scene.remove(...things); things.forEach(o => { if (o.geometry.type !== 'SphereGeometry') o.geometry.dispose(); }); shown.forEach(o => o.visible = false); cull.forEach(o => o.frustumCulled = true);
}
/* ---------------- lobby (agent select & armory) ---------------- */
// The chosen agent stands in the map of the next match once that map is loaded (which also readies the graphics chip for it); skins are shown in a dark studio.
const lobby = new THREE.Scene(), lobbyCam = new THREE.PerspectiveCamera(32, 1, .05, 900), STAND = { cang: [1.5, 23, Math.PI], tuyet: [-3, 26, Math.PI], sa: [2, 24.5, Math.PI] }; // x, z, which way the agent faces
lobby.background = canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(80, 120, 10, 90, 130, 200); r.addColorStop(0, '#2d3c4b'); r.addColorStop(.5, '#18222c'); r.addColorStop(1, '#0b1015'); g.fillStyle = r; g.fillRect(0, 0, w, w); }); lobby.environment = STAGE.studio();
lobby.add(new THREE.HemisphereLight(0xdfe8ff, 0x332a22, .35));
{ const k = new THREE.DirectionalLight(0xffffff, .8); k.position.set(-2, 4, -3); lobby.add(k); const r = new THREE.DirectionalLight(0xff5a36, .7); r.position.set(3, 2, 2); lobby.add(r); const c = new THREE.DirectionalLight(0x2de1c2, .5); c.position.set(-3, 1, 3); lobby.add(c); }
{ const d = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, .12, 64), new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: .3, metalness: .5 })); d.position.y = -.07;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .012, 8, 96), new THREE.MeshBasicMaterial({ color: 0x2de1c2 })); ring.rotation.x = Math.PI / 2; const p = lobby.userData.podium = new THREE.Group(); p.add(d, ring); lobby.add(p); }
const spin = { x: 0, y: .5, v: 0, hold: 0, rest: 1 }; let lobbyMode = null, lobbyObj = null, lobbyAt = null, lobbyKey = ''; const lobbyCache = {}, lobbyDef = () => ON && ON.map || nextMap();
function showLobby(mode, key, build) {
  const def = lobbyDef(); lobbyMode = mode; STAGE.setOwn(null); mineKey = ''; lobbyAt = mode === 'agent' && STAGE.ready(def.id) ? STAND[def.id] : null; lobbyKey = key;
  if (lobbyAt && (mapDef !== def || !worldOn)) buildMap(def); if (lobbyObj) lobbyObj.removeFromParent();
  const ck = mode + key + (mode === 'agent' ? S.skin + PEOPLE.ready(key) + GUNS.has(S.skin) : mode === 'gun' ? GUNS.ready(key) + '' + GUNS.has(key) + !!gunBad[key] + MELEE.ready('s-' + key) : MELEE.ready(key)) + ARMS.ready; lobbyObj = lobbyCache[ck] = lobbyCache[ck] || build(); { const K = Object.keys(lobbyCache); for (const k of K.slice(0, Math.max(0, K.length - 8))) if (lobbyCache[k] !== lobbyObj) { HANDS.free(lobbyCache[k], !k.startsWith('agent')); delete lobbyCache[k]; } } /* the last eight that were looked at stay ready */ (lobbyAt ? scene : lobby).add(lobbyObj); lobby.userData.podium.visible = mode === 'agent';
  const [x, z, a] = lobbyAt || [0, 0, 0], at = (dx, y, dz) => new THREE.Vector3(x + dx * Math.cos(a) + dz * Math.sin(a), y, z + dz * Math.cos(a) - dx * Math.sin(a));
  if (mode === 'agent') { lobbyObj.position.set(x, 0, z); lobbyCam.position.copy(at(0, 1.25, -5.4)); lobbyCam.lookAt(at(0, .92, 0)); }
  else { lobbyObj.position.set(0, 1, 0); spin.x = 0; lobbyCam.position.set(0, 1.15, -2.1); lobbyCam.lookAt(0, 1, 0); }
  resizeLobby();
}
function leaveLobby() { unsee(false); lobbyMode = null; if (lobbyObj) lobbyObj.removeFromParent(); lobbyObj = null; }
function resizeLobby() { // beside the text on a wide screen, above it on an upright phone
  const w = VIEW.w, h = VIEW.h, up = h > w; lobbyCam.aspect = w / h; lobbyCam.fov = !up ? (h <= 480 && lobbyMode === 'agent' ? 34 : 32) : lobbyMode === 'agent' ? 46 : Math.min(80, 2 * Math.atan(.35 * h / w) * 180 / Math.PI); if (!up || w <= 860) lobbyCam.setViewOffset(w, h, up ? 0 : w * .2, up ? h * (lobbyMode === 'gun' ? .297 : .25) : h <= 480 && lobbyMode === 'agent' ? h * .13 : 0, w, h); /* a low screen: the feet above the row of pictures */ else lobbyCam.clearViewOffset(); lobbyCam.updateProjectionMatrix(); }
STAGE.views.push(resizeLobby, () => { lobby.environment = STAGE.studio(); }); // the light of the studio is made anew when the graphics chip has lost it
function renderLobby(dt) {
  if (seen) return renderSeen(dt); if (!lobbyObj) return; const on = WORLD.U.on, was = on.value, ex = renderer.toneMappingExposure;
  if (lobbyMode === 'agent') { lobbyObj.rotation.y = (lobbyAt ? lobbyAt[2] : 0) + Math.sin(gtime * .5) * .45; moveBody(lobbyObj, gtime * 1.2, 0, 0, { dt, aim: 0 }); } else { if (!spin.hold) { spin.y += dt * .6 * Math.min(1, Math.max(0, spin.rest += dt)); spin.y += spin.v * dt; spin.v *= Math.exp(-dt * 3); } lobbyObj.rotation.set(spin.x, spin.y, 0); if (lobbyObj.step) lobbyObj.step(dt); MELEE.clock.value += dt; }
  if (lobbyAt) { FX.step(dt); STAGE.follow(lobbyAt[0], lobbyAt[1]); STAGE.lens(lobbyCam.fov); STAGE.mirror(lobbyCam); } else { on.value = 0; renderer.toneMappingExposure = 1; }
  STAGE.wipe(); renderer.render(lobbyAt ? scene : lobby, lobbyCam); on.value = was; renderer.toneMappingExposure = ex; STAGE.finish(lobbyAt ? undefined : '', lobbyCam);
}
buildVM();
STAGE.idle = () => state === 'menu' || state === 'end' || !!ON && ON.phase === 'buy' && mapWait(); /* the last: an online round waits behind the loading sheet until the map is ready, and so do the shaders */ STAGE.more = () => { buildVM(); const e = makeEnemy([[0, 0], [0, 0]], 0, AGENTS[0]); scene.remove(e.g); SHOTS.samples(); keeper(); kits(); return [[e.g, keepBody && keepBody.g, ...VFX.root.children].filter(Boolean), [VW.gunR, VW.knR, ...VW.parts(), ...DV.parts(), ...HOLDS.parts()]]; }; STAGE.gear = { load: gear, tex: gearTex }; DV.onShake = VW.onShake = k => shake = Math.max(shake, k * .32); KILLS.onShake = k => { if (!VFX.CAM.on) shake = Math.max(shake, k * .10); }; STAGE.onReady = () => { if (state === 'menu' && lobbyMode === 'agent') drawAgentSel(); else if (state === 'menu' && lobbyMode) drawArmory(); };
const gfx = () => STAGE.setup(S.gfx, S.gq, q => { S.gq = q; saveS(); }); S.gfx = ['high', 'low'].includes(S.gfx) ? S.gfx : 'auto'; gfx();
let wantTO = 0; const want = (ms = 500) => { clearTimeout(wantTO); wantTO = setTimeout(() => STAGE.prepare(lobbyDef().id), ms); }; // load the next match's files while the player is still in the menu
requestAnimationFrame(frame);
// start a match when its map is loaded; whoever does not want to wait gets the plain boxes for the first round
let entering = false;
async function whenReady(go) {
  if (entering) return; newGear(); const j = STAGE.prepare(nextMap().id), t0 = performance.now(); let skip = false; entering = true;
  if (!j.ok && !j.bad || !armed) await new Promise(r => setTimeout(r, 60)); if (!j.ok && !j.bad || !armed) { $('load').classList.add('on'); $('loadGo').onclick = () => { skip = true; };
    while ((!j.ok && !j.bad || !armed && performance.now() - t0 < 10000) && !skip && performance.now() - t0 < 25000) { loadBar(j.p); $('loadGo').hidden = performance.now() - t0 < 5000; await new Promise(r => setTimeout(r, 80)); } $('load').classList.remove('on'); }
  entering = false; if (!ON) go();
}
function loadBar(p) { $('loadI').style.width = p * 100 + '%'; $('loadP').textContent = Math.round(p * 100) + '%'; }


/* ---------------- menu ---------------- */
function seg(id, items, key, fmt) {
  const el = $(id);
  const draw = () => { el.innerHTML = items.map(([v, l]) => `<button data-v="${v}" class="${S[key] === v ? 'on' : ''}">${l}</button>`).join(''); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = items.find(x => String(x[0]) === b.dataset.v)[0]; S[key] = v; saveS(); draw(); };
  draw();
}
function buildMenu() {
  const L = $('lessons');
  const draw = () => {
    L.innerHTML = Array.from({ length: 18 }, (_, i) => `<button data-i="${i}" class="${S.lessons.includes(i) ? 'on' : ''}" title="${esc(LESSONS[i] || '')}">Bài ${i + 1}</button>`).join('');
    const n = poolW().length; $('lCount').textContent = S.lessons.length ? W.filter(w => S.lessons.includes(w.l)).length + ' từ' : 'Chưa chọn bài: dùng tất cả';
  };
  L.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; S.lessons = S.lessons.includes(i) ? S.lessons.filter(x => x !== i) : S.lessons.concat(i); saveS(); draw(); };
  $('lAll').onclick = () => { S.lessons = [...Array(18).keys()]; saveS(); draw(); };
  $('lNone').onclick = () => { S.lessons = []; saveS(); draw(); };
  draw();
}
seg('firstSeg', [[5, '5 vòng'], [7, '7 vòng'], [13, '13 vòng']], 'first');
seg('diffSeg', [[1.5, 'Thoải mái'], [1, 'Chuẩn'], [0.7, 'Gắt']], 'diff');
seg('spkSeg', [[true, 'Bật'], [false, 'Tắt']], 'speak');
seg('gfxSeg', [['auto', 'Tự động'], ['high', 'Cao'], ['low', 'Nhẹ']], 'gfx'); $('gfxSeg').addEventListener('click', gfx); seg('finSeg', [['cine', 'Điện ảnh'], ['spot', 'Tại chỗ']], 'fin'); seg('turnSeg', [['auto', 'Xoay ngang trận'], ['all', 'Xoay cả sảnh'], ['off', 'Giữ dọc']], 'turn'); const markTurn = () => [...$('turnSeg').children].forEach((b, i) => b.classList.toggle('on', ['auto', 'all', 'off'][i] === S.turn));
const sensUI = () => { $('sens').value = S.sens; $('sensN').value = S.sens; $('adsS').value = S.adsSens; $('sensV').textContent = (360 / (0.07 * S.sens) / 1600 * 2.54).toFixed(1) + ' cm/360° ở 1600 DPI'; };
sensUI();
$('sens').oninput = e => { S.sens = +e.target.value; saveS(); sensUI(); };
$('sensN').onchange = e => { const v = Math.max(.01, Math.min(10, +e.target.value || .4)); S.sens = v; saveS(); sensUI(); };
$('adsS').onchange = e => { S.adsSens = Math.max(.1, Math.min(3, +e.target.value || 1)); saveS(); sensUI(); };
$('vol').value = S.vol; $('vol').oninput = e => { S.vol = +e.target.value; if (master) master.gain.value = S.vol; saveS(); };
if (!AGENTS.some(a => a.id === S.agent)) S.agent = 'tovan'; S.skin = S.skin || 'std'; S.melee = MELEES.some(m => m.id === S.melee) ? S.melee : 'dao'; S.map = S.map || 'rand';
function drawMaps() {
  $('mapList').innerHTML = MAPS.map(m => `<button data-m="${m.id}" class="${S.map === m.id ? 'on' : ''}" style="background-image:linear-gradient(90deg,rgba(12,17,22,.94) 30%,rgba(12,17,22,.35)),url(ui/map-${m.id}.webp)"><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('') +
    `<button data-m="rand" class="${S.map === 'rand' ? 'on' : ''}" style="background-image:linear-gradient(90deg,rgba(12,17,22,.94) 30%,rgba(12,17,22,.35)),url(ui/map-rand.webp)"><b>Ngẫu nhiên</b><span>Mỗi trận một bản đồ khác.</span></button>`;
}
$('mapList').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.map = b.dataset.m; saveS(); drawMaps(); SFX.click(); want(); };
drawMaps();
const ROLE_IC = { duel: '<path d="M4 24L22 6M16 6h6v6M4 18l6 6"/>', guard: '<path d="M14 3l10 4v7c0 6-5 10-10 11C9 24 4 20 4 14V7z"/>', ctrl: '<circle cx="10" cy="15" r="6"/><circle cx="18" cy="13" r="7"/>', init: '<circle cx="14" cy="14" r="10"/><path d="M14 14L22 6"/>' };
const hex = c => '#' + new THREE.Color(c).getHexString();
function drawAgentSel() {
  const a = AGENTS.find(x => x.id === S.agent) || AGENTS[0];
  $('asTiles').innerHTML = AGENTS.map(x => `<button data-a="${x.id}" class="${x.id === a.id ? 'on' : ''}" style="--c:${hex(x.look.accent)};--s:${hex(x.look.suit)}"><span class="face" style="background-image:url(ui/${x.id}.webp)"></span><b>${esc(x.name)}</b></button>`).join('');
  $('asName').textContent = a.name.toUpperCase(); $('asName').style.color = hex(a.look.accent);
  $('asRole').innerHTML = `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4">${ROLE_IC[a.roleIcon]}</svg> ${esc(a.role)}`;
  $('asBio').textContent = a.bio;
  $('asAb').innerHTML = a.ab.concat([Object.assign({}, a.ult, { k: 'ult', type: 'ult' })]).map(x => `<div class="abl"><span class="k t">${esc(keyName(S.kb[x.k]))}</span>${ICONS[x.type]}<div><b>${esc(x.name)}</b><span>${esc(x.desc)}${x.cost ? ` (cần ${x.cost} điểm hạ)` : ''}</span></div></div>`).join('');
  if (!ON) $('asMap').textContent = S.map === 'rand' ? 'Bản đồ ngẫu nhiên' : (MAPS.find(m => m.id === S.map) || MAPS[0]).name;
  showLobby('agent', a.id, () => buildBody(a, false, SKINS.find(k => k.id === S.skin))); STAGE.prepare(lobbyDef().id);
}
$('asTiles').onclick = e => { if (ON && ON.rdy) return; const b = e.target.closest('button'); if (!b) return; S.agent = b.dataset.a; saveS(); SFX.click(); drawAgentSel(); $('agentSel').querySelector('.lobRight').scrollTop = 0; newGear(); };
$('play').onclick = () => {
  if (ON) netLeave(); fullScreen();
  if (!W.length) return;
  audioInit(); $('menu').classList.remove('on'); $('agentSel').classList.add('on'); drawAgentSel();
};
$('asBack').onclick = () => { if (ON) return netLeave(); $('agentSel').classList.remove('on'); $('menu').classList.add('on'); leaveLobby(); };
$('asLock').onclick = () => {
  audioInit(); if (TOUCH) fullScreen(); if (ON) { SFX.lockIn(); primeMouse(); buildVM(); ON.rdy = ON.id; newGear(); $('asLock').disabled = true; $('asLock').textContent = 'CHỜ NGƯỜI KIA…'; netSend(); return; }
  SFX.lockIn(); whenReady(() => { $('agentSel').classList.remove('on'); leaveLobby();
    $('hud').style.display = 'block';
    lockPointer(); newMatch(); showPause(false);
    setTimeout(() => { if (!locked() && state !== 'menu') showPause(true); }, 400); });
};
// armory: rifle skins and close-combat weapons on a turntable that can be dragged; "Xem múa" puts the weapon in the player's own hands
let skView = S.skin, meView = S.melee, arTab = 'gun', seenAt = null; const skinOf = id => SKINS.find(k => k.id === id) || SKINS[0];
const gunBad = {}, waitM = new THREE.MeshStandardMaterial({ color: 0x0c1118, roughness: .5, metalness: .5 });
function drawArmory() {
  const gun = arTab === 'gun', k = skinOf(gun ? skView : S.skin), own = meView === 'dao', m = armOf(meView, k.id), used = gun ? k.id === S.skin : meView === S.melee, set = HC.SETS[k.id]; if (seen) return;
  $('arTab').innerHTML = [['gun', 'Súng'], ['melee', 'Cận chiến']].map(([t, l]) => `<button data-t="${t}" class="${t === arTab ? 'on' : ''}">${l}</button>`).join(''); { const f = gun ? 'sawGun' : 'sawMe'; if (!S[f]) { S[f] = 1; saveS(); if (gun) $('openArm').classList.remove('neu'); } }
  $('arSub').textContent = gun ? 'Mỗi dòng có súng, tiếng bắn, nạp đạn và kết liễu riêng.' : 'Mỗi vũ khí có cách rút, chém, đâm và điệu múa riêng.';
  $('skList').innerHTML = gun ? SKINS.map((k, i) => `<button data-k="${k.id}" class="m g ${k.id === skView ? 'sel' : ''}"><span class="chip pic" style="background-position:${i % 4 * 100 / 3}% ${(i >> 2) * 50}%"></span><b>${esc(k.name)}</b><span>${esc(k.line)}</span>${k.id === S.skin ? '<em>Đang dùng</em>' : ''}</button>`).join('')
    : MELEES.map(x => { const own = x.id === 'dao', i = SKINS.findIndex(q => q.id === S.skin); return `<button data-k="${x.id}" class="m ${x.id === meView ? 'sel' : ''}"><span class="chip pic${own ? ' set' : ''}" style="${own ? `background-position:${i % 4 * 100 / 3}% ${(i >> 2) * 50}%` : `background-image:url(ui/m-${x.id}.webp)`}"></span><b>${esc(x.name)}</b><span>${esc(own ? HC.SETS[S.skin].kind : x.kind)}</span>${x.isNew ? '<i>Mới</i>' : ''}${x.id === S.melee ? '<em>Đang dùng</em>' : ''}</button>`; }).join('');
  $('skName').textContent = (gun ? k : m).name.toUpperCase(); $('skName').style.color = gun ? k.banner : hex(m.d); $('skLine').textContent = gun ? `${HC.RIFLES[k.id] || `Dòng ${k.line}`} Cận chiến: ${set.name} (${set.kind.toLowerCase()}).` : own ? `Đi cùng súng ${k.name}. ${m.desc} Điệu múa: ${m.dance}.` : m.desc;
  $('skEquip').textContent = used ? 'ĐANG DÙNG' : 'TRANG BỊ'; $('skHear').hidden = !gun; $('skSee').textContent = gun ? 'XEM THỬ' : 'XEM MÚA'; $('skList').className = 'me';
  if (gun) { showLobby('gun', k.id, () => { const n = GUNS.stand(k.id), lo = !n && GUNS.has(k.id) && GUNS.low(k.id), wait = !n && GUNS.own(k.id) && !gunBad[k.id]; if (lo) lo.material = waitM; if (wait && !lo) return new THREE.Group(); /* only its dark outline while the real one is on the way */ const r = n || lo || ARMS.rifleLow(k), g = r ? new THREE.Group().add(r) : HC.buildGun(k); g.rotation.y = Math.PI / 2; g.position.y = .05; if (r) { const b = new THREE.Box3().setFromObject(r), s = Math.min(1.45, 1.06 / (b.max.z - b.min.z)); g.scale.setScalar(s); g.position.x = -(b.max.z + b.min.z) / 2 * s; } else g.scale.setScalar(1.6); const kn = MELEE.stand(set.id), w = new THREE.Group(); w.add(g); if (kn) { kn.scale.setScalar(.48); kn.position.set(0, -.36, 0); w.add(kn); } w.step = dt => { if (n) n.step(dt); if (kn) kn.step(dt); }; return w; });
    if (!MELEE.ready(set.id)) MELEE.load(set.id).then(() => lobbyMode === 'gun' && skView === k.id && !seen && drawArmory(), () => {});
    if (GUNS.own(k.id) && !GUNS.ready(k.id)) { const id = k.id, at = () => lobbyMode === 'gun' && skView === id && !seen, tell = t => { if (at()) $('skLvl').textContent = t; }; tell('Đang tải…'); $('arSub').textContent = 'Đang tải súng ' + k.name + '…'; if (!GUNS.has(id)) GUNS.shape(id).then(() => at() && drawArmory(), () => {}); GUNS.load(id).then(() => { tell(''); if (at()) drawArmory(); }, () => { if (!gunBad[id]) { gunBad[id] = true; if (at()) drawArmory(); } tell('Chưa tải được, bấm lại để thử.'); if (at()) $('arSub').textContent = 'Chưa tải được súng này. Bấm lại để thử.'; }); }
    if (STAGE.PHONE) for (const x of SKINS) if (x.id !== S.skin && x.id !== skView) GUNS.drop(x.id); }
  else { showLobby('melee', m.id, () => MELEE.stand(m.id) || new THREE.Group());
    if (!MELEE.ready(m.id)) { const id = m.id, view = meView, at = () => lobbyMode === 'melee' && meView === view; $('skLvl').textContent = 'Đang tải…'; MELEE.load(id).then(() => { if (at()) { $('skLvl').textContent = ''; drawArmory(); } }, () => { if (at()) $('skLvl').textContent = 'Chưa tải được, bấm lại để thử.'; }); } }
  tidy(m.id, set.id);
}
ARMS.load().catch(() => {});
$('arTab').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.t === arTab) return; arTab = b.dataset.t; $('skLvl').textContent = ''; SFX.click(); drawArmory(); atChosen(); };
$('skList').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (arTab === 'gun') skView = b.dataset.k; else meView = b.dataset.k; $('skLvl').textContent = ''; spin.rest = 1; spin.v = 0; spin.y = .5; SFX.click(); drawArmory(); };
$('skEquip').onclick = () => { if (arTab === 'gun') S.skin = skView; else S.melee = meView; saveS(); SFX.lockIn(); drawArmory(); newGear(); };
$('skHear').onclick = async () => { audioInit(); const k = SKINS.find(x => x.id === skView); if (!SHOTS.ready(k.id)) { $('skLvl').textContent = 'Đang tải…'; await soft(SHOTS.load(k.id)); $('skLvl').textContent = ''; if (skView !== k.id || !$('armory').classList.contains('on')) return; } for (let i = 1; i <= 5; i++) setTimeout(() => { SHOTS.kill(k.id, i) || SFX.kill(i, k); $('skLvl').textContent = i + ' hạ gục'; }, (i - 1) * 900); setTimeout(() => $('skLvl').textContent = '', 5200); };
$('openArm').classList.toggle('neu', !S.sawGun); $('openArm').onclick = () => { audioInit(); skView = S.skin; meView = S.melee; if (!S.sawGun) arTab = 'gun'; else if (!S.sawMe) arTab = 'melee'; $('menu').classList.remove('on'); $('armory').classList.add('on'); drawArmory(); atChosen(); };
function reveal(e, s) { let y = e.offsetHeight + 14; for (let x = e; x && x !== s; x = x.offsetParent) y += x.offsetTop; if (y > s.scrollTop + s.clientHeight) s.scrollTop = y - s.clientHeight; } // scrolls s just far enough to show e
function atChosen() { const b = $('skList').querySelector('.sel'), s = $('skList').closest('.lobRight'); if (!b || !s) return; let y = 0; for (let e = b; e && e !== s; e = e.offsetParent) y += e.offsetTop; s.scrollTop = Math.max(0, y - (s.clientHeight - b.offsetHeight) * .45); }
$('armBack').onclick = () => { $('armory').classList.remove('on'); $('menu').classList.add('on'); leaveLobby(); tidy(); };
{ const a = $('armory'); let id = null, x = 0, y = 0, t = 0; // turn the weapon by hand
  a.addEventListener('pointerdown', e => { if (seen || id != null || e.target !== $('arDrag')) return; id = e.pointerId; [x, y] = VIEW.xy(e); t = e.timeStamp; spin.hold = 1; spin.v = 0; try { e.target.setPointerCapture(id); } catch (z) {} });
  a.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [cx, cy] = VIEW.xy(e), dx = (cx - x) * .0085; spin.y += dx; spin.x = Math.max(-1.1, Math.min(1.1, spin.x - (cy - y) * .006)); spin.v = Math.max(-9, Math.min(9, dx / Math.max(.008, (e.timeStamp - t) / 1000))) * .6; x = cx; y = cy; t = e.timeStamp; });
  const up = e => { if (e.pointerId !== id) return; id = null; spin.hold = 0; spin.rest = -1.5; if (e.timeStamp - t > 90) spin.v = 0; }; a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up); }
/* the weapon in hand as in a match: at the start of the next match's map when that is loaded, else in the dark studio */
async function see() {
  if (seen || seeing) return; if (arTab === 'gun' && GUNS.own(skView)) return seeGun(); const n = seeing = performance.now(), gun = arTab === 'gun', k = skinOf(gun ? skView : S.skin), m = armOf(gun ? 'dao' : meView, k.id), a = AGENTS.some(x => x.id === S.agent) ? S.agent : AGENTS[0].id, mode = lobbyMode; audioInit(); $('skLvl').textContent = 'Đang tải…';
  await Promise.race([Promise.all([PEOPLE.load(a), HANDS.load(a), MELEE.load(m.id)].map(soft)), new Promise(r => setTimeout(r, 15000))]); const off = () => { seeing = 0; newGear(); }, gone = () => seeing !== n || (state !== 'menu' || lobbyMode !== mode || !mode) && (off(), true); if (gone()) return;
  const ok = inHands(DV, m, a, k), L = MELEE.lib[m.id]; $('skLvl').textContent = ok ? '' : 'Chưa tải được, bấm lại để thử.'; if (!ok) return off(); await soft(STAGE.arm(DV.parts(), L ? [L.map, L.nor, L.orm] : [])); if (gone()) return;
  const def = lobbyDef(); seenAt = STAGE.ready(def.id) ? def : null; if (seenAt && (mapDef !== def || !worldOn)) buildMap(def); if (!seenAt) vmScene.environment = STAGE.studio();
  seen = { next: 'dance' }; seeing = 0; VW.gunR.visible = VW.knR.visible = false; $('armory').classList.add('see'); $('arSeeN').textContent = m.line ? m.name + ' · ' + m.dance : m.kind + ' ' + m.name; $('arSeeD').textContent = TOUCH ? 'Trong trận: bấm biểu tượng con dao để rút, các nút bên phải sẽ đổi thành chém, đâm và múa.' : `Trong trận: ${keyName(S.kb.knife)} rút, ${keyName(S.kb.inspect)} múa, ${keyName(S.kb.fire).toLowerCase()} chém, ${keyName(S.kb.ads).toLowerCase()} đâm.`; DV.play('draw');
}
function unsee(back = true) { const was = seeing; seeing = 0; if (!seen) { if (was) { tryGun = null; newGear(); } return; } if (seen.gun) trialStop(); seen = null; DV.stop(0); $('armory').classList.remove('see'); newGear(); if (worldOn && mapDef) vmScene.environment = WORLD.env(renderer, mapDef.id); if (back) drawArmory(); }
const seePlay = a => { if (seen && seen.gun) return trialDo(a); if (!seen || !DV.ready) return; SFX.click(); seen.next = null; DV.play(a); };
/* a rifle skin tried out: fire, reload, look, and somebody in front to try the kill and the finisher on */
const TRY = [['fire', 'BẮN'], ['reload', 'Nạp đạn'], ['inspect', 'Ngắm súng'], ['kill', 'Hạ gục'], ['fin', 'Kết liễu'], ['knife', 'Múa dao']], MOVES3 = [['dance', 'MÚA'], ['cut', 'Chém'], ['stab', 'Đâm'], ['draw', 'Rút lại']];
const TRY_AT = { cang: [-24, 2, 0], tuyet: [-7, 29, 0], sa: [-19, 1, 0] }; // an open place with a view on each map: x, z, which way to look
const seeButtons = L => { $('arSeeB').innerHTML = L.map(([m, t], i) => `<button class="${i ? 'sbtn' : 'btn'}" data-m="${m}">${t}</button>`).join(''); };
async function seeGun() {
  const n = seeing = performance.now(), k = skinOf(skView), a = AGENTS.some(x => x.id === S.agent) ? S.agent : AGENTS[0].id, mode = lobbyMode, def = lobbyDef(), j = STAGE.prepare(def.id), foe = AGENTS[(AGENTS.findIndex(x => x.id === a) + 2) % AGENTS.length]; audioInit(); let here = false;
  Promise.all([PEOPLE.load(a), PEOPLE.load(foe.id), HANDS.load(a), GUNS.load(k.id), KILLS.load(k.id), SHOTS.load(k.id), BADGE.load(k.id), MELEE.load('s-' + k.id)].map(soft)).then(() => { here = true; }); const off = () => { seeing = 0; tryGun = null; newGear(); }, gone = () => seeing !== n || (state !== 'menu' || lobbyMode !== mode || !mode) && (off(), true);
  while ((!here || !j.ok && !j.bad) && performance.now() - n < 25000) { $('skLvl').textContent = `Đang tải… ${Math.round(Math.min(.99, .35 * here + .64 * j.p) * 100)}%`; await new Promise(r => setTimeout(r, 90)); if (gone()) return; }
  if (gone()) return; tryGun = k; const ok = VW.set(k, a); inHands(DV, HC.SETS[k.id], a, k); $('skLvl').textContent = ok ? '' : 'Chưa tải được, bấm lại để thử.'; if (!ok) return off(); await soft(STAGE.arm([...VW.parts(), ...DV.parts()], GUNS.textures(k.id).concat(KILLS.textures([k.id]), (L => L ? [L.map, L.nor, L.orm] : [])(MELEE.lib['s-' + k.id])), VFX.root.children.slice())); if (gone()) return;
  seenAt = STAGE.ready(def.id) ? def : null; if (seenAt && (mapDef !== def || !worldOn)) buildMap(def); if (!seenAt) vmScene.environment = STAGE.studio();
  seen = { gun: k, foe, cd: .3, rl: 0, n: 0, hold: false, knife: false, prey: null, q: [], out: [], fin: null, snd: null }; seeing = 0; document.body.classList.add('trial'); $('armory').classList.add('see'); $('arSee').classList.add('g'); seeButtons(seenAt ? TRY : TRY.filter(x => x[0] !== 'kill' && x[0] !== 'fin')); $('arSeeN').textContent = k.name;
  $('arSeeD').textContent = TOUCH ? 'Giữ nút Bắn để bắn liên tục. Trong trận: băng đạn đang đầy mà bấm nút nạp đạn là ngắm súng.' : `Trong trận: ${keyName(S.kb.fire).toLowerCase()} bắn, ${keyName(S.kb.reload)} nạp đạn, ${keyName(S.kb.inspect)} ngắm súng.`; seen.at = seenAt ? TRY_AT[def.id] || [def.spawn[0], def.spawn[1] - 1.5, 0] : [0, 0, 0]; trialEye(); VW.play('draw'); trialSound('draw'); trialPrey();
}
const trialEye = () => { const [x, z, a] = seen.at; camera.position.set(x, 1.6, z); camera.rotation.set(-.02, a, 0, 'YXZ'); };
const trialName = d => { $('arSeeN').textContent = seen.gun.name + (d ? ' · ' + HC.SETS[seen.gun.id].name + ' · ' + HC.SETS[seen.gun.id].dance : ''); }; // the weapon that goes with this rifle, and its dance
const trialSound = (w, o) => { const s = seen; SHOTS.stop(s.snd, .06); return s.snd = SHOTS.one(s.gun.id, w, o); };
function trialPrey() { const s = seen; if (!seenAt || s.prey) return; const g = buildBody(s.foe, true, s.gun), [x, z, a] = s.at, f = 7, l = 1.15; g.position.set(x - Math.sin(a) * f - Math.cos(a) * l, 0, z - Math.cos(a) * f + Math.sin(a) * l); g.rotation.y = a + Math.PI + .3; scene.add(g); s.prey = g; }
function trialShot() { // straight ahead, into whatever stands there
  const s = seen, e = v3.set(rnd(-.008, .008), rnd(-.008, .008), -1).normalize().applyQuaternion(camera.quaternion), end = new THREE.Vector3(); ray.set(camera.position, e); ray.far = 60; const h = seenAt && ray.intersectObjects(solid.concat(floor), false)[0], b = s.prey && s.aim; end.copy(b ? v2.copy(s.prey.position).setY(1.25) : h ? h.point : v2.copy(camera.position).addScaledVector(e, 40)); s.cd = .115; if (VW.name) SHOTS.stop(s.snd, .06); s.rl = 0;
  VW.fire(); VW.muzzle(camera, v1, TIP); SHOTS.shot(s.gun.id) || SFX.shot(); if (seenAt) { SHOTS.look(s.gun.id, v1, end, !!h || !!b); FX.muzzle(v1, v2.subVectors(end, v1).normalize(), true); flashOf(s.gun.id); if (b) FX.hit(end, e.clone().negate(), 'body'); else if (h) FX.hit(h.point, h.object === floor ? UP : h.face.normal, 'wall'); }
}
function trialDo(a) {
  const s = seen; if (s.fin || s.q.length) return; SFX.click(); if (a !== 'knife' && s.knife) { s.knife = false; DV.stop(0); VW.play('draw', 0); } trialName(a === 'knife');
  if (a === 'fire') { if (s.cd <= 0) trialShot(); s.left = 2; } else if (a === 'reload') { if (s.rl <= 0) { s.rl = 1.8; trialSound('reload') || SFX.reload(); } }
  else if (a === 'inspect') { s.rl = 0; VW.play('inspect'); trialSound('inspect'); } else if (a === 'knife') { s.rl = 0; s.knife = true; DV.play('draw'); s.next = 'dance'; }
  else if (a === 'kill' || a === 'fin') { if (!seenAt) return; trialPrey(); const last = a === 'fin'; s.n = last ? 5 : s.n % 5 + 1; s.aim = true; s.rl = 0; trialShot(); s.q.push([.09, trialShot], [.24, () => { const g = s.prey, id = s.gun.id; s.prey = null; s.aim = false; if (!g) return; dropBody(g, camera.position.x, camera.position.z); const h = last ? SHOTS.one(id, 'fin', { vol: .95 }) : SHOTS.kill(id, s.n);
    const w = KILLS.go(id, g, { last, eye: camera.position.clone(), q: camera.quaternion.clone(), f0: camera.fov, free: freeFrom(g.position), cam: last, say: BADGE.title }); s.out.push([g, w]); BADGE.show(id, s.n, 5, { ace: last, last }); if (last) { s.fin = { t: 0, D: w.D, w, h }; document.body.classList.add('cine'); $('finSkip').textContent = TOUCH ? 'Chạm để bỏ qua' : 'Space hoặc chuột để bỏ qua'; } }]); }
}
function trialEnd(cut) { const s = seen, f = s.fin; if (!f) return; s.fin = null; document.body.classList.remove('cine'); BADGE.untitle(); if (cut) { f.w.stop(); VFX.CAM.on = false; VFX.dim(0); SHOTS.stop(f.h, .3); } if (s.n === 5) s.n = 0; }
function trialStop() { const s = seen; trialEnd(true); SHOTS.stop(s.snd, .06); if (s.prey) scene.remove(s.prey); VFX.clear(); s.out.forEach(([g, w]) => { scene.remove(g); w && w.body.end(); }); BADGE.clear(); BADGE.untitle(); FX.clear(); VW.stop(0); tryGun = null; document.body.classList.remove('trial', 'cine'); $('arSee').classList.remove('g'); seeButtons(MOVES3); }
function renderTrial(dt) {
  const s = seen, on = WORLD.U.on, was = on.value, ex = renderer.toneMappingExposure; trialEye(); if (camera.fov !== 72) { camera.fov = 72; camera.updateProjectionMatrix(); } if (vmCam.fov !== STAGE.hand) { vmCam.fov = STAGE.hand; vmCam.updateProjectionMatrix(); } vmCam.rotation.copy(camera.rotation);
  s.cd -= dt; if (!s.fin && !s.knife && s.rl <= 0 && s.cd <= 0 && !s.q.length && (s.hold || s.left > 0)) { if (!s.hold) s.left--; trialShot(); } for (const q of s.q.slice()) if ((q[0] -= dt) <= 0) { s.q.splice(s.q.indexOf(q), 1); q[1](); } if (s.rl > 0) s.rl = Math.max(0, s.rl - dt); if (s.next && !DV.mv) { DV.play(s.next, .12); s.next = null; } if (s.knife && !s.next && !DV.mv && DV.name !== 'dance') { s.idle = (s.idle || 0) + dt; if (s.idle > 1.6) { s.idle = 0; s.knife = false; trialName(false); DV.stop(0); VW.play('draw', 0); } } else s.idle = 0;
  VW.step(dt, { gun: !s.knife, ads: 0, reload: s.rl > 0 ? 1 - s.rl / 1.8 : -1, swap: 0, sp: 0, bob: 0, crouch: 0, lx: 0, ly: 0, side: 0, vy: 0, hide: false, bare: true, swing: 0, heavy: false, dyaw: 0, dpitch: 0, still: true }); DV.step(dt, { on: s.knife });
  if (s.prey) moveBody(s.prey, 0, 0, 0, { dt, aim: 0 }); for (const o of s.out.slice()) { const [g, w] = o; if (g.userData.P3) PEOPLE.pose(g, 0, 0, { dt }); if (!w || w.t >= w.D) { scene.remove(g); if (w) w.body.end(); s.out.splice(s.out.indexOf(o), 1); } } if (!s.prey && !s.out.length && !s.fin) trialPrey(); if (s.fin && (s.fin.t += dt) >= s.fin.D) trialEnd();
  const cine = VFX.camStep(camera, dt); FX.step(dt); VFX.step(dt, camera); BADGE.step(dt); if (seenAt) return STAGE.draw(cine ? 0 : WORLD.LOOK[seenAt.id].vm);
  on.value = 0; renderer.toneMappingExposure = 1; lobby.userData.podium.visible = false; if (lobbyObj) lobbyObj.visible = false; STAGE.wipe(); renderer.render(lobby, lobbyCam); if (lobbyObj) lobbyObj.visible = true; renderer.clearDepth(); renderer.render(vmScene, vmCam); on.value = was; renderer.toneMappingExposure = ex; STAGE.finish('');
}
function renderSeen(dt) {
  if (seen.gun) return renderTrial(dt);
  VW.root.visible = VW.gunR.visible = VW.knR.visible = false; /* newGear may just have put the equipped rifle back */ if (seen.next && !DV.mv) { DV.play(seen.next, .12); seen.next = null; } const on = WORLD.U.on, was = on.value, ex = renderer.toneMappingExposure, p = seenAt ? seenAt.spawn : [0, 0]; camera.position.set(p[0], 1.6, p[1] - 1.5); camera.rotation.set(0, 0, 0, 'YXZ'); if (camera.fov !== 72) { camera.fov = 72; camera.updateProjectionMatrix(); } if (vmCam.fov !== STAGE.hand) { vmCam.fov = STAGE.hand; vmCam.updateProjectionMatrix(); } vmCam.rotation.copy(camera.rotation);
  DV.step(dt, { on: true }); if (seenAt) { FX.step(dt); STAGE.draw(WORLD.LOOK[seenAt.id].vm); return; }
  on.value = 0; renderer.toneMappingExposure = 1; lobby.userData.podium.visible = false; if (lobbyObj) lobbyObj.visible = false; STAGE.wipe(); renderer.render(lobby, lobbyCam); if (lobbyObj) lobbyObj.visible = true; renderer.clearDepth(); renderer.render(vmScene, vmCam); on.value = was; renderer.toneMappingExposure = ex; STAGE.finish('');
}
$('skSee').onclick = see; $('arSeeX').onclick = () => { SFX.click(); unsee(); }; $('arSee').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b && !(seen && seen.gun && b.dataset.m === 'fire' && e.detail)) seePlay(b.dataset.m); });
$('arSee').addEventListener('pointerdown', e => { const b = e.target.closest('[data-m=fire]'); if (!b || !seen || !seen.gun) return; e.preventDefault(); trialDo('fire'); if (seen.gun) { seen.hold = true; seen.left = 0; } }); for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, () => { if (seen && seen.gun) seen.hold = false; });
$('armory').addEventListener('pointerdown', () => { if (seen && seen.fin && seen.fin.t > 1) trialEnd(true); }, true);
document.addEventListener('keydown', e => { if (state !== 'menu' || !$('armory').classList.contains('on') || e.repeat || capture) return; if (!seen) { if (e.code === S.kb.inspect) see(); return; } if (seen.gun) { if (seen.fin) { if (seen.fin.t > 1 && ['Escape', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); trialEnd(true); } return; } if (e.code === 'Escape') unsee(); else if (e.code === S.kb.reload) trialDo('reload'); else if (e.code === S.kb.inspect) trialDo('inspect'); else if (e.code === S.kb.knife) trialDo('knife'); return; } if (e.code === 'Escape') unsee(); else if (e.code === S.kb.inspect) seePlay('dance'); else if (e.code === S.kb.knife) seePlay('draw'); });
$('armory').addEventListener('mousedown', e => { if (!seen || e.target.closest('#arSee button')) return; const c = 'Mouse' + e.button; if (seen.gun) { if (c === S.kb.fire && !seen.fin) { trialDo('fire'); seen.hold = true; seen.left = 0; } return; } if (c === S.kb.fire) seePlay('cut'); else if (c === S.kb.ads) seePlay('stab'); }); $('armory').addEventListener('contextmenu', e => { if (seen) e.preventDefault(); });
$('again').onclick = () => { if (ON) { if (ON.host) hostPick(); return; } audioInit(); whenReady(() => { $('hud').style.display = 'block'; lockPointer(); newMatch(); showPause(false); }); };
$('toMenu').onclick = () => { if (ON) return netLeave(); $('end').classList.remove('on'); state = 'menu'; clearFx(); $('menu').classList.add('on'); enemies.forEach(e => bury(e.g)); enemies = []; };

/* ---------------- settings: keybinds & crosshair ---------------- */
const KB_LABEL = { fire: 'Bắn / chém', ads: 'Ngắm ADS / đâm mạnh', gun: 'Cầm súng', knife: 'Rút vũ khí cận chiến', fwd: 'Đi tới', back: 'Lùi', left: 'Sang trái', right: 'Sang phải', walk: 'Đi bộ êm', crouch: 'Ngồi', jump: 'Nhảy', reload: 'Thay đạn', inspect: 'Múa cận chiến / ngắm súng', ab1: 'Kỹ năng Q', ab2: 'Kỹ năng E', ab3: 'Kỹ năng C', ult: 'Tối thượng', a1: 'Chọn đáp án 1', a2: 'Chọn đáp án 2', a3: 'Chọn đáp án 3', a4: 'Chọn đáp án 4' };
function keyName(c) {
  if (!c) return '—';
  const M2 = { Mouse0: 'Chuột trái', Mouse1: 'Chuột giữa', Mouse2: 'Chuột phải', Mouse3: 'Chuột 4', Mouse4: 'Chuột 5', ShiftLeft: 'Shift', ShiftRight: 'Shift P', ControlLeft: 'Ctrl', ControlRight: 'Ctrl P', AltLeft: 'Alt', AltRight: 'Alt P', CapsLock: 'Caps', Backquote: '`', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Minus: '-', Equal: '=', Space: 'Space', Tab: 'Tab', Enter: 'Enter' };
  return M2[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
}
const KEYDESC = { fwd: 'Di chuyển (chạy có tiếng chân, vừa chạy vừa bắn thì đạn lệch)', walk: 'Đi bộ êm, ít bị phát hiện, đạn lệch ít hơn khi chạy', crouch: 'Ngồi', jump: 'Nhảy; chạy tới và nhảy để trèo lên thùng, bục', reload: 'Thay đạn', inspect: 'Múa cận chiến, hoặc ngắm skin súng đang cầm (mỗi loại một kiểu)', ab3: 'Kỹ năng 1 của đặc vụ', ab1: 'Kỹ năng 2 của đặc vụ', ab2: 'Kỹ năng 3 của đặc vụ', ult: 'Tối thượng (nạp bằng điểm hạ)', a1: 'Chọn đáp án khi đấu súng (hoặc bấm chuột)' };
function drawKeyList() {
  const rows = Object.keys(KEYDESC).map(a => {
    const k = a === 'fwd' ? ['fwd', 'left', 'back', 'right'].map(x => keyName(S.kb[x])).join('') : a === 'a1' ? ['a1', 'a2', 'a3', 'a4'].map(x => keyName(S.kb[x])).join(' ') : keyName(S.kb[a]);
    return `<kbd>${esc(k)}</kbd><span>${KEYDESC[a]}</span>`;
  });
  rows.splice(5, 0, `<kbd>${esc(keyName(S.kb.fire))}</kbd><span>Bắn. Đứng yên thì đạn vào đúng tâm ngắm. Trúng đầu = câu dễ, trúng thân = câu trung bình. Bị bắn sau lưng = câu khó (gõ pinyin, nối từ, xếp câu)</span>`, `<kbd>${esc(keyName(S.kb.ads))}</kbd><span>Giữ để nhìn qua ống ngắm (phóng to 2,5 lần, đi chậm hơn, vừa đi vừa bắn đỡ lệch hơn)</span>`, `<kbd>${esc(keyName(S.kb.gun))} / ${esc(keyName(S.kb.knife))}</kbd><span>Đổi súng / dao (hoặc lăn chuột). Dao chạy nhanh hơn, chém trúng = câu dễ và +1 điểm tối thượng</span>`);
  rows.push('<kbd>Esc</kbd><span>Tạm dừng</span>');
  $('keyList').innerHTML = rows.join('');
}
function drawKB() {
  $('kbList').innerHTML = Object.keys(KB_LABEL).map(a => `<span>${KB_LABEL[a]}</span><button data-a="${a}">${esc(keyName(S.kb[a]))}</button>`).join('');
}
$('kbList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (capture) return;
  const a = b.dataset.a; b.classList.add('wait'); b.textContent = 'Nhấn phím…';
  capture = k => {
    capture = null;
    if (k !== 'Escape') { const other = Object.keys(S.kb).find(x => x !== a && S.kb[x] === k && ANS.includes(x) === ANS.includes(a)); if (other) S.kb[other] = S.kb[a]; S.kb[a] = k; saveS(); }
    drawKB(); drawKeyList(); if (M) hudAbil();
  };
};
$('kbReset').onclick = () => { S.kb = Object.assign({}, KB_DEF); saveS(); drawKB(); drawKeyList(); };
const XH_PRESETS = [
  ['Mặc định', XH_DEF],
  ['Chấm', { c: '#ffffff', ol: 1, olO: 0.6, olT: 1, dot: 1, dotT: 4, dotO: 1, in: [0, 6, 2, 3, 1], out: [0, 2, 2, 10, 0.35], mv: 0, fe: 0 }],
  ['Chữ thập nhỏ', { c: '#00ff4c', ol: 1, olO: 0.5, olT: 1, dot: 0, dotT: 2, dotO: 1, in: [1, 4, 2, 2, 1], out: [0, 2, 2, 10, 0.35], mv: 0, fe: 0 }],
  ['Chữ thập + chấm', { c: '#ffff3c', ol: 1, olO: 0.6, olT: 1, dot: 1, dotT: 2, dotO: 1, in: [1, 5, 2, 4, 1], out: [0, 2, 2, 10, 0.35], mv: 1, fe: 1 }],
  ['Hai lớp', { c: '#ff3ccf', ol: 1, olO: 0.5, olT: 1, dot: 0, dotT: 2, dotO: 1, in: [1, 6, 2, 3, 0.9], out: [1, 3, 2, 12, 0.5], mv: 1, fe: 1 }]
];
const XH_SW = ['#2de1c2', '#ffffff', '#00ff4c', '#ffff3c', '#00e5ff', '#ff3ccf', '#ff5a36'];
const XH_CTL = [
  ['Viền'], ['Bật viền', 'ol', 'tog'], ['Độ đậm viền', 'olO', 0, 1, 0.05], ['Độ dày viền', 'olT', 1, 3, 1],
  ['Chấm giữa'], ['Bật chấm', 'dot', 'tog'], ['Kích thước', 'dotT', 1, 8, 1], ['Độ đậm', 'dotO', 0, 1, 0.05],
  ['Vạch trong'], ['Bật vạch trong', 'in.0', 'tog'], ['Độ dài', 'in.1', 0, 20, 1], ['Độ dày', 'in.2', 1, 10, 1], ['Khoảng hở', 'in.3', 0, 20, 1], ['Độ đậm', 'in.4', 0, 1, 0.05],
  ['Vạch ngoài'], ['Bật vạch ngoài', 'out.0', 'tog'], ['Độ dài', 'out.1', 0, 20, 1], ['Độ dày', 'out.2', 1, 10, 1], ['Khoảng hở', 'out.3', 0, 40, 1], ['Độ đậm', 'out.4', 0, 1, 0.05],
  ['Độ nở tâm'], ['Nở khi di chuyển', 'mv', 'tog'], ['Nở khi bắn', 'fe', 'tog']
];
const xg = p => { const [a, i] = p.split('.'); return i == null ? S.xh[a] : S.xh[a][+i]; };
const xs = (p, v) => { const [a, i] = p.split('.'); if (i == null) S.xh[a] = v; else S.xh[a][+i] = v; };
function drawXHSet() {
  $('xhCtl').innerHTML = XH_CTL.map((c, i) => c.length === 1 ? `<div class="xhsec">${c[0]}</div>`
    : c[2] === 'tog' ? `<div class="row"><label>${c[0]}</label><div class="seg"><button data-i="${i}" data-v="1" class="${xg(c[1]) ? 'on' : ''}">Bật</button><button data-i="${i}" data-v="0" class="${xg(c[1]) ? '' : 'on'}">Tắt</button></div></div>`
    : `<div class="row"><label>${c[0]}</label><input type="range" data-i="${i}" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${xg(c[1])}"><span class="v">${xg(c[1])}</span></div>`).join('');
  $('xhSw').innerHTML = XH_SW.map(c => `<button data-c="${c}" style="background:${c}" class="${S.xh.c === c ? 'on' : ''}" aria-label="${c}"></button>`).join('');
  $('xhCol').value = S.xh.c; $('xhCode').value = xhCode(S.xh); xhPrev();
}
function xhPrev() { xhK = null; drawXH($('xhP').getContext('2d'), 200, S.xh, 0); $('xhCode').value = xhCode(S.xh); saveS(); }
$('xhPresets').innerHTML = XH_PRESETS.map((p, i) => `<button class="sbtn" data-p="${i}">${p[0]}</button>`).join('');
$('xhPresets').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.xh = JSON.parse(JSON.stringify(XH_PRESETS[+b.dataset.p][1])); drawXHSet(); };
$('xhCtl').addEventListener('input', e => { const c = XH_CTL[+e.target.dataset.i]; if (!c) return; xs(c[1], +e.target.value); e.target.nextElementSibling.textContent = e.target.value; xhPrev(); });
$('xhCtl').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; xs(XH_CTL[+b.dataset.i][1], +b.dataset.v); drawXHSet(); });
$('xhSw').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.xh.c = b.dataset.c; drawXHSet(); };
$('xhCol').oninput = e => { S.xh.c = e.target.value; xhPrev(); };
$('xhCopy').onclick = async () => { try { await navigator.clipboard.writeText($('xhCode').value); $('xhMsg').textContent = 'Đã sao chép mã.'; } catch (e) { $('xhCode').select(); $('xhMsg').textContent = 'Không sao chép tự động được, hãy bôi đen và Ctrl+C.'; } };
$('xhApply').onclick = () => { const x = xhParse($('xhCode').value); if (!x) { $('xhMsg').textContent = 'Mã không hợp lệ.'; return; } S.xh = x; drawXHSet(); $('xhMsg').textContent = 'Đã áp dụng.'; };
let setFrom = null;
function openSettings(from) { setFrom = from; drawKB(); drawXHSet(); $('settings').classList.add('on'); }
$('openSet').onclick = () => openSettings('menu');
$('pSet').onclick = () => openSettings('pause');
$('setClose').onclick = () => { capture = null; $('settings').classList.remove('on'); };
drawKeyList();


/* ================= ONLINE: two players, same rules as solo =================
   coop: both fight the same enemies; the room creator's device moves the enemies.
   duel: a hit asks BOTH players the same question (headshot easy, body mid). Only someone shot in the back gets a hard one
   of their own instead. First right answer wins, a wrong answer or running out of time loses, both out of time is a draw.
   The room creator's device is the referee and goes by the time each player needed on their own screen. */
const num = v => Number.isFinite(+v) ? +v : 0, r2 = v => Math.round(v * 100) / 100, nameOf = p => String((p && p.n) || 'Người chơi').slice(0, 16);
const agentIx = id => Math.max(0, AGENTS.findIndex(a => a.id === id));
S.mode = S.mode === 'duel' ? 'duel' : 'coop';
// two devices often share one account, so an unnamed player is called after the device
if (!S.dev) { S.dev = (TOUCH ? 'Điện thoại ' : 'Máy tính ') + Math.floor(10 + Math.random() * 90); saveS(); }
const myName = () => (S.nm || '').trim().slice(0, 16) || S.dev;
function net(...ev) { if (!ON) return; ON.q.push([++ON.seq, M ? M.round : 0, ...ev]); if (ON.q.length > 14) ON.q.shift(); netSend(); }
function netNew(host) { return { host, me: host ? 0 : 1, q: [], seq: 0, last: -1, peer: null, seen: performance.now(), heard: performance.now(), g: null, id: 0, r: 0, phase: '', mode: 'coop', t: 0, dead: false, rdy: 0, sn: 0, se: [0, 0, 0], psn: -1, wt: 0, away: false, fin: null, done: {}, race: [], av: null }; }
// both players start together, once both have the map; nobody waits longer than 15 seconds for it
const mapWait = () => { if (!ON.map || !ON.r) return false; const t = performance.now() - ON.mapAt; return !STAGE.ready(ON.map.id) && !STAGE.jobs[ON.map.id].bad && t < 15000 || !armed && t < 8000; }; // and the chosen weapon
let sentAt = 0;
/* A small black box (v20): the last steps of a page that the phone closed by itself, and how the fingers were heard in every round. It goes into the player's own private documents (Net.log in net.js, gone after three days), nowhere else,
   so that a fault that shows only on their phones can be understood afterwards. No names, no words: only what the game did. how: killed = the page died without a word (the phone or a crash), taken = the app took the frame away, left = it went to another address. life = { t0 start, t last sign of life, open, st state, r round, c: [[second, what happened], ...] } */
const BBOX = (() => {
  const o = store.get('life', null) || {}, now = Date.now(), near = now - o.t < 12e5, died = near && (!!o.open || !!o.st && o.st !== 'menu'), me = { n: died ? (o.n | 0) + 1 : 0, t0: now, t: now, open: true, st: '', r: 0, c: [] }, put = () => { me.t = Date.now(); me.st = state; me.r = M ? M.round | 0 : 0; store.set('life', me); };
  const said = c => (c || []).slice(-60).map(x => x[0] + ' ' + x[1]), os = ((navigator.userAgent.match(/(iPhone OS|CPU OS|Android|Mac OS X|Windows NT) ?[\d_.]+/) || [''])[0] + ' ' + (navigator.userAgent.match(/Version\/[\d.]+/) || [''])[0]).trim();
  const about = () => ({ t: Date.now(), v: Net.v, dev: S.dev || '', os, scr: [innerWidth, innerHeight, devicePixelRatio, VIEW.turned ? 1 : 0, STAGE.ratio, STAGE.Q], use: [S.gfx, S.skin, S.melee, S.agent, S.map] });
  crumb = w => { me.c.push([Math.round((Date.now() - now) / 100) / 10, w]); if (me.c.length > 60) me.c.splice(0, me.c.length - 60); put(); };
  setInterval(put, 1500); addEventListener('beforeunload', () => { me.bu = 1; }); addEventListener('pagehide', () => { me.open = false; put(); }); addEventListener('pageshow', () => { me.open = true; me.bu = 0; }); document.addEventListener('visibilitychange', () => crumb(document.hidden ? 'hid' : 'vis'));
  addEventListener('error', e => crumb('err ' + String(e.message || '').slice(0, 70))); addEventListener('unhandledrejection', e => crumb('rej ' + String(e.reason && e.reason.message || e.reason || '').slice(0, 70)));
  const gl = $('c'); gl.addEventListener('webglcontextlost', () => crumb('gl lost')); gl.addEventListener('webglcontextrestored', () => crumb('gl back')); let w0 = 0, s0 = 0, x0 = 0, q0 = 0; setInterval(() => { const [w, s, x, q] = Net.ev; if (state !== 'menu' && !document.hidden) crumb('fps ' + Math.round(STAGE.fps) + ' j' + (work.ms / (work.n || 1)).toFixed(1) + (work.late ? ' l' + work.late : '') + (ON ? ' w' + (w - w0) + ' s' + (s - s0) + (x > x0 ? ' x' + (x - x0) + ' ' + Net.dberr : '') + (q > q0 ? ' a' + (q - q0) : '') : '')); w0 = w; s0 = s; x0 = x; q0 = q; work.ms = work.n = work.late = 0; }, 12000);
  let px = 0, was = '', slow = 0, d0 = 0, t0 = 0, k = 0; const look = () => { if (TOUCH) crumb('look ' + Math.round(FG.n.turn - t0) + '/' + (FG.n.down - d0) + ' ' + FG.n.lost + ' ' + FG.n.steal); t0 = FG.n.turn; d0 = FG.n.down; }; // points turned / fingers put down in this round, fingers whose end was never told, looks taken over by a newer finger
  crumb.step = raw => {
    if (state !== was) { const w0 = was; was = state; if (state === 'over' || state === 'dead') look(); if (state === 'buy') { const i = renderer.info; crumb('r' + (M ? M.round : 0) + ' t' + i.memory.textures + ' g' + i.memory.geometries + ' p' + i.programs.length); } else crumb(state + (state === 'duel' && duel ? ' ' + duel.q.kind : '')); if (state === 'end' || state === 'menu' && w0 && w0 !== 'end') Net.log(Object.assign(about(), { id: 'm' + ++k, end: state, lived: Math.round((Date.now() - now) / 1000), again: me.n, c: said(me.c) })); }
    if (STAGE.ratio !== px) { px = STAGE.ratio; crumb('px ' + px); } if (raw > .7 && ++slow < 12) crumb('stop ' + raw.toFixed(1));
  };
  if (died) Net.log(Object.assign(about(), { id: 'd', how: o.open ? 'killed' : o.bu ? 'left' : 'taken', nav: (performance.getEntriesByType('navigation')[0] || {}).type || '', lived: Math.round((o.t - o.t0) / 1000), gap: Math.round((now - o.t) / 100) / 10, again: me.n, st: o.st || '', r: o.r | 0, c: said(o.c) }));
})();
function netSend() {
  if (!ON || !Net.room) return; sentAt = performance.now();
  const o = { n: myName(), v: Net.v, a: S.agent, sk: S.skin, me: S.melee, w: P.weapon === 'knife' ? 1 : 0, mv: [act3.n, act3.k], k: Math.round(sentAt), bk: ON.bk || null, ps: $('pause').classList.contains('on') ? 1 : null, qz: ON.mode === 'coop' && duel && !duel.locked ? packAny(duel.q) : null, gp: ON.host ? ON.pid || '' : '', q: ON.q, rdy: ON.rdy, rr: mapWait() ? 0 : ON.r, mp: ON.host ? nextMap().id : '', p: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r2(P.yaw), r2(P.pitch), P.crouch > .5 ? 1 : 0, r2(Math.hypot(P.vel.x, P.vel.z)), P.stealth > 0 ? 1 : 0],
    d: duel ? enemies.indexOf(duel.e) : -1, dm: duel ? Math.round(duelClock()) : 0, pl: state === 'play' || state === 'duel' ? 1 : 0, dd: ON.dead && M ? M.round : 0, rv: AB.revive ? 1 : 0, sn: ON.sn, se: ON.se };
  if (ON.host && ON.g) { o.g = Object.assign({}, ON.g, { t: r2(ON.g.t) }); if (ON.mode === 'coop' && M) o.e = enemies.map(e => [r2(e.g.position.x), r2(e.g.position.z), r2(e.yaw), e.go ? 1 : 0, e.alive ? 1 : 0, r2(Math.max(0, e.blind)), r2(e.det2 || 0)]); }
  Net.set(o);
}
setInterval(() => {
  if (!ON || !Net.room) return; Net.playing = !!ON.phase && ON.phase !== 'end'; if (performance.now() - (ON.tick || performance.now()) > 2500) ON.seen = ON.heard = performance.now(); ON.tick = performance.now(); // this device slept
  const now = performance.now(), had = !!ON.peer, inGame = ON.phase && ON.phase !== 'pick';
  // Stay with the same partner while they are really there; a reloaded tab comes back as a new peer.
  const all = Net.others().filter(p => !!p.presence.host !== ON.host && (!p.presence.bye || ON.phase)), keep = all.find(p => p.peer === ON.pid), heir = ON.r && all.find(p => p.peer !== ON.pid && p.presence.bk && p.idle < 1500 && (p.presence.bk === ON.pid || !keep || keep.idle > 1500)); // the same person on a page loaded again
  const o = heir || (keep && (keep.idle < 7000 || !all.some(p => p !== keep && p.idle < 2500)) ? keep : all[0]);
  if (o) {
    if (o.peer !== ON.pid) { const was = ON.pid, back = was && ON.phase; ON.pid = o.peer; ON.last = -1; ON.pk = null; ON.peer = o.presence; if (back && ON.host) { if (ON.r && ON.g && ON.g.ph !== 'end' && o.presence.bk) { feed(esc(nameOf(ON.peer)) + ' đã vào lại, đánh lại vòng này'); ON.seen = ON.heard = now; return hostRound(true); } drawRoom(); return hostPick(); } }
    const p = ON.peer = o.presence; ON.seen = now; ON.heard = Math.max(ON.heard, now - o.idle); ON.idle = o.idle; ON.gap = o.gap; if (p.me !== ON.pme || p.sk !== ON.psk) { ON.pme = p.me; ON.psk = p.sk; Promise.all([MELEE.load(peerArm().id), ...peerGear()].filter(Boolean).map(soft)).then(newGear); } if (p.mp && !ON.host && (state === 'end' || state === 'menu' && !ON.phase) && MAPS.some(m => m.id === p.mp)) STAGE.prepare(p.mp);
    if (p.bye && ON.phase) return netLeave(nameOf(p) + ' đã rời trận.');
    if (!ON.host && p.gp && p.gp !== Net.myPeer() && Net.myPeer()) { ON.no = (ON.no || 0) + 1; if (ON.no > (ON.bk ? 500 : 80)) return netLeave('Phòng ' + Net.code + ' đã đủ 2 người.'); } else ON.no = 0;
    if (ON.last < 0) ON.last = (p.q || []).reduce((m, e) => Math.max(m, num(e[0])), 0);
    if (!ON.host && p.g && !ON.no) netG(p.g);
    if (ON) for (const e of p.q || []) if (num(e[0]) > ON.last) { ON.last = num(e[0]); if (M && e[1] === M.round) netEvent(e.slice(2)); if (!ON) return; }
  } else if (had && now - (inGame ? ON.heard : ON.seen) > (inGame ? AWAY : ON.phase ? 12000 : 500)) { if (ON.phase) return netLeave(nameOf(ON.peer) + ' mất kết nối quá lâu nên trận đã dừng.'); ON.peer = null; ON.pid = ''; ON.last = -1; } // before a match just keep the room open and wait
  if (!ON) return;
  if (had !== !!ON.peer) { drawRoom(); if (ON.peer) { SFX.lockIn(); $('onMsg').textContent = nameOf(ON.peer) + (ON.host ? ' vừa vào phòng.' : ' đang ở trong phòng.'); } else { SFX.click(); $('onMsg').textContent = 'Người kia vừa rời phòng hoặc đang chuyển ứng dụng. Phòng vẫn mở.'; } }
  if (now - (ON.uiAt || 0) > 400) { ON.uiAt = now; mateTag(now); }
  if (ON.host && ON.back && ON.peer) { ON.back = false; hostRound(true); } // this device was away and is the referee: the round starts anew, the score stays
  if (ON.host) netJudge();
  if (ON.host && ON.g && ON.g.ph === 'pick' && ON.rdy === ON.g.id && ON.peer && ON.peer.rdy === ON.g.id) hostRound();
  const gone = inGame && ON.phase !== 'end' && ON.peer ? now - ON.heard : 0, lag = gone > 1500 && (ON.idle > 4000 || now - ON.seen > 1500); ON.away = gone > 5000; $('lag').style.display = lag ? 'block' : 'none';
  if (lag) put($('lag'), 'text', ON.away ? nameOf(ON.peer) + ' mất kết nối. Đang chờ vào lại… ' + Math.max(0, Math.ceil((AWAY - gone) / 1000)) + ' giây' : 'Mạng chậm, đang chờ ' + nameOf(ON.peer) + '…');
  if (now - sentAt > (ON.phase && ON.phase !== 'pick' ? 45 : 400)) netSend();
}, 25);

/* ---- room creator: rounds and score ---- */
function hostPick() { ON.g = { id: Math.floor(Math.random() * 1e9) + 1, m: S.mode, map: nextMap().id, first: S.first, ls: S.lessons, df: S.diff, r: 0, ph: 'pick', t: 0, sc: [0, 0], foes: [] }; netG(ON.g); netSend(); }
function hostRound(anew) { // anew: the same round once more, because somebody had to come back. g.r counts every start (messages belong to one), g.n the rounds as the players count them
  const g = ON.g, map = MAPS.find(m => m.id === g.map); g.r++; g.n = anew && g.n ? g.n : (g.n || 0) + 1; g.ph = 'buy'; g.t = g.r === 1 ? 8 : 4; g.w = ''; g.why = ''; ON.fin = null; ON.hold = 0; ON.race = [];
  if (g.m === 'coop') {
    const n = Math.min(5, 3 + Math.floor((g.n - 1) / 2)), f = shuffle(AGENTS.map((a, i) => i).filter(i => AGENTS[i].id !== S.agent && AGENTS[i].id !== (ON.peer && ON.peer.a)));
    g.foes = shuffle(map.spots.map((s, i) => i)).slice(0, n).map((s, i) => [s, f[i % f.length]]);
  }
  netG(g); netSend();
}
function hostFrame(dt) {
  const g = ON.g, pp = ON.peer || {}; if (ON.away && g.ph !== 'end' || g.ph === 'back') return; // nothing goes on without the other player
  if (g.ph === 'buy') { if ((pp.rr !== g.r || mapWait()) && (ON.hold += dt) < 20) return; g.t -= dt; // wait until both devices have the map
    if (g.t <= 0) { g.ph = 'play'; g.t = 100; netG(g); netSend(); } }
  else if (g.ph === 'play') {
    if (!duel && !(num(pp.d) >= 0)) g.t -= dt; // the clock stops during a gunfight, as in solo
    if (!ON.fin) {
      if (g.m === 'coop') { if (enemies.length && enemies.every(e => !e.alive)) ON.fin = { t: 1.1, w: 'a', why: 'Đã hạ toàn bộ địch' }; else if (ON.dead && pp.dd === g.r) ON.fin = { t: 1.5, w: 'n', why: 'Cả hai đã bị hạ' }; }
      if (!ON.fin && g.t <= 0) ON.fin = { t: 0, w: g.m === 'coop' ? 'n' : 'd', why: 'Hết giờ' };
    }
    if (ON.fin && (ON.fin.t -= dt) <= 0) {
      const w = ON.fin.w; if (w === 'a' || w === 0) g.sc[0]++; else if (w === 'n' || w === 1) g.sc[1]++;
      g.w = w; g.why = ON.fin.why; g.ph = 'over'; g.t = g.w === 'd' ? 3.6 : g.m === 'duel' ? 8.6 : g.w === 'a' ? 5.6 : 7; netG(g); netSend(); // long enough for the finisher, and for whoever was hit to read the word
    }
  } else if (g.ph === 'over') { g.t -= dt; if (g.t <= 0) { if (Math.max(...g.sc) >= g.first) { g.ph = 'end'; netG(g); netSend(); } else hostRound(); } }
}
/* ---- both devices: follow the referee's state ---- */
function netG(g) {
  if (g.id !== ON.id) { if (g.ph !== 'pick') return; ON.id = g.id; ON.r = 0; ON.phase = 'pick'; ON.mode = g.m === 'duel' ? 'duel' : 'coop'; ON.map = MAPS.find(m => m.id === g.map) || MAPS[0]; STAGE.prepare(ON.map.id); ON.g = ON.host ? g : null; return openPick(); }
  if (g.ph === 'pick') return;
  if (!ON.host) ON.g = g;
  if (Math.abs(ON.t - g.t) > .5) ON.t = num(g.t);
  if (g.r !== ON.r && g.ph !== 'end') {
    if (!ON.r) { M = { round: 0, us: 0, them: 0, kills: 0, deaths: 0, right: 0, wrong: 0, missed: [], ambush: 0 }; AB.ult = 0; P.reserve = 75; if (ON.old) { Object.assign(M, ON.old.M); AB.ult = num(ON.old.ult); ON.old = null; $('menu').classList.remove('on'); $('load').classList.remove('on'); } randMap = null; ON.mapAt = performance.now(); STAGE.prepare(ON.map.id); buildMap(ON.map); buildVM(); $('agentSel').classList.remove('on'); $('end').classList.remove('on'); leaveLobby(); $('hud').style.display = 'block'; if (TOUCH) showPause(false); }
    ON.r = g.r; ON.phase = 'buy'; ON.t = num(g.t); ON.dead = false; ON.spec = false; ON.wt = 0; ON.done = {}; if (duel) netCancel(); netScore(g); M.round = g.r - 1; M.no = num(g.n) || g.r; startRound(); buyT = ON.t;
  }
  if (g.ph === ON.phase) return;
  ON.phase = g.ph; ON.t = num(g.t);
  if (g.ph === 'play' && state === 'buy') { state = 'play'; banner('BẮT ĐẦU', ON.mode === 'coop' ? 'Cùng nhau hạ toàn bộ địch' : 'Tìm và hạ ' + nameOf(ON.peer), 'win'); }
  if (g.ph === 'over') { if (duel) { const q = duel.q; netCancel(); if (g.w === 'd' && q.kind !== 'order') learnCard(q.w, false); } netScore(g); const w = g.w === 'a' || g.w === ON.me; endRound(w, g.why || (ON.mode === 'duel' ? (w ? 'Bạn hạ ' : 'Bạn bị hạ bởi ') + nameOf(ON.peer) : '')); if (g.w === 'd') afterFin(() => banner('HÒA VÒNG', g.why, '')); }
  if (g.ph === 'end') { netScore(g); $('dead').classList.remove('on'); showPause(false); endMatch(); $('again').textContent = ON.host ? 'TRẬN MỚI' : 'CHỜ CHỦ PHÒNG…'; $('again').disabled = !ON.host; }
}
function netScore(g) { const s = g.sc || [0, 0], i = ON.mode === 'duel' ? ON.me : 0; M.us = num(s[i]); M.them = num(s[1 - i]); }
const peerSkin = () => SKINS.find(k => k.id === (ON.peer && ON.peer.sk));
function netFoes() {
  if (ON.mode === 'coop') return (ON.g.foes || []).map(([s, a], i) => { const e = makeEnemy(mapDef.spots[num(s)] || mapDef.spots[0], i, AGENTS[num(a)] || AGENTS[0]); const q = !ON.host && ON.peer && ON.peer.e && ON.peer.e[i]; if (q) e.g.position.set(num(q[0]), 0, num(q[1])); e.det2 = 0; return e; });
  const e = makeEnemy([[0, 0], [0, 0]], 0, AGENTS[agentIx(ON.peer && ON.peer.a)], peerSkin()); e.name = nameOf(ON.peer); e.peer = true; mvSet(e.g); return [e];
}
function netSpawn() {
  const s = mapDef.spawn;
  if (ON.mode === 'coop') { P.pos.set(s[0] + (ON.me ? 1.6 : -1.6), 0, s[1] - 1.5); return; }
  if ((M.round + ON.me) % 2) return;
  const far = mapDef.spots.flat().filter(p => Math.abs(p[0]) < 29 && Math.abs(p[1]) < 29).sort((a, b) => Math.hypot(b[0] - s[0], b[1] - s[1]) - Math.hypot(a[0] - s[0], a[1] - s[1])), f = far.find(p => Math.hypot(p[0] - s[0], p[1] - s[1]) > 24 && ![-3, -1.5, 0, 1.5, 3].some(o => los(v1.set(s[0] + o, 1.6, s[1] - 1.5), v2.set(p[0], 1.5, p[1])))) || far[0]; // the far side, on a patrol point so it is always free, and out of sight of the other start
  P.pos.set(f[0], 0, f[1]); P.yaw = Math.atan2(f[0], f[1]);
}
/* ---- one-off moments from the other player ---- */
function netEvent([k, a, b, c, d, f]) {
  const pn = nameOf(ON.peer), foe = ON.mode === 'duel';
  const who = ON.av || enemies[0] && enemies[0].g, hand = who ? new THREE.Vector3(0, 1.4, 0).add(who.position) : null, face = who ? new THREE.Vector3(-Math.sin(who.rotation.y), 0, -Math.cos(who.rotation.y)) : null;
  if (k === 'smoke') throwTo({ x: num(a), z: num(b) }, num(f), () => { spawnSmoke({ x: num(a), z: num(b) }, Math.min(6, num(c)), Math.min(12, num(d)), num(f)); SFX.smoke(); }, hand);
  if (k === 'wall') { spawnWall({ x: num(a), z: num(b) }, num(c), !!d); SFX.wall(); }
  if (k === 'slow') throwTo({ x: num(a), z: num(b) }, num(c), () => { spawnZone({ x: num(a), z: num(b) }, 5, 9, num(c)); if (foe) zones[zones.length - 1].foe = true; SFX.smoke(); }, hand);
  if (k === 'mark' && !foe && enemies[a]) enemies[a].marked = true;
  if (k === 'blind') { const pa = ON.peer && ON.peer.a; if (who && num(b) > 5) { SFX.brush(); CAST.stroke(hand, face); } else if (who && pa === 'bacho') { SFX.roar(); CAST.roar(hand, face); } else if (who && pa === 'luctruc') CAST.flare(hand, face, 7); if (foe) { const ink = num(b) > 5; ON.wt = Math.max(ON.wt, ink ? 4 : Math.min(3, num(b))); $('white').classList.toggle('ink', ink); SFX.flash(); feed(esc(pn) + (ink ? ' phủ mực lên mắt bạn' : ' làm bạn lóa mắt'), true); } else for (const i of a || []) if (enemies[i]) { enemies[i].blind = num(b); enemies[i].detect = enemies[i].det2 = 0; CAST.hit(enemies[i].g.position, num(b) > 5); } }
  if (k === 'spot' && state === 'play' && enemies[a] && enemies[a].alive) startDuel(enemies[a], inView(enemies[a], 1.1) ? 'mid' : 'hard');
  if (k === 'kill' && !foe) { const e = enemies[a]; if (e && e.alive) { netDown(e); feed(`<b style="color:var(--teal)">${esc(pn)}</b> ⟶ <span style="color:var(--red)">${esc(e.name)}</span>`); } }
  if (k === 'down') feed(`<span style="color:var(--red)">${esc(enemies[a] ? enemies[a].name : 'Địch')}</span> ⟶ ${esc(pn)}`, true);
  if (k === 'duel' && foe && !ON.done[a] && !ON.done['r' + a]) {
    const q = unpackQ(b);
    if (state === 'play') { SFX.enemyShot(); startDuel(enemies[0], c ? 'hard' : q ? q.tier : 'mid', { did: a, q: c ? null : q }); }
    else if (duel && !duel.final && !duel.from) { // both hit each other at the same moment: that is face to face, and the smaller number decides whose question both get
      duel.back = false; duel.twin = a < duel.did ? duel.did : a;
      if (a < duel.did) { duel.did = a; if (!duel.locked) { duel.same = !!q; if (q) { duel.tier = q.tier; duel.at = performance.now(); newDuelQ(q.tier, 1, q); } } } else duel.same = true;
      if (!duel.locked) duelTag();
    }
  }
  if (k === 'ans' && foe && ON.host) netAnswer(1, !!a, b, num(c), !!d);
  if (k === 'res' && foe && !ON.host) netResult(num(a), !!b, c, [num(d), num(f)]);
}
function netDown(e) { const q = ON.peer && ON.peer.p || [0, 0, 0]; dropBody(e.g, num(q[0]), num(q[2])); e.alive = false; e.deathT = .001; e.ghost.visible = e.fx.visible = false; ON.kn = ON.kr === M.round ? ON.kn + 1 : 1; ON.kr = M.round; slay(e.g, peerSkin() || SKINS.find(k => k.id === 'std'), { n: ON.kn, last: enemies.every(x => !x.alive), cine: !(ON.dead && !ON.spec), far: e.g.position.distanceTo(P.pos) }); if (duel && duel.e === e) { netCancel(); feed('Đồng đội đã hạ địch này'); } hudAll(); }
function netCancel() { duel = null; duelKnife = false; $('duel').classList.remove('on'); state = 'play'; if (!locked()) lockPointer(); setTimeout(() => { if (state === 'play' && !locked()) showPause(true); }, 500); }
/* ---- player against player: the same question for both, first right answer wins ---- */
// shot in the back = the shooter stands within the 120° behind where the other player is looking
function netBack(e) { const p = ON.peer && ON.peer.p; return Math.abs(angDiff(Math.atan2(P.pos.x - e.g.position.x, P.pos.z - e.g.position.z) + Math.PI, p ? num(p[3]) : e.yaw)) > Math.PI * 2 / 3; }
// milliseconds this player has been looking at the question without answering; stands still once they answered
const duelClock = () => num(duel.locked ? duel.ms : Math.min(performance.now() - duel.at, duel.lim));
const sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' giây';
function lateText(D) { const t = D.times || [], a = t[ON.me], b = t[1 - ON.me]; return D.right && a && b ? `Bạn cũng đúng, nhưng đối thủ nhanh hơn: ${sec(b)} so với ${sec(a)}.` : 'Đối thủ đã trả lời đúng trước bạn' + (b ? ` (sau ${sec(b)}).` : '.'); }
function netStartDuel(e, did) { duel.did = did || M.round + '-' + Math.random().toString(36).slice(2, 8); if (ON.mode === 'duel' && !did) net('duel', duel.did, packQ(duel.q), duel.back ? 1 : 0); else netSend(); }
function netHold(ok, chosen) { // true = wait for the referee
  if (ON.mode !== 'duel' || !duel || duel.final) return false;
  duel.wait = true; duel.chosen = chosen; duel.right = ok; const out = !ok && chosen == null;
  if (ON.host) netAnswer(0, ok, duel.did, duel.ms, out); else net('ans', ok ? 1 : 0, duel.did, duel.ms, out ? 1 : 0);
  duelTag(ok ? 'Đúng! Đang so thời gian với đối thủ…' : 'Đang chờ kết quả…'); return true;
}
/* The referee: whoever answered first on their own clock decides the duel, so neither a slow network nor being the room creator helps. */
function netAnswer(who, ok, did, ms, out) { if (!ON.done[did] && !ON.race.some(a => a.who === who)) ON.race.push({ who, ok, did, ms, out, got: performance.now() }); }
function netJudge() {
  const J = ON.race, now = performance.now(); if (!J.length) return; if (ON.fin || ON.phase !== 'play') { ON.race = []; return; }
  J.sort((a, b) => a.ms - b.ms); const f = J[0], g = J[1], other = f.who ? (duel ? duelClock() : 1e9) : num(ON.peer && ON.peer.dm);
  if (!g && other < f.ms + (f.out ? 150 : 0) && now - f.got < 3000) return; // the other player may still turn out to be faster
  ON.race = []; const t = [0, 0]; J.forEach(a => { t[a.who] = a.ms; ON.done[a.did] = 1; }); if (duel) ON.done[duel.did] = ON.done[duel.twin] = 1;
  if (f.out && g && g.out) { ON.fin = { t: 0, w: 'd', why: 'Cả hai đều hết giờ trả lời' }; return; }
  const w = f.ok ? f.who : 1 - f.who, rv = w === 0 ? !!(ON.peer && ON.peer.rv) : AB.revive; net('res', w, rv ? 1 : 0, f.did, ...t); if (!rv) ON.fin = { t: 1.1, w, why: '' }; netResult(w, rv, f.did, t);
}
function netResult(w, rv, did, t) {
  if (ON.done['r' + did]) return; ON.done['r' + did] = 1;
  if (!duel) { if (state !== 'play') return; duel = { e: enemies[0], tier: 'easy', q: makeQ('easy') }; }
  duel.final = true; duel.times = t; const D = duel, foe = t[1 - ON.me];
  if (w === ON.me) { if (rv) { netCancel(); ON.wt = 4; $('white').classList.remove('ink'); SFX.revive(); feed(esc(nameOf(ON.peer)) + ' đã hồi sinh, bạn bị choáng 4 giây', true); } else winDuel(); if (D.right && foe > D.ms) feed('Bạn trả lời nhanh hơn ' + sec(foe - D.ms)); }
  else { AB.revive = rv; duel.late = !duel.wait || !!duel.right; loseDuel(duel.chosen); }
}
/* ---- every frame ---- */
const mateAlive = () => ON.peer && ON.peer.dd !== M.round;
function onlineFrame(dt, stop) {
  watch();  const step = dt, wall = performance.now(), real = Math.min(.5, (wall - (ON.wall || wall)) / 1000); dt = real; ON.wall = wall; // the match clock and the answer time follow real time even on a slow device
  if (ON.host) { hostFrame(dt); if (!ON) return; ON.t = ON.g.t; } else if (!duel && !(ON.peer && num(ON.peer.d) >= 0) || ON.phase !== 'play') ON.t = Math.max(0, ON.t - dt);
  dt = step;
  if (ON.phase === 'buy') buyT = ON.t; else if (ON.phase === 'play') roundTimer = Math.max(0, ON.t);
  if (state === 'duel') duelTick(real); else if (!ON.dead) updatePlayer(dt, !stop && !VFX.CAM.on && (state === 'play' || state === 'over'));
  if (state === 'end' || !ON) return;
  netEnemies(dt, ON.phase === 'play' && !ON.away); mateFrame(dt); if (ON.fall && ON.fall.deathT > 0) fallBody(ON.fall, dt); { const w = ON.phase === 'buy' && mapWait(); if (w) loadBar(STAGE.jobs[ON.map.id].p); if (w !== ON.lw) { ON.lw = w; $('loadGo').hidden = true; $('load').classList.toggle('on', w); if (!w) netSend(); } }
  ON.wt = Math.max(0, ON.wt - dt); put($('white'), 'opacity', Math.min(1, ON.wt / 1.5)); put($('white'), 'visibility', ON.wt > 0 ? 'visible' : 'hidden');
}
/* Between two updates a body walks at a steady speed from where it is to the newest position, over the usual time between updates, and a
   little further if the next one is late. o keeps the journey; returns the way it faces. */
function glide(o, g, x, y, z, yaw) {
  const now = performance.now(), k = ON.peer.k; if (!o.on) { o.w = yaw; o.vx = o.vz = 0; }
  if (o.k !== k) { const far = !o.on || Math.hypot(x - g.position.x, z - g.position.z) > 5; o.k = k; o.on = true; o.a = far ? [x, y, z] : g.position.toArray(); o.b = [x, y, z]; o.w0 = far ? yaw : o.w; o.dw = angDiff(yaw, o.w0); o.t = now; o.d = Math.max(45, Math.min(450, (ON.gap || 100) * 1.1)); o.vx = (x - o.a[0]) / o.d * 1000; o.vz = (z - o.a[2]) / o.d * 1000; }
  const f = Math.min(1.25, (now - o.t) / o.d), h = Math.min(1, f); g.position.set(o.a[0] + (o.b[0] - o.a[0]) * f, o.a[1] + (o.b[1] - o.a[1]) * h, o.a[2] + (o.b[2] - o.a[2]) * f); return o.w = o.w0 + o.dw * h;
}
const wayOf = (o, yaw) => Math.hypot(o.vx, o.vz) > .4 ? angDiff(Math.atan2(-o.vx, -o.vz), yaw) : 0; // walking direction seen from the body
function netEnemies(dt, active) {
  let wi = 0; const pp = ON.peer || {};
  eyeP.set(P.pos.x, P.pos.y + (P.crouch > .5 ? 1.05 : 1.6), P.pos.z);
  enemies.forEach((e, i) => {
    const g = e.g;
    if (!e.alive) { if (e.deathT > 0) { g.visible = true; fallBody(e, dt); } if (mvG === g) mvStep(dt, false); return; }
    e.ghost.visible = radarT > 0 || e.marked; e.fx.visible = e.blind > 0; if (e.blind > 0) { starry(e, dt); e.blind -= dt; }
    if (e.peer) {
      const p = (pp.p || []).map(num); if (p.length < 8) return; const o = e.way = e.way || {};
      e.yaw = glide(o, g, p[0], p[1], p[2], p[3]); e.cr = p[5]; e.walk += dt * p[6] * 1.9; g.rotation.y = e.yaw; g.visible = !p[7]; e.hit.scale.y = p[5] ? .7 : 1; e.hit.position.y = p[5] ? .68 : .97;
      moveBody(g, e.walk, p[6], p[5], { dt, aim: 1, pitch: p[4], dir: wayOf(o, e.yaw), air: airOf(g), melee: mvG === g && mvOn() }); if (mvG === g) mvStep(dt, true); e.seen = !p[7] && inView(e, 1.1) && los(eyeP, eyeE.set(g.position.x, g.position.y + 1.4, g.position.z)); return;
    }
    if (!ON.host) {
      const q = pp.e && pp.e[i]; if (!q) return;
      e.yaw = glide(e.way = e.way || {}, g, num(q[0]), WALK.land(num(q[0]), num(q[1])), num(q[1]), num(q[2])); e.go = q[3]; if (q[5]) e.blind = Math.max(e.blind, num(q[5])); e.detect = num(q[6]); if (!q[4]) return netDown(e);
      e.seen = inView(e, 1.1) && los(eyeP, eyeE.set(g.position.x, 1.6, g.position.z));
    } else netThink(e, i, dt, active && !(duel && duel.e === e) && num(pp.d) !== i);
    const mad = duel && duel.e === e || num(pp.d) === i; if (e.go) e.walk += dt * 7; moveBody(g, e.walk, e.go ? 1.7 : 0, 0, { dt, aim: mad || e.detect > .15 || e.alerted > 0 ? 1 : 0, pitch: duel && duel.e === e ? aimUp(g) : 0 }); g.rotation.y = e.yaw;
    if (state === 'play' && e.detect > .05 && wi < warnEls.length) { const rel = angDiff(Math.atan2(g.position.x - P.pos.x, g.position.z - P.pos.z) + Math.PI, P.yaw), el = warnEls[wi++]; el.style.opacity = Math.min(1, e.detect * 1.2); el.style.transform = `rotate(${-rel}rad) translateY(-70px) scaleX(${.6 + e.detect})`; }
  });
  for (let i = wi; i < warnEls.length; i++) warnEls[i].style.opacity = 0;
}
/* the solo enemy brain, watching two players instead of one */
const eyeT = new THREE.Vector3();
function netThink(e, i, dt, active) {
  e.go = 0; e.g.position.y = WALK.land(e.g.position.x, e.g.position.z); if (!active) return; const g = e.g, pp = ON.peer || {}, q = (pp.p || []).map(num); eyeE.set(g.position.x, g.position.y + 1.6, g.position.z);
  if (i === 0) { if (pp.sn !== ON.hsn) { if (ON.hsn != null) for (const x of enemies) if (x.alive && x.blind <= 0 && Math.hypot(x.g.position.x - q[0], x.g.position.z - q[2]) < 28) { x.at = 1; x.alerted = 3; x.det2 = Math.min(.9, x.det2 + .25); } ON.hsn = pp.sn; } }
  if (q[6] > 4.5 && mateAlive() && Math.hypot(g.position.x - q[0], g.position.z - q[2]) < 14 && Math.random() < dt * 2.5) { e.at = 1; e.alerted = 2.5; }
  const T = [state === 'play' && { x: P.pos.x, y: eyeP.y, z: P.pos.z, sp: Math.hypot(P.vel.x, P.vel.z), cr: P.crouch > .5, st: P.stealth > 0 }, pp.pl && num(pp.d) < 0 && mateAlive() && q.length > 7 && { x: q[0], y: q[1] + (q[5] ? 1.05 : 1.6), z: q[2], sp: q[6], cr: q[5], st: q[7] }];
  let any = false; const slow = zones.some(z => Math.hypot(z.m.position.x - g.position.x, z.m.position.z - g.position.z) < z.r);
  T.forEach((t, j) => {
    const key = j ? 'det2' : 'detect'; if (!t) { e[key] = Math.max(0, e[key] - dt * .5); return; }
    eyeT.set(t.x, t.y, t.z); const dist = eyeE.distanceTo(eyeT), to = Math.atan2(t.x - g.position.x, t.z - g.position.z) + Math.PI;
    const see = e.blind <= 0 && !t.st && dist < 40 && Math.abs(angDiff(to, e.yaw)) < (e.alerted > 0 && (e.at || 0) === j ? 3.2 : 1.05) && los(eyeE, eyeT);
    if (!j) e.seen = see && Math.abs(angDiff(to + Math.PI, P.yaw)) < 1.2;
    if (see) { let r = 1 / .85; if (dist < 10) r *= 1.6; else if (dist > 25) r *= .6; if (t.cr || t.sp <= 4.5) r *= .6; if (t.sp < .3) r *= .7; if (slow) r *= .4; e[key] += r * dt; if (e[key] >= (j ? e.detect : e.det2)) e.yaw += angDiff(to, e.yaw) * Math.min(1, dt * (e[key] > .3 ? 6 : 1.5)); any = true; }
    else { e[key] = Math.max(0, e[key] - dt * .5); if (e.alerted > 0 && (e.at || 0) === j) e.yaw += angDiff(to, e.yaw) * Math.min(1, dt * 3); }
  });
  if (!any && e.alerted > 0) e.alerted -= dt;
  if (!any && e.alerted <= 0 && Math.max(e.detect, e.det2) < .2 && e.blind <= 0) {
    if (e.pause > 0) e.pause -= dt; else { const t = e.toB ? e.b : e.a, dx = t.x - g.position.x, dz = t.y - g.position.z, d = Math.hypot(dx, dz); if (d < .2) { e.toB = !e.toB; e.pause = rnd(1, 3); } else { g.position.x += dx / d * 1.7 * dt; g.position.z += dz / d * 1.7 * dt; e.yaw += angDiff(Math.atan2(dx, dz) + Math.PI, e.yaw) * Math.min(1, dt * 6); e.go = 1; } }
  }
  if (e.det2 >= 1) { e.det2 = 0; net('spot', i); }
  if (e.detect >= 1 && state === 'play') { e.detect = 0; startDuel(e, inView(e, 1.1) ? 'mid' : 'hard'); }
}
/* ---- the other player's close-combat weapon: the same weapon and the same moves, on their body ---- */
const mvIn = new THREE.Group(), mvQ = new THREE.Quaternion(), mvI = new THREE.Quaternion(), mvP = new THREE.Vector3(), mvH = new THREE.Vector3(), mvF = new THREE.Quaternion(), mvS = { on: true, sp: 0, face: mvF }; let mvG = null, mvC = null, mvN = -1, mvW = 0, mvVol = 1, mvArms = null;
const GUARD = (() => { const l = new THREE.Vector3(.15, .95, .25).normalize(), d = new THREE.Vector3(.45, .25, -.85), z = new THREE.Vector3(); d.addScaledVector(l, -d.dot(l)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(l, d, z.crossVectors(l, d))); })();
const MV = DANCE.view(mvIn, { ok: () => !!mvG && !!mvG.userData.P3 && !!(mvArms = mvArms || (id => id && { R: HANDS.make(id, 'R'), L: HANDS.make(id, 'L') })(AGENTS.map(a => a.id).find(i => HANDS.ready(i) && PEOPLE.ready(i)))), arms: () => mvArms, kit: id => MELEE.outside(id, mvEnv()),
  arm: (s, p, q, w) => { const S3 = mvG.userData.P3; mvP.copy(p); mvQ.copy(q); if (s === 'L' && w < 1) { mvP.lerp(mvH.set(-.21, -.34, -.36 + Math.sin(S3.ph * 6.283) * .1 * Math.min(1, S3.sp / 4)), 1 - w); mvQ.slerp(GUARD, 1 - w); } // the free left hand stays in front of the ribs
    return PEOPLE.reach(mvG, s, mvP.applyQuaternion(mvIn.quaternion).add(mvIn.position), mvQ.premultiply(mvIn.quaternion).multiply(mvC[s]), S3.mw).applyQuaternion(mvI); } });
MV.snd = DANCE.sounds({ tone: (f, d, o = {}) => mvVol > .03 && tone(f, d, { ...o, g: (o.g || .2) * mvVol }), noise: (d, o = {}) => mvVol > .03 && noise(d, { ...o, g: (o.g || .2) * mvVol }) });
const mvEnv = () => worldOn ? WORLD.env(renderer, mapDef.id) : STAGE.studio(), mvDao = k => Object.assign({}, k, { make: () => { const g = ARMS.knife(k), e = mvEnv(); g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material = o.material.clone(); o.material.envMap = e; } }); return g; } });
const mvOn = () => !!(ON && ON.peer && ON.peer.w && MV.ready && MV.space.parent === mvG);
function mvSet(g) { // the partner's body for this round
  mvG = g && g.userData.P3 ? g : null; mvW = 0; mvN = -1; if (!mvG) { mvIn.removeFromParent(); return; } mvG.add(mvIn); const pp = ON.peer || {}, k = peerSkin() || skin, was = MV.key, m = armOf(pp.me, k.id), here = MELEE.ready(m.id); if (!here) soft(MELEE.load(m.id)); MV.set(here || !m.line ? m.id : 'dao', 'x', mvDao(k)); MV.stop(0); if (MV.ready) { if (here) MELEE.outside(m.id, mvEnv()); else MV.kit.root.traverse(o => { if (o.isMesh && o.material.envMap) o.material.envMap = mvEnv(); }); } if (MV.ready) mvC = PEOPLE.fist(mvG.userData.P3, MELEE.holdT(mvArms.R, MELEE.HOLD.dao)); if (MV.key !== was) rehearsal = true;
}
const mvMay = () => { const m = peerArm(); return (!m || m.line || MELEE.ready(m.id)) && AGENTS.some(a => HANDS.ready(a.id) && PEOPLE.ready(a.id)); };
function mvStep(dt, live) { // after the body has been posed for this frame
  if (!MV.ready && mvG && (state === 'buy' || state === 'over') && mvMay()) mvSet(mvG); // the files came after the round had been set up
  const pp = ON.peer || {}, on = mvOn() && live; if (!MV.ready || !mvG) return;
  if (on) { const S3 = mvG.userData.P3, a = num(pp.p && pp.p[4]) * .55; PEOPLE.where(S3, 3, mvIn.position, mvQ); mvIn.quaternion.setFromAxisAngle(v1.set(1, 0, 0), a); mvIn.position.add(v1.set(.02, .12, .13).applyQuaternion(mvIn.quaternion)); mvI.copy(mvIn.quaternion).invert(); mvIn.updateWorldMatrix(true, false); mvIn.getWorldQuaternion(mvF).invert().multiply(camera.quaternion); mvVol = .55 * Math.max(0, 1 - mvG.position.distanceTo(P.pos) / 16); }
  const w = on ? 1 : 0, n = num(pp.mv && pp.mv[0]); if (w && !mvW) MV.play('draw'); if (!w && mvW) MV.stop(0); mvW = w; if (!w || mvN < 0) mvN = n; if (n !== mvN) { mvN = n; MV.play(DO[num(pp.mv[1])] || 'cut'); } mvS.on = !!w; MV.step(dt, mvS); // (a move may arrive in one message with the drawing)
}
/* ---- the friend's body, shots and view ---- */
// three shots of the other player's rifle, heard from `far` metres away; false = their sounds are not here
const peerBang = far => { const k = peerSkin(); if (!k || !SHOTS.shot(k.id, { far })) return false; SHOTS.shot(k.id, { far, delay: .1 }); SHOTS.shot(k.id, { far, delay: .2 }); return true; };
// hit in a duel: the winner's finisher plays on this player's own body, seen from outside
function fallMine(e) { const g = ON.mine, p = e.g.position; g.position.copy(P.pos); g.rotation.set(0, P.yaw, 0, 'YXZ'); g.visible = true; dropBody(g, p.x, p.z); ON.fall = { g, deathT: .001 }; slay(g, peerSkin(), { last: true }); }
function mateMake() {
  if (ON.av) bury(ON.av); if (ON.mine) bury(ON.mine); ON.av = ON.mine = ON.fall = null; ON.fell = false; ON.walk = 0; ON.psn = -1; ON.hsn = null; if (ON.mode !== 'coop') { scene.add(ON.mine = buildBody(agent, false, skin)); ON.mine.visible = false; return; } mvSet(null);
  ON.av = buildBody(AGENTS[agentIx(ON.peer && ON.peer.a)], false, peerSkin()); ON.way = {}; const n = nameOf(ON.peer);
  const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 64, g => { g.font = '600 38px "Be Vietnam Pro",sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#0f1419'; g.strokeText(n, 128, 44); g.fillStyle = '#2de1c2'; g.fillText(n, 128, 44); }), transparent: true, depthTest: false, toneMapped: false }));
  t.scale.set(1.6, .4, 1); t.position.y = 2.25; ON.av.add(ON.tag = t); scene.add(ON.av); mvSet(ON.av);
}
function mateFrame(dt) {
  const pp = ON.peer || {}, p = (pp.p || []).map(num), g = ON.av || (enemies[0] && enemies[0].g); if (p.length < 8 || !g) return;
  if (ON.av) {
    { const d = camera.position.distanceTo(g.position), k = Math.min(1, d / 5); ON.tag.scale.set(1.6 * k, .4 * k, 1); ON.tag.material.opacity = Math.max(0, Math.min(1, (d - 1.7) / .8)); }
    const up = mateAlive(), P3 = g.userData.P3, w = glide(ON.way, g, p[0], p[1], p[2], p[3]); g.rotation.y = w; ON.pit = (ON.pit || 0) + (p[4] - (ON.pit || 0)) * Math.min(1, dt * 14);
    if (!up && !ON.fell) { ON.fell = true; if (P3) { const e = enemies.filter(x => x.alive).sort((x, y) => x.g.position.distanceTo(g.position) - y.g.position.distanceTo(g.position))[0]; e ? dropBody(g, e.g.position.x, e.g.position.z) : dropBody(g, g.position.x - Math.sin(w), g.position.z - Math.cos(w)); } }
    if (!P3) g.rotation.x = up ? 0 : -Math.PI / 2;
    ON.walk += dt * p[6] * 1.9; moveBody(g, ON.walk, up ? p[6] : 0, p[5], { dt, aim: 1, pitch: p[4], dir: wayOf(ON.way, w), air: up ? airOf(g) : 0, melee: up && mvOn() }); mvStep(dt, up); g.visible = !(ON.spec && up);
  }
  if (pp.sn !== ON.psn) { if (ON.psn >= 0 && pp.se) { const k = peerSkin() || skin; SHOTS.shot(k.id, { far: g.position.distanceTo(P.pos), pan: panOf(g.position) }) || SFX.enemyShot(); bodyShot(g, v3.set(...pp.se.map(num)), k.tracer, k.id); } ON.psn = num(pp.sn); }
}
/* the question on the partner's screen, for whoever is down and watching: numbers of words, no hint which answer is right */
function packAny(q) { const n = w => W.indexOf(w); return q.kind === 'mcq' ? ['c', q.k, n(q.w), q.list.map(n)] : q.kind === 'type' ? ['t', n(q.w)] : q.kind === 'order' ? ['o', RO.indexOf(q.ro), q.chunks.map(c => c.i)] : ['m', q.ws.map(n), q.right.map(x => x.i)]; }
let peerQWas = '', specWas = false;
function watch() {
  const on = !!(ON && ON.spec && ON.mode === 'coop' && ['play', 'over'].includes(ON.phase) && !(FIN && FIN.cine)), up = on && mateAlive(), z = up && ON.peer.qz || null, k = JSON.stringify([on, up, z, ON && nameOf(ON.peer)]); if (on !== specWas) { specWas = on; document.body.classList.toggle('spec', on); }
  if (k === peerQWas) return; peerQWas = k; const E = $('peerQ'); E.classList.toggle('on', on); if (!on) return; let h = `<b>${up ? (z ? esc(nameOf(ON.peer)) + ' đang trả lời' : 'ĐANG XEM ' + esc(nameOf(ON.peer))) : 'Chờ vòng sau'}</b>`;
  try { if (z && z[0] === 'c') { const w = W[z[2]], q = quizOf(z[1], w, z[3].map(i => W[i])); h += `<div class="${q.bigVi ? '' : 'zh'} g">${esc(q.big)}</div>${q.vi ? `<small>${esc(q.vi)}</small>` : ''}<p>${q.opts.map((o, i) => `<span class="${o.zh ? 'zh' : ''}">${i + 1}. ${esc(o.t)}</span>`).join('')}</p>`; }
    if (z && z[0] === 't') { const w = W[z[1]]; h += `<div class="zh g">${esc(w.s.replace(w.f, '＿＿＿'))}</div><small>${esc(w.sv)}</small>`; }
    if (z && z[0] === 'o') { const r = RO[z[1]]; h += `<small>${esc(r.vi)}</small><p>${z[2].map(i => `<span class="zh">${esc(r.ch[i])}</span>`).join('')}</p>`; }
    if (z && z[0] === 'm') h += `<p>${z[1].map(i => `<span class="zh">${esc(W[i].w)}</span>`).join('')}</p><p>${z[2].map(i => `<span>${esc(short(W[z[1][i]]))}</span>`).join('')}</p>`; } catch (e) {}
  E.innerHTML = h;
}
function netCam() { const p = ON.peer && ON.peer.p; if (!ON.spec || !ON.av || !p || !mateAlive()) return; camera.position.set(ON.av.position.x, ON.av.position.y + (p[5] ? 1.05 : 1.6), ON.av.position.z); camera.rotation.set(ON.pit || 0, ON.av.rotation.y, 0, 'YXZ'); }
function netMap(mm) { if (!ON.av) return; mm.fillStyle = mateAlive() ? '#7fffd4' : '#777'; mm.beginPath(); mm.arc(ON.av.position.x, ON.av.position.z, 1.3, 0, 7); mm.fill(); }
/* ---- lobby ---- */
function openPick() {
  unsee(false);
  clearFx(); enemies.forEach(e => bury(e.g)); enemies = []; if (ON.av) bury(ON.av); if (ON.mine) bury(ON.mine); ON.av = ON.mine = ON.fall = null; mvSet(null); /* or the partner of the last match stands in front of the one who is choosing */ duel = null; ON.rdy = 0; state = 'menu'; ON.dead = false;
  ['menu', 'end', 'dead', 'duel', 'settings', 'armory', 'pause'].forEach(i => $(i).classList.remove('on')); $('hud').style.display = 'none'; $('agentSel').classList.add('on');
  $('asLock').disabled = false; $('asLock').textContent = 'KHÓA CHỌN'; $('asBack').textContent = 'RỜI PHÒNG'; drawAgentSel(); $('asMap').textContent = ON.map.name + ' · ' + (ON.mode === 'coop' ? 'Cùng diệt địch với ' : 'Đấu với ') + nameOf(ON.peer); SFX.click();
}
/* ---- back into a running match after the page was loaded again (an iPhone does that when it needs the memory) ----
   Every second of a match each device notes which match it is in. A page opened soon after that looks for the partner, who waits AWAY milliseconds, and takes its place again;
   the room creator's device then starts the round anew, with the score as it was. */
const AWAY = 90000; let backT = 0;
setInterval(() => { if (ON && Net.code && ON.r && ON.g && M && ['buy', 'play', 'over'].includes(ON.phase)) store.set('back', { t: Date.now(), rm: Net.code, host: ON.host, cid: Net.myPeer(), g: ON.g, M: { kills: M.kills, deaths: M.deaths, right: M.right, wrong: M.wrong, missed: M.missed, late: M.late, ambush: M.ambush }, ult: AB.ult }); }, 1000); // never without a room code: a page that is being closed has left the room already, and its last note would let nobody back in
const notice = t => { $('noteT').textContent = t; $('note').classList.add('on'); }; $('noteX').onclick = () => { $('note').classList.remove('on'); SFX.click(); };
const forget = () => { if ($('backTip').classList.contains('on')) want(); store.set('back', null); clearInterval(backT); backT = 0; $('backTip').classList.remove('on'); };
function comeBack() {
  const B = store.get('back', null), map = B && B.g && MAPS.find(m => m.id === B.g.map); if (!map || Date.now() - B.t > 120000 || B.g.ph === 'end') return; const t0 = performance.now(); STAGE.prepare(map.id); $('backTip').classList.add('on');
  const here = () => W.length && Net.status === 'on' && Net.inRoom(B.rm).some(p => !!p.host !== B.host), draw = () => { const h = !!here(); if ($('backGo').hidden === h) { $('backGo').hidden = !h; $('backT').textContent = h ? 'Người chơi cùng đang chờ bạn. Chạm VÀO TIẾP để chơi tiếp với tỉ số cũ.' : 'Đang tìm lại người chơi cùng để vào tiếp trận vừa rồi…'; } };
  backT = setInterval(() => { if (ON || joining) return forget(); if (performance.now() - t0 > 85000) { forget(); $('onMsg').textContent = 'Không thấy người chơi cùng nữa, trận trước đã dừng.'; return; } draw(); }, 250);
  $('backGo').onclick = async () => { // one touch is needed: without it an iPhone keeps the page silent
    audioInit(); SFX.click(); if (TOUCH) fullScreen(); if (!here() || joining || ON) return; primeMouse(); clearInterval(backT); joining = true;
    try { await Net.enter(B.rm, B.host, { n: myName(), bk: B.cid }); } catch (e) { joining = false; return forget(); }
    joining = false; ON = netNew(B.host); ON.id = ON.rdy = B.g.id; ON.mode = B.g.m === 'duel' ? 'duel' : 'coop'; ON.map = map; ON.phase = 'pick'; ON.old = B; ON.bk = B.cid; if (B.host) { ON.g = Object.assign({}, B.g, { ph: 'back' }); ON.back = true; } $('menu').classList.remove('on'); $('backTip').classList.remove('on'); $('load').classList.add('on'); netSend();
  };
}
function soloBack() {
  const o = store.get('solo', null), map = o && MAPS.find(m => m.id === o.map); if (!map || !o.M || !(o.n > 0) || Date.now() - o.t > 18e5 || !AGENTS.some(a => a.id === o.ag)) return; STAGE.prepare(map.id);
  $('backT').textContent = `Trận một mình ở ${map.name}: vòng ${o.n}, tỉ số ${o.M.us} : ${o.M.them}. Chơi tiếp từ đầu vòng này?`; $('backGo').textContent = 'CHƠI TIẾP'; $('backGo').hidden = false; $('backTip').classList.add('on');
  $('backGo').onclick = () => { audioInit(); if (TOUCH) fullScreen(); if (!W.length || ON) return; $('backTip').classList.remove('on'); S.agent = o.ag; fixMap = map; SFX.lockIn(); whenReady(() => { $('menu').classList.remove('on'); $('hud').style.display = 'block'; lockPointer(); newMatch(o); showPause(false); setTimeout(() => { if (!locked() && state !== 'menu') showPause(true); }, 400); }); };
}
$('backX').onclick = () => { forget(); store.set('solo', null); SFX.click(); }; setTimeout(() => { const on = () => $('backTip').classList.contains('on'); comeBack(); if (!on()) soloBack(); if (!on()) want(0); }, 60); // whoever comes back into a match gets the map of that match and no other one
async function netLeave(msg) {
  forget(); if (!ON) return; const ran = !!ON.phase; if (ON.av) bury(ON.av); if (ON.mine) bury(ON.mine); mvSet(null); ON = null; watch(); document.title = 'Từ Chiến HSK5 Online'; Net.advertise(null, myName()); Net.set({ bye: 1, k: Math.round(performance.now()) }); { const code = Net.code; setTimeout(() => { if (!ON && Net.code === code) Net.leave(); }, 1500); } $('mateTag').className = 'hud'; $('mateTag').textContent = $('asMate').textContent = '';
  clearFx(); duel = null; enemies.forEach(e => bury(e.g)); enemies = []; state = 'menu'; leaveLobby(); document.exitPointerLock && document.exitPointerLock();
  ['end', 'dead', 'duel', 'agentSel', 'pause', 'load'].forEach(i => $(i).classList.remove('on')); $('hud').style.display = 'none'; put($('white'), 'opacity', 0); put($('white'), 'visibility', 'hidden'); $('lag').style.display = 'none'; $('menu').classList.add('on');
  $('asLock').disabled = $('again').disabled = false; $('asLock').textContent = 'KHÓA CHỌN'; $('asBack').textContent = 'QUAY LẠI'; $('again').textContent = 'TRẬN MỚI'; drawRoom(); $('onMsg').textContent = msg || ''; if (msg && ran) notice(msg);
}
function mateTag(now) {
  const ok = ON.peer && now - ON.seen < 1500 && ON.idle < 4000, n = ON.peer ? nameOf(ON.peer) : '', t = $('mateTag'); t.className = 'hud ' + (ok ? 'ok' : 'bad'); t.textContent = ON.phase === 'pick' || !ON.phase || ON.away || $('lag').style.display === 'block' ? '' : ok ? (ON.peer.ps ? n + ' đang tạm dừng' : '') : n + ' mất kết nối…';
  if (ON.phase === 'pick') $('asMate').textContent = ON.rdy ? (ON.peer && ON.peer.rdy === ON.id ? '' : 'Bạn đã khóa. Đang chờ ' + n + ' chọn đặc vụ…') : (ON.peer && ON.peer.rdy === ON.id ? n + ' đã khóa chọn, đang chờ bạn.' : n + ' đang chọn đặc vụ.');
}
const OFF_WHY = window.LINK ? 'Chưa nối được máy chủ trung gian. Kiểm tra mạng, thử đổi giữa Wi-Fi và 4G, rồi mở lại game.' : 'Máy này chưa vào được phần online. Hãy đăng nhập tài khoản Claude trên chính máy này (dùng chung tài khoản cũng được), mở link bằng Chrome hoặc Safari thay vì trong ứng dụng khác, rồi tải lại trang.';
const bootAt = performance.now();
function drawHere() { // who has the game open, and open rooms
  const l = Net.here(), k = JSON.stringify([l, !!ON, Net.status]); if (k === openKey) return; openKey = k;
  $('onHere').innerHTML = Net.status !== 'on' ? '' : l.length < 2 ? '<span class="dot"></span>Chỉ có máy này đang mở game. Máy kia chưa kết nối.' : '<span class="dot ok"></span>' + l.length + ' máy đang mở game: ' + l.map(p => esc(p.name) + (p.me ? ' (bạn)' : p.room ? (p.full ? ' (phòng đủ 2 người)' : ' (đã tạo phòng ' + p.room + ')') : '')).join(', ');
  { const o = $('onOpen'), had = !!o.firstChild; $('onOpen').innerHTML = l.filter(p => !p.me && p.room && !p.full).map(p => `<button class="btn" data-c="${p.room}">VÀO PHÒNG CỦA ${esc(p.name)} (1/2)</button>`).join(''); if (!had && o.firstChild && $('menu').classList.contains('on')) reveal(o, $('menu')); }
}
let openKey = '';
let roomWas = false;
function drawRoom() {
  const show = ms => { if (ON && TOUCH && state === 'menu') setTimeout(() => { if (ON && state === 'menu') $('onl').scrollIntoView({ block: 'start', behavior: 'smooth' }); }, ms); }; if (!!ON !== roomWas) { roomWas = !!ON; show(60); show(700); /* once more: going full screen moves the page */ } // on a small screen the room comes into view by itself
  const ok = Net.status === 'on'; $('onA').hidden = !!ON || !ok; $('onB').hidden = !ON; $('play').hidden = !!ON; $('onSt').className = ok ? 'ok' : Net.status; $('onSt').innerHTML = '<span class="dot ' + (ok ? 'ok' : Net.status === 'off' ? 'bad' : '') + '"></span>' + (ok ? 'Đã kết nối online' : Net.status === 'off' ? OFF_WHY : performance.now() - bootAt > 12000 ? 'Vẫn đang kết nối… ' + OFF_WHY : 'Đang kết nối online…'); drawHere();
  if (!ON) return; $('onCode').textContent = Net.code; $('onGo').hidden = !ON.host; $('onGo').disabled = !ON.peer; $('onMode').hidden = !ON.host;
  const slot = (on, t, d) => `<div class="slot ${on ? 'in' : ''}"><span class="dot ${on ? 'ok' : ''}"></span><b>${esc(t)}</b><span>${d}</span></div>`;
  const T0 = ON.t0 = ON.t0 || performance.now(), lost = !ON.host && !ON.peer && performance.now() - T0 > 5000; if (!ON.host && !ON.peer && !lost) setTimeout(() => { if (ON && ON.t0 === T0) { drawRoom(); show(0); } }, 5100);
  $('onN').textContent = (ON.peer ? 2 : 1) + '/2 người';
  $('onWho').innerHTML = slot(true, myName(), ON.host ? 'Bạn, chủ phòng' : 'Bạn') + (ON.peer ? slot(true, nameOf(ON.peer), ON.host ? 'Đã vào phòng' : 'Chủ phòng') : slot(false, 'Trống', ON.host ? 'Đang chờ người kia vào…' : lost ? 'Không thấy chủ phòng' : 'Đang tìm chủ phòng…'));
  $('onHint').textContent = ON.peer && ON.peer.v !== Net.v ? 'Hai máy đang chạy hai bản game khác nhau. Hãy đóng hẳn trang trên cả hai máy rồi mở lại.' : ON.peer ? (ON.host ? 'Đủ 2 người. Bấm BẮT ĐẦU để cùng chọn đặc vụ.' : 'Đủ 2 người. Chờ chủ phòng bấm BẮT ĐẦU.') : ON.host ? 'Gửi mã này cho người kia. Bạn có thể chuyển sang ứng dụng khác để nhắn, rồi quay lại đây.' : lost ? 'Không có ai trong phòng ' + Net.code + '. Bấm RỜI PHÒNG để nhập lại mã, hoặc nhờ chủ phòng mở lại trang game.' : '';
  document.title = 'Từ Chiến HSK5 Online (' + (ON.peer ? 2 : 1) + '/2)'; Net.advertise(ON.host ? Net.code : null, myName(), !!ON.peer);
}
let joining = false;
async function netEnter(code, host) {
  if (joining || ON) return; joining = true; audioInit(); fullScreen(); $('onMsg').textContent = host ? 'Đang tạo phòng…' : 'Đang vào phòng…';
  try { await Net.enter(code, host, { n: myName() }); ON = netNew(host); $('onMsg').textContent = ''; netSend(); } catch (e) { $('onMsg').textContent = e.message || 'Không vào được phòng.'; }
  joining = false; drawRoom();
}
$('onNm').value = S.nm || ''; $('onNm').placeholder = S.dev; Net.advertise(null, myName()); $('onNm').oninput = e => { S.nm = e.target.value; saveS(); }; $('onNm').onchange = () => Net.advertise(null, myName());
$('onNew').onclick = () => netEnter(Array.from({ length: 4 }, () => pick('ACDEFGHJKLMNPQRTUVWXY3479')).join(''), true);
$('onJoin').onclick = () => { const c = $('onIn').value.trim().toUpperCase(); if (/^[A-Z0-9]{4}$/.test(c)) netEnter(c, false); else $('onMsg').textContent = 'Mã phòng gồm 4 ký tự.'; };
$('onIn').onkeydown = e => { if (e.key === 'Enter') $('onJoin').click(); };
$('onGo').onclick = () => { audioInit(); fullScreen(); if (ON && ON.peer) hostPick(); };
$('onOut').onclick = () => netLeave();
$('onOpen').onclick = e => { const b = e.target.closest('button'); if (b) netEnter(b.dataset.c, false); };
seg('modeSeg', [['coop', 'Cùng diệt địch'], ['duel', 'Đấu nhau']], 'mode');
Net.onStatus(drawRoom);
setInterval(() => { if (state !== 'menu') return; drawHere(); $('onInfo').textContent = Net.info(); if (Net.status === 'wait') drawRoom(); }, 700);

/* ================= phone controls ================= */
/* A phone held upright plays lying down inside the page (view.js): that is as close to the whole screen as an iPhone lets a page come.
   S.turn: auto = agent selection and matches, all = the menus too, off = never. While somebody types on the phone's own keyboard the page stands up again. */
let typing = false, turnSaid = false;
const writing = () => { const a = document.activeElement; return !!a && a !== document.body && a.matches('input:not([type=range]):not([type=color]):not([type=checkbox]),textarea') && a.inputMode !== 'none' && a.getClientRects().length > 0; };
function lieDown() {
  typing = TOUCH && writing();
  const t = TOUCH && (S.turn !== 'off' || PADS.open) && VIEW.upright() && Math.min(innerWidth, innerHeight) < 600 && !typing && (S.turn === 'all' || state !== 'menu' || lobbyMode === 'agent' || PADS.open); if (!VIEW.set(t, S.flip)) return; drawFull();
  if (t && !turnSaid && state !== 'duel') { turnSaid = true; const b = $('turnTip'); b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 4200); } else if (!t) $('turnTip').classList.remove('on');
}
const canFull = () => !!document.documentElement.requestFullscreen && !/iPhone|iPod/.test(navigator.userAgent);
function drawFull() { const all = S.turn === 'all' && VIEW.turned; $('openFull').lastElementChild.textContent = document.fullscreenElement || all ? 'THU LẠI' : 'TOÀN MÀN HÌNH'; $('openFull').hidden = !(canFull() && (TOUCH || document.fullscreenEnabled !== false) || TOUCH && (VIEW.framed || VIEW.turned)); }
$('openFull').onclick = () => { audioInit(); if (canFull()) { const on = !document.fullscreenElement; if (!TOUCH) { S.full = on; saveS(); } if (on) fullScreen(); else document.exitFullscreen().catch(() => {}); return; } if (VIEW.upright()) { S.turn = S.turn === 'all' ? 'auto' : 'all'; saveS(); turnSaid = false; markTurn(); lieDown(); return; } $('fullTip').classList.add('on'); };
$('fullX').onclick = () => $('fullTip').classList.remove('on'); $('fullCopy').onclick = async () => { const b = $('fullCopy'); try { await navigator.clipboard.writeText($('fullLink').textContent); b.textContent = 'ĐÃ CHÉP'; } catch (e) { b.textContent = 'GIỮ VÀO LINK ĐỂ CHÉP'; } setTimeout(() => b.textContent = 'CHÉP LINK', 2500); };
document.querySelectorAll('.flipB').forEach(b => b.onclick = () => { S.flip = !S.flip; saveS(); lieDown(); });
addEventListener('resize', () => drawFull()); drawFull();
let escOurs = false; /* On a computer (v25) Esc means pause and not also "leave the full screen", where the browser leaves that key to the game; then whoever holds Esc down or presses F11 really wants the window back, and the next click must not fill the screen again */
document.addEventListener('fullscreenchange', () => { drawFull(); if (TOUCH) return; if (!document.fullscreenElement) { if (escOurs) { S.full = escOurs = false; saveS(); } return; } if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).then(() => { escOurs = !!document.fullscreenElement; }, () => {}); });
const wantFull = () => TOUCH || (S.full == null ? !!(window.APP && APP.alone) : S.full); // on a computer only for whoever asked for it, and in the installed app from the start
/* A click pays for one wish only: whoever asks for the screen first gets no mouse any more, the other way round both come. So where a click on a computer also catches the mouse, 'pointerlockchange' asks for the screen. */
function fullScreen() { if (wantFull() && !document.fullscreenElement && document.documentElement.requestFullscreen) { try { document.documentElement.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {}); } catch (e) {} } }
const setTouch = on => { TOUCH = on; document.body.classList.toggle('tc', on); }; setTouch(TOUCH);
let touchedAt = -1e9; addEventListener('touchstart', () => { touchedAt = performance.now(); }, { capture: true, passive: true }); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { touchedAt = performance.now(); if (!TOUCH) setTouch(true); } if (e.pointerType === 'mouse' && TOUCH && e.isTrusted && performance.now() - touchedAt > 2000 && !/iPhone|iPod/.test(navigator.userAgent)) setTouch(false); }, true); // only a real mouse switches the phone controls off, never what a phone makes up after a touch
/* Fingers (v19). Touch events tell with every message which fingers are on the glass, so a finger whose lifting got lost is let go with the next touch,
   and a new swipe on the free part of the screen always turns the head, whatever the game believes about older fingers. (With pointer events one lost message left the head stuck for the rest of the match.) */
const FG = { move: null, look: null, fire: null, all: new Map(), held: new Map(), n: { down: 0, lost: 0, steal: 0, turn: 0 } };
{
  const tl = $('touch'), st = $('stick'), kn = st.firstElementChild, pressIf = a => { if (locked() && inHand()) pressAct(a); }; let sx = 0, sy = 0, lx = 0, ly = 0;
  const turn = (cx, cy) => { const k = .0045 * S.tsens * (1 - (1 - .45 * ADS_K) * P.ads); if (!VFX.CAM.on && locked() && ['play', 'buy', 'over'].includes(state)) { P.yaw -= (cx - lx) * k; P.pitch = Math.max(-1.5, Math.min(1.5, P.pitch - (cy - ly) * k)); FG.n.turn += Math.abs(cx - lx); } lx = cx; ly = cy; };
  const lookBy = (id, cx, cy) => { FG.look = id; lx = cx; ly = cy; };
  const lift = id => {
    const b = FG.held.get(id); FG.all.delete(id); if (b) { FG.held.delete(id); if (![...FG.held.values()].includes(b)) b.classList.remove('hit'); }
    if (id === FG.move) { FG.move = null; TM.x = TM.y = TM.m = 0; kn.style.transform = ''; PADS.rest('stick'); }
    if (id === FG.fire) { FG.fire = null; keys[S.kb.fire] = false; }
    if (id === FG.look) { FG.look = null; for (const [i, f] of FG.all) if (i !== FG.move) lookBy(i, f.x, f.y); } // another finger is still there: it goes on
  };
  FG.drop = () => { for (const id of [...FG.all.keys()]) lift(id); };
  const down = (id, el, cx, cy) => {
    FG.n.down++; if (FIN && FIN.cine) { skipFin(); return; } const b = el && el.closest && el.closest('button'); if (FG.all.has(id)) lift(id); FG.all.set(id, { x: cx, y: cy });
    if (b) { b.classList.add('hit'); FG.held.set(id, b); const a = b.dataset.a; if (a === 'pause') return showPause(true); if (a === 'swap') pressIf(P.weapon === 'gun' ? 'knife' : 'gun'); else if (a === 'ads') { if (P.weapon === 'knife') pressIf('ads'); else { keys[S.kb.ads] = !keys[S.kb.ads]; b.classList.toggle('on', keys[S.kb.ads]); } } else if (a === 'crouch') { keys[S.kb.crouch] = !keys[S.kb.crouch]; b.classList.toggle('on', keys[S.kb.crouch]); } else pressIf(a);
      if (a === 'fire') { keys[S.kb.fire] = true; FG.fire = id; } if (FG.look == null && FG.all.has(id)) lookBy(id, cx, cy); return; }
    const left = PADS.mirrored() ? cx > VIEW.w * .58 : cx < VIEW.w * .42; if (left && FG.move == null) { FG.move = id; sx = cx; sy = cy; st.style.left = sx + 'px'; st.style.top = sy + 'px'; st.style.bottom = 'auto'; }
    else if (!left || FG.look == null) { if (FG.look != null) FG.n.steal++; lookBy(id, cx, cy); } // the newest finger on the free side turns the head
  };
  const move = (id, cx, cy) => { const f = FG.all.get(id); if (!f) return; f.x = cx; f.y = cy; if (id === FG.move) { const far = 48 * PADS.stickK(); let x = (cx - sx) / far, y = (cy - sy) / far; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } TM.x = m > .15 ? x : 0; TM.y = m > .15 ? y : 0; TM.m = m > .15 ? Math.min(1, m) : 0; kn.style.transform = `translate(${x * far * .83}px,${y * far * .83}px)`; } if (id === FG.look) turn(cx, cy); };
  const ability = el => { const i = [...$('abil').children].indexOf(el && el.closest && el.closest('#abil > div')); if (i >= 0) pressIf(i < 3 ? agent.ab[i].k : 'ult'); };
  if ('ontouchstart' in window) {
    const only = list => { if (!FG.all.size) return; const on = new Set([...list].map(t => t.identifier)); for (const id of [...FG.all.keys()]) if (!on.has(id)) { FG.n.lost++; lift(id); } };
    document.addEventListener('touchstart', e => only(e.touches), { capture: true, passive: true });
    tl.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) down(t.identifier, t.target, ...VIEW.xy(t)); }, { passive: false });
    document.addEventListener('touchmove', e => { if (FG.all.size) for (const t of e.changedTouches) move(t.identifier, ...VIEW.xy(t)); }, { capture: true, passive: true });
    for (const k of ['touchend', 'touchcancel']) document.addEventListener(k, e => { if (!FG.all.size) return; for (const t of e.changedTouches) if (FG.all.has(t.identifier)) lift(t.identifier); only(e.touches); }, true);
    $('abil').addEventListener('touchstart', e => { if (!TOUCH) return; if (e.cancelable) e.preventDefault(); for (const t of e.changedTouches) ability(t.target); }, { passive: false });
  } else { // no touch events here (some computers with a touch screen)
    tl.addEventListener('pointerdown', e => { e.preventDefault(); try { tl.setPointerCapture(e.pointerId); } catch (x) {} down(e.pointerId, e.target, ...VIEW.xy(e)); });
    document.addEventListener('pointermove', e => move(e.pointerId, ...VIEW.xy(e)), true); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, e => { if (FG.all.has(e.pointerId)) lift(e.pointerId); }, true);
    $('abil').addEventListener('pointerdown', e => { if (TOUCH) ability(e.target); });
  }
}
$('padHelp').innerHTML = [['fire', 'Bắn. Giữ để bắn liên tục, kéo ngón tay để vừa bắn vừa ngắm'], ['ads', 'Ống ngắm: chạm để bật, chạm lại để tắt'], ['jump', 'Nhảy. Hiện hình người trèo khi có thể trèo lên vật trước mặt'], ['low', 'Ngồi: bắn chính xác hơn, khó bị thấy hơn'], ['load', 'Nạp đạn. Băng đạn đang đầy thì ngắm nghía súng'], ['knife', 'Cất súng, cầm vũ khí cận chiến: chạy nhanh hơn'], ['cut', 'Chém'], ['stab', 'Đâm'], ['dance', 'Múa vũ khí cận chiến'], ['menu', 'Tạm dừng, cài đặt, về sảnh']].map(([i, t]) => `<div><svg aria-hidden="true"><use href="#i-${i}"/></svg><span>${t}</span></div>`).join('');
{ const home = new Map(), go = () => document.querySelectorAll('.tcMove,.tcRow').forEach(e => { if (!home.has(e)) home.set(e, [e.parentNode, e.nextElementSibling]); if (TOUCH) $('setPhone').append(e); else { const [p, n] = home.get(e); if (e.parentNode !== p) p.insertBefore(e, n && n.parentNode === p ? n : null); } }); go(); addEventListener('pointerdown', () => { if (go.t !== TOUCH) { go.t = TOUCH; go(); } }); } // on a phone everything that can be set is in the settings
/* the player's own places for the buttons: S.pads = two layouts (pads.js), S.pad = the one in use (-1 = the usual places), S.padT = when each layout was saved, S.padSet = this device has chosen.
   The account keeps the two layouts as well (Net.keep): of two copies the newer one counts. A device whose store was emptied asks once in the lobby which one to use (#padAsk). */
if (!Array.isArray(S.pads)) S.pads = [null, null]; if (!Array.isArray(S.padT)) S.padT = [0, 0]; if (![0, 1].includes(S.pad)) S.pad = -1; let padLate = null;
const padUse = () => PADS.apply(S.pad < 0 ? null : S.pads[S.pad] || {}), padMark = () => { $('padSeg').innerHTML = ['Mặc định', 'Profile 1', 'Profile 2'].map((t, i) => `<button class="${i === S.pad + 1 ? 'on' : ''}">${t}</button>`).join(''); }; padUse(); padMark();
$('padSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; padPick([...$('padSeg').children].indexOf(b) - 1); };
const padPick = i => { S.pad = i; S.padSet = true; saveS(); SFX.click(); padUse(); padMark(); padAsk(); };
const padAsk = () => { const on = TOUCH && !S.padSet && state === 'menu' && !PADS.open && S.pads.some(Boolean); if ($('padAsk').classList.contains('on') !== on) $('padAsk').classList.toggle('on', on); if (on) [...$('padAsk').querySelectorAll('.btn')].forEach((b, i) => { b.hidden = !S.pads[i]; }); };
$('padAsk').onclick = e => { const b = e.target.closest('button'); if (b) padPick(b.classList.contains('btn') ? [...$('padAsk').querySelectorAll('.btn')].indexOf(b) : -1); }; setInterval(padAsk, 700);
const padNews = got => { if (PADS.open) { padLate = got; return; } let ch = false; for (const i of [0, 1]) { const o = got.get('pad' + i), t = o && +o.t || 0, own = S.padT[i] || 0; if (t > own) { S.pads[i] = o.v && typeof o.v === 'object' ? o.v : null; S.padT[i] = t; ch = true; } else if (own > t) Net.keep('pad' + i, S.pads[i], own); } if (ch) { saveS(); padUse(); padMark(); } padAsk(); }; Net.onKept(padNews);
$('padGo').onclick = () => { SFX.click(); const ic = (a, n) => `<div><span class="k t"></span>${ICONS[a]}<span class="nm">${esc(n)}</span><span class="pips"></span></div>`, A = AGENTS.find(a => a.id === S.agent) || AGENTS[0]; FG.drop(); const go = () => PADS.edit({ layouts: S.pads, at: Math.max(0, S.pad), abil: A.ab.map(a => ic(a.type, a.name)).join('') + ic('ult', A.ult.name), done: (L, at) => { if (L) { for (const i of [0, 1]) if (JSON.stringify(L[i]) !== JSON.stringify(S.pads[i])) { S.pads[i] = L[i]; S.padT[i] = Math.max(Date.now(), (S.padT[i] || 0) + 1); Net.keep('pad' + i, L[i], S.padT[i]); } S.pad = at; S.padSet = true; saveS(); } padUse(); padMark(); SFX.click(); if (padLate) { const g = padLate; padLate = null; padNews(g); } } }); go(); };
$('tsens').value = S.tsens; $('tsens').oninput = e => { S.tsens = +e.target.value; saveS(); };
addEventListener('beforeunload', () => { if (ON) Net.leave(); });
if (/^(localhost|127\.)/.test(location.hostname)) window.__t = { get smokes() { return smokes; }, get ON() { return ON; }, get state() { return state; }, get duel() { return duel; }, get enemies() { return enemies; }, get M() { return M; }, get P() { return P; }, AB, S, Net, renderer, keys, startDuel, answer, resolve, pressAct, fire, los, eyeP, scene, boxes: () => boxes, el: warnEls, THREE, get worldOn() { return worldOn; }, get lobby() { return { obj: lobbyObj, at: lobbyAt, cam: lobbyCam }; }, camera, vmCam, VW, DV, MV, ME, CLB, HOLDS, buildVM, spin, see, trialDo, get seen() { return seen; }, get FIN() { return FIN; }, slay, KQ, finDo, skipFin, makeQ, TIER, W: () => W, RO: () => RO, meaning, alike, killEnemy, freeFrom, get mvG() { return mvG; }, buildMap, useAbility, spawnSmoke, spawnWall, spawnZone, clearFx, get gun() { return VW.gun; } };

window.claude?.hot?.snapshot?.(() => ({ settings: S }));
}
