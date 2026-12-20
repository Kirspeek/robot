'use strict';
// ============================================================ pets: drawn in the comic style of the app
// Every pet is built from parts with a thick ink outline, flat colour, a cel shadow and a shine.
// Stages (egg → legend) change the proportions; clothes from the shop sit on anchor points.
const INK = '#16112e';
const SPECIES = {
  cat:    {n:'Котик',     b:'#ffb257', s:'#ec7f2a', belly:'#fff1d6', inner:'#ff9fbf', iris:'#3fbf5f'},
  dragon: {n:'Дракончик', b:'#6fe0a8', s:'#25a873', belly:'#fff0a3', inner:'#ffe08a', iris:'#ff8a00'},
  fox:    {n:'Лисёнок',   b:'#ff8a3d', s:'#cf5113', belly:'#fff8ef', inner:'#fff8ef', iris:'#7b4dff'},
  bunny:  {n:'Зайка',     b:'#f5eeff', s:'#c7b2ff', belly:'#ffffff', inner:'#ffadd0', iris:'#ff4f9a'},
  slime:  {n:'Слаймик',   b:'#86d8ff', s:'#3d86ff', belly:'#d4f3ff', inner:'#ffffff', iris:'#1d3bff'},
  panda:  {n:'Панда',     b:'#ffffff', s:'#d4d8ea', belly:'#ffffff', inner:'#2a2540', iris:'#6b3fa0', dark:'#2a2540'},
};
const STAGES = [{d:0, n:'Яйцо'}, {d:1, n:'Малыш'}, {d:3, n:'Детёныш'}, {d:7, n:'Подросток'}, {d:14, n:'Взрослый'}, {d:30, n:'Легенда'}];
const stageOf = days => { let s = 0; STAGES.forEach((st, i) => { if(days >= st.d) s = i; }); return s; };

let svgN = 0;
// one filled shape with an ink outline, a shadow on the lower right and a shine on the upper left
function part(id, tag, base, shade, opt = {}){
  const k = id + '_' + (part.n = (part.n || 0) + 1);
  const dx = opt.dx ?? -5, dy = opt.dy ?? -6, sw = opt.sw ?? 4;
  let s = `<clipPath id="${k}">${tag}</clipPath>`;
  s += tag.replace('/>', ` fill="${base}"/>`);
  if(shade) s += `<g clip-path="url(#${k})"><g transform="translate(${-dx} ${-dy})">${tag.replace('/>', ` fill="${shade}"/>`)}</g><g transform="translate(${dx * .25} ${dy * .25})">${tag.replace('/>', ` fill="${base}"/>`)}</g></g>`;
  if(opt.inner) s += `<g clip-path="url(#${k})">${opt.inner}</g>`;
  s += tag.replace('/>', ` fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  return s;
}
// a thick line with an ink outline (tails, horns)
const tube = (d, col, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star4 = (x, y, r, col) => `<path d="M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z" fill="${col}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;

function layout(sp, stage){
  const P = [null, {R:44, bw:27, bh:19}, {R:45, bw:32, bh:25}, {R:46, bw:37, bh:30}, {R:46, bw:41, bh:35}, {R:47, bw:43, bh:37}][stage];
  const g = 184, by = g - 9 - P.bh, hy = by - P.bh * .45 - P.R * .72;
  return Object.assign({g, by, hy, x:100}, P);
}

function petSVG(sp, stage, sad, wear){
  const S = SPECIES[sp] || SPECIES.cat, id = 'pt' + (++svgN);
  wear = wear || {};
  if(stage === 0) return eggSVG(S, id, sad);
  const L = layout(sp, stage), {R, bw, bh, by, hy, g} = L, x = 100;
  let back = '', bodyS = '', headS = '', face = '', top = '';
  // anchors for clothes
  const A = {x, top:hy - R, hy, R, ey:hy + R * .1, ex:R * .42, er:R * .19, neck:hy + R * .9, by, bw, bh, g, sp};

  // ---- glow for the oldest pets
  let aura = '';
  if(stage >= 4) aura = `<circle class="aura" cx="100" cy="${hy + 10}" r="${stage >= 5 ? 92 : 78}" fill="url(#${id}au)"/>`;
  const defs = `<defs><radialGradient id="${id}au"><stop offset="0" stop-color="#fff6a8" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd23f" stop-opacity=".45"/><stop offset="1" stop-color="#ff4f9a" stop-opacity="0"/></radialGradient></defs>`;

  // ---- back items and tails
  if(wear.back) back += wearSVG(wear.back, A);
  if(sp === 'cat') back += tube(`M${x + bw * .8} ${by + bh * .5} C${x + bw + 34} ${by + 6} ${x + bw + 30} ${by - 40} ${x + bw + 12} ${by - 44}`, S.b, 13) +
    `<circle cx="${x + bw + 12}" cy="${by - 44}" r="7.5" fill="${S.s}"/>`;
  if(sp === 'fox'){
    const tx = x + bw * .7, ty = by + bh * .4;
    back += part(id, `<path d="M${tx} ${ty} C${tx + 30} ${ty + 8} ${tx + 62} ${ty - 24} ${tx + 50} ${ty - 62} C${tx + 40} ${ty - 40} ${tx + 22} ${ty - 30} ${tx - 4} ${ty - 22}Z"/>`, S.b, S.s,
      {inner:`<circle cx="${tx + 52}" cy="${ty - 60}" r="17" fill="${S.belly}"/>`});
  }
  if(sp === 'dragon'){
    if(stage >= 3){
      const w = (sx) => `<path d="M${x + sx * bw * .55} ${by - bh * .5} C${x + sx * (bw + 32)} ${by - bh - 46} ${x + sx * (bw + 50)} ${by - bh - 20} ${x + sx * (bw + 46)} ${by - 2} C${x + sx * (bw + 36)} ${by - 12} ${x + sx * (bw + 30)} ${by - 2} ${x + sx * (bw + 24)} ${by + 6} C${x + sx * (bw + 16)} ${by - 6} ${x + sx * (bw + 10)} ${by} ${x + sx * bw * .7} ${by + 6}Z"/>`;
      back += part(id, w(-1), '#b892ff', '#8a5cf0') + part(id, w(1), '#b892ff', '#8a5cf0');
    }
    back += tube(`M${x + bw * .7} ${by + bh * .6} C${x + bw + 30} ${by + bh} ${x + bw + 40} ${by - 10} ${x + bw + 28} ${by - 26}`, S.b, 12) +
      `<path d="M${x + bw + 28} ${by - 44} L${x + bw + 40} ${by - 22} L${x + bw + 16} ${by - 22}Z" fill="${S.inner}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
  }
  if(sp === 'bunny') back += part(id, `<circle cx="${x + bw * .9}" cy="${by + bh * .45}" r="12"/>`, '#fff', '#e6dcff');

  // ---- body, feet, arms
  if(sp !== 'slime'){
    const dark = S.dark;
    bodyS += part(id, `<ellipse cx="${x}" cy="${by}" rx="${bw}" ry="${bh}"/>`, S.b, S.s,
      {inner:`<ellipse cx="${x}" cy="${by + bh * .3}" rx="${bw * .62}" ry="${bh * .72}" fill="${S.belly}"/>` +
        (sp === 'dragon' ? [0, 1, 2].map(i => `<path d="M${x - bw * .45} ${by + i * bh * .3} Q${x} ${by + i * bh * .3 + 5} ${x + bw * .45} ${by + i * bh * .3}" stroke="${S.s}" stroke-width="3" fill="none"/>`).join('') : '')});
    for(const sx of [-1, 1]){
      bodyS += `<g class="ft ${sx < 0 ? 'l' : 'r'}">` + part(id, `<ellipse cx="${x + sx * bw * .52}" cy="${g - 8}" rx="${12 + stage}" ry="8.5"/>`, dark || S.b, dark ? '#000' : S.s, {sw:3.5}) +
        `<path d="M${x + sx * bw * .52 - 3} ${g - 12} v5 M${x + sx * bw * .52 + 3} ${g - 12} v5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`;
    }
    for(const sx of [-1, 1]) bodyS += `<g class="arm">` + part(id, `<ellipse cx="${x + sx * bw * .86}" cy="${by - bh * .05}" rx="8.5" ry="${11 + stage}" transform="rotate(${sx * -28} ${x + sx * bw * .86} ${by})"/>`, dark || S.b, dark ? '#000' : S.s, {sw:3.5}) + '</g>';
  }
  if(wear.neck) bodyS += '';  // drawn after the head, see below

  // ---- ears and horns (behind the head)
  if(sp === 'cat') for(const sx of [-1, 1]){
    const a = `${x + sx * R * .92} ${hy - R * .2}`, b = `${x + sx * R * .78} ${hy - R * 1.28}`, c = `${x + sx * R * .18} ${hy - R * .86}`;
    headS += part(id, `<path d="M${a} L${b} L${c}Z"/>`, S.b, S.s) + `<path d="M${x + sx * R * .8} ${hy - R * .4} L${x + sx * R * .74} ${hy - R * 1.05} L${x + sx * R * .36} ${hy - R * .8}Z" fill="${S.inner}"/>`;
  }
  if(sp === 'fox') for(const sx of [-1, 1]){
    headS += part(id, `<path d="M${x + sx * R * .95} ${hy - R * .15} L${x + sx * R * .82} ${hy - R * 1.45} L${x + sx * R * .12} ${hy - R * .82}Z"/>`, S.b, S.s,
      {inner:`<path d="M${x + sx * R * .95} ${hy - R * 1.05} L${x + sx * R * .82} ${hy - R * 1.6} L${x + sx * R * .55} ${hy - R * 1.2}Z" fill="#3b1e2c"/>`}) +
      `<path d="M${x + sx * R * .78} ${hy - R * .45} L${x + sx * R * .76} ${hy - R * 1.1} L${x + sx * R * .38} ${hy - R * .78}Z" fill="${S.inner}"/>`;
  }
  if(sp === 'bunny') for(const sx of [-1, 1]){
    const ex = x + sx * R * .42, ey = hy - R * 1.35, rot = sx * (sad ? 38 : 12);
    headS += part(id, `<ellipse cx="${ex}" cy="${ey}" rx="${R * .26}" ry="${R * .72}" transform="rotate(${rot} ${ex} ${hy - R * .7})"/>`, S.b, S.s,
      {inner:`<ellipse cx="${ex}" cy="${ey + 4}" rx="${R * .12}" ry="${R * .52}" fill="${S.inner}" transform="rotate(${rot} ${ex} ${hy - R * .7})"/>`});
  }
  if(sp === 'panda') for(const sx of [-1, 1]) headS += part(id, `<circle cx="${x + sx * R * .8}" cy="${hy - R * .78}" r="${R * .34}"/>`, S.dark, '#000');
  if(sp === 'dragon'){
    for(const sx of [-1, 1]) headS += tube(`M${x + sx * R * .45} ${hy - R * .7} Q${x + sx * R * .62} ${hy - R * 1.3} ${x + sx * R * .98} ${hy - R * 1.38}`, S.inner, 8);
    headS += [-.35, 0, .35].map(o => `<path d="M${x + o * R - 9} ${hy - R * .92} L${x + o * R} ${hy - R * 1.22} L${x + o * R + 9} ${hy - R * .92}Z" fill="${S.s}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`).join('');
  }

  // ---- head
  if(sp === 'slime'){
    const w = R * 1.18, top = hy - R, bot = g - 6;
    const blob = `<path d="M${x - w} ${bot - 8} C${x - w - 6} ${top + R * .9} ${x - w * .7} ${top} ${x} ${top} C${x + w * .7} ${top} ${x + w + 6} ${top + R * .9} ${x + w} ${bot - 8} C${x + w * .9} ${bot + 2} ${x + w * .5} ${bot - 4} ${x + w * .3} ${bot} C${x} ${bot + 6} ${x - w * .3} ${bot} ${x - w * .55} ${bot - 2} C${x - w * .8} ${bot + 2} ${x - w} ${bot + 2} ${x - w} ${bot - 8}Z"/>`;
    headS += part(id, blob, S.b, S.s, {dx:-8, dy:-9, inner:`<circle cx="${x + w * .45}" cy="${bot - R * .55}" r="7" fill="#fff" opacity=".55"/><circle cx="${x + w * .62}" cy="${bot - R * .95}" r="4" fill="#fff" opacity=".55"/><circle cx="${x - w * .5}" cy="${bot - R * .4}" r="5" fill="#fff" opacity=".4"/>`});
    headS += `<path d="M${x - w * .62} ${top + R * .5} Q${x - w * .5} ${top + R * .12} ${x - w * .12} ${top + R * .06}" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".85"/>`;
    if(stage >= 2){
      const lx = x + 2, ly = top - 2;
      headS = tube(`M${lx} ${ly + 6} Q${lx - 2} ${ly - 8} ${lx + 4} ${ly - 16}`, '#5fd35f', 3) +
        (stage >= 4 ? [0, 72, 144, 216, 288].map(a => `<ellipse cx="${lx + 4}" cy="${ly - 26}" rx="6" ry="10" fill="#ff8fc8" stroke="${INK}" stroke-width="2.5" transform="rotate(${a} ${lx + 4} ${ly - 18})"/>`).join('') + `<circle cx="${lx + 4}" cy="${ly - 18}" r="5" fill="#ffd23f" stroke="${INK}" stroke-width="2.5"/>`
          : `<path d="M${lx + 4} ${ly - 16} C${lx + 22} ${ly - 30} ${lx + 30} ${ly - 14} ${lx + 4} ${ly - 16}Z M${lx + 4} ${ly - 16} C${lx - 14} ${ly - 32} ${lx - 22} ${ly - 14} ${lx + 4} ${ly - 16}Z" fill="#6fe36f" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`) + headS;
    }
    A.neck = hy + R * .78;
  } else {
    let inner = '';
    if(sp === 'fox') inner += `<ellipse cx="${x}" cy="${hy + R * .72}" rx="${R * 1.05}" ry="${R * .62}" fill="${S.belly}"/>`;
    if(sp === 'cat') inner += [-1, 0, 1].map(i => `<path d="M${x + i * R * .2} ${hy - R * .98} l${i * 2} ${R * .3}" stroke="${S.s}" stroke-width="5" stroke-linecap="round"/>`).join('');
    if(sp === 'dragon') inner += `<ellipse cx="${x}" cy="${hy + R * .58}" rx="${R * .58}" ry="${R * .32}" fill="${S.belly}"/>`;
    if(sp === 'bunny') inner += `<ellipse cx="${x}" cy="${hy + R * .55}" rx="${R * .5}" ry="${R * .3}" fill="#fff"/>`;
    headS += part(id, `<ellipse cx="${x}" cy="${hy}" rx="${R * 1.1}" ry="${R}"/>`, S.b, S.s, {dx:-6, dy:-7, inner});
    headS += `<ellipse cx="${x - R * .55}" cy="${hy - R * .55}" rx="${R * .2}" ry="${R * .11}" fill="#fff" opacity=".8" transform="rotate(-30 ${x - R * .55} ${hy - R * .55})"/>`;
  }

  // ---- face
  const ey = A.ey, ex = A.ex, er = A.er;
  if(sp === 'panda') for(const sx of [-1, 1]) face += `<ellipse cx="${x + sx * ex}" cy="${ey + 2}" rx="${er * 1.55}" ry="${er * 1.85}" fill="${S.dark}" transform="rotate(${sx * -22} ${x + sx * ex} ${ey})"/>`;
  face += '<g class="eyes">';
  for(const sx of [-1, 1]){
    const cx = x + sx * ex;
    face += `<ellipse cx="${cx}" cy="${ey}" rx="${er}" ry="${er * 1.22}" fill="${INK}" ${sp === 'panda' ? 'stroke="#fff" stroke-width="2.5"' : ''}/>
      <ellipse cx="${cx}" cy="${ey + er * .5}" rx="${er * .66}" ry="${er * .5}" fill="${S.iris}"/>
      <circle cx="${cx + er * .3}" cy="${ey - er * .45}" r="${er * .44}" fill="#fff"/><circle cx="${cx - er * .38}" cy="${ey + er * .5}" r="${er * .17}" fill="#fff"/>`;
  }
  face += '</g>';
  if(sad){
    for(const sx of [-1, 1]){ const cx = x + sx * ex;
      face += `<path d="M${cx - sx * er * 1.1} ${ey - er * 2.45} Q${cx} ${ey - er * 2.1} ${cx + sx * er * 1.1} ${ey - er * 1.7}" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`; }
    face += `<path d="M${x + ex + er * .6} ${ey + er * 1.1} q4 8 0 12 q-4 -4 0 -12z" fill="#6cd0ff" stroke="${INK}" stroke-width="2"/>`;
  }
  for(const sx of [-1, 1]){ const cx = x + sx * R * .7, cy = hy + R * .4;
    face += `<ellipse cx="${cx}" cy="${cy}" rx="${R * .16}" ry="${R * .09}" fill="#ff6f9f" opacity=".6"/><path d="M${cx - 5} ${cy + 2} l3 -5 M${cx} ${cy + 2} l3 -5 M${cx + 5} ${cy + 2} l3 -5" stroke="#ff3d7f" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`; }
  const my = hy + R * .36;
  if(['cat', 'fox', 'bunny', 'panda'].includes(sp)) face += `<path d="M${x - 4.5} ${my - 7} L${x + 4.5} ${my - 7} L${x} ${my - 2.5}Z" fill="${sp === 'cat' || sp === 'bunny' ? '#ff6f9f' : INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  if(sp === 'dragon') face += `<circle cx="${x - 6}" cy="${my - 5}" r="1.8" fill="${INK}"/><circle cx="${x + 6}" cy="${my - 5}" r="1.8" fill="${INK}"/>`;
  if(sad) face += `<path d="M${x - 8} ${my + 7} Q${x} ${my} ${x + 8} ${my + 7}" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  else if(sp === 'cat' || sp === 'fox') face += `<path d="M${x - 10} ${my - 1} Q${x - 5} ${my + 6} ${x} ${my - 1} Q${x + 5} ${my + 6} ${x + 10} ${my - 1}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  else {
    face += `<path d="M${x - 9} ${my} Q${x} ${my + 15} ${x + 9} ${my} Z" fill="#8a1f45" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 4.5} ${my + 7.5} Q${x} ${my + 3} ${x + 4.5} ${my + 7.5} Q${x} ${my + 11} ${x - 4.5} ${my + 7.5}Z" fill="#ff7aa2"/>`;
    if(sp === 'bunny') face += `<rect x="${x - 3.5}" y="${my - .5}" width="7" height="6" rx="1.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    if(sp === 'dragon') face += `<path d="M${x + 3} ${my + 1} l2 5 l2 -5z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  if(sp === 'cat') face += `<path d="M${x - R * .62} ${my - 6} l-${R * .45} -4 M${x - R * .62} ${my} l-${R * .45} 2 M${x + R * .62} ${my - 6} l${R * .45} -4 M${x + R * .62} ${my} l${R * .45} 2" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;

  // ---- clothes on top
  if(wear.back === 'cape') top += `<path d="M${x - bw * .75} ${A.neck - 4} Q${x} ${A.neck + 8} ${x + bw * .75} ${A.neck - 4}" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M${x - bw * .75} ${A.neck - 4} Q${x} ${A.neck + 8} ${x + bw * .75} ${A.neck - 4}" stroke="#ff4d5e" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${A.neck + 3}" r="7" fill="#ffd23f" stroke="${INK}" stroke-width="3"/>`;
  if(wear.neck) top += wearSVG(wear.neck, A);
  if(wear.eyes) top += wearSVG(wear.eyes, A);
  if(wear.head) top += wearSVG(wear.head, A);
  else if(stage >= 5) top += wearSVG('crown', A);
  // sparkles for grown pets
  let spark = '';
  if(stage >= 4) spark = `<g class="sparks">${star4(28, 60, 9, '#fff6a8')}${star4(176, 44, 7, '#fff')}${star4(170, 120, 6, '#ffd23f')}${stage >= 5 ? star4(36, 128, 7, '#ff9fd0') : ''}</g>`;

  const up = Math.max({bunny:2.1, fox:1.62, dragon:1.42, cat:1.3, panda:1.15, slime:sp === 'slime' && stage >= 4 ? 1.75 : 1.4}[sp] || 1.2,
    {tophat:2.0, party:2.15, halo:1.65, crown:1.62, beanie:1.7, cap:1.4, headph:1.5}[wear.head || (stage >= 5 ? 'crown' : '')] || 0);
  const wide = Math.max(bw + 24, wear.back === 'jet' ? bw + 24 : wear.back === 'cape' ? bw * 2.1 : wear.back ? bw + 56 : 0, sp === 'dragon' && stage >= 3 ? bw + 50 : 0, sp === 'fox' ? bw * .7 + 72 : 0, R * 1.2);
  const k = Math.min(1, (g - 6) / (g - (hy - R * up)), 96 / wide);
  return `<svg class="pet sp-${sp} ${sad ? 'sad' : ''}" viewBox="0 0 200 200">${defs}${aura}${spark}<ellipse cx="100" cy="${g}" rx="${(bw + 22) * k}" ry="7" fill="${INK}" opacity=".22"/>
    <g transform="translate(100 ${g}) scale(${k.toFixed(3)}) translate(-100 -${g})"><g class="body">${back}${bodyS}<g class="head">${headS}${face}${top}</g></g></g></svg>`;
}

function eggSVG(S, id, sad){
  const egg = `<path d="M100 34 C138 34 158 98 155 132 C152 166 128 182 100 182 C72 182 48 166 45 132 C42 98 62 34 100 34Z"/>`;
  const inner = `<path d="M40 120 L58 108 L74 122 L90 106 L106 122 L122 106 L138 122 L154 108 L162 118 L162 140 L40 140Z" fill="${S.s}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="80" cy="80" r="9" fill="${S.inner === '#ffffff' ? S.s : S.inner}" stroke="${INK}" stroke-width="2.5"/><circle cx="120" cy="66" r="6" fill="${S.belly}" stroke="${INK}" stroke-width="2.5"/><circle cx="118" cy="160" r="7" fill="${S.belly}" stroke="${INK}" stroke-width="2.5"/>`;
  return `<svg class="pet ${sad ? 'sad' : ''}" viewBox="0 0 200 200"><ellipse cx="100" cy="184" rx="52" ry="7" fill="${INK}" opacity=".22"/><g class="egg">
    ${part(id, egg, S.b === '#ffffff' ? '#f4f4ff' : S.b, S.s, {dx:-8, dy:-8, inner})}
    <ellipse cx="78" cy="62" rx="9" ry="16" fill="#fff" opacity=".75" transform="rotate(-24 78 62)"/>
    <path d="M96 40 l6 10 l-6 6 l6 8" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/></g></svg>`;
}

// ============================================================ clothes
// slot: head, eyes, neck, back. p = price in coins
const WEAR = [
  {id:'cap',      slot:'head', n:'Кепка',            p:40},
  {id:'beanie',   slot:'head', n:'Шапка с помпоном', p:45},
  {id:'party',    slot:'head', n:'Колпак',           p:30},
  {id:'bow',      slot:'head', n:'Бантик',           p:25},
  {id:'flower',   slot:'head', n:'Цветочек',         p:25},
  {id:'tophat',   slot:'head', n:'Цилиндр',          p:80},
  {id:'headph',   slot:'head', n:'Наушники',         p:70},
  {id:'horns',    slot:'head', n:'Рожки',            p:60},
  {id:'halo',     slot:'head', n:'Нимб',             p:90},
  {id:'crown',    slot:'head', n:'Корона',           p:150},
  {id:'shades',   slot:'eyes', n:'Тёмные очки',      p:50},
  {id:'hearts',   slot:'eyes', n:'Очки-сердечки',    p:60},
  {id:'stars',    slot:'eyes', n:'Очки-звёзды',      p:60},
  {id:'round',    slot:'eyes', n:'Круглые очки',     p:35},
  {id:'mask',     slot:'eyes', n:'Маска героя',      p:55},
  {id:'scarf',    slot:'neck', n:'Шарф',             p:35},
  {id:'bowtie',   slot:'neck', n:'Бабочка',          p:30},
  {id:'bell',     slot:'neck', n:'Ошейник с колокольчиком', p:30},
  {id:'bandana',  slot:'neck', n:'Бандана',          p:40},
  {id:'chain',    slot:'neck', n:'Золотая цепь',     p:120},
  {id:'cape',     slot:'back', n:'Плащ героя',       p:90},
  {id:'angel',    slot:'back', n:'Крылья ангела',    p:110},
  {id:'bat',      slot:'back', n:'Крылья мыши',      p:100},
  {id:'fairy',    slot:'back', n:'Крылья феи',       p:110},
  {id:'jet',      slot:'back', n:'Реактивный ранец', p:140},
];
const SLOTS = [{id:'head', n:'🎩 Голова'}, {id:'eyes', n:'🕶 Глаза'}, {id:'neck', n:'🧣 Шея'}, {id:'back', n:'🪽 Спина'}];
const okWear = w => { const o = {}; if(w && typeof w === 'object') for(const s of SLOTS){ const it = WEAR.find(x => x.id === w[s.id] && x.slot === s.id); if(it) o[s.id] = it.id; } return o; };

function wearSVG(wid, A){
  const {x, top, R, hy, ey, ex, er, neck, by, bw, bh} = A, st = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
  const T = top + (A.sp === 'slime' ? 2 : 4);
  switch(wid){
    case 'cap': return `<path d="M${x - R * .82} ${T + R * .42} C${x - R * .86} ${T - R * .42} ${x + R * .86} ${T - R * .42} ${x + R * .82} ${T + R * .42}Z" fill="#ff4d5e" ${st}/>
      <path d="M${x - R * .1} ${T - R * .2} Q${x - R * .1} ${T + R * .1} ${x - R * .05} ${T + R * .4}" stroke="#fff" stroke-width="5" fill="none"/>
      <path d="M${x + R * .2} ${T + R * .36} Q${x + R * 1.05} ${T + R * .2} ${x + R * 1.45} ${T + R * .5} Q${x + R * 1} ${T + R * .62} ${x + R * .2} ${T + R * .5}Z" fill="#d92f43" ${st}/>
      <circle cx="${x}" cy="${T - R * .22}" r="5" fill="#ff4d5e" ${st}/>`;
    case 'beanie': return `<path d="M${x - R * .9} ${T + R * .48} C${x - R * .95} ${T - R * .55} ${x + R * .95} ${T - R * .55} ${x + R * .9} ${T + R * .48}Z" fill="#3fc8ff" ${st}/>
      <path d="M${x - R * .7} ${T} Q${x} ${T - R * .2} ${x + R * .7} ${T}" stroke="#fff" stroke-width="6" fill="none"/>
      <rect x="${x - R}" y="${T + R * .28}" width="${R * 2}" height="${R * .34}" rx="${R * .15}" fill="#ffd23f" ${st}/>
      ${[-.7, -.35, 0, .35, .7].map(o => `<path d="M${x + o * R} ${T + R * .34} v${R * .22}" stroke="#e0a800" stroke-width="3"/>`).join('')}
      <circle cx="${x}" cy="${T - R * .42}" r="${R * .24}" fill="#fff" ${st}/>`;
    case 'party': return `<path d="M${x - R * .55} ${T + R * .36} L${x + R * .25} ${T - R * 1.05} L${x + R * .62} ${T + R * .3}Z" fill="#b8f03c" ${st}/>
      <path d="M${x - R * .3} ${T + R * .02} L${x + R * .5} ${T - R * .05} M${x - R * .05} ${T - R * .4} L${x + R * .38} ${T - R * .44}" stroke="#ff4f9a" stroke-width="6"/>
      <path d="M${x - R * .55} ${T + R * .36} L${x + R * .25} ${T - R * 1.05} L${x + R * .62} ${T + R * .3}Z" fill="none" ${st}/>
      <circle cx="${x + R * .25}" cy="${T - R * 1.08}" r="${R * .16}" fill="#ffd23f" ${st}/>`;
    case 'bow': { const cx = x + R * .62, cy = T + R * .3;
      return `<path d="M${cx} ${cy} L${cx - R * .42} ${cy - R * .3} L${cx - R * .4} ${cy + R * .3}Z M${cx} ${cy} L${cx + R * .42} ${cy - R * .3} L${cx + R * .4} ${cy + R * .3}Z" fill="#ff4f9a" ${st}/>
        <circle cx="${cx}" cy="${cy}" r="${R * .13}" fill="#ff8fc0" ${st}/><circle cx="${cx - R * .26}" cy="${cy - R * .06}" r="2.5" fill="#fff"/><circle cx="${cx + R * .24}" cy="${cy + R * .08}" r="2.5" fill="#fff"/>`; }
    case 'flower': { const cx = x - R * .62, cy = T + R * .32;
      return [0, 72, 144, 216, 288].map(a => `<ellipse cx="${cx}" cy="${cy - R * .2}" rx="${R * .14}" ry="${R * .22}" fill="#fff" ${st} transform="rotate(${a} ${cx} ${cy})"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="${R * .13}" fill="#ffd23f" ${st}/>`; }
    case 'tophat': return `<rect x="${x - R * .56}" y="${T - R * .95}" width="${R * 1.12}" height="${R * 1.1}" rx="6" fill="#2a2540" ${st}/>
      <rect x="${x - R * .56}" y="${T - R * .18}" width="${R * 1.12}" height="${R * .24}" fill="#ff4d5e" ${st}/>
      <ellipse cx="${x}" cy="${T + R * .16}" rx="${R * .98}" ry="${R * .2}" fill="#2a2540" ${st}/>
      <path d="M${x - R * .38} ${T - R * .8} v${R * .5}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`;
    case 'headph': return `<path d="M${x - R * 1.08} ${hy} C${x - R * 1.2} ${top - R * .55} ${x + R * 1.2} ${top - R * .55} ${x + R * 1.08} ${hy}" stroke="${INK}" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M${x - R * 1.08} ${hy} C${x - R * 1.2} ${top - R * .55} ${x + R * 1.2} ${top - R * .55} ${x + R * 1.08} ${hy}" stroke="#ff4f9a" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${[-1, 1].map(sx => `<rect x="${x + sx * R * 1.12 - R * .2}" y="${hy - R * .3}" width="${R * .4}" height="${R * .62}" rx="${R * .16}" fill="#ffd23f" ${st}/>`).join('')}`;
    case 'horns': return [-1, 1].map(sx => `<path d="M${x + sx * R * .32} ${T + R * .2} Q${x + sx * R * .45} ${T - R * .5} ${x + sx * R * .78} ${T - R * .55} Q${x + sx * R * .62} ${T - R * .2} ${x + sx * R * .66} ${T + R * .3}Z" fill="#ff3d5a" ${st}/>`).join('');
    case 'halo': return `<g class="halo"><ellipse cx="${x}" cy="${top - R * .3}" rx="${R * .66}" ry="${R * .17}" fill="none" stroke="${INK}" stroke-width="11"/><ellipse cx="${x}" cy="${top - R * .3}" rx="${R * .66}" ry="${R * .17}" fill="none" stroke="#ffe55c" stroke-width="5"/></g>`;
    case 'crown': return `<path d="M${x - R * .62} ${T + R * .3} L${x - R * .7} ${T - R * .42} L${x - R * .32} ${T - R * .08} L${x} ${T - R * .6} L${x + R * .32} ${T - R * .08} L${x + R * .7} ${T - R * .42} L${x + R * .62} ${T + R * .3}Z" fill="#ffd23f" ${st}/>
      <circle cx="${x}" cy="${T + R * .1}" r="${R * .1}" fill="#ff4f9a" ${st}/><circle cx="${x - R * .4}" cy="${T + R * .14}" r="${R * .07}" fill="#3fc8ff" stroke="${INK}" stroke-width="2"/><circle cx="${x + R * .4}" cy="${T + R * .14}" r="${R * .07}" fill="#3fc8ff" stroke="${INK}" stroke-width="2"/>
      <path d="M${x - R * .5} ${T - R * .2} l${R * .06} ${R * .3}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
    // ---- eyes
    case 'shades': return [-1, 1].map(sx => `<path d="M${x + sx * ex - er * 1.6} ${ey - er * 1.1} H${x + sx * ex + er * 1.6} V${ey + er * .2} Q${x + sx * ex + er * 1.5} ${ey + er * 1.4} ${x + sx * ex} ${ey + er * 1.4} Q${x + sx * ex - er * 1.5} ${ey + er * 1.4} ${x + sx * ex - er * 1.6} ${ey + er * .2}Z" fill="#16112e" ${st}/>
      <path d="M${x + sx * ex - er * .9} ${ey - er * .5} l${er * .8} ${er * .9}" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>`).join('') +
      `<path d="M${x - ex + er * 1.6} ${ey - er * .7} H${x + ex - er * 1.6}" ${st} stroke-width="4"/>`;
    case 'hearts': return [-1, 1].map(sx => { const cx = x + sx * ex, s = er * 1.5;
      return `<path d="M${cx} ${ey + s} C${cx - s * 1.6} ${ey - s * .1} ${cx - s * .9} ${ey - s * 1.3} ${cx} ${ey - s * .45} C${cx + s * .9} ${ey - s * 1.3} ${cx + s * 1.6} ${ey - s * .1} ${cx} ${ey + s}Z" fill="#ff3d7f" ${st}/><circle cx="${cx - s * .5}" cy="${ey - s * .35}" r="3" fill="#fff"/>`; }).join('') +
      `<path d="M${x - ex + er * 1.2} ${ey - er * .4} H${x + ex - er * 1.2}" ${st}/>`;
    case 'stars': return [-1, 1].map(sx => { const cx = x + sx * ex, r = er * 1.75, r2 = r * .48;
      const pts = Array.from({length:10}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 : r; return `${cx + Math.cos(a) * rr} ${ey + Math.sin(a) * rr}`; }).join(' L');
      return `<path d="M${pts}Z" fill="#ffd23f" ${st}/><circle cx="${cx}" cy="${ey}" r="${er * .5}" fill="#fff8" />`; }).join('') +
      `<path d="M${x - ex + er * 1.3} ${ey} H${x + ex - er * 1.3}" ${st}/>`;
    case 'round': return [-1, 1].map(sx => `<circle cx="${x + sx * ex}" cy="${ey}" r="${er * 1.55}" fill="#bfe9ff55" stroke="${INK}" stroke-width="4"/>`).join('') +
      `<path d="M${x - ex + er * 1.55} ${ey - 2} Q${x} ${ey - er} ${x + ex - er * 1.55} ${ey - 2}" ${st} fill="none"/>`;
    case 'mask': return `<path d="M${x - R * 1.02} ${ey - er * 1.3} Q${x} ${ey - er * 2.1} ${x + R * 1.02} ${ey - er * 1.3} L${x + R * 1.0} ${ey + er * 1.1} Q${x + ex} ${ey + er * 2} ${x} ${ey + er * .6} Q${x - ex} ${ey + er * 2} ${x - R * 1.0} ${ey + er * 1.1}Z" fill="#7c5cff" ${st}/>
      ${[-1, 1].map(sx => `<ellipse cx="${x + sx * ex}" cy="${ey}" rx="${er * 1.05}" ry="${er * 1.3}" fill="#fff" ${st}/><circle cx="${x + sx * ex}" cy="${ey + 2}" r="${er * .55}" fill="${INK}"/>`).join('')}`;
    // ---- neck
    case 'scarf': return `<path d="M${x - bw * .95} ${neck - 6} Q${x} ${neck + 12} ${x + bw * .95} ${neck - 6} L${x + bw * .95} ${neck + 6} Q${x} ${neck + 24} ${x - bw * .95} ${neck + 6}Z" fill="#ff4d5e" ${st}/>
      <path d="M${x + bw * .3} ${neck + 8} L${x + bw * .55} ${neck + 40} L${x + bw * .2} ${neck + 42} L${x + bw * .05} ${neck + 12}Z" fill="#ff4d5e" ${st}/>
      <path d="M${x + bw * .3} ${neck + 22} L${x + bw * .48} ${neck + 22} M${x + bw * .35} ${neck + 32} L${x + bw * .52} ${neck + 31}" stroke="#fff" stroke-width="4"/>
      <path d="M${x - bw * .5} ${neck + 5} l0 10 M${x - bw * .15} ${neck + 9} l0 10" stroke="#fff" stroke-width="4"/>`;
    case 'bowtie': return `<path d="M${x} ${neck + 4} L${x - 20} ${neck - 8} L${x - 20} ${neck + 16}Z M${x} ${neck + 4} L${x + 20} ${neck - 8} L${x + 20} ${neck + 16}Z" fill="#ff4f9a" ${st}/><circle cx="${x - 13}" cy="${neck + 4}" r="2.5" fill="#fff"/><circle cx="${x + 13}" cy="${neck + 4}" r="2.5" fill="#fff"/>
      <rect x="${x - 6}" y="${neck - 2}" width="12" height="12" rx="3" fill="#ff8fc0" ${st}/>`;
    case 'bell': return `<path d="M${x - bw * .85} ${neck - 4} Q${x} ${neck + 10} ${x + bw * .85} ${neck - 4}" stroke="${INK}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M${x - bw * .85} ${neck - 4} Q${x} ${neck + 10} ${x + bw * .85} ${neck - 4}" stroke="#3fc8ff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="${x}" cy="${neck + 12}" r="9" fill="#ffd23f" ${st}/><path d="M${x - 5} ${neck + 14} H${x + 5}" ${st} stroke-width="2.5"/><circle cx="${x - 3}" cy="${neck + 9}" r="2" fill="#fff"/>`;
    case 'bandana': return `<path d="M${x - bw * .9} ${neck - 4} Q${x} ${neck + 6} ${x + bw * .9} ${neck - 4} L${x} ${neck + 34}Z" fill="#3f6bff" ${st}/>
      ${[[-.4, 8], [.35, 8], [0, 20], [-.12, 4], [.14, 30]].map(([o, d]) => `<circle cx="${x + o * bw}" cy="${neck + d}" r="2.6" fill="#fff"/>`).join('')}`;
    case 'chain': return `<path d="M${x - bw * .8} ${neck - 4} Q${x} ${neck + 26} ${x + bw * .8} ${neck - 4}" stroke="${INK}" stroke-width="9" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M${x - bw * .8} ${neck - 4} Q${x} ${neck + 26} ${x + bw * .8} ${neck - 4}" stroke="#ffd23f" stroke-width="5" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/>
      <circle cx="${x}" cy="${neck + 22}" r="11" fill="#ffd23f" ${st}/><text x="${x}" y="${neck + 27}" text-anchor="middle" font-size="13" font-weight="900" fill="${INK}" font-family="system-ui">Б</text>`;
    // ---- back (drawn behind the body)
    case 'cape': return `<path d="M${x - bw * .6} ${neck - 2} Q${x - bw * 2.1} ${by + bh * .4} ${x - bw * 1.55} ${A.g - 2} Q${x - bw * .7} ${A.g - 14} ${x} ${A.g - 2} Q${x + bw * .7} ${A.g - 14} ${x + bw * 1.55} ${A.g - 2} Q${x + bw * 2.1} ${by + bh * .4} ${x + bw * .6} ${neck - 2}Z" fill="#ff4d5e" ${st}/>
      <path d="M${x - bw * 1.3} ${by} Q${x - bw * 1.45} ${by + bh * .6} ${x - bw * 1.3} ${A.g - 10} M${x + bw * 1.3} ${by} Q${x + bw * 1.45} ${by + bh * .6} ${x + bw * 1.3} ${A.g - 10}" stroke="#c22a3b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'angel': return [-1, 1].map(sx => `<g class="wing ${sx < 0 ? 'wl' : 'wr'}"><path d="M${x + sx * bw * .5} ${by - bh * .3} C${x + sx * (bw + 30)} ${by - bh - 40} ${x + sx * (bw + 58)} ${by - bh - 14} ${x + sx * (bw + 50)} ${by + 4} C${x + sx * (bw + 40)} ${by + 2} ${x + sx * (bw + 34)} ${by + 10} ${x + sx * (bw + 26)} ${by + 12} C${x + sx * (bw + 18)} ${by + 10} ${x + sx * (bw + 10)} ${by + 16} ${x + sx * bw * .6} ${by + 10}Z" fill="#fff" ${st}/>
      <path d="M${x + sx * (bw + 14)} ${by - bh * .4} q${sx * 14} 4 ${sx * 22} 14 M${x + sx * (bw + 10)} ${by - 4} q${sx * 10} 2 ${sx * 16} 10" stroke="#c9d6ff" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`).join('');
    case 'bat': return [-1, 1].map(sx => `<g class="wing ${sx < 0 ? 'wl' : 'wr'}"><path d="M${x + sx * bw * .5} ${by - bh * .4} L${x + sx * (bw + 40)} ${by - bh - 26} L${x + sx * (bw + 56)} ${by + 2} Q${x + sx * (bw + 46)} ${by - 6} ${x + sx * (bw + 38)} ${by + 6} Q${x + sx * (bw + 28)} ${by - 4} ${x + sx * (bw + 20)} ${by + 8} Q${x + sx * (bw + 10)} ${by} ${x + sx * bw * .6} ${by + 8}Z" fill="#5a3d9c" ${st}/>
      <path d="M${x + sx * (bw + 40)} ${by - bh - 26} L${x + sx * (bw + 30)} ${by + 2} M${x + sx * (bw + 40)} ${by - bh - 26} L${x + sx * (bw + 14)} ${by + 4}" stroke="#2a1d55" stroke-width="2.5"/></g>`).join('');
    case 'fairy': return [-1, 1].map(sx => `<g class="wing ${sx < 0 ? 'wl' : 'wr'}"><ellipse cx="${x + sx * (bw + 18)}" cy="${by - bh * .7}" rx="24" ry="17" fill="#9ff0ff" opacity=".9" ${st} transform="rotate(${sx * -30} ${x + sx * (bw + 18)} ${by - bh * .7})"/>
      <ellipse cx="${x + sx * (bw + 12)}" cy="${by + 4}" rx="16" ry="11" fill="#ffb3e6" opacity=".9" ${st} transform="rotate(${sx * 25} ${x + sx * (bw + 12)} ${by + 4})"/>
      <circle cx="${x + sx * (bw + 22)}" cy="${by - bh * .8}" r="4" fill="#fff"/></g>`).join('');
    case 'jet': return [-1, 1].map(sx => { const cx = x + sx * (bw + 9), t0 = by - bh * .9, h = bh * 1.2;
      return `<rect x="${cx - 12}" y="${t0}" width="24" height="${h}" rx="11" fill="#c8ccdd" ${st}/><rect x="${cx - 12}" y="${t0 + h * .35}" width="24" height="9" fill="#ff4d5e" ${st}/>
      <path class="flame" d="M${cx - 9} ${t0 + h} Q${cx} ${t0 + h + 36} ${cx + 9} ${t0 + h}Z" fill="#ffb02e" ${st}/><path d="M${cx - 4} ${t0 + h + 2} Q${cx} ${t0 + h + 18} ${cx + 4} ${t0 + h + 2}Z" fill="#fff3a0"/>
      <path d="M${cx - 5} ${t0 + 6} v${h * .25}" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`; }).join('');
  }
  return '';
}

// ============================================================ the pet card (opens from a chat)
function openPet(fid){
  if(!fid || !FR[fid]) return;
  const f = FR[fid], s = stats(fid), pet = petOf(fid), sp = SPECIES[pet.sp];
  const next = STAGES[s.stage + 1];
  const prog = next ? s.days / next.d : 1;
  const status = !s.days ? 'Яйцо ждёт, когда вы оба напишете друг другу сегодня 🥚'
    : s.todayBoth ? 'Сегодня вы оба уже поговорили — питомец счастлив! 💖'
    : s.sad ? 'Питомец скучает: вы давно не говорили. Напишите друг другу! 🥺'
    : s.mineToday ? `Ты написал(а) сегодня. Ждём ответа от ${f.name}, чтобы засчитать день` : `${f.name} ${s.theirsToday ? 'уже написал(а) сегодня — ответь, чтобы засчитать день!' : 'и ты ещё не писали сегодня'}`;
  const m = modal(`<div class="petstage" id="petStage">${petSVG(pet.sp, s.stage, s.sad, pet.wear)}</div>
    <p class="petname">${esc(pet.name || sp.n)} <button class="iconbtn" id="petRen" style="display:inline-grid;width:32px;height:32px;font-size:15px;vertical-align:middle">✏️</button></p>
    <div class="petsub">${sp.n} · ${STAGES[s.stage].n} · общий с ${esc(f.name)}</div>
    <div class="btns" style="margin:0 0 6px"><button class="btn ${pet.walk ? 'sec' : ''}" id="petWalk">${pet.walk ? '🏠 Забрать из чата' : '🐾 Пусть гуляет по чату'}</button><button class="btn sec" id="petWear">👕 Одежда</button></div>
    <div class="tip">${esc(status)}</div>
    <div class="stats"><div class="stat"><b>🔥 ${s.streak}</b><small>дней подряд</small></div><div class="stat"><b>📅 ${s.days}</b><small>дней общения</small></div><div class="stat"><b>${s.stage + 1}/6</b><small>уровень</small></div></div>
    ${next ? `<small style="color:var(--muted);font-weight:800">До стадии «${next.n}»: ещё ${next.d - s.days} ${plural(next.d - s.days, 'день', 'дня', 'дней')} общения</small><div class="bar"><i style="width:${Math.round(prog * 100)}%"></i></div>` : '<div class="tip">👑 Ваш питомец достиг вершины — он Легенда!</div>'}
    <h3 style="margin:18px 0 8px">Эффекты за серию</h3>
    <div class="fxlist">${FX.map(x => `<div class="fx ${s.streak >= x.s ? '' : 'lock'}"><span class="ic">${x.ic}</span><b>${x.n}</b><small>${s.streak >= x.s ? '✓ есть' : '🔒 ' + x.s + ' ' + plural(x.s, 'день', 'дня', 'дней')}</small></div>`).join('')}</div>
    <p style="font-size:13px">Каждый день, когда вы оба пишете друг другу, приносит монетки 🪙. Чем длиннее серия, тем больше монеток. Нажми на питомца, чтобы погладить его.</p>`);
  $('#petStage', m).onclick = e => {
    const st = $('#petStage', m), r = st.getBoundingClientRect();
    const h = document.createElement('div'); h.className = 'heart'; h.textContent = ['💖','💕','✨','💗'][Math.floor(Math.random() * 4)];
    h.style.left = e.clientX - r.left - 14 + 'px'; h.style.top = e.clientY - r.top - 20 + 'px'; st.appendChild(h); setTimeout(() => h.remove(), 1400);
    const svg = st.querySelector('svg'); svg.classList.remove('hop'); void svg.offsetWidth; svg.classList.add('hop');
    beep(900 + Math.random() * 400, 0, .12, .05);
  };
  $('#petRen', m).onclick = () => {
    const n = prompt('Как назовём питомца?', pet.name || sp.n); if(n == null) return;
    pet.name = n.trim().slice(0, 20); petChanged(fid);
    m.remove(); openPet(fid);
  };
  $('#petWalk', m).onclick = () => { pet.walk = !pet.walk; petChanged(fid); PW.sync(); m.remove(); toast(pet.walk ? `🐾 Питомец гуляет по чату — у тебя и у ${f.name}! Нажми на него` : '🏠 Питомец ушёл домой'); };
  $('#petWear', m).onclick = () => { m.remove(); openShop('pet', fid); };
}
function petChanged(fid){
  const pet = petOf(fid); pet.ts = Date.now(); saveFR();
  wire(fid, {t:'pet', name:pet.name, wear:pet.wear || {}, walk:!!pet.walk, ts:pet.ts});
  renderList(); if(fid === CUR) renderHead();
}

// ============================================================ wardrobe in the shop: try on, buy, put on
function petShop(box, fid0){
  const fids = Object.keys(FR);
  if(!fids.length){ box.innerHTML = '<div class="empty">Сначала добавь друга — у вас появится общий питомец, и его можно будет наряжать.</div>'; return; }
  let fid = FR[fid0] ? fid0 : FR[CUR] ? CUR : fids[0], slot = 'head', tryOn = null;
  const draw = () => {
    const pet = petOf(fid), s = stats(fid), wear = Object.assign({}, okWear(pet.wear));
    if(tryOn) wear[tryOn.slot] = tryOn.id;
    const stage = Math.max(s.stage, 2);
    const it = tryOn, own = it && W.wear.includes(it.id), on = it && (pet.wear || {})[it.slot] === it.id;
    box.innerHTML = `${fids.length > 1 ? `<div class="petpick">${fids.map(id => `<button data-pf="${id}" class="${id === fid ? 'on' : ''}">${petSVG(petOf(id).sp, stats(id).stage, false, petOf(id).wear)}<span>${esc(FR[id].name)}</span></button>`).join('')}</div>` : ''}
      <div class="tryon">${petSVG(pet.sp, stage, false, wear)}${s.stage === 0 ? '<small>так будет, когда вылупится</small>' : ''}</div>
      <div class="tryact">${it ? `<b>${it.n}</b>${on ? `<button class="btn sec" data-act="off">Снять</button>` : own ? `<button class="btn" data-act="on">Надеть</button>` : `<button class="btn" data-act="buy">Купить за 🪙 ${it.p}</button>`}` : `<b>Нажми на вещь, чтобы примерить</b>`}</div>
      <div class="seg slots">${SLOTS.map(x => `<button data-slot="${x.id}" class="${x.id === slot ? 'on' : ''}">${x.n}</button>`).join('')}</div>
      <div class="wgrid">${WEAR.filter(w => w.slot === slot).map(w => { const o = W.wear.includes(w.id), u = (pet.wear || {})[w.slot] === w.id;
        return `<button data-w="${w.id}" class="${tryOn && tryOn.id === w.id ? 'sel' : ''} ${u ? 'worn' : ''}">${petSVG(pet.sp, stage, false, {[w.slot]:w.id})}<span>${w.n}</span><i>${u ? '✓ надето' : o ? 'есть' : '🪙 ' + w.p}</i></button>`; }).join('')}</div>`;
  };
  box.onclick = e => {
    const pf = e.target.closest('[data-pf]'), sl = e.target.closest('[data-slot]'), w = e.target.closest('[data-w]'), act = e.target.closest('[data-act]');
    if(pf){ fid = pf.dataset.pf; tryOn = null; draw(); }
    if(sl){ slot = sl.dataset.slot; draw(); }
    if(w){ tryOn = WEAR.find(x => x.id === w.dataset.w); draw(); }
    if(act && tryOn){
      const pet = petOf(fid); pet.wear = okWear(pet.wear);
      if(act.dataset.act === 'buy'){
        if(W.coins < tryOn.p){ toast(`Не хватает ${tryOn.p - W.coins} 🪙. Общайтесь каждый день, чтобы заработать!`); return; }
        W.coins -= tryOn.p; W.wear.push(tryOn.id); saveW(); confetti(); toast(`Куплено: ${tryOn.n}!`);
        const cb = document.querySelector('.card .coinsnow'); if(cb) cb.textContent = W.coins;
        pet.wear[tryOn.slot] = tryOn.id;
      } else if(act.dataset.act === 'on') pet.wear[tryOn.slot] = tryOn.id;
      else delete pet.wear[tryOn.slot];
      petChanged(fid); PW.sync(true); draw();
    }
  };
  draw();
}

// ============================================================ the pet walking around the chat
// The route comes from the clock and the pair of friends, so both see the pet at the same spot
// (the place is counted in parts of the chat width, so it matches on a phone and on a computer).
const PW = {
  el:null, raf:0, key:'', seed:0, y:0, vy:0, dir:1, last:0,
  on(fid){ return !!(fid && FR[fid] && petOf(fid).walk); },
  sync(force){
    const want = CUR && this.on(CUR) && !$('#chatUi').classList.contains('hidden');
    if(!want){ if(this.el){ this.el.remove(); this.el = null; cancelAnimationFrame(this.raf); } return; }
    const pet = petOf(CUR), s = stats(CUR), key = [CUR, pet.sp, s.stage, s.sad, JSON.stringify(pet.wear || {})].join('|');
    if(!this.el){
      this.el = document.createElement('div'); this.el.className = 'walker'; this.el.innerHTML = '<div class="say hidden"></div><div class="flip"></div>';
      $('#chat').appendChild(this.el);
      this.el.addEventListener('click', () => { this.poke(true); if(CUR && FR[CUR]) wire(CUR, {t:'poke'}); });
      this.last = performance.now(); this.raf = requestAnimationFrame(t => this.step(t));
    }
    let h = 0; for(const c of [ME.id, CUR].sort().join('|')) h = (h * 31 + c.charCodeAt(0)) >>> 0; this.seed = h;
    if(key !== this.key || force){ this.key = key; this.el.querySelector('.flip').innerHTML = petSVG(pet.sp, s.stage, s.sad, pet.wear); }
  },
  rnd(k, salt){ let x = (this.seed ^ Math.imul(k, 2654435761) ^ Math.imul(salt, 40503)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822507) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489909) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; },
  // where the pet is at time t: 0..1 across the chat, facing, and a hop
  at(t){
    const SEG = 5200, k = Math.floor(t / SEG), f = (t % SEG) / SEG;
    const tx = n => .06 + this.rnd(n, 1) * .88;
    const a = tx(k - 1), b = this.rnd(k, 2) < .3 ? a : tx(k);
    const w = Math.min(1, f / .62), e = w < .5 ? 2 * w * w : 1 - Math.pow(-2 * w + 2, 2) / 2;
    const hop = this.rnd(k, 3) < .25 && f > .72 && f < .86 ? Math.sin((f - .72) / .14 * Math.PI) : 0;
    return {p:a + (b - a) * e, dir:b === a ? 0 : Math.sign(b - a), moving:w < 1 && b !== a, hop};
  },
  say(t, ms = 2200){ const b = this.el && this.el.querySelector('.say'); if(!b) return; b.textContent = t; b.classList.remove('hidden'); clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.add('hidden'), ms); },
  poke(mine){
    if(!this.el) return;
    this.vy = -340;
    const s = CUR && FR[CUR] ? stats(CUR) : null;
    const lines = !mine ? [`${FR[CUR].name} гладит меня! 💕`, 'Хи-хи, щекотно!'] : s && s.sad ? ['Я скучаю…', 'Напиши другу!', 'Погладь меня 🥺'] : s && !s.todayBoth ? ['Напишите друг другу!', 'Хочу расти!', 'Привет! 👋', 'Ура, гуляем!'] : ['Мы лучшие друзья!', 'Ещё! Ещё!', '💖', 'Ура!', 'Я расту!', 'Хи-хи'];
    this.say(lines[Math.floor(Math.random() * lines.length)]);
    const h = document.createElement('div'); h.className = 'heart'; h.textContent = mine ? '💖' : '💕'; this.el.appendChild(h); setTimeout(() => h.remove(), 1400);
    beep(700 + Math.random() * 500, 0, .1, .05);
  },
  step(t){
    if(!this.el) return;
    const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    const box = $('#chat'), Wd = box.clientWidth, Hd = box.clientHeight, size = this.el.offsetWidth || 96;
    const P = this.at(Date.now());
    if(P.dir) this.dir = P.dir;
    if(this.vy || this.y < 0){ this.y += this.vy * dt; this.vy += 1100 * dt; if(this.y >= 0){ this.y = 0; this.vy = 0; } }
    const x = 8 + P.p * Math.max(0, Wd - size - 16), y = this.y - P.hop * 38;
    const comp = $('#composer'), kb = $('#kb'), head = $('.chead');
    let bottom = (comp ? comp.offsetHeight : 70) + (kb && !kb.classList.contains('hidden') ? kb.offsetHeight : 0) + 18;
    bottom = Math.max(4, Math.min(bottom, Hd - size - (head ? head.offsetHeight : 70) - 4));   // never leave the visible part of the chat
    this.el.style.transform = `translate(${x}px, ${y}px)`; this.el.style.bottom = bottom + 'px';
    this.el.classList.toggle('moving', P.moving);
    this.el.querySelector('.flip').style.transform = `scaleX(${this.dir})`;
    if(Math.random() < dt * .05) this.say(['🎵 ля-ля', '👀', 'Чем займёмся?', '✨'][Math.floor(Math.random() * 4)], 1800);
    this.raf = requestAnimationFrame(tt => this.step(tt));
  },
};
