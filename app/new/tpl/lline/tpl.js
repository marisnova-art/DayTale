// 템플릿 틀: 라인 레터 (디자인, 12-03 172차). 앤드류 레퍼런스(가는 선을 따라 글자가 붙은 포스터)의 느낌만.
// 핵심 = 선이 정해진 길 없이 카드 안을 랜덤하게 돌아다녀요. 머리가 지나간 자리가 선이 되고, 글자는 머리 바로 뒤에 붙어 기차처럼 따라가요. 꼬리는 흐려지며 사라져요.
// 선 성격 4 (셔플): 곡선 · 각진 꺾임 · 섞임 · 잦은 꼬임. 두꺼운 테두리 + 판, 선과 글자는 한 색. 색 = 이 틀만의 20가지 (테두리 · 글자 · 판). 얇은 고딕 한 가지.
// 멈춘 그림 · 저장 = 글자가 덜 겹치는 순간을 골라요. 모션 (피드 가운데 카드 · 꾸미기) = 선이 계속 돌아다녀요 (JS, 초당 30번)
import { rng, esc, soft, htmlOf, dateChip, weekday, dateOn, placeOn, infoPos, signOf, grpSign, dhOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '바람이 좋아서 멀리 돌아왔다', seed: 7, pal: 0 };
export const PAL = [   // [이름, 테두리, 선·글자, 판]
  ['오렌지 · 코발트', '#FF6A1A', '#1F3FD0', '#F7F5EF'], ['코발트 · 오렌지', '#1F3FD0', '#FF5A14', '#F7F5EF'], ['레드 · 블랙', '#E5321B', '#111111', '#F4F0E6'], ['블랙 · 레드', '#111111', '#E5321B', '#F4F0E6'],
  ['옐로 · 코발트', '#F6C200', '#1740D0', '#FFFDF6'], ['라임 · 블랙', '#C8F03C', '#111111', '#FAFAF5'], ['핑크 · 레드', '#FF9FBB', '#E5321B', '#FFF4F6'], ['그린 · 오렌지', '#0E7A45', '#FF5A14', '#F4EEDC'],
  ['네이비 · 라임', '#14204A', '#C8F03C', '#14204A'], ['블랙 · 화이트', '#111111', '#F4F0E6', '#1C1C1C'], ['코발트 · 화이트', '#1740D0', '#FFFFFF', '#1740D0'], ['레드 · 크림', '#E5321B', '#F6EEDD', '#E5321B'],
  ['라일락 · 코발트', '#C9B6F2', '#1740D0', '#F8F5FF'], ['민트 · 레드', '#7FD9B8', '#E5321B', '#F5FCF8'], ['스카이 · 네이비', '#8CC6F2', '#14204A', '#F4FAFF'], ['버건디 · 핑크', '#6E1423', '#FFC2D1', '#6E1423'],
  ['초콜릿 · 오렌지', '#3A2418', '#FF6A1A', '#F3E3C8'], ['그레이 · 코발트', '#BDBDB8', '#1740D0', '#F2F2EF'], ['마젠타 · 블랙', '#D4147A', '#111111', '#FFF2F8'], ['틸 · 옐로', '#0E6B6B', '#F6C200', '#0E6B6B'],
];
export const STYLES = ['곡선', '각진 꺾임', '섞임', '잦은 꼬임'];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return { i: p, fr: PAL[p][1], ink: PAL[p][2], pn: PAL[p][3] };
  if (isHex(p)) {   // 직접 색 = 테두리. 판은 크림, 선은 테두리 색 (너무 옅으면 검정)
    const fr = p.toUpperCase(), pn = '#F7F5EF';
    return { i: -1, fr, pn, ink: contrast(pn, fr) >= 3 ? fr : '#141414' };
  }
  const i = Math.floor(rng(((c?.seed || 1) ^ 0x3b9ac9ff) >>> 0)() * PAL.length);
  return { i, fr: PAL[i][1], ink: PAL[i][2], pn: PAL[i][3], auto: true };
}
export const styleOf = seed => Math.floor(rng(((seed || 1) ^ 2201) >>> 0)() * STYLES.length);
const FONT = "'Pretendard Variable', 'Pretendard', sans-serif", WT = 330, BD = 5.5;   // BD = 테두리 (cqw)
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };

// 머리 한 마리 (판 안 0..1, 판 폭 기준 같은 속도). 같은 씨앗이면 늘 같은 길
const V = .006, SPS = 50;   // 한 걸음 = 판 폭의 0.6%, 초당 50걸음
function head(seed, style, asp) {
  const r = rng(((seed || 1) * 7 + 3) >>> 0), S = { x: .3 + r() * .4, y: .3 + r() * .4, h: r() * 6.28, w: 0, wt: 0, mode: 0, left: 0, loop: 0, n: 0 };
  const pts = [[S.x, S.y]];
  const pick = () => {
    const st = style === 2 ? (r() < .5 ? 0 : 1) : style;
    if (style === 3 && r() < .45) { S.mode = 2; S.loop = (r() < .5 ? 1 : -1) * (.024 + r() * .016); S.left = Math.floor(6.28 / Math.abs(S.loop) * (.8 + r() * .45)); return; }
    if (st === 1) { S.mode = 1; S.h += (r() < .5 ? 1 : -1) * (.5 + r() * 1.2); S.left = 24 + Math.floor(r() * 44); return; }
    S.mode = 0; S.wt = (r() - .5) * .072; S.left = 30 + Math.floor(r() * 60);
  };
  pick();
  const step = () => {
    if (S.left-- <= 0) pick();
    if (S.mode === 0) { S.w += (S.wt - S.w) * .08; S.h += S.w; } else if (S.mode === 2) S.h += S.loop;
    const m = .17, yy = S.y, out = Math.max(m - S.x, S.x - 1 + m, m - yy, yy - 1 + m);   // 가장자리 가까우면 안쪽으로
    if (out > 0) {
      const want = Math.atan2(.5 - yy, .5 - S.x) + (r() - .5) * .8, d = Math.atan2(Math.sin(want - S.h), Math.cos(want - S.h));
      if (Math.cos(want - S.h) < .2) { if (S.mode === 1) { S.h += Math.sign(d) * Math.min(Math.abs(d), 1.75); S.left = 24 + Math.floor(r() * 30); } else S.h += d * Math.min(.06, out * 1.2); }
    }
    S.x += Math.cos(S.h) * V; S.y += Math.sin(S.h) * V * asp; S.n++; pts.push([S.x, S.y]);
    if (pts.length > 1600) pts.splice(0, 400);
  };
  return { step, pts, S };
}
let mcx = null;
// 글자 폭 (판 폭 1000 기준)
function metrics(text, fs, gap) {
  mcx ||= document.createElement('canvas').getContext('2d'); mcx.font = `${WT} ${fs}px ${FONT}`;
  const chs = [...text].slice(0, 60), wd = chs.map(ch => mcx.measureText(ch).width + fs * .04 * gap);
  return { chs, wd, tl: wd.reduce((a, b) => a + b, 0) };
}
// 지금 선 위 글자 자리 (판 1000 × ph). 머리부터 뒤로 걸어요
function lay(pts, ph, M, fs, lead, len, cb, line) {
  const n = pts.length; let s = 0, k = n - 1, ci = 0, need = lead + M.wd[0] / 2;
  const P = i => [pts[i][0] * 1000, pts[i][1] * ph];
  let a = P(k), out = [];
  const mid = [];   // 글자 가운데까지의 거리 목록
  { let acc = lead; M.wd.forEach(w => { mid.push(acc + w / 2); acc += w; }); }
  const at = [];   // [x, y] at each mid and each edge
  const targets = []; M.wd.forEach((w, i) => targets.push(mid[i] - w / 2, mid[i], mid[i] + w / 2));
  let ti = 0;
  if (line) line(a, 0);
  while (k > 0 && s <= len) {
    const b = P(k - 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (ti < targets.length && targets[ti] <= s + d) { const f = d ? (targets[ti] - s) / d : 0; at.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); ti++; }
    s += d; a = b; k--;
    if (line) line(a, s);
  }
  for (let i = 0; i < M.chs.length; i++) {
    const p0 = at[i * 3], p = at[i * 3 + 1], p1 = at[i * 3 + 2]; if (!p1) break;
    out.push([M.chs[i], p[0], p[1], Math.atan2(p0[1] - p1[1], p0[0] - p1[0]), mid[i], M.wd[i]]);
  }
  return out;
}
// 겹침 점수 (글자 가운데끼리 너무 가까우면)
function crowd(L, fs) { let v = 0; const lim = fs * 1.05; for (let i = 0; i < L.length; i++) for (let j = i + 2; j < L.length; j++) { const d = Math.hypot(L[i][1] - L[j][1], L[i][2] - L[j][2]); if (d < lim) v += 1 - d / lim; } return v; }

// 글자 위를 다른 데 선이 지나가면
function cross(L, LP, fs) { let v = 0; const lim = fs * .6; for (const l of L) for (const q of LP) { if (Math.abs(q[2] - l[4]) < fs * 1.6) continue; const d = Math.hypot(q[0] - l[1], q[1] - l[2]); if (d < lim) v += .35 * (1 - d / lim); } return v; }
// 카드 모양 (판 폭 1000): 판 비율 · 글자 크기 · 선 길이 · 머리가 다니는 곳
function geo(c, el, text) {
  const ar = +el.dataset.ar || 1.25, dp = el.dataset.dp || 'none', pw = 100 - 2 * BD, phc = ar * 100 - 2 * BD;   // cqw
  const ph = 1000 * phc / pw;
  const base = { xs: 46, s: 54, m: 62, l: 72, xl: 82 }[c.size] || 62, n = [...text].length;
  const fs = base * Math.max(.62, Math.min(1, Math.sqrt(26 / Math.max(1, n)))), gap = LH[c.lh] || 1;
  return { ar, dp, ph, fs, gap, style: styleOf(c.seed), asp: 1000 / ph };
}
const CACHE = new Map();
// 멈춘 그림: 600~2000걸음 중 글자가 가장 덜 겹치는 순간
function restOf(text, seed, G, M, len) {
  const key = [text, seed, G.ph | 0, G.fs, G.gap, G.style, fontOk()].join('|'); if (CACHE.has(key)) return CACHE.get(key);
  const H = head(seed, G.style, G.asp); let best = 600, bv = 1e9;
  for (let n = 1; n <= 2000; n++) {
    H.step();
    if (n >= 600 && n % 20 === 0) { const LP = [], L = lay(H.pts, G.ph, M, G.fs, G.fs * 1.1, len, null, (q, d) => { if (!LP.length || d - LP[LP.length - 1][2] > G.fs * .3) LP.push([q[0], q[1], d]); }); const hx = H.S.x, hy = H.S.y, edge = (hx < .2 || hx > .8 || hy < .2 || hy > .8) ? .4 : 0, v = crowd(L, G.fs) + cross(L, LP, G.fs) + edge + (L.length < M.chs.length ? 5 : 0); if (v < bv - .05) { bv = v; best = n; } }
  }
  if (CACHE.size > 60) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, best); return best;
}

// 그리기. el._sim = 지금 머리 (모션 중엔 계속 걸어요)
function paint(el, steps) {
  const t0 = performance.now(), cv = el.querySelector('.llc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const t = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), text = t || plainOf(SAMPLE.html), seed = t ? c.seed || 1 : SAMPLE.seed;
  const G = geo({ ...c, seed }, el, text), M = metrics(text, G.fs, G.gap), len = Math.max(M.tl * 1.5, 3000) + G.fs * 1.1;
  const key = [text, seed, G.ph | 0, G.fs, G.gap, G.style, c.pal].join('|');
  if (steps == null) {   // 멈춘 그림
    const rest = restOf(text, seed, G, M, len); const H = head(seed, G.style, G.asp); for (let i = 0; i < rest; i++) H.step();
    el._sim = { H, key, rest };
  } else if (!el._sim || el._sim.key !== key) return paint(el);
  else { const H = el._sim.H, want = el._sim.rest + steps; let k = 0; while (H.S.n < want && k++ < 400) H.step(); }
  const H = el._sim.H, cw = el.clientWidth * (1 - 2 * BD / 100), dpr = Math.min(2, window.devicePixelRatio || 1), Wp = Math.round(cw * dpr), Hp = Math.round(cw * dpr * G.ph / 1000);
  if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
  const x = cv.getContext('2d'), s = Wp / 1000, P = palOf(c);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, Wp, Hp); x.setTransform(s, 0, 0, s, 0, 0);
  x.strokeStyle = P.ink; x.fillStyle = P.ink; x.lineWidth = Math.max(1.1 / s, 2.7); x.lineCap = 'round'; x.lineJoin = 'round';
  // 선: 꼬리로 갈수록 흐려져요 (16 토막)
  const B = 16; let band = -1, last = null;
  const L = lay(H.pts, G.ph, M, G.fs, G.fs * 1.1, len, null, (p, d) => {
    const b = Math.min(B - 1, Math.floor(d / len * B));
    if (b !== band) { if (band >= 0) x.stroke(); band = b; x.globalAlpha = Math.min(1, (1 - b / B) * 2.1); x.beginPath(); if (last) x.moveTo(last[0], last[1]); else x.moveTo(p[0], p[1]); }
    x.lineTo(p[0], p[1]); last = p;
  });
  if (band >= 0) x.stroke();
  x.font = `${WT} ${G.fs}px ${FONT}`; x.textBaseline = 'alphabetic';
  for (const [ch, X, Y, an, d, w] of L) {
    if (ch === ' ') continue;
    x.globalAlpha = Math.min(1, (1 - d / len) * 1.7 + .3);
    x.save(); x.translate(X, Y); x.rotate(an + Math.PI); x.fillText(ch, -w / 2, -G.fs * .2); x.restore();
  }
  x.globalAlpha = 1; const hp = H.pts[H.pts.length - 1]; x.beginPath(); x.arc(hp[0] * 1000, hp[1] * G.ph, 5.5, 0, 6.29); x.fill();
  el._pk = key; el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만 걸어요. 재생 방식 '한 번' = 그 시간만큼 걷고 멈춰요
const LIVE = new Set(); let raf = 0, lastT = 0;
const MPD_S = 10;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._t0 = 0; paint(el); } continue; }
      if (!el._t0) el._t0 = now;
      let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
      paint(el, Math.floor(sec * SPS));
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function lline(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd clnl' + (edit ? ' edit' : '');
  const P = palOf(c), s = el.style;
  s.setProperty('--fr', P.fr); s.setProperty('--pn', P.pn); s.setProperty('--ink', P.ink); el.classList.toggle('dk', lumOf(P.pn) < .3);
  const html = soft(htmlOf(c), edit), empty = !plainOf(html);
  const foot = [dateOn(c) ? `${dateChip(c.date).split(' ')[0]} ${weekday(c.date)}` : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).map(esc).join(' · ');
  const sg = signOf(c), fz = { xs: 3.2, s: 3.5, m: 3.7, l: 4.2, xl: 4.6 }[c.size] || 3.7;
  el.dataset.dp = foot ? infoPos(c) : 'none'; el.dataset.seed = c.seed || 1;
  el.classList.toggle('hsg', !!sg);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="llw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="llc"></canvas></div>
    <div class="foot" style="font-size:${fz}cqw;justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[dhOf(c)]}"><span>${foot}</span></div>${sg ? `<div class="sgn" data-h="${sg}" style="font-size:${fz}cqw">${esc(c.signTxt)}</div>` : ''}`;
  el.classList.toggle('empty', empty);
  el._c = c;
  return el;
}
const fontOk = () => { try { return document.fonts.check(`${WT} 40px 'Pretendard Variable'`); } catch { return true; } };
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  if (!fontOk()) document.fonts.load(`${WT} 40px 'Pretendard Variable'`).then(() => { el._sim = null; paint(el); });
  el._t0 = 0; paint(el); watch(el);
}
function place(root) {
  const el = root.closest('.cd.clnl'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.llw')?.classList.remove('smp'); el._sim = null; paint(el); }
  return false;
}

export default {
  id: 'lline', name: '라인 레터', info: '글 · 사진 없음 · 셔플마다 새 길', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: true, al: false },
  combos: PAL,
  sample: SAMPLE,
  datePos: 'bottom',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'c', v: 'm' }, datePos: 'bottom' }),
  render: (c, o) => { const el = lline(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).fr,
};
