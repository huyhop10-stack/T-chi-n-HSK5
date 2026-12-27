// Online play for two devices. Every device keeps one state object (`mine`); one-off moments travel as a numbered list inside it.
// Two roads carry that object at once, and the newest copy wins:
//   room: the claude.ai live room (fast, but it does not always connect two devices of one account)
//   db:   the account's own private documents data/users/<id>/net/peers/<device> (slower, works between devices of one account)
// The app version (tools/app) runs outside claude.ai: there LINK (link.js) plays the part of the live room and there is no database
{
const listeners = new Set(), fire = () => listeners.forEach(f => f());
const cid = Math.random().toString(36).slice(2, 12), born = performance.now();
const Net = window.Net = { v: 24, status: 'wait', err: '', dberr: '', lobby: null, room: false, code: '', host: false, rtt: 0, ev: [0, 0, 0, 0], onStatus: f => { listeners.add(f); f(); } };
const say = () => { const s = Net.roomOk || Net.dbOk ? 'on' : Net.roomOk === false && Net.dbOk === false ? 'off' : 'wait'; if (s !== Net.status) { Net.status = s; fire(); } };
const code = e => (e && e.code) || 'error', now = () => performance.now();
let mine = { cid, n: 'Người chơi' }, first = null;
/* everyone we heard of: cid -> newest state, when it last changed here, and when each road last brought news */
const seen = new Map();
function hear(p, road) {
  if (!p || typeof p.cid !== 'string' || p.cid === cid) return false; const o = seen.get(p.cid) || { k: -1, at: -1e9, room: -1e9, db: -1e9, gap: 100 }, k = +p.k || 0, t = now();
  if (!seen.has(p.cid) && road === 'db' && Math.abs(Date.now() - (+p.t || 0)) > 15000) { seen.set(p.cid, Object.assign(o, { k, p })); return false; } // left over from an earlier visit until it moves
  const news = k > o.k; if (news) { if (o.at > 0) o.gap += (Math.min(1000, t - o.at) - o.gap) * .1; o.k = k; o.p = p; o.at = t; }
  if (k !== o['k' + road]) { o['k' + road] = k; o[road] = t; } seen.set(p.cid, o); return news;
}
const live = ms => [...seen.values()].filter(o => o.p && !o.p.gone && now() - o.at < ms);

/* ---- road 1: live room ---- */
function devRoom(name) { // same-browser stand-in, only when opened from localhost for testing
  const ch = new BroadcastChannel('hsk5-' + name), m = new Map(); let me = {}; const post = () => ch.postMessage({ id: cid, p: me }); setInterval(post, 400);
  ch.onmessage = e => { if (!m.has(e.data.id)) setTimeout(post); m.set(e.data.id, { sameTab: false, kind: 'viewer', presence: e.data.p }); };
  return { presence: async p => { me = JSON.parse(JSON.stringify({ ...me, ...p })); for (const k in me) if (me[k] === null) delete me[k]; post(); }, connected: () => true, peers: () => [...m.values()] };
}
let roomKeys = {};
function roomSend() {
  if (!Net.roomOk) return; const p = {}; for (const k in roomKeys) if (!(k in mine)) p[k] = null; roomKeys = Object.assign({}, mine); Object.assign(p, mine);
  Net.lobby.presence(p).catch(e => { Net.err = code(e); });
}
setTimeout(async () => {
  try { if (window.LINK) Net.lobby = LINK.room(); else if (window.claude && claude.use) Net.lobby = await claude.use('room'); else if (/^(localhost|127\.)/.test(location.hostname)) Net.lobby = devRoom('lobby'); } catch (e) { Net.err = code(e); }
  const L = Net.lobby, dead = e => { Net.err = code(e); Net.roomOk = false; say(); };
  if (!L) return dead({ code: 'null' });
  if (L.onPeers) L.onPeers(() => {}, dead);
  const on = c => { if (Net.roomOk !== false) { Net.roomOk = c ? true : null; say(); if (c) roomSend(); } };
  if (L.onConnection) L.onConnection(on, dead); else on(true);
});
/* ---- road 2: the account's private documents ---- */
let doc = null, box = null, streamAt = -1e9, lane = [], width = 3, calmAt = 0, last = '', lastAt = 0, pause = 0; const logq = []; Net.log = o => { if (logq.length < 3) logq.push(o); };
/* small things the account keeps for both devices (v20): data/users/<id>/net/keep/<name> = { t: when, v: what }. The Claude app often gives the page an empty store when it is opened again, so what has to last goes here too. */
const kept = { f: null, q: new Map(), got: null, put: null };
Net.keep = (name, v, t) => { kept.q.set(name, { t, v }); if (kept.put) kept.put(name); };
Net.onKept = f => { kept.f = f; if (kept.got) f(kept.got); }; // f(Map of name -> { t, v })
setTimeout(async () => {
  const fail = e => { Net.dberr = code(e); Net.dbOk = false; say(); };
  try {
    if (!(window.claude && claude.use)) return fail({ code: 'null' });
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return fail({ code: 'null' });
    const id = await user.id(); if (!id) return fail({ code: 'no-id' });
    const col = db.collection('data/users/' + id + '/net/peers'); let sweptAt = -1e9;
    col.onSnapshot(s => {
      Net.ev[1]++; // ev: writes, news that came in (for the black box)
      // Every page leaves up to three documents behind (an iPhone gives a closing page no time to tidy up), and every piece of news brings all of them again: what has not moved for five minutes goes, looked at every two minutes
      const real = !s.metadata.fromCache, sweep = real && now() - sweptAt > 120000; if (sweep) sweptAt = now();
      for (const d of s.docs) { const p = d.data(); if (p.cid === cid) continue; if (hear(p, 'db')) streamAt = now(); if (sweep && Date.now() - (+p.t || 0) > 300e3) { const o = seen.get(p.cid); if (!o || now() - o.at > 60000) col.doc(d.id).delete().catch(() => {}); } }
      const ids = new Set(s.docs.map(d => d.id)); if (real) { for (const [k, o] of seen) if (o.db > 0 && now() - o.room > 3000 && !ids.has(k)) seen.delete(k); }
      if (real && Net.dbOk !== true) { Net.dbOk = true; say(); }
    }, fail);
    box = col; doc = col.doc(cid); lane = [doc, col.doc(cid + '-1'), col.doc(cid + '-2')].map(d => ({ d, busy: false, used: false }));
    const keep = db.collection('data/users/' + id + '/net/keep');
    kept.put = (name, k = 0) => { const o = kept.q.get(name); if (o) keep.doc(name).set(o).then(() => { if (kept.q.get(name) === o) kept.q.delete(name); }, () => { if (k < 8) setTimeout(kept.put, 700 + 900 * k, name, k + 1); }); };
    keep.onSnapshot(s => { if (s.metadata && s.metadata.fromCache) return; kept.got = new Map(s.docs.map(d => [d.id, d.data()])); if (kept.f) kept.f(kept.got); }, () => {}); for (const n of kept.q.keys()) kept.put(n);
    // the black box (game.js, BBOX): what a page that died was doing, how the fingers did in a match; kept for three days
    const logs = db.collection('data/users/' + id + '/net/log'), put = (o, k = 0) => { const { id: i, ...d } = o; logs.doc(cid + '-' + i).set(d).catch(() => { if (k < 5) setTimeout(put, 1500 + k * 1500, o, k + 1); }); }; Net.log = o => put(o); logq.splice(0).forEach(o => put(o));
    if (logs.onSnapshot) { let off = null, end = false; const old = 2592e5, stop = () => { end = true; if (off) off(); }; off = logs.onSnapshot(s => { if (end || s.metadata && s.metadata.fromCache) return; stop(); for (const d of s.docs) if (Date.now() - (+(d.data() || {}).t || 0) > old) logs.doc(d.id).delete().catch(() => {}); }, () => {}); if (end && off) off(); }
  } catch (e) { fail(e); }
});
// The database takes one write at a time for a document, and a write takes a third of a second on the user's phones: with one document the partner got three pictures of us a second.
// So in a match the state goes round three documents (v22), nine a second; whoever listens takes the newest (hear). Should the database complain, there are fewer again for half a minute.
// Fast only during a match, and only when the live room is not already reaching the partner.
setInterval(() => {
  if (!doc || Net.dbOk === false) return; const t = now(), fast = Net.playing && !live(5000).some(o => o.p.rm === Net.code && t - o.room < 1500); if (width < 3 && t - calmAt > 30000) { width++; calmAt = t; }
  const n = fast ? width : 1, L = lane.slice(0, n).find(x => !x.busy); if (!L || !fast && lane.some(x => x.busy)) return; const gap = Math.max(fast ? Math.max(90, (Net.rtt || 0) / n * .92) : 700, pause); if (t - lastAt < gap) return;
  const { k, t: _, ...rest } = mine, body = JSON.stringify(rest), changed = body !== last; if (!changed && t - lastAt < (Net.room ? 1500 : 5000)) return;
  L.busy = L.used = true; lastAt = t; last = body; Net.ev[0]++;
  L.d.set(Object.assign({}, mine, { t: Date.now() })).then(() => { const d = now() - t; Net.rtt = Math.round(Net.rtt ? Net.rtt * .7 + d * .3 : d); pause = pause > 60 ? pause * .9 : 0; Net.dberr = ''; }, e => { Net.dberr = code(e); Net.ev[2]++; pause = Math.min(3000, Math.max(200, pause * 2)); last = ''; if (width > 1) { width--; calmAt = now(); } if (/revoked|not_granted|disabled|removed|invalid_argument/.test(Net.dberr)) { Net.dbOk = false; say(); } }).then(() => { L.busy = false; });
}, 30);
// Now and then the stream of the database breaks. Then it brings the news only every half minute, without a word (its documentation says so; the black box of 2026-12-26 shows 45 and 48 seconds of silence on one phone:
// a round could not begin, and the players loaded the page again). So whoever falls silent is asked for by hand (v22): three times a second in a match, until the stream brings something newer by itself; in the lobby everybody, every four seconds.
let asks = 0, turn = 0, askedAt = -1e9, vain = 0;
setInterval(() => {
  if (!box || Net.dbOk !== true || document.hidden || asks > 1) return; const t = now(), o = Net.room ? [...seen.values()].filter(o => o.p && o.p.rm === Net.code && !o.p.gone && t - o.at < 95000 && t - o.room > 1500).sort((a, b) => b.at - a.at)[0] : null, done = () => { asks--; };
  if (o) {
    if (t - Math.max(streamAt, o.first || 0) < (Net.playing ? 1700 : 3500) || t - askedAt < (vain > 6 ? 1000 : 300)) return; const i = o.p.v >= 22 ? turn++ % 3 : 0; asks++; askedAt = t;
    box.doc(o.p.cid + (i ? '-' + i : '')).get().then(d => { if (d.exists && hear(d.data(), 'db')) { vain = 0; Net.ev[3]++; } else vain++; }, () => { vain++; }).then(done); return;
  }
  if (t - askedAt < 4000 || t - streamAt < 4000) return; asks++; askedAt = t; box.get().then(q => { for (const d of q.docs) if (d.id !== cid && hear(d.data(), 'db')) Net.ev[3]++; }, () => {}).then(done);
}, 100);
addEventListener('pagehide', () => { for (const L of lane) if (L.used || L.d === doc) L.d.delete().catch(() => {}); });
addEventListener('pageshow', () => { last = ''; });

/* ---- what the game uses ---- */
let hb = 0;
setInterval(() => { if (Net.lobby && Net.lobby.peers) for (const p of Net.lobby.peers()) if (!p.sameTab && p.kind !== 'agent') hear(p.presence, 'room'); if (now() - hb > 1000 && !Net.playing) { hb = now(); mine.k = Math.round(born + now() - born); roomSend(); } }, 25);
Net.others = () => Net.room ? live(30000).filter(o => o.p.on && o.p.rm === Net.code).map(o => ({ peer: o.p.cid, presence: o.p, idle: now() - o.at, gap: o.gap })).sort((a, b) => a.idle - b.idle) : [];
Net.myPeer = () => cid;
Net.inRoom = rm => live(6000).filter(o => o.p.on && o.p.rm === rm && !o.p.bye).map(o => o.p); // who is in a room we have not entered (again) yet
const nm = p => String(p.n || 'Người chơi').slice(0, 16), room = p => /^[A-Z0-9]{4}$/.test(p.open || '') ? p.open : '';
Net.here = () => [{ me: true, name: nm(mine), room: room(mine), full: !!mine.full }, ...live(12000).map(o => ({ me: false, name: nm(o.p), room: room(o.p), full: !!o.p.full }))];
Net.advertise = (open, name, full) => { mine.n = Net.name = name || Net.name || 'Người chơi'; if (open) mine.open = open; else delete mine.open; if (full) mine.full = 1; else delete mine.full; };
Net.set = p => { if (!Net.room) return; Object.assign(mine, p, { rm: Net.code }); for (const k in mine) if (mine[k] == null) delete mine[k]; roomSend(); };
Net.enter = async (c, host, f) => {
  Net.leave(); if (Net.status !== 'on') throw new Error('Chưa kết nối online. Tải lại trang rồi thử lại.');
  Net.room = true; Net.code = c; Net.host = host; Net.set(Object.assign({}, f, { on: 1, host: host ? 1 : 0 }));
};
Net.leave = async () => { if (!Net.room) return; Net.room = Net.host = Net.playing = false; Net.code = ''; mine = { cid, n: mine.n, k: mine.k }; roomSend(); };
Net.info = () => { if (window.LINK) return 'v' + Net.v + ' · ' + LINK.info(); const l = live(12000), t = now(), y = v => v === true ? 'có' : v === false ? 'không' : 'chờ'; return 'v' + Net.v + ' · trực tiếp: ' + y(Net.roomOk) + (Net.err ? ' ' + Net.err : '') + ' (' + l.filter(o => t - o.room < 12000).length + ') · kho: ' + y(Net.dbOk) + (Net.dberr ? ' ' + Net.dberr : '') + ' (' + l.filter(o => t - o.db < 12000).length + ')' + (Net.rtt ? ' · ' + Net.rtt + ' ms' : ''); };
}
