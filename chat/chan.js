'use strict';
// ============================================================ 📢 channels, like in Telegram: one author writes, anyone can find and read
// A channel is a group that everyone can read: its key comes from its id. Only the author can post,
// because every post is signed with the author's own key (ECDSA), and the channel id is made from that
// key's public half, so nobody can pretend to be the author. The author puts a card of the channel
// in a public list (chdir/<id>), and that is how the search finds it.
// Like the common chat, a channel carries text, emoji and stickers, not photos or voice.
const CHDIR = {};                                         // id -> card {id, pub, owner, name, ava, col, about, ts, sig}
const CHAVAS = ['📢','📰','🎮','⚽','🎬','🎵','😂','🐱','🚀','🔥','💡','🎨','📚','🤖','🌍','⭐'];
const isChan = fid => isGrp(fid) && !!(gOf(fid) || {}).chan;
const chanMine = g => g && g.chan && g.owner === ME.id && !!g.priv;
let CH_WANT = new URLSearchParams(location.search).get('ch');   // a link «?ch=ID»: subscribe when the card comes

const chKey = async id => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bc-chan|' + id))));
const chIdOf = async pub => (await sha('bc-chid|' + pub)).slice(0, 14).toUpperCase();
const VKEYS = new Map();
async function chVerify(pub, sig, str){
  try {
    let k = VKEYS.get(pub);
    if(!k){ k = await crypto.subtle.importKey('raw', unb64(pub), {name:'ECDSA', namedCurve:'P-256'}, false, ['verify']); VKEYS.set(pub, k); }
    return await crypto.subtle.verify({name:'ECDSA', hash:'SHA-256'}, k, unb64(sig), new TextEncoder().encode(str));
  } catch(e){ return false; }
}
async function chSign(g, str){
  const k = await crypto.subtle.importKey('jwk', g.priv, {name:'ECDSA', namedCurve:'P-256'}, false, ['sign']);
  return b64(new Uint8Array(await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, k, new TextEncoder().encode(str))));
}
const postStr = (id, o) => ['post', id, o.from, o.mid, o.ts, o.kind || 'text', o.text || '', o.st || '', o.sc || ''].join('\n');
const cardStr = c => ['card', c.id, c.owner, c.name, c.ava, c.col, c.about, c.ts].join('\n');

// a post is real only when the author's key signed it
async function chanOk(g, o){
  if(o.from !== g.owner || !o.sig || o.data || !['text', 'sticker', 'scene'].includes(o.kind || 'text')) return false;
  return chVerify(g.pub, o.sig, postStr(g.id, o));
}
async function chanSignPost(fid, m){
  const g = gOf(fid);
  if(!chanMine(g)){ toast('📢 В канале пишет только автор'); return false; }
  if(m.data || m.kind === 'voice'){ toast('В канал можно писать текст, смайлики и стикеры'); return false; }
  m.sig = await chSign(g, postStr(g.id, m));
  return true;
}

// ---- the public list of channels
async function chDir(p, text){
  const id = p[1];
  if(!text){ delete CHDIR[id]; return; }
  const c = JSON.parse(text);
  if(!c || c.id !== id || typeof c.pub !== 'string' || !ID_RE.test(c.owner || '') || await chIdOf(c.pub) !== id) return;
  if(!await chVerify(c.pub, c.sig, cardStr(c))) return;
  if(CHDIR[id] && CHDIR[id].ts >= c.ts) return;
  CHDIR[id] = {id, pub:c.pub, owner:c.owner, name:wClean(String(c.name || '').slice(0, 30)), ava:CHAVAS.includes(c.ava) ? c.ava : '📢', col:String(c.col || '#7c5cff').slice(0, 9), about:wClean(String(c.about || '').slice(0, 200)), ts:+c.ts || 0};
  const g = GR[id];
  if(g && g.chan && !chanMine(g) && CHDIR[id].ts > (g.mts || 0)){ Object.assign(g, {name:CHDIR[id].name, ava:CHDIR[id].ava, col:CHDIR[id].col, about:CHDIR[id].about, mts:CHDIR[id].ts}); saveGR(); if(CUR === 'g:' + id) renderHead(); renderList(); }
  if(CH_WANT === id){ CH_WANT = null; chanJoin(id); }
  else if(SEARCH.open) renderList();
}
async function chanCard(g){
  const c = {id:g.id, pub:g.pub, owner:ME.id, name:g.name, ava:g.ava, col:g.col, about:g.about || '', ts:g.mts || Date.now()};
  c.sig = await chSign(g, cardStr(c));
  pub('chdir/' + g.id, JSON.stringify(c), true);
}
// on every connect: the cards and the last posts of my own channels go up again (public relays forget)
async function chanResub(c){
  c.subscribe(ROOT + 'chdir/+', {qos:0});
  for(const id in GR) if(chanMine(GR[id])){ try { await chanCard(GR[id]); await grpMailbox('g:' + id); } catch(e){} }
}

async function chanJoin(id){
  const c = CHDIR[id];
  if(GR[id]){ openChat('g:' + id); return; }
  if(!c){ toast('Канал не найден — может, его удалили'); return; }
  GR[id] = {id, name:c.name, ava:c.ava, col:c.col, img:'', key:await chKey(id), owner:c.owner, pub:c.pub, about:c.about, chan:true, mts:c.ts, members:{}, acked:[], unread:0, added:Date.now()};
  MSGS['g:' + id] = [];
  saveGR(); await grpInfo('g:' + id); await grpSubscribe(null, id);
  searchClear(); openChat('g:' + id); renderList();
  sysNote('g:' + id, 'Ты подписался(ась) на канал 📢');
}

// ---- screens
function chanForm(g){
  let ava = g ? g.ava : CHAVAS[0], col = g ? g.col : COLS[0];
  const m = modal(`<h2>${g ? 'Настройки канала' : 'Новый канал 📢'}</h2><p>${g ? '' : 'В канале пишешь только ты, а читать может кто угодно: канал найдут через поиск.'}</p>
    <b>Название</b><input class="field" id="chName" maxlength="30" placeholder="Например: Новости нашего двора" value="${g ? esc(g.name) : ''}">
    <b>О чём канал</b><textarea class="field" id="chAbout" maxlength="200" rows="2" placeholder="Пара слов, чтобы было понятно">${g ? esc(g.about || '') : ''}</textarea>
    <b>Значок</b><div class="avas">${CHAVAS.map(a => `<button data-a="${a}" class="${a === ava ? 'on' : ''}">${a}</button>`).join('')}</div>
    <b>Цвет</b><div class="cols">${COLS.map(c => `<button data-col="${c}" class="${c === col ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
    <p style="font-size:13px">Канал видят все. Не пиши там свой адрес, школу и телефон.</p>
    <div class="btns"><button class="btn" id="chMake">${g ? 'Сохранить' : 'Создать канал'}</button></div>`);
  m.addEventListener('click', e => {
    const a = e.target.closest('[data-a]'), c = e.target.closest('[data-col]');
    if(a){ ava = a.dataset.a; m.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x === a)); }
    if(c){ col = c.dataset.col; m.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('on', x === c)); }
  });
  $('#chMake', m).onclick = async () => {
    const name = wClean($('#chName', m).value.trim()).slice(0, 30), about = wClean($('#chAbout', m).value.trim()).slice(0, 200);
    if(!name){ toast('Придумай название канала'); $('#chName', m).focus(); return; }
    if(g){ Object.assign(g, {name, about, ava, col, mts:Date.now()}); saveGR(); await chanCard(g); m.remove(); renderHead(); renderList(); toast('Сохранено'); return; }
    const kp = await crypto.subtle.generateKey({name:'ECDSA', namedCurve:'P-256'}, true, ['sign', 'verify']);
    const pubK = b64(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const id = await chIdOf(pubK);
    GR[id] = {id, name, ava, col, img:'', about, key:await chKey(id), owner:ME.id, pub:pubK, priv, chan:true, mts:Date.now(), members:{}, acked:[], unread:0, added:Date.now()};
    MSGS['g:' + id] = [];
    saveGR(); await grpInfo('g:' + id); await grpSubscribe(null, id); await chanCard(GR[id]);
    m.remove(); openChat('g:' + id); renderList();
    sysNote('g:' + id, 'Канал создан! Его уже можно найти через поиск. Напиши первый пост 👇');
    toast(`Канал «${name}» создан! 📢`);
  };
}
const chanLink = g => location.origin + location.pathname + '?ch=' + g.id;
function chanInfo(fid){
  const g = gOf(fid); if(!g) return;
  const mine = chanMine(g);
  const m = modal(`<div style="text-align:center">${avaHTML(g).replace('class="ava"', 'class="ava big"')}<h2 style="margin-top:10px">📢 ${esc(g.name)}</h2>
      <p>${esc(g.about || '')}</p><p style="font-size:13px">Канал · автор @${esc(g.owner)}${mine ? ' (ты)' : ''}</p></div>
    <div class="btns"><button class="btn sec" id="chShare">🔗 Поделиться каналом</button></div>
    <div class="btns">${mine ? '<button class="btn sec" id="chEdit">✏️ Изменить</button><button class="btn warn" id="chDel">🗑 Удалить канал</button>' : '<button class="btn warn" id="chLeave">🚪 Отписаться</button>'}</div>`);
  $('#chShare', m).onclick = () => { const url = chanLink(g);
    if(navigator.share) navigator.share({title:g.name, text:`Подпишись на канал «${g.name}» в Братском чате`, url}).catch(() => {});
    else (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Ссылка скопирована'), () => prompt('Скопируй:', url)); };
  const gone = async () => {
    await grpUnsubscribe(g.id);
    delete GR[g.id]; delete MSGS[fid]; delete NET.topics[fid]; saveGR(); DB.del(fid);
    m.remove(); $('#backBtn').click(); renderList();
  };
  if(mine){
    $('#chEdit', m).onclick = () => { m.remove(); chanForm(g); };
    $('#chDel', m).onclick = async () => {
      if(!confirm(`Удалить канал «${g.name}»? Он пропадёт из поиска, а его посты — у всех.`)) return;
      const {pt} = await grpInfo(fid); pub('g/' + pt + '/mb/' + ME.id, '', true); pub('chdir/' + g.id, '', true);
      delete CHDIR[g.id]; await gone(); toast('Канал удалён');
    };
  } else $('#chLeave', m).onclick = async () => { if(!confirm(`Отписаться от канала «${g.name}»?`)) return; await gone(); toast('Ты отписался(ась)'); };
}

// ============================================================ 🔎 search at the top: friends, groups, channels
const SEARCH = {q:'', open:false};
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
function searchMatch(id){
  const q = norm(SEARCH.q).replace(/^@/, ''); if(!q) return true;
  if(isGrp(id)){ const g = gOf(id); return norm(isWorld(id) ? 'общий чат все' : g.name).includes(q) || norm(g.about).includes(q); }
  const f = FR[id]; return norm(f.name).includes(q) || id.includes(q);
}
// what the search adds under the chats: channels from the public list, and «add a friend by ID»
function searchExtra(){
  if(!SEARCH.open) return '';
  const q = norm(SEARCH.q).replace(/^@/, '');
  const list = Object.values(CHDIR).filter(c => !GR[c.id] && (!q || norm(c.name).includes(q) || norm(c.about).includes(q))).sort((a, b) => b.ts - a.ts).slice(0, 30);
  let h = '';
  if(list.length) h += `<div class="lhead">📢 Каналы</div>` + list.map(c => `<div class="item chan" data-ch="${c.id}">${avaHTML(c)}
      <div class="meta"><b>📢 ${esc(c.name)}</b><small>${esc(c.about || 'канал')}</small></div><div class="right"><span class="subbtn">Читать</span></div></div>`).join('');
  else if(!q) h += `<div class="lhead">📢 Каналы</div><div class="empty small">Каналы ищутся… Или создай свой — кнопка ＋ наверху.</div>`;
  const idq = normId(SEARCH.q);
  if(q && ID_RE.test(idq) && idq !== ME.id && !FR[idq]) h += `<div class="lhead">👋 Друзья</div><div class="item addid" data-addid="${idq}"><div class="ava" style="background:var(--surf2)">＋</div>
      <div class="meta"><b>Добавить @${esc(idq)}</b><small>в друзья по ID</small></div></div>`;
  return h;
}
function searchClear(){ SEARCH.q = ''; SEARCH.open = false; const s = $('#search'); if(s){ s.value = ''; s.blur(); } $('#searchX') && $('#searchX').classList.add('hidden'); renderList(); }
(function(){
  const s = $('#search');
  s.addEventListener('input', () => { SEARCH.q = s.value.trim(); SEARCH.open = true; $('#searchX').classList.toggle('hidden', !s.value); renderList(); });
  s.addEventListener('focus', () => { SEARCH.open = true; renderList(); });
  s.addEventListener('keydown', e => { if(e.key === 'Escape') searchClear(); if(e.key === 'Enter'){ const it = $('#list .item'); if(it) it.click(); } });
  $('#searchX').onclick = () => searchClear();
  $('#list').addEventListener('click', e => {
    const c = e.target.closest('[data-ch]'); if(c){ e.stopPropagation(); chanJoin(c.dataset.ch); return; }
    const a = e.target.closest('[data-addid]');
    if(a){ e.stopPropagation(); const id = a.dataset.addid; if(addFriend(id)) toast(`Запрос ушёл @${id} — когда он добавит тебя, вы сможете писать друг другу`, 4000); searchClear(); openChat(id); }
  }, true);
  $('#newBtn').onclick = () => {
    const m = modal(`<h2>Создать</h2><div class="newmenu">
      <button data-n="fr"><span>👋</span><b>Добавить друга</b><small>по ID или ссылке</small></button>
      <button data-n="grp"><span>👥</span><b>Группа</b><small>чат для нескольких друзей</small></button>
      <button data-n="ch"><span>📢</span><b>Канал</b><small>пишешь ты — читают все</small></button></div>`);
    m.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if(!b) return; m.remove();
      if(b.dataset.n === 'fr') $('#addBtn').click(); else if(b.dataset.n === 'grp') newGroup(); else chanForm(); });
  };
})();
// opening a chat from the search results closes the search
$('#list').addEventListener('click', e => { if(SEARCH.open && e.target.closest('.item[data-id]')) setTimeout(searchClear, 0); });
$('#search').addEventListener('blur', () => setTimeout(() => { if(!$('#search').value && SEARCH.open && document.activeElement !== $('#search')){ SEARCH.open = false; renderList(); } }, 250));
