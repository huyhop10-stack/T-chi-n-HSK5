/* Online play for the app version of the game (v21), where there is no claude.ai behind the page.
   Two devices that know the same pair code find each other through public message servers (MQTT over WebSocket, several at once, whichever answer) and then try to talk directly (WebRTC). While that does not work
   the messages go on through the servers: slower, but it works in every network. Everything is encrypted with a key made from the pair code and the meeting place is a hash of it, so the servers see neither names nor what is played.
   LINK.room() behaves like the live room of claude.ai (net.js, road 1): presence(state), peers(), connected(), onConnection(f). */
window.LINK = (() => {
'use strict';
const HOME = /^(localhost|127\.)/.test(location.hostname), Q = new URLSearchParams(location.search), AB = 'ACDEFGHJKLMNPQRTUVWXY3479', LEN = 8, STORE = 'hsk5fps-pair';
const SERVERS = HOME && Q.get('mq') ? Q.get('mq').split(',') : HOME ? [] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const ICE = HOME ? [] : [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }], DIRECT = !!window.RTCPeerConnection && !(HOME && Q.get('rtc') === '0');
const now = () => performance.now(), enc = new TextEncoder(), dec = new TextDecoder(), dice = n => { const u = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of u) s += AB[x % AB.length]; return s; };
const id = dice(12), join = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };

/* ---- the pair code: from the link the other one sent (?doi=...), from the store, or a new one ---- */
const clean = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), good = c => c.length === LEN && [...c].every(x => AB.includes(x));
let code = '', fresh = false;
{ const u = clean(Q.get('doi')); let kept = ''; try { kept = clean(localStorage.getItem(STORE)); } catch (e) {} code = good(u) ? u : good(kept) ? kept : ''; if (!code) { code = dice(LEN); fresh = true; } try { localStorage.setItem(STORE, code); } catch (e) {} }
let K = null; // { key, topic } made from the code
async function make(c) {
  const base = await crypto.subtle.importKey('raw', enc.encode('tu-chien-hsk5/' + c), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('tu-chien-hsk5-link-1'), iterations: 120000, hash: 'SHA-256' }, base, 384));
  return { key: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic: 'tc5/' + [...b.slice(32)].map(x => x.toString(16).padStart(2, '0')).join('') };
}
async function seal(text) { const k = K, iv = crypto.getRandomValues(new Uint8Array(12)); return join(iv, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, enc.encode(text)))); }
async function unseal(b) { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, K.key, b.slice(12)))); }

/* ---- a message server: just enough of MQTT 3.1.1 (connect, subscribe, publish without receipt, ping) ---- */
const str = s => { const b = enc.encode(s); return join(Uint8Array.of(b.length >> 8, b.length & 255), b); };
const packet = (type, body) => { const L = []; let n = body.length; do { let x = n & 127; n >>= 7; if (n) x |= 128; L.push(x); } while (n); return join(Uint8Array.of(type, ...L), body); };
const cut = b => { let n = 0, k = 1, m = 1; for (;; k++) { if (k >= b.length) return null; n += (b[k] & 127) * m; m *= 128; if (!(b[k] & 128)) break; if (k > 4) return { type: 0, bad: true }; } k++; return b.length < k + n ? null : { type: b[0], body: b.subarray(k, k + n), rest: b.slice(k + n) }; };
function server(url) {
  const s = { url, up: false, rtt: 0, last: 0, ws: null, wait: 900, dead: false, timer: 0 };
  const later = () => { if (s.dead) return; clearTimeout(s.timer); s.timer = setTimeout(open, s.wait * (.8 + Math.random() * .4)); s.wait = Math.min(30000, s.wait * 1.8); };
  function open() {
    if (s.dead || !K || s.ws) return; let ws, buf = new Uint8Array(0), ping = 0; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return later(); } s.ws = ws; ws.binaryType = 'arraybuffer'; const guard = setTimeout(() => ws.close(), 9000);
    const end = () => { clearTimeout(guard); clearInterval(ping); if (s.ws !== ws) return; s.ws = null; const was = s.up; s.up = false; if (was) change(); later(); };
    const take = p => {
      const t = p.type >> 4; s.last = now();
      if (t === 2) { if (p.body[1]) return ws.close(); ws.send(packet(0x82, join(Uint8Array.of(0, 1), join(str(K.topic + '/+'), Uint8Array.of(0))))); } // connected: listen to the meeting place
      else if (t === 9) { clearTimeout(guard); if (p.body[2] === 128) return ws.close(); s.up = true; s.wait = 900; ping = setInterval(() => { if (now() - s.last > 50000) return ws.close(); try { ws.send(Uint8Array.of(0xC0, 0)); } catch (e) {} }, 18000); change(); sentAt = -1e9; flush(); }
      else if (t === 3) { const n = p.body[0] << 8 | p.body[1]; arrive(p.body.slice(2 + n + (p.type & 6 ? 2 : 0)), s); }
    };
    ws.onopen = () => ws.send(packet(0x10, join(join(str('MQTT'), Uint8Array.of(4, 2, 0, 40)), str('tc' + dice(18)))));
    ws.onmessage = e => { if (s.ws !== ws) return; buf = join(buf, new Uint8Array(e.data)); for (let p; (p = cut(buf));) { if (p.bad) return ws.close(); buf = p.rest; take(p); } }; ws.onclose = ws.onerror = end;
  }
  s.send = b => { if (!s.up || s.ws.readyState !== 1 || s.ws.bufferedAmount > 60000) return false; s.ws.send(packet(0x30, join(str(K.topic + '/' + id), b))); return true; };
  s.kick = () => { if (s.dead) return; if (!s.ws) { clearTimeout(s.timer); s.wait = 700; open(); } else if (s.up) { const at = s.last, ws = s.ws; try { ws.send(Uint8Array.of(0xC0, 0)); } catch (e) {} setTimeout(() => { if (s.ws === ws && s.last === at) { ws.onclose = ws.onerror = null; ws.close(); s.ws = null; s.up = false; change(); s.wait = 500; open(); } }, 2500); } }; // the phone was asleep: is the line still alive?
  s.stop = () => { s.dead = true; clearTimeout(s.timer); if (s.ws) { const w = s.ws; s.ws = null; s.up = false; try { w.close(); } catch (e) {} } }; s.open = open; return s;
}
let servers = [];
async function arrive(b, s) { let m; try { m = await unseal(b); } catch (e) { return; } if (m.i === id) { const t = sent.get(m.n); if (t) s.rtt = s.rtt ? s.rtt * .7 + (now() - t) * .3 : now() - t; return; } got(m, s); } // our own echo tells how fast a server is

/* ---- the others ---- */
const all = new Map(), sent = new Map(), watch = new Set(); let me = {}, seq = 0, sentAt = -1e9, timer = 0, byeBytes = null;
const up = () => servers.some(s => s.up) || [...all.values()].some(o => o.open), change = () => watch.forEach(f => f(up())), alive = o => now() - o.at < 20000;
function got(m, s) {
  if (!m || typeof m.i !== 'string' || m.i === id) return; if (m.t === 'b') return drop(m.i); let o = all.get(m.i); if (!o) { all.set(m.i, o = { id: m.i, n: -1, p: null, at: 0, via: new Map(), pc: null, dc: null, open: false, a: 0, tryAt: -1e9, fails: 0, ice: [], last: 0, ms: 0 }); sentAt = -1e9; setTimeout(flush, 30); }
  o.at = now(); if (s) o.via.set(s, now()); if (m.t === 's') { if (m.n > o.n) { o.n = m.n; o.p = m.p; } if (!o.pc && !o.open) dial(o).catch(() => hang(o)); } else if (m.t === 'p') { try { o.dc.send(JSON.stringify({ i: id, t: 'q', x: m.x })); } catch (e) {} } else if (m.t === 'q') o.ms = o.ms ? o.ms * .7 + (now() - m.x) * .3 : now() - m.x; else if (m.to === id) signal(o, m).catch(() => hang(o));
}
function drop(i) { const o = all.get(i); if (!o) return; hang(o); all.delete(i); change(); }
const tell = async m => { const b = await seal(JSON.stringify(Object.assign({ i: id }, m))); for (const s of servers) s.send(b); };

/* ---- talking directly ---- */
function hang(o) { const pc = o.pc; o.open = false; o.pc = o.dc = null; clearTimeout(o.guard); if (pc) { pc.onicecandidate = pc.onconnectionstatechange = pc.ondatachannel = null; try { pc.close(); } catch (e) {} } }
function fresh1(o) { hang(o); const pc = o.pc = new RTCPeerConnection({ iceServers: ICE }); pc.onicecandidate = e => { if (e.candidate && o.pc === pc) tell({ t: 'c', to: o.id, a: o.a, d: e.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => { if (o.pc === pc && /failed|closed/.test(pc.connectionState)) { const was = o.open; hang(o); o.fails++; if (was) { o.fails = 0; o.tryAt = -1e9; sentAt = -1e9; change(); flush(); } } }; o.guard = setTimeout(() => { if (o.pc === pc && !o.open) { hang(o); o.fails++; } }, 16000); return pc; }
function bind(o, dc) { o.dc = dc; dc.onopen = () => { if (o.dc !== dc) return; o.open = true; o.fails = 0; o.ms = 0; o.heard = now(); clearTimeout(o.guard); change(); flush(); }; dc.onclose = () => { if (o.dc === dc) { hang(o); o.tryAt = -1e9; sentAt = -1e9; change(); flush(); } }; dc.onmessage = e => { o.heard = now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.i === o.id) got(m); }; }
async function dial(o) { // the one with the smaller id calls, the other one waits
  if (!DIRECT || id > o.id || now() - o.tryAt < Math.min(60000, 2500 + o.fails * 9000)) return; o.tryAt = now(); o.a = Math.floor(Math.random() * 1e9); const pc = fresh1(o), a = o.a; bind(o, pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); if (o.pc === pc) tell({ t: 'o', to: o.id, a, d: pc.localDescription.sdp });
}
async function signal(o, m) {
  if (!DIRECT) return;
  if (m.t === 'o') { if (m.a === o.last) return; /* every call comes once from each server */ o.last = o.a = m.a; const pc = fresh1(o); pc.ondatachannel = e => bind(o, e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: m.d }); way(o, pc); await pc.setLocalDescription(await pc.createAnswer()); if (o.pc !== pc) return; tell({ t: 'a', to: o.id, a: m.a, d: pc.localDescription.sdp }); return; }
  if (m.t === 'c') { o.ice.push(m); if (o.ice.length > 60) o.ice.shift(); if (o.pc && o.pc.remoteDescription) way(o, o.pc); return; } // the ways to reach the other one; they may come before the call itself
  if (!o.pc || m.a !== o.a) return;
  if (m.t === 'a') { if (o.pc.signalingState !== 'have-local-offer') return; const pc = o.pc; await pc.setRemoteDescription({ type: 'answer', sdp: m.d }); way(o, pc); }
}
function way(o, pc) { o.ice = o.ice.filter(m => { if (m.a !== o.a) return true; pc.addIceCandidate(m.d).catch(() => {}); return false; }); }

/* ---- sending: directly as often as the game speaks; through the servers only as much as is needed ---- */
async function flush() {
  clearTimeout(timer); timer = 0; if (!K || !Object.keys(me).length) return; const t = now(), L = [...all.values()].filter(alive), n = ++seq, text = JSON.stringify({ i: id, n, t: 's', p: me }); let far = !L.length; for (const o of L) { let ok = false; if (o.open) try { if (o.dc.bufferedAmount < 24000) o.dc.send(text); ok = true; } catch (e) {} if (!ok) far = true; }
  const play = !!(window.Net && Net.playing), gap = !far || !L.length ? 3000 : play ? 105 : 950; // nobody there yet: a sign of life now and then is enough, a newcomer is answered at once (got)
  if (t - sentAt < gap - 4) { if (far) timer = setTimeout(flush, gap - (t - sentAt)); return; } sentAt = t; const S = servers.filter(s => s.up); if (!S.length) return; sent.set(n, t); if (sent.size > 60) sent.delete(sent.keys().next().value); const b = await seal(text);
  if (!play || !far) { for (const s of S) s.send(b); return; } // in a match: the two quickest servers on which the other one is heard
  const o = L.find(o => !o.open), hot = S.filter(s => o && now() - (o.via.get(s) || -1e9) < 7000), P = (hot.length ? hot : S).sort((x, y) => (x.rtt || 900) - (y.rtt || 900)); for (const s of P.slice(0, 2)) s.send(b);
}
setInterval(() => { if (!K) return; const t = now(); for (const o of [...all.values()]) { if (t - o.at > 45000) { drop(o.id); continue; } if (o.open) { try { o.dc.send(JSON.stringify({ i: id, t: 'p', x: t })); } catch (e) {} if (t - o.heard > 6000) { hang(o); o.tryAt = -1e9; sentAt = -1e9; change(); flush(); } } else if (!o.pc && alive(o)) dial(o).catch(() => hang(o)); } if (t - sentAt > 1400 && all.size && Object.keys(me).length && !document.hidden) flush(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { servers.forEach(s => s.kick()); sentAt = -1e9; flush(); } }); addEventListener('online', () => servers.forEach(s => s.kick()));
addEventListener('pagehide', () => { for (const o of all.values()) if (o.open) try { o.dc.send(JSON.stringify({ i: id, t: 'b' })); } catch (e) {} if (byeBytes) for (const s of servers) s.send(byeBytes); });
async function start() { servers.forEach(s => s.stop()); for (const i of [...all.keys()]) drop(i); servers = []; K = null; change(); const c = code, k = await make(c); if (c !== code) return; K = k; byeBytes = await seal(JSON.stringify({ i: id, t: 'b' })); servers = SERVERS.map(server); servers.forEach(s => s.open()); }
start();
return {
  room: () => ({ presence: async p => { for (const k in p) { if (p[k] === null || p[k] === undefined) delete me[k]; else me[k] = p[k]; } me = JSON.parse(JSON.stringify(me)); flush(); }, connected: up, peers: () => [...all.values()].filter(o => o.p && alive(o)).map(o => ({ sameTab: false, kind: 'viewer', presence: o.p })), onConnection: f => { watch.add(f); f(up()); return () => watch.delete(f); } }),
  get code() { return code; }, get fresh() { return fresh; }, get id() { return id; }, good: c => good(clean(c)), clean, set(c) { c = clean(c); if (!good(c)) return false; if (c !== code) { code = c; fresh = false; try { localStorage.setItem(STORE, code); } catch (e) {} start(); } return true; },
  info() { const u = servers.filter(s => s.up), o = [...all.values()].find(alive), r = u.length ? Math.min(...u.map(s => s.rtt || 9999)) : 0; return 'máy chủ ' + u.length + '/' + servers.length + (r && r < 9999 ? ' ' + Math.round(r) + ' ms' : '') + (o ? o.open ? ' · nối thẳng' + (o.ms ? ' ' + Math.round(o.ms) + ' ms' : '') : ' · qua máy chủ' : ''); },
  get direct() { return [...all.values()].some(o => o.open); }, get ms() { const o = [...all.values()].find(o => o.open); return o ? o.ms : 0; }, _all: all, get _servers() { return servers; },
};
})();
