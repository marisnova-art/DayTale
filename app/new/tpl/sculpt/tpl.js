// 템플릿 틀: 워드 스컬프처 (디자인, 12-03 169차). 앤드류 레퍼런스(파란 포스터, 가운데 쌓인 글)의 느낌만: 가장자리 글은 빼고, 쓴 글을 조형물처럼 쌓아요.
// 글을 1~3어절 조각으로 나눠 가로 · 세로 · 사선으로 바닥부터 떨어뜨려 쌓아요 (마지막 조각이 맨 아래 → 위에서 아래로 읽혀요). 세로는 5자 이하 짧은 조각만.
// 짧은 조각일수록 크게 · 한 조각만 강조색 · 굵은 고딕 한 가지. 색 = 이 틀만의 20가지 조합 (원색 바탕 + 강한 글자색, 스위스 · 바우하우스 느낌).
// 셔플 = 조각 나누기 · 방향 · 쌓는 순서 (색 자동이면 색도). 크기 = 조형물이 카드를 채우는 양 · 줄간격 = 조각 사이 틈.
// 모션 (피드 가운데 카드 · 꾸미기): 조각이 바닥 것부터 하나씩 위에서 떨어져 내려앉아요 (튀지 않게). 정지 그림 · 저장은 다 쌓인 모습
import { rng, esc, soft, htmlOf, dateChip, weekday, dateOn, placeOn, infoPos, signOf, grpSign, dhOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '오늘은 천천히 걸어도 괜찮다고 나에게 말해 주었다', seed: 11, pal: 2 };
export const PAL = [   // [이름, 바탕, 글자, 강조]
  ['레드 · 블랙', '#E5321B', '#111111', '#F4F0E6'], ['옐로 · 블랙', '#F6C200', '#111111', '#E5321B'], ['코발트 · 화이트', '#1740D0', '#F4F0E6', '#F6C200'],
  ['페이퍼 · 블랙', '#F1ECE0', '#111111', '#E5321B'], ['블랙 · 화이트', '#111111', '#F1ECE0', '#F6C200'], ['레드 · 화이트', '#E5321B', '#F4F0E6', '#111111'],
  ['코발트 · 레드', '#1740D0', '#F4F0E6', '#E5321B'], ['옐로 · 코발트', '#F6C200', '#1740D0', '#111111'], ['오렌지 · 블랙', '#FF5A1F', '#111111', '#F4F0E6'],
  ['페이퍼 · 코발트', '#F1ECE0', '#1740D0', '#E5321B'], ['핑크 · 레드', '#FFB3C7', '#E5321B', '#1740D0'], ['그린 · 핑크', '#0E9A4E', '#FFB3C7', '#F6C200'],
  ['네이비 · 오렌지', '#14204A', '#FF6A1F', '#F4F0E6'], ['라일락 · 코발트', '#C9B6F2', '#1740D0', '#E5321B'], ['민트 · 레드', '#9FE3C9', '#E5321B', '#14204A'],
  ['스카이 · 레드', '#8CC8F2', '#E5321B', '#111111'], ['레드 · 핑크', '#E5321B', '#FFB3C7', '#F6C200'], ['오렌지 · 코발트', '#FF6A1F', '#1740D0', '#F4F0E6'],
  ['버건디 · 옐로', '#6E1423', '#F6C200', '#FFB3C7'], ['크림 · 그린', '#F1ECE0', '#0E9A4E', '#FF6A1F'],
];
// 카드 → 색 { bg, ink, acc }. pal 숫자 = 고른 칩 · '#hex' = 직접 색(글자는 잘 보이는 검정 · 흰색, 강조는 잘 보이는 원색) · 없으면 셔플마다
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return { i: p, bg: PAL[p][1], ink: PAL[p][2], acc: PAL[p][3] };
  if (isHex(p)) {
    const bg = p.toUpperCase(), ink = contrast(bg, '#111111') >= contrast(bg, '#F4F0E6') ? '#111111' : '#F4F0E6';
    const acc = ['#E5321B', '#1740D0', '#F6C200', '#FFB3C7', '#0E9A4E', ink === '#111111' ? '#F4F0E6' : '#111111'].reduce((a, x) => contrast(bg, x) > contrast(bg, a) && x !== ink ? x : a, ink === '#111111' ? '#F4F0E6' : '#111111');
    return { i: -1, bg, ink, acc };
  }
  const i = Math.floor(rng(((c?.seed || 1) ^ 0x5c41d7) >>> 0)() * PAL.length);
  return { i, bg: PAL[i][1], ink: PAL[i][2], acc: PAL[i][3], auto: true };
}

const FONT = "'Pretendard Variable', 'Pretendard', sans-serif", WT = 800;
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };
function chunks(text, r) {   // 1~3어절씩 (짧은 조각이 많게). 너무 긴 조각은 한 어절 덜
  const w = text.split(/\s+/).filter(Boolean), out = []; let i = 0;
  while (i < w.length) { const q = r(); let n = q < .45 ? 1 : q < .85 ? 2 : 3, s = w.slice(i, i + n).join(' '); while (n > 1 && s.length > 9) s = w.slice(i, i + --n).join(' '); out.push(s); i += n; }
  return out;
}
let mcx = null;
const meas = (s, fs) => { mcx ||= document.createElement('canvas').getContext('2d'); mcx.font = `${WT} ${fs}px ${FONT}`; return mcx.measureText(s); };
// 쌓기 (가상 폭 1000): 칸 격자에 조각을 떨어뜨려 처음 닿는 곳에 놓아요. 후보 자리 중 가장 낮고 가운데에 가까운 곳
function pack(pieces, base, W, H, top0, floor0, gapK, seed) {
  const C = W / 140, gw = Math.ceil(W / C), gh = Math.ceil(H / C), occ = new Uint8Array(gw * gh), floorY = Math.floor(floor0 / C), mL = Math.floor(W * .07 / C), mR = Math.ceil(W * .93 / C);
  const r = rng(seed * 7 + 3), placed = []; let top = H, ok = true;
  for (const p of [...pieces].reverse()) {   // 마지막 조각부터 바닥에
    const fs = base * p.k, m = meas(p.s, fs), asc = m.actualBoundingBoxAscent || fs * .74, des = m.actualBoundingBoxDescent || fs * .04;
    const fa = m.fontBoundingBoxAscent || fs * .93, fd = m.fontBoundingBoxDescent || fs * .24, tw = m.width, th = asc + des, pad = fs * .05 * gapK;
    const hw = tw / 2 + pad, hh = th / 2 + pad, ca = Math.cos(p.ang), sa = Math.sin(p.ang);
    const ex = Math.abs(hw * ca) + Math.abs(hh * sa), ey = Math.abs(hw * sa) + Math.abs(hh * ca), cells = [], exC = Math.ceil(ex / C), eyC = Math.ceil(ey / C);
    for (let gy = -eyC; gy <= eyC; gy++) for (let gx = -exC; gx <= exC; gx++) { const px = gx * C, py = gy * C, u = px * ca + py * sa, v = -px * sa + py * ca; if (Math.abs(u) <= hw && Math.abs(v) <= hh) cells.push(gx, gy); }
    let best = null;
    for (let cx = mL + exC; cx <= mR - exC; cx++) {
      const hit = y => { if (y + eyC >= floorY) return true; for (let k = 0; k < cells.length; k += 2) { const yy = y + cells[k + 1]; if (yy >= 0 && occ[yy * gw + cx + cells[k]]) return true; } return false; };
      let cy = eyC; if (hit(cy)) continue;
      while (!hit(cy + 1)) cy++;
      const d = Math.abs(cx - gw / 2) / gw, sc = cy - eyC - d * gh * (.25 + p.jit * .3) + r() * 2;
      if (!best || sc > best.sc) best = { sc, cx, cy };
    }
    if (!best) { ok = false; break; }
    for (let k = 0; k < cells.length; k += 2) occ[(best.cy + cells[k + 1]) * gw + best.cx + cells[k]] = 1;
    const X = best.cx * C, Y = best.cy * C; top = Math.min(top, Y - ey);
    placed.unshift({ s: p.s, ang: p.ang, acc: p.acc, fs, X, Y, tw, th, asc, b0: (fs - (fa + fd)) / 2 + fa, ey });
  }
  return { placed, top, ok: ok && top >= top0 };
}
const LAY = new Map();
function layout(text, seed, ar, size, lh, dp, r916) {
  const key = [text, seed, ar, size, lh, dp, r916].join('|'); if (LAY.has(key)) return LAY.get(key);
  const W = 1000, H = Math.round(W * ar), r = rng(((seed || 1) ^ 0x2c1b3c6d) >>> 0), ch = chunks(text, r), acc = Math.floor(r() * ch.length);
  const pieces = ch.map((s, i) => {
    const q = r(), L = s.replace(/\s/g, '').length, o = i === 0 ? 'h' : q < .45 ? 'h' : q < .72 && L <= 5 ? 'v' : q < .95 && L <= 8 ? 'd' : 'h';
    const ang = o === 'h' ? 0 : o === 'v' ? -Math.PI / 2 : -(20 + r() * 15) * Math.PI / 180 * (r() < .3 ? -1 : 1);
    return { s, ang, k: 1.3 / Math.pow(Math.max(2, s.length), .62) * (.8 + r() * .55), acc: i === acc, jit: r() };
  });
  // 쌓을 수 있는 칸: 9:16은 안전 영역 안, 날짜 줄이 있으면 그 자리를 비워요
  const top0 = r916 ? 260 : dp === 'top' ? 170 : 90, floor0 = r916 ? H - 430 : dp === 'bottom' ? H - 170 : H - 90, room = floor0 - top0;
  const fill = { xs: .55, s: .7, m: .84, l: .92, xl: .98 }[size] || .84, want = floor0 - room * fill, gapK = LH[lh] ? LH[lh] ** 3 : 1;
  let base = W * .2, res = null;
  for (let it = 0; it < 16; it++) {
    res = pack(pieces, base, W, H, top0, floor0, gapK, seed);
    if (!res.ok) { base *= .9; continue; }
    if (res.top > want + 12 && it < 15) { base *= 1.06; continue; }
    break;
  }
  if (!res.ok) res = pack(pieces, base * .8, W, H, 0, floor0, gapK, seed);
  if (LAY.size > 40) LAY.delete(LAY.keys().next().value);
  LAY.set(key, res); return res;
}
// 조각 = 잉크 상자 크기의 칸 (가운데 기준 회전). 안의 글은 기준선이 잉크 위에서 asc만큼 아래 오게
const u = v => (v / 10).toFixed(2) + 'cqw';
function sculptHtml(L) {
  const n = L.placed.length, step = Math.min(.5, 4.2 / Math.max(1, n));
  return L.placed.map((p, i) => `<span class="pc${p.acc ? ' ac' : ''}" style="left:${u(p.X - p.tw / 2)};top:${u(p.Y - p.th / 2)};width:${u(p.tw)};height:${u(p.th)};rotate:${(p.ang * 180 / Math.PI).toFixed(1)}deg;font-size:${u(p.fs)};--fy:${u(-(p.Y + p.ey + 30))};animation-delay:${((n - 1 - i) * step).toFixed(2)}s"><i style="top:${u(p.asc - p.b0)}">${esc(p.s)}</i></span>`).join('');
}

function sculpt(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cscu' + (edit ? ' edit' : '');
  const P = palOf(c), s = el.style;
  s.setProperty('--paper', P.bg); s.setProperty('--ink', P.ink); s.setProperty('--a1', P.acc); el.classList.toggle('dk', lumOf(P.bg) < .3);
  const html = soft(htmlOf(c), edit), text = plainOf(html), empty = !text;
  const foot = [dateOn(c) ? `${dateChip(c.date).split(' ')[0]} ${weekday(c.date)}` : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).map(esc).join(' · ');
  const sg = signOf(c), fz = { xs: 3.2, s: 3.5, m: 3.7, l: 4.2, xl: 4.6 }[c.size] || 3.7, ar = arOf(c), dp = foot ? infoPos(c) : 'none';
  el.dataset.dp = dp; el.dataset.seed = c.seed || 1;
  el.classList.toggle('hsg', !!sg);
  shape(el, ar);
  const L = layout(empty ? plainOf(SAMPLE.html) : text, empty ? SAMPLE.seed : c.seed || 1, ar, c.size || 'm', c.lh || 'm', dp, ar > 1.5);
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="scu${empty ? ' smp' : ''}" aria-hidden="true">${sculptHtml(L)}</div>
    <div class="foot" style="font-size:${fz}cqw;justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[dhOf(c)]}"><span>${foot}</span></div>${sg ? `<div class="sgn" data-h="${sg}" style="font-size:${fz}cqw">${esc(c.signTxt)}</div>` : ''}`;
  el.classList.toggle('empty', empty);
  if (!fontOk()) { el._fb = 1; document.fonts.load(`${WT} 40px 'Pretendard Variable'`).then(() => redo(el, c)); }   // 글꼴이 늦게 오면 그 글꼴 크기로 다시 쌓아요
  return el;
}
const fontOk = () => { try { return document.fonts.check(`${WT} 40px 'Pretendard Variable'`); } catch { return true; } };
function redo(el, c) {
  if (!el._fb || !fontOk()) return; el._fb = 0; LAY.clear();
  const sc = el.querySelector('.scu'); if (!sc) return;
  const t = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), ar = +el.dataset.ar || 1.25;
  sc.innerHTML = sculptHtml(layout(t || plainOf(SAMPLE.html), t ? c.seed || 1 : SAMPLE.seed, ar, c.size || 'm', c.lh || 'm', el.dataset.dp || 'none', ar > 1.5));
}
// 글이 바뀌면 조형물을 다시 (쓰는 글 상자는 그대로 두고 늘 false)
function place(root, seed) {
  const el = root.closest('.cd.cscu'), sc = el?.querySelector('.scu'); if (!sc) return false;
  const t = plainOf(root.innerHTML); if (!t || sc.dataset.t === t) return false;
  sc.dataset.t = t; sc.classList.remove('smp'); el.classList.remove('empty');
  const ar = +el.dataset.ar || 1.25, dp = el.dataset.dp || 'none';
  sc.innerHTML = sculptHtml(layout(t, seed || 1, ar, el.dataset.size || 'm', el.dataset.lh || 'm', dp, ar > 1.5));
  return false;
}
function fit(el, c) { const W = el.clientWidth; if (W) el.style.height = W * (+el.dataset.ar || 1.25) + 'px'; if (el._fb && c) redo(el, c); }

export default {
  id: 'sculpt', name: '워드 스컬프처', info: '짧은 글 · 사진 없음 · 셔플마다 새 조형물', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: true, al: false },
  combos: PAL,
  sample: SAMPLE,
  datePos: 'bottom',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'c', v: 'm' }, datePos: 'bottom' }),
  render: (c, o) => { const el = sculpt(c, o); el.dataset.size = c.size || 'm'; el.dataset.lh = c.lh || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).bg,
};
