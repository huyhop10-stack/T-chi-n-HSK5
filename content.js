// Từ Chiến HSK5 — content: agents (3D models + abilities), maps, weapon skins.
// Names, abilities, map layouts and sounds were made for this game. The simple bodies and rifles built here are stand-ins, shown only while
// (or if) the files of people.js, world.js and arms.js cannot be loaded. Where those pictures come from: LICENSES.txt.
window.HC = (() => {
const T = THREE;

/* ================= AGENTS ================= */
// Five original agents. Ability kits: C, Q, E + ult X.
const AGENTS = [
  { id: 'tovan', name: 'Tô Vân', role: 'Đột kích', roleIcon: 'duel',
    bio: 'Cô gái chạy parkour trên mái nhà phố cổ. Nhanh hơn mọi viên đạn, luôn là người vào site đầu tiên.',
    look: { body: 'f', skin: 0xf1c9a5, eye: 0x4a2e1c, hair: 0x3b2418, accent: 0xffb020, glow: 0xff9a00, suit: 0xf2a516, suit2: 0x1c1d22, pants: 0x34373f, shoe: 0xf4f1ea, style: 'tovan' },
    ab: [
      { k: 'ab3', name: 'Khói Màu', type: 'smoke', n: 2, desc: 'Ném lựu khói màu cam tại điểm ngắm, chặn tầm nhìn và cả đạn 7 giây.' },
      { k: 'ab1', name: 'Bật Tường', type: 'updraft', n: 1, desc: 'Bật nhảy thật cao như đạp tường, lên được mái thấp và thùng hàng.' },
      { k: 'ab2', name: 'Lướt Phố', type: 'dash', n: 2, desc: 'Lao vút theo hướng đang đi. Hồi lại 1 lần sau mỗi lần hạ địch.', refillOnKill: true },
    ],
    ult: { name: 'Gió Mái Ngói', type: 'twoOpt', cost: 5, desc: 'Cả vòng: mỗi câu chỉ còn 2 đáp án.' } },
  { id: 'bacho', name: 'Bạch Hổ', role: 'Đột kích', roleIcon: 'duel',
    bio: 'Võ sĩ quyền anh từ võ đường ven sông. Mỗi lần hạ được địch lại càng hăng.',
    look: { body: 'm', skin: 0xd9a77f, eye: 0x2a1a10, hair: 0x15151a, accent: 0xe8352b, glow: 0xff3b2b, suit: 0xf2f2ee, suit2: 0x18181c, pants: 0x1d1e23, shoe: 0x2a2a30, style: 'bacho' },
    ab: [
      { k: 'ab3', name: 'Gầm Hổ', type: 'blind', n: 2, desc: 'Tiếng gầm làm địch trước mặt choáng 3 giây, không thể phát hiện bạn.' },
      { k: 'ab1', name: 'Hổ Hồi', type: 'shield', n: 0, afterKill: true, desc: 'Ngay sau khi hạ địch (4 giây): nhận lá chắn đỡ 1 câu sai.' },
      { k: 'ab2', name: 'Hổ Ẩn', type: 'stealth', n: 0, afterKill: true, desc: 'Ngay sau khi hạ địch (4 giây): ẩn mình 4 giây, địch không thấy bạn.' },
    ],
    ult: { name: 'Mãnh Hổ', type: 'time', cost: 5, desc: 'Cả vòng: +60% thời gian trả lời mọi câu hỏi.' } },
  { id: 'luctruc', name: 'Lục Trúc', role: 'Hộ vệ', roleIcon: 'guard',
    bio: 'Quý ông thủ thư lớn tuổi, tay súng trường lão luyện. Không có góc nào thoát khỏi cặp kính tròn của ông.',
    look: { body: 'm', old: true, skin: 0xe6c2a0, eye: 0x3a2a1a, hair: 0xb9b6b0, accent: 0xd8c27a, glow: 0xd8c27a, suit: 0x3f7a4e, suit2: 0xefe6cf, pants: 0x202326, shoe: 0x111111, style: 'luctruc' },
    ab: [
      { k: 'ab3', name: 'Mắt Trúc', type: 'radar', n: 1, desc: 'Lộ vị trí mọi địch xuyên tường 5 giây.' },
      { k: 'ab1', name: 'Pháo Sáng', type: 'blind', n: 2, desc: 'Bắn pháo sáng: địch trước mặt bị lóa 3 giây.' },
      { k: 'ab2', name: 'Ghi Chép', type: 'mark', n: 1, desc: 'Ghi tên địch gần nhất cả vòng: luôn thấy nó, bắn trúng nó luôn được câu dễ.' },
    ],
    ult: { name: 'Thư Các', type: 'twoOpt', cost: 5, desc: 'Cả vòng: mỗi câu chỉ còn 2 đáp án.' } },
  { id: 'halien', name: 'Hạ Liên', role: 'Hộ vệ', roleIcon: 'guard',
    bio: 'Y sĩ trẻ của trạm cứu thương phố cảng. Dựng tường, chữa lành và kéo đồng đội trở lại trận.',
    look: { body: 'f', skin: 0xf3d3bb, eye: 0x3b2a22, hair: 0x2a1c16, accent: 0xff6f9c, glow: 0xff8fb2, suit: 0xf7f7f5, suit2: 0xe8739a, pants: 0xe8739a, shoe: 0xf7f7f5, style: 'halien' },
    ab: [
      { k: 'ab3', name: 'Tường Băng Gạc', type: 'wall', n: 1, desc: 'Dựng bức tường tại điểm ngắm, tồn tại 12 giây.' },
      { k: 'ab1', name: 'Vùng Gây Mê', type: 'slow', n: 2, desc: 'Ném ống gây mê tạo vùng chậm: địch trong vùng phát hiện bạn chậm hơn 60%.' },
      { k: 'ab2', name: 'Băng Bó', type: 'shield', n: 1, desc: 'Tự băng bó: đỡ 1 câu trả lời sai.' },
    ],
    ult: { name: 'Hồi Sinh', type: 'revive', cost: 5, desc: 'Lần đầu bị hạ trong vòng này, bạn hồi sinh tại chỗ và trận tiếp tục.' } },
  { id: 'macngu', name: 'Mặc Ngữ', role: 'Kiểm soát', roleIcon: 'ctrl',
    bio: 'Thư pháp gia lang thang dưới vành nón rộng. Một nét bút là một màn mực che kín chiến trường.',
    look: { body: 'm', skin: 0xe8c4a2, eye: 0x1d1a1a, hair: 0x0f0f12, accent: 0xd9a830, glow: 0xffc24a, suit: 0x15161b, suit2: 0xb8231c, pants: 0x15161b, shoe: 0x0c0c0e, style: 'macngu' },
    ab: [
      { k: 'ab3', name: 'Vũng Mực', type: 'slow', n: 1, desc: 'Vũng mực làm địch trong vùng phát hiện bạn chậm hơn 60%.' },
      { k: 'ab1', name: 'Màn Mực', type: 'smoke', n: 3, desc: 'Vẩy bút tạo màn mực lớn tại điểm ngắm, chặn tầm nhìn và cả đạn 9 giây.', big: true },
      { k: 'ab2', name: 'Nét Ẩn', type: 'stealth', n: 1, desc: 'Tan vào mực: tàng hình 4 giây.' },
    ],
    ult: { name: 'Đại Bút', type: 'blindAll', cost: 5, desc: 'Một nét bút phủ mực khắp bản đồ: mọi địch bị lóa 8 giây.' } },
];

function mat(c, o = {}) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, metalness: .02 }, o)); }
function mesh(g, m, p, r, s) { const x = new T.Mesh(g, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); if (s) x.scale.set(...s); x.castShadow = true; return x; }
const cap = (r, l, rs = 16) => new T.CapsuleGeometry(r, l, 8, rs);
const sph = (r, ws = 20, hs = 14) => new T.SphereGeometry(r, ws, hs);
const css = c => '#' + new T.Color(c).getHexString();
// tapered limb: lathe profile from r0 (top) to r1 (bottom), length l, hanging down from origin
function limbGeo(r0, r1, l, seg = 14) {
  const pts = []; const n = 10;
  for (let i = 0; i <= n; i++) { const t = i / n, y = -t * l; const r = (r0 + (r1 - r0) * t) * (1 + .12 * Math.sin(t * Math.PI)); pts.push(new T.Vector2(Math.max(.001, r), y)); }
  pts.unshift(new T.Vector2(.001, r0 * .6)); pts.push(new T.Vector2(.001, -l - r1 * .6));
  return new T.LatheGeometry(pts, seg);
}
// painted face on the head sphere (front = u .75)
function faceTex(L) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  const cx = 768, ey = 258, f = L.body === 'f', sk = new T.Color(L.skin);
  const skc = (k, a = 1) => `rgba(${sk.r * 255 * k | 0},${sk.g * 255 * k | 0},${sk.b * 255 * k | 0},${a})`;
  g.fillStyle = css(L.skin); g.fillRect(0, 0, 1024, 512);
  // form shading: darker toward the sides and under the brow, warm cheeks
  const side = g.createLinearGradient(cx - 260, 0, cx + 260, 0); side.addColorStop(0, skc(.78)); side.addColorStop(.3, skc(1, 0)); side.addColorStop(.7, skc(1, 0)); side.addColorStop(1, skc(.78)); g.fillStyle = side; g.fillRect(0, 0, 1024, 512);
  const back = g.createLinearGradient(0, 0, 1024, 0); back.addColorStop(0, skc(.86, .5)); back.addColorStop(.45, skc(.86, .5)); back.addColorStop(.52, skc(1, 0)); back.addColorStop(1, skc(1, 0)); g.fillStyle = back; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = skc(.9, .35); g.beginPath(); g.ellipse(cx, ey - 2, 120, 26, 0, Math.PI, Math.PI * 2); g.fill();
  [-1, 1].forEach(s => { const bl = g.createRadialGradient(cx + s * 78, 318, 2, cx + s * 78, 318, 48); bl.addColorStop(0, f ? 'rgba(240,110,110,.32)' : 'rgba(210,110,90,.14)'); bl.addColorStop(1, 'rgba(240,110,110,0)'); g.fillStyle = bl; g.fillRect(cx + s * 78 - 50, 270, 100, 100); });
  [-1, 1].forEach(s => {
    const x = cx + s * 60, w = f ? 40 : 34, h = f ? 21 : 15;
    const eye = new Path2D(); eye.moveTo(x - w, ey + 2); eye.quadraticCurveTo(x - s * 4, ey - h * 1.5, x + w, ey - (f ? 2 : 0)); eye.quadraticCurveTo(x + s * 2, ey + h * 1.15, x - w, ey + 2);
    g.fillStyle = '#f7f3ee'; g.fill(eye);
    g.save(); g.clip(eye);
    const ir = f ? 19 : 15, ix = x + s * 2, iy = ey + 1, ec = new T.Color(L.eye);
    const ig = g.createRadialGradient(ix, iy + 3, 2, ix, iy, ir); ig.addColorStop(0, '#' + ec.clone().lerp(new T.Color(0xffffff), .45).getHexString()); ig.addColorStop(.6, css(L.eye)); ig.addColorStop(1, '#' + ec.clone().multiplyScalar(.35).getHexString());
    g.fillStyle = ig; g.beginPath(); g.arc(ix, iy, ir, 0, 7); g.fill();
    g.fillStyle = '#0a0a0c'; g.beginPath(); g.arc(ix, iy, ir * .45, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - w, ey - h * 1.6, w * 2, h * .9); // lid shadow
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ix - 5, iy - 5, 3.6, 0, 7); g.fill(); g.globalAlpha = .7; g.beginPath(); g.arc(ix + 4, iy + 5, 1.8, 0, 7); g.fill(); g.globalAlpha = 1;
    g.restore();
    // upper lash line, wing, crease, lower lash
    g.strokeStyle = '#17100d'; g.lineCap = 'round'; g.lineWidth = f ? 7 : 4.5;
    g.beginPath(); g.moveTo(x - w, ey + 2); g.quadraticCurveTo(x - s * 4, ey - h * 1.5, x + w, ey - (f ? 2 : 0)); g.stroke();
    if (f) { g.beginPath(); g.moveTo(x + s * w * .9, ey - 2); g.quadraticCurveTo(x + s * (w + 8), ey - 8, x + s * (w + 12), ey - 13); g.stroke(); }
    g.strokeStyle = skc(.62, .7); g.lineWidth = 2; g.beginPath(); g.moveTo(x - w * .8, ey - h * .9); g.quadraticCurveTo(x - s * 4, ey - h * 1.9, x + w * .85, ey - h * .7); g.stroke();
    g.strokeStyle = 'rgba(60,35,25,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w * .7, ey + h * .75); g.quadraticCurveTo(x, ey + h * 1.15, x + w * .8, ey + h * .5); g.stroke();
    // eyebrow: tapered filled stroke
    const bc = L.old ? '#a39d95' : '#' + new T.Color(L.hair).multiplyScalar(.85).getHexString(), by = ey - (f ? 50 : 42), bt = f ? 6 : 10;
    g.fillStyle = bc; g.beginPath(); g.moveTo(x - s * 34, by + 8); g.quadraticCurveTo(x - s * 4, by - bt - 2, x + s * 40, by + 4); g.quadraticCurveTo(x - s * 4, by + 2, x - s * 34, by + 8 + bt * .6); g.fill();
    if (L.old) { g.strokeStyle = skc(.6, .5); g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + s * (w + 4), ey - 4 + k * 7); g.lineTo(x + s * (w + 16), ey - 8 + k * 9); g.stroke(); } }
  });
  // nose: bridge highlight, side shadow, nostrils
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(cx - 4, ey, 8, 48);
  g.fillStyle = skc(.72, .5); g.beginPath(); g.ellipse(cx + 9, ey + 40, 7, 22, .1, 0, 7); g.fill();
  g.fillStyle = skc(.5, .6); [-1, 1].forEach(s => { g.beginPath(); g.ellipse(cx + s * 9, 306, 5, 3, 0, 0, 7); g.fill(); });
  // mouth: two-tone lips with a highlight
  const my = 348, mw = f ? 26 : 24, lc = f ? new T.Color(0xc4566a) : sk.clone().lerp(new T.Color(0x9a4a3a), .45);
  g.fillStyle = '#' + lc.clone().multiplyScalar(.82).getHexString(); g.beginPath(); g.moveTo(cx - mw, my); g.quadraticCurveTo(cx - 10, my - 10, cx, my - 5); g.quadraticCurveTo(cx + 10, my - 10, cx + mw, my); g.quadraticCurveTo(cx, my + 3, cx - mw, my); g.fill();
  g.fillStyle = '#' + lc.getHexString(); g.beginPath(); g.moveTo(cx - mw + 3, my + 1); g.quadraticCurveTo(cx, my + (f ? 16 : 11), cx + mw - 3, my + 1); g.quadraticCurveTo(cx, my + 3, cx - mw + 3, my + 1); g.fill();
  g.strokeStyle = 'rgba(60,20,20,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - mw, my); g.quadraticCurveTo(cx, my + 4, cx + mw, my); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(cx, my + 7, 8, 2.5, 0, 0, 7); g.fill();
  g.fillStyle = skc(.8, .35); g.beginPath(); g.ellipse(cx, my + 24, 22, 7, 0, 0, 7); g.fill(); // chin crease
  if (!f && !L.old) { g.fillStyle = 'rgba(60,50,45,.06)'; g.beginPath(); g.ellipse(cx, 380, 130, 60, 0, 0, Math.PI); g.fill(); } // faint stubble shadow
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t;
}
// shared fabric detail: tight weave + soft folds (tinted by the material colour) and its normal map
const DET = {};
function heightToNormal(src, k) {
  const n = src.width, hd = src.getContext('2d').getImageData(0, 0, n, n).data, N = document.createElement('canvas'); N.width = N.height = n;
  const x = N.getContext('2d'), out = x.createImageData(n, n), o = out.data, at = (i, j) => hd[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = at(i + 1, j) - at(i - 1, j), dy = at(i, j + 1) - at(i, j - 1); let a = -dx * k, b = dy * k, l = Math.hypot(a, b, 1); const p = (j * n + i) * 4; o[p] = (a / l * .5 + .5) * 255; o[p + 1] = (b / l * .5 + .5) * 255; o[p + 2] = (1 / l * .5 + .5) * 255; o[p + 3] = 255; }
  x.putImageData(out, 0, 0); return N;
}
function detail(kind) {
  if (DET[kind]) return DET[kind];
  const n = 256, A = document.createElement('canvas'), H = document.createElement('canvas'); A.width = A.height = H.width = H.height = n;
  const a = A.getContext('2d'), h = H.getContext('2d');
  if (kind === 'fabric') {
    a.fillStyle = '#f2f2f2'; a.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const v = ((x + y) / 2) % 2 ? 1 : 0; h.fillStyle = v ? '#8c8c8c' : '#747474'; h.fillRect(x, y, 2, 2); }
    a.save(); a.filter = 'blur(6px)'; h.save(); h.filter = 'blur(7px)';
    for (let i = 0; i < 26; i++) { const x = Math.random() * n, w = 4 + Math.random() * 10, y0 = Math.random() * n, l = 60 + Math.random() * 120, sk = (Math.random() - .5) * 40;
      a.strokeStyle = `rgba(0,0,0,${.06 + Math.random() * .08})`; a.lineWidth = w; a.beginPath(); a.moveTo(x, y0); a.quadraticCurveTo(x + sk, y0 + l / 2, x + sk * .3, y0 + l); a.stroke();
      h.strokeStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.35)`; h.lineWidth = w; h.beginPath(); h.moveTo(x, y0); h.quadraticCurveTo(x + sk, y0 + l / 2, x + sk * .3, y0 + l); h.stroke(); }
    a.restore(); h.restore();
  } else { // hair: fine strands along v with a soft highlight band
    a.fillStyle = '#d8d8d8'; a.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n);
    for (let i = 0; i < 500; i++) { const x = Math.random() * n, v = Math.random(); a.strokeStyle = `rgba(${v < .5 ? '0,0,0' : '255,255,255'},${.08 + Math.random() * .15})`; a.lineWidth = 1 + Math.random() * 1.5; a.beginPath(); a.moveTo(x, 0); a.bezierCurveTo(x + 4, n * .3, x - 4, n * .7, x + 2, n); a.stroke(); h.strokeStyle = a.strokeStyle; h.lineWidth = a.lineWidth; h.beginPath(); h.moveTo(x, 0); h.lineTo(x + 2, n); h.stroke(); }
    const hl = a.createLinearGradient(0, n * .25, 0, n * .5); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(.5, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); a.fillStyle = hl; a.fillRect(0, n * .25, n, n * .25);
  }
  const ta = new T.CanvasTexture(A); ta.encoding = T.sRGBEncoding; const tn = new T.CanvasTexture(heightToNormal(H, kind === 'fabric' ? 3 : 2)); [ta, tn].forEach(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(kind === 'fabric' ? 3 : 1, kind === 'fabric' ? 3 : 1); t.anisotropy = 4; });
  return (DET[kind] = { map: ta, normalMap: tn });
}
function stripeTex(base, stripe) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = css(base); g.fillRect(0, 0, 256, 256); g.fillStyle = css(stripe);
  for (let i = 0; i < 9; i++) { const y = i * 30 + Math.random() * 10; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(60, y + 14, 120, y + 4); g.lineTo(110, y + 10); g.quadraticCurveTo(50, y + 22, 0, y + 12); g.fill(); g.beginPath(); g.moveTo(256, y + 8); g.quadraticCurveTo(190, y + 20, 150, y + 10); g.lineTo(160, y + 16); g.quadraticCurveTo(200, y + 28, 256, y + 18); g.fill(); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
}

// High-detail stylized humanoid (~1.75 m) holding a rifle. Joints match animAgent.
function buildAgent(L, opts = {}) {
  const root = new T.Group(), f = L.body === 'f', st = L.style;
  const M = {
    skin: mat(L.skin, { roughness: .55, emissive: L.skin, emissiveIntensity: .06 }), hair: mat(L.hair, { roughness: .4, metalness: .08, map: detail('hair').map, normalMap: detail('hair').normalMap }),
    suit: mat(L.suit, { roughness: .78, map: detail('fabric').map, normalMap: detail('fabric').normalMap }), suit2: mat(L.suit2, { roughness: .78, map: detail('fabric').map, normalMap: detail('fabric').normalMap }),
    pants: mat(L.pants, { roughness: .85, map: detail('fabric').map, normalMap: detail('fabric').normalMap }), shoe: mat(L.shoe, { roughness: .5 }), acc: mat(L.accent, { emissive: L.glow, emissiveIntensity: .45, roughness: .35 }),
    dark: mat(0x1a1b20, { roughness: .55 }), gun: mat(0x24272d, { metalness: .5, roughness: .4 }), metal: mat(0xb8bcc2, { metalness: .8, roughness: .3 })
  };
  const sw = f ? .17 : .21; // half shoulder width
  const hips = new T.Group(); hips.position.y = .93; root.add(hips);
  const prof = (pts, seg = 24) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
  hips.add(mesh(prof([[.001, -.09], [.08, -.085], [.112, -.045], [.118, 0], [.112, .06], [.001, .065]]), M.pants, [0, 0, 0], 0, [f ? 1.08 : 1.02, 1, .72]));
  const belt = mesh(new T.TorusGeometry(.12, .012, 8, 28), st === 'macngu' ? M.acc : M.dark, [0, .045, 0], [Math.PI / 2, 0, 0], [f ? 1.12 : 1.05, .74, 1]); hips.add(belt);
  // torso
  const torso = new T.Group(); torso.position.y = .06; hips.add(torso);
  const chestW = f ? 1.05 : 1.3;
  torso.add(mesh(prof([[.001, -.03], [.112, -.02], [.108, .08]]), M.suit2, [0, 0, 0], 0, [f ? 1.05 : 1.1, 1, .72])); // waist (inner layer)
  torso.add(mesh(prof(f ? [[.001, .05], [.11, .06], [.118, .14], [.135, .25], [.13, .33], [.125, .4], [.085, .45], [.045, .48], [.001, .48]]
    : [[.001, .05], [.118, .06], [.13, .15], [.155, .27], [.16, .35], [.145, .41], [.09, .46], [.05, .48], [.001, .48]]), M.suit, [0, 0, 0], 0, [f ? 1.12 : 1.22, 1, .7])); // chest/jacket
  [-1, 1].forEach(s => torso.add(mesh(sph(.05, 16, 12), M.suit, [s * (sw - .02), .405, 0], 0, [1.15, .75, 1])));
  torso.add(mesh(new T.CylinderGeometry(.043, .052, .09, 16), M.skin, [0, .5, 0]));
  // head
  const head = new T.Group(); head.position.y = .615; head.scale.setScalar(1.1); torso.add(head);
  const hm = new T.MeshStandardMaterial({ map: faceTex(L), roughness: .62 });
  head.add(mesh(new T.SphereGeometry(.105, 40, 28), hm, [0, 0, 0], 0, [.9, 1.08, .97]));
  head.add(mesh(sph(.06, 14, 10), M.skin, [0, -.055, -.022], 0, [1.15, .7, 1.05])); // jaw
  head.add(mesh(new T.ConeGeometry(.012, .035, 8), M.skin, [0, -.005, -.103], [-1.75, 0, 0]));
  [-1, 1].forEach(s => head.add(mesh(sph(.022, 10, 8), M.skin, [s * .093, -.005, .005], 0, [.5, 1, .8])));
  // ---- per-agent hair, clothes and props
  const hairCap = (k = .6) => head.add(mesh(new T.SphereGeometry(.112, 32, 20, 0, Math.PI * 2, 0, Math.PI * k), M.hair, [0, .014, .012], [.2, 0, 0], [.95, 1.07, 1.03]));
  const bangs = (n, len, spread) => { for (let i = 0; i < n; i++) { const t = i / (n - 1) - .5; head.add(mesh(cap(.02, len * .7, 8), M.hair, [t * spread, .088, -.08 + Math.abs(t) * .03], [-.95 - Math.abs(t) * .2, t * .4, t * 1.1], [1.3, 1, .55])); } };
  // stylized hair locks: flattened tapered cones laid over the scalp, pointing outward and down
  const locks = (n, len, o = {}) => {
    const lock = new T.ConeGeometry(.026, len, 8, 1); lock.translate(0, -len / 2, 0);
    for (let i = 0; i < n; i++) {
      const th = (o.th0 ?? 0) + (i / n) * (o.span ?? Math.PI * 2) + (Math.random() - .5) * .2, ph = (o.ph0 ?? .35) + Math.random() * (o.ph1 ?? .8);
      const front = Math.cos(th + Math.PI / 2) > .55; if (front && !o.bangs && ph > .55) continue;
      const dir = new T.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const m = new T.Mesh(lock, M.hair); m.castShadow = true;
      m.position.copy(dir).multiplyScalar(.1).add(new T.Vector3(0, .02, .01));
      const down = dir.clone().multiplyScalar(o.out ?? .55).add(new T.Vector3(0, -1, 0)).normalize();
      m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), down); m.scale.set(1.25, 1, .5); head.add(m);
    }
  };
  const handMesh = (m) => {
    const hg = new T.Group(); hg.add(mesh(sph(.034, 14, 10), m, [0, 0, 0], 0, [.85, 1.1, .6]));
    for (let k = 0; k < 4; k++) hg.add(mesh(cap(.009, .038, 6), m, [-.018 + k * .012, -.045, -.012], [.9, 0, 0]));
    hg.add(mesh(cap(.01, .03, 6), m, [-.03, -.012, -.018], [.6, 0, .7]));
    return hg;
  };
  const sleeveArm = (s, m1, m2, cuff) => {
    const sh = new T.Group(); sh.position.set(s * (sw + .02), .42, 0); torso.add(sh);
    sh.add(mesh(limbGeo(.052, .043, .25), m1)); const el = new T.Group(); el.position.y = -.27; sh.add(el);
    el.add(mesh(limbGeo(.042, .034, .23), m2)); if (cuff) el.add(mesh(new T.TorusGeometry(.038, .01, 6, 16), cuff, [0, -.2, 0], [Math.PI / 2, 0, 0]));
    const hand = handMesh(st === 'bacho' ? M.acc : M.skin); hand.position.set(0, -.27, -.005); el.add(hand);
    return { sh, el };
  };
  const legs = (s, m1, m2, shoe) => {
    const hp = new T.Group(); hp.position.set(s * .085, -.03, 0); hips.add(hp);
    hp.add(mesh(limbGeo(.08, .052, .4), m1)); const kn = new T.Group(); kn.position.y = -.42; hp.add(kn);
    kn.add(mesh(limbGeo(.052, .036, .4), m2));
    kn.add(mesh(cap(.046, .13, 14), shoe, [0, -.445, -.045], [Math.PI / 2, 0, 0], [1.05, 1, .8]));
    kn.add(mesh(cap(.04, .06, 12), shoe, [0, -.42, .005], 0, [1.1, 1, 1.1])); // ankle
    kn.add(mesh(new T.BoxGeometry(.1, .022, .22), M.dark, [0, -.49, -.045]));
    return { hp, kn };
  };
  let aR, aL, lL, lR;
  if (st === 'tovan') {
    hairCap(.58); bangs(5, .05, .12); locks(26, .09, { ph0: .5, ph1: .9 });
    [-1, 1].forEach(s => { head.add(mesh(sph(.05, 16, 12), M.hair, [s * .085, .1, .02])); head.add(mesh(new T.TorusGeometry(.03, .008, 6, 14), M.acc, [s * .08, .085, .02], [Math.PI / 2.4, 0, s * .4])); });
    const gog = new T.Group(); gog.position.set(0, .105, -.005); gog.rotation.x = -.95; head.add(gog);
    gog.add(mesh(new T.TorusGeometry(.105, .012, 8, 30), M.dark, 0, [Math.PI / 2, 0, 0]));
    [-1, 1].forEach(s => gog.add(mesh(new T.CylinderGeometry(.032, .032, .03, 16), mat(0xff8a1a, { emissive: 0xff6a00, emissiveIntensity: .6, roughness: .1, metalness: .3 }), [s * .045, 0, -.1], [Math.PI / 2, 0, 0])));
    torso.add(mesh(cap(.12, .03), M.suit2, [0, .14, 0], 0, [1.05, 1, .8])); // black tank showing at waist
    torso.add(mesh(new T.TorusGeometry(.09, .025, 8, 20), M.suit, [0, .46, 0], [Math.PI / 2, 0, 0], [1.2, 1, 1])); // collar
    torso.add(mesh(new T.BoxGeometry(.02, .2, .01), M.dark, [0, .3, -.128])); // zipper
    aR = sleeveArm(1, M.suit, M.skin, M.suit); aL = sleeveArm(-1, M.suit, M.skin, M.suit);
    lL = legs(-1, M.pants, M.pants, M.shoe); lR = legs(1, M.pants, M.pants, M.shoe);
    [lL, lR].forEach(l => { l.kn.add(mesh(sph(.05, 12, 8), M.acc, [0, 0, -.04], 0, [1, 1, .5])); l.hp.add(mesh(new T.BoxGeometry(.06, .09, .04), M.suit2, [.05 * (l === lL ? -1 : 1), -.2, -.01])); });
  } else if (st === 'bacho') {
    hairCap(.5); locks(30, .05, { ph0: .05, ph1: .7, out: 2.5, bangs: true });
    const hood = mesh(new T.TorusGeometry(.11, .04, 10, 24, Math.PI * 1.3), new T.MeshStandardMaterial({ map: stripeTex(L.suit, L.suit2), roughness: .8 }), [0, .47, .06], [Math.PI / 2.3, 0, Math.PI * .85]); torso.add(hood);
    const hoodie = new T.MeshStandardMaterial({ map: stripeTex(L.suit, L.suit2), roughness: .85 });
    torso.children.forEach(o => { if (o.material === M.suit) o.material = hoodie; });
    torso.add(mesh(new T.BoxGeometry(.2, .08, .03), hoodie, [0, .2, -.13])); // front pocket
    [-1, 1].forEach(s => torso.add(mesh(new T.CylinderGeometry(.005, .005, .14, 5), M.acc, [s * .04, .36, -.13])));
    aR = sleeveArm(1, hoodie, hoodie, M.acc); aL = sleeveArm(-1, hoodie, hoodie, M.acc);
    lL = legs(-1, M.pants, M.pants, M.shoe); lR = legs(1, M.pants, M.pants, M.shoe);
    [lL, lR].forEach(l => l.kn.add(mesh(new T.TorusGeometry(.045, .012, 6, 14), M.acc, [0, -.36, 0], [Math.PI / 2, 0, 0])));
  } else if (st === 'luctruc') {
    hairCap(.52); locks(18, .07, { ph0: .6, ph1: .7, th0: 0, span: Math.PI * 2, out: .9 }); head.add(mesh(new T.SphereGeometry(.113, 24, 10, Math.PI * .1, Math.PI * .8, Math.PI * .25, Math.PI * .3), M.hair, [0, .015, .006]));
    head.add(mesh(sph(.05, 14, 10), M.hair, [0, -.085, -.04], 0, [1.2, 1.1, .7])); // beard
    head.add(mesh(cap(.012, .05, 6), M.hair, [0, -.035, -.098], [0, 0, Math.PI / 2])); // moustache
    const gl = mat(0xc9a64a, { metalness: .9, roughness: .25 });
    [-1, 1].forEach(s => head.add(mesh(new T.TorusGeometry(.026, .004, 6, 20), gl, [s * .047, .002, -.104])));
    head.add(mesh(new T.CylinderGeometry(.003, .003, .03, 5), gl, [0, .004, -.106], [0, 0, Math.PI / 2]));
    // long changshan robe
    torso.add(mesh(new T.CylinderGeometry(.17, .26, .62, 20, 1, true), M.suit, [0, -.18, 0], 0, [1, 1, .8])).material = M.suit.clone();
    torso.children[torso.children.length - 1].material.side = T.DoubleSide;
    torso.add(mesh(new T.CylinderGeometry(.06, .07, .07, 16), M.suit2, [0, .49, 0])); // mandarin collar
    for (let i = 0; i < 4; i++) torso.add(mesh(new T.TorusGeometry(.012, .004, 6, 10), M.acc, [.05, .42 - i * .08, -.125]));
    aR = sleeveArm(1, M.suit, M.suit, M.suit2); aL = sleeveArm(-1, M.suit, M.suit, M.suit2);
    lL = legs(-1, M.pants, M.pants, M.shoe); lR = legs(1, M.pants, M.pants, M.shoe);
  } else if (st === 'halien') {
    hairCap(.6); bangs(7, .07, .16); locks(30, .12, { ph0: .5, ph1: 1.1, out: .3 });
    // braid
    let y = -.02, z = .1; for (let i = 0; i < 9; i++) { head.add(mesh(sph(.033 - i * .0015, 12, 10), M.hair, [Math.sin(i) * .006, y, z], 0, [1, 1.25, 1])); y -= .045; z += .006; }
    head.add(mesh(new T.TorusGeometry(.02, .008, 6, 12), M.acc, [0, y + .03, z - .005]));
    // white coat (long, open) over pink scrubs
    const coat = mat(L.suit, { roughness: .75, side: T.DoubleSide });
    torso.children.forEach(o => { if (o.material === M.suit) o.material = M.suit2; }); // pink scrubs under the coat
    const c1 = mesh(new T.CylinderGeometry(.165, .23, .7, 22, 1, true, -Math.PI * .85, Math.PI * 1.7), coat, [0, .05, .005], 0, [1.05, 1, .85]); torso.add(c1);
    torso.add(mesh(new T.TorusGeometry(.1, .022, 8, 20, Math.PI * 1.4), coat, [0, .45, .005], [Math.PI / 2, 0, Math.PI * .8], [1.3, 1, 1]));
    torso.add(mesh(new T.TorusGeometry(.075, .006, 6, 20, Math.PI * 1.3), M.metal, [0, .42, -.04], [Math.PI / 2.4, 0, Math.PI * .85])); // stethoscope
    torso.add(mesh(new T.BoxGeometry(.045, .045, .01), M.acc, [-.07, .36, -.14]));
    aR = sleeveArm(1, coat, coat, M.acc); aL = sleeveArm(-1, coat, coat, M.acc);
    lL = legs(-1, M.pants, M.pants, M.shoe); lR = legs(1, M.pants, M.pants, M.shoe);
  } else { // macngu
    hairCap(.55); locks(18, .13, { ph0: .9, ph1: .8, th0: Math.PI * .1, span: Math.PI * .8, out: .2 }); head.add(mesh(cap(.035, .18, 10), M.hair, [0, -.12, .09], [.25, 0, 0]));
    const hat = new T.Group(); hat.position.y = .075; head.add(hat); hat.rotation.x = -.08;
    hat.add(mesh(new T.ConeGeometry(.33, .1, 40, 1, true), mat(0x1a1712, { roughness: .9, side: T.DoubleSide }), [0, .015, 0]));
    hat.add(mesh(new T.CylinderGeometry(.08, .11, .08, 24), mat(0x1a1712, { roughness: .9 }), [0, .03, 0]));
    hat.add(mesh(new T.TorusGeometry(.105, .008, 6, 30), M.acc, [0, -.008, 0], [Math.PI / 2, 0, 0]));
    const robe = mat(L.suit, { roughness: .75, side: T.DoubleSide });
    torso.add(mesh(new T.CylinderGeometry(.17, .3, .9, 24, 1, true), robe, [0, -.08, 0], 0, [1.05, 1, .85]));
    torso.add(mesh(new T.TorusGeometry(.22, .008, 6, 40), M.acc, [0, -.52, 0], [Math.PI / 2, 0, 0], [1.25, .95, 1]));
    torso.add(mesh(new T.BoxGeometry(.012, .5, .01), M.acc, [-.03, .2, -.13], [0, 0, .5]));
    const scarf = mesh(new T.TorusGeometry(.085, .035, 10, 22), M.suit2, [0, .47, 0], [Math.PI / 2, 0, 0], [1.25, 1, 1]); torso.add(scarf);
    const tail = mesh(new T.BoxGeometry(.07, .4, .015), M.suit2, [.08, .32, .13], [.3, 0, .1]); torso.add(tail); root.userData.tail = tail;
    torso.add(mesh(new T.CylinderGeometry(.012, .012, .55, 8), mat(0x6a3e1e, { roughness: .6 }), [-.08, .2, .14], [0, 0, .5]));
    torso.add(mesh(new T.ConeGeometry(.022, .07, 10), M.hair, [-.21, -.04, .14], [0, 0, .5 + Math.PI]));
    aR = sleeveArm(1, robe, robe, M.acc); aL = sleeveArm(-1, robe, robe, M.acc);
    lL = legs(-1, M.pants, M.pants, M.shoe); lR = legs(1, M.pants, M.pants, M.shoe);
  }
  // rifle held at chest, arms solved onto grip and handguard (2-bone IK)
  const gun = new T.Group(); gun.position.set(.06, .27, -.3); torso.add(gun);
  const ik = (a, tgt, pole) => {
    const S = a.sh.position.clone(), d = tgt.clone().sub(S), L1 = .27, L2 = .27, D = Math.min(d.length(), L1 + L2 - .01);
    const ang = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
    const dn = d.clone().normalize(), p = pole.clone().sub(dn.clone().multiplyScalar(pole.dot(dn))).normalize();
    const u = dn.clone().multiplyScalar(Math.cos(ang)).add(p.multiplyScalar(Math.sin(ang))).normalize();
    a.sh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), u);
    const E = S.clone().add(u.clone().multiplyScalar(L1)), v = tgt.clone().sub(E).normalize();
    a.el.quaternion.copy(a.sh.quaternion.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), v)));
  };
  ik(aR, new T.Vector3(.06, .2, -.27), new T.Vector3(1, -1, .4)); ik(aL, new T.Vector3(.05, .25, -.55), new T.Vector3(-1, -1.2, .2));
  { const rifle = buildGun(opts.skin || SKINS.find(k => k.id === 'std') || SKINS[0]); rifle.scale.setScalar(.62); rifle.position.set(0, -.02, -.05); rifle.traverse(o => { if (o.isMesh) o.castShadow = true; }); gun.add(rifle); }
  root.userData.j = { hips, torso, head, aR, aL, lL, lR, gun };
  root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const ws = new T.Vector3(); o.getWorldScale(ws); if (o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z) < .03) o.castShadow = false; } });
  if (opts.enemy) {
    const om = new T.MeshBasicMaterial({ color: 0xff3b1a, side: T.BackSide });
    const list = []; root.traverse(o => { if (o.isMesh) list.push(o); });
    list.forEach(o => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const ws = new T.Vector3(); o.getWorldScale(ws); if (o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z) < .045) return; const c = new T.Mesh(o.geometry, om); c.scale.setScalar(1.05); c.castShadow = false; o.add(c); });
  }
  return root;
}
function animAgent(g, t, speed, crouch) {
  const j = g.userData.j; if (!j) return;
  const w = Math.min(1, speed / 3), s = Math.sin(t) * .6 * w;
  j.lL.hp.rotation.x = s - crouch * .9; j.lR.hp.rotation.x = -s - crouch * .9;
  j.lL.kn.rotation.x = Math.max(0, -Math.sin(t)) * 1.1 * w + crouch * 1.2; j.lR.kn.rotation.x = Math.max(0, Math.sin(t)) * 1.1 * w + crouch * 1.2;
  j.hips.position.y = .93 - crouch * .3 + Math.abs(Math.cos(t)) * .03 * w;
  j.torso.rotation.y = Math.sin(t) * .08 * w; j.torso.rotation.x = crouch * .2 + Math.sin(t * .8) * .015 * (1 - w);
  j.head.rotation.y = Math.sin(t * .3) * .15 * (1 - w);
  if (g.userData.tail) g.userData.tail.rotation.x = .3 + Math.sin(t * 2) * .12 + w * .3;
}

/* ================= MAPS ================= */
// box: [cx, cz, sx, sz, h, type]  w wall, c crate, l low, p pillar
// spots: patrol segments [[x,z],[x,z]] (checked clear of boxes)
const MAPS = [
  { id: 'cang', name: 'Cảng Đèn Lồng', desc: 'Phố cảng lúc hoàng hôn, 2 site, đường giữa mở.', size: 64,
    pal: { sky: ['#1d3557', '#5b6f9a', '#e9a273', '#f6d3a6'], fog: 0xe7b48a, floor: '#b9a586', wall: '#d9c4a1', band: '#1e7f74', trim: '#8f2d1d', crate: '#2b6f86', low: '#7e6a55', sun: 0xffd1a0, hemi: [0xbfd6ff, 0x8a6a4a], lantern: 0xff4a2a },
    spawn: [0, 27], sites: [['A', -21, -20], ['B', 21, -20]],
    boxes: [
      [-11, 14, 2, 18, 6, 'w'], [-11, -4, 2, 6, 6, 'w'], [11, 14, 2, 18, 6, 'w'], [11, -4, 2, 6, 6, 'w'],
      [-11, -26, 2, 8, 6, 'w'], [-11, -12, 2, 4, 6, 'w'], [11, -26, 2, 8, 6, 'w'], [11, -12, 2, 4, 6, 'w'],
      [0, 10, 4, 4, 2.2, 'c'], [0, -2, 6, 1, 1, 'l'],
      [-22, -18, 3, 3, 2, 'c'], [-19.7, -18, 1.6, 1.6, 1, 'c'], [-26, -24, 4, 2, 1, 'l'], [-15, -25, 2, 4, 2.5, 'c'],
      [-20, 8, 4, 1, 3, 'w'], [-25, 14, 2, 2, 2, 'c'], [-16, 16, 2, 2, 1, 'l'],
      [22, -18, 3, 3, 2, 'c'], [24.3, -18, 1.6, 1.6, 1, 'c'], [26, -25, 2, 4, 2.5, 'c'], [15, -24, 4, 2, 1, 'l'],
      [20, 6, 1, 6, 3, 'w'], [25, 12, 2, 2, 2, 'c'], [15, 16, 2, 2, 1, 'l'],
      [0, -18, 10, 1.5, 3, 'w'], [-6, -25, 2, 2, 2, 'c'], [6, -25, 2, 2, 2, 'c'], [0, -12, 2, 2, 1, 'l'],
      [0, 20, 6, 1, 1, 'l'], [-22, 24, 2, 2, 2, 'c'], [22, 24, 2, 2, 2, 'c']
    ],
    lanterns: [[-9.8, 10], [9.8, 10], [-9.8, -12], [9.8, -12], [0, 28.8], [-28.8, 0], [28.8, 0]],
    spots: [[[-24, -12], [-17, -12]], [[17, -12], [24, -12]], [[-5, -9], [5, -9]], [[-4, -22], [4, -22]], [[-26, -2], [-15, -2]], [[15, -1], [27, -1]], [[-3, 2], [3, 2]], [[-29, -28], [-29, -20]], [[28.8, -28], [28.8, -20]]] },
  { id: 'tuyet', name: 'Tuyết Tự', desc: 'Tu viện trên núi tuyết, 3 site A B C, nhiều góc hẹp.', size: 72, snow: true,
    pal: { sky: ['#9fb6d6', '#c7d6ea', '#e9eef6', '#f5f7fb'], fog: 0xdfe7f2, floor: '#e9eef3', wall: '#eef0f2', band: '#3a4a6b', trim: '#a8302a', crate: '#7a4a2c', low: '#8b8f99', sun: 0xffffff, hemi: [0xdde8ff, 0x9aa4b5], lantern: 0xff6a3a },
    spawn: [0, 31], sites: [['A', -24, -22], ['B', 0, -26], ['C', 24, -22]],
    boxes: [
      [-14, 18, 2, 22, 6, 'w'], [14, 18, 2, 22, 6, 'w'], [-14, -4, 2, 8, 6, 'w'], [14, -4, 2, 8, 6, 'w'],
      [-14, -24, 2, 18, 6, 'w'], [14, -24, 2, 18, 6, 'w'],
      [-24, 4, 18, 2, 5, 'w'], [24, 4, 18, 2, 5, 'w'],
      [-22, 18, 3, 3, 2, 'c'], [-27, 24, 2, 4, 1, 'l'], [22, 18, 3, 3, 2, 'c'], [27, 24, 2, 4, 1, 'l'],
      [-26, -10, 2, 2, 2.4, 'c'], [-20, -16, 2, 2, 1, 'l'], [-24, -26, 4, 2, 2, 'c'], [-18, -28, 2, 2, 1, 'l'],
      [26, -10, 2, 2, 2.4, 'c'], [20, -16, 2, 2, 1, 'l'], [24, -26, 4, 2, 2, 'c'], [18, -28, 2, 2, 1, 'l'],
      [0, 14, 2, 2, 3, 'p'], [-5, 6, 2, 2, 3, 'p'], [5, 6, 2, 2, 3, 'p'], [0, -2, 6, 1, 1, 'l'],
      [-6, -12, 4, 2, 2, 'c'], [6, -12, 4, 2, 2, 'c'], [0, -20, 2, 2, 3, 'p'], [-5, -28, 2, 2, 1, 'l'], [5, -28, 2, 2, 2, 'c']
    ],
    lanterns: [[-12.8, 8], [12.8, 8], [-12.8, -14], [12.8, -14], [0, 32.8]],
    spots: [[[-28, -6], [-18, -6]], [[18, -6], [28, -6]], [[-10, -6], [-3, -6]], [[3, -6], [10, -6]], [[-4, -24], [4, -24]], [[-30, -18], [-30, -30]], [[30, -18], [30, -30]], [[-28, 10], [-18, 10]], [[18, 10], [28, 10]], [[-3, 9], [-3, 3]]] },
  { id: 'sa', name: 'Sa Lăng', desc: 'Lăng mộ giữa sa mạc, 2 site, đường dài cho tay súng kiên nhẫn.', size: 68,
    pal: { sky: ['#3a6ea5', '#7fb0d8', '#f2d7a0', '#f7e6c0'], fog: 0xf0d8a8, floor: '#b8935e', wall: '#c08f55', band: '#1f9a9a', trim: '#5a3a22', crate: '#b5651d', low: '#9c7a4a', sun: 0xf2dcb0, hemi: [0xb9cde6, 0x8a6a40], lantern: 0x3ad0d0 },
    spawn: [0, 29], sites: [['A', -22, -22], ['B', 22, -22]],
    boxes: [
      [-10, 20, 2, 16, 6, 'w'], [10, 20, 2, 16, 6, 'w'], [-10, 2, 2, 8, 6, 'w'], [10, 2, 2, 8, 6, 'w'],
      [-10, -20, 2, 12, 6, 'w'], [10, -20, 2, 12, 6, 'w'],
      [-22, 8, 10, 2, 4, 'w'], [22, 8, 10, 2, 4, 'w'],
      [-28, 18, 2, 2, 2, 'c'], [-18, 22, 3, 2, 1, 'l'], [28, 18, 2, 2, 2, 'c'], [18, 22, 3, 2, 1, 'l'],
      [-22, -20, 4, 4, 2.2, 'c'], [-27, -28, 3, 2, 1, 'l'], [-16, -14, 2, 2, 1, 'l'], [-28, -12, 2, 3, 2.4, 'c'],
      [22, -20, 4, 4, 2.2, 'c'], [27, -28, 3, 2, 1, 'l'], [16, -14, 2, 2, 1, 'l'], [28, -12, 2, 3, 2.4, 'c'],
      [0, 12, 3, 3, 3, 'p'], [0, -4, 2, 6, 1, 'l'], [-4, -18, 2, 2, 2, 'c'], [4, -26, 2, 2, 2, 'c'], [0, -30, 6, 1, 1, 'l']
    ],
    lanterns: [[-8.8, 12], [8.8, 12], [-8.8, -12], [8.8, -12], [0, 30.8]],
    spots: [[[-26, -4], [-14, -4]], [[14, -4], [26, -4]], [[-5, 4], [-5, -10]], [[5, 4], [5, -10]], [[-6, -24], [6, -22]], [[-30, -16], [-30, -30]], [[30, -16], [30, -30]], [[-26, 14], [-14, 14]], [[14, 14], [26, 14]]] },
];

/* ================= WEAPON SKINS ================= */
// kill sound: tones per level (1..5) built by makeKill(set)
const SKINS = [
  { id: 'dong', name: 'Thanh Đồng Cổ', line: 'Đồ đồng cổ', style: 'bronze', body: 0x3f8f7a, acc: 0xc9a14a, glow: 0x5a3a00, tracer: 0x8fe0c0, banner: '#6fd0b0', tex: 'bronze', metal: true,
    kill: { style: 'bronze', notes: [392, 440, 523, 587, 784] } },
  { id: 'hac', name: 'Hạc Giấy', line: 'Origami', style: 'paper', body: 0xf6f3ec, acc: 0xd2352a, glow: 0x7a0f08, tracer: 0xffffff, banner: '#f6f3ec', tex: 'paper',
    kill: { style: 'paper', notes: [587, 659, 784, 880, 1175] } },
  { id: 'loi', name: 'Lôi Vân', line: 'Sấm sét', style: 'storm', body: 0x111a33, acc: 0x58e8ff, glow: 0x1ab8ff, tracer: 0x8af4ff, banner: '#58e8ff', tex: 'storm',
    kill: { style: 'storm', notes: [220, 277, 330, 415, 554] } },
  { id: 'diep', name: 'Hồ Điệp Ngọc', line: 'Ngọc bướm', style: 'butterfly', body: 0x2fae86, acc: 0xf2c94c, glow: 0x0f7a55, tracer: 0xb8ffe2, banner: '#f2c94c', tex: 'jadefly', glass: true,
    kill: { style: 'butterfly', notes: [1047, 1245, 1397, 1568, 1865] } },
  { id: 'std', name: 'Tiêu Chuẩn', line: 'Mặc định', body: 0x2a2e35, acc: 0x2de1c2, glow: 0x0f6b5c, tracer: 0xffe2a0, banner: '#2de1c2', tex: null,
    kill: { wave: 'triangle', notes: [660, 740, 830, 990, 1180], harm: [1.5, 2], noise: 6000 } },
  { id: 'muc', name: 'Mực Tàu', line: 'Thư pháp', body: 0xf3efe6, acc: 0x111111, glow: 0x000000, tracer: 0x222222, banner: '#f3efe6', tex: 'ink',
    kill: { wave: 'sine', notes: [523, 587, 698, 784, 1047], harm: [3, 4.2], pluck: true, noise: 2500 } },
  { id: 'long', name: 'Long Hỏa', line: 'Rồng lửa', body: 0x7a1010, acc: 0xffc23a, glow: 0xff5a00, tracer: 0xff7a1a, banner: '#ffc23a', tex: 'scale',
    kill: { wave: 'sawtooth', notes: [330, 392, 440, 523, 659], harm: [1.5, 2], gong: true, noise: 1800 } },
  { id: 'tinh', name: 'Tinh Vân', line: 'Vũ trụ', body: 0x1a1040, acc: 0x9d7bff, glow: 0x6a4bff, tracer: 0xb89bff, banner: '#b89bff', tex: 'nebula',
    kill: { wave: 'sine', notes: [784, 880, 988, 1175, 1319], harm: [2, 3], sparkle: true, noise: 9000 } },
  { id: 'ngoc', name: 'Băng Ngọc', line: 'Băng và ngọc', body: 0x6fd6b8, acc: 0xe8fff7, glow: 0x3affc4, tracer: 0x9effe0, banner: '#6fd6b8', tex: 'jade', glass: true,
    kill: { wave: 'sine', notes: [1047, 1175, 1319, 1568, 1760], harm: [2.76, 5.4], noise: 11000 } },
  { id: 'neon', name: 'Phố Đêm', line: 'Neon', body: 0x0c0c14, acc: 0xff2fa8, glow: 0xff2fa8, tracer: 0x2ff3ff, banner: '#ff2fa8', tex: 'neon',
    kill: { wave: 'square', notes: [440, 554, 659, 880, 1109], harm: [1.5, 2], synth: true, noise: 5000 } },
  { id: 'kim', name: 'Hoàng Kim', line: 'Hoàng gia', body: 0xd4a537, acc: 0xfff2c2, glow: 0x8a5a00, tracer: 0xffe68a, banner: '#ffd45a', tex: 'gold', metal: true,
    kill: { wave: 'sine', notes: [587, 659, 784, 880, 1175], harm: [2.4, 3.9], bell: true, noise: 7000 } },
];
function skinTex(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const R = Math.random;
  if (kind === 'ink') { g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#111'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.lineWidth = 4 + R() * 18; g.globalAlpha = .5 + R() * .5; g.beginPath(); g.moveTo(R() * 256, R() * 256); g.bezierCurveTo(R() * 256, R() * 256, R() * 256, R() * 256, R() * 256, R() * 256); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#b3261e'; g.fillRect(200, 200, 34, 34); }
  if (kind === 'scale') { g.fillStyle = '#6a0c0c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 270; y += 22) for (let x = (y / 22 % 2) * 16; x < 270; x += 32) { g.fillStyle = '#9a1a12'; g.beginPath(); g.arc(x, y, 16, 0, Math.PI); g.fill(); g.strokeStyle = '#ffc23a'; g.lineWidth = 2; g.stroke(); } }
  if (kind === 'nebula') { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#120a3a'); gr.addColorStop(.5, '#4b1f8a'); gr.addColorStop(1, '#0d3a7a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { const x = R() * 256, y = R() * 256, rg = g.createRadialGradient(x, y, 0, x, y, 60); rg.addColorStop(0, 'rgba(255,120,220,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${R()})`; g.fillRect(R() * 256, R() * 256, 1.5, 1.5); } }
  if (kind === 'jade') { g.fillStyle = '#5cc6a6'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(230,255,245,${.2 + R() * .4})`; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(R() * 256, 0); g.bezierCurveTo(R() * 256, 80, R() * 256, 170, R() * 256, 256); g.stroke(); } }
  if (kind === 'neon') { g.fillStyle = '#0c0c14'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#ff2fa8'; g.lineWidth = 3; for (let x = -256; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 256, 0); g.stroke(); } g.strokeStyle = '#2ff3ff'; g.lineWidth = 2; for (let y = 16; y < 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }
  if (kind === 'gold') { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#a77a1a'); gr.addColorStop(.5, '#ffe08a'); gr.addColorStop(1, '#a77a1a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(110,70,0,.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(128, 128, 20 + i * 22, 0, 7); g.stroke(); } }
  if (kind === 'bronze') { // verdigris bronze with square-spiral (leiwen) bands
    g.fillStyle = '#3f8f7a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? '120,200,170' : '40,60,40'},${R() * .25})`; g.fillRect(R() * 256, R() * 256, 3, 3); }
    g.strokeStyle = '#c9a14a'; g.lineWidth = 3;
    for (let row = 0; row < 2; row++) for (let x = 0; x < 256; x += 32) { const y = 40 + row * 140; g.beginPath(); g.moveTo(x + 4, y + 24); g.lineTo(x + 4, y + 4); g.lineTo(x + 26, y + 4); g.lineTo(x + 26, y + 20); g.lineTo(x + 10, y + 20); g.lineTo(x + 10, y + 10); g.lineTo(x + 20, y + 10); g.lineTo(x + 20, y + 15); g.stroke(); }
    g.fillStyle = 'rgba(201,161,74,.55)'; g.fillRect(0, 30, 256, 3); g.fillRect(0, 70, 256, 3); g.fillRect(0, 170, 256, 3); g.fillRect(0, 210, 256, 3);
  }
  if (kind === 'paper') { // folded paper with crease facets and a red seal
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(150,140,120,${R() * .12})`; g.beginPath(); g.moveTo(R() * 256, R() * 256); g.lineTo(R() * 256, R() * 256); g.lineTo(R() * 256, R() * 256); g.fill(); }
    g.strokeStyle = 'rgba(120,110,90,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(R() * 256, 0); g.lineTo(R() * 256, 256); g.stroke(); }
    g.fillStyle = '#d2352a'; g.fillRect(190, 190, 44, 44); g.fillStyle = '#f6f3ec'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹤', 212, 213);
  }
  if (kind === 'storm') { // night-blue alloy with branching lightning
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b1226'); gr.addColorStop(1, '#1b2a55'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const bolt = (x, y, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { x += 12 + R() * 14; y += (R() - .5) * 40; g.lineTo(x, y); if (R() < .25 && w > 1) bolt(x, y, 3, w * .5); } g.stroke(); };
    g.shadowColor = '#58e8ff'; g.shadowBlur = 10; g.strokeStyle = '#8af4ff'; bolt(-10, 70, 12, 3); bolt(-10, 190, 12, 2.5); g.shadowBlur = 0;
  }
  if (kind === 'jadefly') { // jade with gold butterfly filigree
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 180); gr.addColorStop(0, '#5fd6ad'); gr.addColorStop(1, '#1f8a66'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 10; i++) { g.strokeStyle = `rgba(220,255,240,${.15 + R() * .25})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(R() * 256, 0); g.bezierCurveTo(R() * 256, 90, R() * 256, 170, R() * 256, 256); g.stroke(); }
    g.strokeStyle = '#f2c94c'; g.lineWidth = 2.5;
    [[70, 80], [190, 180]].forEach(([x, y]) => { [-1, 1].forEach(s => { g.beginPath(); g.ellipse(x + s * 16, y - 8, 16, 11, s * .6, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x + s * 12, y + 12, 10, 8, -s * .5, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x, y + 20); g.stroke(); });
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
}
const texCache = {};
let _dot = null;
function dotTex() { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(40,60,70,.55)'; g.beginPath(); g.arc(32, 32, 32, 0, 7); g.fill(); g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill(); return (_dot = new T.CanvasTexture(c)); }
// First-person rifle built from an extruded side profile, skinned.
function buildGun(skin) {
  const g = new T.Group();
  const tex = skin.tex ? (texCache[skin.tex] = texCache[skin.tex] || skinTex(skin.tex)) : null;
  const body = new T.MeshStandardMaterial({ color: tex ? 0xffffff : skin.body, map: tex, roughness: skin.metal ? .25 : skin.glass ? .1 : .5, metalness: skin.metal ? .9 : .2, transparent: !!skin.glass, opacity: skin.glass ? .85 : 1, emissive: skin.glow, emissiveIntensity: skin.tex === 'nebula' || skin.tex === 'neon' ? .25 : .05 });
  const acc = new T.MeshStandardMaterial({ color: skin.acc, emissive: skin.glow, emissiveIntensity: .7, roughness: .4 });
  const dark = new T.MeshStandardMaterial({ color: 0x15171b, roughness: .5, metalness: .5 });
  // side profile (x = forward/back along -z, y = up), units meters
  const s = new T.Shape();
  [[-.42, .06], [-.2, .07], [-.18, .1], [.1, .1], [.12, .08], [.36, .08], [.36, .02], [.12, .02], [.12, -.01], [-.06, -.01], [-.1, -.14], [-.15, -.14], [-.13, -.01], [-.2, -.01], [-.42, 0], [-.42, .06]]
    .forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const eg = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2 });
  eg.translate(0, 0, -.025); eg.rotateY(Math.PI / 2); // profile x -> -z
  const uv = eg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 2.2);
  const b = new T.Mesh(eg, body); g.add(b);
  // magazine (curved)
  const ms = new T.Shape(); [[0, 0], [.07, 0], [.1, -.15], [.04, -.17], [0, 0]].forEach(([x, y], i) => i ? ms.lineTo(x, y) : ms.moveTo(x, y));
  const mg = new T.ExtrudeGeometry(ms, { depth: .035, bevelEnabled: false }); mg.translate(0, 0, -.0175); mg.rotateY(Math.PI / 2);
  const m = new T.Mesh(mg, skin.tex ? body : dark); m.position.set(0, -.005, -.02); g.add(m);
  // barrel, sight, accents
  const bar = new T.Mesh(new T.CylinderGeometry(.012, .014, .26, 10), dark); bar.rotation.x = Math.PI / 2; bar.position.set(0, .05, -.49); g.add(bar);
  const mz = new T.Mesh(new T.CylinderGeometry(.02, .02, .05, 8), acc); mz.rotation.x = Math.PI / 2; mz.position.set(0, .05, -.63); g.add(mz);
  const sight = new T.Mesh(new T.BoxGeometry(.03, .04, .1), dark); sight.position.set(0, .125, -.02); g.add(sight);
  const lens = new T.Mesh(new T.CircleGeometry(.014, 16), new T.MeshBasicMaterial({ map: dotTex(), transparent: true })); lens.position.set(0, .13, .031); g.add(lens);
  const strip = new T.Mesh(new T.BoxGeometry(.054, .012, .34), acc); strip.position.set(0, .04, -.08); g.add(strip);
  g.userData.body = body; g.userData.acc = acc; g.userData.tex = tex;
  g.userData.muzzle = new T.Vector3(0, .05, -.7);
  const st = skin.style, gold = new T.MeshStandardMaterial({ color: skin.acc, metalness: .9, roughness: .25, emissive: skin.glow, emissiveIntensity: .15 });
  if (st === 'bronze') { // ring bands, flared stock and a bi-disc on the side
    [-.3, -.4, -.5].forEach(z => { const r = new T.Mesh(new T.TorusGeometry(.022, .007, 6, 16), gold); r.position.set(0, .05, z); g.add(r); });
    const disc = new T.Mesh(new T.TorusGeometry(.04, .016, 8, 24), gold); disc.position.set(.035, .03, .05); disc.rotation.y = Math.PI / 2; g.add(disc);
    const fl = new T.Mesh(new T.CylinderGeometry(.06, .035, .05, 4), body); fl.rotation.x = Math.PI / 2; fl.rotation.y = Math.PI / 4; fl.position.set(0, .03, .44); g.add(fl);
    const crest = new T.Mesh(new T.ConeGeometry(.02, .06, 4), gold); crest.position.set(0, .1, -.3); g.add(crest);
  }
  if (st === 'paper') { // folded crane wings on the handguard, faceted look
    body.flatShading = true; body.needsUpdate = true;
    [-1, 1].forEach(s => { const w = new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(s * .16, .06, .06), new T.Vector3(0, .02, -.2)]), new T.MeshStandardMaterial({ color: 0xf6f3ec, side: T.DoubleSide, flatShading: true })); w.geometry.computeVertexNormals(); w.position.set(s * .03, .05, -.15); g.add(w); });
    const neck = new T.Mesh(new T.ConeGeometry(.018, .14, 3), new T.MeshStandardMaterial({ color: 0xf6f3ec, flatShading: true })); neck.rotation.x = -Math.PI / 2.4; neck.position.set(0, .12, -.25); g.add(neck);
    const tip = new T.Mesh(new T.ConeGeometry(.012, .03, 3), acc); tip.rotation.x = -Math.PI / 2; tip.position.set(0, .155, -.32); g.add(tip);
  }
  if (st === 'storm') { // jagged fins and glowing coil rings
    [-1, 1].forEach(s => { const sh = new T.Shape(); [[0, 0], [.1, .02], [.05, .05], [.14, .09], [0, .06]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const fin = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: false }), acc); fin.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; fin.position.set(s * .03, -.02, -.1 + (s > 0 ? 0 : -.14)); g.add(fin); });
    [-.42, -.48, -.54].forEach(z => { const r = new T.Mesh(new T.TorusGeometry(.028, .006, 6, 18), acc); r.position.set(0, .05, z); g.add(r); });
  }
  if (st === 'butterfly') { // gold-rimmed jade wings either side
    [-1, 1].forEach(s => { [[.09, .06, .02, -.08], [.06, .045, -.03, .02]].forEach(([a, b, y, z]) => { const wg = new T.Mesh(new T.CircleGeometry(1, 24), new T.MeshStandardMaterial({ color: 0x7fe6c2, transparent: true, opacity: .75, side: T.DoubleSide, emissive: 0x2fae86, emissiveIntensity: .4 })); wg.scale.set(a, b, 1); wg.position.set(s * .04, .04 + y, z); wg.rotation.y = s * Math.PI / 2; wg.rotation.x = .4; g.add(wg); const rim = new T.Mesh(new T.TorusGeometry(1, .06, 4, 24), gold); rim.scale.set(a, b, 1); rim.position.copy(wg.position); rim.rotation.copy(wg.rotation); g.add(rim); }); });
  }
  return g;
}


// Original tactical knife, coloured by the skin line.
function buildKnife(skin) {
  const g = new T.Group();
  const tex = skin.tex ? (texCache[skin.tex] = texCache[skin.tex] || skinTex(skin.tex)) : null;
  const steel = new T.MeshStandardMaterial({ color: skin.metal ? 0xf0c860 : 0xdfe4ea, metalness: .55, roughness: .28, emissive: skin.glow, emissiveIntensity: .06 });
  const grip = new T.MeshStandardMaterial({ color: tex ? 0xffffff : skin.body, map: tex, roughness: .55, metalness: .2 });
  const acc = new T.MeshStandardMaterial({ color: skin.acc, emissive: skin.glow, emissiveIntensity: .8, roughness: .35 });
  // blade side profile (x forward), extruded thin with bevel for an edge
  const s = new T.Shape();
  const PROF = {
    bronze: [[0, -.02], [.05, -.045], [.2, -.03], [.25, 0], [.2, .03], [.05, .045], [0, .02]], // broad leaf blade like an ancient bronze dagger
    paper: [[0, -.02], [.09, -.03], [.18, -.012], [.29, 0], [.17, .02], [.1, .035], [0, .022]], // faceted folded blade
    storm: [[0, -.015], [.06, -.025], [.1, .005], [.15, -.02], [.2, .01], [.28, -.005], [.22, .025], [.16, .005], [.11, .03], [.05, .012], [0, .02]], // zig-zag bolt
    butterfly: [[0, -.012], [.18, -.014], [.24, 0], [.2, .012], [.1, .02], [0, .016]]
  };
  (PROF[skin.style] || [[0, -.018], [.2, -.022], [.27, 0], [.24, .012], [.16, .028], [0, .03], [0, -.018]]).forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const bg = new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: true, bevelThickness: .003, bevelSize: .004, bevelSegments: 2 });
  bg.translate(0, 0, -.002); bg.rotateY(Math.PI / 2);
  const blade = new T.Mesh(bg, steel); blade.position.z = -.05; g.add(blade);
  const fuller = new T.Mesh(new T.BoxGeometry(.008, .006, .16), acc); fuller.position.set(0, .012, -.14); g.add(fuller);
  const guard = new T.Mesh(new T.BoxGeometry(.03, .085, .018), acc); guard.position.set(0, .005, -.045); g.add(guard);
  const handle = new T.Mesh(new T.CylinderGeometry(.017, .019, .12, 12), grip); handle.rotation.x = Math.PI / 2; handle.position.set(0, .003, .02); g.add(handle);
  for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.TorusGeometry(.019, .003, 6, 14), acc); r.position.set(0, .003, -.02 + i * .028); g.add(r); }
  const pommel = new T.Mesh(new T.SphereGeometry(.022, 12, 8), steel); pommel.position.set(0, .003, .085); g.add(pommel);
  const st = skin.style;
  if (st === 'bronze') { steel.color.set(0x5aa48c); steel.metalness = .85; steel.roughness = .4; guard.scale.set(1.3, 1.4, 1); const ring = new T.Mesh(new T.TorusGeometry(.03, .008, 6, 18), acc); ring.position.set(0, .003, .11); ring.rotation.y = Math.PI / 2; g.add(ring); }
  if (st === 'paper') { steel.color.set(0xf6f3ec); steel.metalness = 0; steel.roughness = .9; steel.flatShading = true; const tip = new T.Mesh(new T.ConeGeometry(.012, .04, 3), acc); tip.rotation.x = -Math.PI / 2; tip.position.set(0, .002, -.33); g.add(tip); }
  if (st === 'storm') { steel.color.set(0x8af4ff); steel.emissive.set(0x1ab8ff); steel.emissiveIntensity = .9; steel.metalness = .2; }
  if (st === 'butterfly') { steel.color.set(0x7fe6c2); steel.transparent = true; steel.opacity = .85; steel.emissive.set(0x2fae86); steel.emissiveIntensity = .35; steel.metalness = .1; steel.roughness = .1;
    [-1, 1].forEach(sd => { const h = new T.Mesh(new T.BoxGeometry(.012, .03, .13), acc); h.position.set(sd * .022, .003, .02); g.add(h); }); handle.visible = false; }
  return g;
}

/* ================= CLOSE COMBAT ================= */
// hud: on the ammo counter; btn: on the phone's button; c, d: colours of its chip; the shapes are in melee/, the moves in moves.js
const MELEES = [
  { id: 'dao', name: 'Theo Súng', kind: 'Dao', hud: 'DAO', btn: 'Dao', c: 0x2a2e35, d: 0x2de1c2, desc: 'Mỗi dòng súng đi với một loại vũ khí khác nhau, mỗi món một điệu múa.', isNew: true },
  { id: 'buom', name: 'Điệp Ảnh', kind: 'Dao bướm', hud: 'DAO BƯỚM', btn: 'Dao', c: 0x5a4bd0, d: 0x8fd8ff, desc: 'Lật cán liên hoàn, xoay quanh ngón tay, tung lên cho xòe cánh rồi bắt lại giữa đàn bướm sáng.' },
  { id: 'trao', name: 'Hổ Trảo', kind: 'Dao cầm ngược', hud: 'HỔ TRẢO', btn: 'Dao', c: 0xc8741c, d: 0xffd27a, desc: 'Vuốt hổ xoay tít trên ngón trỏ, tung sang tay trái rồi trả về, chém ba vệt móng rực lửa.' },
  { id: 'gay', name: 'Kim Cô', kind: 'Gậy', hud: 'GẬY', btn: 'Gậy', c: 0x15161b, d: 0xffcc52, desc: 'Từ cây kim hóa thành gậy, múa vòng tròn quanh người, dựng xuống đất nổ một vòng sáng vàng.' },
  { id: 'quat', name: 'Mặc Vân', kind: 'Quạt sắt', hud: 'QUẠT', btn: 'Quạt', c: 0x2b2830, d: 0xd8b46a, desc: 'Xòe quạt văng mực và cánh hoa, một mặt là thơ, một mặt là tranh thủy mặc, tung xoay rồi bắt lại.' },
  { id: 'riu', name: 'Khai Sơn', kind: 'Rìu', hud: 'RÌU', btn: 'Rìu', c: 0x8a2a1c, d: 0xffa24a, desc: 'Tung rìu xoay hai vòng, lăn cán trong tay rồi bổ hai tay xuống, đất nổ lửa.' },
  { id: 'kiem', name: 'Thanh Phong', kind: 'Kiếm', hud: 'KIẾM', btn: 'Kiếm', c: 0x2f6fb8, d: 0xa8fff0, desc: 'Hai ngón tay vuốt sáng dòng chữ trên lưỡi kiếm, kiếm rời tay bay lượn một vòng rồi tự trở về.' },
  { id: 'con', name: 'Song Long', kind: 'Côn nhị khúc', hud: 'CÔN', btn: 'Côn', c: 0x5a1020, d: 0xffb35a, desc: 'Quay côn quanh người, qua đầu, rồi hai tay giật căng dây xích tóe lửa.' },
  { id: 'vong', name: 'Na Tra', kind: 'Phong hỏa luân', hud: 'LUÂN', btn: 'Luân', c: 0xd06018, d: 0x35d8c8, desc: 'Hai vòng lửa và gió, xoay cùng lúc, tung chéo cho nhau rồi hợp lại nổ tung lửa gió.' },
];
/* the close-combat weapon that belongs to each rifle line (v15): "Theo Súng" puts the one of the chosen rifle in the hand. Every line has another kind of weapon and a dance of its own (sets.js) */
const SETS = Object.fromEntries([
  ['std', 'Dao Đột Kích', 'Dao găm', 'DAO GĂM', 'Dao', 'Đảo Cán', 'Dao găm lưng cưa, một vệt sáng chạy dọc lưỡi. Đảo cán, xoay trong lòng bàn tay, tung lên rồi bắt lại.'],
  ['long', 'Hỏa Long Đao', 'Đại đao', 'ĐẠI ĐAO', 'Đao', 'Rồng Cuộn', 'Đầu rồng ngậm lưỡi đao. Múa thành vòng lửa, hai tay bổ xuống đất, rồi rồng phun lửa.'],
  ['loi', 'Lôi Vân Chùy', 'Búa sấm', 'BÚA SẤM', 'Búa', 'Thiên Lôi', 'Cả cơn giông nhốt trong đầu búa. Tung lên trời gọi sét, bắt lại rồi nện xuống đất.'],
  ['ngoc', 'Băng Ngọc Kiếm', 'Kiếm băng', 'KIẾM BĂNG', 'Kiếm', 'Băng Xoay', 'Kiếm mọc ra từ băng. Cắm xuống là băng trồi lên, kiếm tự xoay giữa tuyết rơi.'],
  ['tinh', 'Tinh Hoàn', 'Song hoàn', 'SONG HOÀN', 'Hoàn', 'Vô Trọng Lực', 'Mỗi vòng là một thiên hà nhỏ. Buông tay ra, hai vòng tự bay quanh nhau.'],
  ['kim', 'Phượng Trảo', 'Vuốt phượng', 'PHƯỢNG TRẢO', 'Vuốt', 'Phượng Vũ', 'Mỏ phượng hoàng hóa thành vuốt vàng. Ném bay một vòng, về đến tay thì đôi cánh phượng mở ra.'],
  ['hac', 'Hạc Vũ Phiến', 'Quạt giấy', 'QUẠT GIẤY', 'Quạt', 'Gấp Hạc', 'Quạt vẽ sếu bay trước mặt trời, mặt sau là 一鹤冲天. Xòe ra là đàn hạc giấy bay lên.'],
  ['diep', 'Hồ Điệp Đao', 'Dao bướm ngọc', 'DAO BƯỚM', 'Dao', 'Điệp Vũ', 'Mỗi cán dao mang một chiếc cánh ngọc. Tung lên, dao vỗ cánh bay giữa đàn bướm.'],
  ['dong', 'Thanh Đồng Phủ', 'Rìu đồng', 'RÌU ĐỒNG', 'Rìu', 'Lễ Đồng', 'Rìu tế lễ mặt thú, chuông nhỏ treo cuối cán. Mỗi nhịp múa là một tiếng chuông.'],
  ['muc', 'Bút Thần', 'Bút lông', 'BÚT THẦN', 'Bút', 'Vung Bút', 'Cây bút lớn khắc 一气呵成. Viết chữ 文 vào không khí rồi đóng dấu son.'],
  ['neon', 'Côn Nghê Hồng', 'Côn neon', 'CÔN NEON', 'Côn', 'Nhiễu Sóng', 'Côn thủy tinh đựng ánh đèn, có chữ 霓虹. Quay thành vòng sáng, giật dây là nhiễu cả màn hình.'],
].map(([id, name, kind, hud, btn, dance, desc]) => [id, { id: 's-' + id, line: id, name, kind, hud, btn, dance, desc, d: parseInt(SKINS.find(k => k.id === id).banner.slice(1), 16) }]));
const RIFLES = {"std": "Thay băng đạn, kéo khóa nòng gọn gàng. Kết liễu: ba vòng khóa mục tiêu rồi cột sáng giáng xuống.", "long": "Rồng nuốt cầu lửa để nạp đạn. Kết liễu: hỏa long cuộn quanh rồi lao xuống.", "loi": "Bắt tia sét vào lòng bàn tay rồi ép vào súng. Kết liễu: lồng sét và thiên lôi.", "ngoc": "Băng mọc thành băng đạn ngay trên tay. Kết liễu: khối băng khổng lồ vỡ vụn.", "tinh": "Một thiên hà nhỏ trên tay biến thành đạn. Kết liễu: hố đen nuốt chửng.", "kim": "Búng đồng tiền vàng hóa thành băng đạn. Kết liễu: phượng hoàng sà xuống.", "hac": "Gấp tờ giấy bốn lần thành băng đạn. Kết liễu: hạc giấy khổng lồ và sao giấy.", "diep": "Hoa sen nở ra kén ngọc làm băng đạn. Kết liễu: bướm ngọc khổng lồ phá kén.", "dong": "Trống đồng làm băng đạn, quay tay cho bốn chữ sáng lên. Kết liễu: chuông lớn úp xuống rồi vỡ tung.", "muc": "Vẽ một vòng mực, mực tụ thành thỏi. Kết liễu: bút khổng lồ viết chữ 永, ấn đỏ giáng xuống.", "neon": "In băng đạn bằng ánh sáng. Kết liễu: phố đêm và chuyến tàu cuối 末班车."}; // what is special about the rifle of each skin line: reload and finisher
return { AGENTS, MAPS, SKINS, MELEES, SETS, RIFLES, buildAgent, animAgent, buildGun, buildKnife };
})();
