// 템플릿 틀: 스파이럴 타이포 (디자인, 12-03 170차). 앤드류 레퍼런스(회오리 글 포스터)의 느낌만: 위아래 글은 빼고, 쓴 글 전체가 하나의 회오리를 따라 바깥에서 가운데로 감겨요.
// 꼬임 8 (셔플): 동그란 · 타원 · 둥근 사각 · 두 갈래 · 물결 · 커지는(바깥 글자가 큼) · 기울어진 원반 · 비켜 선. 글 길이에 맞춰 글자 크기가 저절로 (짧으면 2~3바퀴, 길면 여러 바퀴).
// 가는 고딕 한 가지 · 몇 낱말의 첫 글자만 강조색. 색 = 이 틀만의 20가지 (글자 · 바탕 · 강조).
// 크기 = 회오리 크기 · 줄간격 = 바퀴 사이 틈. 모션 (피드 가운데 카드 · 꾸미기): 회오리가 천천히 돌며 숨 쉬듯 (돌면 글이 가운데로 빨려 드는 느낌)
import { rng, esc, soft, htmlOf, dateChip, weekday, dateOn, placeOn, infoPos, signOf, grpSign, dhOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '오늘은 아무 계획 없이 걸었다. 골목을 돌 때마다 새로운 가게가 나왔고 바람이 생각보다 따뜻했다. 별일 없는 하루가 이렇게 좋을 줄은 몰랐다.', seed: 7, pal: 0 };
export const PAL = [   // [이름, 바탕, 글자, 강조]
  ['페이퍼 · 오렌지', '#F3F1EC', '#141414', '#F08A1C'], ['블랙 · 오렌지', '#121212', '#F1ECE0', '#FF8A1F'], ['오렌지 · 블랙', '#FF7A1A', '#111111', '#F4F0E6'],
  ['코발트 · 화이트', '#1740D0', '#F4F0E6', '#F6C200'], ['레드 · 크림', '#E5321B', '#F6EEDD', '#111111'], ['라임 · 블랙', '#C8F03C', '#111111', '#1740D0'],
  ['핑크 · 레드', '#FFB3C7', '#E5321B', '#1740D0'], ['네이비 · 라임', '#14204A', '#E6ECFF', '#C8F03C'], ['민트 · 코발트', '#9FE3C9', '#1740D0', '#E5321B'],
  ['라일락 · 블랙', '#C9B6F2', '#141414', '#E5321B'], ['옐로 · 레드', '#F6C200', '#E5321B', '#111111'], ['그린 · 크림', '#0E7A45', '#F4EEDC', '#FFB3C7'],
  ['버건디 · 핑크', '#6E1423', '#FFC2D1', '#F6C200'], ['스카이 · 네이비', '#A9D4F5', '#14204A', '#E5321B'], ['크림 · 레드', '#F1ECE0', '#E5321B', '#1740D0'],
  ['그레이 · 블랙', '#D9D9D6', '#141414', '#FF5A1F'], ['초콜릿 · 오렌지', '#3A2418', '#F3E3C8', '#FF7A1A'], ['틸 · 옐로', '#0E6B6B', '#F4F0E6', '#F6C200'],
  ['퍼플 · 라임', '#4B1FA8', '#F4F0E6', '#C8F03C'], ['페이퍼 · 코발트', '#F3F1EC', '#1740D0', '#E5321B'],
];
export const TWISTS = ['동그란', '타원', '둥근 사각', '두 갈래', '물결', '커지는', '기울어진 원반', '비켜 선'];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return { i: p, bg: PAL[p][1], ink: PAL[p][2], acc: PAL[p][3] };
  if (isHex(p)) {
    const bg = p.toUpperCase(), ink = contrast(bg, '#141414') >= contrast(bg, '#F4F0E6') ? '#141414' : '#F4F0E6';
    const acc = ['#F08A1C', '#E5321B', '#1740D0', '#F6C200', '#C8F03C'].reduce((a, x) => contrast(bg, x) > contrast(bg, a) ? x : a, '#F08A1C');
    return { i: -1, bg, ink, acc };
  }
  const i = Math.floor(rng(((c?.seed || 1) ^ 0x3b9ac9ff) >>> 0)() * PAL.length);
  return { i, bg: PAL[i][1], ink: PAL[i][2], acc: PAL[i][3], auto: true };
}
const FONT = "'Pretendard Variable', 'Pretendard', sans-serif", WT = 330;
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };
// 셔플(씨앗) → 꼬임 · 시작 각도 · 강조 낱말
export const twistOf = seed => Math.floor(rng(((seed || 1) ^ 1027) >>> 0)() * TWISTS.length);   // 예시 씨앗 7 · 21 · 35 = 동그란 · 커지는 · 기울어진 원반
function letters(text, seed) {
  const r = rng(((seed || 1) * 13 + 5) >>> 0), out = []; let first = true, k = 0;
  for (const ch of text) { const sp = /\s/.test(ch); if (!sp && first) { k++; out.push([ch, k % 5 === 2 || (k > 1 && r() < .08)]); } else out.push([ch, false]); first = sp; }
  return out;
}
function dir(sh, a) {
  const c = Math.cos(a), s = Math.sin(a);
  if (sh === 1) return [c, s * .74];
  if (sh === 2) { const k = Math.pow(c ** 4 + s ** 4, -.25) * .92; return [c * k, s * k]; }
  return [c, s];
}
// 회오리를 따라 글자를 놓아요 (바깥 → 가운데). 다 놓으면 마지막 반지름, 못 놓으면 -1. put(ch, ac, x, y, ang, f) = 그리기
let mcx = null;
function walk(L, o, fs, put) {
  mcx ||= document.createElement('canvas').getContext('2d');
  const arms = o.arms, parts = arms === 1 ? [L] : [L.slice(0, Math.ceil(L.length / 2)), L.slice(Math.ceil(L.length / 2))], k = o.grow;
  let endR = 0, curF = 0;
  for (let ai = 0; ai < parts.length; ai++) {
    const P = parts[ai], step = fs * o.g * arms / (2 * Math.PI);
    const rad = t => k ? o.R * Math.exp(-k * t) : o.R - step * t;
    const fon = r => k ? Math.max(3, r * (1 - Math.exp(-2 * Math.PI * k)) / o.g / arms) : fs;
    const pt = t => { const r0 = rad(t), r = r0 * (o.wave ? 1 + .045 * Math.sin(t * 7 + o.a0) : 1), d = dir(o.sh, o.a0 + t + ai * Math.PI); return [o.cx + d[0] * r, o.cy + d[1] * r, r0]; };
    let th = 0, i = 0, run = 0, need = 0, prev = pt(0), f = fs;
    while (i < P.length) {
      th += Math.min(.02, 1.2 / Math.max(1, prev[2])); const q = pt(th);
      if (q[2] < o.r0 * .5 || q[2] <= 0) break;
      run += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q;
      if (!need) { f = fon(q[2]); if (Math.abs(f - curF) > .05) { mcx.font = `${WT} ${f}px ${FONT}`; curF = f; } need = mcx.measureText(P[i][0]).width + f * .03; }
      if (run >= need) {
        if (put) { const q2 = pt(th + .002); put(P[i][0], P[i][1], q[0], q[1], Math.atan2(q2[1] - q[1], q2[0] - q[0]), f, need); }
        run = 0; need = 0; i++; endR = q[2];
      }
    }
    if (i < P.length) return -1;
  }
  return endR;
}
// 모양 (가상 폭 1000): 회오리 가운데 · 크기 · 꼬임
function geo(c, ar, dp) {
  const W = 1000, H = W * ar, tw = twistOf(c.seed), r = rng(((c.seed || 1) ^ 0x6a09e667) >>> 0);
  const m = Math.min(W, H - (dp !== 'none' && ar < 1.1 ? 160 : 0)), sz = { xs: .31, s: .36, m: .405, l: .435, xl: .465 }[c.size] || .405;
  const o = { tw, cx: W / 2, cy: H / 2 - (ar < 1.1 && dp === 'bottom' ? 50 : ar < 1.1 && dp === 'top' ? -50 : 0), R: m * sz, r0: m * .085, sh: tw === 1 ? 1 : tw === 2 ? 2 : 0, wave: tw === 4, arms: tw === 3 ? 2 : 1, a0: -Math.PI * (.55 + r() * .9), g: 1.22 * (LH[c.lh] || 1) ** 2, tilt: tw === 6, grow: 0 };
  if (tw === 1) o.R *= 1.12;
  if (tw === 6) { o.R *= 1.14; o.r0 *= 1.4; }
  if (tw === 7) { o.cx = W * (.36 + r() * .08); o.cy = H * (.4 + r() * .08); o.R = m * sz * 1.45; o.r0 = m * .1; }
  return o;
}
const FITS = new Map();
function fitOf(text, seed, o) {
  const key = [text, seed, o.R, o.r0, o.tw, o.g, o.a0].join('|'); if (FITS.has(key)) return FITS.get(key);
  const L = letters(text, seed); let v;
  if (o.tw === 5) { let lo = .015, hi = .45; for (let it = 0; it < 11; it++) { const k = (lo + hi) / 2; o.grow = k; if (walk(L, o, 0) < 0) hi = k; else lo = k; } v = lo; }
  else { let lo = 4, hi = o.R * .3; for (let it = 0; it < 16; it++) { const fs = (lo + hi) / 2, e = walk(L, o, fs); if (e < 0 || e < o.r0) hi = fs; else lo = fs; } v = lo; }
  if (FITS.size > 40) FITS.delete(FITS.keys().next().value);
  FITS.set(key, v); return v;
}
// 카드 안 회오리 상자(.spw)는 회오리 지름보다 조금 크게 (돌아도 잘린 데가 안 보이게)
function paint(el) {
  const cv = el.querySelector('.spc'), w = el.querySelector('.spw'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const t = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), text = t || plainOf(SAMPLE.html), seed = t ? c.seed || 1 : SAMPLE.seed;
  const ar = +el.dataset.ar || 1.25, o = geo({ ...c, seed }, ar, el.dataset.dp || 'none'), S = o.R * 2.3;
  w.style.cssText = `left:${(o.cx - S / 2) / 10}cqw;top:${(o.cy - S / 2) / 10}cqw;width:${S / 10}cqw;height:${S / 10}cqw`;
  el.dataset.tw = o.tw;
  const px = el.clientWidth / 1000 * S, k = Math.min(2, window.devicePixelRatio || 1), n = Math.round(px * k);
  if (cv.width !== n) { cv.width = n; cv.height = n; }
  const v = fitOf(text, seed, o), P = palOf(c), x = cv.getContext('2d'), s = n / S;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, n, n); x.setTransform(s, 0, 0, s, (S / 2 - o.cx) * s, (S / 2 - o.cy) * s);
  if (o.tw === 5) o.grow = v;
  let cf = 0; x.textBaseline = 'alphabetic';
  walk(letters(text, seed), o, o.tw === 5 ? 0 : v, (ch, ac, X, Y, an, f, need) => {
    if (f !== cf) { x.font = `${WT} ${f}px ${FONT}`; cf = f; }
    x.save(); x.translate(X, Y); x.rotate(an); x.fillStyle = ac ? P.acc : P.ink; x.fillText(ch, -need, f * .36); x.restore();
  });
  el._pk = [text, seed, ar, c.size, c.lh, c.pal, el.dataset.dp, el.clientWidth].join('|');
}

function spiral(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cspr' + (edit ? ' edit' : '');
  const P = palOf(c), s = el.style;
  s.setProperty('--paper', P.bg); s.setProperty('--ink', P.ink); s.setProperty('--a1', P.acc); el.classList.toggle('dk', lumOf(P.bg) < .3);
  const html = soft(htmlOf(c), edit), empty = !plainOf(html);
  const foot = [dateOn(c) ? `${dateChip(c.date).split(' ')[0]} ${weekday(c.date)}` : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).map(esc).join(' · ');
  const sg = signOf(c), fz = { xs: 3.2, s: 3.5, m: 3.7, l: 4.2, xl: 4.6 }[c.size] || 3.7;
  el.dataset.dp = foot ? infoPos(c) : 'none'; el.dataset.seed = c.seed || 1;
  el.classList.toggle('hsg', !!sg);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="spw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="spc"></canvas></div>
    <div class="foot" style="font-size:${fz}cqw;justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[dhOf(c)]}"><span>${foot}</span></div>${sg ? `<div class="sgn" data-h="${sg}" style="font-size:${fz}cqw">${esc(c.signTxt)}</div>` : ''}`;
  el.classList.toggle('empty', empty);
  el._c = c;
  return el;
}
const fontOk = () => { try { return document.fonts.check(`${WT} 40px 'Pretendard Variable'`); } catch { return true; } };
// 그리기는 카드 폭을 안 뒤에 (fit). 글꼴이 늦게 오면 오고 나서 다시
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  if (!fontOk()) document.fonts.load(`${WT} 40px 'Pretendard Variable'`).then(() => { el._pk = null; paint(el); });
  paint(el);
}
// 글이 바뀌면 다시 그려요 (쓰는 글 상자는 그대로 두고 늘 false)
function place(root) {
  const el = root.closest('.cd.cspr'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.spw')?.classList.remove('smp'); paint(el); }
  return false;
}

export default {
  id: 'spiral', name: '스파이럴 타이포', info: '글 · 사진 없음 · 셔플마다 새 꼬임', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: true, al: false },
  combos: PAL,
  sample: SAMPLE,
  datePos: 'bottom',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'c', v: 'm' }, datePos: 'bottom' }),
  render: (c, o) => { const el = spiral(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).bg,
};
