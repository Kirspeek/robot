'use strict';
// ============================================================ mini-games
// With a friend: the whole list of moves is sent with every move and again every few seconds,
// so a lost relay message does not break the game. Solo: the pet catches falling stars.
const GAMES = [
  {id:'ttt',   n:'Крестики-нолики', ic:'❌⭕', d:'Собери три в ряд'},
  {id:'rps',   n:'Камень, ножницы, бумага', ic:'✊✌️✋', d:'До двух побед'},
  {id:'c4',    n:'Четыре в ряд', ic:'🔴🟡', d:'Бросай фишки, собери четыре'},
  {id:'dots',  n:'Точки и квадратики', ic:'🟥🟦', d:'Замкни квадрат — ходи ещё раз'},
  {id:'mem',   n:'Найди пару', ic:'🐶🐱', d:'Открывай карточки, ищи пары'},
  {id:'nim',   n:'Последняя конфета', ic:'🍬🍬', d:'Бери 1–3. Взял последнюю — проиграл'},
  {id:'stars', n:'Звездопад', ic:'⭐️🐾', d:'Лови звёзды питомцем', solo:true},
  {id:'snake', n:'Змейка', ic:'🐍🍎', d:'Ешь яблоки, не врежься', solo:true},
  {id:'mole',  n:'Поймай крота', ic:'🐹🔨', d:'Жми на кротов, не на бомбы', solo:true},
  {id:'jump',  n:'Прыг-скок', ic:'🐾🌵', d:'Питомец прыгает через кактусы', solo:true},
];
const SOLO = {stars:() => starGame(), snake:() => snakeGame(), mole:() => moleGame(), jump:() => jumpGame()};
let G = null;            // the game with a friend now: {gid, game, fid, me:0|1, moves:[], over, t}
const GINV = {};         // invites we sent: gid -> {fid, game, t}

function gamesMenu(){
  const fid = CUR && FR[CUR] ? CUR : null;
  const m = modal(`<h2>🎮 Мини-игры</h2><p>${fid ? `Играй с ${esc(FR[fid].name)} прямо в чате! За победу — монетки 🪙 (до 5 игр в день).` : 'Открой чат с другом, чтобы играть вместе.'}</p>
    <h3 class="ghead">👫 С другом</h3><div class="glist">${GAMES.filter(g => !g.solo).map(gItem(fid)).join('')}</div>
    <h3 class="ghead">🙋 Одному</h3><div class="glist">${GAMES.filter(g => g.solo).map(gItem(fid)).join('')}</div>`);
  m.querySelector('.card').onclick = e => {
    const b = e.target.closest('[data-g]'); if(!b) return;
    const g = GAMES.find(x => x.id === b.dataset.g);
    if(g.solo){ m.remove(); SOLO[g.id](); return; }
    if(!fid){ toast('Сначала открой чат с другом'); return; }
    if(!isOnline(fid)){ toast(`${FR[fid].name} сейчас не в сети. Играть можно, когда вы оба онлайн`); return; }
    m.remove(); gInvite(fid, g.id);
  };
}
const gItem = fid => g => `<button class="gitem ${!g.solo && !fid ? 'lock' : ''}" data-g="${g.id}"><span class="gic">${g.ic}</span><b>${g.n}</b><small>${g.d}</small></button>`;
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
  if(o.a === 'st' && Array.isArray(o.moves) && o.moves.length > G.moves.length && o.moves.length <= 600 && o.moves.every(x => Number.isInteger(x) && x >= 0 && x < 100)){
    const ok = o.moves.slice(0, G.moves.length).every((m, i) => JSON.stringify(m) === JSON.stringify(G.moves[i]));
    if(!ok) return;
    G.moves = o.moves.slice(); G.t = Date.now(); gCheck(); gRender(); tick();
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
  if(g.game === 'dots'){
    // 3x3 boxes: edges 0..11 are horizontal (row r 0..3, col c 0..2), 12..23 vertical (row r 0..2, col c 0..3)
    const N = 3, H = N * (N + 1), E = 2 * H, own = Array(E).fill(-1), box = Array(N * N).fill(-1); let turn = 0;
    const sides = i => { const r = Math.floor(i / N), c = i % N; return [r * N + c, (r + 1) * N + c, H + r * (N + 1) + c, H + r * (N + 1) + c + 1]; };
    for(const e of mv){ if(!(e >= 0 && e < E) || own[e] >= 0) continue; own[e] = turn; let got = false;
      for(let i = 0; i < N * N; i++) if(box[i] < 0 && sides(i).every(x => own[x] >= 0)){ box[i] = turn; got = true; }
      if(!got) turn = 1 - turn; }
    const score = [0, 1].map(p => box.filter(x => x === p).length), done = own.every(x => x >= 0);
    return {N, H, own, box, score, win:done ? (score[0] > score[1] ? 0 : 1) : -1, turn:done ? -1 : turn};
  }
  if(g.game === 'mem'){
    const deck = memDeck(g.gid), own = Array(16).fill(-1), score = [0, 0]; let turn = 0, first = -1, miss = null;
    for(const c of mv){ if(!(c >= 0 && c < 16) || own[c] >= 0 || c === first) continue; miss = null;
      if(first < 0){ first = c; continue; }
      if(deck[c] === deck[first]){ own[c] = own[first] = turn; score[turn]++; } else { miss = [first, c]; turn = 1 - turn; }
      first = -1; }
    const done = own.every(x => x >= 0);
    return {deck, own, first, miss, score, win:done ? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -2) : -1, turn:done ? -1 : turn};
  }
  if(g.game === 'nim'){
    let left = NIM0, turn = 0, lastBy = -1;
    for(const n of mv){ if(!(n >= 1 && n <= 3 && n <= left)) continue; left -= n; lastBy = turn; turn = 1 - turn; }
    return {left, win:left === 0 ? 1 - lastBy : -1, turn:left === 0 ? -1 : turn};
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
const NIM0 = 15;
const MEM_E = ['🐶', '🐱', '🦊', '🐸', '🐼', '🐙', '🦄', '🐝', '🍕', '🍩', '🚀', '⚽️', '🎸', '🌈', '🍉', '👾'];
function seeded(str){ let h = 1779033703 ^ str.length; for(const ch of str){ h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function shuffle(a, r){ for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// both players build the same deck from the game id
function memDeck(gid){ const r = seeded(gid), pick = shuffle(MEM_E.slice(), r).slice(0, 8); return shuffle(pick.concat(pick), r); }
const RPS = {r:'✊', s:'✌️', p:'✋'}, RPSN = {r:'Камень', s:'Ножницы', p:'Бумага'};
function rpsWin(a, b){ if(a === b) return -1; return (a === 'r' && b === 's') || (a === 's' && b === 'p') || (a === 'p' && b === 'r') ? 0 : 1; }
function gMove(m){
  const g = G; if(!g || g.over) return;
  const st = gState();
  if(g.game === 'rps'){ if(st.pend[g.me] || !RPS[m]) return; g.pk = g.pk || [[], []]; g.pk[g.me].push(m); }
  else { if(st.turn !== g.me) { toast('Сейчас ход соперника'); return; }
    if(g.game === 'ttt' && st.b[m] >= 0) return;
    if(g.game === 'c4' && st.b[0][m] >= 0) return;
    if(g.game === 'dots' && st.own[m] !== -1) return;
    if(g.game === 'mem' && (st.own[m] !== -1 || m === st.first)) return;
    if(g.game === 'nim' && !(m >= 1 && m <= Math.min(3, st.left))) return;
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
    m.addEventListener('click', e => { const b = e.target.closest('[data-mv]'); if(b && !b.disabled) gMove(/^\d+$/.test(b.dataset.mv) ? +b.dataset.mv : b.dataset.mv);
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
  } else if(g.game === 'dots'){
    const N = st.N, cl = p => p === 0 ? 'p0' : p === 1 ? 'p1' : '', ini = p => esc(((p === g.me ? myName : them) || '?').slice(0, 1).toUpperCase());
    let cells = '';
    for(let R = 0; R <= 2 * N; R++) for(let C = 0; C <= 2 * N; C++){
      const r = R >> 1, c = C >> 1;
      if(R % 2 === 0 && C % 2 === 0) cells += '<i class="dot"></i>';
      else if(R % 2 === 0){ const e = r * N + c; cells += `<button class="he ${cl(st.own[e])}" data-mv="${e}" ${st.own[e] >= 0 || g.over ? 'disabled' : ''}></button>`; }
      else if(C % 2 === 0){ const e = st.H + r * (N + 1) + c; cells += `<button class="ve ${cl(st.own[e])}" data-mv="${e}" ${st.own[e] >= 0 || g.over ? 'disabled' : ''}></button>`; }
      else { const b = st.box[r * N + c]; cells += `<i class="bx ${cl(b)}">${b < 0 ? '' : ini(b)}</i>`; }
    }
    board = `<div class="dots">${cells}</div>${gScore(st, '🟥', '🟦')}`;
  } else if(g.game === 'mem'){
    board = `<div class="mem">${st.deck.map((e, i) => { const miss = st.miss && st.miss.includes(i), up = st.own[i] >= 0 || i === st.first || miss;
      return `<button data-mv="${i}" class="${up ? 'up' : ''} ${st.own[i] === 0 ? 'p0' : st.own[i] === 1 ? 'p1' : ''} ${miss ? 'miss' : ''}" ${st.own[i] >= 0 || i === st.first || g.over ? 'disabled' : ''}>${up ? e : ''}</button>`; }).join('')}</div>${gScore(st, '🟥', '🟦')}`;
  } else if(g.game === 'nim'){
    board = `<div class="nim">${'<span>🍬</span>'.repeat(st.left)}${'<span class="gone">🍬</span>'.repeat(NIM0 - st.left)}</div>
      <div class="nimleft">Осталось конфет: <b>${st.left}</b></div>
      <div class="nimbtns">${[1, 2, 3].map(n => `<button class="btn" data-mv="${n}" ${g.over || n > st.left || st.turn !== g.me ? 'disabled' : ''}>Взять ${n}</button>`).join('')}</div>`;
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

function gScore(st, c0, c1){
  const g = G, nm = p => esc(p === g.me ? ME.name : FR[g.fid].name);
  return `<div class="gwho"><span>${c0} ${nm(0)}: <b>${st.score[0]}</b></span><span>${c1} ${nm(1)}: <b>${st.score[1]}</b></span></div>`;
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

// ============================================================ more solo games
// solo games share one daily limit of 30 coins (W.sday / W.sgot), like Звездопад
function soloPay(n){
  const d = today(); if(W.sday !== d){ W.sday = d; W.sgot = 0; }
  const c = Math.min(n, Math.max(0, 30 - W.sgot)); W.sgot += c; W.coins += c; saveW(); return c;
}
function soloRes(score, coins, per, word = ['очко', 'очка', 'очков']){
  if(score >= 20) confetti();
  return `<div class="sres"><b>${score} ${plural(score, ...word)}!</b><span>${coins ? `+${coins} 🪙` : W.sgot >= 30 ? 'Монетки на сегодня собраны 🙂' : `Набери ${per}, чтобы получить монетку`}</span></div><button class="btn">Ещё раз 🔁</button>`;
}
const myPet = () => { const fid = CUR && FR[CUR] ? CUR : Object.keys(FR)[0];
  return fid ? {...petOf(fid), stage:Math.max(1, stats(fid).stage)} : {sp:'cat', wear:{}, stage:2}; };

// ---- Змейка
function snakeGame(){
  let run = false;
  const key = e => { const k = {ArrowUp:'u', ArrowDown:'d', ArrowLeft:'l', ArrowRight:'r'}[e.key]; if(k && run){ e.preventDefault(); setDir(k); } };
  const m = modal(`<h2>🐍 Змейка</h2><p>Стрелки, свайп по полю или кнопки. Каждые 2 🍎 — 🪙.</p>
    <div class="snk"><canvas id="snC" width="360" height="360"></canvas><div class="shud"><span id="snS">🍎 0</span></div>
      <div class="sstart" id="snGo"><button class="btn">Играть ▶</button></div></div>
    <div class="padbtns"><i></i><button data-d="u">⬆️</button><i></i><button data-d="l">⬅️</button><button data-d="d">⬇️</button><button data-d="r">➡️</button></div>`,
    () => { run = false; removeEventListener('keydown', key); });
  const cv = $('#snC', m), cx = cv.getContext('2d'), N = 15, S = 24, D = {u:[0, -1], d:[0, 1], l:[-1, 0], r:[1, 0]};
  let snake, dir, ndir, food, score, last, spd;
  function setDir(k){ const a = D[k], b = D[dir]; if(!a || (a[0] === -b[0] && a[1] === -b[1])) return; ndir = k; }
  addEventListener('keydown', key);
  let sx = 0, sy = 0;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  cv.addEventListener('pointerup', e => { const dx = e.clientX - sx, dy = e.clientY - sy; if(Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); });
  m.querySelector('.padbtns').onclick = e => { const b = e.target.closest('[data-d]'); if(b && run) setDir(b.dataset.d); };
  const place = () => { let p; do p = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; while(snake.some(s => s[0] === p[0] && s[1] === p[1])); food = p; };
  const rr = (x, y, w, h, r) => { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); };
  function draw(){
    for(let i = 0; i < N; i++) for(let j = 0; j < N; j++){ cx.fillStyle = (i + j) % 2 ? '#bff0b4' : '#d3f8c9'; cx.fillRect(i * S, j * S, S, S); }
    cx.font = `${S - 3}px serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🍎', food[0] * S + S / 2, food[1] * S + S / 2 + 1);
    cx.lineWidth = 3; cx.strokeStyle = '#1d1a2e';
    for(let i = snake.length - 1; i >= 0; i--){ const [x, y] = snake[i];
      cx.fillStyle = i === 0 ? '#22a85a' : i % 2 ? '#3ccf6e' : '#57dd85'; rr(x * S + 2, y * S + 2, S - 4, S - 4, 7); cx.fill(); cx.stroke(); }
    const [hx, hy] = snake[0], [ex, ey] = D[dir];
    for(const s of [-1, 1]){ const px = hx * S + S / 2 + ex * 4 + (ey ? s * 5 : 0), py = hy * S + S / 2 + ey * 4 + (ex ? s * 5 : 0);
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(px, py, 3.6, 0, 7); cx.fill(); cx.fillStyle = '#1d1a2e'; cx.beginPath(); cx.arc(px + ex, py + ey, 1.8, 0, 7); cx.fill(); }
  }
  function stepG(){
    dir = ndir; const h = snake[0], n = [h[0] + D[dir][0], h[1] + D[dir][1]];
    if(n[0] < 0 || n[1] < 0 || n[0] >= N || n[1] >= N || snake.some((s, i) => i < snake.length - 1 && s[0] === n[0] && s[1] === n[1])) return end();
    snake.unshift(n);
    if(n[0] === food[0] && n[1] === food[1]){ score++; beep(990, 0, .07, .05); $('#snS', m).textContent = '🍎 ' + score; spd = Math.max(75, spd - 4); place(); }
    else snake.pop();
  }
  function end(){
    run = false; beep(160, 0, .25, .12, 'square');
    $('#snGo', m).classList.remove('hidden'); $('#snGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 2)), '2 🍎', ['яблоко', 'яблока', 'яблок']);
  }
  const frame = t => { if(!run || !document.body.contains(cv)) return; if(t - last >= spd){ last = t; stepG(); if(run) draw(); } requestAnimationFrame(frame); };
  snake = [[7, 7], [6, 7], [5, 7]]; dir = ndir = 'r'; place(); draw();
  $('#snGo', m).onclick = e => { if(!e.target.closest('.btn')) return;
    snake = [[7, 7], [6, 7], [5, 7]]; dir = ndir = 'r'; score = 0; spd = 170; place(); $('#snS', m).textContent = '🍎 0';
    $('#snGo', m).classList.add('hidden'); run = true; last = performance.now(); draw(); requestAnimationFrame(frame); };
}

// ---- Поймай крота
function moleGame(){
  let run = false, timer = null;
  const m = modal(`<h2>🐹 Поймай крота</h2><p>Жми на 🐹 (+1) и на редкого 🐿️ (+3). На 💣 не жми — минус жизнь! Каждые 5 очков — 🪙.</p>
    <div class="mole"><div class="shud"><span id="mlS">0</span><span id="mlL">❤️❤️❤️</span><span id="mlT">30</span></div>
      <div class="holes">${Array.from({length:9}, (_, i) => `<button class="hole" data-h="${i}"><span></span></button>`).join('')}</div>
      <div class="sstart" id="mlGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; clearInterval(timer); });
  const holes = [...m.querySelectorAll('.hole')], H = holes.map(() => null);
  let score = 0, lives = 3, t0 = 0, next = 0;
  const hud = () => { $('#mlS', m).textContent = score; $('#mlL', m).textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(3 - Math.max(0, lives)); };
  const show = i => { const h = H[i], sp = holes[i].firstChild; holes[i].classList.toggle('up', !!h); sp.textContent = h ? h.e : ''; };
  m.querySelector('.holes').addEventListener('pointerdown', e => {
    const b = e.target.closest('.hole'); if(!b || !run) return; const i = +b.dataset.h, h = H[i]; if(!h) return;
    H[i] = null; show(i); b.classList.remove('bonk'); void b.offsetWidth; b.classList.add('bonk');
    if(h.k === 'bomb'){ lives--; beep(160, 0, .25, .12, 'square'); const box = m.querySelector('.mole'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    else { score += h.k === 'gold' ? 3 : 1; beep(h.k === 'gold' ? 1320 : 880, 0, .08, .05); }
    hud(); if(lives <= 0) end();
  });
  function end(){
    run = false; clearInterval(timer); H.fill(null); holes.forEach((_, i) => show(i));
    $('#mlGo', m).classList.remove('hidden'); $('#mlGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 очков');
  }
  function tick(){
    if(!run || !document.body.contains(m)) return clearInterval(timer);
    const now = performance.now(), el = (now - t0) / 1000, left = 30 - el;
    $('#mlT', m).textContent = Math.max(0, Math.ceil(left)); if(left <= 0) return end();
    H.forEach((h, i) => { if(h && now > h.until){ H[i] = null; show(i); } });
    if(now >= next){
      const free = H.map((h, i) => h ? -1 : i).filter(i => i >= 0);
      if(free.length){ const i = free[Math.floor(Math.random() * free.length)], r = Math.random(), k = r < .18 ? 'bomb' : r < .28 ? 'gold' : 'mole';
        H[i] = {k, e:k === 'bomb' ? '💣' : k === 'gold' ? '🐿️' : '🐹', until:now + (k === 'gold' ? 650 : 1150) - el * 12}; show(i); }
      next = now + 650 - el * 13;
    }
  }
  $('#mlGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; lives = 3; hud(); H.fill(null); holes.forEach((_, i) => show(i));
    $('#mlGo', m).classList.add('hidden'); run = true; t0 = next = performance.now(); clearInterval(timer); timer = setInterval(tick, 50); };
}

// ---- Прыг-скок: the pet jumps over cactuses and rocks
function jumpGame(){
  let run = false;
  const pet = myPet();
  const key = e => { if((e.key === ' ' || e.key === 'ArrowUp') && run){ e.preventDefault(); jump(); } };
  const m = modal(`<h2>🌵 Прыг-скок</h2><p>Нажми на поле, пробел или ⬆️ — питомец прыгнет. Перепрыгивай 🌵 и 🪨, собирай ⭐️ (+3). Каждые 5 очков — 🪙.</p>
    <div class="jgame" id="jg"><div class="shud"><span id="jgS">0</span></div><div class="jground"></div>
      <div class="jpet" id="jgP">${petSVG(pet.sp, pet.stage, false, pet.wear)}</div>
      <div class="sstart" id="jgGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', key); });
  addEventListener('keydown', key);
  const box = $('#jg', m), petEl = $('#jgP', m), PX = 40, PW = 70, GROUND = 34;
  let y = 0, vy = 0, items = [], score = 0, speed = 0, last = 0, gap = 0, dist = 0;
  function jump(){ if(y <= 0.5){ vy = 720; beep(520, 0, .07, .04); } }
  box.addEventListener('pointerdown', e => { if(run && !e.target.closest('.sstart')) jump(); });
  function end(){
    run = false; beep(160, 0, .25, .12, 'square'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    $('#jgGo', m).classList.remove('hidden'); $('#jgGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 очков');
  }
  const frame = t => {
    if(!run || !document.body.contains(box)) return;
    const dt = Math.min(.04, (t - last) / 1000); last = t; const Wd = box.clientWidth;
    speed += dt * 9; dist += speed * dt;
    vy -= 2000 * dt; y = Math.max(0, y + vy * dt); if(y === 0) vy = Math.max(0, vy);
    petEl.style.transform = `translateY(${-y}px) rotate(${y > 0 ? -8 : 0}deg)`;
    gap -= speed * dt;
    if(gap <= 0){
      const r = Math.random(), k = r < .22 ? 'star' : r < .6 ? 'cactus' : 'rock';
      const el = document.createElement('span'); el.className = 'jitem ' + k; el.textContent = k === 'star' ? '⭐️' : k === 'cactus' ? '🌵' : '🪨'; box.appendChild(el);
      items.push({el, k, x:Wd + 10, h:k === 'star' ? 90 + Math.random() * 50 : 0});
      gap = (k === 'star' ? 120 : 0) + 260 + Math.random() * 260 + speed * .35;
    }
    for(const it of items){
      it.x -= speed * dt; it.el.style.transform = `translate(${it.x}px, ${-it.h}px)`;
      const over = it.x < PX + PW - 14 && it.x + 34 > PX + 14;
      if(it.k === 'star'){ if(over && Math.abs(y + 30 - it.h) < 50){ it.gone = true; score += 3; beep(1320, 0, .08, .05); } }
      else if(over && y < 30) return end();
      else if(!it.passed && it.x + 34 < PX){ it.passed = true; score++; }
      $('#jgS', m).textContent = score;
      if(it.gone || it.x < -60) it.el.remove();
    }
    items = items.filter(i => !i.gone && i.x >= -60);
    requestAnimationFrame(frame);
  };
  $('#jgGo', m).onclick = e => { if(!e.target.closest('.btn')) return;
    items.forEach(i => i.el.remove()); items = []; score = 0; y = vy = 0; speed = 300; gap = 300; dist = 0; $('#jgS', m).textContent = 0;
    $('#jgGo', m).classList.add('hidden'); run = true; last = performance.now(); requestAnimationFrame(frame); };
}
