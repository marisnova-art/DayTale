// 템플릿 틀: 레이니 윈도우 (Rainy Window · 이펙트, 12-16 243차). 앤드류 레퍼런스 = 비 오는 창문 코드 → 느낌만 (빗방울은 우리 코드로 새로)
// 방 안에서 비 오는 창밖을 보는 카드: 바깥 풍경(내 사진 · 영상)은 흐리게, 유리 바깥쪽에 맺힌 방울마다 풍경이 작게 거꾸로 비쳐요
// 김은 안쪽 유리에 서려서 방울까지 덮고, 손으로 닦은 자리만 맑아요. 방 안 불빛이 유리에 아주 옅게 비쳐요
// 모션 유형 A (바로 적용): 큰 방울이 가끔 미끄러져 작은 방울을 먹으며 흘러내리고, 새 방울이 톡 맺혀요. 방울 크기는 카드 폭 5% 안
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 (유리창 상태) · 속도 · 빗방울 (자동 · 가랑비 · 보슬비 · 소나기). 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'rwn-<색>-<섞기>-<빗방울>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식 (빗방울은 그대로)
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요. 카드마다 빗방울 시뮬레이션(작은 2D 캔버스 = 물 지도 + 김 지도) → 셰이더 한 번
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/rainwin/sample.webp';   // 기본 샘플 (12-16 앤드류가 보낸 안개 낀 강가 도시 · 가로등, 아래 글자 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1], ['fast', '빠르게', 1.7]];   // 방울이 흐르는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1, VBL = 1;
// 247차 배경 흐림 (배경 탭 기본 필터 자리): 약 · 중(처음 시안) · 강 = 작게 줄인 사진(폭 w)에서 흐림 반지름 w/100 · w/60 · w/30
export const BLUR = [['0', '약', 100], ['1', '중', 60], ['2', '강', 30]];
const blvOf = c => BLUR[+(c?.rbl ?? 1)] || BLUR[1];

// 색 조합 20 [이름, 어두운 쪽 색, 밝은 쪽 색, 물들임 양, 대비, 채도]
export const PAL = [['원본', '#000000', '#ffffff', 0, 1, 1], ['새벽 블루', '#14243f', '#c7e0ff', .55, 1.05, .8], ['호박색 램프', '#331a0d', '#ffd18c', .5, 1.05, 1], ['흑백 필름', '#0d0d0f', '#f2f0e6', 1, 1.12, 0], ['네온 밤', '#2e0d4d', '#80f2ff', .5, 1.1, 1.15],
  ['이끼 초록', '#0d241a', '#d9f2cc', .45, 1.02, .85], ['비 오는 오후', '#1f2129', '#ebebe6', .35, .98, .7], ['라벤더 저녁', '#291a40', '#f2d9ff', .5, 1, .9], ['장미빛 안개', '#40141f', '#ffdbdb', .45, .98, .9], ['시네마 틸', '#0a2a30', '#ffd9a8', .5, 1.08, .95],
  ['차가운 회색', '#181c22', '#e4ecf2', .6, 1.04, .45], ['세피아', '#2b1a0e', '#f3d9a8', .8, 1.02, .5], ['밤바다', '#06142e', '#8fb8ff', .55, 1.08, .9], ['복숭아 빛', '#3a1f1a', '#ffd8c2', .42, .98, .95], ['민트 안개', '#0c2a26', '#d6fff2', .45, .98, .8],
  ['와인 밤', '#2e0a18', '#ffc2cf', .5, 1.06, .95], ['바랜 필름', '#2a2a36', '#f2ead8', .4, .92, .6], ['겨울 아침', '#1a2838', '#f4fbff', .5, .96, .6], ['골드 저녁', '#2a1800', '#ffe08a', .5, 1.04, 1], ['코발트 밤', '#0a1240', '#9fb4ff', .55, 1.1, 1]];
// 빗방울 세기 (빗방울 칸) [이름, 큰 방울 수, 최소 · 최대 반지름(지도 폭 180 기준), 초당 새 방울, 고운 물방울 양, 고운 물방울 크기, 미끄러짐, 흐르는 빠르기]
const INT = [['가랑비', 70, 1.4, 2.6, 10, 2.6, .8, .06, .6], ['보슬비', 100, 1.8, 3.6, 14, 1.9, .9, .4, .8], ['소나기', 150, 2, 4, 40, 1.9, .9, 1.6, 1.6]]   // 246차: 소나기 = 보슬비 방울을 조금 굵게(한도 카드 폭 5%), 새 방울 40/초 · 미끄러짐 4배 · 빠르기 2배;
export const RAIN = ['자동', '가랑비', '보슬비', '소나기'];
// 섞는 방식 20 = 유리창 상태 { fog 김(안쪽), wipe 닦은 자국 0 없음 · 1 손바닥 두 번 · 2 동그라미 · 3 손가락 줄, fg 김 모양 0 고르게 · 1 위쪽 · 2 아래쪽,
//   bok 밝은 곳 빛망울, sl 미끄러짐 배수, ai 자동일 때 빗방울(0 가랑비 · 1 보슬비 · 2 소나기), mk 방울 자리 0 고르게 · 1 가장자리 · 2 아래 · 3 위, wd 바람(비스듬히), mi 고운 물방울 배수, sp 새 방울 배수 }
const MX = [
  ['맑은 창', {}], ['흐르는 줄기', { sl: 2.2, ai: 2 }], ['김 서린 창', { fog: .42 }], ['손으로 닦은 창', { fog: .78, wipe: 1 }], ['빗방울 빛망울', { bok: 1 }],
  ['새벽 창가', { fog: .25, sl: .8, ai: 0 }], ['창가 모서리', { mk: 1 }], ['아래로 고인 비', { mk: 2, sl: 1.3 }], ['동그랗게 닦은 창', { fog: .75, wipe: 2 }], ['손가락 자국', { fog: .7, wipe: 3, ai: 0 }],
  ['옅은 김', { fog: .2 }], ['짙은 김', { fog: .6, ai: 2 }], ['소나기 창', { sl: 1.6, ai: 2, sp: 1.3 }], ['멈춘 빗방울', { sl: .1, ai: 1 }], ['비스듬한 비', { wd: 1, sl: 1.5 }],
  ['고운 물방울 가득', { mi: 1.6, ai: 0 }], ['위쪽 김', { fog: .6, fg: 1 }], ['아래쪽 김', { fog: .6, fg: 2 }], ['밤 창가', { bok: 1, fog: .18 }], ['비 그친 뒤', { sl: .15, sp: .15, mi: .8 }]];
export const MIX = MX.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const RAINS = RAIN.map((m, i) => ({ id: 'r' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 원본 맑은 창 / 비 오는 오후 김 서린 창 / 호박색 램프 빛망울
const EXF = { 7: [0, 0, 0], 21: [6, 2, 0], 35: [2, 4, 0] }, EXT = { 7: '비 오는 날의 기록', 21: '김 서린 창', 35: '젖은 불빛' };
const fid = (p, m, r) => `rwn-${p}-${m}-${r}`;
const parseId = id => { const m = /^rwn-(\d+)-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(RAIN.length - 1, +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
export const rainOf = c => RAINS[parse(c)[2]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const rainFid = (c, id) => { const q = [...parse(c)]; q[2] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const col = h => hex(h).map(v => v / 255);
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// 유리창 상태 + 빗방울 세기 → 시뮬레이션 값
function simP(mi, ri) {
  const o = MX[mi][1], ii = ri > 0 ? ri - 1 : (o.ai ?? 1), I = INT[ii];
  return { ii, n: I[1], r0: I[2], r1: I[3], sp: I[4] * (o.sp ?? 1), mist: I[5] * (o.mi ?? 1), ms: I[6], sl: I[7] * (o.sl ?? 1), v: I[8],
    fog: o.fog || 0, wipe: o.wipe || 0, fg: o.fg || 0, bok: o.bok || 0, mk: o.mk || 0, wd: o.wd || 0 };
}

// ── 물방울 그림 (R G = 기울기, B = 방울 크기, A = 덮임) — 크기 칸 16개 ──
const SP = 64, SPR = [];
for (let b = 0; b < 16; b++) {
  const c = document.createElement('canvas'); c.width = c.height = SP; const x = c.getContext('2d'), d = x.createImageData(SP, SP);
  for (let j = 0; j < SP; j++) for (let i = 0; i < SP; i++) {
    const u = (i + .5) / SP * 2 - 1, v = (j + .5) / SP * 2 - 1, r = Math.hypot(u, v), k = (j * SP + i) * 4;
    if (r > 1) continue;
    d.data[k] = 128 + u * 127; d.data[k + 1] = 128 + v * 127; d.data[k + 2] = (b + .5) * 16; d.data[k + 3] = Math.min(255, (1 - r) * 255 * 6);
  }
  x.putImageData(d, 0, 0); SPR.push(c);
}

// 246차: 아이폰 사파리는 캔버스 흐림 필터(ctx.filter)를 무시해요 → 직접 흐려요 (박스 블러 3번 = 가우스와 거의 같아요, 작은 캔버스에서 한 번만)
function blurCv(c, sig) {
  const r = Math.max(1, Math.round(sig * .95)), W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, W, H), a = im.data, t = new Float32Array(a.length);
  const pass = (src, dst, len, n, st, ln) => {   // n줄 × len칸, 칸 간격 st, 줄 간격 ln
    for (let l = 0; l < n; l++) for (let ch = 0; ch < 4; ch++) {
      const o = l * ln + ch; let s = 0;
      for (let i = -r; i <= r; i++) s += src[o + Math.min(len - 1, Math.max(0, i)) * st];
      for (let i = 0; i < len; i++) { dst[o + i * st] = s / (2 * r + 1); s += src[o + Math.min(len - 1, i + r + 1) * st] - src[o + Math.max(0, i - r) * st]; }
    }
  };
  for (let k = 0; k < 3; k++) { pass(a, t, W, H, 4, W * 4); pass(t, a, H, W, W * 4, 4); }
  x.putImageData(im, 0, 0); return c;
}
// ── 빗방울 시뮬레이션 (카드마다 하나, 물 지도 폭 MW) ─────────────
const MW = 240;
class Sim {
  constructor(mw, mh, p, seed) {
    this.mw = mw; this.mh = mh; this.p = p; this.r = rng(((seed || 1) ^ 0x7a1e) >>> 0); this.k = mw / 180; this.t = 0;
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    this.map = mk(mw, mh); this.mx = this.map.getContext('2d');
    this.mist = mk(mw, mh); this.ms = this.mist.getContext('2d');
    this.fog = mk(mw >> 1, mh >> 1); this.fx = this.fog.getContext('2d');
    this.fogInit();
    const n = (mw * mh / 900 * p.mist) | 0; for (let i = 0; i < n; i++) this.dot();
    this.drops = []; for (let i = 0; i < p.n; i++) this.spawn(true);
    for (let i = 0; i < 240; i++) this.step(1 / 30);   // 처음부터 비가 한동안 내린 창 (정지 그림 · 썸네일도 같은 모습)
  }
  sp(r) { return SPR[Math.max(0, Math.min(15, Math.round(r / this.mw / .09 * 16 - .5)))]; }
  pos() {   // 방울 자리 (가장자리 · 아래 · 위에 더 많이)
    const r = this.r, m = this.p.mk; let x = r() * this.mw, y = r() * this.mh;
    if (m === 1) for (let i = 0; i < 6; i++) { const dx = Math.abs(x / this.mw - .5) * 2, dy = Math.abs(y / this.mh - .5) * 2; if (Math.max(dx, dy) > .55 || r() < .15) break; x = r() * this.mw; y = r() * this.mh; }
    else if (m === 2) y = this.mh * (1 - r() * r());
    else if (m === 3) y = this.mh * r() * r();
    return [x, y];
  }
  dot() { const r = this.r, s = (.6 + r() * r() * 1.8) * this.p.ms * this.k, [x, y] = this.pos(); this.ms.drawImage(this.sp(s), x - s, y - s, s * 2, s * 2.1); }
  spawn(init) {
    const r = this.r, p = this.p, k = this.k, rad = (p.r0 + (p.ii === 2 ? Math.pow(r(), 1.5) : r() * r()) * (p.r1 - p.r0)) * k, [x, y] = this.pos();
    this.drops.push({ g: 1, x, y: init ? y : Math.min(y, this.mh * .9), r: rad, vy: 0, slip: r() < p.sl * .3 ? 1 : 0, wob: r() * 6, ly: 0 });
  }
  fogInit() {
    const p = this.p, x = this.fx, W = this.fog.width, H = this.fog.height, r = this.r; if (!p.fog) return;
    if (p.fg) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.fg === 1 ? '#fff' : 'rgba(255,255,255,.12)'); g.addColorStop(.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, p.fg === 1 ? 'rgba(255,255,255,.12)' : '#fff'); x.fillStyle = g; } else x.fillStyle = '#fff';
    x.fillRect(0, 0, W, H);
    if (!p.wipe) return;
    x.save(); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.strokeStyle = '#000'; x.fillStyle = '#000';
    if (p.wipe === 1) { const y0 = .38 + r() * .12; x.lineWidth = H * .13; x.beginPath(); x.moveTo(W * .14, H * (y0 + .06)); x.bezierCurveTo(W * .4, H * (y0 - .02), W * .62, H * (y0 + .08), W * .86, H * (y0 - .02)); x.stroke();
      x.lineWidth = H * .09; x.beginPath(); x.moveTo(W * .2, H * (y0 + .19)); x.bezierCurveTo(W * .45, H * (y0 + .15), W * .6, H * (y0 + .22), W * .8, H * (y0 + .15)); x.stroke(); }
    else if (p.wipe === 2) { x.beginPath(); x.ellipse(W * (.42 + r() * .16), H * (.4 + r() * .14), W * .27, W * .27, 0, 0, 7); x.fill(); }
    else { x.lineWidth = W * .022; for (let i = 0; i < 4; i++) { const x0 = W * (.18 + i * .19 + (r() - .5) * .06), y0 = H * (.2 + r() * .15); x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0 + W * (r() - .5) * .1, y0 + H * .15, x0 + W * (r() - .5) * .1, y0 + H * .3, x0 + W * (r() - .5) * .06, y0 + H * (.38 + r() * .15)); x.stroke(); } }
    x.restore(); blurCv(this.fog, p.wipe === 3 ? 1 : 2.6);   // 닦은 자국 가장자리를 부드럽게
  }
  step(dt) {
    const p = this.p, r = this.r, k = this.k, D = this.drops; this.t += dt;
    for (let sn = Math.floor(p.sp * dt + r()); sn > 0 && D.length < p.n * 2; sn--) {   // 새 방울이 톡: 작게 맺혔다 커지고, 둘레에 아주 작은 물방울이 튀어요 (244차: 한 번에 여러 개)
      this.spawn(false); const d = D[D.length - 1]; d.g = 0;
      for (let i = 0, n = (p.ii === 2 ? 5 + r() * 6 : 2 + r() * 4) | 0; i < n; i++) { const a = r() * 6.28, ds = d.r * (1.4 + r() * 1.6), s = d.r * (.12 + r() * .12); this.ms.drawImage(this.sp(s), d.x + Math.cos(a) * ds - s, d.y + Math.sin(a) * ds - s, s * 2, s * 2.1); }
    }
    for (const d of D) if (d.g < 1) d.g = Math.min(1, d.g + dt / .12);
    if (p.ii === 2) {   // 소나기: 가끔 바람이 불듯 흐르는 방울이 옆으로 쏠렸다 돌아와요
      if (!this.gt) this.gt = this.t + 3 + r() * 5;
      if (this.t > this.gt) { this.gs = this.t; this.gd = r() < .5 ? -1 : 1; this.gt = this.t + 4 + r() * 6; }
    }
    const gu = this.gs != null && this.t - this.gs < 1.2 ? Math.sin((this.t - this.gs) / 1.2 * Math.PI) * this.gd : 0;
    for (let i = 0; i < 3 * p.mist; i++) if (r() < .5 * dt * 30) this.dot();   // 고운 물방울이 다시 맺혀요
    for (const d of D) {
      if (!d.slip && d.r > p.r0 * k * 1.3 && r() < p.sl * dt * .25 * (d.r / k / 3)) d.slip = 1;
      if (!d.slip) continue;
      const tv = p.v * k * (5 + d.r / k * 5); d.vy += (tv - d.vy) * Math.min(1, dt * 2); if (r() < dt * .5) d.vy *= .3;
      d.y += d.vy * dt; d.x += Math.sin(this.t * .9 + d.wob) * .05 * k + (p.wd + gu * .2) * d.vy * dt * .35;
      this.ms.globalCompositeOperation = 'destination-out'; this.ms.fillRect(d.x - d.r * .55, d.y - d.r * 1.2, d.r * 1.1, d.r * .9); this.ms.globalCompositeOperation = 'source-over';   // 지나간 길은 고운 물방울이 쓸려요
      if (d.y - d.ly > d.r * 1.6) { d.ly = d.y; if (r() < .75) { const s = d.r * (.18 + r() * .14); this.ms.drawImage(this.sp(s), d.x - s + (r() - .5) * d.r * .3, d.y - d.r * 1.5 - s, s * 2, s * 2.2); d.r *= .985; } }
    }
    if (p.fog) { this.fx.fillStyle = `rgba(255,255,255,${.012 * dt})`; this.fx.fillRect(0, 0, this.fog.width, this.fog.height); }   // 닦은 자리도 아주 천천히 다시 흐려져요
    const cap = p.r1 * k * 1.12;   // 합쳐도 이 크기까지만 (카드 폭 5% 안) — 넘치면 흘러내려요
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const a = D[i], b = D[j]; if (!a.r || !b.r) continue;
      if (Math.abs(a.x - b.x) < (a.r + b.r) && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * .7) {
        const big = a.r >= b.r ? a : b, sm = big === a ? b : a, nr = Math.hypot(a.r, b.r); big.r = Math.min(nr, cap); if (nr > cap * .95) big.slip = 1;
        big.slip = big.slip || sm.slip; big.vy = Math.max(big.vy, sm.vy); sm.r = 0;
      }
    }
    this.drops = D.filter(d => d.r > 0 && d.y < this.mh + d.r * 2 && d.x > -d.r * 2 && d.x < this.mw + d.r * 2);
    while (this.drops.length < p.n * .6) this.spawn(false);
  }
  compose() {
    const x = this.mx; x.clearRect(0, 0, this.mw, this.mh); x.drawImage(this.mist, 0, 0);
    for (const d of this.drops) { const R = d.r * (d.g < 1 ? .3 + .7 * d.g : 1); x.drawImage(this.sp(R), d.x - R, d.y - R * (d.slip ? 1.25 : 1.05), R * 2, R * (d.slip ? 2.5 : 2.1)); }
    return this.map;
  }
}

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D S,B,M,F; uniform vec2 R; uniform float TM,FOG,AMT,CON,SAT,BOK,FON; uniform vec3 A,C;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gn(vec2 p){vec2 i=floor(p);vec2 c=i+.5+.35*(vec2(h(i),h(i+7.))-.5);return smoothstep(.5,.0,length(p-c))*(h(i+3.)-.5);}
vec3 grade(vec3 c){float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,SAT);c=(c-.5)*CON+.5;vec3 t=mix(A,C,smoothstep(0.,1.,l));return mix(c,t*(l/max(dot(t,vec3(.299,.587,.114)),.05)),AMT*.85);}
void main(){
  vec2 q=vUv; vec4 w=texture2D(M,q); float a=smoothstep(.08,.75,w.a);
  vec2 n=(w.rg-.5)*2.; float rad=w.b*.09; float z=sqrt(max(0.,1.-dot(n,n)));
  vec3 bl=texture2D(B,q).rgb, bg=bl;
  if(BOK>.5){float l=dot(bg,vec3(.3,.6,.1));bg+=bg*smoothstep(.6,.95,l)*.25;}
  vec2 rq=q-n*(1.+.6*dot(n,n))*vec2(1.,R.x/R.y)*rad*4.5;   // 방울 속 = 바깥 풍경이 작게 거꾸로
  rq=clamp(rq,.001,.999);
  vec3 dc=mix(texture2D(S,rq).rgb,texture2D(B,rq).rgb,.25)*1.06;
  float edge=pow(1.-z,2.6); dc*=mix(1.,.68,edge); dc=mix(dc,bl,.12);
  vec3 L=normalize(vec3(-.4,-.6,.7)); dc+=pow(max(dot(normalize(vec3(n,z+.2)),L),0.),70.)*.22;
  dc+=smoothstep(.75,1.,1.-z)*.06+smoothstep(.3,.9,n.y)*smoothstep(.2,.9,1.-z)*.12;
  vec3 c=mix(bg,dc,a);
  if(FON>.5){vec3 fc=vec3(.8,.81,.83)*(.55+.45*dot(bl,vec3(.33)));c=mix(c,fc,FOG*texture2D(F,q).a);}   // 김은 안쪽 = 방울까지 덮어요
  vec3 rf=vec3(1.,.86,.66)*.075*smoothstep(.95,0.,length((q-vec2(.02,.02))*vec2(1.,1.25)))+vec3(.8,.85,1.)*.03*smoothstep(.5,0.,abs(q.x+(1.-q.y)*.6-1.15)*3.);
  c=1.-(1.-c)*(1.-rf);   // 방 안 불빛이 유리에 아주 옅게
  c=grade(c);
  float l=dot(c,vec3(.3,.6,.1)); vec2 g=gl_FragCoord.xy*(720./max(R.x,1.)); float tt=floor(TM*4.);
  c+=(gn(g/1.6+tt*17.)*.6+gn(g/2.7-tt*9.)*.4)*.07*smoothstep(0.,.35,l)*smoothstep(1.,.6,l);   // 고운 필름 입자
  vec2 v=q-.5; c*=1.-dot(v,v)*.35;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
let G = null, GEN = 0;
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 끊기면 다음 그리기에서 새로
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    const u = {}; ['S', 'B', 'M', 'F', 'R', 'TM', 'FOG', 'AMT', 'CON', 'SAT', 'BOK', 'FON', 'A', 'C'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    G = { cv, g, u, mt: newTex(g), ft: newTex(g), vs: newTex(g), vb: newTex(g) };
    g.uniform1i(u.S, 0); g.uniform1i(u.B, 1); g.uniform1i(u.M, 2); g.uniform1i(u.F, 3);
  } catch (e) { console.warn('rainwin gl', e); G = false; }
  return G;
}
function newTex(g) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; }
const up = (g, unit, t, src) => { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); };
// 한 장면: ts · tb = 사진(또는 영상 장면) 텍스처, sim = 빗방울
function draw(W, H, pi, sim, ts, tb, t) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H);
  up(g, 0, ts); up(g, 1, tb); up(g, 2, R.mt, sim.compose());
  const p = sim.p, P = PAL[pi]; if (p.fog) up(g, 3, R.ft, sim.fog); else up(g, 3, R.ft);
  g.uniform2f(u.R, W, H); g.uniform1f(u.TM, t); g.uniform1f(u.FOG, p.fog); g.uniform1f(u.FON, p.fog ? 1 : 0); g.uniform1f(u.BOK, p.bok);
  g.uniform1f(u.AMT, P[3]); g.uniform1f(u.CON, P[4]); g.uniform1f(u.SAT, P[5]); g.uniform3fv(u.A, col(P[1])); g.uniform3fv(u.C, col(P[2]));
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  return cv;
}

// ── 사진 · 흐린 사진 · 사진이 없을 때의 밤 불빛 ──────────────────
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
function fitPhoto(o, W, H, b) {
  const im = o.img, iw = im.naturalWidth, ih = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, Math.floor((W - w) * (b?.x ?? 50) / 100) - 1, Math.floor((H - h) * (b?.y ?? 50) / 100) - 1, Math.ceil(w) + 2, Math.ceil(h) + 2);
  return c;
}
// 효과만: 비 오는 밤 창밖처럼 흐린 불빛 몇 개
function blankSrc(W, H, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(((seed || 1) ^ 0x51a7) >>> 0);
  const lin = x.createLinearGradient(0, 0, 0, H); lin.addColorStop(0, '#5d6878'); lin.addColorStop(.6, '#262b36'); lin.addColorStop(1, '#14161c'); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  const L = ['#ffc070', '#ffd9a0', '#9fd0ff', '#ff8fb0', '#ffe6b8'];
  for (let i = 0; i < 9; i++) { const cx = W * r(), cy = H * (.35 + r() * .5), R = Math.max(W, H) * (.03 + r() * .09), g = x.createRadialGradient(cx, cy, 0, cx, cy, R), k = L[i % L.length]; g.addColorStop(0, k + 'ee'); g.addColorStop(.4, k + '66'); g.addColorStop(1, k + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  return c;
}
// 흐린 사진 (작게 줄여서 한 번만)
function blurOf(src, w, c = document.createElement('canvas'), fk = 1, dv = 60) {
  const h = Math.max(2, Math.round(w * src.height / src.width)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'); const m = w / 12; x.drawImage(src, -m, -m * h / w, w + m * 2, h + m * 2 * h / w); return blurCv(c, Math.max(1, w / dv * fk));   // 244차: 흐림 2배 (카드 폭 약 3.5%), 김 서린 창 계열은 더
}
// 방울 속 사진: 조금 작게 (방울 안에서 줄어 보여서 결이 깨지지 않게)
function sharpOf(src, w, c = document.createElement('canvas')) { const h = Math.round(w * src.height / src.width); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c; }

// ── 글 (컬러 글로우와 같은 글자 층) ──────────────────────────
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<span[^>]*class="stk"[^>]*data-st="([^"]+)"(?:[^>]*data-v="(l)")?[^>]*>.*?<\/span>/gi, (m, n, v) => `\u0001${n}${v ? '|l' : ''}\u0002`).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SZK = { xs: .7, s: .85, m: 1, l: 1.18, xl: 1.36 }, LHK = { s: .88, m: 1, l: 1.18 };
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : '#ffffff', fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'c']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][2]}`;
  return `<section class="pg" data-i="0"><div class="tx${lumOf(ink) < .45 ? ' dk' : ''}" data-v="${a.v || 't'}" style="${st}">${tt ? `<div class="ttl"${fa}>${esc(tt)}</div>` : ''}<div class="body"${fa}>${esc(bd).replace(/\n/g, '<br>').replace(/\u0001([^\u0002|]+)(\|l)?\u0002/g, (m, n, v) => `<span class="stk" data-st="${n}"${v ? ' data-v="l"' : ''}></span>`)}</div></div></section>`;
}
function syncText(el) {
  const c = el._c, h = textHtml(c); if (h === el._th) return; el._th = h;
  const pg = el.querySelector('.pg'), t = document.createElement('div'); t.innerHTML = h;
  if (pg) pg.replaceWith(t.firstElementChild); else el.appendChild(t.firstElementChild);
  hydrate(el);
  el.classList.toggle('hast', !!el.querySelector('.ttl')); el.classList.toggle('non', c.nOn === false && (!!titleOf(c) && c.tOn !== false || c.tOn === false));
  if (c.tmp) el.dataset.mp = c.tmp; else delete el.dataset.mp;
  if (c.bg?.vd) { VSP = spdOf(c)[2]; VBL = +(c.rbl ?? 1); }
}
function fitTitle(el) {
  const t = el.querySelector('.ttl'); if (!t) return; t.style.fontSize = '';
  const lh = parseFloat(getComputedStyle(t).lineHeight) || 1; let f = parseFloat(getComputedStyle(t).fontSize), f0 = f;
  for (let i = 0; i < 6 && t.offsetHeight > lh * 2.2 && f > f0 * .65; i++) { f *= .9; t.style.fontSize = f + 'px'; }
}

// 영상: 장면마다 같은 효과 ('rwn-…' 이름이면 무엇이든, filters.js addResolver). 빗방울은 필터 이름마다 하나씩 계속 흘러요
const VF = new Map(), VSIM = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: src => {
    const R = gl(); if (!R) return src;
    const W = src.width, H = src.height, mh = Math.round(MW * H / W), key = id + '|' + W + 'x' + H, now = performance.now();
    let s = VSIM.get(key); if (!s) { s = { sim: new Sim(MW, mh, simP(q[1], q[2]), 7), t: now, cs: document.createElement('canvas'), cb: document.createElement('canvas') }; VSIM.set(key, s); if (VSIM.size > 6) VSIM.delete(VSIM.keys().next().value); }
    s.sim.step(Math.min(.1, (now - s.t) / 1000) * VSP); s.t = now;
    up(R.g, 0, R.vs, sharpOf(src, Math.min(480, W), s.cs)); up(R.g, 1, R.vb, blurOf(src, 100, s.cb, s.sim.p.fog ? 1.35 : 1, BLUR[VBL]?.[2] || 60));
    return draw(W, H, q[0], s.sim, R.vs, R.vb, now / 1000) || src;
  } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function rainwin(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd crwn mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : '#262b36'; }
  if (c.bg?.vd) VSP = spdOf(c)[2];
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const fkOf = c => simP(parse(c)[1], 0).fog ? 1.35 : 1;
const dvOf = c => blvOf(c)[2];
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c); return JSON.stringify([cv.width, cv.height, c.seed, fkOf(c), dvOf(c), s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 텍스처 두 장(방울 속 · 흐린 바깥)은 바뀔 때만 다시 올려요
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k && el._ts && el._txg === GEN) return [el._ts, el._tb];
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height, g = R.g;
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 720), Math.min(H, Math.round(720 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W), c.seed);
  if (el._ts && el._txg === GEN) { g.deleteTexture(el._ts); g.deleteTexture(el._tb); }
  el._ts = newTex(g); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, sharpOf(src, Math.min(480, src.width)));
  el._tb = newTex(g); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, blurOf(src, 180, undefined, fkOf(c), dvOf(c)));
  el._txg = GEN; el._lk = k; return [el._ts, el._tb];
}
// 빗방울 (카드 · 섞는 방식 · 빗방울 칸 · 비율이 바뀌면 새로)
function simOf(el, cv) {
  const q = parse(el._c), mh = Math.round(MW * cv.height / cv.width), k = [q[1], q[2], mh, el._c.seed].join('|');
  if (el._sk !== k) { el._sim = new Sim(MW, mh, simP(q[1], q[2]), el._c.seed); el._sk = k; }
  return el._sim;
}
function paint(el, t = 0) {
  const cv = el.querySelector('.gcv'); if (!cv) return;
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const tx = texOf(el), out = tx && draw(W, H, parse(el._c)[0], simOf(el, cv), tx[0], tx[1], t);
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; if (el._eb !== el.style.background) { try { const d = x.getImageData(1, cv.height >> 1, 1, 1).data; el.style.background = `rgb(${d[0]},${d[1]},${d[2]})`; el._eb = el.style.background; } catch (e) {} } }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = '#262b36'; x.fillRect(0, 0, W, H); } cv._drawn = 1; }
  el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만 (초당 30번). 멈추면 그 장면 그대로, 다시 오면 이어서 흘러요 (유형 A)
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    const dt = Math.min(.1, (now - (lastT || now)) / 1000); lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); if (el._ts && G && el._txg === GEN) { G.g.deleteTexture(el._ts); G.g.deleteTexture(el._tb); } el._ts = el._tb = null; el._sim = null; el._sk = null; continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { el._on = 0; continue; }
      const sp = spdOf(el._c)[2]; if (!sp && el._t1) continue;
      el._t1 = 1;
      const cv = el.querySelector('.gcv'); if (cv && el._on && sp) simOf(el, cv).step(dt * sp);
      el._on = 1; el._tt = (el._tt || 0) + dt * sp;
      paint(el, el._tt);
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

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
  const want = Math.min(900, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));   // 방울 · 김은 부드러워서 900 폭이면 충분 (아이폰 속도)
  if (Math.abs(cv.width - want) / want > .15 || Math.abs(cv.height / cv.width - ar) > .01) resize(cv, want, Math.round(want * ar));
  if (ready(el._c)) paint(el, el._tt || 0);
}

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서
const TH = new Map(), TSIM = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, c?.seed);
  const sk = q[1] + '|' + q[2]; let sim = TSIM.get(sk); if (!sim) { sim = new Sim(150, 150, simP(q[1], q[2]), 7); TSIM.set(sk, sim); }
  if (!R.th) R.th = [newTex(R.g), newTex(R.g)];
  up(R.g, 0, R.th[0], sharpOf(src, 192)); up(R.g, 1, R.th[1], blurOf(src, 64, undefined, simP(q[1], 0).fog ? 1.35 : 1));
  const out = draw(192, 192, q[0], sim, R.th[0], R.th[1], 1.2); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '창밖이 흐려질수록 마음은 조금 선명해져요.', title: '비 오는 날의 기록', seed: 7, ratio: '45', font: 'notoserif', align: { h: 'c', v: 't' }, bg: { id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 70, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 70, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'rainwin', name: '레이니 윈도우', info: '방 안에서 비 오는 창밖을 보는 카드 · 섞는 방식 20 · 색 조합 20 · 빗방울 4', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 0), bg: blankBg(), font: 'notoserif', align: { h: 'c', v: 't' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => rainwin(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 새로, 빗방울 칸(사용자가 고른 세기)은 그대로
  shuffle: c => { const [p, m, r] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, r); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  bopts: BLUR.map(b => ({ id: b[0], name: b[1] })), bopKey: 'rbl', bopDef: '1', bopLabel: '배경 흐림', bopIcon: 'blur',   // 247차: 배경 탭 기본 필터 자리 = 배경 흐림 (셔플해도 그대로)
  pats: RAINS, patOf: rainOf, patFid: rainFid, patLabel: '빗방울', patIcon: 'rain',   // 243차: 네 번째 점선 칸 = 빗방울 세기 (그림 없는 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '비 내리는 창만 남겼어요', noPhotoTag: '창만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
