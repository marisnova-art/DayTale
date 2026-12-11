// 템플릿 틀: 타임 다이얼 (디자인, 12-11 228차). 앤드류 레퍼런스(가운데 시계 둘레에 세로 글 묶음이 쌓인 포스터, 시계가 실제로 돌아가는 코드)의 느낌만.
// 시계 숫자 자리처럼 글 묶음 12개: 12시 = 날짜, 나머지 11자리 = 내 글을 어절로 고르게 나눠요 (짧으면 반복, 묶음은 최대 2줄). 글은 모두 90° 돌린 세로 글 (앤드류 12-11).
// 시계 = 지금 시각 (시침 · 분침 · 초침). 초침이 글 상자에 닿으면 그 묶음이 강조색으로 켜졌다가 지나가면 천천히 돌아와요. 날짜도 같은 규칙.
// 색 = 세트 20 (바탕 · 글 · 시침 · 분침 · 강조=초침). 셔플 = 색 세트 + 둘레 모양 (네모 · 원 · 타원). 글 크기 = 묶음끼리 안 겹치는 가장 큰 크기 (자동)
import { rng, soft, htmlOf, shape, arOf, LH } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '오늘은 일찍 일어나 창문을 열었다. 차가운 공기에 커피 향이 섞였다. 천천히 걸어서 출근했다. 작은 일에도 웃을 수 있는 하루였다.', seed: 7, pal: 0 };
export const PAL = [   // [이름, 바탕, 글, 시침, 분침, 강조(=초침)]
  ['화이트 레드', '#F4F3EF', '#111111', '#111111', '#A9A9AE', '#FF2A1A'],
  ['블랙 레드', '#0E0E0E', '#F2F2F2', '#F2F2F2', '#6B6B6B', '#FF3B2A'],
  ['코발트 옐로', '#1E3FD8', '#FFFFFF', '#FFFFFF', '#8FA2FF', '#FFD400'],
  ['옐로 코발트', '#FFD400', '#111111', '#111111', '#9C8420', '#1E3FD8'],
  ['크림 그린', '#F1ECDD', '#1B1B1B', '#1B1B1B', '#A39E90', '#0F9D58'],
  ['핑크 레드', '#FFC9D6', '#1A1A1A', '#1A1A1A', '#C7909C', '#E8001C'],
  ['네이비 오렌지', '#12204A', '#F3EFE6', '#F3EFE6', '#6E7AA3', '#FF6A1A'],
  ['민트 레드', '#BFEBDD', '#102A24', '#102A24', '#6FA898', '#FF3B2A'],
  ['라일락 코발트', '#D9CCF2', '#1A1A33', '#1A1A33', '#9C8FC0', '#2D3FE0'],
  ['레드 블랙', '#E8261C', '#FFFFFF', '#FFFFFF', '#F4A39D', '#111111'],
  ['그레이 오렌지', '#D9D9D6', '#1C1C1C', '#1C1C1C', '#9A9A96', '#FF5A00'],
  ['포레스트 골드', '#173A2C', '#EAF0E6', '#EAF0E6', '#6E8C7E', '#FFB800'],
  ['버건디 옐로', '#5A0F1E', '#F6E9DA', '#F6E9DA', '#A26672', '#FFD23F'],
  ['스카이 레드', '#BFE0F5', '#0F2333', '#0F2333', '#7FA6C0', '#F0302A'],
  ['오렌지 코발트', '#FF6A1A', '#111111', '#111111', '#B5541E', '#1B33D6'],
  ['샌드 레드', '#E9DCC4', '#2B2118', '#2B2118', '#A8977C', '#D2401E'],
  ['차콜 라임', '#232323', '#EDEDED', '#EDEDED', '#6A6A6A', '#C8F000'],
  ['퍼플 핑크', '#3A1E6E', '#F5EEFF', '#F5EEFF', '#8B78B5', '#FF7EB6'],
  ['화이트 코발트', '#F7F7F4', '#111111', '#111111', '#B3B3B8', '#2A3FE0'],
  ['틸 코랄', '#0F5B5C', '#F1F4EE', '#F1F4EE', '#6F9E9E', '#FF7A5C'],
];
const COMBOS = PAL.map(p => [p[0], p[1], p[2], p[5]]);   // 칩: 바탕 + 강조 · 글
export const SHAPES = ['네모', '원', '타원'];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) { const q = PAL[p]; return { i: p, bg: q[1], ink: q[2], hc: q[3], mc: q[4], ac: q[5] }; }
  if (isHex(p)) {   // 직접 색 = 바탕. 글은 대비되는 흑백, 강조는 빨강 (바탕이 붉으면 코발트)
    const bg = p.toUpperCase(), ink = contrast(bg, '#111111') >= contrast(bg, '#FFFFFF') ? '#111111' : '#FFFFFF', red = contrast(bg, '#FF2A1A') >= 2.2;
    return { i: -1, bg, ink, hc: ink, mc: ink === '#111111' ? '#8A8A8A' : '#9A9A9A', ac: red ? '#FF2A1A' : '#1E3FD8' };
  }
  const i = { 7: 0, 21: 6, 35: 2 }[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x2545f491) >>> 0)() * PAL.length);   // 예시 1 · 2 · 3 = 화이트 레드 · 네이비 오렌지 · 코발트 옐로
  const q = PAL[i]; return { i, bg: q[1], ink: q[2], hc: q[3], mc: q[4], ac: q[5], auto: true };
}
export const shapeOf = seed => ({ 7: 0, 21: 0, 35: 1 }[seed] ?? Math.floor(rng(((seed || 1) * 13 + 5) >>> 0)() * SHAPES.length));
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };
const FN = "'Pretendard Variable', Pretendard, sans-serif", WT = 800;
const fontOk = () => { try { return document.fonts.check(`${WT} 40px 'Pretendard Variable'`, '가'); } catch { return true; } };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const dateOf = c => { const d = c?.date || new Date().toISOString().slice(0, 10), [y, m, dd] = d.split('-'); return [y, `${m}.${dd}`]; };

// 글 → 11묶음. 짧으면 반복, 묶음은 앞뒤 길이가 비슷하게 두 줄
export function chunks(text, n = 11) {
  let w = text.split(' ').filter(Boolean).flatMap(s => s.length > 9 ? s.match(/.{1,7}/g) : [s]); if (!w.length) w = ['오늘'];
  while (w.length < n) w = w.concat(w);
  const out = []; let k = 0;
  for (let i = 0; i < n; i++) { const m = Math.round((w.length - k) / (n - i)); out.push(w.slice(k, k + m)); k += m; }
  return out.map(ws => { if (ws.length < 2) return [ws.join(' ')]; let best = 1, bd = 1e9; for (let s = 1; s < ws.length; s++) { const d = Math.abs(ws.slice(0, s).join(' ').length - ws.slice(s).join(' ').length); if (d < bd) { bd = d; best = s; } } return [ws.slice(0, best).join(' '), ws.slice(best).join(' ')]; });
}
const shapeK = (sh, a) => { const x = Math.sin(a), y = -Math.cos(a); return sh === 0 ? 1 / Math.max(Math.abs(x), Math.abs(y)) : sh === 2 ? 1 / Math.hypot(x, y * .8) : 1; };
let mcx = null;
const LCACHE = new Map();
// 배치 (카드 폭 1000 기준): 글 크기를 키우면서 묶음끼리 안 겹치는 가장 큰 크기. 모양은 카드 비율로 늘려요
// 글 크기 단계 (앤드류 228-1): 보통 = 기본 여백, 크게 · 가장 크게 = 가장자리 · 묶음 간격 · 시계 둘레를 줄여 더 크게
const LOOSE = { m: [.04, .12, .13], l: [.026, .07, .105], xl: [.014, .035, .085] };
function layout(lines, H, sh, lhk, lv = 'm') {
  const [mg, gp, rcm] = LOOSE[lv] || LOOSE.m;
  const key = JSON.stringify([lines, H | 0, sh, lhk, lv, fontOk()]); if (LCACHE.has(key)) return LCACHE.get(key);
  mcx ||= document.createElement('canvas').getContext('2d');
  const W = 1000, cx = W / 2, cy = H / 2, x = mcx;
  const tryFs = fs => {
    x.font = `${WT} ${fs}px ${FN}`; const lh = fs * .94 * lhk, m = W * mg, g = fs * gp;
    const S = lines.map((L, i) => { const tw = Math.max(...L.map(t => x.measureText(t).width)), th = L.length * lh, a = i * Math.PI / 6; return { L, tw, th, bw: th, bh: tw, dx: Math.sin(a), dy: -Math.cos(a), k: shapeK(sh, a) }; });
    let Rx = 1e9, Ry = 1e9; S.forEach(b => { if (Math.abs(b.dx * b.k) > 1e-6) Rx = Math.min(Rx, (W / 2 - m - b.bw / 2) / Math.abs(b.dx * b.k)); if (Math.abs(b.dy * b.k) > 1e-6) Ry = Math.min(Ry, (H / 2 - m - b.bh / 2) / Math.abs(b.dy * b.k)); });
    if (!(Rx > 0 && Ry > 0)) return null;
    const wr = v => Math.atan2(Math.sin(v), Math.cos(v));
    const B = S.map(b => { const px = cx + b.dx * b.k * Rx, py = cy + b.dy * b.k * Ry, a = Math.atan2(px - cx, cy - py), s0 = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => wr(Math.atan2(px + u * b.bw / 2 - cx, cy - (py + v * b.bh / 2)) - a))); return { L: b.L, tw: b.tw, a, s0, px, py, x0: px - b.bw / 2, y0: py - b.bh / 2, x1: px + b.bw / 2, y1: py + b.bh / 2 }; });
    if (!B.every((b, i) => B.every((c, j) => j <= i || b.x1 + g < c.x0 || c.x1 + g < b.x0 || b.y1 + g < c.y0 || c.y1 + g < b.y0))) return null;
    const rc = Math.min(...B.map(b => Math.hypot(Math.max(Math.abs(b.px - cx) - (b.x1 - b.x0) / 2, 0), Math.max(Math.abs(b.py - cy) - (b.y1 - b.y0) / 2, 0))));
    if (rc < W * rcm) return null;
    return { B, fs, lh, rc };
  };
  let lo = 12, hi = 170, best = tryFs(lo);
  for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2, r = tryFs(mid); if (r) { best = r; lo = mid; } else hi = mid; }
  if (LCACHE.size > 40) LCACHE.delete(LCACHE.keys().next().value);
  LCACHE.set(key, best); return best;
}
const SZK = { xs: .74, s: .86, m: 1, l: 1, xl: 1 };   // 작게 쪽은 줄이고, 크게 쪽은 layout 여백으로

function paint(el) {
  const cv = el.querySelector('.tdc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const t0 = performance.now(), t = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), text = t || plainOf(SAMPLE.html), seed = t ? c.seed || 1 : SAMPLE.seed;
  const ar = +el.dataset.ar || 1.25, H = 1000 * ar, P = palOf(t ? c : { ...c, seed, pal: c.pal ?? SAMPLE.pal }), sh = shapeOf(seed);
  const lines = [dateOf(c), ...chunks(text)], Lo = layout(lines, H, sh, LH[c.lh] || 1, c.size === 'l' || c.size === 'xl' ? c.size : 'm');
  const dpr = Math.min(2, window.devicePixelRatio || 1), Wp = Math.round(el.clientWidth * dpr), Hp = Math.round(Wp * ar);
  if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
  const x = cv.getContext('2d'), s = Wp / 1000; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, Wp, Hp); x.setTransform(s, 0, 0, s, 0, 0);
  if (!Lo) return;
  const now = new Date(), sec = now.getSeconds() + now.getMilliseconds() / 1000, min = now.getMinutes() + sec / 60, hr = now.getHours() % 12 + min / 60, sa = sec / 60 * Math.PI * 2;
  const k = SZK[c.size] || 1, fs = Lo.fs * k, lh = Lo.lh * k, cx = 500, cy = H / 2;
  x.font = `${WT} ${fs}px ${FN}`; x.textBaseline = 'middle'; x.textAlign = 'left';
  Lo.B.forEach(b => {
    const e = Math.atan2(Math.sin(sa - b.a), Math.cos(sa - b.a));   // 초침 − 묶음 각도
    const v = e >= b.s0 && e <= 0 ? 1 : e > 0 && e < 2.2 ? Math.exp(-e / .32) : 0;   // 초침이 글 상자에 닿으면 켜지고, 지나가면 천천히 돌아와요
    x.fillStyle = v > .01 ? mix(P.ink, P.ac, v) : P.ink;
    x.save(); x.translate(b.px, b.py); x.rotate(-Math.PI / 2);
    b.L.forEach((ln, j) => x.fillText(ln, -b.tw * k / 2, (j - (b.L.length - 1) / 2) * lh));
    x.restore();
  });
  const rc = Lo.rc, R = 1000;
  const hand = (ang, len, w, col, back) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, back); x.lineTo(0, -len); x.stroke(); x.restore(); };
  hand(hr / 12 * Math.PI * 2, rc * .62, R * .024, P.hc, R * .03);   // 228-1: 바늘 2배쯤 굵게
  hand(min / 60 * Math.PI * 2, rc * 1.05, R * .014, P.mc, R * .03);
  const sl = rc * 1.55; hand(sa, sl, R * .01, P.ac, R * .06);
  x.save(); x.translate(cx, cy); x.rotate(sa); x.fillStyle = P.ac; x.beginPath(); x.arc(0, -sl * .78, R * .024, 0, 6.2832); x.fill(); x.beginPath(); x.arc(0, 0, R * .018, 0, 6.2832); x.fill(); x.restore();
  el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 만 초당 20번 (초침이 부드럽게). 다른 카드는 1초에 한 번 (시계는 늘 지금 시각)
const LIVE = new Set(); let raf = 0, lastT = 0, slowT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  const fast = now - lastT >= 48, slow = now - slowT >= 1000;
  if (fast) lastT = now; if (slow) slowT = now;
  for (const el of LIVE) {
    if (!el.isConnected) { LIVE.delete(el); continue; }
    const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
    if (on ? fast : slow) paint(el);
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function tdial(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd ctdl' + (edit ? ' edit' : '');
  const P = palOf(c); el.style.setProperty('--bg', P.bg); el.style.setProperty('--ink', P.ink); el.classList.toggle('dk', lumOf(P.bg) < .3);
  const html = soft(htmlOf(c), edit), empty = !plainOf(html);
  el.dataset.seed = c.seed || 1;
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="tdw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="tdc"></canvas></div>`;
  el.classList.toggle('empty', empty);
  el._c = c;
  return el;
}
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  if (!fontOk()) document.fonts.load(`${WT} 40px 'Pretendard Variable'`, '가나다').then(() => paint(el));
  paint(el); watch(el);
}
function place(root) {
  const el = root.closest('.cd.ctdl'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.tdw')?.classList.remove('smp'); paint(el); }
  return false;
}
export const _bench = (el, n = 30) => { const a = performance.now(); for (let i = 0; i < n; i++) paint(el); return (performance.now() - a) / n; };

export default {
  id: 'tdial', name: '타임 다이얼', info: '글 · 사진 없음 · 지금 시각으로 도는 시계', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: false, al: false },
  combos: COMBOS,
  noPlay: true,   // 228-1: 시계는 늘 돌아서 재생 방식이 없어요
  sample: SAMPLE,
  datePos: 'none',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'c', v: 'm' }, datePos: 'none' }),
  render: (c, o) => { const el = tdial(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).bg,
};
