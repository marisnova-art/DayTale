// 템플릿 틀: 코발트 드림 (Cobalt Dream · 이펙트, 12-11 229차). 앤드류 레퍼런스 = 코발트 레버리 코드 (딥 코발트 필름 룩 + 따뜻한 색 보존) → 느낌만
// 핵심 = 한 가지 색만 남기는 단색 세상: 사진 전체가 깊은 한 색(코발트 · 울트라마린 · 인디고 …)으로 물들고, 고른 색 계열(따뜻한 색 · 빨강 · 핑크 …)만 원래 색으로 빛나요
// 블루 아워와 다른 점: 불빛이 숨 쉬는 대신, 모션 유형 B (전개형) = 원래 사진에서 시작해 가장자리부터 색이 잉크처럼 번져 들어오고, 남긴 색만 마지막에 반짝 살아난 뒤 멈춰요. 그다음엔 옅은 안개만 아주 천천히
// 앤드류 12-11: 레퍼런스의 그레인 막은 쓰지 않아요 (깨끗하게). 블룸은 남긴 색 주변에만 부드럽게
// 값: c.filter = 'cbd-<세상 색>-<남길 색>' (영상은 같은 이름의 필터, 늘 다 번진 모습) · c.gsp = 속도 (번지는 빠르기 · 안개) · 셔플 = 세상 색 · 남길 색
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/cdream/sample.webp';   // 기본 샘플 (12-11 앤드류가 보낸 비 오는 창가 장미 · 스탠드, Gemini · 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1], ['fast', '빠르게', 1.8]];
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1;

// 세상 색 20 [이름, 그림자, 가운데, 밝은 곳]
export const PAL = [
  ['코발트', '#0b1650', '#1f3fae', '#b9c8ff'], ['울트라마린', '#0a0c5a', '#2a2fd0', '#c8c6ff'], ['인디고', '#0d0b33', '#2e2a7a', '#c6c0ee'], ['미드나잇', '#050a1e', '#18306a', '#a8bce0'],
  ['딥 틸', '#031c22', '#0f5a66', '#a8e6e4'], ['에메랄드', '#031a12', '#0e5a3c', '#b4f0d2'], ['바이올렛', '#150a33', '#4a2a9a', '#dcc6ff'], ['라벤더', '#1a1430', '#5a4e9a', '#e6dcff'],
  ['버건디', '#220610', '#6a1430', '#f4c0c8'], ['세피아', '#1a1008', '#5a3e22', '#f0dcc0'], ['흑백', '#0a0a0a', '#555555', '#f0f0f0'], ['실버', '#12161c', '#5a6474', '#e8eef6'],
  ['스틸 블루', '#0e1a28', '#3a5878', '#d0e2f2'], ['프러시안', '#041428', '#0f3a6a', '#b0d4f0'], ['올리브', '#12140a', '#4a5028', '#e4e6c4'], ['로즈', '#2a0e1c', '#9a3a6a', '#ffd0e6'],
  ['선셋 오렌지', '#240c04', '#8a3a12', '#ffd2a8'], ['민트', '#0a1c18', '#3a8a76', '#d8fff2'], ['네온 퍼플', '#12042a', '#6a1ad0', '#f0c8ff'], ['모스', '#0c140c', '#345034', '#d0e4c8'],
];
// 남길 색 9 [이름, 색상 가운데(0~1, -1 = 자동), 폭, 따뜻한 색 전부?]   (섞는 방식 칸 = '남길 색')
// 자동 = 사진에서 가장 선명하고 눈에 띄는 색을 찾아서 남겨요 (기본 · 셔플)
const KEEP = [['자동', -1, 0, 0], ['따뜻한 색', 0, 0, 1], ['빨강', .0, .055, 0], ['주황', .075, .045, 0], ['노랑', .14, .05, 0], ['핑크', .9, .07, 0], ['초록', .3, .1, 0], ['파랑', .6, .09, 0], ['남기지 않음', 0, 0, 0]];
export const MIX = KEEP.map(k => k[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 코발트 따뜻한 색 / 인디고 빨강 / 딥 틸 노랑
const EXF = { 7: [0, 1], 21: [2, 2], 35: [4, 4] }, EXT = { 7: '비 오는 저녁', 21: '한 송이', 35: '창가의 불빛' };
const fid = (p, m) => `cbd-${p}-${m}`;
const parseId = id => { const m = /^cbd-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
// T = 사진, B1 = 작게 줄인 사진 (블룸), B2 = 더 작게 (안개)
const VS = 'attribute vec2 p;varying vec2 vu;void main(){vu=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 vu;uniform sampler2D T,B1,B2;uniform vec2 R;uniform float TM,DV,SD,KH,KW,KM,KA;uniform vec3 SH,MD,HI;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
float keepOf(vec3 c){vec3 h=hsv(c);float s=smoothstep(.16,.42,h.y)*smoothstep(.08,.22,h.z);
  if(KM>.5){float w=smoothstep(.02,.1,h.x)*(1.-smoothstep(.1,.17,h.x))+(1.-smoothstep(0.,.035,h.x))+smoothstep(.82,.88,h.x);return clamp(w,0.,1.)*s*clamp((c.r-c.b)*2.2,0.,1.);}
  float d=abs(h.x-KH);d=min(d,1.-d);return (1.-smoothstep(KW*.6,KW*1.4,d))*s;}
vec3 ramp(float t){return t<.5?mix(SH,MD,t*2.):mix(MD,HI,t*2.-1.);}
void main(){
  vec2 u=vu;float ar=R.x/R.y;float t=TM;
  vec3 c=texture2D(T,u).rgb,b=texture2D(B1,u).rgb,bb=texture2D(B2,u).rgb;
  float L=lm(c);
  // 단색 세상: 밝기는 그대로, 색만 한 가지로 (검정은 살짝 들어 올려 남색 · 깊은 색으로)
  float Lt=pow(L,1.06)*.96+.025;
  vec3 tone=ramp(clamp(Lt*1.15,0.,1.));
  vec3 mono=tone*(.42+Lt*1.25);
  mono=mix(mono,mono*1.08,smoothstep(.55,1.,L));
  // 남길 색: 원래 색을 조금 더 진하고 밝게
  float k=KA>0.?keepOf(c):0.,kb=KA>0.?keepOf(b):0.;
  vec3 kc=mix(vec3(L),c,1.22)*1.06;
  float kd=smoothstep(.72,1.,DV);   // 번짐이 끝날 때 살아나요
  float br=.94+.06*sin(t*.9);         // 다 번진 뒤엔 아주 살짝 숨 쉬어요
  vec3 col=mix(mono,kc,clamp(k*kd*1.15,0.,1.));
  // 블룸: 남긴 색 주변 · 밝은 곳만 부드럽게
  vec3 gl=max(b-vec3(.5),0.)*1.4;
  col+=mix(HI*.5,b,clamp(kb*1.4,0.,1.))*lm(gl)*(.45+kb*kd*.9)*br;
  col+=b*kb*kd*.22*br;
  // 안개: 그림자 쪽에만, 아주 천천히 흘러요
  float fg=vn(u*vec2(ar,1.)*2.2+vec2(t*.025,t*.012))*.6+vn(u*vec2(ar,1.)*5.+vec2(-t*.018,t*.02))*.4;
  col+=MD*(1.-L)*(.06+.07*fg);
  // 번져 들어오기 (B): 가장자리 → 가운데, 물결진 앞머리. 앞머리 바로 앞은 살짝 밝게 빛나요
  vec2 dd=abs(u-.5)*2.;dd.x*=mix(1.,ar,.25);float ed=max(dd.x,dd.y);
  float nz=vn(u*vec2(ar,1.)*4.+SD)*.55+vn(u*vec2(ar,1.)*11.+SD*2.)*.25;
  float F=DV*1.45-.15;
  float m=smoothstep(1.-F-.12,1.-F+.06,ed*.85+nz*.32);
  float rim=smoothstep(1.-F-.2,1.-F-.05,ed*.85+nz*.32)*(1.-m);
  vec3 o=mix(c,col,m)+HI*rim*.18*(1.-kd);
  // 남길 색이 살아나는 순간 한 번 반짝
  o+=kc*k*smoothstep(.72,.86,DV)*(1.-smoothstep(.86,1.,DV))*.35;
  o=min(o,1.)-max(o-1.,0.)*.0;
  vec2 vd=(vu-.5)*2.;o*=1.-.28*smoothstep(.6,1.4,length(vd*vec2(mix(1.,ar,.4),1.)))*m;
  gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
let SEED = 1;
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처도 다시 올려요
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 아이폰이 WebGL을 끊으면 다음 그리기에서 새로 만들어요
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    const u = {}; ['T', 'B1', 'B2', 'R', 'TM', 'DV', 'SD', 'KH', 'KW', 'KM', 'KA', 'SH', 'MD', 'HI'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    g.uniform1i(u.T, 0); g.uniform1i(u.B1, 1); g.uniform1i(u.B2, 2);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    G = { cv, g, u, vt: null };
  } catch (e) { console.warn('cdream gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const up = (g, t, src) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); };
const col = h => hex(h).map(v => v / 255);

// 작게 줄인 사진 두 장 (부드럽게 두 번에 나눠 줄여요 = 흐림)
function smalls(src, o = {}) {
  const W = src.width, H = src.height, mk = (w, h) => { const k = o[w] || (o[w] = document.createElement('canvas')); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } return k; };
  const h1 = Math.max(8, Math.round(64 * H / W)), a = mk(128, Math.round(128 * H / W)), b1 = mk(64, h1), b2 = mk(32, Math.max(4, Math.round(32 * H / W)));
  const ax = a.getContext('2d', { willReadFrequently: true }); ax.imageSmoothingQuality = 'high'; ax.drawImage(src, 0, 0, a.width, a.height);
  const bx = b1.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingQuality = 'high'; bx.drawImage(a, 0, 0, 64, h1);
  const cx = b2.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(b1, 0, 0, b2.width, b2.height);
  return { b1, b2, o };
}
// 자동: 작은 사진(64w)에서 색상 36칸 점수 = 그 칸의 선명함 합 × 평균 선명함 (넓게 깔린 배경보다 작고 쨍한 색이 이겨요)
// → 고를 때 세상 색과 비슷한 색상은 깎아요 (파란 세상에 파랑을 남기면 티가 안 나서). 선명한 색이 거의 없으면 따뜻한 색 전부
const AK = new WeakMap(), AN = 36;
function autoKeep(b1) {
  if (AK.has(b1) && !b1._live) return AK.get(b1);
  let d; try { d = b1.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, b1.width, b1.height).data; } catch { return null; }
  const hb = new Float32Array(AN), hn = new Float32Array(AN); let tot = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    if (mx < .16 || c < .12) continue;
    const s = c / mx; let h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h = (h / 6 + 1) % 1;
    const w = s * s * c * (.4 + mx), k = Math.floor(h * AN) % AN; hb[k] += w; hn[k]++; tot += w;
  }
  const n = d.length / 4, sc = new Float32Array(AN);
  for (let i = 0; i < AN; i++) { const a = (i + AN - 1) % AN, z = (i + 1) % AN, W = hb[a] * .5 + hb[i] + hb[z] * .5, N = hn[a] * .5 + hn[i] + hn[z] * .5; sc[i] = N ? W * (W / N) : 0; }
  const out = tot / n < .004 ? null : sc;
  AK.set(b1, out); return out;
}
const hueOf = hex => { const [r, g, b] = col(hex), mx = Math.max(r, g, b), c = mx - Math.min(r, g, b); if (c < .04) return -1; const h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; return (h / 6 + 1) % 1; };
function pickKeep(sc, P) {
  if (!sc) return [0, 0, 1];
  const wh = hueOf(P[2]); let bi = 0, bv = -1;
  for (let i = 0; i < AN; i++) { let v = sc[i]; if (wh >= 0) { let dd = Math.abs((i + .5) / AN - wh); dd = Math.min(dd, 1 - dd); v *= .15 + .85 * Math.min(1, Math.max(0, (dd - .05) / .12)); } if (v > bv) { bv = v; bi = i; } }
  return bv > 0 ? [(bi + .5) / AN, .075, 0] : [0, 0, 1];
}
// ── 사진 · 사진이 없을 때 ─────────────────────────────────────
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
function fitPhoto(o, W, H, b) {
  const im = o.img, iw = im.naturalWidth, ih = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, Math.floor((W - w) * (b?.x ?? 50) / 100) - 1, Math.floor((H - h) * (b?.y ?? 50) / 100) - 1, Math.ceil(w) + 2, Math.ceil(h) + 2);
  return c;
}
// ── 글 (컬러 글로우와 같은 글자 층) ──────────────────────────
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<span[^>]*class="stk"[^>]*data-st="([^"]+)"(?:[^>]*data-v="(l)")?[^>]*>.*?<\/span>/gi, (m, n, v) => `\u0001${n}${v ? '|l' : ''}\u0002`).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SZK = { xs: .7, s: .85, m: 1, l: 1.18, xl: 1.36 }, LHK = { s: .88, m: 1, l: 1.18 };
// 글자색을 안 골랐으면 흰색 (글자 그림자)
const autoInk = () => '#ffffff';
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : autoInk(c), fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][4]}`;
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

// dv = 번진 정도 (0 원래 사진 → 1 다 번짐), t = 안개 · 숨 시간
function draw(W, H, q, dv, t, tx, src, sm, ak) {
  if (ak !== undefined && q.length < 3) q = [...q, ak];
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H);
  if (!tx) { if (!R.vt || R.vt._g !== g) { R.vt = [newTex(g), newTex(g), newTex(g)]; R.vt._g = g; } tx = R.vt; g.activeTexture(g.TEXTURE0); up(g, tx[0], src); g.activeTexture(g.TEXTURE1); up(g, tx[1], sm.b1); g.activeTexture(g.TEXTURE2); up(g, tx[2], sm.b2); }
  tx.forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); });
  const [pi, mi] = q, P = PAL[pi], K0 = KEEP[mi], K = K0[1] < 0 ? ['', ...pickKeep(q[2] !== undefined ? q[2] : sm ? autoKeep(sm.b1) : null, P)] : K0;
  g.uniform2f(u.R, W, H); g.uniform1f(u.SD, SEED); g.uniform1f(u.TM, t); g.uniform1f(u.DV, dv);
  g.uniform1f(u.KH, K[1]); g.uniform1f(u.KW, K[2]); g.uniform1f(u.KM, K[3]); g.uniform1f(u.KA, mi === KEEP.length - 1 ? 0 : 1);
  ['SH', 'MD', 'HI'].forEach((k, i) => g.uniform3fv(u[k], col(P[i + 1])));
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  return cv;
}
// 사진 없이 (효과만): 어두운 창가 그라데이션 + 따뜻한 불빛 몇 개 → 한 색 세상 속 불빛만
function blankSrc(W, H, pi, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(((seed || 1) ^ 0xc0ba) >>> 0);
  const lin = x.createLinearGradient(0, 0, 0, H); lin.addColorStop(0, '#3a4256'); lin.addColorStop(.6, '#5a5654'); lin.addColorStop(1, '#2a2420'); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) { const cx = W * (.1 + r() * .8), cy = H * (.15 + r() * .7), R = W * (.03 + r() * .09), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 3); g.addColorStop(0, i % 3 ? 'rgba(255,190,110,1)' : 'rgba(230,40,50,1)'); g.addColorStop(.3, i % 3 ? 'rgba(255,150,70,.55)' : 'rgba(200,30,50,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  void pi; return c;
}

// 영상: 장면마다 같은 효과 (늘 다 번진 모습). 'cbd-…' 이름이면 무엇이든 (filters.js addResolver)
const VF = new Map(), VLV = { o: {} };
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: src => { const n = performance.now(), sm = smalls(src, VLV.o); if (!VLV.at || n - VLV.at > 1000) { sm.b1._live = 1; VLV.ak = autoKeep(sm.b1); VLV.at = n; } return draw(src.width, src.height, q, 1, n / 1000 * VSP, null, src, sm, VLV.ak); } });
  return VF.get(id);
});

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function cdream(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd ccbd mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][2]; }
  if (c.bg?.vd) VSP = spdOf(c)[2];
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c), q = parse(c); return JSON.stringify([cv.width, cv.height, s ? '' : q[0], c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k && el._tx && el._txg === GEN) return el._tx;
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height, g = R.g;
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W), parse(c)[0], c.seed);
  if (el._tx && el._txg === GEN) el._tx.forEach(x => g.deleteTexture(x));
  const sm = smalls(src); el._tx = [newTex(g), newTex(g), newTex(g)]; g.activeTexture(g.TEXTURE0); up(g, el._tx[0], src); up(g, el._tx[1], sm.b1); up(g, el._tx[2], sm.b2); el._txg = GEN; el._ak = autoKeep(sm.b1);
  el._lk = k; return el._tx;
}
// 번지는 시간: 보통 3.6초 (속도로 바뀌어요). 정지 = 바로 다 번진 모습
const DEV = 3.6;
const devOf = (el, t) => { const sp = spdOf(el._c)[2]; return t == null || !sp ? 1 : Math.min(1, t * sp / DEV); };
function paint(el, t = null) {
  SEED = ((el._c?.seed | 0) % 997) * .37 + 1;
  const cv = el.querySelector('.gcv'); if (!cv) return;
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const tx = texOf(el), out = tx && draw(W, H, [...parse(el._c), el._ak], devOf(el, t), (t ?? 6) * (spdOf(el._c)[2] || 0), tx, null, null);
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; if (el._eb !== el.style.background) { try { const d = x.getImageData(1, cv.height >> 1, 1, 1).data; el.style.background = `rgb(${d[0]},${d[1]},${d[2]})`; el._eb = el.style.background; } catch { } } }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = PAL[parse(el._c)[0]][1]; x.fillRect(0, 0, W, H); } cv._drawn = 1; }
  el._ms = performance.now() - t0;
}

// 모션 (유형 B): 가운데 카드가 될 때마다 원래 사진에서 다시 번져 들어와요 (초당 30번). 다 번진 뒤엔 안개만 (초당 15번). 가운데가 아니면 다 번진 그림 그대로
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); if (el._tx && G && el._txg === GEN) { el._tx.forEach(x => G.g.deleteTexture(x)); el._tx = null; } continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._t0 = 0; paint(el); } continue; }
      if (!spdOf(el._c)[2]) { if (!el._t1) { el._t1 = 1; paint(el); } continue; }
      el._t1 = 0;
      if (!el._t0) el._t0 = now;
      const s = (now - el._t0) / 1000; if (devOf(el, s) >= 1 && (el._hk = (el._hk || 0) + 1) % 2) continue;
      paint(el, s);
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
  if (ready(el._c)) paint(el, el._t0 ? (performance.now() - el._t0) / 1000 : null);
}

// 칩 미리보기 (작은 정사각형): 내 사진(없으면 샘플)에 그 값만 바꿔서, 다 번진 모습
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  SEED = 1; const sm = smalls(src), out = draw(192, 192, q, 1, 1.2, null, src, sm); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };
export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 0; i < n; i++) paint(el, i * .1); return (performance.now() - a) / n; };

const SAMPLE = { html: '비가 오는 저녁, 창가 자리에 앉아 오래 밖을 봤다. 장미 한 송이와 작은 불빛이 오늘을 따뜻하게 했다.', title: '비 오는 저녁', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, filter: fid(0, 0), datePos: 'none' };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);
const keepPick = () => 0;
let LASTA = -1;

export default {
  id: 'cdream', name: '코발트 드림', info: '내 사진 · 영상이 한 가지 깊은 색으로 물들고 고른 색만 빛나는 카드 · 세상 색 20 · 남길 색 9', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), 0), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => cdream(c),
  fit,
  prep: need,
  // 셔플 = 세상 색 · 남길 색 새로
  // 셔플 = 세상 색 새로 · 남길 색은 직접 고른 색이면 그대로, 아니면 자동
  // 230-2: 상세 예시 2 · 3 (c.exs)는 서로 다른 세상 색 + 남길 색도 골고루 (자동만 쓰면 같은 샘플 사진에서 비슷해 보여서)
  shuffle: c => { const [p, m] = parse(c); let a; do a = rnd(PAL.length); while (a === p || (c.exs != null && (a === LASTA || a === 0))); LASTA = a;
    c.filter = fid(a, c.exs != null ? 1 + rnd(KEEP.length - 2) : c.sample ? keepPick() : m); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '세상 색',
  mixes: MIXES, mixOf, mixThumb, mixFid, mixLabel: '남길 색',
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '불빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
export const _paint = paint;
