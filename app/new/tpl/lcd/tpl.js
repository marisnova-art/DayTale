// 템플릿 틀: 레트로 액정 (디자인, 12-16 248차). 앤드류 레퍼런스(90년대 휴대폰 액정 화면)의 느낌만 — 글 · 배치 · 아이콘은 새로 그렸어요.
// 볼록한 액정 + 고운 픽셀 격자 + 위 상태 줄(안테나 · 막대 / 지금 시각 / 배터리) + '받은 문자' 띠 + 아래 점선 · 답장 · 확인 · 닫기 (고정 UI).
// 글 = 갈무리(픽셀 글꼴, OFL) 굵게, 왼쪽 정렬, 크기 자동. 시각 = 늘 지금 시각 (분이 바뀌면 다시 그려요).
// 색 = 이 틀만의 20가지 (백라이트 · 실버 액정 · 반전 CRT). 셔플 = 색 + 볼록한 정도 + 상태 아이콘 + 글 자리.
// 모션 (피드 가운데 카드 · 꾸미기) = 글자가 한 자씩 찍히고 커서 · 콜론이 깜빡여요. 멈춘 그림 · 저장 = 글 전부 + 커서.
import { rng, soft, htmlOf, shape, arOf, LH } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '오늘도 수고했어.<br>내일은 조금 더<br>천천히 걷자.', seed: 7 };
// [이름, 액정, 액정 가장자리, 글씨, 종류 lit 백라이트 · silver 실버 액정 · inv 반전, CRT 세기]
export const PAL = [
  ['오렌지 백라이트', '#FF5F0F', '#E84800', '#140600', 'lit', .35],
  ['은회색 액정', '#C3C6BD', '#9EA197', '#1A1C19', 'silver', .15],
  ['녹회색 액정', '#A6B48F', '#83906E', '#1C2614', 'silver', .2],
  ['따뜻한 은색', '#CFC7B4', '#AAA18C', '#221D15', 'silver', .15],
  ['아이스 블루', '#93DCFF', '#5FB8E8', '#03202E', 'lit', .3],
  ['앰버', '#FFB31A', '#E88D00', '#1E1200', 'lit', .35],
  ['민트', '#86FFCB', '#4FE0A4', '#02201A', 'lit', .3],
  ['핑크', '#FF96C6', '#EF6AA6', '#2A0718', 'lit', .3],
  ['흰 백라이트', '#EEF3F6', '#C9D3DA', '#10161B', 'lit', .2],
  ['레몬', '#E8F652', '#C6D82A', '#1B2100', 'lit', .3],
  ['그린 백라이트', '#6EE874', '#45C64C', '#032107', 'lit', .3],
  ['코발트', '#6B93FF', '#4A6FE6', '#020D33', 'lit', .35],
  ['라벤더', '#BFADFF', '#9B86F0', '#150A33', 'lit', .3],
  ['반전 그린', '#06190B', '#020B04', '#63FF80', 'inv', .85],
  ['반전 앰버', '#1A0E00', '#0B0600', '#FFB233', 'inv', .85],
  ['반전 화이트', '#0E1114', '#050607', '#E8EEF2', 'inv', .7],
  ['레드', '#FF4232', '#E02010', '#1A0200', 'lit', .35],
  ['피치', '#FFB58F', '#F08F63', '#2A1006', 'lit', .3],
  ['청록', '#33D6CC', '#14B0A6', '#00201E', 'lit', .3],
  ['회청색 액정', '#AEB9C2', '#8B97A1', '#121A21', 'silver', .15],
];
const COMBOS = PAL.map(p => [p[0], p[1], p[3]]);   // 칩: 액정 · 글씨
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
const shade = (h, k) => '#' + hex(h).map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) { const q = PAL[p]; return { i: p, lcd: q[1], lcd2: q[2], ink: q[3], kind: q[4], crt: q[5] }; }
  if (isHex(p)) {   // 직접 색 = 액정. 어두우면 반전 화면, 밝으면 백라이트 (글씨는 대비되는 색)
    const lcd = p.toUpperCase(), dark = lumOf(lcd) < .2;
    if (dark) return { i: -1, lcd, lcd2: shade(lcd, .5), ink: '#E8EEF2', kind: 'inv', crt: .7 };
    return { i: -1, lcd, lcd2: shade(lcd, .88), ink: contrast(lcd, '#141414') >= 3 ? '#141414' : '#F4F4F0', kind: 'lit', crt: .25 };
  }
  const i = { 7: 0, 21: 1, 35: 13 }[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x51ed27) >>> 0)() * PAL.length);   // 예시 1 · 2 · 3 = 오렌지 · 은회색 · 반전 그린
  const q = PAL[i]; return { i, lcd: q[1], lcd2: q[2], ink: q[3], kind: q[4], crt: q[5], auto: true };
}
// 셔플: 볼록한 정도 · 상태 아이콘(없음 · 알람 · 진동) · 글 자리(가운데 · 위)
export function lookOf(seed) {
  if (seed === 7) return { bul: 1, ic: 0, top: false };
  if (seed === 21) return { bul: .7, ic: 2, top: true };
  if (seed === 35) return { bul: .85, ic: 1, top: true };
  const r = rng(((seed || 1) * 31 + 11) >>> 0);
  return { bul: .6 + r() * .7, ic: Math.floor(r() * 3), top: r() < .35 };
}
const FN = '"DT Galmuri"', WT = 700;
// 250차: 아이폰 사파리는 글꼴이 아직 안 내려와도 check()가 true라서 믿지 않아요. 실제 글자로 load()가 끝날 때마다 FGEN을 올려 캐시를 새로 만들어요
let FGEN = 0; const FDONE = new Set();
const UI_CH = '받은 문자 1/1 답장 확인 닫기 0123456789:';
function fontsFor(text, el) {
  const k = text + UI_CH; if (FDONE.has(k)) return;
  Promise.all([document.fonts.load(`${WT} 40px ${FN}`, k), document.fonts.load(`400 40px ${FN}`, k)]).then(() => {
    if (FDONE.has(k)) return; FDONE.add(k); if (FDONE.size > 80) FDONE.delete(FDONE.values().next().value);
    FGEN++; LAY.clear(); LCACHE.clear(); if (el.isConnected) paint(el);
  }).catch(() => {});
}
// 글 → 줄바꿈 살린 맨 글
const textOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|h2|h3)>/gi, '\n'); return t.textContent.replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim(); };

// 픽셀 아이콘 (1 = 칠함) — 새로 그렸어요
const ICON = {
  sig: ['1.......', '1.....11', '1...1111', '1.111111', '11111111'],
  bat: ['.111111111111', '11.11.11.11.1', '11.11.11.11.1', '11.11.11.11.1', '.111111111111'],
  ant: ['1.1.1', '.111.', '..1..', '..1..', '..1..'],
  env: ['1111111111', '11......11', '1.1....1.1', '1..1..1..1', '1...11...1', '1........1', '1111111111'],
  alm: ['...11...', '..1111..', '.111111.', '.111111.', '.111111.', '11111111', '...11...'],
  vib: ['1..111..1', '1.1...1.1', '..1...1..', '1.1...1.1', '1..111..1'],
};
const icon = (x, rows, X, Y, u) => { X = Math.round(X); Y = Math.round(Y); u = Math.max(1, Math.round(u)); x.beginPath(); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '1') x.rect(X + i * u, Y + j * u, u, u); })); x.fill(); };
// 251차: 갈무리 = 1200 유닛에 100 유닛 격자 → 글자 크기는 12px 배수, 자리는 정수 px 이어야 점이 또렷해요
const PXG = 12, snapF = f => Math.max(PXG, Math.round(f / PXG) * PXG), snapD = f => Math.max(PXG, Math.floor(f / PXG) * PXG), CAP = f => f * 10 / PXG;
function bulgePath(x, x0, y0, x1, y1, bx, by, rr) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; x.beginPath();
  x.moveTo(x0 + rr, y0 - by * .55); x.quadraticCurveTo(mx, y0 - by * 1.25, x1 - rr, y0 - by * .55);
  x.quadraticCurveTo(x1 + bx * .2, y0 - by * .2, x1 + bx * .55, y0 + rr);
  x.quadraticCurveTo(x1 + bx * 1.25, my, x1 + bx * .55, y1 - rr);
  x.quadraticCurveTo(x1 + bx * .2, y1 + by * .2, x1 - rr, y1 + by * .55);
  x.quadraticCurveTo(mx, y1 + by * 1.25, x0 + rr, y1 + by * .55);
  x.quadraticCurveTo(x0 - bx * .2, y1 + by * .2, x0 - bx * .55, y1 - rr);
  x.quadraticCurveTo(x0 - bx * 1.25, my, x0 - bx * .55, y0 + rr);
  x.quadraticCurveTo(x0 - bx * .2, y0 - by * .2, x0 + rr, y0 - by * .55); x.closePath();
}
function wrap(x, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const w of para.split(/(\s+)/)) {
      const t = line + w;
      if (x.measureText(t.trimEnd()).width > maxW && line.trim()) { out.push(line.trimEnd()); line = w.trimStart(); } else line = t;
      while (x.measureText(line.trimEnd()).width > maxW && line.trimEnd().length > 1) { let k = line.length; while (k > 1 && x.measureText(line.slice(0, k)).width > maxW) k--; out.push(line.slice(0, k).trimEnd()); line = line.slice(k).trimStart(); }
    }
    out.push(line.trimEnd());
  }
  return out;
}
const two = v => String(v).padStart(2, '0');

// 화면 자리 (캔버스 px)
function geo(W, H, L) {
  const sw = W * .86, vm = W * .12, sh = H - vm * 2, x0 = (W - sw) / 2, y0 = vm, u = sw / 150;
  return { sw, sh, x0, y0, x1: x0 + sw, y1: y0 + sh, u, bx: sw * .018 * L.bul, by: sw * .016 * L.bul, rr: sw * .06 };
}
// 글자: 251차 (앤드류) 잔상 그림자 · CRT 색 번짐 빼고 또렷하게 (반전 화면만 아주 약한 빛 번짐). 자리는 정수 px
function txt(x, P, u, s, X, Y, al = 'left') {
  x.textAlign = al; x.fillStyle = P.ink;
  if (P.kind === 'inv') { x.shadowColor = rgba(P.ink, .5); x.shadowBlur = u * .6 * P.crt; }
  x.fillText(s, Math.round(X), Math.round(Y)); x.shadowBlur = 0;
}
// 바뀌지 않는 두 겹 (바탕 · UI / 주사선 · 비네트 · 유리) — 한 번만 그려 둬요
const LAY = new Map();
function layers(W, H, P, L) {
  const key = [W, H, P.lcd, P.lcd2, P.ink, P.kind, P.crt, L.bul.toFixed(3), L.ic, FGEN].join('|'); if (LAY.has(key)) return LAY.get(key);
  const G = geo(W, H, L), { sw, sh, x0, y0, x1, y1, u, bx, by, rr } = G;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const A = mk(), x = A.getContext('2d');
  x.fillStyle = '#050505'; x.fillRect(0, 0, W, H);
  bulgePath(x, x0 - u * 3, y0 - u * 3, x1 + u * 3, y1 + u * 3, bx, by, rr * 1.3); x.fillStyle = '#0D0D0D'; x.fill();
  x.save(); bulgePath(x, x0, y0, x1, y1, bx, by, rr); x.clip();
  const cy = (y0 + y1) / 2, g = x.createRadialGradient(W / 2, cy - sh * .05, sw * .05, W / 2, cy, Math.max(sw, sh) * .75);
  g.addColorStop(0, P.lcd); g.addColorStop(1, P.lcd2); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (P.kind === 'lit') { const g2 = x.createRadialGradient(W / 2, cy, 0, W / 2, cy, Math.max(sw, sh) * .55); g2.addColorStop(0, 'rgba(255,255,255,.16)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(0, 0, W, H); }
  if (P.kind === 'silver') { const g3 = x.createLinearGradient(x0, y0, x1, y1); g3.addColorStop(0, 'rgba(255,255,255,.22)'); g3.addColorStop(.45, 'rgba(255,255,255,0)'); g3.addColorStop(1, 'rgba(0,0,0,.08)'); x.fillStyle = g3; x.fillRect(0, 0, W, H); }
  const gs = Math.max(2, Math.round(u * .9)); x.fillStyle = P.kind === 'inv' ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.045)';
  for (let X = x0 - bx; X < x1 + bx; X += gs) x.fillRect(Math.round(X), y0 - by * 2, 1, sh + by * 4);
  for (let Y = y0 - by * 2; Y < y1 + by * 2; Y += gs) x.fillRect(x0 - bx * 2, Math.round(Y), sw + bx * 4, 1);
  // 위 상태 줄 (시각은 매번)
  // 251차: 안테나 · 막대 · 알람 · 진동 = 배터리와 같은 높이 (5칸 × 정수 px)
  x.fillStyle = P.ink; const iy = Math.round(y0 + u * 6), pp = Math.max(1, Math.round(u * 1.5)), ax = Math.round(x0 + u * 9);
  icon(x, ICON.ant, ax, iy, pp); icon(x, ICON.sig, ax + 7 * pp, iy, pp);
  if (L.ic === 2) icon(x, ICON.vib, ax + 17 * pp, iy, pp); if (L.ic === 1) icon(x, ICON.alm, ax + 17 * pp, iy - pp, pp);
  icon(x, ICON.bat, Math.round(x1 - u * 9) - 13 * pp, iy, pp);
  // 받은 문자 띠 (반전)
  const hy = Math.round(iy + u * 12), hb = Math.round(u * 11), bl = Math.round(x0 + u * 6); x.fillStyle = P.ink; x.fillRect(bl, hy, Math.round(x1 - u * 6) - bl, hb);
  const fb = snapF(u * 6.6), eu = Math.max(1, Math.round(u)), bb = hy + Math.round((hb + CAP(fb)) / 2);
  x.fillStyle = P.lcd; icon(x, ICON.env, x0 + u * 10, hy + Math.round((hb - 7 * eu) / 2), eu); x.font = `${WT} ${fb}px ${FN}`; x.textBaseline = 'alphabetic';
  x.textAlign = 'left'; x.fillText('받은 문자', Math.round(x0 + u * 23), bb); x.textAlign = 'right'; x.fillText('1/1', Math.round(x1 - u * 10), bb);
  // 아래 점선 + 답장 · 확인 · 닫기
  const ky = Math.round(y1 - u * 6), dp = Math.max(1, Math.round(u * .8)); x.fillStyle = P.ink; for (let X = Math.round(x0 + u * 6); X < x1 - u * 6; X += dp * 4) x.fillRect(X, Math.round(ky - u * 12), dp * 2, dp);
  x.font = `${WT} ${snapF(u * 7)}px ${FN}`; x.textBaseline = 'alphabetic';
  txt(x, P, u, '답장', x0 + u * 9, ky); txt(x, P, u, '확인', W / 2, ky, 'center'); txt(x, P, u, '닫기', x1 - u * 9, ky, 'right');
  x.restore();
  // 위 겹: 주사선 · 비네트 · 유리 반사 (화면 안쪽만)
  const B = mk(), y = B.getContext('2d');
  y.save(); bulgePath(y, x0, y0, x1, y1, bx, by, rr); y.clip();
  if (P.crt > 0) { y.fillStyle = `rgba(0,0,0,${.06 + P.crt * .1})`; const st = Math.max(3, u * 1.4); for (let Y = y0 - by * 2; Y < y1 + by * 2; Y += st) y.fillRect(x0 - bx * 2, Y, sw + bx * 4, Math.max(1, u * .5)); }
  const v = y.createRadialGradient(W / 2, cy, Math.min(sw, sh) * .3, W / 2, cy, Math.max(sw, sh) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.18 + P.crt * .2})`); y.fillStyle = v; y.fillRect(0, 0, W, H);
  const gl = y.createLinearGradient(x0, y0, x0 + sw * .6, y0 + sw * .6); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(.5, 'rgba(255,255,255,0)'); y.fillStyle = gl; y.fillRect(0, 0, W, H);
  y.restore();
  const out = { A, B, G };
  if (LAY.size > 24) LAY.delete(LAY.keys().next().value);
  LAY.set(key, out); return out;
}
// 본문 줄 나누기 · 크기 (캐시)
const LCACHE = new Map();
const SZ = { xs: .72, s: .86, m: 1, l: 1.14, xl: 1.28 };
function lines(x, text, G, size, lhk, top) {
  const key = [text, G.sw | 0, G.sh | 0, size, lhk, top, FGEN].join('|');
  if (LCACHE.has(key)) {   // 안전장치: 지금 글꼴로 다시 재서 줄 폭이 달라졌으면 (글꼴이 늦게 바뀜) 새로 나눠요
    const o = LCACHE.get(key); x.font = `${WT} ${o.fs}px ${FN}`; const mw = G.sw - G.u * 24;
    if (o.L.every((s, i) => { const w = x.measureText(s).width; return w <= mw + 1 && Math.abs(w - o.w[i]) <= 1; })) return o;
    LCACHE.delete(key);
  }
  const { u, sw, sh } = G, maxW = sw - u * 24, maxH = sh - u * 66; let fs = snapD(u * 13 * (SZ[size] || 1)), L, lh;
  for (; ; fs -= PXG) { x.font = `${WT} ${fs}px ${FN}`; L = wrap(x, text, maxW); lh = Math.round(fs * 1.32 * lhk); if (L.length * lh <= maxH || fs <= PXG) break; }
  x.font = `${WT} ${fs}px ${FN}`;
  const r = { L, fs, lh, w: L.map(s => x.measureText(s).width) };
  if (LCACHE.size > 40) LCACHE.delete(LCACHE.keys().next().value);
  LCACHE.set(key, r); return r;
}

// t = 글자가 찍힌 정도 (0..1, null = 다), blink = 커서 · 콜론 보이기
function paint(el, t = null, blink = true) {
  const cv = el.querySelector('.lcc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const t0 = performance.now(), raw = textOf(el.querySelector('.rb.body')?.innerHTML || ''), text = raw || textOf(SAMPLE.html), seed = raw ? c.seed || 1 : SAMPLE.seed;
  const ar = +el.dataset.ar || 1.25, dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(el.clientWidth * dpr), H = Math.round(W * ar);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const P = palOf(raw ? c : { ...c, seed }), L = lookOf(seed), Y = layers(W, H, P, L), G = Y.G, { u, x0, x1, y0, y1 } = G;
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(Y.A, 0, 0);
  x.save(); bulgePath(x, x0, y0, x1, y1, G.bx, G.by, G.rr); x.clip();
  // 지금 시각 (콜론 깜빡)
  const d = new Date(), hh = two(d.getHours()), mm = two(d.getMinutes()), iy = Math.round(y0 + u * 6), pp = Math.max(1, Math.round(u * 1.5));
  x.font = `${WT} ${snapF(u * 7.5)}px ${FN}`; x.textBaseline = 'alphabetic';
  const tw = x.measureText('00:00').width, tx = Math.round(W / 2 - tw / 2), ty = iy + 5 * pp;   // 아이콘 아래 선에 맞춰요
  txt(x, P, u, hh, tx, ty); if (blink) txt(x, P, u, ':', tx + x.measureText(hh).width, ty); txt(x, P, u, mm, tx + x.measureText(hh + ':').width, ty);
  // 본문
  const B = lines(x, text, G, c.size || 'm', LH[c.lh] || 1, L.top), { fs, lh } = B;
  x.font = `${WT} ${fs}px ${FN}`; x.textBaseline = 'alphabetic';
  const hy = Math.round(iy + u * 12), hb = Math.round(u * 11), ky = Math.round(y1 - u * 6), cap = CAP(fs);
  const top = Math.round(L.top ? hy + hb + u * 8 : (hy + hb + ky - u * 12) / 2 - B.L.length * lh / 2) + cap, X = Math.round(x0 + u * 12);   // top = 첫 줄 바닥선
  const total = B.L.reduce((a, s) => a + [...s].length + 1, 0), show = t == null ? 1e9 : Math.round(total * t);
  let n = 0, cur = null;
  B.L.forEach((ln, i) => {
    const ch = [...ln], vis = ch.slice(0, Math.max(0, show - n)).join(''), Yl = top + i * lh; n += ch.length + 1;
    if (vis) txt(x, P, u, vis, X, Yl);
    if (!cur && vis.length < ch.length) cur = [X + x.measureText(vis).width, Yl];
    else if (!cur && i === B.L.length - 1) cur = [X + B.w[i] + fs * .15, Yl];
  });
  if (cur && blink) { const k = fs / PXG; x.fillStyle = P.ink; x.fillRect(Math.round(cur[0]), cur[1] - cap, k, cap + k); }
  x.restore();
  x.drawImage(Y.B, 0, 0);
  el._mk = hh + mm; el._n = total; el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) = 글자 찍기(초당 14자, 1~5초) → 4초 깜빡이며 멈춤 → 다시. 재생 방식 '한 번' = 다 찍고 멈춰요
// 다른 카드는 1초마다 시각만 확인해서 분이 바뀌면 다시 그려요
const CPS = 14, HOLD = 4;
const typeS = el => Math.max(1, Math.min(5, (el._n || 20) / CPS));
const LIVE = new Set(); let raf = 0, lastT = 0, slowT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  const fast = now - lastT >= 32, slow = now - slowT >= 1000;
  if (fast) lastT = now; if (slow) slowT = now;
  for (const el of LIVE) {
    if (!el.isConnected) { LIVE.delete(el); continue; }
    const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
    if (!on) {
      if (el._t0) { el._t0 = 0; paint(el); }
      else if (slow) { const d = new Date(); if (el._mk !== two(d.getHours()) + two(d.getMinutes())) paint(el); }
      continue;
    }
    if (!fast) continue;
    if (!el._t0) el._t0 = now;
    const ts = typeS(el), sec = (now - el._t0) / 1000, lp = ts + HOLD, once = !!el.dataset.mp;
    const s = once ? Math.min(sec, ts) : sec % lp, bl = Math.floor(now / 500) % 2 === 0;
    paint(el, s < ts ? s / ts : null, s < ts ? true : bl);
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function lcd(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd clcd' + (edit ? ' edit' : '');
  const P = palOf(c); el.style.setProperty('--bg', P.lcd); el.style.setProperty('--ink', P.ink); el.classList.toggle('dk', lumOf(P.lcd) < .3);
  const html = soft(htmlOf(c), edit), empty = !textOf(html);
  el.dataset.seed = c.seed || 1;
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="lcw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="lcc"></canvas></div>`;
  el.classList.toggle('empty', empty);
  el._c = c;
  return el;
}
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  fontsFor(textOf(el.querySelector('.rb.body')?.innerHTML || '') || textOf(SAMPLE.html), el);
  el._t0 = 0; paint(el); watch(el);
}
function place(root) {
  const el = root.closest('.cd.clcd'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.lcw')?.classList.remove('smp'); paint(el); fontsFor(textOf(el.querySelector('.rb.body')?.innerHTML || ''), el); }
  return false;
}
export const _bench = (el, n = 30) => { const a = performance.now(); for (let i = 0; i < n; i++) paint(el, (i % 10) / 10); return (performance.now() - a) / n; };

export default {
  id: 'lcd', name: '레트로 액정', info: '글 · 사진 없음 · 지금 시각이 뜨는 옛 휴대폰 화면', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: false, al: false },
  combos: COMBOS,
  sample: SAMPLE,
  datePos: 'none',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'l', v: 'm' }, datePos: 'none' }),
  render: (c, o) => { const el = lcd(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).lcd,
};
