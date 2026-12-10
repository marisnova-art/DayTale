// 템플릿 틀: 프래그먼츠 (Fragments · 이펙트, 12-10 187차). 앤드류 레퍼런스 = 사진이 조각으로 흩어졌다 다시 모이는 코드 → 느낌만
// 내 사진 · 영상이 칸 · 줄 · 알갱이 조각으로 흩어졌다 다시 모여요. 섞는 방식 20 (조각 모양 6 × 흩어짐 8) × 색 조합 20 (틈으로 보이는 바탕 · 사진 톤)
// 가장자리가 비지 않게 (앤드류): 밖으로 나간 조각은 반대편에서 들어오고, 긴 줄은 줄 안에서 그림만 미끄러져요. 안쪽 틈은 그대로
// 값: c.filter = 'frg-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도. 정지 그림 = 반쯤 흩어진 순간
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요. 조각은 사각형 여러 개를 한 번에 (모양 · 비율마다 한 번 만들어 둬요, 알갱이는 2,500개 이하)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/fragments/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 사막 노을 사진)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .6], ['mid', '보통', 1], ['fast', '빠르게', 1.6]];   // 흩어졌다 모이는 빠르기 (1 = 6초 한 바퀴)
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 틈으로 보이는 바탕, 사진 톤 색, 톤 세기(1 = 흑백)]
export const PAL = [['검정', '#0b0b0d', '#ffffff', 0], ['크림', '#f3ede2', '#fff4e0', .12], ['먹', '#1b1b1b', '#e8e4da', .2], ['네이비', '#0f1a33', '#9fc2ff', .18], ['와인', '#2a0a14', '#ff9fb2', .18],
  ['숲', '#0d2418', '#bff5c9', .16], ['모래', '#d9c6a5', '#ffe2b0', .15], ['라벤더', '#e4dcf5', '#d9c8ff', .2], ['민트', '#d6f5ea', '#bfffe6', .18], ['코랄', '#ff7a66', '#ffd0c4', .15],
  ['네온', '#0a0018', '#ff4fd8', .28], ['하늘', '#cfe6ff', '#cfe6ff', .18], ['레몬', '#fff27a', '#fff6b0', .12], ['차콜', '#2a2c30', '#d0d4da', .15], ['세피아', '#2a1d12', '#e8c48a', .55],
  ['흑백', '#111111', '#ffffff', 1], ['핑크', '#ffd1e0', '#ffb3cf', .2], ['오렌지', '#ff8a1f', '#ffd2a0', .18], ['딥 그린', '#06302a', '#7fffd4', .22], ['화이트', '#ffffff', '#ffffff', 0]];
// 섞는 방식 20 [이름, 조각 모양(0 칸 · 1 가로줄 · 2 세로줄 · 3 격자 · 4 섞임 · 5 알갱이), 흩어짐(0 흩뿌림 · 1 미끄러짐 · 2 블록 · 3 방사 · 4 물결 · 5 소용돌이 · 6 폭풍 · 7 색 갈라짐)]
const MIXD = [['흩어진 칸', 0, 0], ['미끄러진 줄', 1, 1], ['흘러내린 세로줄', 2, 1], ['깨진 블록', 0, 2], ['터지는 칸', 0, 3], ['물결 줄', 1, 4], ['소용돌이 칸', 0, 5], ['모래 폭풍', 5, 6], ['갈라진 색 줄', 1, 7], ['격자 흩뿌림', 3, 0],
  ['섞인 조각', 4, 2], ['퍼지는 알갱이', 5, 3], ['세로 물결', 2, 4], ['소용돌이 알갱이', 5, 5], ['폭풍 칸', 0, 6], ['세로 갈라짐', 2, 7], ['격자 블록', 3, 2], ['섞인 소용돌이', 4, 5], ['가로 터짐', 1, 3], ['흩날리는 알갱이', 5, 0]];
export const MIX = MIXD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 소용돌이 칸 · 미끄러진 줄 · 퍼지는 알갱이
const EXF = { 7: [0, 6], 21: [14, 1], 35: [3, 11] }, EXT = { 7: '작은 조각들', 21: '흩어진 오후', 35: '다시 모이는 하루' };
const fid = (p, m) => `frg-${p}-${m}`;
const parseId = id => { const m = /^frg-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = parse(c); q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = parse(c); q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = `attribute vec2 c; attribute vec4 r, n; uniform float P, MO, AS, BASE, S; varying vec2 vu; varying float vt;
void main(){
  vec2 ctr=r.xy+r.zw*.5, d=vec2(0.), to=vec2(0.); float ro=0., sc=1.; int m=int(MO+.5); float p=BASE>.5?0.:P;
  float hz=step(.99,r.z), vz=step(.99,r.w);   // 가로로 긴 줄 · 세로로 긴 줄
  if(m==0){d=(n.xy-.5)*2.*S;ro=(n.z-.5)*1.9;sc=.65+.35*n.w;}
  else if(m==1){if(vz>.5)d=vec2((n.y-.5)*.12*S,(ctr.x-.5)*2.6*S+(n.x-.5)*.3*S);else d=vec2((ctr.y-.5)*2.6*S+(n.x-.5)*.3*S,(n.y-.5)*.12*S);ro=(n.z-.5)*.08;}
  else if(m==2){float g=step(.7,n.x);d=g>.5?vec2((n.y-.5)*2.4*S,(n.z-.5)*.08*S):vec2((n.y-.5)*.1*S,(n.z-.5)*.5*S);ro=g*(n.w-.5)*.4;sc=g>.5?.75+.25*n.w:1.;}
  else if(m==3){vec2 q=(ctr-.5)*vec2(AS,1.);float l=length(q)+.001;d=q/l*l*S*2.2*(n.x*.5+.75)/vec2(AS,1.);ro=(n.y-.5)*1.5;sc=.75+.25*n.z;}
  else if(m==4){d=vec2((n.x-.5)*.3*S,sin(ctr.x*12.56+n.y*2.)*S*.9+(n.z-.5)*.2*S);ro=(n.w-.5)*.3;sc=.85+.15*n.y;}
  else if(m==5){vec2 q=(ctr-.5)*vec2(AS,1.);float a=atan(q.y,q.x),l=length(q),fo=smoothstep(0.,.55,2.*min(min(ctr.x,1.-ctr.x),min(ctr.y,1.-ctr.y))),sw=l*fo*1.5*3.14*2.4*S;vec2 nq=vec2(cos(a+sw),sin(a+sw))*l*(1.+.5*S*fo);d=(nq-q)/vec2(AS,1.);ro=sw;sc=.85+.15*n.x;}
  else if(m==6){d=(n.xy-.5)*3.*S;ro=n.z*6.28;sc=.55+.45*n.w;}
  else {d=vec2((ctr.y-.5)*2.*S,(n.y-.5)*.12*S);ro=(n.z-.5)*.1;}
  if(hz>.5){to.x=d.x;d.x=0.;ro=0.;sc=1.;} if(vz>.5){to.y=d.y;d.y=0.;ro=0.;sc=1.;}   // 긴 줄: 줄은 제자리, 그림만 줄 안에서 미끄러져요 (가장자리가 비지 않게)
  vec2 lp=(c-.5)*r.zw*mix(1.,sc,p)*vec2(AS,1.); float cs=cos(ro*p),sn=sin(ro*p); lp=mat2(cs,sn,-sn,cs)*lp; lp/=vec2(AS,1.);
  vec2 cc=ctr+d*p; cc=mix(fract(cc+.5*r.zw)-.5*r.zw,cc,step(.99,r.zw));   // 밖으로 나간 조각은 반대편에서 들어와요
  vec2 pos=cc+lp; vu=r.xy+c*r.zw-to*p; vt=step(.5,fract(n.w*7.));
  gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.,0.,1.);
}`;
const FS = `precision highp float;
varying vec2 vu; varying float vt; uniform sampler2D T; uniform float TA, AL, MO, P, BASE, NP, TM; uniform vec3 TN;
void main(){
  vec2 q=fract(vu); vec3 c;
  if(NP>.5){float t=TM*.35;float g=clamp(.5+.26*sin(q.x*3.1+t)*cos(q.y*2.3-t*.8)+.2*sin((q.x+q.y)*4.2-t*1.3)+.12*cos(q.x*7.-q.y*5.+t*.6),0.,1.);c=mix(TN*.18,TN,g*g)+vec3(.08)*g;}   // 사진 없이: 빛 덩어리
  else c=texture2D(T,q).rgb;
  float l=dot(c,vec3(.299,.587,.114));
  if(TA>.99)c=vec3(l); else c=mix(c,c*.5+TN*l*.75,TA);
  if(MO>6.5&&BASE<.5){vec3 k=vt>.5?vec3(1.,.25,.35):vec3(.2,.9,1.);c=mix(c,c*k*1.3,.45*P);}
  gl_FragColor=vec4(c,AL);
}`;
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처 · 조각도 다시
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 끊기면 다음 그리기에서 새로
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const u = {}; ['T', 'P', 'MO', 'AS', 'BASE', 'S', 'TA', 'AL', 'NP', 'TM', 'TN'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    const at = {}; ['c', 'r', 'n'].forEach(k => { at[k] = g.getAttribLocation(pr, k); g.enableVertexAttribArray(at[k]); });
    G = { cv, g, u, at, geo: new Map(), vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  } catch (e) { console.warn('fragments gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// 조각 만들기 (모양 · 카드 비율마다 한 번): [x, y, w, h] (0..1) — 맨 앞 하나는 사진 전체 (모여 있을 때)
function frags(shape, A) {
  const r = rng(0x5f1a + shape * 97), F = [], push = (x, y, w, h) => F.push([x, y, w, h]);
  const grid = (n, prob = 1) => { const cw = 1 / n, ch = cw * A; for (let y = 0; y < 1; y += ch) for (let x = 0; x < 1; x += cw) if (r() < prob) push(x, y, cw, Math.min(ch, 1 - y)); };
  const hl = (th, gap, prob = 1) => { for (let y = 0; y < 1; y += th + gap) if (r() < prob) push(0, y, 1, th); };
  const vl = (th, gap, prob = 1) => { for (let x = 0; x < 1; x += th + gap) if (r() < prob) push(x, 0, th, 1); };
  if (shape === 0) grid(28); else if (shape === 1) hl(.016, .004); else if (shape === 2) vl(.02, .005);
  else if (shape === 3) { hl(.008, .03); vl(.01, .035); }
  else if (shape === 4) { grid(14); hl(.012, .03, .6); vl(.015, .04, .6); }
  else { const n = 44, cw = 1 / n, ch = cw * A; for (let y = 0; y < 1; y += ch) for (let x = 0; x < 1; x += cw) { const s = cw * (.45 + r() * .8); push(x + r() * (cw - s * .5), y + r() * (ch - s * .5), s, s * A); } }   // 알갱이 2,500개 이하 (과부하 막기)
  const a = [], C = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];
  [[0, 0, 1, 1], ...F].forEach(f => { const nn = [r(), r(), r(), r()]; C.forEach(k => a.push(k[0], k[1], ...f, ...nn)); });
  return new Float32Array(a);
}
function geoOf(R, shape, A) {
  const k = shape + ':' + A.toFixed(2); let o = R.geo.get(k);
  if (!o) { const d = frags(shape, A), b = R.g.createBuffer(); R.g.bindBuffer(R.g.ARRAY_BUFFER, b); R.g.bufferData(R.g.ARRAY_BUFFER, d, R.g.STATIC_DRAW); o = { b, n: d.length / 10 }; R.geo.set(k, o); if (R.geo.size > 24) { const [k0, o0] = R.geo.entries().next().value; R.g.deleteBuffer(o0.b); R.geo.delete(k0); } }
  return o;
}
// 시간 → 흩어진 정도 (6초 한 바퀴: 모임 1 · 흩어짐 1.8 · 멈춤 .8 · 다시 모임 1.8 · 모임 .6). t = 0 은 반쯤 흩어진 순간 (정지 그림)
const ease = x => x < .5 ? 2 * x * x : -1 + (4 - 2 * x) * x;
export const phase = t => { t = ((t + 1.75) % 6 + 6) % 6; return t < 1 ? 0 : t < 2.8 ? ease((t - 1) / 1.8) : t < 3.6 ? 1 : t < 5.4 ? 1 - ease((t - 3.6) / 1.8) : 0; };
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요
function draw(W, H, q, t, tex, img, lv = [0, 1], np = 0) {
  const R = gl(); if (!R) return null; void lv;
  const { cv, g, u, at } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi] = q, P = PAL[pi], [, shape, mode] = MIXD[mi], A = W / H, o = geoOf(R, shape, A), bg = col(P[1]), p = phase(t), pe = 1 - Math.pow(1 - p, 3);
  g.clearColor(bg[0], bg[1], bg[2], 1); g.clear(g.COLOR_BUFFER_BIT);
  g.bindBuffer(g.ARRAY_BUFFER, o.b); [['c', 2, 0], ['r', 4, 2], ['n', 4, 6]].forEach(([k, sz, off]) => g.vertexAttribPointer(at[k], sz, g.FLOAT, false, 40, off * 4));
  g.uniform1i(u.T, 0); g.uniform1f(u.MO, mode); g.uniform1f(u.AS, A); g.uniform1f(u.S, .18); g.uniform1f(u.P, pe); g.uniform1f(u.NP, np); g.uniform1f(u.TM, t);
  g.uniform3fv(u.TN, col(P[2])); g.uniform1f(u.TA, P[3]);
  const ba = 1 - Math.min(1, p / .25); if (ba > 0) { g.uniform1f(u.BASE, 1); g.uniform1f(u.AL, ba); g.drawArrays(g.TRIANGLES, 0, 6); }   // 모여 있을 땐 사진 전체 (틈 없이)
  g.uniform1f(u.BASE, 0); g.uniform1f(u.AL, 1); g.drawArrays(g.TRIANGLES, 6, o.n - 6);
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
function blankSrc(W, H, pi, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), P = PAL[pi], r = rng(((seed || 1) ^ 0x51a7) >>> 0);
  const lin = x.createLinearGradient(0, 0, W * .3, H); lin.addColorStop(0, '#f4f4f4'); lin.addColorStop(1, '#2a2a2a'); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) { const cx = W * (.2 + r() * .6), cy = H * (.2 + r() * .6), R = Math.max(W, H) * (.25 + r() * .3), g = x.createRadialGradient(cx, cy, 0, cx, cy, R), k = i === 1 ? '#000000' : '#ffffff'; g.addColorStop(0, k + 'cc'); g.addColorStop(1, k + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  void P; return c;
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
  if (c.bg?.vd) VSP = spdOf(c)[2];
}
function fitTitle(el) {
  const t = el.querySelector('.ttl'); if (!t) return; t.style.fontSize = '';
  const lh = parseFloat(getComputedStyle(t).lineHeight) || 1; let f = parseFloat(getComputedStyle(t).fontSize), f0 = f;
  for (let i = 0; i < 6 && t.offsetHeight > lh * 2.2 && f > f0 * .65; i++) { f *= .9; t.style.fontSize = f + 'px'; }
}

// 영상: 장면마다 같은 효과를 거는 필터 ('frg-…' 이름이면 무엇이든, filters.js addResolver)
const VF = new Map(), VLV = { t: 0, v: [0, 1] };   // 영상 밝기 범위는 1초마다
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: src => { const n = performance.now(); if (!VLV.t || n - VLV.t > 1000) { VLV.t = n; VLV.v = levels(src); } return draw(src.width, src.height, q, n / 1000 * VSP, null, src, VLV.v) || src; } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function fragments(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cfrg mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
  if (c.bg?.vd) VSP = spdOf(c)[2];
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
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W), parse(c)[0], c.seed);
  if (el._tx && el._txg === GEN) g.deleteTexture(el._tx);
  el._tx = newTex(g); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); el._lv = levels(src); el._txg = GEN;
  el._lk = k; return el._tx;
}
function paint(el, t = 0) {
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림 (영상이 멈추거나 시작될 때 바탕색 대신)
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const tx = texOf(el), out = tx && draw(W, H, parse(el._c), t * spdOf(el._c)[2], tx, null, el._lv, noPh(el._c));
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; if (el._eb !== el.style.background) { try { const d = x.getImageData(1, cv.height >> 1, 1, 1).data; el.style.background = `rgb(${d[0]},${d[1]},${d[2]})`; el._eb = el.style.background; } catch (e) {} }   /* 203차: 그린 뒤 카드 바탕 = 가장자리 색 (둥근 모서리 가장자리에 사진 · 검정이 1px 선처럼 비치지 않게) */ }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = PAL[parse(el._c)[0]][1]; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
  el._ms = performance.now() - t0;
}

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
      if (!spdOf(el._c)[2] && el._t1) continue;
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

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  const out = draw(192, 192, q, 0, null, src); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '해가 지는 사막처럼, 오늘은 조각조각 흩어졌다가 천천히 다시 모였다.', title: '작은 조각들', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'fragments', name: '프래그먼츠', info: '내 사진 · 영상이 조각으로 흩어졌다 다시 모여요 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => fragments(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '조각만 남겼어요', noPhotoTag: '조각만',
  tone: c => PAL[parse(c)[0]][1],
  perf: el => el._ms,
};
