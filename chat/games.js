'use strict';
// ============================================================ mini-games
// With a friend: the whole list of moves is sent with every move and again every few seconds,
// so a lost relay message does not break the game. Solo: the pet catches falling stars.
const GAMES = [
  {id:'ttt',   n:'Крестики-нолики', ic:'❌⭕', d:'Собери три в ряд'},
  {id:'rps',   n:'Камень, ножницы, бумага', ic:'✊✌️✋', d:'До двух побед'},
  {id:'c4',    n:'Четыре в ряд', ic:'🔴🟡', d:'Бросай фишки, собери четыре'},
  {id:'stars', n:'Звездопад', ic:'⭐️🐾', d:'Один: лови звёзды питомцем', solo:true},
];
let G = null;            // the game with a friend now: {gid, game, fid, me:0|1, moves:[], over, t}
const GINV = {};         // invites we sent: gid -> {fid, game, t}

function gamesMenu(){
  const fid = CUR && FR[CUR] ? CUR : null;
  const m = modal(`<h2>🎮 Мини-игры</h2><p>${fid ? `Играй с ${esc(FR[fid].name)} прямо в чате! За победу — монетки 🪙 (до 5 игр в день).` : 'Открой чат с другом, чтобы играть вместе.'}</p>
    <div class="glist">${GAMES.map(g => `<button class="gitem ${!g.solo && !fid ? 'lock' : ''}" data-g="${g.id}"><span class="gic">${g.ic}</span><b>${g.n}</b><small>${g.d}</small></button>`).join('')}</div>`);
  m.querySelector('.glist').onclick = e => {
    const b = e.target.closest('[data-g]'); if(!b) return;
    const g = GAMES.find(x => x.id === b.dataset.g);
    if(g.solo){ m.remove(); starGame(); return; }
    if(!fid){ toast('Сначала открой чат с другом'); return; }
    if(!isOnline(fid)){ toast(`${FR[fid].name} сейчас не в сети. Играть можно, когда вы оба онлайн`); return; }
    m.remove(); gInvite(fid, g.id);
  };
}
function gInvite(fid, game){
  if(G && !G.over){ toast('Сначала доиграй текущую игру'); return; }
  const gid = rid(10); GINV[gid] = {fid, game, t:Date.now()};
  const send = () => { const i = GINV[gid]; if(!i) return; if(Date.now() - i.t > 60000){ delete GINV[gid]; gWaitClose(); toast(`${FR[fid].name} не ответил(а)`); return; } wire(fid, {t:'g', a:'inv', gid, game}); setTimeout(send, 3000); };
  send();
  const g = GAMES.find(x => x.id === game);
  const m = modal(`<div class="gwait"><div class="r-ava spin">${g.ic.slice(0, 2)}</div><h2>${g.n}</h2><p>Ждём, когда ${esc(FR[fid].name)} примет приглашение…</p></div>`, () => { delete GINV[gid]; wire(fid, {t:'g', a:'bye', gid}); });
  m.id = 'gWait';
}
const gWaitClose = () => { const w = $('#gWait'); if(w) w.remove(); };

function gameMsg(fid, o){
  if(!o.gid || typeof o.gid !== 'string') return;
  const game = GAMES.find(x => x.id === o.game);
  if(o.a === 'inv' && game){
    if(G && G.gid === o.gid) return;
    if(G && !G.over) { wire(fid, {t:'g', a:'busy', gid:o.gid}); return; }
    if($('#gInv_' + o.gid)) return;
    ping();
    const m = modal(`<div class="gwait"><div class="r-ava">${game.ic.slice(0, 2)}</div><h2>${esc(FR[fid].name)} зовёт играть!</h2><p><b>${game.n}</b> — ${game.d}</p>
      <div class="btns"><button class="btn sec" data-no>Не сейчас</button><button class="btn" data-yes>Играть! 🎮</button></div></div>`);
    m.id = 'gInv_' + o.gid;
    m.querySelector('[data-yes]').onclick = () => { m.remove(); gStart({gid:o.gid, game:o.game, fid, me:1, moves:[], over:false}); wire(fid, {t:'g', a:'acc', gid:o.gid, game:o.game}); };
    m.querySelector('[data-no]').onclick = () => { m.remove(); wire(fid, {t:'g', a:'no', gid:o.gid}); };
    setTimeout(() => m.remove(), 60000);
    return;
  }
  if(o.a === 'acc' && GINV[o.gid] && GINV[o.gid].fid === fid){ const i = GINV[o.gid]; delete GINV[o.gid]; gWaitClose(); gStart({gid:o.gid, game:i.game, fid, me:0, moves:[], over:false}); gSend(); return; }
  if(o.a === 'no' && GINV[o.gid]){ delete GINV[o.gid]; gWaitClose(); toast(`${FR[fid].name} сейчас не хочет играть`); return; }
  if(o.a === 'busy' && GINV[o.gid]){ delete GINV[o.gid]; gWaitClose(); toast(`${FR[fid].name} уже играет`); return; }
  if(!G || G.gid !== o.gid || G.fid !== fid) return;
  if(o.a === 'bye'){ if(!G.over){ G.over = true; G.quit = true; toast(`${FR[fid].name} вышел(а) из игры`); gRender(); } return; }
  if(o.a === 'st' && G.game === 'rps' && Array.isArray(o.pk)){
    G.pk = G.pk || [[], []]; const other = 1 - G.me, list = o.pk.filter(c => RPS[c]).slice(0, 12);
    if(list.length > G.pk[other].length){ G.pk[other] = list; G.t = Date.now(); gCheck(); gRender(); tick(); }
    return;
  }
  if(o.a === 'st' && Array.isArray(o.moves) && o.moves.length > G.moves.length){
    const ok = o.moves.slice(0, G.moves.length).every((m, i) => JSON.stringify(m) === JSON.stringify(G.moves[i]));
    if(!ok) return;
    G.moves = o.moves.slice(0, 60); G.t = Date.now(); gCheck(); gRender(); tick();
  }
}
function gStart(g){ G = g; G.t = Date.now(); gRender(); }
function gSend(){ if(G) wire(G.fid, {t:'g', a:'st', gid:G.gid, moves:G.moves, pk:G.pk ? G.pk[G.me] : undefined}); }
setInterval(() => { if(G && !G.over && isOnline(G.fid) && Date.now() - G.t < 600000) gSend(); }, 3000);

// ---- rules
const TTT_L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function gState(){
  const g = G, mv = g.moves;
  if(g.game === 'ttt'){
    const b = Array(9).fill(-1); mv.forEach((c, i) => b[c] = i % 2);
    for(const l of TTT_L) if(b[l[0]] >= 0 && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return {b, win:b[l[0]], line:l, turn:-1};
    if(mv.length >= 9) return {b, win:-2, turn:-1};
    return {b, win:-1, turn:mv.length % 2};
  }
  if(g.game === 'c4'){
    const b = Array.from({length:6}, () => Array(7).fill(-1)); let last = null;
    mv.forEach((c, i) => { for(let r = 5; r >= 0; r--) if(b[r][c] < 0){ b[r][c] = i % 2; last = [r, c]; break; } });
    const at = (r, c) => r >= 0 && r < 6 && c >= 0 && c < 7 ? b[r][c] : -9;
    for(let r = 0; r < 6; r++) for(let c = 0; c < 7; c++){ const p = b[r][c]; if(p < 0) continue;
      for(const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) if([1, 2, 3].every(k => at(r + dr * k, c + dc * k) === p)) return {b, win:p, line:[0, 1, 2, 3].map(k => [r + dr * k, c + dc * k]), turn:-1, last}; }
    if(mv.length >= 42) return {b, win:-2, turn:-1, last};
    return {b, win:-1, turn:mv.length % 2, last};
  }
  // rps: both choose at the same time, so each player's picks are kept separately: pk[0], pk[1]
  const pk = g.pk || [[], []], rounds = [], score = [0, 0];
  const n = Math.min(pk[0].length, pk[1].length);
  let i = 0;
  for(; i < n && score[0] < 2 && score[1] < 2; i++){ const r = rpsWin(pk[0][i], pk[1][i]); rounds.push({a:pk[0][i], b:pk[1][i], r}); if(r >= 0) score[r]++; }
  const pend = [pk[0].length > i ? pk[0][i] : null, pk[1].length > i ? pk[1][i] : null];
  const win = score[0] >= 2 ? 0 : score[1] >= 2 ? 1 : -1;
  return {rounds, pend, score, win, turn:-1};
}
const RPS = {r:'✊', s:'✌️', p:'✋'}, RPSN = {r:'Камень', s:'Ножницы', p:'Бумага'};
function rpsWin(a, b){ if(a === b) return -1; return (a === 'r' && b === 's') || (a === 's' && b === 'p') || (a === 'p' && b === 'r') ? 0 : 1; }
function gMove(m){
  const g = G; if(!g || g.over) return;
  const st = gState();
  if(g.game === 'rps'){ if(st.pend[g.me] || !RPS[m]) return; g.pk = g.pk || [[], []]; g.pk[g.me].push(m); }
  else { if(st.turn !== g.me) { toast('Сейчас ход соперника'); return; }
    if(g.game === 'ttt' && st.b[m] >= 0) return;
    if(g.game === 'c4' && st.b[0][m] >= 0) return;
    g.moves.push(m); }
  g.t = Date.now(); tick(); gSend(); gCheck(); gRender();
}
function gCheck(){
  const g = G, st = gState(); if(g.over || st.win === -1) return;
  g.over = true; g.result = st.win;
  const won = st.win === g.me, draw = st.win === -2;
  const d = today(); if(W.gday !== d){ W.gday = d; W.gn = 0; }
  let pay = 0; if(W.gn < 5 && (won || draw)){ pay = won ? 5 : 2; W.gn++; W.coins += pay; saveW(); }
  if(won){ confetti(); beep(660, 0, .15); beep(880, .15, .15); beep(1320, .3, .3); }
  g.msg = won ? `🏆 Победа!${pay ? ` +${pay} 🪙` : ''}` : draw ? `🤝 Ничья${pay ? ` +${pay} 🪙` : ''}` : `😅 ${FR[g.fid].name} победил(а). В следующий раз повезёт!`;
}
function gRender(){
  const g = G; if(!g) return;
  let m = $('#gameUi');
  if(!m){ m = modal('<div id="gBody"></div>', () => { if(G && !G.over) wire(G.fid, {t:'g', a:'bye', gid:G.gid}); G = null; }); m.id = 'gameUi'; m.querySelector('.card').classList.add('gamecard');
    m.addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if(b) gMove(b.dataset.mv.length === 1 && /\d/.test(b.dataset.mv) ? +b.dataset.mv : b.dataset.mv);
      if(e.target.closest('[data-again]')){ const f = G.fid, gm = G.game; m.remove(); G = null; gInvite(f, gm); } }); }
  const st = gState(), game = GAMES.find(x => x.id === g.game), f = FR[g.fid];
  const myName = ME.name, them = f.name;
  const status = g.over ? (g.quit ? 'Соперник вышел' : g.msg) : g.game === 'rps' ? (st.pend[g.me] ? `Ты выбрал(а) ${RPS[st.pend[g.me]]}. Ждём ${esc(them)}…` : 'Выбирай!')
    : st.turn === g.me ? '👉 Твой ход!' : `⏳ Ходит ${esc(them)}…`;
  let board = '';
  if(g.game === 'ttt'){
    const mark = p => p < 0 ? '' : (p === 0 ? '❌' : '⭕');
    board = `<div class="ttt">${st.b.map((p, i) => `<button data-mv="${i}" class="${st.line && st.line.includes(i) ? 'winc' : ''}" ${p >= 0 || g.over ? 'disabled' : ''}>${mark(p)}</button>`).join('')}</div>
      <div class="gwho"><span>❌ ${esc(g.me === 0 ? myName : them)}</span><span>⭕ ${esc(g.me === 1 ? myName : them)}</span></div>`;
  } else if(g.game === 'c4'){
    const isWin = (r, c) => st.line && st.line.some(([a, b]) => a === r && b === c);
    board = `<div class="c4">${[0,1,2,3,4,5,6].map(c => `<button class="col" data-mv="${c}" ${g.over || st.b[0][c] >= 0 ? 'disabled' : ''}>${[0,1,2,3,4,5].map(r => `<i class="${st.b[r][c] === 0 ? 'p0' : st.b[r][c] === 1 ? 'p1' : ''} ${isWin(r, c) ? 'winc' : ''} ${st.last && st.last[0] === r && st.last[1] === c ? 'drop' : ''}"></i>`).join('')}</button>`).join('')}</div>
      <div class="gwho"><span>🔴 ${esc(g.me === 0 ? myName : them)}</span><span>🟡 ${esc(g.me === 1 ? myName : them)}</span></div>`;
  } else {
    const mine = g.me, other = 1 - g.me;
    board = `<div class="rpsscore"><b>${esc(myName)} ${st.score[mine]}</b> : <b>${st.score[other]} ${esc(them)}</b></div>
      <div class="rpsrounds">${st.rounds.map(r => { const a = mine === 0 ? r.a : r.b, b = mine === 0 ? r.b : r.a, res = r.r === -1 ? 'ничья' : r.r === mine ? 'ты выиграл(а)' : 'проиграл(а)';
        return `<div><span>${RPS[a]}</span> против <span>${RPS[b]}</span> — ${res}</div>`; }).join('') || '<div>Раунд 1. Выбирай тайно — соперник увидит, когда вы оба выберете.</div>'}</div>
      <div class="rpsbtns">${['r', 's', 'p'].map(c => `<button data-mv="${c}" ${g.over || st.pend[mine] ? 'disabled' : ''} class="${st.pend[mine] === c ? 'on' : ''}"><span>${RPS[c]}</span>${RPSN[c]}</button>`).join('')}</div>`;
  }
  $('#gBody', m).innerHTML = `<h2>${game.ic} ${game.n}</h2><div class="gstatus ${g.over ? 'over' : ''}">${status}</div>${board}
    ${g.over ? `<div class="btns"><button class="btn sec" data-x="1">Закрыть</button><button class="btn" data-again>Ещё раз! 🔁</button></div>` : ''}`;
}

// ============================================================ solo: the pet catches falling stars
function starGame(){
  const fid = CUR && FR[CUR] ? CUR : Object.keys(FR)[0];
  const pet = fid ? petOf(fid) : {sp:'cat', wear:{}}, stage = fid ? Math.max(1, stats(fid).stage) : 2;
  const d = today(); if(W.sday !== d){ W.sday = d; W.sgot = 0; }
  const m = modal(`<h2>⭐️ Звездопад</h2><p>Двигай питомца пальцем, мышкой или стрелками. ⭐️ = 1 очко, 🌟 = 3, 💣 — минус жизнь. Каждые 5 очков — 🪙 (до 30 в день).</p>
    <div class="sgame" id="sg"><div class="shud"><span id="sgS">0</span><span id="sgL">❤️❤️❤️</span><span id="sgT">30</span></div><div class="spet" id="sgP">${petSVG(pet.sp, stage, false, pet.wear)}</div>
      <div class="sstart" id="sgGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; });
  const box = $('#sg', m), petEl = $('#sgP', m);
  let run = false, px = .5, score = 0, lives = 3, t0 = 0, items = [], last = 0, spawn = 0;
  const W0 = () => box.clientWidth, H0 = () => box.clientHeight;
  const move = x => { const r = box.getBoundingClientRect(); px = Math.max(.08, Math.min(.92, (x - r.left) / r.width)); };
  box.addEventListener('pointermove', e => move(e.clientX)); box.addEventListener('pointerdown', e => move(e.clientX));
  const key = e => { if(e.key === 'ArrowLeft') px = Math.max(.08, px - .07); if(e.key === 'ArrowRight') px = Math.min(.92, px + .07); };
  addEventListener('keydown', key);
  const end = () => {
    run = false; removeEventListener('keydown', key);
    const coins = Math.min(Math.floor(score / 5), Math.max(0, 30 - W.sgot)); W.sgot += coins; W.coins += coins; saveW();
    if(score >= 20) confetti();
    $('#sgGo', m).classList.remove('hidden');
    $('#sgGo', m).innerHTML = `<div class="sres"><b>${score} ${plural(score, 'очко', 'очка', 'очков')}!</b><span>${coins ? `+${coins} 🪙` : W.sgot >= 30 ? 'Монетки на сегодня собраны 🙂' : 'Набери 5 очков, чтобы получить монетку'}</span></div><button class="btn">Ещё раз 🔁</button>`;
    items.forEach(i => i.el.remove()); items = [];
  };
  const frame = t => {
    if(!run || !document.body.contains(box)) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const left = 30 - (t - t0) / 1000; $('#sgT', m).textContent = Math.max(0, Math.ceil(left));
    if(left <= 0 || lives <= 0) return end();
    petEl.style.left = (px * W0() - petEl.offsetWidth / 2) + 'px';
    spawn -= dt; if(spawn <= 0){ spawn = .45 - Math.min(.25, (30 - left) / 120); const r = Math.random(), k = r < .14 ? 'bomb' : r < .26 ? 'big' : 'star';
      const el = document.createElement('span'); el.className = 'sitem'; el.textContent = k === 'bomb' ? '💣' : k === 'big' ? '🌟' : '⭐️'; box.appendChild(el);
      items.push({el, k, x:.06 + Math.random() * .88, y:-30, v:140 + Math.random() * 90 + (30 - left) * 5}); }
    const py = H0() - 70;
    for(const it of items){ it.y += it.v * dt; it.el.style.transform = `translate(${it.x * W0() - 16}px, ${it.y}px)`;
      if(it.y > py - 30 && it.y < py + 30 && Math.abs(it.x - px) * W0() < 46){ it.hit = true;
        if(it.k === 'bomb'){ lives--; beep(160, 0, .25, .12, 'square'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
        else { score += it.k === 'big' ? 3 : 1; beep(it.k === 'big' ? 1320 : 990, 0, .08, .05); petEl.classList.remove('yum'); void petEl.offsetWidth; petEl.classList.add('yum'); }
        $('#sgS', m).textContent = score; $('#sgL', m).textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(3 - Math.max(0, lives)); }
      if(it.hit || it.y > H0()) it.el.remove(); }
    items = items.filter(i => !i.hit && i.y <= H0());
    requestAnimationFrame(frame);
  };
  $('#sgGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; lives = 3; $('#sgS', m).textContent = 0; $('#sgL', m).textContent = '❤️❤️❤️';
    $('#sgGo', m).classList.add('hidden'); run = true; t0 = last = performance.now(); spawn = 0; addEventListener('keydown', key); requestAnimationFrame(frame); };
}
