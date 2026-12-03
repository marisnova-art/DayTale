// 템플릿 틀: 디졸브 타이포 (디자인, 12-03 171차). 앤드류 레퍼런스(파란 포스터, 흩어지는 흰 글자)의 느낌만: 서명 · 로고는 빼고, 쓴 글이 알갱이로 흩어지는 표현.
// 아주 큰 굵은 고딕 · 왼쪽 정렬로 꽉. 글자마다 또렷 · 갈라짐 · 쓸림이 섞이고, 쓸리는 방향은 가로 · 사선 · 위아래. 색 = 이 틀만의 20가지 (바탕 + 글자).
// 셔플 = 흩어지는 글자 · 방향 · 세기. 크기 = 글자 크기 · 줄간격. 모션 (피드 가운데 카드 · 꾸미기): 흩어진 글자가 다시 모였다가 흩어져요 (미리 그린 장면 3장을 번갈아)
import { rng, esc, soft, htmlOf, dateChip, weekday, dateOn, placeOn, infoPos, signOf, grpSign, dhOf, LH, shape, arOf } from '../../js/formats.js';
import { contrast, isHex, lumOf } from '../../js/combo.js';

const SAMPLE = { html: '오늘은 천천히 가도 괜찮다', seed: 5, pal: 0 };
export const PAL = [   // [이름, 바탕, 글자]
  ['코발트 · 화이트', '#3A4FD0', '#FFFFFF'], ['레드 · 화이트', '#E5321B', '#FFFFFF'], ['블랙 · 화이트', '#111111', '#F4F0E6'], ['크림 · 블랙', '#F1ECE0', '#111111'],
  ['오렌지 · 블랙', '#FF6A1A', '#111111'], ['옐로 · 블랙', '#F6C200', '#111111'], ['그린 · 크림', '#0E7A45', '#F4EEDC'], ['핑크 · 레드', '#FFB3C7', '#E5321B'],
  ['네이비 · 라임', '#14204A', '#C8F03C'], ['라임 · 블랙', '#C8F03C', '#111111'], ['버건디 · 핑크', '#6E1423', '#FFC2D1'], ['스카이 · 코발트', '#A9D4F5', '#1740D0'],
  ['퍼플 · 화이트', '#4B1FA8', '#FFFFFF'], ['민트 · 블랙', '#9FE3C9', '#111111'], ['그레이 · 레드', '#D9D9D6', '#E5321B'], ['초콜릿 · 오렌지', '#3A2418', '#FF8A3D'],
  ['틸 · 크림', '#0E6B6B', '#F4F0E6'], ['라일락 · 코발트', '#C9B6F2', '#1740D0'], ['화이트 · 코발트', '#F7F7F4', '#2A3FD0'], ['마젠타 · 화이트', '#D4147A', '#FFFFFF'],
];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return { i: p, bg: PAL[p][1], ink: PAL[p][2] };
  if (isHex(p)) { const bg = p.toUpperCase(); return { i: -1, bg, ink: contrast(bg, '#111111') >= contrast(bg, '#FFFFFF') ? '#111111' : '#FFFFFF' }; }
  const i = Math.floor(rng(((c?.seed || 1) ^ 0x2545f491) >>> 0)() * PAL.length);
  return { i, bg: PAL[i][1], ink: PAL[i][2], auto: true };
}
const FONT = "'Pretendard Variable', 'Pretendard', sans-serif", WT = 800;
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
let mcx = null;
// 줄 나누기 + 크기 (가상 폭 1000): 왼쪽 정렬로 폭을 꽉 채우는 가장 큰 크기. 크기 단계는 그 위에 곱해요
function layout(text, ar, size, lh, dp) {
  mcx ||= document.createElement('canvas').getContext('2d');
  const W = 1000, H = W * ar, x = mcx, words = text.split(/\s+/).filter(Boolean), r916 = ar > 1.5;
  const top0 = r916 ? 250 : dp === 'top' ? 150 : 60, bot0 = r916 ? H - 420 : dp === 'bottom' ? H - 150 : H - 60, room = bot0 - top0, lk = LH[lh] || 1;
  const fill = { xs: .62, s: .78, m: 1, l: 1, xl: 1 }[size] || 1, wmax = W * ({ l: .96, xl: .985 }[size] || .94);
  let best = null;
  for (let fs = W * .42; fs > W * .05; fs *= .965) {
    x.font = `${WT} ${fs}px ${FONT}`; const lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > wmax && cur) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur); const lhp = fs * 1.02 * lk;
    if (lines.every(l => x.measureText(l).width <= wmax + 2) && lines.length * lhp <= room) { best = { fs, lines, lh: lhp }; break; }
  }
  best ||= { fs: W * .05, lines: [text], lh: W * .05 * 1.02 };
  if (fill < 1) { best.fs *= fill; best.lh *= fill; }
  best.top = top0 + (room - best.lines.length * best.lh) / 2 + best.fs * .8;
  return best;
}
// 한 장면 그리기: t = 흩어진 정도 (1 = 정지 그림 · 저장, 작을수록 모인 모습)
function paintFrame(cv, n, L, P, seed, t) {
  const s = n / 1000, W = n, H = Math.round(n * L.ar), x = cv.getContext('2d', { willReadFrequently: true });
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const r = rng(((seed || 1) ^ 0x51633e2d) >>> 0), dirAll = Math.floor(r() * 3), sAll = .6 + r() * .4;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.font = `${WT} ${L.fs * s}px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const boxes = [];
  L.lines.forEach((ln, li) => { let px = 30 * s; const by = (L.top + li * L.lh) * s;
    for (const ch of ln) { const w = x.measureText(ch).width; x.fillText(ch, px, by);
      if (ch !== ' ') { const q = r(); boxes.push({ x0: px, x1: px + w, y0: by - L.fs * s * .84, y1: by + L.fs * s * .12, m: q < .26 ? 0 : q < .5 ? 1 : 2, d: r() < .7 ? dirAll : Math.floor(r() * 3), s: sAll * (.6 + r() * .6), sg: r() < .5 ? 1 : -1 }); }
      px += w; } });
  const src = x.getImageData(0, 0, W, H).data, out = x.createImageData(W, H), D = out.data, [br, bg, bb] = hx(P.bg), [ir, ig, ib] = hx(P.ink);
  for (let i = 0; i < D.length; i += 4) { D[i] = br; D[i + 1] = bg; D[i + 2] = bb; D[i + 3] = 255; }
  const put = (X, Y, a) => { X |= 0; Y |= 0; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const k = (Y * W + X) * 4; D[k] += (ir - D[k]) * a; D[k + 1] += (ig - D[k + 1]) * a; D[k + 2] += (ib - D[k + 2]) * a; };
  const pr = rng(((seed || 1) * 31 + 7) >>> 0), CG = Math.max(3, Math.round(5 * n / 600)), cw = Math.ceil(W / CG) + 1, cells = new Float32Array(cw * (Math.ceil(H / CG) + 1)).map(() => pr()), dpx = W * .38;
  for (const b of boxes) {
    const X0 = Math.max(0, Math.floor(b.x0 - 2)), X1 = Math.min(W, Math.ceil(b.x1 + 2)), Y0 = Math.max(0, Math.floor(b.y0 - 6)), Y1 = Math.min(H, Math.ceil(b.y1 + 6));
    const cut = b.m === 1 ? .2 + .5 * b.s * t : .08 + .72 * b.s * t, dx = b.d === 0 ? 1 : b.d === 1 ? .78 : 0, dy = b.d === 0 ? 0 : b.d === 1 ? -.62 : 1;
    for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) {
      const k = (Y * W + X) * 4 + 3, a = src[k] / 255; if (a < .05) continue; src[k] = 0;   // 한 번만 (이웃 글자 상자와 겹친 칸)
      if (b.m === 0) { put(X, Y, a); continue; }
      const ux = (X - b.x0) / (b.x1 - b.x0), uy = (Y - b.y0) / (b.y1 - b.y0), u0 = b.d === 0 ? ux : b.d === 1 ? (ux + (1 - uy)) / 2 : uy, u = b.sg > 0 ? u0 : 1 - u0;
      const edge = Math.pow(Math.max(0, (u - (1 - cut)) / cut), .8), rv = .55 * pr() + .45 * cells[((Y / CG) | 0) * cw + ((X / CG) | 0)];
      if (rv > edge * (b.m === 1 ? .85 : 1.02)) { put(X, Y, a); continue; }
      if (b.m === 1 && pr() < .55) continue;
      for (let j = 0, nn = b.m === 2 ? 3 : 1; j < nn; j++) {
        const dist = Math.pow(pr(), 2) * dpx * b.s * t * (1 + edge), jit = (pr() - .5) * L.fs * s * .08 * t;
        put(X + b.sg * dx * dist - dy * jit, Y + b.sg * dy * dist + dx * jit, a * (.55 + pr() * .45));
      }
    }
  }
  x.putImageData(out, 0, 0);
}
function paint(el) {
  const c = el._c, cvs = el.querySelectorAll('.dsv'); if (!c || !cvs.length || !el.clientWidth) return;
  const t = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), text = t || plainOf(SAMPLE.html), seed = t ? c.seed || 1 : SAMPLE.seed, ar = +el.dataset.ar || 1.25;
  const key = [text, seed, ar, c.size, c.lh, c.pal, el.dataset.dp, el.clientWidth].join('|'); if (el._pk === key) return; el._pk = key;
  const L = layout(text, ar, c.size || 'm', c.lh || 'm', el.dataset.dp || 'none'); L.ar = ar;
  const n = Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1)), P = palOf(c);
  paintFrame(cvs[0], n, L, P, seed, 1);
  clearTimeout(el._ft); el._ft = setTimeout(() => { if (el._pk !== key || !el.isConnected) return; const m = Math.round(n * .75); paintFrame(cvs[1], m, L, P, seed, .5); el._ft = setTimeout(() => { if (el._pk === key && el.isConnected) paintFrame(cvs[2], m, L, P, seed, .1); }, 60); }, 120);   // 모션 장면은 조금 뒤에 (화면이 먼저 뜨게)
}

function dissolve(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cdsv' + (edit ? ' edit' : '');
  const P = palOf(c), s = el.style;
  s.setProperty('--paper', P.bg); s.setProperty('--ink', P.ink); el.classList.toggle('dk', lumOf(P.bg) < .3);
  const html = soft(htmlOf(c), edit), empty = !plainOf(html);
  const foot = [dateOn(c) ? `${dateChip(c.date).split(' ')[0]} ${weekday(c.date)}` : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).map(esc).join(' · ');
  const sg = signOf(c), fz = { xs: 3.2, s: 3.5, m: 3.7, l: 4.2, xl: 4.6 }[c.size] || 3.7;
  el.dataset.dp = foot ? infoPos(c) : 'none'; el.dataset.seed = c.seed || 1;
  el.classList.toggle('hsg', !!sg);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="dsw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="dsv d0"></canvas><canvas class="dsv d1"></canvas><canvas class="dsv d2"></canvas></div>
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
  if (!fontOk()) document.fonts.load(`${WT} 40px 'Pretendard Variable'`).then(() => { el._pk = null; paint(el); });
  paint(el);
}
function place(root) {
  const el = root.closest('.cd.cdsv'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.dsw')?.classList.remove('smp'); paint(el); }
  return false;
}

export default {
  id: 'dissolve', name: '디졸브 타이포', info: '짧은 글 · 사진 없음 · 셔플마다 새로 흩어져요', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: true, al: false },
  combos: PAL,
  sample: SAMPLE,
  datePos: 'bottom',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'l', v: 'm' }, datePos: 'bottom' }),
  render: (c, o) => { const el = dissolve(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [60, 60], place,
  tone: c => palOf(c).bg,
};
