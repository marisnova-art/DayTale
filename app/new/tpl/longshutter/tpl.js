// 템플릿 틀: 롱 셔터 (Long Shutter · 이펙트, 12-10 188차). 앤드류 레퍼런스 = 사진의 한 줄을 골라 넓게 늘이는 코드 → 느낌만
// 내 사진 · 영상의 세로줄(또는 가로줄) 하나를 넓은 띠로 길게 늘여, 셔터를 오래 연 듯한 줄무늬를 만들어요. 섞는 방식 20 × 색 조합 20
// 움직임 3 (앤드류, 이 템플릿만): 번지고 멈춤 (기본, 원본처럼) · 번졌다 돌아옴 · 계속 반복 = 효과 탭 네 번째 점선 칸. 정지 그림 · 썸네일 = 다 번진 모습
// 값: c.filter = 'lsh-<색>-<섞기>-<움직임>' (영상은 같은 이름의 필터, 늘 다 번진 채로) · c.gsp = 속도 (쓸고 지나가는 빠르기)
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요. 띠 배치는 1024×1 텍스처 (섞는 방식 · 카드 시드마다 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/longshutter/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 노란 건물 · 바다 사진, 제미나이 마크는 지웠어요)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .6], ['mid', '보통', 1], ['fast', '빠르게', 1.6]];   // 쓸고 지나가는 빠르기 (1 = 1.6초)
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];

// 색 조합 20 [이름, 어두운 쪽 색, 밝은 쪽 색, 세기 (0 = 원래 색, 1 = 흑백)]
export const PAL = [['원본', '#000000', '#ffffff', 0], ['골든 아워', '#3a1d0a', '#ffd38a', .45], ['블루 아워', '#0a1a3a', '#9cc8ff', .45], ['바랜 필름', '#2a2a3a', '#f3e6c8', .4], ['흑백', '#000000', '#ffffff', 1],
  ['세피아', '#2a1a0c', '#f0d2a0', .7], ['민트', '#0c2a24', '#c8ffe8', .4], ['로즈', '#2a0c18', '#ffc8dc', .4], ['네온 핑크', '#1a0030', '#ff5ad8', .55], ['라임', '#102000', '#e8ff70', .45],
  ['앰버', '#2a1000', '#ffb347', .5], ['딥 블루', '#000a30', '#4f8bff', .55], ['라벤더', '#1c1430', '#e0d0ff', .4], ['코랄', '#2a0c08', '#ff9a80', .45], ['틸·오렌지', '#003038', '#ffb070', .5],
  ['올리브', '#1a1c08', '#e0dca0', .45], ['새벽', '#1a1838', '#ffd8e0', .4], ['노을', '#300818', '#ffb060', .55], ['크림', '#3a3028', '#fff6e6', .3], ['시안', '#002030', '#70f0ff', .5]];
// 섞는 방식 20 [이름, 방향(0 가로로 늘임 · 1 세로로 늘임), 줄 고르기(0 무작위 · 1 한 곳에 모임 · 2 물결 · 3 복합), 띠 굵기(0 가늘게 · 1 보통 · 2 넓게), 남는 사진(0 없음 · 1 가운데 창 · 2 반만 · 3 가운데 띠만 늘임), 거울]
const MIXD = [['긴 노출', 0, 0, 1, 0, 0], ['빛줄기', 0, 1, 2, 0, 0], ['물결 셔터', 0, 2, 1, 0, 0], ['바람결', 0, 3, 0, 0, 0], ['세로 셔터', 1, 0, 1, 0, 0],
  ['쏟아지는 빛', 1, 1, 2, 0, 0], ['세로 물결', 1, 2, 1, 0, 0], ['빗줄기', 1, 3, 0, 0, 0], ['창 너머', 0, 0, 1, 1, 0], ['세로 창', 1, 1, 1, 1, 0],
  ['반쯤 열린 셔터', 0, 0, 1, 2, 0], ['위아래 반', 1, 3, 1, 2, 0], ['가는 결', 0, 0, 0, 0, 0], ['넓은 띠', 0, 0, 2, 0, 0], ['거울 셔터', 0, 0, 1, 0, 1],
  ['가운데 띠', 1, 0, 1, 3, 0], ['세로 띠', 0, 1, 1, 3, 0], ['흐르는 빛', 0, 2, 0, 0, 0], ['잔물결', 1, 2, 0, 0, 0], ['긴 여운', 0, 3, 2, 0, 1]];
export const MIX = MIXD.map(m => m[0]);
// 움직임 3 (효과 탭 네 번째 칸)
export const PLAY = ['번지고 멈춤', '번졌다 돌아옴', '계속 반복'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const PLAYS = PLAY.map((m, i) => ({ id: 'q' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 긴 노출 원본 · 창 너머 블루 아워 · 빛줄기 골든 아워
const EXF = { 7: [0, 0, 0], 21: [2, 8, 1], 35: [1, 1, 2] }, EXT = { 7: '늦은 오후의 바다', 21: '조용한 길', 35: '오늘의 빛' };
const fid = (p, m, k) => `lsh-${p}-${m}-${k}`;
const parseId = id => { const m = /^lsh-(\d+)-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(PLAY.length - 1, +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
export const playOf = c => PLAYS[parse(c)[2]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = parse(c); q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = parse(c); q[1] = num(id); return fid(...q); };
const playFid = (c, id) => { const q = parse(c); q[2] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = `attribute vec2 p; varying vec2 vu; void main(){ vu=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `precision highp float;
varying vec2 vu; uniform sampler2D T, PL; uniform float DIR, SW, WIN, MIR, TM, TA, NP; uniform vec3 A, B;
vec3 src(vec2 q){
  if(NP>.5){float t=TM*.35;float g=clamp(.5+.26*sin(q.x*3.1+t)*cos(q.y*2.3-t*.8)+.2*sin((q.x+q.y)*4.2-t*1.3)+.12*cos(q.x*7.-q.y*5.+t*.6),0.,1.);return mix(vec3(.05,.06,.12),vec3(1.,.8,.55),g*g)+vec3(.1,0.,.15)*g;}   // 사진 없이: 빛 덩어리
  return texture2D(T,q).rgb;
}
void main(){
  vec2 u=vu; float m=DIR<.5?u.x:u.y, cr=DIR<.5?u.y:u.x, mm=MIR>.5?abs(m-.5)*2.:m;
  vec4 pl=texture2D(PL,vec2(mm,.5)); float sp=(pl.r*65280.+pl.g*255.)/65535.; sp=clamp(sp+sin(TM*.3+pl.b*6.283)*.025*pl.a,0.,1.);   // 띠마다 고른 줄 (천천히 흔들려요)
  vec2 su=DIR<.5?vec2(sp,cr):vec2(cr,sp);
  float on=step(m,SW);   // 쓸고 지나간 곳까지만 번져요
  if(WIN>.5&&WIN<1.5) on*=1.-step(abs(u.x-.5),.2)*step(abs(u.y-.5),.17);
  else if(WIN>1.5&&WIN<2.5) on*=step(m,.5);
  else if(WIN>2.5) on*=step(abs(cr-.5),.17);
  vec3 c=src(on>.5?su:u); float l=dot(c,vec3(.299,.587,.114));
  if(TA>.99) c=vec3(l);
  else { vec3 gr=mix(A,B,smoothstep(0.,1.,l)); c=mix(c,gr,min(1.,TA*1.3)); c=clamp((c-.5)*(1.+.25*TA)+.5,0.,1.); }
  gl_FragColor=vec4(c,1.);
}`;
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처 · 띠 배치도 다시
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 끊기면 다음 그리기에서 새로
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const u = {}; ['T', 'PL', 'DIR', 'SW', 'WIN', 'MIR', 'TM', 'TA', 'NP', 'A', 'B'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), g.STATIC_DRAW);
    const ap = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ap); g.vertexAttribPointer(ap, 2, g.FLOAT, false, 0, 0);
    g.uniform1i(u.T, 0); g.uniform1i(u.PL, 1);
    G = { cv, g, u, pl: new Map(), vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('longshutter gl', e); G = false; }
  return G;
}
const newTex = (g, near) => { const t = g.createTexture(), f = near ? g.NEAREST : g.LINEAR; g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, f], [g.TEXTURE_MAG_FILTER, f], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// 띠 배치 (섞는 방식 · 시드마다 한 번): 1024칸마다 [고른 줄 16비트, 흔들림 위상, 흔들림 세기]
const N = 1024, WD = [[.003, .02], [.008, .09], [.03, .24]];
function plan(mi, seed) {
  const [, , pk, wd] = MIXD[mi], r = rng(((seed | 0) * 7919 + mi * 131 + 1) >>> 0), a = new Uint8Array(N * 4), f = .3 + r() * .4, ph = r() * 6.28; let pos = 0;
  while (pos < 1) {
    const len = WD[wd][0] + r() * (WD[wd][1] - WD[wd][0]);
    let sp = pk === 0 ? r() : pk === 1 ? f + (r() - .5) * .3 : pk === 2 ? .5 + .42 * Math.sin(pos * Math.PI * 5 + ph) : (Math.sin(pos * 7.3 + ph) * .5 + Math.sin(pos * 13.7 + 1.2) * .25 + .75) / 1.5;
    sp = Math.min(1, Math.max(0, sp)); const v = Math.round(sp * 65535), dp = Math.floor(r() * 255), da = Math.floor(120 + r() * 135);
    for (let i = Math.floor(pos * N); i < Math.min(N, Math.floor((pos + len) * N) + 1); i++) { a[i * 4] = v >> 8; a[i * 4 + 1] = v & 255; a[i * 4 + 2] = dp; a[i * 4 + 3] = da; }
    pos += len;
  }
  return a;
}
function planTex(R, mi, seed) {
  const k = mi + ':' + (seed | 0); let t = R.pl.get(k);
  if (!t) { const g = R.g; t = newTex(g, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, N, 1, 0, g.RGBA, g.UNSIGNED_BYTE, plan(mi, seed)); R.pl.set(k, t); if (R.pl.size > 24) { const [k0, t0] = R.pl.entries().next().value; g.deleteTexture(t0); R.pl.delete(k0); } }
  return t;
}
// 움직임: 시간(초, 속도 곱한 값) → 번진 정도 (0 사진 그대로 · 1 다 번짐). 쓸고 지나가는 시간 1.6초
const ez = x => x < .5 ? 2 * x * x : -1 + (4 - 2 * x) * x, cl = x => Math.max(0, Math.min(1, x)), DUR = 1.6, HOLD = 1.6, LEAD = .4;
export const swOf = (mode, t) => {
  if (mode === 0) return ez(cl((t - LEAD) / DUR));
  if (mode === 1) return t < LEAD + DUR + HOLD ? ez(cl((t - LEAD) / DUR)) : 1 - ez(cl((t - LEAD - DUR - HOLD) / DUR));
  const P = DUR * 2 + HOLD + .8, x = ((t % P) + P) % P; return x < DUR ? ez(x / DUR) : x < DUR + HOLD ? 1 : x < DUR * 2 + HOLD ? 1 - ez((x - DUR - HOLD) / DUR) : 0;
};
// 다 번질 때까지 (초): 계속 반복은 쓸고 지나간 직후부터
const SKIP = (c, q = parse(c)) => q[2] === 2 ? DUR : LEAD + DUR;
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요. sw = 번진 정도, t = 흔들림 시간
function draw(W, H, q, t, tex, img, sw = 1, np = 0, seed = 7) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi] = q, P = PAL[pi], [, dir, , , win, mir] = MIXD[mi];
  g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, planTex(R, mi, seed)); g.activeTexture(g.TEXTURE0);
  g.uniform1f(u.DIR, dir); g.uniform1f(u.SW, sw); g.uniform1f(u.WIN, win); g.uniform1f(u.MIR, mir); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np);
  g.uniform3fv(u.A, col(P[1])); g.uniform3fv(u.B, col(P[2])); g.uniform1f(u.TA, P[3]);
  g.drawArrays(g.TRIANGLES, 0, 6);
  return cv;
}

// ── 사진 · 사진이 없을 때의 그라데이션 ─────────────────────────
// 밝기 범위 (아래 3% · 위 3%): 작은 그림으로 재요
const LVC = document.createElement('canvas'); LVC.width = LVC.height = 32;
function levels(src) {
  try {
    const x = LVC.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, a = [];
    for (let i = 0; i < d.length; i += 4) a.push((.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255);
    a.sort((p, q) => p - q); const lo = a[Math.floor(a.length * .03)], hi = a[Math.floor(a.length * .97)];
    return hi - lo < .12 ? [Math.max(0, (lo + hi) / 2 - .3), Math.min(1, (lo + hi) / 2 + .3)] : [lo, hi];
  } catch { return [0, 1]; }
}
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
const noPh = c => !photoSrc(c) && !c?.bg?.vd ? 1 : 0;   // 185차: 효과만 = 셰이더가 빛 덩어리를 그려요
function fitPhoto(o, W, H, b) {
  const im = o.img, iw = im.naturalWidth, ih = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, Math.floor((W - w) * (b?.x ?? 50) / 100) - 1, Math.floor((H - h) * (b?.y ?? 50) / 100) - 1, Math.ceil(w) + 2, Math.ceil(h) + 2);
  return c;
}
// 사진 없이: 밝고 어두운 빛 덩어리 → 색 조합 그라데이션만 남아요
function blankSrc(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#1a1420'; x.fillRect(0, 0, W, H); return c;   // 사진 없이: 셰이더가 빛 덩어리를 그려요 (NP)
}

// ── 글 (컬러 글로우와 같은 글자 층) ──────────────────────────
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<span[^>]*class="stk"[^>]*data-st="([^"]+)"(?:[^>]*data-v="(l)")?[^>]*>.*?<\/span>/gi, (m, n, v) => `\u0001${n}${v ? '|l' : ''}\u0002`).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SZK = { xs: .7, s: .85, m: 1, l: 1.18, xl: 1.36 }, LHK = { s: .88, m: 1, l: 1.18 };
// 글자색을 안 골랐으면 흰색 (글자 그림자) — 아주 밝은 색 조합(모노 · 하늘 · 핑크)에 반전 맵이면 진하게
const autoInk = () => '#ffffff';
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : autoInk(c), fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][2]}`;
  return `<section class="pg" data-i="0"><div class="tx${lumOf(ink) < .45 ? ' dk' : ''}" data-v="${a.v || 'b'}" style="${st}">${tt ? `<div class="ttl"${fa}>${esc(tt)}</div>` : ''}<div class="body"${fa}>${esc(bd).replace(/\n/g, '<br>').replace(/\u0001([^\u0002|]+)(\|l)?\u0002/g, (m, n, v) => `<span class="stk" data-st="${n}"${v ? ' data-v="l"' : ''}></span>`)}</div></div></section>`;
}
function syncText(el) {
  const c = el._c, h = textHtml(c); if (h === el._th) return; el._th = h;
  const pg = el.querySelector('.pg'), t = document.createElement('div'); t.innerHTML = h;
  if (pg) pg.replaceWith(t.firstElementChild); else el.appendChild(t.firstElementChild);
  hydrate(el);
  el.classList.toggle('hast', !!el.querySelector('.ttl')); el.classList.toggle('non', c.nOn === false && (!!titleOf(c) && c.tOn !== false || c.tOn === false));
  if (c.tmp) el.dataset.mp = c.tmp; else delete el.dataset.mp;
}
function fitTitle(el) {
  const t = el.querySelector('.ttl'); if (!t) return; t.style.fontSize = '';
  const lh = parseFloat(getComputedStyle(t).lineHeight) || 1; let f = parseFloat(getComputedStyle(t).fontSize), f0 = f;
  for (let i = 0; i < 6 && t.offsetHeight > lh * 2.2 && f > f0 * .65; i++) { f *= .9; t.style.fontSize = f + 'px'; }
}

// 영상: 장면마다 같은 효과를 거는 필터 ('lsh-…' 이름이면 무엇이든, filters.js addResolver). 190차: 영상도 시작할 때 한 번 번져요 (움직임 방식 그대로)
const VF = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: (src, ctx) => { const t = vT(q, ctx); return draw(src.width, src.height, q, performance.now() / 1000, null, src, swOf(q[2], t)) || src; } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function longshutter(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd clsh mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : '#1a1420'; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c), q = parse(c); return JSON.stringify([cv.width, cv.height, s ? '' : q[0], c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 텍스처는 바뀔 때만 다시 올려요 (카드마다 하나)
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k && el._tx && el._txg === GEN) return el._tx;
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height, g = R.g;
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W));
  if (el._tx && el._txg === GEN) g.deleteTexture(el._tx);
  el._tx = newTex(g); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); el._lv = levels(src); el._txg = GEN;
  el._lk = k; return el._tx;
}
function paint(el, t = null) {   // t = null: 정지 그림 (다 번진 모습) · 숫자: 움직이는 중 (초)
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림 (영상이 멈추거나 시작될 때 바탕색 대신)
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const q = parse(el._c), k = spdOf(el._c)[2], live = t != null && k > 0, tx = texOf(el), out = tx && draw(W, H, q, live ? t : 0, tx, null, live ? swOf(q[2], t * k) : 1, noPh(el._c), el._c.seed);
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; if (el._eb !== el.style.background) { try { const d = x.getImageData(1, cv.height >> 1, 1, 1).data; el.style.background = `rgb(${d[0]},${d[1]},${d[2]})`; el._eb = el.style.background; } catch (e) {} }   /* 203차: 그린 뒤 카드 바탕 = 가장자리 색 (둥근 모서리 가장자리에 사진 · 검정이 1px 선처럼 비치지 않게) */ }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = '#1a1420'; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
  el._ms = performance.now() - t0;
}

// 190차 전개형 (앤드류): 사진에서 효과로 펼쳐지는 건 카드마다 처음 한 번만. 같은 카드 · 같은 값이면 다음부터는 펼쳐진 채로 이어가요.
// 꾸미기에서 값(색 · 섞는 방식 · 사진)을 바꾸면 다시 한 번 펼쳐요. 3/3에 들어가면 replay()로 한 번 더. 영상도 시작할 때 한 번
const DEV = new Map(), DEVV = new WeakMap(), REP = new Map();
const cardKey = c => c?.id || c;
const devKey = c => JSON.stringify([parse(c), photoSrc(c), c?.bg?.x, c?.bg?.y, c?.bg?.z, REP.get(cardKey(c)) || 0]);
const tOf = (el, now) => { const k = spdOf(el._c)[2] || 1; return (el._t0 ? (now - el._t0) / 1000 : el._acc || 0) + (el._sk || 0) / k; };
function devCheck(el, now) {
  const c = el._c, dk = devKey(c); if (el._dk === dk) return;
  el._dk = dk; el._sk = DEV.get(cardKey(c)) === dk ? SKIP(c) : 0; DEV.set(cardKey(c), dk); el._t0 = now; el._acc = 0;
}
// 영상: 이 영상(ctx)이 시작된 뒤 몇 초인지 (처음 본 영상이면 0부터, 이미 펼친 영상이면 펼쳐진 뒤부터)
const vT = (q, ctx) => { if (!ctx) return SKIP({}, q); const now = performance.now(); if (ctx._a0 == null) { const id = JSON.stringify(q); ctx._a0 = now; ctx._sk = DEVV.get(ctx.b || ctx) === id ? SKIP({ filter: '' }, q) : 0; DEVV.set(ctx.b || ctx, id); } return (now - ctx._a0) / 1000 + ctx._sk; };

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만 (초당 30번). 멈추면 처음 장면으로
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); if (el._tx && G) { G.g.deleteTexture(el._tx); el._tx = null; } continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._acc = (now - el._t0) / 1000; el._t0 = 0; } continue; }   // 180차: 멈추면 그 장면 그대로 (첫 장면으로 다시 그리지 않아요)
      if (!el._t0) el._t0 = now - (el._acc || 0) * 1000;
      devCheck(el, now);   // 190차
      if (!spdOf(el._c)[2] && el._t1) continue;
      el._t1 = 1;
      paint(el, tOf(el, now));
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
  if (ready(el._c)) paint(el, el._t0 || el._acc != null ? tOf(el, performance.now()) : null);
}

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192);
  const out = draw(192, 192, q, 0, null, src, 1, o.ok ? 0 : 1, c?.seed); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '바다 쪽으로 난 길을 오래 바라봤다. 빛이 길게 남은 오후였다.', title: '늦은 오후의 바다', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'longshutter', name: '롱 셔터', info: '내 사진 · 영상의 한 줄을 띠로 길게 늘여요 · 섞는 방식 20 · 색 조합 20 · 움직임 3', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 0), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => longshutter(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m, k] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, k); },   // 움직임은 그대로 (고른 재생 방식)
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PLAYS, patOf: playOf, patFid: playFid, patLabel: '움직임', patIcon: 'loop',   // 188차: 네 번째 점선 칸 = 움직임 (그림 없는 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '빛만 늘였어요', noPhotoTag: '빛만',
  tone: () => '#1a1420',
  perf: el => el._ms,
  replay: c => { REP.set(cardKey(c), (REP.get(cardKey(c)) || 0) + 1); },   // 190차: 3/3에서 전개를 한 번 더
  intro: c => SKIP(c),   // 190차: 펼쳐지는 데 걸리는 시간 (초, 보통 속도) — 나중 MP4 길이용
};
