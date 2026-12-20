'use strict';
// ============================================================ «🌍 Все»: one chat for everyone
// It is a group that every copy of the chat joins by itself: its key is the same for everyone.
// Only text, emoji and stickers go there (no photos or voice), a little apart, and rude words are hidden.
// The robot at the top is a door to the game «Робот против людей».
const WID = 'WORLDCHAT01', WFID = 'g:' + WID, GAME_URL = 'https://kirspeek.github.io/robot/';
const isWorld = fid => fid === WFID;
const W_DAYS = 3 * 86400000;
let WLAST = 0;
const wBlocked = () => LS.get('wblock', []);

async function worldEnsure(){
  if(GR[WID]) return;
  const k = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bratchat-world-v1')));
  GR[WID] = {id:WID, name:'Все', ava:'🌍', col:'#3fc8ff', img:'', key:b64(k), owner:'', mts:1, members:{}, acked:[], unread:0, added:1, world:true};
  LS.set('groups', GR);
}

// rude words are covered with stars (the start of the word must match, so «рубля» stays as it is)
const RUDE = /(?<![а-яёa-z])(х[уy][йияеёю]\S*|п[иi]зд\S*|[её]б[аaуyнлт]\S*|бля\S*|сук[аи]\S*|муд[аио]к\S*|пид[оа]р\S*|гандон\S*|дол[б6][оа][её]б\S*|fuck\S*|shit\S*|bitch\S*)/gi;
const wClean = t => String(t || '').replace(RUDE, w => w[0] + '*'.repeat(Math.max(2, w.length - 1)));

function worldCanSend(fields){
  if(fields.data || fields.kind === 'voice'){ toast('В общем чате можно писать текст, смайлики и стикеры. Фото и голосовые — только друзьям 🙂'); return false; }
  if(Date.now() - WLAST < 1500){ toast('Не так быстро 🙂'); return false; }
  if(fields.text !== undefined){ fields.text = wClean(String(fields.text).slice(0, 500)); if(!fields.text.trim()) return false; }
  WLAST = Date.now(); return true;
}
// what arrives: only fresh text and stickers, not from people you hid
function worldAccept(o){
  if(wBlocked().includes(o.from)) return false;
  if(o.data || !['text', 'sticker', 'scene'].includes(o.kind || 'text')) return false;
  if(Date.now() - (+o.ts || 0) > W_DAYS) return false;
  if(o.text !== undefined) o.text = wClean(String(o.text).slice(0, 500));
  return true;
}

function worldInfo(){
  const g = gOf(WFID), bl = wBlocked();
  const recent = [...new Set((MSGS[WFID] || []).filter(m => m.from && m.from !== ME.id).slice(-80).map(m => m.from).reverse())].slice(0, 25);
  const m = modal(`<div style="text-align:center"><div class="ava big" style="background:#3fc8ff">🌍</div><h2 style="margin-top:10px">Общий чат</h2>
      <p>Здесь все, у кого есть «Братский чат». Будь вежлив — грубые слова скрываются сами. Фото и голосовые сюда не отправить.</p></div>
    <div class="wgame" data-game="1"><img src="robot.png" alt=""><span><b>🤖 Робот против людей</b><small>Защити базу от роботов — играй с друзьями!</small></span><button class="btn">Играть</button></div>
    <h3>Кто писал недавно</h3>
    <div class="mlist">${recent.map(id => { const u = memberOf(g, id), off = bl.includes(id);
      return `<div class="mrow">${avaHTML(u)}<span><b>${esc(u.name)}</b><small>@${id}</small></span><button class="btn sec wbl" data-bl="${id}">${off ? '👁 Показать' : '🚫 Скрыть'}</button></div>`; }).join('') || '<p>Пока никто не писал. Будь первым! 👋</p>'}</div>`);
  m.addEventListener('click', e => {
    if(e.target.closest('[data-game]')) openGame();
    const b = e.target.closest('[data-bl]'); if(!b) return;
    const id = b.dataset.bl, list = wBlocked(), i = list.indexOf(id);
    if(i >= 0) list.splice(i, 1); else list.push(id);
    LS.set('wblock', list);
    if(i < 0){ MSGS[WFID] = (MSGS[WFID] || []).filter(x => x.from !== id); if(CUR === WFID) renderMsgs(); toast('Сообщения этого человека скрыты'); }
    b.textContent = i >= 0 ? '🚫 Скрыть' : '👁 Показать';
    renderList();
  });
}

const openGame = () => { const w = window.open(GAME_URL, '_blank'); if(!w) location.href = GAME_URL; };

// the robot under the header of the common chat
function worldBar(){
  let bar = $('#worldBar');
  if(CUR !== WFID){ if(bar) bar.remove(); return; }
  if(bar) return;
  $('#msgs').insertAdjacentHTML('beforebegin', `<div class="worldbar" id="worldBar"><img src="robot.png" alt="Робот против людей" data-game="1">
    <span data-game="1"><b>🤖 Робот против людей</b><small>Нажми на робота — и в бой!</small></span><button class="btn" data-game="1">Играть</button></div>`);
  $('#worldBar').onclick = e => { if(e.target.closest('[data-game]')) openGame(); };
}

// sometimes, not often: a small advert of the game
function gameAd(){
  const last = +localStorage.getItem('bc.adT') || 0;
  if(Date.now() - last < 30 * 60000 || (typeof CALL !== 'undefined' && CALL.s) || $('.modal') || $('#gameAd') || document.hidden) return;
  if(Math.random() > .4) return;
  localStorage.setItem('bc.adT', Date.now());
  document.body.insertAdjacentHTML('beforeend', `<div class="gamead" id="gameAd"><small class="adtag">реклама</small><button class="adx" data-x="1">✕</button>
    <img src="robot.png" alt=""><div><b>Робот против людей</b><span>Роботы наступают! Строй стены, отстреливайся и залезай в роботов. Можно играть вместе с друзьями.</span>
    <button class="btn" data-go="1">🎮 Играть</button></div></div>`);
  const ad = $('#gameAd');
  ad.onclick = e => { if(e.target.closest('[data-go]')){ openGame(); ad.remove(); } else if(e.target.closest('[data-x]')) ad.remove(); };
  setTimeout(() => ad.remove(), 20000);
}
setTimeout(function adLoop(){ try { if(ME) gameAd(); } catch(e){} setTimeout(adLoop, (4 + Math.random() * 6) * 60000); }, (3 + Math.random() * 4) * 60000);
