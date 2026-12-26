/* What only the app version has (v21): it is put on the Home Screen of a phone, opens there without the bars of a browser, works without a network and keeps the screen on during a match. link.js is its road to the other player. */
(() => {
'use strict';
const $ = id => document.getElementById(id), R = document.documentElement, UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, INSIDE = IOS && (!/Safari\//.test(UA) || /FBAN|FBAV|Instagram|Zalo|Line\//i.test(UA));
const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hsk5fps-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('hsk5fps-' + k, JSON.stringify(v)); } catch (e) {} } };
R.classList.toggle('alone', alone()); window.APP = { build: '5b2d5b8acb', get alone() { return alone(); } };
const said = (b, t) => { const was = b.textContent; b.textContent = t; clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = b._was || was; }, 1800); b._was = b._was || was; }, copy = async (t, b) => { try { await navigator.clipboard.writeText(t); said(b, 'ĐÃ CHÉP'); return true; } catch (e) { const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; document.body.append(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} i.remove(); said(b, ok ? 'ĐÃ CHÉP' : 'KHÔNG CHÉP ĐƯỢC'); return ok; } };

/* ---- the pair code: two devices with the same one see each other ---- */
const pretty = c => c.slice(0, 4) + '-' + c.slice(4), link = () => location.origin + location.pathname + '?doi=' + LINK.code; let paired = store.get('paired', '') === LINK.code, lonely = false, metAt = Date.now();
const address = () => { try { history.replaceState(null, '', location.pathname + '?doi=' + LINK.code + (/^(localhost|127\.)/.test(location.hostname) ? location.search.replace(/^\?/, '&').replace(/&doi=[^&]*/g, '') : '')); } catch (e) {} }; // an icon made from this page opens this address again: the code comes along
function drawPair() { const P = $('onPair'); if (!P) return; $('prCode').textContent = pretty(LINK.code); P.classList.toggle('done', paired); $('prMsg').textContent = paired ? (lonely ? 'Hai máy từng ghép đôi bằng mã này. Nếu máy kia đang mở game mà không thấy nhau, hãy so lại mã trên hai máy; khác nhau thì bấm ĐỔI MÃ.' : 'Hai máy đã ghép đôi, không cần làm lại.') : 'Hai máy có cùng một mã đôi thì tự thấy nhau. Gửi mã này cho người kia, hoặc nhập mã của người kia vào đây. Chỉ cần làm một lần.'; }
addEventListener('DOMContentLoaded', () => {
  address(); drawPair(); const link1 = () => 'Chơi Từ Chiến HSK5 với mình nhé! Mã đôi: ' + pretty(LINK.code);
  $('prSend').onclick = async () => { if (navigator.share && IOS) { try { await navigator.share({ title: 'Từ Chiến HSK5', text: link1(), url: link() }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(link1() + '\n' + link(), $('prSend')); };
  const go = () => { const c = LINK.clean($('prIn').value); if (!LINK.good(c)) { $('prMsg').textContent = 'Mã đôi gồm 8 ký tự, ví dụ ' + pretty('K7Q3MNPX') + '. Kiểm tra lại giúp mình nhé.'; return; } if (c === LINK.code) { $('prMsg').textContent = 'Đây là mã của chính máy này. Hãy nhập mã của máy kia.'; return; } LINK.set(c); paired = false; store.set('paired', ''); $('prIn').value = ''; $('prIn').blur(); address(); drawPair(); $('prMsg').textContent = 'Đang dùng mã ' + pretty(c) + '. Chờ máy kia mở game…'; };
  $('prOk').onclick = go; $('prIn').onkeydown = e => { if (e.key === 'Enter') go(); }; $('prEdit').onclick = () => $('onPair').classList.remove('done');
  setInterval(() => { const n = LINK.room().peers().length, was = lonely; if (n) metAt = Date.now(); lonely = paired && Date.now() - metAt > 10000; if (!paired && n) { paired = true; store.set('paired', LINK.code); drawPair(); } else if (was !== lonely) drawPair(); }, 1500);

  /* ---- putting it on the Home Screen ---- */
  const tip = $('fullTip'); if (tip) { $('fullLink').textContent = link(); $('fullIn').hidden = !INSIDE; $('fullSteps').hidden = INSIDE; $('fullCopy').onclick = () => copy(link(), $('fullCopy')); if (IOS && !alone() && !sessionStorage.getItem('tip')) setTimeout(() => { try { sessionStorage.setItem('tip', '1'); } catch (e) {} tip.classList.add('on'); }, 900); }
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('appGet').hidden = false; }); $('appGet').onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice.catch(() => {}); ask = null; $('appGet').hidden = true; };
  const lc = $('logCopy'); if (lc) lc.onclick = () => copy(JSON.stringify({ build: APP.build, link: LINK.info(), logs: store.get('logs', []) }), lc);

  /* ---- a newer version ---- */
  if ('serviceWorker' in navigator && window.isSecureContext) { let going = false; const bar = $('appNew'); navigator.serviceWorker.addEventListener('controllerchange', () => { if (going) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { const see = () => { if (r.waiting && navigator.serviceWorker.controller && playing() === false) bar.classList.add('on'); }; r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') setTimeout(see, 100); }); }); setInterval(see, 4000); see(); setInterval(() => { if (!document.hidden) r.update().catch(() => {}); }, 6e5); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
      $('newGo').onclick = () => { going = true; $('newGo').disabled = true; if (r.waiting) r.waiting.postMessage('go'); else location.reload(); }; $('newNo').onclick = () => { bar.remove(); }; }).catch(() => {}); }
});
/* game.js keeps its state in a plain variable of the page */
const playing = () => { try { return typeof state !== 'undefined' && state !== 'menu'; } catch (e) { return false; } };
/* the screen stays on during a match */
let lock = null; setInterval(async () => { const want = playing() && !document.hidden; try { if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!want && lock) { const l = lock; lock = null; await l.release(); } } catch (e) {} }, 3000);
/* the black box (game.js, BBOX) stays on the device here; the settings have a button that copies it */
if (window.Net) Net.log = o => { const L = store.get('logs', []); L.push(o); store.set('logs', L.slice(-8)); };
})();
