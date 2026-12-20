'use strict';
// ============================================================ groups: a chat for several friends
// A group has its own random key. The creator sends it to each member through the private pair channel,
// so the relays never see it. Group messages go, encrypted, to the group topic; every member keeps
// a mailbox there with their own last messages, for whoever was offline.
let GR = {};                                   // group id -> {id, name, ava, col, img, key, owner, members:{id:{name,ava,col,img}}, acked:[], unread, added}
const isGrp = fid => typeof fid === 'string' && fid.startsWith('g:');
const gOf = fid => GR[fid.slice(2)];
const saveGR = () => { LS.set('groups', GR); backupSoon(); };
const GAVAS = ['👥','🔥','⚡','🎮','⚽','🚀','🐉','👑','🍕','🎸','🌈','💎','🏆','🦄','🎉','😎'];

async function grpInfo(fid){
  if(NET.topics[fid]) return NET.topics[fid];
  const g = gOf(fid); if(!g) throw new Error('no group');
  const pt = (await sha('bc-g|' + g.id + '|' + g.key)).slice(0, 24);
  NET.topics[fid] = {pt, key:await aesKey(unb64(g.key)), g:true};
  return NET.topics[fid];
}
async function grpTopics(gid){ const {pt} = await grpInfo('g:' + gid); return [ROOT + 'g/' + pt + '/x', ROOT + 'g/' + pt + '/mb/+']; }
async function grpSubscribe(c, gid){
  for(const id of gid ? [gid] : Object.keys(GR)){ const t = await grpTopics(id); for(const cl of c ? [c] : NET.cs) if(cl.connected) cl.subscribe(t, {qos:0}); }
}
async function grpUnsubscribe(gid){ const t = await grpTopics(gid); for(const cl of NET.cs) if(cl.connected) cl.unsubscribe(t); }
function grpByTopic(pt){ for(const fid in NET.topics) if(isGrp(fid) && NET.topics[fid].pt === pt) return fid; return null; }

async function grpBoot(){
  await worldEnsure();
  for(const gid in GR){
    delete GR[gid].members[ME.id];
    const fid = 'g:' + gid, list = await DB.all(fid);
    list.sort((a, b) => a.ts - b.ts);
    MSGS[fid] = list; list.forEach(m => HAVE.add(m.k));
    await grpInfo(fid);
  }
}
const grpBackup = () => { const o = {}; for(const id in GR){ const g = GR[id]; o[id] = {id, name:g.name, ava:g.ava, col:g.col, img:g.img || '', key:g.key, owner:g.owner, members:g.members, added:g.added}; if(g.chan) Object.assign(o[id], {chan:true, pub:g.pub, priv:g.priv, about:g.about || ''}); } return o; };
function grpMerge(list){ for(const id in list || {}){ if(!GR[id]) GR[id] = Object.assign({unread:0, acked:[]}, list[id]); } LS.set('groups', GR); }

// ---- receiving
async function grpRaw(p, text){
  const fid = grpByTopic(p[1]); if(!fid || !text) return;
  if(p[2] === 'mb'){
    const o = JSON.parse(await aesDec((await grpInfo(fid)).key, text));
    for(const m of o.list || []) if(m.from === p[3]) await grpGot(fid, m, true);
    if(o.pin) gotPin(fid, o.pin, p[3]);
    return;
  }
  await onEnvelope(fid, text);
}
async function grpHandle(fid, o, sender){
  const g = gOf(fid); if(!g || !o) return;
  if(o.t === 'need') return resendParts(o);
  if((o.t === 'react' || o.t === 'pin') && o.from === sender) return o.t === 'react' ? gotReact(fid, o, sender) : gotPin(fid, o, sender);
  if(g.chan && o.t !== 'm') return;                       // in a channel only the author's posts count
  if(o.from !== sender) return;
  if(isWorld(fid) && o.t !== 'm') return;                  // nobody can rename or change the common chat
  if(o.t === 'm') return grpGot(fid, o);
  if(o.t === 'typing'){ if(fid === CUR){ $('#typing').textContent = `${memberName(g, o.from)} печатает…`; clearTimeout(grpHandle.tt); grpHandle.tt = setTimeout(() => $('#typing').textContent = '', 3000); } return; }
  if(o.t === 'gmeta'){
    for(const id in o.members || {}) if(ID_RE.test(id) && id !== ME.id) g.members[id] = cleanMember(o.members[id]);
    if((o.ts || 0) > (g.mts || 0) && o.name){ g.name = String(o.name).slice(0, 30); g.ava = o.ava || g.ava; g.col = o.col || g.col; g.img = okImg(o.img || ''); g.mts = o.ts; }
    if(o.join && !g.acked.includes(o.from)) g.acked.push(o.from);
    saveGR(); renderList(); if(fid === CUR) renderHead();
    return;
  }
  if(o.t === 'gleave'){
    if(g.members[o.from]){ const n = memberName(g, o.from); delete g.members[o.from]; saveGR(); sysNote(fid, `${n} вышел(а) из группы`); renderList(); if(fid === CUR) renderHead(); }
    return;
  }
}
const cleanMember = m => ({name:String((m && m.name) || 'Друг').slice(0, 24), ava:(m && m.ava) || '🙂', col:(m && m.col) || '#7c5cff', img:okImg((m && m.img) || '')});
const memberName = (g, id) => id === ME.id ? ME.name : (FR[id] && FR[id].name) || (g.members[id] && g.members[id].name) || '@' + id;
const memberOf = (g, id) => id === ME.id ? ME : FR[id] || g.members[id] || {name:'@' + id, ava:'🙂', col:'#7c5cff'};

async function grpGot(fid, o, fromMailbox){
  const g = gOf(fid);
  if(!g || !ID_RE.test(o.from || '') || !o.mid) return;
  if(isWorld(fid) && o.from !== ME.id && !worldAccept(o)) return;
  if(g.chan){ if(!await chanOk(g, o)) return; if(o.from !== ME.id && o.text !== undefined) o.text = wClean(String(o.text).slice(0, 4000)); }
  const key = fid + '|' + o.from + '|' + o.mid;
  if(HAVE.has(key)) return;
  const m = {k:key, fid, from:o.from, mid:String(o.mid).slice(0, 20), ts:Math.min(+o.ts || Date.now(), Date.now() + 60000), kind:o.kind || 'text'};
  for(const k of ['text','st','data','dur','sc','sig']) if(o[k] !== undefined) m[k] = o[k];
  if(m.kind === 'text') m.text = String(m.text || '').slice(0, 4000);
  if(!g.chan && o.from !== ME.id && !g.members[o.from] && o.nm) g.members[o.from] = cleanMember({name:o.nm, ava:o.av, col:o.cl});   // a new member we did not know yet
  HAVE.add(key);
  await DB.put(m);
  const arr = MSGS[fid] = MSGS[fid] || [];
  arr.push(m); arr.sort((a, b) => a.ts - b.ts);
  if(o.from !== ME.id && (fid !== CUR || document.hidden)){ g.unread = Math.min(99, (g.unread || 0) + 1); if(!fromMailbox && !isWorld(fid)) notify({id:fid, name:g.name}, m); }
  if(isWorld(fid) && arr.length > 300) arr.splice(0, arr.length - 300);
  saveGR();
  if(fid === CUR){ appendMsg(m); $('#typing').textContent = ''; }
  renderList();
}

// ---- sending
async function grpSend(fid, fields){
  const g = gOf(fid); if(!g) return;
  if(isWorld(fid) && !worldCanSend(fields)) return;
  const m = Object.assign({k:'', fid, from:ME.id, mid:rid(10), ts:Date.now(), kind:'text'}, fields);
  m.k = fid + '|' + ME.id + '|' + m.mid;
  if(g.chan && !(await chanSignPost(fid, m))) return;
  HAVE.add(m.k); await DB.put(m);
  (MSGS[fid] = MSGS[fid] || []).push(m);
  if(fid === CUR) appendMsg(m);
  renderList();
  const o = {t:'m', nm:ME.name, av:ME.ava, cl:ME.col}; for(const k of ['from','mid','ts','kind','text','st','data','dur','sc','sig']) if(m[k] !== undefined) o[k] = m[k];
  await wire(fid, o);
  grpMailbox(fid);
  if(!netUp()) toast('Нет связи: сообщение уйдёт, когда появится интернет');
}
async function grpMailbox(fid){
  const g = gOf(fid); if(!g) return;
  const {pt, key} = await grpInfo(fid);
  const list = (MSGS[fid] || []).filter(m => m.from === ME.id && !m.data && m.kind !== 'sys' && (!isWorld(fid) || Date.now() - m.ts < W_DAYS)).slice(isWorld(fid) ? -5 : g.chan ? -50 : -30).map(m => { const o = {t:'m', nm:ME.name, av:ME.ava, cl:ME.col}; for(const k of ['from','mid','ts','kind','text','st','sc','sig']) if(m[k] !== undefined) o[k] = m[k]; return o; });
  pub('g/' + pt + '/mb/' + ME.id, await aesEnc(key, JSON.stringify({list, pin:g.chan && g.pin && g.pin.sig ? g.pin : undefined})), true);
}
function grpMeta(fid, extra){
  const g = gOf(fid); if(!g) return;
  const members = {}; for(const id in g.members) members[id] = cleanMember(g.members[id]);
  members[ME.id] = cleanMember(ME);
  wire(fid, Object.assign({t:'gmeta', from:ME.id, name:g.name, ava:g.ava, col:g.col, img:g.img || '', ts:g.mts || 0, members}, extra || {}));
}
// a note in the chat that only this device shows (someone joined or left)
function sysNote(fid, text){ const m = {k:fid + '|sys|' + rid(8), fid, from:'', kind:'sys', ts:Date.now(), text}; (MSGS[fid] = MSGS[fid] || []).push(m); DB.put(m); if(fid === CUR) appendMsg(m); }

// ---- invites: the key travels through the private channel of each pair of friends
function invitePayload(g){ const members = {}; for(const id in g.members) members[id] = cleanMember(g.members[id]); members[ME.id] = cleanMember(ME);
  return {t:'ginv', g:{id:g.id, name:g.name, ava:g.ava, col:g.col, img:g.img || '', key:g.key, owner:g.owner, mts:g.mts || 0, members}}; }
const INV_T = {};
function sendInvites(force){
  for(const gid in GR){ const g = GR[gid]; if(g.world) continue;
    for(const id in g.members){
      if(id === ME.id || g.acked.includes(id) || !FR[id] || !isOnline(id)) continue;
      const k = gid + id; if(!force && Date.now() - (INV_T[k] || 0) < 20000) continue;
      INV_T[k] = Date.now(); wire(id, invitePayload(g));
    }
  }
}
setInterval(() => { if(ME && netUp()) sendInvites(false); }, 5000);
async function grpInvite(fid, o){
  const x = o.g; if(!x || typeof x.id !== 'string' || !/^[A-Z0-9]{8,16}$/.test(x.id) || typeof x.key !== 'string') return;
  if(LS.get('gleft', []).includes(x.id)) return;                         // we left that group
  const isNew = !GR[x.id];
  if(isNew){
    GR[x.id] = {id:x.id, name:String(x.name || 'Группа').slice(0, 30), ava:x.ava || '👥', col:x.col || '#7c5cff', img:okImg(x.img || ''), key:x.key, owner:x.owner, mts:x.mts || 0, members:{}, acked:[], unread:1, added:Date.now()};
    MSGS['g:' + x.id] = [];
  }
  const g = GR[x.id];
  for(const id in x.members || {}) if(ID_RE.test(id) && id !== ME.id) g.members[id] = cleanMember(x.members[id]);
  saveGR();
  if(isNew){
    await grpInfo('g:' + x.id); await grpSubscribe(null, x.id);
    toast(`👥 ${FR[fid].name} добавил(а) тебя в группу «${g.name}»`, 4000); ping();
    sysNote('g:' + x.id, `${FR[fid].name} добавил(а) тебя в группу`);
  }
  grpMeta('g:' + x.id, {join:1});
  renderList();
}

// ---- screens
function newGroup(){
  const ids = Object.keys(FR);
  if(!ids.length){ toast('Сначала добавь друзей — потом из них можно собрать группу'); return; }
  let ava = GAVAS[0], col = COLS[0], img = '';
  const m = modal(`<h2>Новая группа 👥</h2><p>Собери банду из своих друзей. Все сообщения в группе зашифрованы.</p>
    <b>Название</b><input class="field" id="gName" maxlength="30" placeholder="Например: Банда с района">
    <b>Значок</b><div class="avas">${GAVAS.map(a => `<button data-a="${a}" class="${a === ava ? 'on' : ''}">${a}</button>`).join('')}<button class="photo" data-ph="1">📷 Картинка</button></div>
    <b>Цвет</b><div class="cols">${COLS.map(c => `<button data-col="${c}" class="${c === col ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>
    <b>Кого позвать</b><div class="pickfr">${ids.map(id => `<label><input type="checkbox" value="${id}"> ${avaHTML(FR[id])}<span>${esc(FR[id].name)}<small>@${id}</small></span></label>`).join('')}</div>
    <div class="btns"><button class="btn" id="gMake">Создать группу</button></div>`);
  m.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]'), c = e.target.closest('[data-col]');
    if(a){ ava = a.dataset.a; img = ''; m.querySelectorAll('[data-a],[data-ph]').forEach(x => x.classList.toggle('on', x === a)); }
    if(c){ col = c.dataset.col; m.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('on', x === c)); }
    if(e.target.closest('[data-ph]')){ const v = await pickAvatar(); if(v){ img = v; const b = $('[data-ph]', m); b.innerHTML = `<img src="${v}" style="width:36px;height:36px;border-radius:9px;vertical-align:middle;border:2px solid #16112e"> ✓`; m.querySelectorAll('[data-a]').forEach(x => x.classList.remove('on')); b.classList.add('on'); } }
  });
  $('#gMake', m).onclick = async () => {
    const name = $('#gName', m).value.trim(), pick = [...m.querySelectorAll('.pickfr input:checked')].map(x => x.value);
    if(!name){ toast('Придумай название группы'); $('#gName', m).focus(); return; }
    if(!pick.length){ toast('Отметь хотя бы одного друга'); return; }
    const id = rid(12), members = {};
    for(const fid of pick) members[fid] = cleanMember(FR[fid]);
    GR[id] = {id, name:name.slice(0, 30), ava, col, img:okImg(img), key:b64(crypto.getRandomValues(new Uint8Array(32))), owner:ME.id, mts:Date.now(), members, acked:[], unread:0, added:Date.now()};
    MSGS['g:' + id] = [];
    saveGR(); await grpInfo('g:' + id); await grpSubscribe(null, id);
    m.remove(); sendInvites(true);
    sysNote('g:' + id, `Группа создана! Приглашения ушли друзьям — они увидят группу, когда будут в сети.`);
    openChat('g:' + id); renderList();
    toast(`Группа «${name}» создана! 🎉`);
  };
}
function groupInfo(fid){
  if(isWorld(fid)) return worldInfo();
  if(isChan(fid)) return chanInfo(fid);
  const g = gOf(fid); if(!g) return;
  const others = Object.keys(FR).filter(id => !g.members[id]);
  const m = modal(`<div style="text-align:center">${avaHTML(g).replace('class="ava"', 'class="ava big"')}<h2 style="margin-top:10px">${esc(g.name)}</h2>
      <p>${Object.keys(g.members).length + 1} ${plural(Object.keys(g.members).length + 1, 'участник', 'участника', 'участников')}</p></div>
    <div class="mlist">${[ME.id, ...Object.keys(g.members)].map(id => { const u = memberOf(g, id);
      return `<div class="mrow">${avaHTML(u, id !== ME.id && FR[id] ? isOnline(id) : undefined)}<span><b>${esc(u.name)}${id === ME.id ? ' (ты)' : ''}</b><small>@${id}${g.owner === id ? ' · создатель' : ''}${id !== ME.id && !g.acked.includes(id) && g.owner === ME.id ? ' · ещё не зашёл' : ''}</small></span></div>`; }).join('')}</div>
    ${others.length ? `<h3>Позвать ещё</h3><div class="pickfr">${others.map(id => `<label><input type="checkbox" value="${id}"> ${avaHTML(FR[id])}<span>${esc(FR[id].name)}<small>@${id}</small></span></label>`).join('')}</div>
    <div class="btns"><button class="btn" id="gAdd">➕ Добавить в группу</button></div>` : ''}
    <div class="btns"><button class="btn sec" id="gRen">✏️ Переименовать</button><button class="btn warn" id="gLeave">🚪 Выйти из группы</button></div>`);
  const add = $('#gAdd', m);
  if(add) add.onclick = () => {
    const pick = [...m.querySelectorAll('.pickfr input:checked')].map(x => x.value); if(!pick.length){ toast('Отметь друзей'); return; }
    for(const id of pick){ g.members[id] = cleanMember(FR[id]); g.acked = g.acked.filter(x => x !== id); }
    saveGR(); grpMeta(fid); sendInvites(true);
    sysNote(fid, `Ты позвал(а): ${pick.map(id => FR[id].name).join(', ')}`);
    m.remove(); renderHead(); toast('Приглашения отправлены!');
  };
  $('#gRen', m).onclick = () => { const n = prompt('Новое название группы', g.name); if(!n || !n.trim()) return; g.name = n.trim().slice(0, 30); g.mts = Date.now(); saveGR(); grpMeta(fid); m.remove(); renderHead(); renderList(); };
  $('#gLeave', m).onclick = async () => {
    if(!confirm(`Выйти из группы «${g.name}»? Переписка удалится с этого устройства.`)) return;
    await wire(fid, {t:'gleave', from:ME.id});
    const {pt} = await grpInfo(fid); pub('g/' + pt + '/mb/' + ME.id, '', true);
    await grpUnsubscribe(g.id);
    LS.set('gleft', [...LS.get('gleft', []), g.id].slice(-200));
    delete GR[g.id]; delete MSGS[fid]; delete NET.topics[fid]; saveGR(); DB.del(fid);
    m.remove(); $('#backBtn').click(); renderList(); toast('Ты вышел(а) из группы');
  };
}
