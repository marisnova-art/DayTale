// 템플릿 틀: 컬러 글로우 (이펙트, 12-04 173차). 첫 이펙트 템플릿 = 앞으로 이펙트 템플릿의 최소 기준 (앤드류 12-04)
// 내 사진 · 영상이 가운데, 두 가지 색의 번진 빛이 사진 뒤와 위에서 천천히 돌아요. 제목 · 내용은 그 위 (딤 · 박스 없이 그림자만)
// 섞는 방식 5 (은은 · 빛 · 반전 · 짙게 · 물들임) × 색 조합 20. 사진이 없으면 빛만 있는 카드. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'glw-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다 빛을 섞어요, video.js) · c.seed = 빛 자리 · 도는 방향
// 그리기: 캔버스 하나 (.gcv) = 검정 + 빛 + 사진(섞기) + (은은: 빛을 한 번 더 소프트 라이트) + 글. 저장 이미지와 같아요
// 빛: 작은 그림(48px)에 원뿔 그라데이션을 그리고 두 번 키워 번지게 한 뒤(블러 없이) 돌리기만 → 한 장면 그리기가 가벼워요
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const U = f => new URL(f, import.meta.url).href;
const SAMPLE_PH = 'tpl/glow/sample.webp';   // 기본 샘플 (앤드류 12-04 173-2차: 앤드류가 보낸 사진 · 금붕어 대신)
// 173-3차 (12-04 앤드류): 빛 도는 속도 = 정지 · 느리게 · 보통 · 빠르게 (한 바퀴 초). 기본 보통
export const SPD = [['stop', '정지', 0], ['slow', '느리게', 24], ['mid', '보통', 12], ['fast', '빠르게', 6]];
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 12;   // 영상 장면 필터는 카드를 몰라서, 그려진 영상 카드의 속도를 따라가요
const GA = .72;    // 빛 밝기 상한 (검정 위 72%)

// 색 조합 20 [이름, 색1, 색2]
export const PAL = [['골드 · 핑크', '#ffd700', '#f6339a'], ['코랄 · 바이올렛', '#ff6b4a', '#7a3cff'], ['민트 · 블루', '#3ef0c2', '#2a5cff'], ['라임 · 틸', '#c6ff3a', '#0fa3a3'], ['오렌지 · 레드', '#ff9a1f', '#e8173a'],
  ['라일락 · 스카이', '#c79bff', '#6fd0ff'], ['피치 · 라벤더', '#ffb38a', '#9d8cff'], ['시안 · 마젠타', '#22e4ff', '#ff2bd6'], ['선셋', '#ff5e3a', '#ffcc33'], ['오션', '#0077ff', '#00e0c6'],
  ['체리 · 크림', '#d6143c', '#ffe7c2'], ['에메랄드 · 골드', '#0bb37a', '#f5c400'], ['인디고 · 핑크', '#3a2bd9', '#ff6fb0'], ['로즈 · 민트', '#ff7aa8', '#7ff0c8'], ['블러드 오렌지 · 네이비', '#ff4d1f', '#1a2a8c'],
  ['레몬 · 스카이', '#fff23a', '#4fb6ff'], ['플럼 · 오렌지', '#7b1fa2', '#ff8f2a'], ['아쿠아 · 라임', '#19c3e6', '#b6ff3a'], ['버건디 · 피치', '#8c1236', '#ffad85'], ['코발트 · 라벤더', '#1f4bff', '#e2b6ff']];
// 섞는 방식 5 [id, 이름, 사진을 얹는 방식, 위에 한 번 더 얹는 빛]
export const MIX = [['soft', '은은', 'source-over', 'soft-light'], ['light', '빛', 'screen', ''], ['inv', '반전', 'difference', ''], ['deep', '짙게', 'multiply', ''], ['tint', '물들임', 'luminosity', '']];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m[1] }));

// 173-2차 (12-04 앤드류): 상세 예시 1 · 2 · 3 = 은은 · 짙게 · 반전, 색도 서로 다르게 (예시 seed 7 · 21 · 35)
const EXF = { 7: [0, 0], 21: [8, 3], 35: [7, 2] }, EXT = { 7: '빛이 머문 자리', 21: '오후의 그림자', 35: '여름의 끝' };
const parse = c => { if (c?.sample && EXF[c.seed]) return EXF[c.seed]; const m = /^glw-(\d+)-(\d+)$/.exec(c?.filter || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : [(c?.seed | 0) % PAL.length, 0]; };
const fid = (p, m) => `glw-${p}-${m}`;
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const lookFid = (c, id) => fid(+String(id).replace(/\D/g, '') || 0, parse(c)[1]);
const mixFid = (c, id) => fid(parse(c)[0], +String(id).replace(/\D/g, '') || 0);

// 빛 자리 · 처음 각도 · 도는 방향 (seed). 예시 7 · 21 · 35도 보기 좋게
function geo(c) {
  if (c?.bg?.vd || c?.vid) return { cx: .44, cy: .3, a0: 0, dir: 1 };   // 영상 카드: 장면 필터는 카드를 몰라서 늘 같은 자리
  const r = rng(((c?.seed || 1) ^ 0x6c0f1e55) >>> 0);
  return { cx: .32 + r() * .26, cy: .24 + r() * .2, a0: r() * Math.PI * 2, dir: r() < .5 ? -1 : 1 };
}

// ── 빛 그림 (색 조합마다 한 번) ──────────────────────────────
const TEX = new Map();
function tex(pi) {
  if (TEX.has(pi)) return TEX.get(pi);
  const [, a, b] = PAL[pi], n = 48, s0 = document.createElement('canvas'); s0.width = s0.height = n;
  const x = s0.getContext('2d'), h = n / 2, A = hex(a), B = hex(b), K = 96;
  for (let i = 0; i < K; i++) {   // 원뿔 그라데이션 (조각 96개): 색1 → 색2(반 바퀴) → 색1
    const t = i / K, w = .5 - .5 * Math.cos(t * Math.PI * 2), col = A.map((v, j) => Math.round(v + (B[j] - v) * w));
    x.fillStyle = `rgb(${col})`; x.beginPath(); x.moveTo(h, h); x.arc(h, h, n, t * Math.PI * 2 - .01, (i + 1) / K * Math.PI * 2 + .01); x.closePath(); x.fill();
  }
  const up = (src, m) => { const c = document.createElement('canvas'); c.width = c.height = m; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, m, m); return c; };
  const s1 = up(up(s0, 12), 384);   // 작게 줄였다 키우면 블러처럼 번져요 (가운데 꼭지점도 부드럽게)
  TEX.set(pi, s1); return s1;
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function glowAt(g, W, H, pi, gm, ang, alpha) {
  const T = tex(pi), L = Math.hypot(W, H) * 2.6;
  g.save(); g.globalAlpha = alpha; g.translate(W * gm.cx, H * gm.cy); g.rotate(ang); g.drawImage(T, -L / 2, -L / 2, L, L); g.restore();
}

// ── 사진 ──────────────────────────────────────────────────
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, cut: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; o.cut = cutOf(o.img); r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
// 바탕이 투명한 그림(오려 낸 사진 · 샘플 금붕어)은 잘리지 않게 가운데 크게, 보통 사진은 카드를 꽉 채워요
function cutOf(im) {
  try { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) n++; return n > 16; } catch { return false; }
}
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
// 사진을 카드 크기로 한 번 맞춰 둬요 (장면마다 1:1로 그리기만)
function fitPhoto(o, W, H, b) {
  const im = o.img, iw = im.naturalWidth, ih = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (o.cut) { const s = Math.min(W * 1.02 / iw, H * .72 / ih), w = iw * s, h = ih * s; x.drawImage(im, (W - w) / 2, (H - h) / 2 - H * .04, w, h); }
  else { const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, Math.floor((W - w) * (b?.x ?? 50) / 100) - 1, Math.floor((H - h) * (b?.y ?? 50) / 100) - 1, Math.ceil(w) + 2, Math.ceil(h) + 2); }
  return c;
}

// ── 글 (173-3차 앤드류: 다른 템플릿처럼 글자 층 = 끌어서 옮기기 · 효과 · 모션 · 제목/내용 켜고 끄기) ──
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<span[^>]*class="stk"[^>]*data-st="([^"]+)"(?:[^>]*data-v="(l)")?[^>]*>.*?<\/span>/gi, (m, n, v) => `\u0001${n}${v ? '|l' : ''}\u0002`).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SZK = { xs: .7, s: .85, m: 1, l: 1.18, xl: 1.36 }, LHK = { s: .88, m: 1, l: 1.18 };
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : '#ffffff', fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][2]}`;
  return `<section class="pg" data-i="0"><div class="tx${lumOf(ink) < .45 ? ' dk' : ''}" data-v="${a.v || 'b'}" style="${st}">${tt ? `<div class="ttl"${fa}>${esc(tt)}</div>` : ''}<div class="body"${fa}>${esc(bd).replace(/\n/g, '<br>').replace(/\u0001([^\u0002|]+)(\|l)?\u0002/g, (m, n, v) => `<span class="stk" data-st="${n}"${v ? ' data-v="l"' : ''}></span>`)}</div></div></section>`;
}
// 글이 바뀌면 글자 층만 다시 (빛 캔버스는 그대로)
function syncText(el) {
  const c = el._c, h = textHtml(c); if (h === el._th) return; el._th = h;
  const pg = el.querySelector('.pg'), t = document.createElement('div'); t.innerHTML = h;
  if (pg) pg.replaceWith(t.firstElementChild); else el.appendChild(t.firstElementChild);
  hydrate(el);   // 178-2차: 이모티콘 그림
  el.classList.toggle('hast', !!el.querySelector('.ttl')); el.classList.toggle('non', c.nOn === false && (!!titleOf(c) && c.tOn !== false || c.tOn === false));   // 173-5차: 꺼 둔 내용은 3/3 · 고치기에서도 숨겨요 (편집기가 글 칸을 다시 채워도) if (c.tmp) el.dataset.mp = c.tmp; else delete el.dataset.mp;
  if (c.bg?.vd) VSP = spdOf(c)[2];
}
// 제목이 길면 두 줄 안에 들어오게 줄여요 (최소 65%)
function fitTitle(el) {
  const t = el.querySelector('.ttl'); if (!t) return; t.style.fontSize = '';
  const lh = parseFloat(getComputedStyle(t).lineHeight) || 1; let f = parseFloat(getComputedStyle(t).fontSize), f0 = f;
  for (let i = 0; i < 6 && t.offsetHeight > lh * 2.2 && f > f0 * .65; i++) { f *= .9; t.style.fontSize = f + 'px'; }
}

// ── 한 장면 ────────────────────────────────────────────────
// ph = 카드 크기로 맞춘 사진(또는 영상 장면) · 없으면 빛만
function compose(g, W, H, c, ph, t) {
  const [pi, mi] = parse(c), gm = geo(c), M = MIX[mi], turn = c.vid ? VSP : spdOf(c)[2], ang = gm.a0 + (turn ? gm.dir * t / turn * Math.PI * 2 : 0);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  glowAt(g, W, H, pi, gm, ang, GA);
  if (ph) {
    g.globalCompositeOperation = M[2]; g.drawImage(ph, 0, 0, W, H);
    if (M[3]) { g.globalCompositeOperation = M[3]; glowAt(g, W, H, pi, gm, ang + .6, 1); g.globalCompositeOperation = 'screen'; glowAt(g, W, H, pi, gm, ang + .6, .2); }   // 173-2차: 은은도 꽉 찬 사진에서 빛이 보이게
    g.globalCompositeOperation = 'source-over';
  }
}

// 영상: 장면마다 같은 빛을 섞는 필터 (100가지 이름 = 색 20 × 섞기 5). 글은 위 글자 층
const VO = document.createElement('canvas'), VC = VO.getContext('2d');
PAL.forEach((_, p) => MIX.forEach((m, k) => addFilter(fid(p, k), { name: m[1], run: src => {
  const W = src.width, H = src.height; if (VO.width !== W || VO.height !== H) { VO.width = W; VO.height = H; }
  compose(VC, W, H, { vid: 1, filter: fid(p, k) }, src, performance.now() / 1000); return VO;
} })));

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function glow(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cglw mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; if (c.tmp) el.dataset.mp = c.tmp;
  if (c.bg?.vd) VSP = spdOf(c)[2];
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._k = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c); return JSON.stringify([cv.width, cv.height, c.filter, c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 · 글 층은 바뀔 때만 다시, 장면은 빛 각도만 바꿔 그려요
function layers(el) {
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k) return el._L;
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height;
  el._L = { ph: o?.ok && o.img.naturalWidth ? fitPhoto(o, W, H, c.bg) : null };
  el._lk = k; return el._L;
}
function paint(el, t = 0) {
  const cv = el.querySelector('.gcv'); if (!cv) return;
  const L = layers(el), g = cv.getContext('2d'), W = cv.width, H = cv.height, t0 = performance.now();
  compose(g, W, H, el._c, L.ph, t); cv._drawn = 1;   // 181차: 영상 카드도 커버 사진으로 정지 그림
  el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만 (초당 30번). 멈추면 처음 장면으로
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._acc = (now - el._t0) / 1000; el._t0 = 0; } continue; }   // 180차: 멈추면 그 장면 그대로 (첫 장면으로 다시 그리지 않아요)
      if (!el._t0) el._t0 = now - (el._acc || 0) * 1000;
      if (!spdOf(el._c)[2] && el._t1) continue;   // 정지: 처음 장면 그대로
      el._t1 = 1;
      paint(el, (now - el._t0) / 1000);
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

// 180차: 캔버스 크기를 바꿀 때 지금 그림을 늘려서 먼저 채워 둬요 (다시 그려질 때까지 빈 카드 · 바탕색이 보이지 않게)
function resize(cv, w, h) {
  if (cv.width === w && cv.height === h) return;
  let t = null; if (cv._drawn && cv.width && cv.height) { t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); }
  cv.width = w; cv.height = h; if (t) cv.getContext('2d').drawImage(t, 0, 0, w, h);
}
function fit(el, c0) {
  if (c0) el._c = c0;
  syncText(el);
  const Wd = el.clientWidth; if (!Wd) return;
  const ar = arOf(el._c); el.style.height = Wd * ar + 'px'; fitTitle(el);
  const cv = el.querySelector('.gcv'); if (!cv) return;
  const want = Math.min(1080, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .15 || Math.abs(cv.height / cv.width - ar) > .01) resize(cv, want, Math.round(want * ar));
  if (ready(el._c)) paint(el, el._t0 ? (performance.now() - el._t0) / 1000 : el._acc || 0);
}

// 칩 미리보기: 색 조합 = 빛만 · 섞는 방식 = 내 사진(없으면 샘플)에 지금 색으로 (작은 정사각형)
const TH = new Map();
export async function lookThumb(c, id) {
  const p = +String(id).replace(/\D/g, '') || 0, kk = 'p' + p + '|' + (c?.seed || 1);
  if (TH.has(kk)) return TH.get(kk);
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; compose(cv.getContext('2d'), 96, 96, { seed: c?.seed, filter: fid(p, 0) }, null, 0);
  const u = cv.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
export async function mixThumb(c, id) {
  const m = +String(id).replace(/\D/g, '') || 0, [p] = parse(c), s = photoSrc(c) || SAMPLE_PH, kk = s + '|' + p + '|' + m + '|' + (c?.seed || 1);
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p, cv = document.createElement('canvas'); cv.width = cv.height = 96;
  compose(cv.getContext('2d'), 96, 96, { seed: c?.seed, filter: fid(p, m) }, o.ok ? fitPhoto(o, 96, 96, c?.bg) : null, 0);
  const u = cv.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}

const SAMPLE = { html: '손 사이로 들어온 빛이 얼굴에 내려앉았다. 오늘은 이 장면 하나면 충분했다.', title: '빛이 머문 자리', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 896, h: 1195, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 896, h: 1195, x: 50, y: 50 });

export default {
  id: 'glow', name: '컬러 글로우', info: '내 사진 · 영상 + 두 가지 색의 번진 빛 · 섞는 방식 5', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(Math.floor(Math.random() * PAL.length), 0), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => glow(c),
  fit,
  prep: need,
  // 셔플: 색 조합 · 빛 자리 · 방향 (섞는 방식은 그대로). main.js가 seed를 바꾼 뒤 불러요
  shuffle: c => { const [p] = parse(c); let n; do n = Math.floor(Math.random() * PAL.length); while (n === p); c.filter = fid(n, Math.floor(Math.random() * MIX.length)); },   // 183차: 셔플 = 섞는 방식도 새로
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH, sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; },
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
