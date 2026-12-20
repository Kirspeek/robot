'use strict';
// ============================================================ «Связь»: talking without the internet
// 1) Рядом: two phones on the same Wi-Fi or hotspot (internet not needed) connect directly.
//    There is no server to introduce them, so they show each other QR codes with the connection details.
//    After that, messages, pets, games and even calls go over this direct link.
// 2) SMS: a text message is prepared in the phone's SMS app for the friend's number.
// Mode (this device only): 'auto' — internet when there is one, «связь» when there is none; 'net'; 'svyaz'.
const LOCAL = new Map();                 // friend id -> {pc, ch}
const nearUp = fid => { const l = LOCAL.get(fid); return !!(l && l.ch && l.ch.readyState === 'open'); };
const linkMode = () => localStorage.getItem('bc.mode') || 'auto';
const svyaz = () => linkMode() === 'svyaz' || (linkMode() === 'auto' && ME && !netUp() && OFF.since && Date.now() - OFF.since > 6000);
const OFF = {since:0};
setInterval(() => { if(!ME) return; const up = netUp(); if(up) OFF.since = 0; else if(!OFF.since) OFF.since = Date.now(); renderLinkBar(); }, 2000);

function renderLinkBar(){
  const bar = $('#linkBar'); if(!bar) return;
  const on = svyaz(), n = [...LOCAL.keys()].filter(nearUp).length;
  bar.classList.toggle('hidden', !on);
  if(!on) return;
  const html = `<b>${linkMode() === 'svyaz' ? '📡 Режим «Связь»' : '📴 Нет интернета — включена «Связь»'}</b>
    <small>${n ? `Рядом на связи: ${[...LOCAL.keys()].filter(nearUp).map(id => esc(FR[id] ? FR[id].name : id)).join(', ')}` : 'Соединись с другом рядом или пиши по SMS'}</small>
    <div class="lbtns"><button data-l="near">📡 Рядом</button><button data-l="set">⚙️</button></div>`;
  if(bar.dataset.h !== html){ bar.dataset.h = html; bar.innerHTML = html; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if(!b) return; if(b.dataset.l === 'near') nearMenu(); if(b.dataset.l === 'set') linkSettings(); });

function linkSettings(){
  const cur = linkMode();
  const m = modal(`<h2>📡 Связь или интернет</h2><p>Как чату общаться с друзьями на этом устройстве.</p>
    <div class="modes">
      <button data-mode2="auto" class="${cur === 'auto' ? 'on' : ''}"><b>🤖 Авто</b><small>Интернет, а когда его нет — сама переключается на «Связь»</small></button>
      <button data-mode2="net" class="${cur === 'net' ? 'on' : ''}"><b>🌐 Интернет</b><small>Только через интернет</small></button>
      <button data-mode2="svyaz" class="${cur === 'svyaz' ? 'on' : ''}"><b>📡 Связь</b><small>Без интернета: с друзьями рядом — по Wi-Fi или точке доступа, с остальными — по SMS</small></button>
    </div>
    <div class="btns"><button class="btn sec" id="nearGo">📡 Соединиться с другом рядом</button></div>`);
  m.querySelector('.modes').onclick = e => { const b = e.target.closest('[data-mode2]'); if(!b) return;
    localStorage.setItem('bc.mode', b.dataset.mode2); m.querySelectorAll('[data-mode2]').forEach(x => x.classList.toggle('on', x === b));
    if(b.dataset.mode2 === 'net') for(const fid of [...LOCAL.keys()]) nearClose(fid);
    renderLinkBar(); toast({auto:'🤖 Авто: интернет или связь', net:'🌐 Только интернет', svyaz:'📡 Включена «Связь»'}[b.dataset.mode2]); };
  $('#nearGo', m).onclick = () => { m.remove(); nearMenu(); };
}

// ---- the short form of a connection offer/answer, small enough for a QR code
function sdpPack(sdp, type){
  const g = k => (sdp.match(new RegExp('a=' + k + ':(.+)')) || [])[1];
  const fp = (g('fingerprint') || '').split(' ')[1] || '';
  const c = [];
  for(const line of sdp.split(/\r?\n/)) { const m = line.match(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/i); if(m && c.length < 4 && !c.some(x => x[0] === m[1])) c.push([m[1], +m[2]]); }
  return {t:type, id:ME.id, n:ME.name, a:ME.ava, u:g('ice-ufrag'), p:g('ice-pwd'), f:b64(Uint8Array.from(fp.split(':').map(h => parseInt(h, 16)))), c};
}
function sdpUnpack(o){
  const fp = Array.from(unb64(o.f), x => x.toString(16).padStart(2, '0').toUpperCase()).join(':');
  return ['v=0', 'o=- 4611731400430051336 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    ...o.c.map(([ip, port], i) => `a=candidate:${i + 1} 1 udp ${2122260223 - i} ${ip} ${port} typ host generation 0`),
    'a=ice-ufrag:' + o.u, 'a=ice-pwd:' + o.p, 'a=ice-options:trickle', 'a=fingerprint:sha-256 ' + fp,
    'a=setup:' + (o.t === 'o' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}
const NEAR_CFG = {iceServers:[]};
function nearBind(fid, pc, ch){
  const l = {pc, ch}; LOCAL.set(fid, l);
  ch.onopen = () => { toast(`📡 На связи с ${FR[fid] ? FR[fid].name : fid} — без интернета!`, 3500); confetti(); presenceChanged(fid); renderLinkBar(); const w = $('#nearUi'); if(w) w.remove(); stopScan(); };
  ch.onmessage = e => { if(typeof e.data === 'string') onEnvelope(fid, e.data); };
  ch.onclose = () => { if(LOCAL.get(fid) === l){ LOCAL.delete(fid); presenceChanged(fid); renderLinkBar(); toast(`📡 Связь с ${FR[fid] ? FR[fid].name : fid} прервалась`); } };
  pc.onconnectionstatechange = () => { if(pc.connectionState === 'failed') ch.onclose(); };
}
function nearClose(fid){ const l = LOCAL.get(fid); if(!l) return; LOCAL.delete(fid); try { l.ch.close(); l.pc.close(); } catch(e){} presenceChanged(fid); }

function qrSVG(text){
  const q = qrcode(0, 'L'); q.addData(unescape(encodeURIComponent(text))); q.make();
  return q.createSvgTag({cellSize:6, margin:3, scalable:true});
}
let PENDING = null;                       // our offer, waiting for the answer: {pc, ch}
function nearMenu(){
  if(typeof RTCPeerConnection === 'undefined'){ toast('Этот браузер не умеет соединяться напрямую'); return; }
  const m = modal(`<h2>📡 Связь рядом</h2><p>Работает без интернета! Оба телефона должны быть в <b>одной Wi-Fi сети</b> или один раздаёт <b>точку доступа</b>, а второй к ней подключён.</p>
    <div class="tip">Как соединиться:<br>1. Один нажимает «Показать мой код».<br>2. Второй нажимает «Сканировать» и наводит камеру.<br>3. Потом первый сканирует ответный код друга. Готово!</div>
    <div class="btns"><button class="btn" id="nShow">🔳 Показать мой код</button><button class="btn sec" id="nScan">📷 Сканировать</button></div>`);
  m.id = 'nearUi';
  $('#nShow', m).onclick = () => nearOffer(m);
  $('#nScan', m).onclick = () => nearScan(m, null);
}
async function nearOffer(m){
  if(PENDING) try { PENDING.pc.close(); } catch(e){}
  const pc = new RTCPeerConnection(NEAR_CFG), ch = pc.createDataChannel('near', {ordered:true});
  PENDING = {pc, ch};
  $('.card', m).innerHTML = `<button class="iconbtn x" data-x="1">✕</button><h2>🔳 Мой код</h2><div class="qrbox"><div class="r-ava spin">📡</div></div><p>Готовлю код…</p>`;
  await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc, 2000);
  const pack = sdpPack(pc.localDescription.sdp, 'o');
  if(!pack.c.length){ $('.card p', m).textContent = 'Нет сети. Подключись к Wi-Fi или точке доступа (интернет не нужен) и попробуй снова.'; return; }
  const text = 'BC1' + JSON.stringify(pack);
  $('.card', m).innerHTML = `<button class="iconbtn x" data-x="1">✕</button><h2>🔳 Мой код</h2><p>Пусть друг нажмёт «📷 Сканировать» и наведёт камеру на этот код.</p>
    <div class="qrbox">${qrSVG(text)}</div>
    <div class="btns"><button class="btn" id="nNext">Друг отсканировал → сканировать его ответ 📷</button></div>
    <details><summary>Нет камеры? Код текстом</summary><textarea class="field codebox" readonly>${esc(text)}</textarea></details>`;
  $('#nNext', m).onclick = () => nearScan(m, PENDING);
}
// read a QR code with the camera (or from pasted text)
let SCAN = null;
function stopScan(){ if(SCAN){ SCAN.stop = true; if(SCAN.st) SCAN.st.getTracks().forEach(t => t.stop()); SCAN = null; } }
async function nearScan(m, pending){
  stopScan();
  $('.card', m).innerHTML = `<button class="iconbtn x" data-x="1">✕</button><h2>📷 Наведи камеру на код</h2>
    <div class="scanbox"><video playsinline muted autoplay></video><i></i></div>
    <details><summary>Вставить код текстом</summary><textarea class="field codebox" id="nPaste" placeholder="BC1{…}"></textarea><button class="btn sec" id="nPasteGo">Готово</button></details>`;
  m.addEventListener('click', e => { if(e.target === m || e.target.closest('[data-x]')) stopScan(); });
  const done = text => { stopScan(); nearGot(m, text, pending); };
  $('#nPasteGo', m).onclick = () => done($('#nPaste', m).value.trim());
  const S = SCAN = {stop:false};
  try { S.st = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}, audio:false}); } catch(e){ toast('Нет доступа к камере — можно вставить код текстом'); return; }
  if(S.stop){ S.st.getTracks().forEach(t => t.stop()); return; }
  const v = $('.scanbox video', m); v.srcObject = S.st; await v.play().catch(() => {});
  let det = null; try { if('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({formats:['qr_code']}); } catch(e){}
  if(!det && !window.jsQR) await new Promise(ok => { const sc = document.createElement('script'); sc.src = 'vendor/jsQR.js'; sc.onload = sc.onerror = ok; document.head.appendChild(sc); });
  const cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently:true});
  const loop = async () => {
    if(S.stop || SCAN !== S) return;
    try {
      if(v.videoWidth){
        if(det){ const r = await det.detect(v); if(r[0] && r[0].rawValue.startsWith('BC1')) return done(r[0].rawValue); }
        else { const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth); cv.width = w; cv.height = h; g.drawImage(v, 0, 0, w, h);
          const r = jsQR(g.getImageData(0, 0, w, h).data, w, h, {inversionAttempts:'dontInvert'}); if(r && r.data.startsWith('BC1')) return done(r.data); }
      }
    } catch(e){}
    setTimeout(loop, 180);
  };
  loop();
}
async function nearGot(m, text, pending){
  let o; try { o = JSON.parse(text.slice(3)); } catch(e){ toast('Это не код Братского чата'); return; }
  if(!ID_RE.test(o.id || '') || o.id === ME.id){ toast('Это твой собственный код 🙂'); return; }
  if(!FR[o.id]) addFriend(o.id, o.n, o.a, '', true);
  if(o.t === 'a'){
    if(!pending){ toast('Это ответный код. Сначала покажи свой код другу'); return; }
    nearBind(o.id, pending.pc, pending.ch); PENDING = null;
    await pending.pc.setRemoteDescription({type:'answer', sdp:sdpUnpack(o)}).catch(() => toast('Код не подошёл, попробуй ещё раз'));
    $('.card', m).innerHTML = `<button class="iconbtn x" data-x="1">✕</button><h2>📡 Соединяемся…</h2><div class="qrbox"><div class="r-ava spin">📡</div></div>`;
    return;
  }
  // an offer: answer it and show our code back
  nearClose(o.id);
  const pc = new RTCPeerConnection(NEAR_CFG);
  pc.ondatachannel = e => nearBind(o.id, pc, e.channel);
  await pc.setRemoteDescription({type:'offer', sdp:sdpUnpack(o)});
  await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc, 2000);
  const back = 'BC1' + JSON.stringify(sdpPack(pc.localDescription.sdp, 'a'));
  $('.card', m).innerHTML = `<button class="iconbtn x" data-x="1">✕</button><h2>🔳 Мой ответ</h2><p>Теперь пусть <b>${esc(o.n || o.id)}</b> отсканирует этот код.</p>
    <div class="qrbox">${qrSVG(back)}</div><details><summary>Код текстом</summary><textarea class="field codebox" readonly>${esc(back)}</textarea></details>`;
}

// ---- SMS
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function smsSend(fid, text){
  const f = FR[fid]; if(!f) return false;
  let ph = f.phone;
  if(!ph){
    ph = prompt(`Номер телефона ${f.name} для SMS (он останется только на этом устройстве):`, '');
    if(!ph) return false;
    ph = ph.replace(/[^\d+]/g, ''); if(ph.length < 5){ toast('Похоже, номер неправильный'); return false; }
    f.phone = ph; LS.set('friends', FR);
  }
  location.href = `sms:${ph}${isIOS ? '&' : '?'}body=${encodeURIComponent(`[Братский чат] ${ME.name}: ${text}`)}`;
  return true;
}
// called when a text is sent: in «Связь» without a direct link, offer SMS
function maybeSms(fid, text){
  if(!svyaz() || !FR[fid] || nearUp(fid) || netUp()) return false;
  const m = modal(`<h2>📱 Отправить по SMS?</h2><p>Интернета нет, и ${esc(FR[fid].name)} не на связи рядом. Можно отправить это сообщение обычной SMS — в чате оно тоже сохранится и дойдёт, когда появится интернет.</p>
    <div class="tip">${esc(text.slice(0, 200))}</div>
    <div class="btns"><button class="btn sec" data-x="1">Подожду интернета</button><button class="btn" id="smsGo">📱 Отправить SMS</button></div>`);
  $('#smsGo', m).onclick = () => { m.remove(); smsSend(fid, text); };
  return true;
}
