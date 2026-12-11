// 템플릿 틀: 트레일 타이포 (디자인, 12-11 232차). 앤드류 레퍼런스(줄마다 색 띠가 깔린 글 박스가 곡선을 따라 겹겹이 쌓인 포스터)의 느낌만, 식과 코드는 새로 작성.
// 제목(첫 줄) + 내용이 같은 크기의 굵은 고딕 (프리텐다드 800), 줄마다 색 띠 + 띠 위 얇은 선. 박스가 랜덤 길(S자 · 고리 · 물결 · 지그재그 · 소용돌이)을 따라
// 촘촘히 이어져 두꺼운 띠처럼 보이고, 맨 끝 박스만 또렷해요. 셔플 = 길 모양 · 끝 자리 · 박스 1~2개 · 색 조합(바탕 + 띠 3색 + 글자, 20가지) 모두 랜덤.
// 모션 = 박스가 길을 따라 미끄러지며 잔상을 그려 나가요. 재생 방식 = 반복 (멈춘 뒤 잠깐 쉬고 다시) · 한 번 후 멈춤 (앤드류 17:16)
import { rng, esc, soft, htmlOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex } from '../../js/combo.js';

const SAMPLE = { html: '바람이 불어서 조금 더 걸었다 골목 끝에서 노을을 만났다', ttl: '오늘의 산책', seed: 3, pal: 0 };
// 색 조합 20 [이름, 바탕, 띠1, 띠2, 띠3, 글자]
export const PAL = [
  ['삼원색', '#d9d9d6', '#f2463a', '#ffe14a', '#2f7df0', '#111111'], ['밤 네온', '#15151c', '#ff4f8b', '#ffd23f', '#3fd0ff', '#111111'],
  ['민트 코랄', '#f3efe6', '#ff6f59', '#9be3c4', '#254e70', '#111111'], ['핑크 레몬', '#fde6ee', '#ff5fa2', '#fff16a', '#6c5ce7', '#111111'],
  ['숲', '#e8ecdf', '#2f6b3a', '#c9e265', '#f4a259', '#111111'], ['오렌지 코발트', '#efe9df', '#ff7a1a', '#ffd9a8', '#1f4fd8', '#111111'],
  ['라벤더', '#e9e4f5', '#8e7cf0', '#ffd6e8', '#2c2a6b', '#111111'], ['흑백', '#f1f1ef', '#111111', '#bdbdbd', '#ffffff', '#111111'],
  ['바다', '#dcecf2', '#0b6fa4', '#7fd1e6', '#ffe08a', '#111111'], ['버건디', '#f2e8e4', '#7a1f2b', '#f2b6a0', '#e3c567', '#111111'],
  ['선셋', '#2a1e2e', '#ff6b3d', '#ffb347', '#ff5e8a', '#111111'], ['그린 핑크', '#f4f1ea', '#1db36b', '#ff8fb1', '#ffe45c', '#111111'],
  ['네이비 골드', '#0f1830', '#f2c14e', '#f78154', '#4d9de0', '#111111'], ['체리', '#fff3ea', '#e63946', '#f1faee', '#a8dadc', '#111111'],
  ['라임', '#1d1f24', '#c6f432', '#ffffff', '#ff4d6d', '#111111'], ['스카이', '#eaf4fb', '#57b8ff', '#ffcf56', '#ff7aa2', '#111111'],
  ['테라코타', '#efe3d3', '#c8553d', '#f2d0a4', '#588b8b', '#111111'], ['보라 민트', '#211a33', '#b388ff', '#7af0c8', '#ffe066', '#111111'],
  ['크림 레드', '#f6f0e1', '#d62828', '#f77f00', '#fcbf49', '#111111'], ['아이스', '#f0f3f6', '#9ad1ff', '#c3b8ff', '#ffc3d8', '#111111']];
const COMBOS = PAL.map(p => [p[0], `linear-gradient(135deg, ${p[1]} 0 34%, ${p[2]} 34% 56%, ${p[3]} 56% 78%, ${p[4]} 78%)`]);
export const SHAPES = ['S자', '고리', '물결', '지그재그', '소용돌이'];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return PAL[p];
  if (isHex(p)) { const a = p.toUpperCase(); return ['직접 색', '#F2F1EC', a, '#FFE14A', '#2F7DF0', contrast(a, '#111111') >= 3 ? '#111111' : '#FFFFFF']; }   // 직접 색 = 첫 띠
  return PAL[Math.floor(rng(((c?.seed || 1) ^ 0x7a3c19) >>> 0)() * PAL.length)];
}
const FONT = "'Pretendard Variable', 'Pretendard', sans-serif";
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };

// 글 → 줄 (어절 단위, 한 줄 최대 n자, 제목은 첫 줄). 최대 7줄 (넘으면 마지막 줄 끝에 …)
function lines(title, body, n) {
  const out = []; if (title) out.push(title.length > n * 1.6 ? title.slice(0, Math.floor(n * 1.6)) + '…' : title);
  let cur = ''; for (let w of body.split(/\s+/).filter(Boolean)) { while (w.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); } if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur);
  if (out.length > 7) { out.length = 7; out[6] += '…'; }
  return out;
}
// 글 박스 (오프스크린): 줄마다 띠 + 띠 위 얇은 선, 왼쪽 정렬 굵은 고딕
function block(L, fs, lhk, P, off) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'); x.font = `800 ${fs}px ${FONT}`;
  const pad = fs * .18, lh = fs * 1.12 * lhk, w = Math.ceil(Math.max(...L.map(t => x.measureText(t).width)) + pad * 2), h = Math.ceil(lh * L.length);
  cv.width = Math.max(4, w); cv.height = Math.max(4, h);
  L.forEach((t, i) => {
    x.fillStyle = P[2 + (i + off) % 3]; x.fillRect(0, i * lh, cv.width, lh + .6);
    x.fillStyle = P[5]; x.globalAlpha = .9; x.fillRect(0, i * lh, cv.width, Math.max(1.5, fs * .025)); x.globalAlpha = 1;
    x.font = `800 ${fs}px ${FONT}`; x.textBaseline = 'middle'; x.fillText(t, pad, i * lh + lh * .54);
  });
  return cv;
}
// 길: s 0..1 → 박스 왼쪽 위 (카드 좌표). 끝 = 박스가 다 보이는 자리
function pathOf(kind, r, W, H, bw, bh, ex, ey) {
  const bez = (p0, p1, p2, p3) => s => { const u = 1 - s; return [u*u*u*p0[0] + 3*u*u*s*p1[0] + 3*u*s*s*p2[0] + s*s*s*p3[0], u*u*u*p0[1] + 3*u*u*s*p1[1] + 3*u*s*s*p2[1] + s*s*s*p3[1]]; };
  if (kind === 0) { const sx = r() < .5 ? -bw * .6 : W - bw * .4, sy = H * (.05 + r() * .3); return bez([sx, sy], [W - sx - bw * .2, sy + H * (.1 + r() * .2)], [sx + (r() - .5) * W * .3, ey - H * .25], [ex, ey]); }
  if (kind === 1) { const R = Math.min(W, H) * (.18 + r() * .1), cx = ex + (r() < .5 ? -1 : 1) * R * .3, cy = ey - R, a0 = r() * 6.28, dir = r() < .5 ? 1 : -1, turns = 1.1 + r() * .5;
    return s => { const a = a0 + dir * turns * 6.283 * s, k = s < .85 ? 1 : 1 - (s - .85) / .15; return [(cx + Math.cos(a) * R) * k + (1 - k) * ex, (cy + Math.sin(a) * R) * k + (1 - k) * ey]; }; }
  if (kind === 2) { const sx = -bw * .5 + r() * W * .1, amp = H * (.1 + r() * .12), f = 1.2 + r() * 1.3, ph = r() * 6.28, sy = ey - H * (.15 + r() * .25);
    return s => [sx + (ex - sx) * s, sy + (ey - sy) * s + Math.sin(ph + s * f * 6.283) * amp * (1 - s * s)]; }
  if (kind === 3) { const pts = [[r() * W * .5 - bw * .5, -bh * .5]], n = 4 + Math.floor(r() * 2); for (let i = 1; i < n; i++) pts.push([i % 2 ? W - bw * (.5 + r() * .4) : r() * W * .2 - bw * .2, H * (i / n) * .8 + r() * H * .05]); pts.push([ex, ey]);
    return s => { const t = s * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(t)), f = t - i, e = f * f * (3 - 2 * f); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * e, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * e]; }; }
  const cx = W / 2 - bw / 2 + (r() - .5) * W * .2, cy = H / 2 - bh / 2 + (r() - .5) * H * .1, R0 = Math.max(W, H) * .5, a0 = r() * 6.28, dir = r() < .5 ? 1 : -1;
  return s => { const a = a0 + dir * s * 6.283 * 1.6, R = R0 * (1 - s) * (1 - s), k = s * s; return [(cx + Math.cos(a) * R) * (1 - k) + ex * k, (cy + Math.sin(a) * R * 1.1) * (1 - k) + ey * k]; };
}
// 장면 (기준 폭 1080): 박스들 + 길 + 잔상 간격
function sceneOf(c, el, txt) {
  const ar = +el.dataset.ar || 1.25, W = 1080, H = W * ar, r = rng(((c.seed || 1) * 7919 + 13) >>> 0), P = palOf(c);
  const ko = /[가-힣]/.test(txt.title + txt.body), nb = r() < .3 ? 2 : 1;
  const L = lines(txt.title, txt.body, ko ? 9 : 14), sk = { xs: .78, s: .9, m: 1, l: 1.1, xl: 1.2 }[c.size] || 1;
  let fs = W * (nb > 1 ? .055 : .07) * sk;
  const lhk = LH[c.lh] || 1;
  let B = []; for (let k = 0; k < nb; k++) B.push(block(L, fs, lhk, P, k));
  const maxW = W * (nb > 1 ? .6 : .8), maxH = H * (nb > 1 ? .42 : .6), minW = W * (nb > 1 ? .36 : .5);
  let z = Math.min(1, maxW / B[0].width, maxH / B[0].height); if (z === 1 && B[0].width < minW) z = Math.min(1.7, minW / B[0].width, maxH / B[0].height);   // 글이 짧으면 박스를 키워요
  if (z !== 1) { fs *= z; B = B.map((_, k) => block(L, fs, lhk, P, k)); }
  const ends = nb === 1 ? [[W * (.08 + r() * .4), H * (.5 + r() * .25)]] : [[W * (.05 + r() * .1), H * (.16 + r() * .15)], [W * (.42 + r() * .12), H * (.6 + r() * .12)]];
  const parts = B.map((b, k) => {
    const e = ends[k]; e[0] = Math.max(W * .04, Math.min(e[0], W - b.width - W * .04)); e[1] = Math.max(H * .03, Math.min(e[1], H - b.height - H * .03));
    const kind = Math.floor(r() * SHAPES.length), f = pathOf(kind, r, W, H, b.width, b.height, e[0], e[1]);
    let len = 0, prev = f(0); for (let i = 1; i <= 200; i++) { const q = f(i / 200); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
    return { b, f, kind, N: Math.max(40, Math.round(len / (fs * .11))) };
  });
  return { W, H, P, parts, key: JSON.stringify([txt, c.seed, c.pal, c.size, c.lh, ar]) };
}
// 그리기. t = 0..1 진행 (1 = 다 그린 정지 화면). 잔상은 카드마다 오프스크린에 이어 그려요 (늘어난 만큼만)
function paint(el, t = 1) {
  const cv = el.querySelector('.trc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const txt = textOf(el);
  if (!el._sc || el._sc.key !== JSON.stringify([txt, c.seed, c.pal, c.size, c.lh, +el.dataset.ar || 1.25])) { el._sc = sceneOf(c, el, txt); el._tr = null; }
  const S = el._sc, dpr = Math.min(2, window.devicePixelRatio || 1), Wp = Math.round(el.clientWidth * dpr), Hp = Math.round(Wp * S.H / S.W);
  if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; el._tr = null; }
  const k = Wp / S.W;
  if (!el._tr) { const o = document.createElement('canvas'); o.width = Wp; o.height = Hp; el._tr = { cv: o, n: S.parts.map(() => 0) }; }
  const T = el._tr, tx = T.cv.getContext('2d');
  // 진행이 되돌아가면 (반복 다시 시작) 잔상을 비워요
  const want = S.parts.map(p => Math.round(p.N * Math.max(0, Math.min(1, t))));
  if (want.some((w, i) => w < T.n[i])) { tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, Wp, Hp); T.n = S.parts.map(() => 0); }
  tx.setTransform(k, 0, 0, k, 0, 0);
  S.parts.forEach((p, i) => { for (let j = T.n[i]; j < want[i]; j++) { const [px, py] = p.f(j / p.N); tx.drawImage(p.b, px, py); } T.n[i] = want[i]; });
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = S.P[1]; x.fillRect(0, 0, Wp, Hp); x.drawImage(T.cv, 0, 0);
  x.setTransform(k, 0, 0, k, 0, 0);
  S.parts.forEach((p, i) => { const [px, py] = p.f(want[i] / p.N); x.drawImage(p.b, px, py); });   // 또렷한 끝 박스는 모든 잔상 위에
}
const textOf = el => {
  const c = el._c, b = plainOf(el.querySelector('.rb.body')?.innerHTML || '') , tt = c.tOn !== false ? (c.ttl || '').replace(/\s+/g, ' ').trim() : '', bd = c.nOn !== false ? b : '';
  if (!tt && !bd) return { title: SAMPLE.ttl, body: plainOf(SAMPLE.html), smp: 1 };
  return { title: tt, body: bd };
};

// 모션: 피드 가운데 카드 · 꾸미기 (.play)만, 초당 30번. 반복 = 그려 나가기 GROW초 + 쉬기 REST초, 한 번 후 멈춤 = 다 그리고 그대로
const GROW = 2.8, REST = 2.4;
// 233차 (앤드류): 모션 자리(꾸미기 · 완료 · 피드 가운데)에서는 빈 바탕에서 시작해요. 한 번 다 그린 장면(DEV)은 다시 가운데로 와도 완성된 상태에서 이어가요
const DEV = new Set();
const keyOf = el => { const c = el._c; return JSON.stringify([textOf(el), c.seed, c.pal, c.size, c.lh, +el.dataset.ar || 1.25]); };
const onAir = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
const ease = q => 1 - Math.pow(1 - q, 2.2);
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      if (!onAir(el)) { if (el._t0) { el._t0 = 0; paint(el, 1); } continue; }
      const k = keyOf(el);
      if (!el._t0 || el._k !== k) { el._k = k; el._t0 = DEV.has(k) ? now - GROW * 1000 : now; }   // 이미 그린 장면 = 다 그린 상태(쉬는 구간)부터
      const sec = (now - el._t0) / 1000;
      if (sec >= GROW) { DEV.add(k); if (DEV.size > 300) DEV.delete(DEV.values().next().value); }
      if (el.dataset.mp) { if (sec > GROW) { if (el._held) continue; el._held = 1; paint(el, 1); continue; } el._held = 0; paint(el, ease(sec / GROW)); continue; }
      const q = sec % (GROW + REST); paint(el, q < GROW ? ease(q / GROW) : 1);
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function trail(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd ctrl' + (edit ? ' edit' : '');
  el.style.setProperty('--bg', palOf(c)[1]);
  const html = soft(htmlOf(c), edit);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${html}</div><canvas class="trc" aria-hidden="true"></canvas>`;
  el._c = c;
  return el;
}
const fontOk = () => { try { return document.fonts.check(`800 40px 'Pretendard Variable'`, '가A'); } catch { return true; } };
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  el.style.setProperty('--bg', palOf(el._c)[1]);
  if (!fontOk()) document.fonts.load(`800 40px 'Pretendard Variable'`, '가A').then(() => { el._sc = null; paint(el, onAir(el) && !DEV.has(keyOf(el)) ? 0 : 1); });
  el._t0 = 0; el._sc = null; paint(el, onAir(el) && !DEV.has(keyOf(el)) ? 0 : 1); watch(el);
}
function place(root) { const el = root.closest('.cd.ctrl'); if (el?._c && el.clientWidth) { el._sc = null; paint(el, onAir(el) && !DEV.has(keyOf(el)) ? 0 : 1); } return false; }

export const _bench = (el, n = 30) => { const a = performance.now(); for (let i = 1; i <= n; i++) paint(el, i / n); return (performance.now() - a) / n; };
export default {
  id: 'trail', name: '트레일 타이포', info: '제목 + 글 · 사진 없음 · 셔플마다 새 길과 색', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: false, al: false },
  title: true,   // 232차: 디자인이지만 1/3 제목 칸을 써요 (제목 = 첫 줄)
  plays: ['', 'stop'],   // 재생 방식: 반복 · 한 번 후 멈춤
  combos: COMBOS,
  sample: SAMPLE,
  datePos: 'none',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'l', v: 'm' }, datePos: 'none' }),
  render: (c, o) => { const el = trail(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [60, 60], place,
  tone: c => palOf(c)[2],
};
