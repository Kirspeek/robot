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
  {id:'rev',   n:'Переверни фишки', ic:'⚫⚪', d:'Зажми фишки соперника — они твои'},
  {id:'five',  n:'Пять в ряд', ic:'🔴🔵', d:'Большое поле, собери пять'},
  {id:'dice',  n:'Рискни кубиком', ic:'🎲💥', d:'Бросай, пока не выпадет 1. До 40'},
  {id:'guess', n:'Угадай число', ic:'🔢❓', d:'Кто первый угадает от 1 до 100'},
  {id:'dig',   n:'Клад', ic:'💎⛏️', d:'Копайте по очереди, ищите сокровища'},
  {id:'flood', n:'Захват красок', ic:'🎨🏰', d:'Выбирай цвет — захватывай поле'},
  {id:'chk',   n:'Шашки', ic:'⚪⚫', d:'Русские шашки: бей обязательно, дамки летают'},
  {id:'ttt9',  n:'Супер-крестики', ic:'❌⭕', d:'9 полей в одном. Ход решает, где играть дальше'},
  {id:'hex',   n:'Соты', ic:'⬢⬡', d:'Соедини свои края дорожкой из сот'},
  {id:'word',  n:'Угадай слово', ic:'🔤❓', d:'Называйте буквы, открывайте слово'},
  {id:'sea',   n:'Морской бой', ic:'🚢💥', d:'Найди и потопи корабли друга'},
  {id:'ladder', n:'Змеи и лестницы', ic:'🐍🪜', d:'Бросай кубик, лезь по лестницам'},
  {id:'mill',  n:'Мельница', ic:'⚫⚪', d:'Собери три в ряд — забери фишку'},
  {id:'stars', n:'Звездопад', ic:'⭐️🐾', d:'Лови звёзды питомцем', solo:true},
  {id:'snake', n:'Змейка', ic:'🐍🍎', d:'Ешь яблоки, не врежься', solo:true},
  {id:'mole',  n:'Поймай крота', ic:'🐹🔨', d:'Жми на кротов, не на бомбы', solo:true},
  {id:'jump',  n:'Прыг-скок', ic:'🐾🌵', d:'Питомец прыгает через кактусы', solo:true},
  {id:'mines', n:'Минное поле', ic:'💣🚩', d:'Открой всё и не взорвись', solo:true},
  {id:'seq',   n:'Повтори', ic:'🐸🎵', d:'Запомни, кто пел, и повтори', solo:true},
  {id:'p15',   n:'Пятнашки', ic:'🔢🧩', d:'Расставь плитки по порядку', solo:true},
  {id:'math',  n:'Счёт на скорость', ic:'➕✖️', d:'Решай примеры за 30 секунд', solo:true},
  {id:'bricks', n:'Разбей стенку', ic:'🧱⚪️', d:'Отбивай мячик доской', solo:true},
  {id:'maze',  n:'Лабиринт', ic:'🧭🏁', d:'Найди выход, дальше — больше', solo:true},
  {id:'odd',   n:'Найди другой', ic:'😀😃', d:'Один смайлик не такой', solo:true},
  {id:'tower', n:'Башня', ic:'🏗️🧱', d:'Ставь этажи ровно друг на друга', solo:true},
  {id:'race',  n:'Гонки', ic:'🏎️💨', d:'Объезжай машины, собирай звёзды', solo:true},
  {id:'sudoku', n:'Судоку', ic:'🔢✏️', d:'Маленькое судоку 4×4 и 6×6', solo:true},
  {id:'pop',   n:'Лопай шарики', ic:'🎈📌', d:'Лопай шарики, пока не улетели', solo:true},
  {id:'gems',  n:'Фрукты три в ряд', ic:'🍎🍇', d:'Меняй соседей, собирай по три', solo:true},
  {id:'space', n:'Космос', ic:'🚀☄️', d:'Сбивай астероиды', solo:true},
  {id:'fish',  n:'Рыбалка', ic:'🎣🐟', d:'Лови рыбу, не цепляй сапоги', solo:true},
  {id:'hang',  n:'Слово-загадка', ic:'🔤🎈', d:'Угадай слово, пока шарики не лопнули', solo:true},
];
const SOLO = {stars:() => starGame(), snake:() => snakeGame(), mole:() => moleGame(), jump:() => jumpGame(),
  gems:() => gemsGame(), space:() => spaceGame(), fish:() => fishGame(), hang:() => hangGame(),
  tower:() => towerGame(), race:() => raceGame(), sudoku:() => sudokuGame(), pop:() => popGame(),
  bricks:() => bricksGame(), maze:() => mazeGame(), odd:() => oddGame(),
  mines:() => minesGame(), seq:() => seqGame(), p15:() => p15Game(), math:() => mathGame()};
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
    G.moves = o.moves.slice(); G.t = Date.now(); gCheck(); gRender(); tick(); seaAnswer();
  }
}
function gStart(g){ G = g; G.t = Date.now(); if(g.game === 'sea') g.fleet = seaFleet(); g.sel = -1; gRender(); seaAnswer(); }
function gSend(){ if(G) wire(G.fid, {t:'g', a:'st', gid:G.gid, moves:G.moves, pk:G.pk ? G.pk[G.me] : undefined}); }
// keep sending a little after the end too, so the last move surely reaches the friend
setInterval(() => { if(G && (!G.over || Date.now() - G.t < 15000) && !G.quit && isOnline(G.fid) && Date.now() - G.t < 600000) gSend(); }, 3000);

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
  if(g.game === 'rev'){
    const b = Array(64).fill(-1); b[27] = b[36] = 1; b[28] = b[35] = 0;
    let turn = 0, last = -1;
    for(const m of mv){ if(turn < 0) break; const f = revFlips(b, m, turn); if(!f.length) continue;
      b[m] = turn; f.forEach(x => b[x] = turn); last = m;
      if(revCan(b, 1 - turn)) turn = 1 - turn; else if(!revCan(b, turn)) turn = -1; }
    const score = [0, 1].map(p => b.filter(x => x === p).length);
    const valid = turn >= 0 ? b.map((_, i) => revFlips(b, i, turn).length ? i : -1).filter(i => i >= 0) : [];
    return {b, last, score, valid, win:turn < 0 ? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -2) : -1, turn};
  }
  if(g.game === 'five'){
    const N = 10, b = Array(N * N).fill(-1); let turn = 0, last = -1, line = null;
    for(const m of mv){ if(!(m >= 0 && m < N * N) || b[m] >= 0) continue; b[m] = turn; last = m;
      const r = Math.floor(m / N), c = m % N;
      for(const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]){
        const cells = [m];
        for(const s of [1, -1]) for(let k = 1; k < 5; k++){ const rr = r + dr * k * s, cc = c + dc * k * s; if(rr < 0 || rr >= N || cc < 0 || cc >= N || b[rr * N + cc] !== turn) break; cells.push(rr * N + cc); }
        if(cells.length >= 5){ line = cells; break; }
      }
      if(line) return {b, last, line, win:turn, turn:-1};
      turn = 1 - turn; }
    if(b.every(x => x >= 0)) return {b, last, win:-2, turn:-1};
    return {b, last, win:-1, turn};
  }
  if(g.game === 'dice'){
    const score = [0, 0]; let pot = 0, turn = 0, last = null, win = -1;
    for(let i = 0; i < mv.length && win < 0; i++){
      if(mv[i] === 0){ const d = 1 + Math.floor(seeded(g.gid + ':' + i)() * 6); last = {d, by:turn, pot:pot + d};
        if(d === 1){ pot = 0; turn = 1 - turn; } else pot += d; }
      else if(mv[i] === 1 && pot > 0){ score[turn] += pot; last = {hold:pot, by:turn}; pot = 0; if(score[turn] >= PIG) win = turn; else turn = 1 - turn; }
    }
    return {score, pot, last, win, turn:win >= 0 ? -1 : turn};
  }
  if(g.game === 'guess'){
    const secret = Math.floor(seeded(g.gid + ':n')() * 100), hist = []; let lo = 0, hi = 99, turn = 0, win = -1;
    for(const m of mv){ if(!(m >= lo && m <= hi)) continue; hist.push({by:turn, n:m + 1, r:m === secret ? 0 : m < secret ? 1 : -1});
      if(m === secret){ win = turn; break; } if(m < secret) lo = m + 1; else hi = m - 1; turn = 1 - turn; }
    return {lo, hi, hist, secret, win, turn:win >= 0 ? -1 : turn};
  }
  if(g.game === 'dig'){
    const map = digMap(g.gid), open = Array(36).fill(-1), score = [0, 0]; let turn = 0, last = -1;
    for(const m of mv){ if(!(m >= 0 && m < 36) || open[m] >= 0) continue; open[m] = turn; last = m; score[turn] += DIGV[map[m]]; turn = 1 - turn; }
    const left = map.filter((k, i) => (k === 'gem' || k === 'coin') && open[i] < 0).length;
    return {map, open, score, left, last, win:left ? -1 : score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -2, turn:left ? turn : -1};
  }
  if(g.game === 'flood'){
    const r = seeded(g.gid + ':f'), c = Array.from({length:64}, () => Math.floor(r() * 6)); if(c[63] === c[0]) c[63] = (c[0] + 1) % 6;
    const o = Array(64).fill(-1); o[0] = 0; o[63] = 1; const pc = [c[0], c[63]];
    const grow = p => { const st = o.map((x, i) => x === p ? i : -1).filter(i => i >= 0);
      while(st.length){ const i = st.pop(), rr = i >> 3, cc = i & 7;
        for(const j of [rr > 0 ? i - 8 : -1, rr < 7 ? i + 8 : -1, cc > 0 ? i - 1 : -1, cc < 7 ? i + 1 : -1]) if(j >= 0 && o[j] < 0 && c[j] === pc[p]){ o[j] = p; st.push(j); } } };
    grow(0); grow(1);
    const cnt = () => [0, 1].map(p => o.filter(x => x === p).length);
    let turn = 0, n = 0, score = cnt();
    for(const m of mv){ if(score[0] > 32 || score[1] > 32 || score[0] + score[1] === 64 || n >= 80) break;
      if(!(m >= 0 && m < 6) || m === pc[0] || m === pc[1]) continue;
      pc[turn] = m; o.forEach((x, i) => { if(x === turn) c[i] = m; }); grow(turn); turn = 1 - turn; n++; score = cnt(); }
    const done = score[0] > 32 || score[1] > 32 || score[0] + score[1] === 64 || n >= 80;
    return {c, o, pc, score, win:done ? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -2) : -1, turn:done ? -1 : turn};
  }
  if(g.game === 'chk') return chkState(mv);
  if(g.game === 'mill') return millState(mv);
  if(g.game === 'sea'){
    const shots = [[], []], hits = [0, 0]; let turn = 0, phase = 0, win = -1;
    for(const m of mv){ if(win >= 0) break;
      if(phase === 0){ if(!(m >= 0 && m < 100) || shots[turn].some(x => x.c === m)) continue; shots[turn].push({c:m, r:-1}); phase = 1; }
      else { if(!(m >= 0 && m <= 2)) continue; shots[turn][shots[turn].length - 1].r = m; phase = 0;
        if(m > 0){ if(++hits[turn] >= 20) win = turn; } else turn = 1 - turn; } }
    return {shots, hits, phase, score:hits, win, turn:win >= 0 ? -1 : turn};
  }
  if(g.game === 'ladder'){
    const pos = [0, 0]; let turn = 0, last = null, win = -1;
    for(let i = 0; i < mv.length && win < 0; i++){ if(mv[i] !== 0) continue;
      const d = 1 + Math.floor(seeded(g.gid + ':' + i)() * 6), from = pos[turn]; let to = from + d, via = '';
      if(to > 100) to = from; else if(LAD[to]){ via = 'up'; to = LAD[to]; } else if(SNK[to]){ via = 'down'; to = SNK[to]; }
      pos[turn] = to; last = {by:turn, d, from, to, via};
      if(to === 100) win = turn; else if(d !== 6) turn = 1 - turn; }
    return {pos, last, win, turn:win >= 0 ? -1 : turn};
  }
  if(g.game === 'ttt9'){
    const b = Array(81).fill(-1), big = Array(9).fill(-1); let turn = 0, next = -1, last = -1, win = -1;
    const valid = i => i >= 0 && i < 81 && b[i] < 0 && big[Math.floor(i / 9)] === -1 && (next < 0 || Math.floor(i / 9) === next);
    for(const m of mv){ if(win !== -1 || !valid(m)) continue;
      b[m] = turn; last = m; const sb = Math.floor(m / 9), cells = b.slice(sb * 9, sb * 9 + 9);
      if(TTT_L.some(l => l.every(k => cells[k] === turn))) big[sb] = turn; else if(cells.every(x => x >= 0)) big[sb] = -2;
      const line = TTT_L.find(l => l.every(k => big[k] === turn));
      if(line){ win = turn; break; }
      if(big.every(x => x !== -1)){ win = -2; break; }
      next = big[m % 9] === -1 ? m % 9 : -1; turn = 1 - turn; }
    return {b, big, next, last, win, turn:win !== -1 ? -1 : turn, line:win >= 0 ? TTT_L.find(l => l.every(k => big[k] === win)) : null};
  }
  if(g.game === 'hex'){
    const N = HEXN, b = Array(N * N).fill(-1); let turn = 0, last = -1, win = -1, path = null;
    for(const m of mv){ if(win >= 0 || !(m >= 0 && m < N * N) || b[m] >= 0) continue; b[m] = turn; last = m; path = hexWin(b, turn); if(path){ win = turn; break; } turn = 1 - turn; }
    return {b, last, win, path, turn:win >= 0 ? -1 : turn};
  }
  if(g.game === 'word'){
    const w = WORDS[Math.floor(seeded(g.gid + ':w')() * WORDS.length)], word = w[0], said = [], score = [0, 0]; let turn = 0, wrong = 0, last = null;
    for(const m of mv){ if(!(m >= 0 && m < RUABC.length) || said.includes(m)) continue; said.push(m);
      const n = [...word].filter(ch => ch === RUABC[m]).length; last = {by:turn, l:RUABC[m], n};
      if(n){ score[turn] += n; } else { wrong++; turn = 1 - turn; } }
    const open = [...word].every(ch => said.includes(RUABC.indexOf(ch))), done = open || wrong >= WORD_MISS;
    return {word, hint:w[1], said, score, wrong, last, done, win:done ? (score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : -2) : -1, turn:done ? -1 : turn};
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
const NIM0 = 15, PIG = 40, HEXN = 7, WORD_MISS = 8;
const RUABC = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const WORDS = [['КРОКОДИЛ', 'животное'], ['ЧЕРЕПАХА', 'животное'], ['ЖИРАФ', 'животное'], ['ПИНГВИН', 'птица'], ['ДЕЛЬФИН', 'живёт в море'], ['ХОМЯК', 'животное'],
  ['ВЕРТОЛЕТ', 'летает'], ['РАКЕТА', 'летает в космос'], ['САМОКАТ', 'на нём катаются'], ['ВЕЛОСИПЕД', 'на нём катаются'], ['ТРАКТОР', 'машина'], ['ПОДЛОДКА', 'плавает под водой'],
  ['ШОКОЛАД', 'сладкое'], ['МОРОЖЕНОЕ', 'сладкое'], ['ПИЦЦА', 'еда'], ['БУТЕРБРОД', 'еда'], ['АРБУЗ', 'ягода'], ['КЛУБНИКА', 'ягода'], ['ВИНОГРАД', 'фрукт'],
  ['ФУТБОЛ', 'спорт'], ['ХОККЕЙ', 'спорт'], ['БАТУТ', 'на нём прыгают'], ['ПРИСТАВКА', 'для игр'], ['КОМПЬЮТЕР', 'техника'], ['ТЕЛЕФОН', 'техника'], ['НАУШНИКИ', 'техника'],
  ['ДИНОЗАВР', 'жил давно'], ['ДРАКОН', 'из сказок'], ['ПРИВИДЕНИЕ', 'из страшилок'], ['ВОЛШЕБНИК', 'из сказок'], ['ПИРАТ', 'плавает за сокровищами'], ['РОБОТ', 'железный'],
  ['КОСМОНАВТ', 'профессия'], ['ПОЖАРНЫЙ', 'профессия'], ['ПОВАР', 'профессия'], ['СНЕГОВИК', 'зимой во дворе'], ['РАДУГА', 'на небе после дождя'], ['ВУЛКАН', 'огненная гора'],
  ['ПЛАНЕТА', 'в космосе'], ['КАРАНДАШ', 'в пенале'], ['РЮКЗАК', 'носят в школу'], ['ЗОНТИК', 'от дождя'], ['ПОДАРОК', 'на день рождения'], ['КАНИКУЛЫ', 'отдых от школы']];
const HEXD = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]];
// red (0) joins top and bottom, blue (1) joins left and right
function hexWin(b, p){
  const N = HEXN, seen = new Set(), prev = {}, q = [];
  for(let k = 0; k < N; k++){ const i = p === 0 ? k : k * N; if(b[i] === p){ q.push(i); seen.add(i); prev[i] = -1; } }
  while(q.length){ const i = q.shift(), r = Math.floor(i / N), c = i % N;
    if(p === 0 ? r === N - 1 : c === N - 1){ const path = []; for(let x = i; x >= 0; x = prev[x]) path.push(x); return path; }
    for(const [dr, dc] of HEXD){ const rr = r + dr, cc = c + dc, j = rr * N + cc; if(rr < 0 || rr >= N || cc < 0 || cc >= N || seen.has(j) || b[j] !== p) continue; seen.add(j); prev[j] = i; q.push(j); } }
  return null;
}
// ---- checkers (Russian rules): a value is -1 empty, 0/1 a man of that player, 2/3 a king
const CHKD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
// ---- морской бой: my ships live only on my device; the friend's shot is answered by my device (0 miss, 1 hit, 2 sunk)
function seaFleet(){
  for(;;){ const b = Array(100).fill(-1), ships = []; let ok = true;
    for(const len of [4, 3, 3, 2, 2, 2, 1, 1, 1, 1]){ let put = false;
      for(let t = 0; t < 300 && !put; t++){ const h = Math.random() < .5, r = Math.floor(Math.random() * (h ? 10 : 11 - len)), c = Math.floor(Math.random() * (h ? 11 - len : 10));
        const cells = [...Array(len).keys()].map(k => (r + (h ? 0 : k)) * 10 + c + (h ? k : 0));
        const free = cells.every(i => { const rr = Math.floor(i / 10), cc = i % 10; for(let dr = -1; dr <= 1; dr++) for(let dc = -1; dc <= 1; dc++){ const a = rr + dr, z = cc + dc; if(a >= 0 && a < 10 && z >= 0 && z < 10 && b[a * 10 + z] >= 0) return false; } return true; });
        if(free){ cells.forEach(i => b[i] = ships.length); ships.push(cells); put = true; } }
      if(!put){ ok = false; break; } }
    if(ok) return {b, ships}; }
}
function seaAnswer(){
  const g = G; if(!g || g.game !== 'sea' || g.over || !g.fleet) return;
  const st = gState(); if(st.phase !== 1 || st.turn === g.me) return;
  const shot = st.shots[st.turn][st.shots[st.turn].length - 1], ship = g.fleet.b[shot.c], done = new Set(st.shots[st.turn].map(x => x.c));
  const r = ship < 0 ? 0 : g.fleet.ships[ship].every(i => done.has(i)) ? 2 : 1;
  g.moves.push(r); g.t = Date.now(); if(r) beep(180, 0, .2, .1, 'square'); gSend(); gCheck(); gRender();
}
// the cells around a sunk ship: there can be no other ship there
function seaNear(shots){
  const hit = new Set(shots.filter(x => x.r > 0).map(x => x.c)), near = new Set();
  for(const s of shots) if(s.r === 2){ const st = [s.c], seen = new Set([s.c]);
    while(st.length){ const i = st.pop(); for(const j of [i - 10, i + 10, i % 10 ? i - 1 : -1, i % 10 < 9 ? i + 1 : -1]) if(j >= 0 && j < 100 && hit.has(j) && !seen.has(j)){ seen.add(j); st.push(j); } }
    seen.forEach(i => { const r = Math.floor(i / 10), c = i % 10; for(let dr = -1; dr <= 1; dr++) for(let dc = -1; dc <= 1; dc++){ const a = r + dr, z = c + dc; if(a >= 0 && a < 10 && z >= 0 && z < 10) near.add(a * 10 + z); } }); }
  return near;
}
// ---- змеи и лестницы
const LAD = {4:25, 13:46, 33:49, 42:63, 50:69, 62:81, 74:92}, SNK = {27:5, 40:3, 43:18, 54:31, 66:45, 76:58, 89:53, 99:41};
// ---- мельница: 24 points on three squares
const MP = [[0,0],[3,0],[6,0],[1,1],[3,1],[5,1],[2,2],[3,2],[4,2],[0,3],[1,3],[2,3],[4,3],[5,3],[6,3],[2,4],[3,4],[4,4],[1,5],[3,5],[5,5],[0,6],[3,6],[6,6]];
const MILLS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,22,23],[0,9,21],[3,10,18],[6,11,15],[1,4,7],[16,19,22],[8,12,17],[5,13,20],[2,14,23]];
const MADJ = MP.map((_, i) => [...new Set(MILLS.filter(l => l.includes(i)).flatMap(l => { const k = l.indexOf(i); return [l[k - 1], l[k + 1]].filter(x => x !== undefined); }))]);
const inMill = (b, i) => MILLS.some(l => l.includes(i) && l.every(j => b[j] === b[i]));
function millLegal(b, hand, turn, remove){
  const opp = 1 - turn;
  if(remove){ const theirs = b.map((v, i) => v === opp ? i : -1).filter(i => i >= 0), free = theirs.filter(i => !inMill(b, i)); return free.length ? free : theirs; }
  if(hand[turn] > 0) return b.map((v, i) => v < 0 ? i : -1).filter(i => i >= 0);
  const mine = b.map((v, i) => v === turn ? i : -1).filter(i => i >= 0), fly = mine.length === 3;
  return mine.flatMap(f => (fly ? b.map((v, i) => v < 0 ? i : -1).filter(i => i >= 0) : MADJ[f].filter(t => b[t] < 0)).map(t => ({f, t})));
}
function millState(mv){
  const b = Array(24).fill(-1), hand = [9, 9]; let turn = 0, remove = false, win = -1, last = -1;
  for(let k = 0; k < mv.length && win < 0;){
    const legal = millLegal(b, hand, turn, remove), pair = !remove && hand[turn] === 0;
    if(pair){ const x = legal.find(z => z.f === mv[k] && z.t === mv[k + 1]); k += 2; if(!x) continue; b[x.t] = turn; b[x.f] = -1; last = x.t; remove = inMill(b, x.t) && b.includes(1 - turn); }
    else { const m = mv[k++]; if(!legal.includes(m)) continue;
      if(remove){ b[m] = -1; remove = false; } else { b[m] = turn; hand[turn]--; last = m; remove = inMill(b, m) && b.includes(1 - turn); } }
    if(remove) continue;
    turn = 1 - turn;
    const left = b.filter(v => v === turn).length + hand[turn];
    if(left < 3 || !millLegal(b, hand, turn, false).length) win = 1 - turn;
  }
  const legal = win >= 0 ? [] : millLegal(b, hand, turn, remove);
  return {b, hand, remove, last, legal, win, turn:win >= 0 ? -1 : turn, score:[0, 1].map(p => b.filter(v => v === p).length + hand[p])};
}
function millClick(i){
  const g = G; if(!g || g.over) return; const st = gState();
  if(st.turn !== g.me){ toast('Сейчас ход соперника'); return; }
  if(st.remove || st.hand[g.me] > 0){ if(st.legal.includes(i)) gMove(i); else if(st.remove) toast('Нажми на фишку соперника, которую заберёшь'); return; }
  if(g.sel >= 0 && st.legal.some(x => x.f === g.sel && x.t === i)){ gMove({f:g.sel, t:i}); return; }
  if(st.legal.some(x => x.f === i)){ g.sel = i; gRender(); }
}
function chkCaps(b, i, cap){
  const v = b[i], p = v % 2, king = v >= 2, r = i >> 3, c = i & 7, out = [];
  for(const [dr, dc] of CHKD){
    if(!king){ const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc; if(r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) continue;
      const o = r1 * 8 + c1, t = r2 * 8 + c2; if(b[o] >= 0 && b[o] % 2 !== p && !cap.has(o) && b[t] < 0) out.push({f:i, t, over:o}); continue; }
    let rr = r + dr, cc = c + dc, over = -1;
    while(rr >= 0 && rr < 8 && cc >= 0 && cc < 8){ const j = rr * 8 + cc;
      if(b[j] < 0){ if(over >= 0) out.push({f:i, t:j, over}); }
      else { if(over >= 0 || b[j] % 2 === p || cap.has(j)) break; over = j; }
      rr += dr; cc += dc; }
  }
  return out;
}
function chkSteps(b, i){
  const v = b[i], p = v % 2, king = v >= 2, r = i >> 3, c = i & 7, out = [];
  for(const [dr, dc] of CHKD){ if(!king && dr !== (p === 0 ? -1 : 1)) continue;
    let rr = r + dr, cc = c + dc;
    while(rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] < 0){ out.push({f:i, t:rr * 8 + cc}); if(!king) break; rr += dr; cc += dc; } }
  return out;
}
function chkLegal(b, turn, chain, cap){
  if(chain >= 0) return chkCaps(b, chain, cap);
  const mine = b.map((v, i) => v >= 0 && v % 2 === turn ? i : -1).filter(i => i >= 0);
  const caps = mine.flatMap(i => chkCaps(b, i, cap));
  return caps.length ? caps : mine.flatMap(i => chkSteps(b, i));
}
function chkState(mv){
  const b = Array(64).fill(-1);
  for(let i = 0; i < 64; i++){ const r = i >> 3, c = i & 7; if((r + c) % 2 === 1){ if(r < 3) b[i] = 1; else if(r > 4) b[i] = 0; } }
  let turn = 0, chain = -1, cap = new Set(), last = null;
  for(let k = 0; k + 1 < mv.length; k += 2){
    const mvv = chkLegal(b, turn, chain, cap).find(x => x.f === mv[k] && x.t === mv[k + 1]); if(!mvv) continue;
    b[mvv.t] = b[mvv.f]; b[mvv.f] = -1; last = mvv;
    const r = mvv.t >> 3; if(b[mvv.t] < 2 && (b[mvv.t] === 0 ? r === 0 : r === 7)) b[mvv.t] += 2;
    if(mvv.over !== undefined){ cap.add(mvv.over); if(chkCaps(b, mvv.t, cap).length){ chain = mvv.t; continue; } }
    cap.forEach(o => b[o] = -1); cap = new Set(); chain = -1; turn = 1 - turn;
  }
  const legal = chkLegal(b, turn, chain, cap), score = [0, 1].map(p => b.filter((v, i) => v >= 0 && v % 2 === p && !cap.has(i)).length);
  const win = legal.length ? -1 : 1 - turn;
  return {b, turn:win >= 0 ? -1 : turn, chain, cap, legal, last, score:[12 - score[1], 12 - score[0]], left:score, win};
}
function chkClick(i){
  const g = G; if(!g || g.over) return; const st = gState();
  if(st.turn !== g.me){ toast('Сейчас ход соперника'); return; }
  const from = st.chain >= 0 ? st.chain : g.sel;
  if(from >= 0 && st.legal.some(x => x.f === from && x.t === i)){ gMove({f:from, t:i}); return; }
  if(st.chain < 0 && st.legal.some(x => x.f === i)){ g.sel = i; gRender(); return; }
  if(st.b[i] >= 0 && st.b[i] % 2 === g.me) toast(st.legal.some(x => x.over !== undefined) ? 'Бить обязательно! Выбери шашку, которая может бить' : 'Этой шашкой сейчас не сходить');
}
const DIGV = {gem:3, coin:1, bomb:-2, '':0}, DIGE = {gem:'💎', coin:'🪙', bomb:'💣', '':''};
const FC = ['#ff4d5e', '#ffd23f', '#4fd17a', '#3f6bff', '#b05cff', '#ff9a3c'];
// both players build the same treasure map from the game id
function digMap(gid){ return shuffle([...Array(4).fill('gem'), ...Array(8).fill('coin'), ...Array(4).fill('bomb'), ...Array(20).fill('')], seeded(gid + ':d')); }
const DIR8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function revFlips(b, i, p){
  if(!(i >= 0 && i < 64) || b[i] >= 0) return [];
  const r = i >> 3, c = i & 7, out = [];
  for(const [dr, dc] of DIR8){ const line = []; let rr = r + dr, cc = c + dc;
    while(rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === 1 - p){ line.push(rr * 8 + cc); rr += dr; cc += dc; }
    if(line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === p) out.push(...line); }
  return out;
}
const revCan = (b, p) => b.some((_, i) => revFlips(b, i, p).length > 0);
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
    if(g.game === 'rev' && !st.valid.includes(m)) return;
    if(g.game === 'guess' && !(m >= st.lo && m <= st.hi)) return;
    if(g.game === 'dig' && st.open[m] !== -1) return;
    if(g.game === 'flood' && (!(m >= 0 && m < 6) || st.pc.includes(m))) return;
    if(g.game === 'five' && st.b[m] !== -1) return;
    if(g.game === 'dice' && !(m === 0 || (m === 1 && st.pot > 0))) return;
    if(g.game === 'ttt9' && !(st.b[m] === -1 && st.big[Math.floor(m / 9)] === -1 && (st.next < 0 || Math.floor(m / 9) === st.next))) return;
    if(g.game === 'hex' && st.b[m] !== -1) return;
    if(g.game === 'word' && st.said.includes(m)) return;
    if(g.game === 'chk'){ if(!m || !st.legal.some(x => x.f === m.f && x.t === m.t)) return; g.moves.push(m.f, m.t); g.sel = -1; }
    else if(g.game === 'mill'){ if(typeof m === 'object'){ if(!st.legal.some(x => x.f === m.f && x.t === m.t)) return; g.moves.push(m.f, m.t); } else { if(!st.legal.includes(m)) return; g.moves.push(m); } g.sel = -1; }
    else if(g.game === 'sea'){ if(st.phase !== 0 || st.shots[g.me].some(x => x.c === m) || seaNear(st.shots[g.me]).has(m)) return; g.moves.push(m); }
    else if(g.game === 'ladder'){ if(m !== 0) return; g.moves.push(0); }
    else g.moves.push(m); }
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
    m.addEventListener('click', e => { const ck = e.target.closest('[data-ck]'); if(ck) chkClick(+ck.dataset.ck);
      const ml = e.target.closest('[data-ml]'); if(ml) millClick(+ml.dataset.ml);
      const b = e.target.closest('[data-mv]'); if(b && !b.disabled) gMove(/^\d+$/.test(b.dataset.mv) ? +b.dataset.mv : b.dataset.mv);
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
  } else if(g.game === 'rev'){
    const hint = !g.over && st.turn === g.me ? st.valid : [];
    board = `<div class="rev">${st.b.map((p, i) => `<button data-mv="${i}" class="${hint.includes(i) ? 'hint' : ''}" ${hint.includes(i) ? '' : 'disabled'}>${p < 0 ? '' : `<i class="${p ? 'p1' : 'p0'} ${i === st.last ? 'lastm' : ''}"></i>`}</button>`).join('')}</div>${gScore(st, '⚫', '⚪')}`;
  } else if(g.game === 'five'){
    board = `<div class="five">${st.b.map((p, i) => `<button data-mv="${i}" class="${st.line && st.line.includes(i) ? 'winc' : ''}" ${p >= 0 || g.over ? 'disabled' : ''}>${p < 0 ? '' : `<i class="${p ? 'p1' : 'p0'} ${i === st.last ? 'lastm' : ''}"></i>`}</button>`).join('')}</div>
      <div class="gwho"><span>🔴 ${esc(g.me === 0 ? myName : them)}</span><span>🔵 ${esc(g.me === 1 ? myName : them)}</span></div>`;
  } else if(g.game === 'dice'){
    const L = st.last, who = p => esc(p === g.me ? 'Ты' : them);
    const msg = !L ? `Бросай кубик сколько хочешь — очки копятся. Но если выпадет <b>1</b>, всё за этот ход сгорит! Кто первым наберёт ${PIG} — победил.`
      : L.hold ? `${who(L.by)} забрал${L.by === g.me ? '' : '(а)'} ${L.hold} ${plural(L.hold, 'очко', 'очка', 'очков')} ✋`
      : L.d === 1 ? `${who(L.by)}: выпала 1 — очки хода сгорели 💥` : `${who(L.by)}: выпало ${L.d}`;
    board = `<div class="pig"><div class="die ${L && L.d === 1 ? 'bad' : ''}" data-k="${G.moves.length}">${diePips(L && L.d ? L.d : 6)}</div>
      <div class="pigmsg">${msg}</div><div class="pigpot">В копилке хода: <b>${st.pot}</b></div>
      <div class="nimbtns two"><button class="btn" data-mv="0" ${g.over || st.turn !== g.me ? 'disabled' : ''}>🎲 Бросить</button><button class="btn sec" data-mv="1" ${g.over || st.turn !== g.me || !st.pot ? 'disabled' : ''}>✋ Забрать ${st.pot || ''}</button></div></div>
      ${gScore(st, '🟥', '🟦')}`;
  } else if(g.game === 'guess'){
    const who = p => esc(p === g.me ? 'Ты' : them);
    board = `<div class="ghist">${st.hist.slice(-3).reverse().map(h => `<div>${who(h.by)}: <b>${h.n}</b> — ${h.r === 0 ? 'угадал(а)! 🎉' : h.r > 0 ? 'загаданное число <b>больше</b> ⬆️' : 'загаданное число <b>меньше</b> ⬇️'}</div>`).join('') || '<div>Я загадал число от 1 до 100. Называйте по очереди — я подскажу, больше или меньше!</div>'}</div>
      <div class="guess">${Array.from({length:100}, (_, i) => `<button data-mv="${i}" class="${g.over && i === st.secret ? 'winc' : ''} ${i < st.lo || i > st.hi ? 'out' : ''}" ${g.over || i < st.lo || i > st.hi || st.turn !== g.me ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div>`;
  } else if(g.game === 'dig'){
    board = `<div class="ghist"><div>💎 = +3 · 🪙 = +1 · 💣 = −2. Осталось сокровищ: <b>${st.left}</b></div></div>
      <div class="dig">${st.map.map((k, i) => `<button data-mv="${i}" class="${st.open[i] >= 0 ? 'op p' + st.open[i] : ''} ${i === st.last ? 'lastm' : ''}" ${st.open[i] >= 0 || g.over || st.turn !== g.me ? 'disabled' : ''}>${st.open[i] >= 0 ? DIGE[k] || '·' : ''}</button>`).join('')}</div>${gScore(st, '🟥', '🟦')}`;
  } else if(g.game === 'flood'){
    board = `<div class="flood">${st.c.map((c, i) => `<i class="${st.o[i] >= 0 ? 'o' + st.o[i] : ''}" style="background:${FC[c]}"></i>`).join('')}</div>
      <div class="fcols">${FC.map((c, k) => `<button data-mv="${k}" style="background:${c}" ${g.over || st.turn !== g.me || st.pc.includes(k) ? 'disabled' : ''}></button>`).join('')}</div>
      <div class="ghist"><div>Ты начинаешь из угла ${g.me === 0 ? '↖️' : '↘️'}. Выбирай цвет — твоя область перекрасится и захватит соседние клетки этого цвета. Больше половины поля — победа!</div></div>
      ${gScore(st, '↖️', '↘️')}`;
  } else if(g.game === 'sea'){
    const me = g.me, mine = st.shots[me], theirs = st.shots[1 - me], near = seaNear(mine), hitBy = new Map(theirs.map(x => [x.c, x.r]));
    const canShoot = !g.over && st.phase === 0 && st.turn === me;
    const res = r => r === 0 ? '•' : r === 2 ? '💥' : r === 1 ? '🔥' : '⏳';
    board = `<div class="ghist"><div>${!g.over && st.phase === 1 ? (st.turn === me ? '⏳ Ждём, попал ли ты…' : '') : 'Попал — стреляешь ещё раз!'} Попаданий: ты ${st.hits[me]} из 20, соперник ${st.hits[1 - me]} из 20</div></div>
      <div class="seas"><div><b>🎯 Море соперника</b><div class="sea">${[...Array(100).keys()].map(i => { const s = mine.find(x => x.c === i);
        return `<button data-mv="${i}" class="${s ? 'r' + s.r : near.has(i) ? 'nr' : ''}" ${s || near.has(i) || !canShoot ? 'disabled' : ''}>${s ? res(s.r) : ''}</button>`; }).join('')}</div></div>
      <div><b>🛟 Твоё море</b><div class="sea mine">${[...Array(100).keys()].map(i => { const sh = g.fleet && g.fleet.b[i] >= 0, h = hitBy.get(i);
        return `<i class="${sh ? 'ship' : ''} ${h !== undefined ? (sh ? 'hit' : 'miss') : ''}">${h !== undefined ? (sh ? '🔥' : '•') : ''}</i>`; }).join('')}</div></div></div>`;
  } else if(g.game === 'ladder'){
    const L = st.last, who = p => esc(p === g.me ? 'Ты' : them), cells = [];
    for(let r = 9; r >= 0; r--) for(let k = 0; k < 10; k++){ const n = r * 10 + (r % 2 ? 9 - k : k) + 1; cells.push(n); }
    board = `<div class="ladder">${cells.map(n => `<i class="${LAD[n] ? 'up' : SNK[n] ? 'dn' : ''} ${n === 100 ? 'fin' : ''}"><small>${n}</small>${LAD[n] ? `<em>🪜${LAD[n]}</em>` : SNK[n] ? `<em>🐍${SNK[n]}</em>` : n === 100 ? '<em>🏆</em>' : ''}
      ${st.pos[0] === n ? '<u class="tk p0"></u>' : ''}${st.pos[1] === n ? '<u class="tk p1"></u>' : ''}</i>`).join('')}</div>
      <div class="pig"><div class="pigmsg">${L ? `${who(L.by)}: 🎲 ${L.d} → клетка ${L.to}${L.via === 'up' ? ' 🪜 вверх!' : L.via === 'down' ? ' 🐍 ой, вниз!' : ''}${L.d === 6 && st.win < 0 ? ' · шестёрка — ещё бросок!' : ''}` : 'Кто первым дойдёт до 100 — победил! 🪜 поднимают, 🐍 спускают. Шестёрка — бросаешь ещё раз.'}</div>
      <button class="btn" data-mv="0" ${g.over || st.turn !== g.me ? 'disabled' : ''}>🎲 Бросить</button></div>
      <div class="gwho"><span>🔴 ${esc(g.me === 0 ? myName : them)}: ${st.pos[0]}</span><span>🔵 ${esc(g.me === 1 ? myName : them)}: ${st.pos[1]}</span></div>`;
  } else if(g.game === 'mill'){
    const mineT = !g.over && st.turn === g.me, can = new Set(mineT ? (st.remove || st.hand[g.me] > 0 ? st.legal : g.sel >= 0 ? st.legal.filter(x => x.f === g.sel).map(x => x.t) : st.legal.map(x => x.f)) : []);
    const tip = !mineT ? '' : st.remove ? '🎉 Мельница! Забери фишку соперника' : st.hand[g.me] > 0 ? `Поставь фишку (осталось ${st.hand[g.me]})` : g.sel >= 0 ? 'Куда передвинуть?' : 'Выбери свою фишку';
    board = `<div class="ghist"><div>${tip || 'Собери три фишки в линию — и забери фишку соперника. У кого меньше трёх — проиграл.'}</div></div>
      <div class="mill"><svg viewBox="-0.5 -0.5 7 7"><g fill="none" stroke="#1d1a2e" stroke-width=".08"><rect x="0" y="0" width="6" height="6"/><rect x="1" y="1" width="4" height="4"/><rect x="2" y="2" width="2" height="2"/>
        <path d="M3 0V2M3 4V6M0 3H2M4 3H6"/></g></svg>${MP.map(([x, y], i) => `<button data-ml="${i}" style="left:${(x + .5) / 7 * 100}%;top:${(y + .5) / 7 * 100}%" class="${st.b[i] === 0 ? 'p0' : st.b[i] === 1 ? 'p1' : ''} ${can.has(i) ? 'can' : ''} ${i === g.sel && mineT ? 'sel' : ''} ${i === st.last ? 'lastm' : ''}"></button>`).join('')}</div>
      <div class="gwho"><span>⚪ ${esc(g.me === 0 ? myName : them)}: ${st.score[0]}${st.hand[0] ? ` (в руке ${st.hand[0]})` : ''}</span><span>⚫ ${esc(g.me === 1 ? myName : them)}: ${st.score[1]}${st.hand[1] ? ` (в руке ${st.hand[1]})` : ''}</span></div>`;
  } else if(g.game === 'chk'){
    const sel = st.chain >= 0 ? st.chain : g.sel, mine = st.turn === g.me && !g.over;
    const targets = mine && sel >= 0 ? st.legal.filter(x => x.f === sel).map(x => x.t) : [], movable = mine && st.chain < 0 ? new Set(st.legal.map(x => x.f)) : new Set();
    const order = [...Array(64).keys()]; if(g.me === 1) order.reverse();          // each player sees their own pieces at the bottom
    board = `<div class="chk">${order.map(i => { const r = i >> 3, c = i & 7, v = st.b[i], dark = (r + c) % 2 === 1;
      return `<button data-ck="${i}" class="${dark ? 'dk' : 'lt'} ${i === sel && mine ? 'sel' : ''} ${targets.includes(i) ? 'tg' : ''} ${movable.has(i) ? 'mv' : ''} ${st.last && (i === st.last.f || i === st.last.t) ? 'lastmv' : ''}">${v >= 0 ? `<i class="${v % 2 ? 'p1' : 'p0'} ${v >= 2 ? 'king' : ''} ${st.cap.has(i) ? 'gone' : ''}"></i>` : ''}</button>`; }).join('')}</div>
      <div class="gwho"><span>⚪ ${esc(g.me === 0 ? myName : them)}: ${st.left[0]}</span><span>⚫ ${esc(g.me === 1 ? myName : them)}: ${st.left[1]}</span></div>`;
  } else if(g.game === 'ttt9'){
    const mark = p => p === 0 ? '❌' : p === 1 ? '⭕' : '';
    board = `<div class="t9">${[...Array(9).keys()].map(sb => { const act = !g.over && st.big[sb] === -1 && (st.next < 0 || st.next === sb);
      return `<div class="t9b ${act && st.turn === g.me ? 'act' : ''} ${st.line && st.line.includes(sb) ? 'winc' : ''}">${[...Array(9).keys()].map(c => { const i = sb * 9 + c;
        return `<button data-mv="${i}" class="${i === st.last ? 'lastm' : ''}" ${st.b[i] >= 0 || !act || st.turn !== g.me ? 'disabled' : ''}>${mark(st.b[i])}</button>`; }).join('')}
        ${st.big[sb] >= 0 ? `<b class="t9w">${mark(st.big[sb])}</b>` : st.big[sb] === -2 ? '<b class="t9w">🤝</b>' : ''}</div>`; }).join('')}</div>
      <div class="ghist"><div>Клетка, куда ты сходил, показывает сопернику, в каком маленьком поле ходить дальше. Выиграй три маленьких поля в ряд!</div></div>
      <div class="gwho"><span>❌ ${esc(g.me === 0 ? myName : them)}</span><span>⭕ ${esc(g.me === 1 ? myName : them)}</span></div>`;
  } else if(g.game === 'hex'){
    const N = HEXN;
    board = `<div class="hex" style="--n:${N}">${[...Array(N).keys()].map(r => `<div class="hrow" style="margin-left:calc(var(--hc) * ${r / 2})">${[...Array(N).keys()].map(c => { const i = r * N + c, p = st.b[i];
      return `<button data-mv="${i}" class="${p === 0 ? 'p0' : p === 1 ? 'p1' : ''} ${st.path && st.path.includes(i) ? 'winc' : ''} ${i === st.last ? 'lastm' : ''}" ${p >= 0 || g.over || st.turn !== g.me ? 'disabled' : ''}></button>`; }).join('')}</div>`).join('')}</div>
      <div class="ghist"><div>🔴 соединяет <b>верх и низ</b>, 🔵 — <b>левый и правый край</b>. Ничьих не бывает!</div></div>
      <div class="gwho"><span>🔴 ${esc(g.me === 0 ? myName : them)}</span><span>🔵 ${esc(g.me === 1 ? myName : them)}</span></div>`;
  } else if(g.game === 'word'){
    const who = p => esc(p === g.me ? 'Ты' : them), L = st.last;
    board = `<div class="ghist"><div>Подсказка: <b>${st.hint}</b> · ошибок: ${st.wrong} из ${WORD_MISS}</div>
      ${L ? `<div>${who(L.by)}: «${L.l}» — ${L.n ? `есть! +${L.n} и ход ещё раз 🎉` : 'такой буквы нет 🙈'}</div>` : '<div>Называйте буквы по очереди. Угадал — получаешь очки и ходишь ещё!</div>'}</div>
      <div class="wword">${[...st.word].map(ch => `<span class="${st.said.includes(RUABC.indexOf(ch)) || g.over ? 'op' : ''}">${st.said.includes(RUABC.indexOf(ch)) || g.over ? ch : ''}</span>`).join('')}</div>
      <div class="wabc">${[...RUABC].map((ch, i) => `<button data-mv="${i}" class="${st.said.includes(i) ? (st.word.includes(ch) ? 'yes' : 'no') : ''}" ${st.said.includes(i) || g.over || st.turn !== g.me ? 'disabled' : ''}>${ch}</button>`).join('')}</div>
      ${gScore(st, '🟥', '🟦')}`;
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

const PIPS = {1:[4], 2:[0, 8], 3:[0, 4, 8], 4:[0, 2, 6, 8], 5:[0, 2, 4, 6, 8], 6:[0, 2, 3, 5, 6, 8]};
const diePips = d => Array.from({length:9}, (_, i) => `<i class="${PIPS[d].includes(i) ? 'on' : ''}"></i>`).join('');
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

// ---- Минное поле
function minesGame(){
  const N = 9, MN = 10;
  const m = modal(`<h2>💣 Минное поле</h2><p>Открывай клетки. Цифра — сколько мин вокруг. Где мина — ставь 🚩 (правой кнопкой мыши или в режиме «🚩 Флажки»). Открой всё без мин — +5 🪙.</p>
    <div class="gstatus" id="mnSt">Первый ход всегда безопасный 🙂</div>
    <div class="mbar"><span id="mnF">🚩 10</span><button class="btn sec" id="mnMode">👆 Открывать</button><button class="btn sec" id="mnNew">🔁 Заново</button></div>
    <div class="mines" id="mnB"></div>`);
  const B = $('#mnB', m), say = t => $('#mnSt', m).innerHTML = t;
  let mine, open, flag, started, over, flagMode = false;
  const nb = i => { const r = Math.floor(i / N), c = i % N, out = [];
    for(const [dr, dc] of DIR8){ const rr = r + dr, cc = c + dc; if(rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc); } return out; };
  const cnt = i => nb(i).filter(j => mine[j]).length;
  function reset(){ mine = Array(N * N).fill(false); open = Array(N * N).fill(false); flag = Array(N * N).fill(false); started = over = false; say('Первый ход всегда безопасный 🙂'); draw(); }
  function lay(safe){ const ban = new Set([safe, ...nb(safe)]); let k = 0; while(k < MN){ const i = Math.floor(Math.random() * N * N); if(mine[i] || ban.has(i)) continue; mine[i] = true; k++; } }
  function reveal(i){ const st = [i]; while(st.length){ const j = st.pop(); if(open[j] || flag[j]) continue; open[j] = true; if(!mine[j] && !cnt(j)) st.push(...nb(j)); } }
  function draw(){
    B.innerHTML = mine.map((x, i) => { const o = open[i], n = o && !x ? cnt(i) : 0;
      return `<button data-i="${i}" class="${o ? 'op' : ''} ${o && x ? 'boom' : ''} n${n}">${o ? (x ? '💣' : (n || '')) : (flag[i] ? '🚩' : '')}</button>`; }).join('');
    $('#mnF', m).textContent = '🚩 ' + (MN - flag.filter(Boolean).length);
  }
  function act(i, flagIt){
    if(over || open[i]) return;
    if(flagIt){ flag[i] = !flag[i]; beep(700, 0, .05, .04); draw(); return; }
    if(flag[i]) return;
    if(!started){ started = true; lay(i); }
    if(mine[i]){ over = true; mine.forEach((x, j) => { if(x) open[j] = true; }); draw(); beep(120, 0, .4, .14, 'square');
      B.classList.remove('shake'); void B.offsetWidth; B.classList.add('shake'); say('💥 Бах! Попробуй ещё раз — жми 🔁'); return; }
    reveal(i); beep(880, 0, .05, .04);
    if(open.filter(Boolean).length === N * N - MN){ over = true; mine.forEach((x, j) => { if(x) flag[j] = true; }); draw();
      const c = soloPay(5); confetti(); say(`🏆 Поле разминировано!${c ? ` +${c} 🪙` : ''}`); return; }
    draw();
  }
  B.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if(b) act(+b.dataset.i, flagMode); });
  B.addEventListener('contextmenu', e => { const b = e.target.closest('[data-i]'); if(b){ e.preventDefault(); act(+b.dataset.i, true); } });
  $('#mnMode', m).onclick = () => { flagMode = !flagMode; $('#mnMode', m).textContent = flagMode ? '🚩 Флажки' : '👆 Открывать'; $('#mnMode', m).classList.toggle('sec', !flagMode); };
  $('#mnNew', m).onclick = reset;
  reset();
}

// ---- Повтори: the animals sing a tune, repeat it
function seqGame(){
  const P = [{e:'🐸', c:'#6ccf5a', f:392}, {e:'🐱', c:'#ffd23f', f:494}, {e:'🐶', c:'#4f8bff', f:587}, {e:'🐰', c:'#ff5fa2', f:698}];
  let alive = true;
  const m = modal(`<h2>🎵 Повтори</h2><p>Зверята поют по очереди — запомни, кто пел, и нажми их в том же порядке. Каждый уровень на одну ноту длиннее! Каждые 2 уровня — 🪙.</p>
    <div class="gstatus" id="sqSt">Готов? Жми «Играть»</div>
    <div class="seq">${P.map((p, i) => `<button data-p="${i}" style="--c:${p.c}">${p.e}</button>`).join('')}</div>
    <div class="btns"><button class="btn" id="sqGo">Играть ▶</button></div>`, () => { alive = false; });
  const pads = [...m.querySelectorAll('[data-p]')], say = t => $('#sqSt', m).innerHTML = t;
  let seq = [], pos = 0, busy = true;
  const flash = (i, ms) => { const b = pads[i]; b.classList.add('lit'); beep(P[i].f, 0, ms / 1000 * .9, .09, 'triangle'); setTimeout(() => b.classList.remove('lit'), ms); };
  async function show(){
    busy = true; say(`👀 Смотри и слушай… Уровень ${seq.length}`); await sleep(700);
    for(const i of seq){ if(!alive) return; const t = Math.max(220, 430 - seq.length * 15); flash(i, t); await sleep(t + 180); }
    busy = false; pos = 0; say('👉 Твоя очередь!');
  }
  const next = () => { seq.push(Math.floor(Math.random() * 4)); show(); };
  m.querySelector('.seq').onclick = e => {
    const b = e.target.closest('[data-p]'); if(!b || busy) return; const i = +b.dataset.p; flash(i, 220);
    if(i !== seq[pos]){
      busy = true; beep(150, .1, .4, .12, 'square'); const lvl = seq.length - 1, c = soloPay(Math.floor(lvl / 2));
      if(lvl >= 8) confetti();
      say(`😵 Ой, не тот! Пройдено уровней: <b>${lvl}</b>${c ? ` · +${c} 🪙` : ''}`); $('#sqGo', m).classList.remove('hidden'); $('#sqGo', m).textContent = 'Ещё раз 🔁'; return;
    }
    if(++pos === seq.length){ busy = true; say('✅ Верно!'); setTimeout(() => alive && next(), 800); }
  };
  $('#sqGo', m).onclick = () => { seq = []; $('#sqGo', m).classList.add('hidden'); next(); };
}

// ---- Пятнашки
function p15Game(){
  const m = modal(`<h2>🔢 Пятнашки</h2><p>Нажимай на плитку рядом с пустым местом — она сдвинется. Расставь числа от 1 до 15 по порядку. Собрал — +5 🪙.</p>
    <div class="gstatus" id="pzSt">Ходов: 0</div><div class="p15" id="pzB"></div>
    <div class="btns"><button class="btn sec" id="pzNew">🔁 Перемешать</button></div>`);
  const B = $('#pzB', m);
  let b, moves, done;
  const adj = (i, j) => (Math.abs(i - j) === 4) || (Math.abs(i - j) === 1 && Math.floor(i / 4) === Math.floor(j / 4));
  function mix(){
    b = [...Array(15).keys()].map(x => x + 1).concat(0); let e = 15, prev = -1;
    for(let k = 0; k < 160 || b.every((v, i) => v === (i + 1) % 16); k++){
      const opts = [e - 4, e + 4, e - 1, e + 1].filter(j => j >= 0 && j < 16 && j !== prev && adj(e, j)); const j = opts[Math.floor(Math.random() * opts.length)];
      [b[e], b[j]] = [b[j], b[e]]; prev = e; e = j; }
    moves = 0; done = false; draw(); $('#pzSt', m).textContent = 'Ходов: 0';
  }
  function draw(){ B.innerHTML = b.map((v, i) => v ? `<button data-i="${i}" class="${v === i + 1 ? 'ok' : ''}">${v}</button>` : '<i></i>').join(''); }
  B.onclick = e => {
    const t = e.target.closest('[data-i]'); if(!t || done) return; const i = +t.dataset.i, z = b.indexOf(0); if(!adj(i, z)) return;
    [b[i], b[z]] = [b[z], b[i]]; moves++; beep(600 + b[z] * 20, 0, .04, .04); draw();
    if(b.every((v, k) => v === (k + 1) % 16)){ done = true; const c = soloPay(5); confetti(); $('#pzSt', m).innerHTML = `🏆 Собрано за ${moves} ${plural(moves, 'ход', 'хода', 'ходов')}!${c ? ` +${c} 🪙` : ''}`; }
    else $('#pzSt', m).textContent = 'Ходов: ' + moves;
  };
  $('#pzNew', m).onclick = mix;
  mix();
}

// ---- Счёт на скорость
function mathGame(){
  let run = false, timer = null;
  const m = modal(`<h2>➕ Счёт на скорость</h2><p>Решай примеры за 30 секунд! Ошибка — минус 3 секунды. Каждые 3 правильных ответа — 🪙.</p>
    <div class="mathg"><div class="mhud"><span id="maS">✅ 0</span><span id="maT">⏱ 30</span></div><div class="mq" id="maQ">2 + 2 = ?</div><div class="mans" id="maA"></div>
      <div class="sstart" id="maGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; clearInterval(timer); });
  const box = m.querySelector('.mathg');
  let score = 0, endAt = 0, ans = 0;
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function ask(){
    const lvl = score, op = lvl < 4 ? (Math.random() < .6 ? '+' : '−') : ['+', '−', '×'][R(0, 2)];
    let a, b;
    if(op === '×'){ a = R(2, lvl < 10 ? 5 : 9); b = R(2, 9); ans = a * b; }
    else { const top = 10 + lvl * 4; a = R(1, top); b = R(1, top); if(op === '−' && b > a) [a, b] = [b, a]; ans = op === '+' ? a + b : a - b; }
    $('#maQ', m).textContent = `${a} ${op} ${b} = ?`;
    const opts = new Set([ans]); while(opts.size < 4){ const v = ans + R(-10, 10); if(v >= 0) opts.add(v); }
    $('#maA', m).innerHTML = [...opts].sort(() => Math.random() - .5).map(v => `<button data-v="${v}">${v}</button>`).join('');
  }
  $('#maA', m).onclick = e => {
    const b = e.target.closest('[data-v]'); if(!b || !run) return;
    if(+b.dataset.v === ans){ score++; beep(990, 0, .07, .05); $('#maS', m).textContent = '✅ ' + score; ask(); }
    else { endAt -= 3000; beep(160, 0, .2, .1, 'square'); b.classList.add('wrong'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
  };
  function end(){ run = false; clearInterval(timer); $('#maGo', m).classList.remove('hidden');
    $('#maGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 3)), '3 ответа', ['ответ', 'ответа', 'ответов']); }
  $('#maGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; $('#maS', m).textContent = '✅ 0'; ask();
    $('#maGo', m).classList.add('hidden'); run = true; endAt = performance.now() + 30000; clearInterval(timer);
    timer = setInterval(() => { if(!document.body.contains(box)) return clearInterval(timer); const left = (endAt - performance.now()) / 1000;
      $('#maT', m).textContent = '⏱ ' + Math.max(0, Math.ceil(left)); if(left <= 0) end(); }, 100); };
}

// ---- Разбей стенку: bounce the ball with the paddle
function bricksGame(){
  let run = false; const keys = {};
  const kd = e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ keys[e.key] = e.type === 'keydown'; if(run) e.preventDefault(); } };
  const m = modal(`<h2>🧱 Разбей стенку</h2><p>Двигай доску мышкой, пальцем или стрелками и не урони мячик! Каждые 5 кирпичей — 🪙.</p>
    <div class="snk"><canvas id="bkC" width="360" height="440"></canvas><div class="shud"><span id="bkS">0</span><span id="bkV">Ур. 1</span><span id="bkL">❤️❤️❤️</span></div>
      <div class="sstart" id="bkGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', kd); removeEventListener('keyup', kd); });
  addEventListener('keydown', kd); addEventListener('keyup', kd);
  const cv = $('#bkC', m), cx = cv.getContext('2d'), W = 360, H = 440, PW = 76, PY = H - 26, R = 7, COLS = ['#ff4d5e', '#ff9a3c', '#ffd23f', '#4fd17a', '#3f6bff'];
  let px = W / 2, ball, bricks, score, lives, lvl, last, wait;
  const move = e => { const r = cv.getBoundingClientRect(); px = Math.max(PW / 2, Math.min(W - PW / 2, (e.clientX - r.left) / r.width * W)); };
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move);
  const build = () => { bricks = []; const bw = (W - 16 - 6 * 6) / 7;
    for(let r = 0; r < 5; r++) for(let c = 0; c < 7; c++) bricks.push({x:8 + c * (bw + 6), y:50 + r * 24, w:bw, h:18, col:COLS[r]}); };
  const resetBall = () => { const sp = 250 + lvl * 30; ball = {x:px, y:PY - R - 2, vx:(Math.random() < .5 ? -1 : 1) * sp * .5, vy:-sp * .85}; wait = .8; };
  const hud = () => { $('#bkS', m).textContent = score; $('#bkV', m).textContent = 'Ур. ' + lvl; $('#bkL', m).textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(3 - Math.max(0, lives)); };
  const rr = (x, y, w, h, r) => { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); };
  function draw(){
    const gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a1d55'); gr.addColorStop(1, '#5b3fd6'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
    cx.lineWidth = 3; cx.strokeStyle = '#1d1a2e';
    for(const b of bricks){ cx.fillStyle = b.col; rr(b.x, b.y, b.w, b.h, 6); cx.fill(); cx.stroke(); cx.fillStyle = '#fff6'; cx.fillRect(b.x + 5, b.y + 4, b.w - 10, 3); }
    cx.fillStyle = '#ff5fa2'; rr(px - PW / 2, PY, PW, 14, 7); cx.fill(); cx.stroke();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(ball.x, ball.y, R, 0, 7); cx.fill(); cx.stroke();
  }
  function end(){ run = false; $('#bkGo', m).classList.remove('hidden'); $('#bkGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 кирпичей', ['кирпич', 'кирпича', 'кирпичей']); }
  function step(dt){
    if(keys.ArrowLeft) px = Math.max(PW / 2, px - 420 * dt); if(keys.ArrowRight) px = Math.min(W - PW / 2, px + 420 * dt);
    if(wait > 0){ wait -= dt; ball.x = px; ball.y = PY - R - 2; return; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if(ball.x < R){ ball.x = R; ball.vx = Math.abs(ball.vx); } if(ball.x > W - R){ ball.x = W - R; ball.vx = -Math.abs(ball.vx); }
    if(ball.y < R){ ball.y = R; ball.vy = Math.abs(ball.vy); }
    if(ball.vy > 0 && ball.y + R >= PY && ball.y + R <= PY + 14 && Math.abs(ball.x - px) <= PW / 2 + R){
      const sp = Math.hypot(ball.vx, ball.vy), k = (ball.x - px) / (PW / 2 + R); ball.vx = sp * k * .85; ball.vy = -Math.sqrt(Math.max(1, sp * sp - ball.vx * ball.vx)); beep(440, 0, .05, .04); }
    for(let i = 0; i < bricks.length; i++){ const b = bricks[i];
      if(ball.x + R > b.x && ball.x - R < b.x + b.w && ball.y + R > b.y && ball.y - R < b.y + b.h){
        const ox = Math.min(ball.x + R - b.x, b.x + b.w - ball.x + R), oy = Math.min(ball.y + R - b.y, b.y + b.h - ball.y + R);
        if(ox < oy) ball.vx = -ball.vx; else ball.vy = -ball.vy;
        bricks.splice(i, 1); score++; beep(700 + (bricks.length % 7) * 60, 0, .05, .04); hud(); break; } }
    if(!bricks.length){ lvl++; build(); resetBall(); hud(); confetti(); }
    if(ball.y > H + R){ lives--; hud(); beep(160, 0, .25, .12, 'square'); if(lives <= 0) return end(); resetBall(); }
  }
  const frame = t => { if(!run || !document.body.contains(cv)) return; let dt = Math.min(.05, (t - last) / 1000); last = t;
    while(dt > 0 && run){ const s = Math.min(dt, .008); step(s); dt -= s; } if(run) draw(); requestAnimationFrame(frame); };
  score = 0; lives = 3; lvl = 1; build(); resetBall(); draw();
  $('#bkGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; lives = 3; lvl = 1; build(); resetBall(); hud();
    $('#bkGo', m).classList.add('hidden'); run = true; last = performance.now(); requestAnimationFrame(frame); };
}

// ---- Лабиринт
function mazeGame(){
  const key = e => { const k = {ArrowUp:'u', ArrowDown:'d', ArrowLeft:'l', ArrowRight:'r'}[e.key]; if(k){ e.preventDefault(); go(k); } };
  const m = modal(`<h2>🧭 Лабиринт</h2><p>Проведи 🐾 к флажку 🏁. Стрелки, свайп или кнопки. За каждый лабиринт — 🪙, а следующий будет больше!</p>
    <div class="gstatus" id="mzSt">Уровень 1</div><div class="snk"><canvas id="mzC" width="360" height="360"></canvas></div>
    <div class="padbtns"><i></i><button data-d="u">⬆️</button><i></i><button data-d="l">⬅️</button><button data-d="d">⬇️</button><button data-d="r">➡️</button></div>`,
    () => removeEventListener('keydown', key));
  addEventListener('keydown', key);
  const cv = $('#mzC', m), cx = cv.getContext('2d');
  let n, right, down, pos, seen, lvl = 1, steps;
  function gen(){
    n = Math.min(4 + lvl * 2, 20); right = Array(n * n).fill(true); down = Array(n * n).fill(true);
    const vis = Array(n * n).fill(false), st = [0]; vis[0] = true;
    while(st.length){ const i = st[st.length - 1], r = Math.floor(i / n), c = i % n;
      const nb = [[r > 0, i - n, 'u'], [r < n - 1, i + n, 'd'], [c > 0, i - 1, 'l'], [c < n - 1, i + 1, 'r']].filter(([ok, j]) => ok && !vis[j]);
      if(!nb.length){ st.pop(); continue; }
      const [, j, d] = nb[Math.floor(Math.random() * nb.length)];
      if(d === 'r') right[i] = false; else if(d === 'l') right[j] = false; else if(d === 'd') down[i] = false; else down[j] = false;
      vis[j] = true; st.push(j); }
    pos = 0; seen = new Set([0]); steps = 0; $('#mzSt', m).textContent = `Уровень ${lvl} · лабиринт ${n}×${n}`; draw();
  }
  function draw(){
    const S = 360 / n; cx.fillStyle = '#fff8e8'; cx.fillRect(0, 0, 360, 360);
    cx.fillStyle = '#ffe08a'; for(const i of seen) cx.fillRect((i % n) * S, Math.floor(i / n) * S, S, S);
    cx.strokeStyle = '#1d1a2e'; cx.lineWidth = Math.max(2, 5 - n / 6); cx.lineCap = 'round'; cx.beginPath();
    for(let i = 0; i < n * n; i++){ const x = (i % n) * S, y = Math.floor(i / n) * S;
      if(right[i] && i % n < n - 1){ cx.moveTo(x + S, y); cx.lineTo(x + S, y + S); }
      if(down[i] && Math.floor(i / n) < n - 1){ cx.moveTo(x, y + S); cx.lineTo(x + S, y + S); } }
    cx.stroke(); cx.lineWidth = 6; cx.strokeRect(3, 3, 354, 354);
    cx.font = `${S * .7}px serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('🏁', (n - .5) * S, (n - .5) * S + 1); cx.fillText('🐾', (pos % n + .5) * S, (Math.floor(pos / n) + .5) * S + 1);
  }
  function go(d){
    const r = Math.floor(pos / n), c = pos % n;
    const ok = d === 'r' ? c < n - 1 && !right[pos] : d === 'l' ? c > 0 && !right[pos - 1] : d === 'd' ? r < n - 1 && !down[pos] : r > 0 && !down[pos - n];
    if(!ok){ beep(140, 0, .06, .05, 'square'); return; }
    pos += d === 'r' ? 1 : d === 'l' ? -1 : d === 'd' ? n : -n; seen.add(pos); steps++; beep(600, 0, .03, .03); draw();
    if(pos === n * n - 1){ const c2 = soloPay(1); confetti(); beep(880, 0, .1); beep(1320, .12, .2);
      $('#mzSt', m).innerHTML = `🏆 Выход найден!${c2 ? ' +1 🪙' : ''} Дальше — больше…`; lvl++; setTimeout(() => document.body.contains(cv) && gen(), 1400); pos = -1; }
  }
  const goSafe = d => { if(pos >= 0) go(d); };
  let sx = 0, sy = 0;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  cv.addEventListener('pointerup', e => { const dx = e.clientX - sx, dy = e.clientY - sy; if(Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    goSafe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); });
  m.querySelector('.padbtns').onclick = e => { const b = e.target.closest('[data-d]'); if(b) goSafe(b.dataset.d); };
  gen();
  window.__maze = () => ({n, right, down, pos});
}

// ---- Найди другой
function oddGame(){
  const PAIRS = [['😀', '😃'], ['🐱', '😺'], ['🍎', '🍅'], ['🌝', '🌚'], ['🐻', '🐨'], ['⭐️', '🌟'], ['🙂', '🙃'], ['🐟', '🐠'], ['🍊', '🍑'], ['🔵', '🟣'],
    ['🐶', '🐕'], ['❤️', '🧡'], ['🌲', '🌳'], ['🦁', '🐯'], ['🍏', '🥝'], ['😎', '🤓'], ['🐸', '🐢'], ['🌸', '🌺']];
  let run = false, timer = null;
  const m = modal(`<h2>😃 Найди другой</h2><p>Все смайлики одинаковые, кроме одного — найди его! 30 секунд, ошибка — минус 2 секунды. Каждые 3 находки — 🪙.</p>
    <div class="mathg"><div class="mhud"><span id="odS">✅ 0</span><span id="odT">⏱ 30</span></div><div class="oddg" id="odG"></div>
      <div class="sstart" id="odGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; clearInterval(timer); });
  const box = m.querySelector('.mathg'), G2 = $('#odG', m);
  let score = 0, endAt = 0, odd = 0;
  function round(){
    const n = Math.min(3 + Math.floor(score / 3), 8), p = PAIRS[Math.floor(Math.random() * PAIRS.length)], [a, b] = Math.random() < .5 ? p : [p[1], p[0]];
    odd = Math.floor(Math.random() * n * n);
    G2.style.gridTemplateColumns = `repeat(${n},1fr)`; G2.style.fontSize = Math.floor(200 / n) + 'px';
    G2.innerHTML = Array.from({length:n * n}, (_, i) => `<button data-i="${i}">${i === odd ? b : a}</button>`).join('');
  }
  G2.onclick = e => { const t = e.target.closest('[data-i]'); if(!t || !run) return;
    if(+t.dataset.i === odd){ score++; beep(990, 0, .07, .05); $('#odS', m).textContent = '✅ ' + score; round(); }
    else { endAt -= 2000; beep(160, 0, .2, .1, 'square'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); } };
  function end(){ run = false; clearInterval(timer); $('#odGo', m).classList.remove('hidden');
    $('#odGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 3)), '3 находки', ['находка', 'находки', 'находок']); }
  $('#odGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; $('#odS', m).textContent = '✅ 0'; round();
    $('#odGo', m).classList.add('hidden'); run = true; endAt = performance.now() + 30000; clearInterval(timer);
    timer = setInterval(() => { if(!document.body.contains(box)) return clearInterval(timer); const left = (endAt - performance.now()) / 1000;
      $('#odT', m).textContent = '⏱ ' + Math.max(0, Math.ceil(left)); if(left <= 0) end(); }, 100); };
  window.__odd = () => odd;
}

// ---- Башня: drop each floor exactly on the one below
function towerGame(){
  let run = false;
  const key = e => { if((e.key === ' ' || e.key === 'ArrowDown') && run){ e.preventDefault(); drop(); } };
  const m = modal(`<h2>🏗️ Башня</h2><p>Этаж ездит туда-сюда — нажми (или пробел), чтобы поставить его. Что свисает — отваливается! Ровно попал — этаж не уменьшится. Каждые 3 этажа — 🪙.</p>
    <div class="snk"><canvas id="twC" width="360" height="480"></canvas><div class="shud"><span id="twS">0</span></div>
      <div class="sstart" id="twGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', key); });
  addEventListener('keydown', key);
  const cv = $('#twC', m), cx = cv.getContext('2d'), W = 360, H = 480, FH = 26, COLS = ['#ff4d5e', '#ff9a3c', '#ffd23f', '#4fd17a', '#3fc8ff', '#8b5cff', '#ff5fa2'];
  let stack, cur, dir, speed, score, cam, last, bits;
  cv.addEventListener('pointerdown', () => { if(run) drop(); });
  function reset(){ stack = [{x:90, w:180}]; score = 0; cam = 0; bits = []; speed = 140; next(); }
  function next(){ const top = stack[stack.length - 1]; cur = {x:Math.random() < .5 ? -top.w : W, w:top.w}; dir = cur.x < 0 ? 1 : -1; }
  function drop(){
    const top = stack[stack.length - 1], a = Math.max(cur.x, top.x), b = Math.min(cur.x + cur.w, top.x + top.w);
    if(b - a <= 0){ bits.push({x:cur.x, w:cur.w, y:stack.length, vy:0}); return end(); }
    let x = a, w = b - a;
    if(Math.abs(cur.x - top.x) < 5){ x = top.x; w = top.w; beep(1320, 0, .1, .06); }
    else { beep(520 + score * 15, 0, .06, .05); bits.push({x:cur.x < top.x ? cur.x : b, w:cur.w - w, y:stack.length, vy:0}); }
    stack.push({x, w}); score++; $('#twS', m).textContent = score; speed = Math.min(420, speed + 9); next();
  }
  function end(){ run = false; beep(160, 0, .3, .12, 'square'); $('#twGo', m).classList.remove('hidden');
    $('#twGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 3)), '3 этажа', ['этаж', 'этажа', 'этажей']); }
  const yOf = i => H - 40 - (i + 1) * FH + cam;
  function draw(){
    const gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7fd3ff'); gr.addColorStop(1, '#ffe7b3'); cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
    cx.fillStyle = '#6ccf5a'; cx.fillRect(0, H - 40 + cam, W, 40);
    cx.lineWidth = 3; cx.strokeStyle = '#1d1a2e';
    const box = (x, y, w, col) => { cx.fillStyle = col; cx.fillRect(x, y, w, FH); cx.strokeRect(x, y, w, FH); cx.fillStyle = '#fff8';
      for(let k = x + 8; k < x + w - 10; k += 18) cx.fillRect(k, y + 7, 9, 10); };
    stack.forEach((f, i) => box(f.x, yOf(i), f.w, COLS[i % COLS.length]));
    for(const b of bits) box(b.x, yOf(b.y) + b.vy, b.w, '#999');
    if(run) box(cur.x, yOf(stack.length), cur.w, COLS[stack.length % COLS.length]);
  }
  const frame = t => {
    if(!document.body.contains(cv)) return; const dt = Math.min(.05, (t - last) / 1000); last = t;
    if(run){ cur.x += dir * speed * dt; if(cur.x + cur.w > W + 40) dir = -1; if(cur.x < -40) dir = 1; }
    const want = Math.max(0, (stack.length - 9) * FH); cam += (want - cam) * Math.min(1, dt * 5);
    for(const b of bits) b.vy += 600 * dt * dt * 60 / 60 + 6; bits = bits.filter(b => yOf(b.y) + b.vy < H + 60);
    draw(); if(run || bits.length) requestAnimationFrame(frame);
  };
  reset(); draw();
  $('#twGo', m).onclick = e => { if(!e.target.closest('.btn')) return; reset(); $('#twS', m).textContent = 0;
    $('#twGo', m).classList.add('hidden'); run = true; last = performance.now(); requestAnimationFrame(frame); };
  window.__tower = () => ({cur, top:stack[stack.length - 1]});
}

// ---- Гонки: three lanes, dodge the cars
function raceGame(){
  let run = false;
  const key = e => { if(!run) return; if(e.key === 'ArrowLeft'){ e.preventDefault(); lane = Math.max(0, lane - 1); } if(e.key === 'ArrowRight'){ e.preventDefault(); lane = Math.min(2, lane + 1); } };
  const m = modal(`<h2>🏎️ Гонки</h2><p>Стрелки или нажимай слева / справа от машины, чтобы перестроиться. Объезжай машины, собирай ⭐️ (+3). Каждые 5 очков — 🪙.</p>
    <div class="snk"><canvas id="rcC" width="360" height="480"></canvas><div class="shud"><span id="rcS">0</span></div>
      <div class="sstart" id="rcGo"><button class="btn">Поехали ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', key); });
  addEventListener('keydown', key);
  const cv = $('#rcC', m), cx = cv.getContext('2d'), W = 360, H = 480, LX = [75, 180, 285], PY = H - 90, CARS = ['#3f6bff', '#4fd17a', '#ff9a3c', '#8b5cff', '#ffd23f'];
  let lane, px, items, score, speed, gap, road, last;
  cv.addEventListener('pointerdown', e => { if(!run) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; if(x < px - 20) lane = Math.max(0, lane - 1); else if(x > px + 20) lane = Math.min(2, lane + 1); });
  function car(x, y, col, me){
    cx.save(); cx.translate(x, y); cx.lineWidth = 3; cx.strokeStyle = '#1d1a2e';
    cx.fillStyle = '#1d1a2e'; for(const [wx, wy] of [[-26, -24], [18, -24], [-26, 12], [18, 12]]) cx.fillRect(wx, wy, 8, 16);
    cx.fillStyle = col; cx.beginPath(); cx.roundRect ? cx.roundRect(-20, -34, 40, 68, 10) : cx.rect(-20, -34, 40, 68); cx.fill(); cx.stroke();
    cx.fillStyle = '#bfe9ff'; cx.fillRect(-14, me ? -22 : 8, 28, 12); cx.strokeRect(-14, me ? -22 : 8, 28, 12);
    if(me){ cx.fillStyle = '#fff'; cx.fillRect(-3, -34, 6, 68); } cx.restore();
  }
  function draw(){
    cx.fillStyle = '#4fd17a'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#555a66'; cx.fillRect(22, 0, W - 44, H);
    cx.fillStyle = '#fff'; for(const lx of [127, 232]) for(let y = (road % 60) - 60; y < H; y += 60) cx.fillRect(lx - 3, y, 6, 30);
    cx.fillStyle = '#ffd23f'; cx.fillRect(22, 0, 6, H); cx.fillRect(W - 28, 0, 6, H);
    for(const it of items){ if(it.k === 'star'){ cx.font = '34px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('⭐️', LX[it.l], it.y); } else car(LX[it.l], it.y, it.col, false); }
    car(px, PY, '#ff4d5e', true);
  }
  function end(){ run = false; beep(120, 0, .4, .14, 'square'); $('#rcGo', m).classList.remove('hidden');
    $('#rcGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 очков'); }
  const frame = t => {
    if(!run || !document.body.contains(cv)) return; const dt = Math.min(.05, (t - last) / 1000); last = t;
    speed += dt * 8; road += speed * dt; px += (LX[lane] - px) * Math.min(1, dt * 14);
    gap -= speed * dt;
    if(gap <= 0){ const free = [0, 1, 2], l = free[Math.floor(Math.random() * 3)], star = Math.random() < .25;
      items.push({l, y:-50, k:star ? 'star' : 'car', col:CARS[Math.floor(Math.random() * CARS.length)], v:star ? 0 : 40 + Math.random() * 60});
      if(!star && Math.random() < Math.min(.45, speed / 1000)) items.push({l:(l + 1 + Math.floor(Math.random() * 2)) % 3, y:-50, k:'car', col:CARS[Math.floor(Math.random() * CARS.length)], v:40});
      gap = 150 + Math.random() * 150; }
    for(const it of items){ it.y += (speed - (it.v || 0)) * dt;
      if(Math.abs(it.y - PY) < (it.k === 'star' ? 40 : 62) && Math.abs(LX[it.l] - px) < 34){
        if(it.k === 'star'){ it.gone = true; score += 3; beep(1320, 0, .08, .05); } else { draw(); return end(); } }
      if(!it.passed && it.k === 'car' && it.y > PY + 70){ it.passed = true; score++; } }
    items = items.filter(i => !i.gone && i.y < H + 60); $('#rcS', m).textContent = score;
    draw(); requestAnimationFrame(frame);
  };
  const reset = () => { lane = 1; px = LX[1]; items = []; score = 0; speed = 260; gap = 200; road = 0; };
  reset(); draw();
  $('#rcGo', m).onclick = e => { if(!e.target.closest('.btn')) return; reset(); $('#rcGo', m).classList.add('hidden'); run = true; last = performance.now(); requestAnimationFrame(frame); };
}

// ---- Судоку 4×4 and 6×6
function sudokuGame(){
  const m = modal(`<h2>🔢 Судоку</h2><p>В каждой строке, столбце и рамке цифры не повторяются. Нажми на пустую клетку, потом на цифру. Решил — 🪙!</p>
    <div class="mbar"><button class="btn sec" data-sz="4">4×4 лёгкое</button><button class="btn sec" data-sz="6">6×6 посложнее</button></div>
    <div class="gstatus" id="sdSt">Выбери размер</div><div class="sdk" id="sdB"></div><div class="sdpad" id="sdP"></div>`);
  let n, br, bc, cells, fixed, sel = -1, done;
  const R = a => a[Math.floor(Math.random() * a.length)];
  function make(size){
    n = size; br = 2; bc = size === 4 ? 2 : 3;
    // a correct grid from a pattern, then shuffled: digits, rows in a band, columns in a stack, bands, stacks
    const base = (r, c) => (bc * (r % br) + Math.floor(r / br) + c) % n;
    const dig = shuffle([...Array(n).keys()].map(x => x + 1), Math.random);
    const bands = shuffle([...Array(n / br).keys()], Math.random), stacks = shuffle([...Array(n / bc).keys()], Math.random);
    const rows = bands.flatMap(b => shuffle([...Array(br).keys()], Math.random).map(r => b * br + r));
    const cols = stacks.flatMap(s => shuffle([...Array(bc).keys()], Math.random).map(c => s * bc + c));
    const sol = []; for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) sol.push(dig[base(rows[r], cols[c])]);
    const holes = new Set(shuffle([...Array(n * n).keys()], Math.random).slice(0, n === 4 ? 9 : 20));
    cells = sol.map((v, i) => holes.has(i) ? 0 : v); fixed = cells.map(v => v > 0); sel = -1; done = false;
    $('#sdSt', m).textContent = 'Заполни все пустые клетки';
    m.querySelectorAll('[data-sz]').forEach(b => b.classList.toggle('sec', +b.dataset.sz !== n));
    draw();
  }
  const bad = i => { const v = cells[i]; if(!v) return false; const r = Math.floor(i / n), c = i % n;
    return cells.some((w, j) => j !== i && w === v && (Math.floor(j / n) === r || j % n === c || (Math.floor(Math.floor(j / n) / br) === Math.floor(r / br) && Math.floor((j % n) / bc) === Math.floor(c / bc)))); };
  function draw(){
    const B = $('#sdB', m); B.style.gridTemplateColumns = `repeat(${n},1fr)`;
    B.innerHTML = cells.map((v, i) => { const r = Math.floor(i / n), c = i % n;
      return `<button data-i="${i}" class="${fixed[i] ? 'fx' : ''} ${i === sel ? 'sel' : ''} ${bad(i) ? 'bad' : ''} ${c % bc === bc - 1 && c < n - 1 ? 'rb' : ''} ${r % br === br - 1 && r < n - 1 ? 'bb' : ''}">${v || ''}</button>`; }).join('');
    $('#sdP', m).innerHTML = [...Array(n).keys()].map(k => `<button data-v="${k + 1}">${k + 1}</button>`).join('') + '<button data-v="0">⌫</button>';
  }
  $('#sdB', m).onclick = e => { const b = e.target.closest('[data-i]'); if(!b || done) return; const i = +b.dataset.i; if(fixed[i]) return; sel = i; draw(); };
  $('#sdP', m).onclick = e => { const b = e.target.closest('[data-v]'); if(!b || done || sel < 0) return; cells[sel] = +b.dataset.v; beep(700, 0, .04, .04);
    if(cells.every(v => v) && cells.every((_, i) => !bad(i))){ done = true; const c = soloPay(n === 4 ? 2 : 5); confetti(); $('#sdSt', m).innerHTML = `🏆 Решено!${c ? ` +${c} 🪙` : ''}`; sel = -1; }
    draw(); };
  m.querySelector('.mbar').onclick = e => { const b = e.target.closest('[data-sz]'); if(b) make(+b.dataset.sz); };
  make(4);
  window.__sdk = () => ({n, cells, fixed, bad:cells.map((_, i) => bad(i))});
}

// ---- Лопай шарики
function popGame(){
  let run = false, timer = null;
  const m = modal(`<h2>🎈 Лопай шарики</h2><p>Лопай шарики, пока не улетели! Золотой ⭐️ — +5. Чёрный 💣 не трогай — минус жизнь. 30 секунд. Каждые 5 очков — 🪙.</p>
    <div class="popg" id="pg"><div class="shud"><span id="pgS">0</span><span id="pgL">❤️❤️❤️</span><span id="pgT">30</span></div>
      <div class="sstart" id="pgGo"><button class="btn">Играть ▶</button></div></div>`, () => { run = false; clearInterval(timer); });
  const box = $('#pg', m), HUE = ['#ff4d5e', '#ff9a3c', '#ffd23f', '#4fd17a', '#3fc8ff', '#8b5cff', '#ff5fa2'];
  let score = 0, lives = 3, t0 = 0, next = 0, balls = [];
  const hud = () => { $('#pgS', m).textContent = score; $('#pgL', m).textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(3 - Math.max(0, lives)); };
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('.bal'); if(!el || !run) return; const b = balls.find(x => x.el === el); if(!b || b.gone) return;
    b.gone = true; el.classList.add('boom'); setTimeout(() => el.remove(), 250);
    if(b.k === 'bomb'){ lives--; beep(150, 0, .25, .12, 'square'); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
    else { score += b.k === 'gold' ? 5 : 1; beep(b.k === 'gold' ? 1320 : 600 + Math.random() * 400, 0, .06, .05); }
    hud(); if(lives <= 0) end();
  });
  function end(){ run = false; clearInterval(timer); balls.forEach(b => b.el.remove()); balls = [];
    $('#pgGo', m).classList.remove('hidden'); $('#pgGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 очков'); }
  function tick(){
    if(!run || !document.body.contains(box)) return clearInterval(timer);
    const now = performance.now(), el = (now - t0) / 1000, left = 30 - el, Hh = box.clientHeight, Ww = box.clientWidth;
    $('#pgT', m).textContent = Math.max(0, Math.ceil(left)); if(left <= 0) return end();
    if(now >= next){ const r = Math.random(), k = r < .13 ? 'bomb' : r < .2 ? 'gold' : 'bal', d = document.createElement('div');
      d.className = 'bal ' + k; d.style.setProperty('--c', k === 'bomb' ? '#2a2a33' : k === 'gold' ? '#ffd23f' : HUE[Math.floor(Math.random() * HUE.length)]);
      d.innerHTML = k === 'bomb' ? '💣' : k === 'gold' ? '⭐️' : ''; box.appendChild(d);
      balls.push({el:d, k, x:10 + Math.random() * (Ww - 70), y:Hh + 10, v:70 + Math.random() * 50 + el * 4, w:Math.random() * 6});
      next = now + Math.max(220, 600 - el * 12); }
    for(const b of balls){ if(b.gone) continue; b.y -= b.v * .05; b.el.style.transform = `translate(${b.x + Math.sin(now / 400 + b.w) * 10}px, ${b.y}px)`;
      if(b.y < -90){ b.gone = true; b.el.remove(); } }
    balls = balls.filter(b => !b.gone);
  }
  $('#pgGo', m).onclick = e => { if(!e.target.closest('.btn')) return; score = 0; lives = 3; hud(); balls.forEach(b => b.el.remove()); balls = [];
    $('#pgGo', m).classList.add('hidden'); run = true; t0 = next = performance.now(); clearInterval(timer); timer = setInterval(tick, 50); };
}

// ---- Фрукты три в ряд
function gemsGame(){
  const F = ['🍎', '🍋', '🍇', '🫐', '🍊', '🍉'], N = 7, MOVES = 25;
  const m = modal(`<h2>🍇 Фрукты три в ряд</h2><p>Нажми на фрукт, потом на соседний — они поменяются. Собери три и больше одинаковых в ряд! ${MOVES} ходов. Каждые 10 фруктов — 🪙.</p>
    <div class="gstatus" id="gmSt">Очки: 0 · ходов: ${MOVES}</div><div class="gems" id="gmB"></div>
    <div class="btns"><button class="btn sec" id="gmNew">🔁 Заново</button></div>`);
  const B = $('#gmB', m);
  let b, sel, score, moves, busy, over;
  const R = () => Math.floor(Math.random() * F.length);
  function matches(){ const hit = new Set();
    for(let r = 0; r < N; r++) for(let c = 0; c < N; c++){ const i = r * N + c, v = b[i]; if(v < 0) continue;
      if(c <= N - 3 && b[i + 1] === v && b[i + 2] === v){ let k = c; while(k < N && b[r * N + k] === v){ hit.add(r * N + k); k++; } }
      if(r <= N - 3 && b[i + N] === v && b[i + 2 * N] === v){ let k = r; while(k < N && b[k * N + c] === v){ hit.add(k * N + c); k++; } } }
    return hit; }
  function reset(){ do { b = Array.from({length:N * N}, R); } while(matches().size); sel = -1; score = 0; moves = MOVES; busy = over = false; draw(); say(); }
  const say = t => $('#gmSt', m).innerHTML = t || `Очки: <b>${score}</b> · ходов: <b>${moves}</b>`;
  function draw(hit, fall){ B.innerHTML = b.map((v, i) => `<button data-i="${i}" class="${i === sel ? 'sel' : ''} ${hit && hit.has(i) ? 'pop' : ''} ${fall && fall.has(i) ? 'fall' : ''}">${v >= 0 ? F[v] : ''}</button>`).join(''); }
  async function resolve(){
    let combo = 0;
    for(;;){ const hit = matches(); if(!hit.size) break; combo++;
      score += hit.size * combo; beep(600 + combo * 150, 0, .08, .05); draw(hit); await sleep(260);
      hit.forEach(i => b[i] = -1); const fall = new Set();
      for(let c = 0; c < N; c++){ const col = []; for(let r = N - 1; r >= 0; r--) if(b[r * N + c] >= 0) col.push(b[r * N + c]);
        for(let r = N - 1, k = 0; r >= 0; r--, k++){ const v = k < col.length ? col[k] : R(); if(b[r * N + c] !== v || k >= col.length) fall.add(r * N + c); b[r * N + c] = v; } }
      draw(null, fall); await sleep(220); }
    say();
  }
  B.onclick = async e => {
    const t = e.target.closest('[data-i]'); if(!t || busy || over) return; const i = +t.dataset.i;
    if(sel < 0){ sel = i; draw(); return; }
    const a = sel, near = Math.abs(a - i) === N || (Math.abs(a - i) === 1 && Math.floor(a / N) === Math.floor(i / N));
    sel = -1; if(!near){ sel = i; draw(); return; }
    [b[a], b[i]] = [b[i], b[a]];
    if(!matches().size){ [b[a], b[i]] = [b[i], b[a]]; beep(200, 0, .1, .06, 'square'); draw(); t.classList.add('miss'); return; }
    busy = true; moves--; await resolve(); busy = false;
    if(moves <= 0){ over = true; const c = soloPay(Math.floor(score / 10)); if(score >= 60) confetti(); say(`🏁 Ходы кончились! Очки: <b>${score}</b>${c ? ` · +${c} 🪙` : ''}`); }
  };
  $('#gmNew', m).onclick = () => { if(!busy) reset(); };
  reset();
  window.__gems = () => ({b, N});
}

// ---- Космос: shoot the asteroids
function spaceGame(){
  let run = false; const keys = {};
  const kd = e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight'){ keys[e.key] = e.type === 'keydown'; if(run) e.preventDefault(); } };
  const m = modal(`<h2>🚀 Космос</h2><p>Корабль стреляет сам — двигай его мышкой, пальцем или стрелками. Сбивай астероиды, не дай им врезаться в тебя! 👾 = +5. Каждые 10 очков — 🪙.</p>
    <div class="snk"><canvas id="spC" width="360" height="480"></canvas><div class="shud"><span id="spS">0</span><span id="spL">❤️❤️❤️</span></div>
      <div class="sstart" id="spGo"><button class="btn">Полетели ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', kd); removeEventListener('keyup', kd); });
  addEventListener('keydown', kd); addEventListener('keyup', kd);
  const cv = $('#spC', m), cx = cv.getContext('2d'), W = 360, H = 480, PY = H - 50;
  let px, shots, rocks, stars, score, lives, last, fire, spawn, el, hurt;
  const mv = e => { const r = cv.getBoundingClientRect(); px = Math.max(20, Math.min(W - 20, (e.clientX - r.left) / r.width * W)); };
  cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv);
  const reset = () => { px = W / 2; shots = []; rocks = []; score = 0; lives = 3; fire = 0; spawn = 0; el = 0; hurt = 0;
    stars = Array.from({length:50}, () => ({x:Math.random() * W, y:Math.random() * H, s:Math.random() * 2 + .5})); };
  const hud = () => { $('#spS', m).textContent = score; $('#spL', m).textContent = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(3 - Math.max(0, lives)); };
  function draw(){
    cx.fillStyle = '#120c2e'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#fff'; for(const s of stars) cx.fillRect(s.x, s.y, s.s, s.s);
    cx.lineWidth = 3; cx.strokeStyle = '#1d1a2e';
    for(const r of rocks){ if(r.ufo){ cx.font = `${r.r * 2}px serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('👾', r.x, r.y); continue; }
      cx.fillStyle = '#9b7b5c'; cx.beginPath(); for(let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2 + r.a, rr = r.r * (.8 + .2 * Math.sin(k * 3 + r.r)); cx.lineTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr); } cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#7a5d43'; cx.beginPath(); cx.arc(r.x - r.r * .3, r.y - r.r * .2, r.r * .22, 0, 7); cx.fill(); }
    cx.fillStyle = '#ffd23f'; for(const s of shots) cx.fillRect(s.x - 2, s.y - 8, 4, 12);
    if(!(hurt > 0 && Math.floor(hurt * 10) % 2)){ cx.save(); cx.translate(px, PY);
      cx.fillStyle = '#ff5fa2'; cx.beginPath(); cx.moveTo(0, -24); cx.lineTo(16, 16); cx.lineTo(0, 8); cx.lineTo(-16, 16); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#7fd3ff'; cx.beginPath(); cx.arc(0, -4, 5, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#ff9a3c'; cx.beginPath(); cx.moveTo(-6, 12); cx.lineTo(0, 22 + Math.random() * 8); cx.lineTo(6, 12); cx.fill(); cx.restore(); }
  }
  function end(){ run = false; beep(120, 0, .4, .14, 'square'); $('#spGo', m).classList.remove('hidden');
    $('#spGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 10)), '10 очков'); }
  const frame = t => {
    if(!run || !document.body.contains(cv)) return; const dt = Math.min(.05, (t - last) / 1000); last = t; el += dt; hurt = Math.max(0, hurt - dt);
    if(keys.ArrowLeft) px = Math.max(20, px - 320 * dt); if(keys.ArrowRight) px = Math.min(W - 20, px + 320 * dt);
    for(const s of stars){ s.y += s.s * 40 * dt; if(s.y > H) s.y = 0; }
    fire -= dt; if(fire <= 0){ shots.push({x:px, y:PY - 24}); fire = .22; beep(1400, 0, .02, .015, 'square'); }
    spawn -= dt; if(spawn <= 0){ const ufo = Math.random() < .08; rocks.push({x:20 + Math.random() * (W - 40), y:-30, r:ufo ? 16 : 14 + Math.random() * 16, v:70 + Math.random() * 60 + el * 3, a:Math.random() * 6, hp:ufo ? 1 : 1 + (Math.random() < .3), ufo, vx:ufo ? (Math.random() < .5 ? -80 : 80) : 0}); spawn = Math.max(.35, 1 - el / 60); }
    for(const s of shots) s.y -= 520 * dt;
    for(const r of rocks){ r.y += r.v * dt; r.x += r.vx * dt; if(r.x < 16 || r.x > W - 16) r.vx = -r.vx; r.a += dt;
      for(const s of shots) if(!s.gone && Math.hypot(s.x - r.x, s.y - r.y) < r.r + 4){ s.gone = true; if(--r.hp <= 0){ r.gone = true; score += r.ufo ? 5 : 1; beep(r.ufo ? 1320 : 300, 0, .1, .06); } }
      if(!r.gone && hurt <= 0 && Math.hypot(r.x - px, r.y - PY) < r.r + 14){ r.gone = true; lives--; hurt = 1.2; beep(150, 0, .3, .12, 'square'); if(lives <= 0){ hud(); draw(); return end(); } } }
    shots = shots.filter(s => !s.gone && s.y > -20); rocks = rocks.filter(r => !r.gone && r.y < H + 40); hud();
    draw(); requestAnimationFrame(frame);
  };
  reset(); draw();
  $('#spGo', m).onclick = e => { if(!e.target.closest('.btn')) return; reset(); hud(); $('#spGo', m).classList.add('hidden'); run = true; last = performance.now(); requestAnimationFrame(frame); };
}

// ---- Рыбалка
function fishGame(){
  let run = false;
  const key = e => { if(!run) return; if(e.key === 'ArrowLeft') bx = Math.max(30, bx - 25); if(e.key === 'ArrowRight') bx = Math.min(330, bx + 25); if(e.key === ' ' || e.key === 'ArrowDown'){ e.preventDefault(); cast(); } };
  const m = modal(`<h2>🎣 Рыбалка</h2><p>Двигай лодку (мышкой, пальцем или стрелками) и нажми, чтобы закинуть крючок. 🐟 = 1, 🐠 = 2, 🐡 = 3, 🦑 = 5. 👢 — мусор, а 🦈 перекусит леску! 60 секунд. Каждые 5 очков — 🪙.</p>
    <div class="snk"><canvas id="fsC" width="360" height="480"></canvas><div class="shud"><span id="fsS">0</span><span id="fsT">60</span></div>
      <div class="sstart" id="fsGo"><button class="btn">Рыбачить ▶</button></div></div>`, () => { run = false; removeEventListener('keydown', key); });
  addEventListener('keydown', key);
  const cv = $('#fsC', m), cx = cv.getContext('2d'), W = 360, H = 480, SEA = 90;
  const KIND = [{e:'🐟', p:1, w:5, v:60}, {e:'🐠', p:2, w:3, v:80}, {e:'🐡', p:3, w:2, v:50}, {e:'🦑', p:5, w:1, v:110}, {e:'👢', p:0, w:2, v:30}, {e:'🦈', p:-1, w:1, v:130}];
  let bx, hook, fish, score, t0, last, msg;
  const pick = () => { let r = Math.random() * KIND.reduce((s, k) => s + k.w, 0); for(const k of KIND){ r -= k.w; if(r < 0) return k; } return KIND[0]; };
  const spawnFish = () => { const k = pick(), dir = Math.random() < .5 ? 1 : -1; fish.push({k, x:dir > 0 ? -30 : W + 30, y:SEA + 40 + Math.random() * (H - SEA - 70), dir, v:k.v * (.8 + Math.random() * .5)}); };
  function cast(){ if(hook.state === 'idle'){ hook = {state:'down', x:bx, y:SEA - 10, got:null}; beep(500, 0, .05, .04); } }
  cv.addEventListener('pointermove', e => { if(!run || hook.state !== 'idle') return; const r = cv.getBoundingClientRect(); bx = Math.max(30, Math.min(330, (e.clientX - r.left) / r.width * W)); });
  cv.addEventListener('pointerdown', e => { if(!run) return; const r = cv.getBoundingClientRect(); if(hook.state === 'idle'){ bx = Math.max(30, Math.min(330, (e.clientX - r.left) / r.width * W)); cast(); } });
  function draw(){
    cx.fillStyle = '#bfe9ff'; cx.fillRect(0, 0, W, SEA); cx.fillStyle = '#ffd23f'; cx.beginPath(); cx.arc(310, 34, 18, 0, 7); cx.fill();
    const gr = cx.createLinearGradient(0, SEA, 0, H); gr.addColorStop(0, '#3fa9ff'); gr.addColorStop(1, '#173a8a'); cx.fillStyle = gr; cx.fillRect(0, SEA, W, H - SEA);
    cx.fillStyle = '#ffffff55'; for(let x = 0; x < W; x += 30) cx.fillRect(x + (performance.now() / 40 % 30), SEA, 14, 3);
    cx.font = '30px serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    for(const f of fish){ cx.save(); cx.translate(f.x, f.y); if(f.dir > 0) cx.scale(-1, 1); cx.fillText(f.k.e, 0, 0); cx.restore(); }
    const hx = hook.state === 'idle' ? bx : hook.x, hy = hook.state === 'idle' ? SEA - 6 : hook.y;
    cx.strokeStyle = '#1d1a2e'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(bx + 18, SEA - 34); cx.lineTo(hx, hy); cx.stroke();
    cx.lineWidth = 3; cx.beginPath(); cx.arc(hx, hy + 6, 6, 0, Math.PI); cx.stroke();
    if(hook.got){ cx.save(); cx.translate(hx, hy + 16); cx.rotate(Math.PI / 2); cx.fillText(hook.got.e, 0, 0); cx.restore(); }
    cx.fillStyle = '#b5652f'; cx.beginPath(); cx.moveTo(bx - 34, SEA - 14); cx.lineTo(bx + 34, SEA - 14); cx.lineTo(bx + 24, SEA + 4); cx.lineTo(bx - 24, SEA + 4); cx.closePath(); cx.fill(); cx.stroke();
    cx.font = '26px serif'; cx.fillText('🐾', bx - 6, SEA - 26); cx.beginPath(); cx.moveTo(bx + 4, SEA - 16); cx.lineTo(bx + 18, SEA - 36); cx.stroke();
    if(msg && performance.now() < msg.until){ cx.font = 'bold 22px sans-serif'; cx.fillStyle = '#fff'; cx.strokeStyle = '#1d1a2e'; cx.lineWidth = 4; cx.strokeText(msg.t, W / 2, SEA + 30); cx.fillText(msg.t, W / 2, SEA + 30); }
  }
  function end(){ run = false; $('#fsGo', m).classList.remove('hidden'); $('#fsGo', m).innerHTML = soloRes(score, soloPay(Math.floor(score / 5)), '5 очков'); }
  const frame = t => {
    if(!run || !document.body.contains(cv)) return; const dt = Math.min(.05, (t - last) / 1000); last = t;
    const left = 60 - (t - t0) / 1000; $('#fsT', m).textContent = Math.max(0, Math.ceil(left)); if(left <= 0){ draw(); return end(); }
    if(fish.length < 9 && Math.random() < dt * 2) spawnFish();
    for(const f of fish) f.x += f.dir * f.v * dt; fish = fish.filter(f => f.x > -50 && f.x < W + 50 && !f.gone);
    if(hook.state === 'down'){ hook.y += 260 * dt;
      for(const f of fish) if(!f.gone && Math.abs(f.x - hook.x) < 22 && Math.abs(f.y - hook.y) < 18){ f.gone = true;
        if(f.k.p < 0){ hook = {state:'up', x:hook.x, y:hook.y, got:null}; msg = {t:'🦈 Акула перекусила леску!', until:t + 1500}; beep(150, 0, .3, .12, 'square'); }
        else { hook.got = f.k; hook.state = 'up'; beep(800, 0, .06, .05); } break; }
      if(hook.y > H - 20) hook.state = 'up'; }
    else if(hook.state === 'up'){ hook.y -= 300 * dt; if(hook.y <= SEA - 10){ if(hook.got){ score += hook.got.p; $('#fsS', m).textContent = score;
        msg = {t:hook.got.p ? `${hook.got.e} +${hook.got.p}` : '👢 Фу, сапог!', until:t + 1000}; if(hook.got.p) beep(1100, 0, .1, .05); }
        hook = {state:'idle', got:null}; } }
    draw(); requestAnimationFrame(frame);
  };
  const reset = () => { bx = W / 2; hook = {state:'idle', got:null}; fish = []; score = 0; msg = null; for(let k = 0; k < 6; k++){ spawnFish(); fish[fish.length - 1].x = 40 + Math.random() * 280; } };
  reset(); draw();
  $('#fsGo', m).onclick = e => { if(!e.target.closest('.btn')) return; reset(); $('#fsS', m).textContent = 0; $('#fsGo', m).classList.add('hidden'); run = true; t0 = last = performance.now(); requestAnimationFrame(frame); };
  window.__fish = () => ({fish, hook, bx});
}

// ---- Слово-загадка: alone, guess the word before the balloons pop
function hangGame(){
  const LIVES = 7;
  const m = modal(`<h2>🎈 Слово-загадка</h2><p>Угадай слово по буквам. Ошибся — лопается шарик 🎈. Пока шарики есть, корзинка с питомцем летит! Каждое слово — 🪙.</p>
    <div class="gstatus" id="hgSt"></div><div class="hball" id="hgBal"></div><div class="wword" id="hgW"></div><div class="wabc" id="hgA"></div>
    <div class="btns"><button class="btn hidden" id="hgNext">Следующее слово ▶</button></div>`);
  let w, said, wrong, streak = 0, over;
  function next(){ w = WORDS[Math.floor(Math.random() * WORDS.length)]; said = []; wrong = 0; over = false; $('#hgNext', m).classList.add('hidden'); draw(); }
  function draw(){
    $('#hgSt', m).innerHTML = over ? (wrong >= LIVES ? `😢 Шарики лопнули! Это было слово <b>${w[0]}</b>` : `🎉 Угадал! Слов подряд: <b>${streak}</b>`) : `Подсказка: <b>${w[1]}</b> · слов подряд: ${streak}`;
    $('#hgBal', m).innerHTML = '🎈'.repeat(LIVES - wrong).split('').length ? `<span>${'🎈'.repeat(Math.max(0, LIVES - wrong))}</span><b>🧺</b>` : '';
    $('#hgW', m).innerHTML = [...w[0]].map(ch => `<span class="${said.includes(ch) || over ? 'op' : ''}">${said.includes(ch) || over ? ch : ''}</span>`).join('');
    $('#hgA', m).innerHTML = [...RUABC].map(ch => `<button data-l="${ch}" class="${said.includes(ch) ? (w[0].includes(ch) ? 'yes' : 'no') : ''}" ${said.includes(ch) || over ? 'disabled' : ''}>${ch}</button>`).join('');
  }
  $('#hgA', m).onclick = e => {
    const b = e.target.closest('[data-l]'); if(!b || over) return; const ch = b.dataset.l; said.push(ch);
    if(w[0].includes(ch)) beep(900, 0, .06, .05); else { wrong++; beep(200, 0, .15, .08, 'square'); }
    if([...w[0]].every(c => said.includes(c))){ over = true; streak++; const c = soloPay(1); if(streak % 5 === 0) confetti(); beep(880, 0, .1); beep(1320, .12, .2);
      $('#hgNext', m).classList.remove('hidden'); $('#hgNext', m).textContent = `Следующее слово ▶${c ? ' (+1 🪙)' : ''}`; }
    else if(wrong >= LIVES){ over = true; streak = 0; $('#hgNext', m).classList.remove('hidden'); $('#hgNext', m).textContent = 'Попробовать ещё 🔁'; }
    draw();
  };
  $('#hgNext', m).onclick = next;
  next();
  window.__hang = () => w[0];
}
