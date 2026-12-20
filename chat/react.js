'use strict';
// ============================================================ reactions and pinned messages
// One tap on a message: a little menu with emoji, «pin» and «copy». Two taps: ❤️.
// A reaction is {who: emoji} kept on the message itself (m.re). A pin is one message per chat ({ref, ts}),
// the newest pin wins. In friend chats the reactions and the pin also travel with «sync», so a friend
// who was offline gets them later. In a channel only the author pins (the pin is signed).
const REACTS = ['❤️','👍','😂','😮','😢','🔥','👏','🤩'];
const refOf = m => m.from + '|' + (m.seq || m.mid);
const chatOf = fid => isGrp(fid) ? gOf(fid) : FR[fid];
const findRef = (fid, ref) => (MSGS[fid] || []).find(m => m.kind !== 'sys' && m.from && refOf(m) === ref);
const saveChat = fid => isGrp(fid) ? saveGR() : saveFR();
function canPin(fid){ if(isWorld(fid)) return false; const g = isGrp(fid) && gOf(fid); return g && g.chan ? chanMine(g) : true; }

// ---- drawing: the reactions sit at the bottom of the bubble
function reactsHTML(m){
  if(!m.re) return '';
  const n = {}; for(const who in m.re) n[m.re[who]] = (n[m.re[who]] || 0) + 1;
  const mine = m.re[ME.id];
  return `<div class="rchips">${Object.keys(n).sort((a, b) => n[b] - n[a]).map(e => `<button class="rchip ${e === mine ? 'me' : ''}" data-re="${e}">${e}${n[e] > 1 ? ` <b>${n[e]}</b>` : ''}</button>`).join('')}</div>`;
}
function refreshRow(m){
  if(m.fid !== CUR) return;
  const row = [...$('#msgs').children].find(r => r.dataset.k === m.k); if(!row) return;
  const b = row.querySelector('.bub'); if(b) b.outerHTML = msgInner(m);
}

// ---- reactions
function myReact(fid, m, e){
  m.re = m.re || {};
  if(m.re[ME.id] === e) delete m.re[ME.id]; else m.re[ME.id] = e;
  if(!Object.keys(m.re).length) delete m.re;
  DB.put(m); refreshRow(m);
  wire(fid, {t:'react', from:ME.id, ref:refOf(m), e:(m.re && m.re[ME.id]) || ''});
}
function gotReact(fid, o, who){
  if(typeof o.ref !== 'string' || (o.e && !REACTS.includes(o.e))) return;
  if(isWorld(fid) && wBlocked().includes(who)) return;
  const m = findRef(fid, o.ref); if(!m) return;
  if((m.re && m.re[who] || '') === (o.e || '')) return;
  m.re = m.re || {};
  if(o.e) m.re[who] = o.e; else delete m.re[who];
  if(!Object.keys(m.re).length) delete m.re;
  DB.put(m); refreshRow(m);
  if(o.e && m.from === ME.id && fid === CUR) heartPop(m);
}

// ---- pins
const pinStr = (g, ref, ts) => ['pin', g.id, ref, ts].join('\n');
async function setPin(fid, m){
  const c = chatOf(fid); if(!c) return;
  const ref = m ? refOf(m) : '', ts = Date.now();
  c.pin = {ref, ts}; saveChat(fid); renderPin();
  const o = {t:'pin', from:ME.id, ref, ts};
  const g = isGrp(fid) && gOf(fid);
  if(g && g.chan){ o.sig = await chSign(g, pinStr(g, ref, ts)); c.pin.sig = o.sig; saveChat(fid); grpMailbox(fid); }
  wire(fid, o);
  toast(m ? '📌 Сообщение закреплено' : 'Сообщение откреплено');
}
async function gotPin(fid, o, who){
  const c = chatOf(fid); if(!c || isWorld(fid) || typeof o.ref !== 'string' || !(+o.ts > 0)) return;
  if(+o.ts <= ((c.pin && c.pin.ts) || 0) || +o.ts > Date.now() + 120000) return;
  const g = isGrp(fid) && gOf(fid);
  if(g && g.chan && (who !== g.owner || !o.sig || !await chVerify(g.pub, o.sig, pinStr(g, o.ref, o.ts)))) return;
  c.pin = {ref:o.ref, ts:+o.ts}; if(o.sig) c.pin.sig = o.sig;
  saveChat(fid);
  if(fid === CUR) renderPin();
}
function renderPin(){
  let bar = $('#pinBar');
  const c = CUR && chatOf(CUR), m = c && c.pin && c.pin.ref && findRef(CUR, c.pin.ref);
  if(!m){ if(bar) bar.remove(); return; }
  if(!bar){ $('#msgs').insertAdjacentHTML('beforebegin', '<div class="pinbar" id="pinBar"></div>'); bar = $('#pinBar'); }
  bar.innerHTML = `<span class="pi">📌</span><span class="pt"><b>Закреплено</b><small>${esc(preview(m))}</small></span>${canPin(CUR) ? '<button class="px" title="Открепить">✕</button>' : ''}`;
  bar.onclick = e => {
    if(e.target.closest('.px')){ if(confirm('Открепить сообщение?')) setPin(CUR, null); return; }
    const row = [...$('#msgs').children].find(r => r.dataset.k === m.k);
    if(row){ row.scrollIntoView({behavior:'smooth', block:'center'}); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
  };
}

// ---- in «sync» with a friend: my last reactions and the pin
function syncExtra(fid){
  const re = []; for(const m of (MSGS[fid] || []).slice(-80)) if(m.re && m.re[ME.id]) re.push([refOf(m), m.re[ME.id]]);
  return {re, pin:FR[fid] && FR[fid].pin || null};
}
function gotSyncExtra(fid, o){
  for(const x of Array.isArray(o.re) ? o.re.slice(0, 80) : []) gotReact(fid, {ref:x[0], e:x[1]}, fid);
  if(o.pin) gotPin(fid, o.pin, fid);
}

// ---- taps
function heartPop(m){
  const row = [...$('#msgs').children].find(r => r.dataset.k === m.k), b = row && row.querySelector('.bub'); if(!b) return;
  const h = document.createElement('div'); h.className = 'heartpop'; h.textContent = (m.re && m.re[ME.id]) || '❤️';
  b.appendChild(h); setTimeout(() => h.remove(), 900);
}
function closeRMenu(){ const x = $('#rMenu'); if(x) x.remove(); const s = $('.bub.picked'); if(s) s.classList.remove('picked'); }
function openRMenu(m, b){
  closeRMenu();
  const fid = CUR, c = chatOf(fid), pinned = c && c.pin && c.pin.ref === refOf(m);
  b.classList.add('picked');
  const d = document.createElement('div'); d.id = 'rMenu'; d.className = 'rmenu';
  d.innerHTML = `<div class="remos">${REACTS.map(e => `<button data-e="${e}" class="${m.re && m.re[ME.id] === e ? 'on' : ''}">${e}</button>`).join('')}</div>
    <div class="racts">${canPin(fid) ? `<button data-pin="1">📌 ${pinned ? 'Открепить' : 'Закрепить'}</button>` : ''}${m.kind === 'text' ? '<button data-copy="1">📋 Копировать</button>' : ''}</div>`;
  document.body.appendChild(d);
  const r = b.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
  let x = m.from === ME.id ? r.right - w : r.left; x = Math.max(8, Math.min(innerWidth - w - 8, x));
  let y = r.top - h - 8; if(y < 8) y = Math.min(innerHeight - h - 8, r.bottom + 8);
  d.style.left = x + 'px'; d.style.top = y + 'px';
  d.onclick = e => {
    const em = e.target.closest('[data-e]');
    if(em){ myReact(fid, m, em.dataset.e); if(m.re && m.re[ME.id]) heartPop(m); closeRMenu(); return; }
    if(e.target.closest('[data-pin]')){ closeRMenu(); setPin(fid, pinned ? null : m); return; }
    if(e.target.closest('[data-copy]')){ closeRMenu(); (navigator.clipboard ? navigator.clipboard.writeText(m.text) : Promise.reject()).then(() => toast('Скопировано'), () => prompt('Скопируй:', m.text)); }
  };
}
document.addEventListener('pointerdown', e => { if($('#rMenu') && !e.target.closest('#rMenu') && !e.target.closest('.bub.picked')) closeRMenu(); }, true);
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeRMenu(); });
$('#msgs').addEventListener('scroll', closeRMenu, {passive:true});

const TAP = {k:null, t:0, timer:0};
$('#msgs').addEventListener('click', e => {
  const b = e.target.closest('.bub'), row = b && b.closest('.row');
  if(!row || e.target.closest('.voice, a, input')) return;
  const m = (MSGS[CUR] || []).find(x => x.k === row.dataset.k); if(!m) return;
  const chip = e.target.closest('.rchip');
  if(chip){ myReact(CUR, m, chip.dataset.re); return; }
  if(TAP.k === m.k && Date.now() - TAP.t < 320){          // second tap: a heart
    clearTimeout(TAP.timer); TAP.k = null; closeRMenu();
    if(!(m.re && m.re[ME.id] === '❤️')) myReact(CUR, m, '❤️');
    heartPop(m);
    return;
  }
  TAP.k = m.k; TAP.t = Date.now(); clearTimeout(TAP.timer);
  TAP.timer = setTimeout(() => { TAP.k = null; if(row.isConnected) openRMenu(m, row.querySelector('.bub')); }, 320);
});
