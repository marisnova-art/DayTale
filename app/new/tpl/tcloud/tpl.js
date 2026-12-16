// 템플릿 틀: 타이핑 클라우드 (디자인, 12-16 237차). 앤드류 레퍼런스(단어마다 둥근 라벨이 깔리고 위아래 라벨이 붙어 구름 덩어리가 되는 글 아트)의 느낌만, 식과 코드는 새로 작성.
// 핵심 (앤드류 12-16): 단어 박스가 서로 '연결'되는 것. 줄 높이보다 박스가 조금 커서 위아래 줄 박스가 겹치면 하나로 붙고, 붙은 덩어리의 바깥 · 안쪽 모서리가 모두 둥글어요
// 글자 = 바탕색 (덩어리에서 뚫린 듯). 반전 = 단어 대신 빈칸이 덩어리. 글꼴이 핵심이라 이 템플릿만 폰트 탭을 켜요 (고른 글꼴은 셔플해도 그대로, 안 고르면 셔플마다 어울리는 8가지 중 하나)
// 셔플 = 색 조합(20) · 글꼴 · 빈칸 폭 · 둥근 정도 · 글자 크기 느낌 · 반전(25%). 모션 = 글을 치듯 단어가 하나씩 나타나며 구름이 자라요. 재생 방식 = 반복 · 한 번 후 멈춤
import { rng, soft, htmlOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex } from '../../js/combo.js';
import { fontOf } from '../../js/fonts.js';

const SAMPLE = { html: '오늘은 바람이 좋았다 커피 한 잔을 들고 천천히 걸었다 구름이 낮게 떠 있었다', seed: 7 };
// 색 조합 20 [이름, 바탕(= 글자), 구름]
export const PAL = [
  ['벽돌 핑크', '#a02e1c', '#ff86e8'], ['라임 핑크', '#d3f87e', '#f7c9ef'], ['코발트', '#1236ff', '#ffffff'], ['올리브 라벤더', '#5e6b4c', '#c9c2f2'], ['밤 민트', '#101014', '#bff0c8'],
  ['자두', '#5b1f4f', '#c38bff'], ['하늘 크림', '#7cc3f0', '#fff6d8'], ['토마토 레몬', '#ff4a2e', '#fff27a'], ['숲 복숭아', '#1f4b33', '#ffc3a8'], ['먹 흰색', '#16161a', '#f4f2ec'],
  ['라벤더 퍼플', '#cbb8ff', '#5a2fd1'], ['코랄 네이비', '#ff8a70', '#1d2b5e'], ['민트 초록', '#b8f0d8', '#127a4a'], ['베이지 갈색', '#efe2c8', '#6b3f22'], ['핑크 빨강', '#ffd0dc', '#e2232f'],
  ['노랑 파랑', '#ffd83a', '#1a46d8'], ['회색 형광', '#3a3c42', '#e8ff5a'], ['체리 크림', '#c8102e', '#ffe9d6'], ['청록 주황', '#0f6a73', '#ffb24a'], ['보라 하늘', '#3b2a8f', '#a8e4ff']];
const COMBOS = PAL.map(p => [p[0], `linear-gradient(135deg, ${p[1]} 0 50%, ${p[2]} 50%)`]);
// 셔플 글꼴 8 (모두 OFL, 우리 서버) [id, 굵기]
const FSET = [['sans', 800], ['dohyeon', 400], ['jua', 400], ['blackhan', 400], ['hahmlet', 700], ['songmyung', 400], ['bagel', 400], ['gugi', 400]];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return PAL[p];
  if (isHex(p)) { const a = p.toUpperCase(); return ['직접 색', contrast(a, '#111111') >= 3 ? '#111111' : '#FFFFFF', a]; }   // 직접 색 = 구름
  return PAL[Math.floor(rng(((c?.seed || 1) ^ 0x3c19a7) >>> 0)() * PAL.length)];
}
const fontPick = c => { if (c?.font) { const f = fontOf(c.font); return [`'${f.fam}', ${f.gen}`, f.id === 'sans' ? 800 : 400, f.k || 1]; } const r = rng(((c?.seed || 1) ^ 0x51f00d) >>> 0); r(); const [id, w] = FSET[Math.floor(r() * FSET.length)], f = fontOf(id); return [`'${f.fam}', ${f.gen}`, w, f.k || 1]; };
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };

// 모양 값 (셔플): 빈칸 폭(글자 크기 배수) · 둥근 정도 · 좌우 여백 · 위아래 여백(줄 높이보다 커서 위아래가 붙어요) · 채울 높이 · 반전
function styleOf(c) {
  const r = rng(((c?.seed || 1) * 2654435761 + 7) >>> 0); r(); r();
  const kind = r(), inv = kind < .45 && r() < .45;   // 반전은 넓은 빈칸일 때만 (빈칸이 덩어리가 돼요)
  return {
    wide: kind < .45, sw: r(),   // 넓은 빈칸 (레퍼런스 랜덤 1: 단어 사이가 뚫려요) · 좁은 빈칸 (랜덤 3: 한 줄이 한 덩어리)
    rad: .22 + r() * .38, ph: .18 + r() * .2, pv: .08 + r() * .1,
    fill: .5 + r() * .3, ind: r() < .5 ? 0 : .5 + r() * 2.5, inv,
  };
}
// 줄 나누기: 단어 + 빈칸을 폭에 맞게 흘려요 (레퍼런스처럼 줄 끝에 안 들어가면 다음 줄 앞으로)
// 빈칸: 넓으면 박스 사이가 또렷이 뚫리고(가는 틈 없이 최소 .5), 좁으면 박스가 겹쳐 한 줄이 한 덩어리 (글자 사이만 띄워요)
const spOf = (st, fs) => st.wide ? fs * (st.ph * 2 + .45 + st.sw * 1.1) : fs * (.28 + st.sw * .12);
function layout(words, x, fs, st, W, M) {
  const sp = spOf(st, fs), ph = fs * st.ph, lead = fs * 1.2, L = [];
  let cx = M + ph + fs * st.ind * .5, cy = 0, line = [];
  const flush = () => { L.push(line); line = []; cy += lead; cx = M + ph; };
  words.forEach(w => {
    const ww = x.measureText(w).width;
    if (line.length && cx + ww + ph > W - M) flush();
    line.push({ w, x: cx, y: cy, ww }); cx += ww + sp;
  });
  if (line.length) flush();
  return { L, lead, h: cy };
}
// 장면 (기준 폭 1080): 글자 크기를 정해서 덩어리가 카드의 fill 높이쯤 채우게
function sceneOf(c, el, words) {
  const ar = +el.dataset.ar || 1.25, W = 1080, H = W * ar, st = styleOf(c), P = palOf(c), [fam, wt, fk] = fontPick(c), M = W * .07;
  const sk = { xs: .8, s: .9, m: 1, l: 1.1, xl: 1.2 }[c.size] || 1, lhk = LH[c.lh] || 1;
  const x = document.createElement('canvas').getContext('2d');
  const at = fs => { x.font = `${wt} ${fs}px ${fam}`; return layout(words, x, fs, st, W, M); };
  let lo = W * .025, hi = W * .16, best = at(lo), fs = lo;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, o = at(m); if (o.h * lhk <= H * st.fill && o.h <= H - M * 2) { lo = m; best = o; fs = m; } else hi = m; }
  fs *= sk; best = at(fs); x.font = `${wt} ${fs}px ${fam}`;
  const lead = best.lead * lhk, top = M + Math.max(0, (H - M * 2 - best.L.length * lead) * (c.align?.v === 'b' ? 1 : c.align?.v === 't' ? 0 : .5));
  const asc = fs * .5 * fk, ph = fs * st.ph, pv = Math.max(fs * st.pv, (lead - fs * 1.0) / 2 + fs * .04);   // pv: 위아래 박스가 꼭 겹치게 (연결)
  const items = [];
  best.L.forEach((ln, li) => ln.forEach(o => items.push({ w: o.w, x: o.x, y: top + li * lead, ww: o.ww, li })));
  // 연결 (앤드류 12-16 핵심): 위아래 줄 어느 박스와도 겹치지 않는 단어는 같은 줄 앞 단어까지 박스를 늘려 붙여요 (떨어진 섬이 없게)
  const ext = o => [o.bx ?? o.x - ph, o.x + o.ww + ph];
  if (!st.inv) for (let pass = 0; pass < 2; pass++) items.forEach((o, i) => {
    const [a, b] = ext(o), hit = items.some(q => Math.abs(q.li - o.li) === 1 && (([c, d]) => c < b - fs * .3 && d > a + fs * .3)(ext(q)));
    if (hit) return;
    const prev = items[i - 1], next = items[i + 1];
    if (prev && prev.li === o.li) o.bx = prev.x + prev.ww; else if (next && next.li === o.li) next.bx = o.x + o.ww;
  });
  // 반전: 단어 사이 빈칸 + 줄 끝 남는 자리를 박스로 (단어와 박스 사이는 ph 만큼 띄워요)
  const boxes = st.inv ? best.L.flatMap((ln, li) => { const y = top + li * lead, out = []; if (ln[0] && ln[0].x - M > fs * .6) out.push([M - ph, y, ln[0].x - ph - (M - ph)]); ln.forEach((o, j) => { const n = ln[j + 1], a = o.x + o.ww + ph, b = n ? n.x - ph : W - M + ph; if (b - a > fs * .15) out.push([a, y, b - a]); }); return out; }) : items.map(o => [o.x, o.y, o.ww]);
  return { W, H, P, fam, wt, fs, lead, asc, ph, pv, rad: fs * st.rad, inv: st.inv, items, boxes, n: items.length,
    key: JSON.stringify([words, c.seed, c.pal, c.font, c.size, c.lh, c.align?.v, ar]) };
}
// 직사각형들의 합집합 → 외곽선(구멍 포함) → 모든 모서리(바깥 · 안쪽)를 둥글게
function unionPath(x, R, rad, k) {
  if (!R.length) return;
  const xs = [...new Set(R.flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b), ys = [...new Set(R.flatMap(r => [r[1], r[3]]))].sort((a, b) => a - b);
  const nx = xs.length - 1, ny = ys.length - 1, cov = new Uint8Array(nx * ny), ix = v => xs.indexOf(v), iy = v => ys.indexOf(v);
  R.forEach(r => { const x0 = ix(r[0]), x1 = ix(r[2]), y0 = iy(r[1]), y1 = iy(r[3]); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) cov[j * nx + i] = 1; });
  const on = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && cov[j * nx + i];
  const E = new Map(), add = (a, b) => { const k0 = a.join(','); (E.get(k0) || E.set(k0, []).get(k0)).push(b); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (on(i, j)) {   // 시계 방향 가장자리
    if (!on(i, j - 1)) add([i, j], [i + 1, j]); if (!on(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!on(i, j + 1)) add([i + 1, j + 1], [i, j + 1]); if (!on(i - 1, j)) add([i, j + 1], [i, j]);
  }
  x.beginPath();
  while (E.size) {
    const [k0, l0] = E.entries().next().value, s = k0.split(',').map(Number); let cur = s, prevDir = null; const pts = [];
    for (let g = 0; g < 100000; g++) {
      const k1 = cur.join(','), l = E.get(k1); if (!l || !l.length) break;
      let pick = 0; if (l.length > 1 && prevDir) { const turn = l.findIndex(n => { const d = [n[0] - cur[0], n[1] - cur[1]]; return d[0] * prevDir[1] - d[1] * prevDir[0] < 0; }); pick = turn >= 0 ? turn : 0; }   // 꼭짓점이 만나는 곳은 오른쪽으로 꺾어요 (구멍이 따로 남게)
      const nx2 = l.splice(pick, 1)[0]; if (!l.length) E.delete(k1);
      const d = [Math.sign(nx2[0] - cur[0]), Math.sign(nx2[1] - cur[1])];
      if (!prevDir || d[0] !== prevDir[0] || d[1] !== prevDir[1]) pts.push(cur);
      prevDir = d; cur = nx2; if (cur[0] === s[0] && cur[1] === s[1]) break;
    }
    void l0;
    if (pts.length < 3) continue;
    const P = pts.map(p => [xs[p[0]] * k, ys[p[1]] * k]), n = P.length;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0 = mid(P[n - 1], P[0]);
    x.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], z = P[(i + n - 1) % n];
      const rr = Math.min(rad * k, Math.hypot(a[0] - z[0], a[1] - z[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
      x.arcTo(a[0], a[1], b[0], b[1], rr);
    }
    x.closePath();
  }
}
// 그리기. t = 0..1 (1 = 다 쓴 정지 화면): 단어가 차례로 나타나요. 새 단어는 박스가 옆으로 자라며 글자가 하나씩
function paint(el, t = 1) {
  const cv = el.querySelector('.tcc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const words = wordsOf(el);
  const key = JSON.stringify([words, c.seed, c.pal, c.font, c.size, c.lh, c.align?.v, +el.dataset.ar || 1.25]);
  if (!el._sc || el._sc.key !== key) el._sc = sceneOf(c, el, words);
  const S = el._sc, dpr = Math.min(2, window.devicePixelRatio || 1), Wp = Math.round(el.clientWidth * dpr), Hp = Math.round(Wp * S.H / S.W);
  if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
  const k = Wp / S.W, x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = S.P[1]; x.fillRect(0, 0, Wp, Hp);
  const T = Math.max(0, Math.min(1, t)) * S.n, full = Math.floor(T), part = T - full;
  // 박스 (반전이면 빈칸 박스는 늘 다 보이고, 글자만 차례로)
  const R = [];
  if (S.inv) S.boxes.forEach(b => R.push([b[0], b[1] - S.asc - S.pv, b[0] + b[2], b[1] + S.asc + S.pv]));
  else S.items.forEach((o, i) => { if (i > full || (i === full && part <= 0)) return; const g = i < full ? 1 : Math.min(1, part * 1.6); const x0 = o.bx ?? o.x - S.ph; R.push([x0, o.y - S.asc - S.pv, x0 + (o.x + o.ww + S.ph - x0) * g, o.y + S.asc + S.pv]); });
  const rr = R.map(r => r.map(v => Math.round(v * 2) / 2));
  x.fillStyle = S.P[2]; unionPath(x, rr, S.rad, k); x.fill('nonzero');
  // 글자 (바탕색 · 반전이면 구름색)
  x.setTransform(k, 0, 0, k, 0, 0); x.font = `${S.wt} ${S.fs}px ${S.fam}`; x.textBaseline = 'middle'; x.fillStyle = S.inv ? S.P[2] : S.P[1];
  S.items.forEach((o, i) => { if (i > full) return; let s = o.w; if (i === full) { if (part <= 0) return; s = [...o.w].slice(0, Math.ceil([...o.w].length * Math.min(1, part * 1.3))).join(''); } x.fillText(s, o.x, o.y + S.fs * .04); });
}
const wordsOf = el => {
  const c = el._c, b = c.nOn !== false ? plainOf(el.querySelector('.rb.body')?.innerHTML || '') : '';
  const t = b || plainOf(SAMPLE.html), w = t.split(/\s+/).filter(Boolean);
  if (w.length > 40) { w.length = 40; w[39] += '…'; }
  return w;
};

// 모션: 피드 가운데 카드 · 꾸미기 (.play)만, 초당 30번. 반복 = 쓰기 + 쉬기, 한 번 후 멈춤 = 다 쓰고 그대로
const REST = 2.4, growOf = el => Math.min(4.2, Math.max(1.8, (el._sc?.n || 10) * .2));
// 232-1차 규칙: 모션 자리에서는 빈 바탕에서 시작, 한 번 다 쓴 장면(DEV)은 다시 가운데로 와도 다 쓴 상태부터
const DEV = new Set();
const keyOf = el => { const c = el._c; return JSON.stringify([wordsOf(el), c.seed, c.pal, c.font, c.size, c.lh, +el.dataset.ar || 1.25]); };
const onAir = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      if (!onAir(el)) { if (el._t0) { el._t0 = 0; paint(el, 1); } continue; }
      const k = keyOf(el), G = growOf(el);
      if (!el._t0 || el._k !== k) { el._k = k; el._t0 = DEV.has(k) ? now - G * 1000 : now; }
      const sec = (now - el._t0) / 1000;
      if (sec >= G) { DEV.add(k); if (DEV.size > 300) DEV.delete(DEV.values().next().value); }
      if (el.dataset.mp) { if (sec > G) { if (el._held) continue; el._held = 1; paint(el, 1); continue; } el._held = 0; paint(el, sec / G); continue; }
      const q = sec % (G + REST); paint(el, q < G ? q / G : 1);
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function tcloud(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd ctcl' + (edit ? ' edit' : '');
  el.style.setProperty('--bg', palOf(c)[1]);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${soft(htmlOf(c), edit)}</div><canvas class="tcc" aria-hidden="true"></canvas>`;
  el._c = c;
  return el;
}
const famLoad = c => { const [fam, wt] = fontPick(c), q = `${wt} 40px ${fam}`; try { return document.fonts.check(q, '가A') ? null : document.fonts.load(q, '가나다라마바사A'); } catch { return null; } };
const start = el => onAir(el) && !DEV.has(keyOf(el)) ? 0 : 1;
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  el.style.setProperty('--bg', palOf(el._c)[1]);
  const ld = famLoad(el._c); if (ld) ld.then(() => { el._sc = null; paint(el, start(el)); });
  el._t0 = 0; el._sc = null; paint(el, start(el)); watch(el);
}
function place(root) { const el = root.closest('.cd.ctcl'); if (el?._c && el.clientWidth) { el._sc = null; paint(el, start(el)); } return false; }

export const _paint = paint;
export const _bench = (el, n = 30) => { const a = performance.now(); for (let i = 1; i <= n; i++) paint(el, i / n); return (performance.now() - a) / n; };
export default {
  id: 'tcloud', name: '타이핑 클라우드', info: '글 · 사진 없음 · 셔플마다 새 구름 모양 · 색 · 글꼴', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: true, bg: 'combo', dp: false, al: false },
  fontOn: true,   // 237차: 디자인이지만 폰트 탭을 켜요 (글꼴이 핵심)
  plays: ['', 'stop'],   // 재생 방식: 반복 · 한 번 후 멈춤
  combos: COMBOS,
  sample: SAMPLE,
  datePos: 'none',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'l', v: 'm' }, datePos: 'none' }),
  render: (c, o) => { const el = tcloud(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [60, 60], place,
  tone: c => palOf(c)[2],
};
