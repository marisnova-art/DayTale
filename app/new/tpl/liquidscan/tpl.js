// 템플릿 틀: 리퀴드 스캔 (Liquid Scan · 이펙트, 12-10 191차). 앤드류 레퍼런스 = 사진을 물결로 휘게 하는 슬릿스캔 코드 → 느낌만
// 내 사진 · 영상이 물결처럼 부드럽게 휘어 흘러요. 밖으로 나간 부분은 거울처럼 접혀 들어와 빈 곳이 없고, 휘는 곳에서만 프리즘처럼 색이 갈라져요
// 모션 유형 A (바로 적용): 처음부터 흐르고, 멈췄다 다시 가운데로 오면 이어서 흘러요. 셰이더가 시간으로 정해서 영상도 같게
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 색 빛 덩어리가 흘러요. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'lqs-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: 스태틱 에코와 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/liquidscan/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 구름 바다 위 별밤 · 오두막)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];   // 물결이 흐르는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 어두운 쪽 색, 밝은 쪽 색, 물들임 양, 프리즘 세기]
export const PAL = [['원본', '#000000', '#ffffff', 0, .6], ['프리즘', '#1a1030', '#fff4e8', .08, 1.7], ['문라이트', '#0b1a3a', '#cfe6ff', .45, .7], ['노을 물결', '#3a0f2a', '#ffc38a', .42, .8], ['민트 물', '#06302c', '#c8fff0', .4, .6],
  ['라벤더', '#2a1a4a', '#f0d8ff', .45, .7], ['흑백', '#101010', '#ececec', .92, .25], ['세피아', '#2b1a0e', '#f3d9a8', .8, .3], ['네온', '#1a0040', '#00f0ff', .5, 1.4], ['코랄', '#3a1010', '#ffd0b8', .4, .7],
  ['딥 블루', '#001030', '#7fb8ff', .55, .9], ['골드', '#2a1800', '#ffe08a', .5, .8], ['로즈', '#3a0f1f', '#ffd0e0', .45, .7], ['아쿠아', '#00283a', '#a8f4ff', .45, .9], ['바랜 필름', '#2a2a3a', '#f2ead8', .35, .4],
  ['오로라', '#04203a', '#9dffb8', .5, 1.2], ['체리', '#300010', '#ff9ab0', .5, .9], ['올리브', '#1e2410', '#e8e4b0', .5, .4], ['아이스', '#10283a', '#f0faff', .5, .6], ['선셋 프리즘', '#2a0a3a', '#ffb070', .35, 1.5]];
// 섞는 방식 20 (영문 이름은 주석: Ripple · Vertical Ripple · Diagonal · Rings · Mirror Fold · Slit Steps · Vertical Steps · Cross Wave · Fine Ripple · Swell · Whirl · Reflection · Droplets · Accordion · Side Accordion · Ribbed Glass · Zigzag · Breathing Lens · Breeze · Heat Haze)
export const MIX = ['가로 물결', '세로 물결', '사선 물결', '동심원', '거울 접힘', '계단 슬릿', '세로 계단', '교차 물결', '잔물결', '큰 너울', '휘감김', '수면 반영', '물방울 렌즈', '아코디언', '세로 아코디언', '골 유리', '지그재그', '숨쉬는 렌즈', '바람결', '아지랑이'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 원본 사선 물결 · 프리즘 동심원 · 문라이트 수면 반영
const EXF = { 7: [0, 2], 21: [1, 3], 35: [2, 11] }, EXT = { 7: '구름 위의 밤', 21: '번지는 마음', 35: '고요히 흐르는 밤' };
const fid = (p, m) => `lqs-${p}-${m}`;
const parseId = id => { const m = /^lqs-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D T; uniform vec2 R, LV; uniform float M, TM, NP, AMT, PR; uniform vec3 A, B;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 mir(vec2 q){return 1.-abs(1.-mod(q,2.));}
vec3 raw(vec2 q){q=mir(q);if(NP>.5){float t=TM*.35;float g=clamp(.5+.26*sin(q.x*3.1+t)*cos(q.y*2.3-t*.8)+.2*sin((q.x+q.y)*4.2-t*1.3)+.12*cos(q.x*7.-q.y*5.+t*.6),0.,1.);return mix(A*.6+.05,B,g*g);}return texture2D(T,q).rgb;}
vec2 W(vec2 u,int m,float t){
  float x=u.x,y=u.y; vec2 d=vec2(0.); float ar=R.y/R.x; vec2 c=u-.5; c.y*=ar; float r=length(c);
  if(m==0){float w=sin(y*9.+t+.9)*.05+cos(y*20.7-t*.5)*.02;d=vec2(w,w*.1);}
  else if(m==1){float w=sin(x*9.+t+.9)*.05+cos(x*20.7-t*.5)*.02;d=vec2(w*.1,w);}
  else if(m==2){float s=(x+y)*.707;float w=sin(s*10.+t)*.03+cos(s*23.-t*.6)*.012;d=vec2(w,-w);}
  else if(m==3){d=c/(r+.001)*sin(r*26.-t*2.)*.028*smoothstep(0.,.15,r);d.y/=ar;}
  else if(m==4){float w=sin(y*5.+t*.8)*.12+sin(y*13.-t*.4)*.04;d=vec2(w,0.);}
  else if(m==5){float b=floor(y*14.);d=vec2(sin(b*1.7+t)*.05+sin(b*.53-t*.6)*.03,0.);}
  else if(m==6){float f=x*10.,b=floor(f),k=smoothstep(.65,1.,fract(f));d=vec2(0.,mix(sin(b*1.7+t)*.04+sin(b*.53-t*.6)*.02,sin(b*1.7+1.7+t)*.04+sin(b*.53+.53-t*.6)*.02,k));}
  else if(m==7){d=vec2(sin(y*11.+t)*.025,sin(x*9.-t*.9)*.025);}
  else if(m==8){d=vec2(sin(y*40.+t*2.)*.011+sin(y*67.-t*1.4)*.006,sin(x*36.-t*1.7)*.007);}
  else if(m==9){d=vec2(sin(y*3.+t*.6)*.07,sin(x*2.4-t*.5)*.035);}
  else if(m==10){float a=sin(r*9.-t*1.2)*.35*smoothstep(.75,.05,r);float cs=cos(a),sn=sin(a);vec2 e=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs);d=e-c;d.y/=ar;}
  else if(m==11){float hz=.68;if(y>hz){float k=y-hz;d=vec2(sin(y*90.-t*2.5)*.006*(1.+k*4.)+sin(y*31.+t)*.004,(hz-k*1.15)-y+sin(x*14.+t*1.3)*.004*(k*6.));}else d=vec2(sin(y*6.+t*.5)*.003,0.);}
  else if(m==12){for(int i=0;i<4;i++){float fi=float(i);vec2 p=vec2(.5+.33*sin(t*.23+fi*2.1),.5+.36*cos(t*.19+fi*1.7));vec2 q=u-p;q.y*=ar;float l=length(q);float k=smoothstep(.22,0.,l);d-=q*k*.9*vec2(1.,1./ar);}}
  else if(m==13){d=vec2(0.,sin(y*7.+t+.9)*.07);}
  else if(m==14){d=vec2(sin(x*7.+t+.9)*.07,0.);}
  else if(m==15){float f=fract(x*11.);d=vec2((f-.5)*.07*(.7+.3*sin(t+y*3.)),sin(f*3.14)*.004);}
  else if(m==16){float s=y*6.+t*.25;float tri=abs(fract(s)-.5)*2.;tri=tri*tri*(3.-2.*tri);d=vec2((tri-.5)*.08,0.);}
  else if(m==17){d=-c*sin(r*7.-t*1.3+.8)*.17;d.y/=ar;}
  else if(m==18){d=(vec2(n2(u*2.6+vec2(t*.25,0.)),n2(u*2.6+vec2(5.,t*.21)))-.5)*.11;}
  else {d=vec2((n2(vec2(x*9.,y*7.-t*1.6))-.5)*.04,(n2(vec2(x*5.+3.,y*9.-t*1.3))-.5)*.014);}
  return d;
}
vec3 tone(vec3 c){float l=smoothstep(LV.x,LV.y,lm(c));vec3 g=mix(A,B,l);c=mix(c,g,AMT);return (c-.5)*1.06+.5;}
void main(){
  vec2 u=vUv; int m=int(M+.5); float t=TM;
  vec2 d=W(u,m,t), e=vec2(.004,.004);
  vec2 sl=(W(u+vec2(e.x,0.),m,t)-d)+(W(u+vec2(0.,e.y),m,t)-d);   // 물결 기울기 → 휘는 곳에서만 색이 갈라져요
  vec2 q=u+d; vec2 o=sl*PR*3.+vec2(.0015*PR,0.);
  vec3 c=vec3(raw(q+o).r,raw(q).g,raw(q-o).b);
  c=tone(c);
  c+=(h2(u*R+fract(t)*91.)-.5)*.03;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처도 다시 올려요
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차: 아이폰이 WebGL을 끊으면(카드가 많을 때) 다음 그리기에서 새로 만들어요
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    const u = {}; ['T', 'R', 'LV', 'M', 'TM', 'NP', 'AMT', 'PR', 'A', 'B'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('liquidscan gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요
function draw(W, H, q, t, tex, img, lv = [0, 1], np = 0) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi] = q, P = PAL[pi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform2f(u.LV, lv[0], lv[1]); g.uniform1f(u.M, mi); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np); g.uniform1f(u.AMT, P[3]); g.uniform1f(u.PR, P[4]);
  g.uniform3fv(u.A, col(P[1])); g.uniform3fv(u.B, col(P[2]));
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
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

// 영상: 장면마다 같은 효과를 거는 필터 ('lqs-…' 이름이면 무엇이든, filters.js addResolver)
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

function liquidscan(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd clqs mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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
  const out = draw(192, 192, q, 1.2, null, src, levels(src)); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '구름 바다 위로 별이 쏟아졌다. 작은 창에 불이 켜진 밤, 마음도 천천히 흘러갔다.', title: '구름 위의 밤', seed: 7, ratio: '45', align: { h: 'l', v: 't' }, bg: { id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 70, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 70, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'liquidscan', name: '리퀴드 스캔', info: '내 사진 · 영상이 물결처럼 휘어 흐르는 카드 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => liquidscan(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '물결 빛만 남겼어요', noPhotoTag: '물결만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
