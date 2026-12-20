'use strict';
// ============================================================ live: chat roulette and streams
// Both use the public relays only to find each other and shake hands; video and sound go directly (WebRTC).
const DYN = new Set();                                        // topics subscribed on the fly
function dsub(t){ if(DYN.has(t)) return; DYN.add(t); for(const c of NET.cs) if(c.connected) c.subscribe(ROOT + t, {qos:0}); }
function dunsub(t){ if(!DYN.delete(t)) return; for(const c of NET.cs) if(c.connected) c.unsubscribe(ROOT + t); }
function liveResub(c){ if(DYN.size) c.subscribe([...DYN].map(t => ROOT + t), {qos:0}); }
const pubj = (t, o, retain) => pub(t, JSON.stringify(Object.assign({id:rid(10)}, o)), retain);
const LIVE_FR = {};                                           // friend id -> {sid, title, ts}: friends streaming now

function liveRaw(p, text){
  if(p[0] === 'live'){ ST.listed(p[1], text); return; }
  let o; try { o = JSON.parse(text); } catch(e){ return; }
  if(!o || !o.id || !firstTime('L' + o.id)) return;           // the same message comes from both relays
  if(p[0] === 'rl') RL.on(p, o);
  else if(p[0] === 'ls') ST.on(p, o);
}
function rtcPeer(onRemote){
  const pc = new RTCPeerConnection(RTC_CFG), remote = new MediaStream();
  pc.ontrack = e => { if(!remote.getTracks().includes(e.track)) remote.addTrack(e.track); onRemote && onRemote(remote); };
  pc.remote = remote;
  return pc;
}
async function makeOffer(pc){ await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc); return pc.localDescription.sdp; }
async function makeAnswer(pc, sdp, prep){ await pc.setRemoteDescription({type:'offer', sdp}); if(prep) await prep(); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc); return pc.localDescription.sdp; }
// sound from a stranger or a stream: plays after a tap; if the browser blocks it, a button shows
function playInto(room, remote){
  const a = remote.getAudioTracks()[0], v = remote.getVideoTracks()[0], au = $('.r-audio', room), vi = $('.r-video', room);
  if(v && (!vi.srcObject || vi.srcObject.getVideoTracks()[0] !== v)){ vi.srcObject = new MediaStream([v]); vi.play().catch(() => {}); }
  if(a && (!au.srcObject || au.srcObject.getAudioTracks()[0] !== a)){ au.srcObject = new MediaStream([a]); }
  if(au.srcObject) au.play().then(() => $('.r-unmute', room).classList.add('hidden'), () => $('.r-unmute', room).classList.remove('hidden'));
}
function roomHTML(kind, title){
  return `<div class="room ${kind}" id="room"><div class="r-head"><b class="r-title">${title}</b><span class="r-count"></span><button class="iconbtn" data-r="close" title="Выйти">✕</button></div>
    <div class="r-body"><div class="r-stage"><video class="r-video" autoplay playsinline muted></video><audio class="r-audio" autoplay></audio>
      <div class="r-ph"></div><video class="r-self hidden" autoplay playsinline muted></video><button class="unmute r-unmute hidden" data-r="unmute">🔊 Включить звук</button><div class="r-hearts"></div></div>
      <div class="r-side"><div class="r-msgs"></div><div class="r-typing"></div><div class="r-input"><input maxlength="300" placeholder="Сообщение…"><button class="send" data-r="send">➤</button></div></div></div>
    <div class="r-ctrls"></div></div>`;
}
function roomMsg(room, html, cls){ const box = $('.r-msgs', room); if(!box) return; const d = document.createElement('div'); d.className = 'r-m ' + (cls || ''); d.innerHTML = html; box.appendChild(d); box.scrollTop = box.scrollHeight; while(box.children.length > 200) box.firstChild.remove(); }
function heartFly(room){ const h = document.createElement('span'); h.textContent = ['💖','🔥','👏','😂','⭐'][Math.floor(Math.random() * 5)]; h.style.left = 20 + Math.random() * 60 + '%'; $('.r-hearts', room).appendChild(h); setTimeout(() => h.remove(), 2200); }
async function camMic(video, audio = true){
  return navigator.mediaDevices.getUserMedia({audio:audio ? {echoCancellation:true, noiseSuppression:true} : false, video:video ? {width:{ideal:960}, height:{ideal:540}, facingMode:'user'} : false});
}

// ============================================================ chat roulette
const NICK_A = ['Весёлый','Быстрый','Хитрый','Смелый','Тихий','Космический','Огненный','Ледяной','Сонный','Крутой','Добрый','Таинственный'];
const NICK_B = [['Енот','🦝'],['Лис','🦊'],['Кот','🐱'],['Панда','🐼'],['Дракон','🐲'],['Пингвин','🐧'],['Тигр','🐯'],['Ёж','🦔'],['Коала','🐨'],['Сова','🦉'],['Акула','🦈'],['Единорог','🦄']];
const RL = {
  s:null,
  open(){
    if(RL.s){ return; }
    if(!netUp()){ toast('Нет связи с интернетом'); return; }
    const m = modal(`<h2>🎲 Чат-рулетка</h2><p>Тебя соединят со случайным человеком. Он увидит только твоё <b>случайное прозвище</b>, а не твой ID и имя.</p>
      <div class="tip">🛡 Правила безопасности:<br>• Не говори незнакомцам свой адрес, школу, телефон и пароль.<br>• Не включай камеру, если не хочешь.<br>• Видео собеседника сначала размыто — нажми, чтобы показать.<br>• Если кто-то грубит — жми 🚩, и вы больше не встретитесь.<br>• Что-то напугало — расскажи взрослым.</div>
      <div class="btns"><button class="btn" id="rlGo">Начать 🎲</button></div>`);
    $('#rlGo', m).onclick = () => { m.remove(); RL.start(); };
  },
  start(){
    const [b, e] = NICK_B[Math.floor(Math.random() * NICK_B.length)];
    RL.s = {pid:rid(12), nick:NICK_A[Math.floor(Math.random() * NICK_A.length)] + ' ' + b, emo:e, phase:'search', blocked:new Set(LS.get('rlblock', [])), skipped:new Map(), seen:new Map()};
    document.body.insertAdjacentHTML('beforeend', roomHTML('roulette', '🎲 Чат-рулетка'));
    const room = $('#room');
    RL.bind(room);
    dsub('rl/lobby'); dsub('rl/to/' + RL.s.pid);
    RL.s.beat = setInterval(() => RL.tick(), 1500);
    RL.search();
  },
  bind(room){
    room.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if(!b){ if(e.target.closest('.r-stage') && room.classList.contains('blur')) room.classList.remove('blur'); return; }
      const c = b.dataset.r;
      if(c === 'close') RL.stop();
      else if(c === 'next') RL.next(false);
      else if(c === 'report') RL.next(true);
      else if(c === 'cam') RL.toggleCam();
      else if(c === 'friend') RL.friend();
      else if(c === 'send') RL.send();
      else if(c === 'unmute') playInto(room, RL.s.pc.remote);
    });
    $('.r-input input', room).addEventListener('keydown', e => { if(e.key === 'Enter') RL.send(); else if(RL.s && RL.s.sess && Date.now() - (RL.s.typT || 0) > 2500){ RL.s.typT = Date.now(); RL.out({t:'typing'}); } });
  },
  render(){
    const s = RL.s, room = $('#room'); if(!s || !room) return;
    const chat = s.phase === 'chat';
    room.classList.toggle('searching', !chat); room.classList.toggle('pcam', chat && !!s.peerCam);
    $('.r-count', room).textContent = chat ? '' : `в поиске: ${[...s.seen.values()].filter(t => Date.now() - t < 6000).length + 1}`;
    $('.r-ph', room).classList.toggle('hidden', chat && !!s.peerCam);
    $('.r-ph', room).innerHTML = chat ? `<div class="r-ava">${s.peerEmo || '🙂'}</div><b>${esc(s.peerNick || 'Собеседник')}</b><small>${s.peerCam ? '' : 'камера выключена'}</small>`
      : `<div class="r-ava spin">🎲</div><b>Ищем собеседника…</b><small>Ты — ${esc(s.emo + ' ' + s.nick)}</small>`;
    $('.r-ctrls', room).innerHTML = `<button class="cbtn ${s.cam ? 'on' : ''}" data-r="cam" title="Камера">📷</button>
      ${chat ? `<button class="cbtn ${s.wantFriend ? 'on' : ''}" data-r="friend" title="Предложить дружить">🤝</button><button class="cbtn" data-r="report" title="Пожаловаться и дальше">🚩</button>` : ''}
      <button class="btn nextbtn" data-r="next">${chat ? 'Дальше ➜' : 'Ищем…'}</button>`;
    const self = $('.r-self', room);
    if(s.camStream){ if(self.srcObject !== s.camStream){ self.srcObject = s.camStream; self.play().catch(() => {}); } self.classList.remove('hidden'); } else { self.srcObject = null; self.classList.add('hidden'); }
    $('.r-input', room).classList.toggle('off', !chat);
  },
  search(){
    const s = RL.s; s.phase = 'search'; s.sess = null; s.peer = null; s.peerCam = false; s.wantFriend = s.peerFriend = false; s.peerNick = '';
    if(s.pc){ try { s.pc.close(); } catch(e){} s.pc = null; }
    $('#room').classList.add('blur');
    const au = $('#room .r-audio'), vi = $('#room .r-video'); au.srcObject = null; vi.srcObject = null;
    RL.render();
  },
  tick(){
    const s = RL.s; if(!s) return;
    if(s.phase === 'search'){
      pubj('rl/lobby', {p:s.pid, ts:Date.now()});
      if(s.prop && Date.now() - s.prop.t > 4000) s.prop = null;
      RL.render();
    } else {
      RL.out({t:'alive', cam:!!s.cam});
      if((s.cam || s.peerCam) && !s.pc) RL.needPc();
      if(Date.now() - s.lastPeer > 12000){ roomMsg($('#room'), 'Собеседник пропал 😶 Ищем нового…', 'sys'); RL.search(); }
    }
  },
  on(p, o){
    const s = RL.s; if(!s) return;
    if(p[1] === 'lobby'){
      if(!o.p || o.p === s.pid) return;
      s.seen.set(o.p, Date.now());
      if(s.phase !== 'search' || s.prop || s.blocked.has(o.p) || Date.now() - (s.skipped.get(o.p) || 0) < 20000) return;
      if(s.pid < o.p){ s.prop = {to:o.p, sess:rid(14), t:Date.now()}; pubj('rl/to/' + o.p, {t:'prop', from:s.pid, sess:s.prop.sess, nick:s.nick, emo:s.emo}); }
      return;
    }
    if(p[1] === 'to' && p[2] === s.pid){
      if(o.t === 'prop'){
        if(s.phase !== 'search' || s.blocked.has(o.from) || (s.prop && s.prop.to !== o.from)) return;
        pubj('rl/to/' + o.from, {t:'acc', from:s.pid, sess:o.sess, nick:s.nick, emo:s.emo});
        RL.begin(o.from, o.sess, o.nick, o.emo);
      } else if(o.t === 'acc' && s.prop && s.prop.to === o.from && s.prop.sess === o.sess && s.phase === 'search'){
        s.prop = null; RL.begin(o.from, o.sess, o.nick, o.emo);
      }
      return;
    }
    if(p[1] === 's' && p[2] === s.sess && o.from === s.peer) RL.got(o);
  },
  begin(peer, sess, nick, emo){
    const s = RL.s; s.phase = 'chat'; s.peer = peer; s.sess = sess; s.peerNick = String(nick || 'Собеседник').slice(0, 30); s.peerEmo = String(emo || '🙂').slice(0, 4); s.lastPeer = Date.now();
    dsub('rl/s/' + sess);
    $('#room .r-msgs').innerHTML = '';
    roomMsg($('#room'), `Ты общаешься с <b>${esc(s.peerEmo + ' ' + s.peerNick)}</b>. Будь вежлив(а) 🙂`, 'sys');
    beep(660, 0, .12, .06); beep(990, .1, .16, .06);
    RL.render();
    if(s.cam) RL.out({t:'cam', on:true});
  },
  out(o){ const s = RL.s; if(s && s.sess) pubj('rl/s/' + s.sess, Object.assign({from:s.pid}, o)); },
  send(){
    const s = RL.s, inp = $('#room .r-input input'); const v = inp.value.trim(); if(!v || !s || s.phase !== 'chat') return;
    inp.value = ''; RL.out({t:'msg', text:v.slice(0, 300)}); roomMsg($('#room'), esc(v), 'me');
  },
  async got(o){
    const s = RL.s, room = $('#room'); s.lastPeer = Date.now();
    if(o.t === 'msg'){ roomMsg(room, esc(String(o.text || '').slice(0, 300)), 'them'); $('.r-typing', room).textContent = ''; tick(); }
    else if(o.t === 'typing'){ $('.r-typing', room).textContent = 'печатает…'; clearTimeout(RL.tt); RL.tt = setTimeout(() => $('.r-typing', room).textContent = '', 3000); }
    else if(o.t === 'alive'){ if(!!o.cam !== !!s.peerCam){ s.peerCam = !!o.cam; RL.render(); } if(o.cam && !s.pc) RL.needPc(); }
    else if(o.t === 'bye'){ roomMsg(room, 'Собеседник ушёл 👋 Ищем нового…', 'sys'); RL.end(false); RL.search(); }
    else if(o.t === 'cam'){ s.peerCam = !!o.on; if(o.on) RL.needPc(); RL.render(); }
    else if(o.t === 'offer' && s.pid > s.peer){
      if(s.pc && s.answer){ RL.out({t:'answer', sdp:s.answer}); return; }
      if(s.pc) return;
      const pc = RL.mkPc();
      s.answer = await makeAnswer(pc, o.sdp, async () => {
        const tr = pc.getTransceivers(); s.atx = tr.find(t => t.receiver.track.kind === 'audio'); s.vtx = tr.find(t => t.receiver.track.kind === 'video');
        for(const t of [s.atx, s.vtx]) if(t) t.direction = 'sendrecv';
        await RL.attachLocal();
      });
      if(RL.s === s && s.pc === pc) RL.out({t:'answer', sdp:s.answer});
    }
    else if(o.t === 'answer' && s.pc && !s.pc.remoteDescription) await s.pc.setRemoteDescription({type:'answer', sdp:o.sdp}).catch(() => {});
    else if(o.t === 'need') RL.needPc();
    else if(o.t === 'friend'){
      s.peerFriend = {id:o.uid, name:o.name};
      if(s.wantFriend) RL.makeFriends(); else roomMsg(room, `${esc(s.peerNick)} хочет дружить! Нажми 🤝, если ты тоже хочешь — тогда вы добавитесь в друзья.`, 'sys');
    }
  },
  mkPc(){
    const s = RL.s, pc = s.pc = rtcPeer(remote => playInto($('#room'), remote));
    pc.onconnectionstatechange = () => { if(pc.connectionState === 'failed' && s.pc === pc){ roomMsg($('#room'), 'Видео не соединилось 😕', 'sys'); } };
    return pc;
  },
  async needPc(){                                              // set up video/sound once someone turns a camera on; the smaller id offers
    const s = RL.s; if(!s || s.phase !== 'chat' || s.pc) return;
    if(s.pid > s.peer){ RL.out({t:'need'}); return; }
    const pc = RL.mkPc();
    s.atx = pc.addTransceiver('audio', {direction:'sendrecv'}); s.vtx = pc.addTransceiver('video', {direction:'sendrecv'});
    await RL.attachLocal();
    const sdp = await makeOffer(pc); if(s.pc !== pc) return;
    RL.out({t:'offer', sdp});
    const r = setInterval(() => { if(RL.s !== s || s.pc !== pc || pc.remoteDescription) return clearInterval(r); RL.out({t:'offer', sdp}); }, 3000);
  },
  async attachLocal(){
    const s = RL.s; if(!s) return;
    const a = s.camStream && s.camStream.getAudioTracks()[0], v = s.camStream && s.camStream.getVideoTracks()[0];
    if(s.atx) await s.atx.sender.replaceTrack(a || null).catch(() => {});
    if(s.vtx) await s.vtx.sender.replaceTrack(v || null).catch(() => {});
  },
  async toggleCam(){
    const s = RL.s; if(!s) return;
    if(s.cam){ s.camStream.getTracks().forEach(t => t.stop()); s.camStream = null; s.cam = false; }
    else { try { s.camStream = await camMic(true); s.cam = true; } catch(e){ toast('Нет доступа к камере'); return; } }
    await RL.attachLocal();
    if(s.phase === 'chat'){ RL.out({t:'cam', on:s.cam}); if(s.cam) RL.needPc(); }
    RL.render();
  },
  friend(){
    const s = RL.s; if(!s || s.phase !== 'chat') return;
    if(!confirm('Предложить дружбу? Если собеседник тоже согласится, вы увидите ID друг друга и появитесь в списке друзей.')) return;
    s.wantFriend = true; RL.out({t:'friend', uid:ME.id, name:ME.name}); RL.render();
    if(s.peerFriend) RL.makeFriends(); else roomMsg($('#room'), 'Ты предложил(а) дружить. Ждём ответа…', 'sys');
  },
  makeFriends(){
    const s = RL.s, f = s.peerFriend; if(!f || !ID_RE.test(f.id || '')) return;
    addFriend(f.id, f.name); roomMsg($('#room'), `🤝 Вы теперь друзья! ${esc(f.name)} (@${esc(f.id)}) в твоём списке.`, 'sys'); confetti();
  },
  next(report){
    const s = RL.s; if(!s) return;
    if(s.phase === 'chat'){
      if(report){ s.blocked.add(s.peer); LS.set('rlblock', [...s.blocked].slice(-300)); toast('🚩 Жалоба принята. Вы больше не встретитесь'); }
      RL.out({t:'bye'}); s.skipped.set(s.peer, Date.now()); RL.end(false);
      roomMsg($('#room'), 'Ищем нового собеседника…', 'sys');
    }
    RL.search();
  },
  end(){ const s = RL.s; if(!s) return; if(s.sess) dunsub('rl/s/' + s.sess); if(s.pc){ try { s.pc.close(); } catch(e){} s.pc = null; } s.answer = null; s.atx = s.vtx = null; },
  stop(){
    const s = RL.s; if(!s) return;
    if(s.phase === 'chat') RL.out({t:'bye'});
    RL.end(); clearInterval(s.beat);
    dunsub('rl/lobby'); dunsub('rl/to/' + s.pid);
    if(s.camStream) s.camStream.getTracks().forEach(t => t.stop());
    RL.s = null; const r = $('#room'); if(r) r.remove();
  },
};

// ============================================================ streams: one person shows, up to 8 watch
const ST_MAX = 8;
const ST = {
  list:new Map(), me:null, w:null,
  listed(sid, text){
    if(!/^[A-Z0-9]{8,16}$/.test(sid)) return;
    if(!text){ ST.list.delete(sid); ST.refresh(); return; }
    try { const o = JSON.parse(text); if(o.sid === sid) ST.list.set(sid, Object.assign(o, {got:Date.now()})); ST.refresh(); } catch(e){}
  },
  refresh(){ const m = $('#stList'); if(m) m.innerHTML = ST.listHTML(); },
  listHTML(){
    const now = Date.now(), items = [];
    for(const fid in LIVE_FR){ const l = LIVE_FR[fid]; if(now - l.ts < 70000 && FR[fid]) items.push({sid:l.sid, title:l.title, name:FR[fid].name, ava:FR[fid].ava, col:FR[fid].col, img:FR[fid].img, friend:true}); }
    for(const o of ST.list.values()) if(now - (o.ts || 0) < 70000 && o.host !== ME.id && !items.some(x => x.sid === o.sid)) items.push(o);
    if(!items.length) return '<div class="empty">Сейчас никто не в эфире.<br>Начни свой стрим первым! 🔴</div>';
    return items.map(o => `<div class="item streamitem" data-sid="${esc(o.sid)}">${avaHTML(o)}<div class="meta"><b>${esc(o.title || 'Стрим')}</b><small>${esc(o.name || '')}${o.friend ? ' · твой друг' : ''}${o.n ? ' · 👀 ' + o.n : ''}</small></div><span class="livetag">● ЭФИР</span></div>`).join('');
  },
  open(){
    if(ST.me){ ST.show(); return; }
    dsub('live/+');
    const m = modal(`<h2>🔴 Стримы</h2><p>Смотри, что показывают другие, или запусти свой эфир — показывай экран (игру!) или камеру.</p>
      <div class="list" id="stList" style="padding:0;margin-bottom:12px">${ST.listHTML()}</div>
      <div class="btns"><button class="btn" id="stNew">🔴 Начать свой стрим</button></div>`, () => dunsub('live/+'));
    $('#stList', m).onclick = e => { const it = e.target.closest('[data-sid]'); if(it){ m.remove(); dunsub('live/+'); ST.watch(it.dataset.sid); } };
    $('#stNew', m).onclick = () => { m.remove(); dunsub('live/+'); ST.form(); };
  },
  form(){
    const canScreen = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
    let src = canScreen ? 'screen' : 'cam', vis = 'friends';
    const m = modal(`<h2>Новый стрим 🔴</h2>
      <b>Название</b><input class="field" id="stTitle" maxlength="40" placeholder="Например: Играю в робота!" value="">
      <b>Что показывать</b><div class="seg" id="stSrc">${canScreen ? '<button data-v="screen" class="on">🖥 Экран</button>' : ''}<button data-v="cam" class="${canScreen ? '' : 'on'}">📷 Камера</button></div>
      <b>Кто может смотреть</b><div class="seg" id="stVis"><button data-v="friends" class="on">👥 Только друзья</button><button data-v="all">🌍 Все</button></div>
      <p style="font-size:13px">Смотреть одновременно могут до ${ST_MAX} человек. Чат стрима видят все зрители.</p>
      <div class="btns"><button class="btn" id="stGo">В эфир! 🔴</button></div>`);
    m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(!b) return; const g = b.parentElement; g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); if(g.id === 'stSrc') src = b.dataset.v; else vis = b.dataset.v; });
    $('#stGo', m).onclick = async () => {
      const title = $('#stTitle', m).value.trim() || `Стрим ${ME.name}`;
      let stream;
      try {
        if(src === 'screen'){ stream = await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:20}}, audio:true});
          try { const mic = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}}); if(!stream.getAudioTracks().length) stream.addTrack(mic.getAudioTracks()[0]); else ST.mic = mic.getAudioTracks()[0]; } catch(e){} }
        else stream = await camMic(true);
      } catch(e){ toast(src === 'screen' ? 'Показ экрана отменён' : 'Нет доступа к камере'); return; }
      m.remove(); ST.go(title, src, vis, stream);
    };
  },
  go(title, src, vis, stream){
    const sid = rid(12);
    ST.me = {sid, title:title.slice(0, 40), src, vis, stream, viewers:new Map(), t0:Date.now()};
    if(ST.mic) stream.addTrack(ST.mic);
    stream.getVideoTracks()[0].onended = () => ST.stop();
    dsub('ls/' + sid + '/j'); dsub('ls/' + sid + '/h'); dsub('ls/' + sid + '/c');
    ST.show();
    ST.announce();
    ST.me.iv = setInterval(() => ST.announce(), 15000);
    ST.me.cnt = setInterval(() => { if(ST.me) pubj('ls/' + sid + '/c', {t:'n', n:ST.viewers(), title:ST.me.title}); ST.render(); }, 4000);
    toast('Ты в эфире! 🔴');
  },
  viewers(){ let n = 0; if(ST.me) for(const v of ST.me.viewers.values()) if(v.pc.connectionState === 'connected') n++; return n; },
  announce(){
    const s = ST.me; if(!s) return;
    const info = {sid:s.sid, title:s.title, name:ME.name, ava:ME.ava, col:ME.col, host:ME.id, n:ST.viewers(), ts:Date.now()};
    if(s.vis === 'all') pub('live/' + s.sid, JSON.stringify(info), true);
    for(const fid in FR) if(isOnline(fid)) wire(fid, {t:'live', sid:s.sid, title:s.title, on:true});
  },
  show(){
    if($('#room')) return;
    const host = !!ST.me;
    document.body.insertAdjacentHTML('beforeend', roomHTML('stream' + (host ? ' host' : ''), host ? '🔴 ' + esc(ST.me.title) : '🔴 Стрим'));
    const room = $('#room');
    room.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if(!b) return;
      const c = b.dataset.r;
      if(c === 'close') host ? (confirm('Закончить стрим?') && ST.stop()) : ST.leave();
      else if(c === 'send') ST.say();
      else if(c === 'heart'){ ST.out({t:'h'}); heartFly(room); }
      else if(c === 'unmute' && ST.w && ST.w.pc) playInto(room, ST.w.pc.remote);
      else if(c === 'swap') ST.swap();
      else if(c === 'mic') ST.toggleMic();
    });
    $('.r-input input', room).addEventListener('keydown', e => e.key === 'Enter' && ST.say());
    if(host){ const v = $('.r-video', room); v.srcObject = ST.me.stream; v.play().catch(() => {}); }
    ST.render();
  },
  render(){
    const room = $('#room'); if(!room || !room.classList.contains('stream')) return;
    if(ST.me){
      $('.r-count', room).textContent = `👀 ${ST.viewers()} · ${fmtDur((Date.now() - ST.me.t0) / 1000)}`;
      $('.r-ph', room).classList.add('hidden');
      const mic = ST.me.stream.getAudioTracks().some(t => t.enabled);
      $('.r-ctrls', room).innerHTML = `<button class="cbtn ${mic ? '' : 'off'}" data-r="mic" title="Микрофон">${mic ? '🎙️' : '🔇'}</button>
        <button class="cbtn" data-r="swap" title="${ST.me.src === 'screen' ? 'Показать камеру' : 'Показать экран'}">${ST.me.src === 'screen' ? '📷' : '🖥️'}</button>
        <button class="btn warn nextbtn" data-r="close">Закончить эфир</button>`;
    } else if(ST.w){
      const w = ST.w;
      $('.r-title', room).textContent = '🔴 ' + (w.title || 'Стрим');
      $('.r-count', room).textContent = w.n ? `👀 ${w.n}` : '';
      const live = w.pc && w.pc.connectionState === 'connected';
      $('.r-ph', room).classList.toggle('hidden', live);
      $('.r-ph', room).innerHTML = `<div class="r-ava spin">📡</div><b>${w.full ? 'Стрим заполнен 😕' : w.ended ? 'Стрим закончился' : 'Подключаемся к эфиру…'}</b>`;
      $('.r-ctrls', room).innerHTML = `<button class="cbtn" data-r="heart" title="Сердечко">💖</button><button class="btn sec nextbtn" data-r="close">Выйти</button>`;
    }
  },
  out(o){ const sid = ST.me ? ST.me.sid : ST.w && ST.w.sid; if(sid) pubj('ls/' + sid + '/c', Object.assign({n:ME.name, a:ME.ava}, o)); },
  say(){ const inp = $('#room .r-input input'); const v = inp.value.trim(); if(!v) return; inp.value = ''; ST.out({t:'c', x:v.slice(0, 200)}); },
  async on(p, o){
    const sid = p[1], room = $('#room');
    if(p[2] === 'c'){
      if(o.t === 'c'){ roomMsg(room, `<b>${esc(String(o.a || '🙂').slice(0, 4))} ${esc(String(o.n || '').slice(0, 24))}:</b> ${esc(String(o.x || '').slice(0, 200))}`); }
      else if(o.t === 'h' && room) heartFly(room);
      else if(o.t === 'n' && ST.w && ST.w.sid === sid){ ST.w.n = o.n; ST.w.title = o.title; ST.w.last = Date.now(); ST.render(); }
      else if(o.t === 'end' && ST.w && ST.w.sid === sid){ ST.w.ended = true; if(ST.w.pc) ST.w.pc.close(); roomMsg(room, 'Стрим закончился 👋', 'sys'); ST.render(); }
      return;
    }
    const s = ST.me;
    if(s && sid === s.sid){
      if(p[2] === 'j' && /^[A-Z0-9]{8,16}$/.test(o.vid || '')){
        const v = s.viewers.get(o.vid);
        if(v){ if(v.offer && !v.pc.remoteDescription) pubj('ls/' + sid + '/v/' + o.vid, {t:'offer', sdp:v.offer}); return; }
        if(s.viewers.size >= ST_MAX){ pubj('ls/' + sid + '/v/' + o.vid, {t:'full'}); return; }
        const pc = new RTCPeerConnection(RTC_CFG), nv = {pc, name:String(o.name || '').slice(0, 24)};
        s.viewers.set(o.vid, nv);
        for(const t of s.stream.getTracks()) pc.addTrack(t, s.stream);
        pc.onconnectionstatechange = () => { if(['failed', 'closed'].includes(pc.connectionState)){ s.viewers.delete(o.vid); } ST.render();
          if(pc.connectionState === 'connected') roomMsg(room, `👋 ${esc(nv.name)} смотрит`, 'sys'); };
        nv.offer = await makeOffer(pc);
        pubj('ls/' + sid + '/v/' + o.vid, {t:'offer', sdp:nv.offer});
      }
      else if(p[2] === 'h'){
        const v = s.viewers.get(o.vid); if(!v) return;
        if(o.t === 'answer' && !v.pc.remoteDescription) await v.pc.setRemoteDescription({type:'answer', sdp:o.sdp}).catch(() => {});
        if(o.t === 'bye'){ try { v.pc.close(); } catch(e){} s.viewers.delete(o.vid); ST.render(); }
      }
      return;
    }
    const w = ST.w;
    if(w && sid === w.sid && p[2] === 'v' && p[3] === w.vid){
      if(o.t === 'full'){ w.full = true; ST.render(); return; }
      if(o.t === 'offer'){
        if(w.pc && w.answer){ pubj('ls/' + sid + '/h', {t:'answer', vid:w.vid, sdp:w.answer}); return; }
        if(w.pc) return;
        w.pc = rtcPeer(remote => playInto(room, remote));
        w.pc.onconnectionstatechange = () => ST.render();
        w.answer = await makeAnswer(w.pc, o.sdp);
        pubj('ls/' + sid + '/h', {t:'answer', vid:w.vid, sdp:w.answer});
      }
    }
  },
  watch(sid){
    if(ST.w) ST.leave();
    ST.w = {sid, vid:rid(12), title:'', n:0, last:Date.now()};
    const fr = Object.keys(LIVE_FR).find(f => LIVE_FR[f].sid === sid), li = ST.list.get(sid);
    ST.w.title = (fr && LIVE_FR[fr].title) || (li && li.title) || '';
    dsub('ls/' + sid + '/v/' + ST.w.vid); dsub('ls/' + sid + '/c');
    ST.show();
    const w = ST.w, join = () => { if(ST.w !== w) return clearInterval(w.iv);
      if(!w.pc || w.pc.connectionState !== 'connected') { if(!w.answer) pubj('ls/' + sid + '/j', {vid:w.vid, name:ME.name}); }
      if(Date.now() - w.last > 25000 && !w.ended){ w.ended = true; ST.render(); } };
    join(); w.iv = setInterval(join, 3000);
    roomMsg($('#room'), 'Будь вежлив(а) в чате стрима 🙂', 'sys');
  },
  leave(){
    const w = ST.w; if(!w) return;
    pubj('ls/' + w.sid + '/h', {t:'bye', vid:w.vid});
    clearInterval(w.iv); if(w.pc) try { w.pc.close(); } catch(e){}
    dunsub('ls/' + w.sid + '/v/' + w.vid); dunsub('ls/' + w.sid + '/c');
    ST.w = null; const r = $('#room'); if(r) r.remove();
  },
  async swap(){
    const s = ST.me; if(!s) return;
    let track;
    try {
      if(s.src === 'screen'){ const st = await camMic(true, false); track = st.getVideoTracks()[0]; s.src = 'cam'; }
      else { if(!navigator.mediaDevices.getDisplayMedia){ toast('На этом устройстве нельзя показать экран'); return; } const st = await navigator.mediaDevices.getDisplayMedia({video:true}); track = st.getVideoTracks()[0]; s.src = 'screen'; }
    } catch(e){ return; }
    const old = s.stream.getVideoTracks()[0]; old.onended = null; s.stream.removeTrack(old); old.stop(); s.stream.addTrack(track);
    track.onended = () => { if(ST.me === s && s.src === 'screen') ST.swap(); };
    for(const v of s.viewers.values()) for(const sn of v.pc.getSenders()) if(sn.track && sn.track.kind === 'video') await sn.replaceTrack(track).catch(() => {});
    const vi = $('#room .r-video'); vi.srcObject = null; vi.srcObject = s.stream; vi.play().catch(() => {});
    ST.render();
  },
  toggleMic(){ const s = ST.me; if(!s) return; s.stream.getAudioTracks().forEach(t => t.enabled = !t.enabled); ST.render(); },
  stop(){
    const s = ST.me; if(!s) return;
    pubj('ls/' + s.sid + '/c', {t:'end'});
    if(s.vis === 'all') pub('live/' + s.sid, '', true);
    for(const fid in FR) if(isOnline(fid)) wire(fid, {t:'live', sid:s.sid, on:false});
    clearInterval(s.iv); clearInterval(s.cnt);
    for(const v of s.viewers.values()) try { v.pc.close(); } catch(e){}
    s.stream.getTracks().forEach(t => t.stop()); ST.mic = null;
    ['j', 'h', 'c'].forEach(x => dunsub('ls/' + s.sid + '/' + x));
    ST.me = null; const r = $('#room'); if(r) r.remove();
    toast('Эфир закончен');
  },
};
function liveFriend(fid, o){
  if(o.on && /^[A-Z0-9]{8,16}$/.test(o.sid || '')){ const isNew = !LIVE_FR[fid] || Date.now() - LIVE_FR[fid].ts > 70000; LIVE_FR[fid] = {sid:o.sid, title:String(o.title || '').slice(0, 40), ts:Date.now()};
    if(isNew){ toast(`🔴 ${FR[fid].name} в эфире: ${LIVE_FR[fid].title}`, 4000); renderList(); } }
  else { delete LIVE_FR[fid]; renderList(); }
  ST.refresh();
}
setInterval(() => { if(ST.me) ST.render(); }, 1000);
addEventListener('pagehide', () => { if(ST.me && ST.me.vis === 'all') pub('live/' + ST.me.sid, '', true); if(RL.s && RL.s.phase === 'chat') RL.out({t:'bye'}); });

// ============================================================ install the app (home screen / desktop)
let INSTALL = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; renderInstall(); });
addEventListener('appinstalled', () => { INSTALL = null; renderInstall(); toast('Приложение установлено! 🎉'); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function renderInstall(){ const b = $('#installBtn'); if(b) b.classList.toggle('hidden', isStandalone()); }
async function installApp(){
  if(INSTALL){ INSTALL.prompt(); const r = await INSTALL.userChoice.catch(() => null); INSTALL = null; if(r && r.outcome === 'accepted') toast('Устанавливаем… 📲'); return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), mac = /Macintosh/.test(ua) && !ios, safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR|YaBrowser/.test(ua);
  const how = ios ? `<li>Нажми кнопку <b>«Поделиться»</b> <span class="kbd">⬆️</span> внизу экрана.</li><li>Выбери <b>«На экран „Домой“»</b>.</li><li>Нажми <b>«Добавить»</b> — значок появится на экране.</li>`
    : mac && safari ? `<li>В меню сверху нажми <b>Файл</b>.</li><li>Выбери <b>«Добавить в Dock»</b>.</li><li>Значок чата появится в Dock, как обычная программа.</li>`
    : /Android/.test(ua) ? `<li>Нажми <b>⋮</b> (три точки) в углу браузера.</li><li>Выбери <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</li>`
    : `<li>Открой чат в <b>Chrome</b> или <b>Edge</b>.</li><li>Справа в адресной строке нажми значок <b>«Установить»</b> <span class="kbd">⊕</span> (или меню <b>⋮ → Сохранить и поделиться → Установить</b>).</li><li>Чат откроется в своём окне, а значок появится на рабочем столе.</li>`;
  modal(`<h2>📲 Установить приложение</h2><p>Братский чат можно поставить на рабочий стол или экран телефона — он будет открываться как обычное приложение.</p><ol class="how">${how}</ol>`);
}

// sidebar buttons
$('#grpBtn').onclick = () => newGroup();
$('#rlBtn').onclick = () => RL.open();
$('#stBtn').onclick = () => ST.open();
$('#installBtn').onclick = () => installApp();
renderInstall();
