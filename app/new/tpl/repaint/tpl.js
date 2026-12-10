// 템플릿 틀: 리페인트 (이펙트, 12-10 184차). 앤드류 레퍼런스 = 사진에 여러 필터를 거는 실험실 코드 → 느낌만
// 내 사진 · 영상의 밝기를 색 조합 그라데이션으로 다시 칠해요. 섞는 방식 20 (부드럽게 · 단계 · 잉크 · 홀로 · 픽셀 …) × 색 조합 20
// 효과 탭 점선 칸 = 색 조합 · 섞는 방식 · 속도. 사진이 없으면 색 그라데이션만. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'rpt-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다, video.js) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요 (패턴 아스키와 같은 방식), 셰이더 한 번
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/repaint/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 안개 속 옆얼굴 사진)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1.1], ['fast', '빠르게', 2.2]];   // 색이 밝기를 따라 흐르는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 어두운 → 밝은 4색]
export const PAL = [['네온', '#140028', '#2BD9FF', '#FF2BD6', '#FFF6A0'], ['선셋', '#1A0530', '#C2185B', '#FF8A00', '#FFE9A0'], ['바다', '#001428', '#00507A', '#18B5C0', '#E0FBFF'], ['오로라', '#020A10', '#0D6B4A', '#8A5CFF', '#FFD6FF'], ['라벤더', '#1C1030', '#6A4FB3', '#C7A6FF', '#FFF0FA'],
  ['체리', '#1A0008', '#A4002A', '#FF5577', '#FFE1E8'], ['민트', '#00201A', '#00866B', '#6FFFD2', '#F0FFF9'], ['골드', '#160E00', '#7A4A00', '#E0A21B', '#FFF2C0'], ['코발트', '#000622', '#0033CC', '#4FA3FF', '#F2F6FF'], ['모노', '#050505', '#555555', '#AAAAAA', '#FAFAFA'],
  ['세피아', '#1A0F08', '#6B3F22', '#C08A55', '#F6E6CC'], ['라임', '#0A1400', '#3F7A00', '#B6FF2E', '#F7FFE0'], ['코랄', '#200810', '#C2414B', '#FF9670', '#FFEBDD'], ['피치 · 라벤더', '#2A1838', '#9A6BC9', '#FFAA8A', '#FFF3E6'], ['하늘 · 핑크', '#1B2550', '#5C8BFF', '#FF9CCB', '#FFFFFF'],
  ['열화상', '#000040', '#1030FF', '#FF4000', '#FFFF60'], ['적외선', '#000000', '#800032', '#FF6400', '#FFFFC8'], ['베이퍼', '#1A0040', '#00C8FF', '#FF00AA', '#FFE0FF'], ['올리브', '#10140A', '#4E5A2A', '#A8B860', '#F2F4DE'], ['딥 블루 · 레드', '#04081C', '#1B2A8A', '#E8344E', '#FFE6D6']];
// 섞는 방식 20
export const MIX = ['부드럽게', '단계', '잉크', '홀로', '열화상', '픽셀', '디더', '하프톤', '등고선', '크롬', '반전 맵', '솔라', '듀오톤', '물들임', '네온 윤곽', '색 번짐', '스캔 줄', '빛 번짐', '적외선', '무지개 띠'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 단계 · 물들임 · 홀로, 색도 서로 다르게
const EXF = { 7: [13, 1], 21: [2, 13], 35: [8, 3] }, EXT = { 7: '안개 속의 아침', 21: '조용히, 천천히', 35: '오늘의 빛' };
const fid = (p, m) => `rpt-${p}-${m}`;
const parseId = id => { const m = /^rpt-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = parse(c); q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = parse(c); q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D T; uniform vec2 R; uniform float M, TM, LO, HI, NP; uniform vec3 C0, C1, C2, C3;
vec3 pm(float x){x=clamp(x,0.,1.);return x<.333?mix(C0,C1,x*3.):x<.666?mix(C1,C2,x*3.-1.):mix(C2,C3,x*3.-2.);}
vec3 blob(vec2 u){float t=TM*.35;float g=.5+.26*sin(u.x*3.1+t)*cos(u.y*2.3-t*.8)+.2*sin((u.x+u.y)*4.2-t*1.3)+.12*cos(u.x*7.-u.y*5.+t*.6);return vec3(clamp(g,0.,1.));}   // 185차: 사진이 없으면 천천히 움직이는 빛 덩어리
vec3 ph(vec2 u){return NP>.5?blob(u):texture2D(T,clamp(u,0.,1.)).rgb;}
float L(vec2 u){return clamp((dot(ph(u),vec3(.299,.587,.114))-LO)/max(.05,HI-LO),0.,1.);}   // 사진마다 밝기 범위를 펴요
vec3 hsv(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
float by(vec2 p){vec2 q=mod(floor(p),4.);float a=q.x,b=q.y;
  if(a<.5)return (b<.5?0.:b<1.5?12.:b<2.5?3.:15.)/16.; if(a<1.5)return (b<.5?8.:b<1.5?4.:b<2.5?11.:7.)/16.;
  if(a<2.5)return (b<.5?2.:b<1.5?14.:b<2.5?1.:13.)/16.; return (b<.5?10.:b<1.5?6.:b<2.5?9.:5.)/16.;}
void main(){
  vec2 u=vUv, k=vec2(1.,R.y/R.x); float t=TM, l=L(u), w=.04*sin(t*.6+u.y*3.); vec3 P=ph(u), c; int m=int(M+.5);
  if(m==0)c=pm(l+w);
  else if(m==1)c=pm(floor(clamp(l+w,0.,.999)*5.)/4.);
  else if(m==2)c=mix(C0,C3,smoothstep(.44,.56,l+w*.5));
  else if(m==3){float h=fract(u.x*.6+u.y*.45-t*.08+l*.35);vec3 r=hsv(h)*.55+pm(h)*.45;c=P*.55+r*.6*(.4+l);}
  else if(m==4)c=mix(hsv(.7-.75*clamp(l+w,0.,1.)),pm(l),.35);
  else if(m==5){vec2 n=vec2(40.,40.*k.y);vec2 q=(floor(u*n)+.5)/n;vec2 f=fract(u*n);float e=smoothstep(0.,.08,min(min(f.x,f.y),min(1.-f.x,1.-f.y)));c=pm(floor(clamp(L(q)+w,0.,.999)*6.)/5.)*(.86+.14*e);}
  else if(m==6){float d=by(u*R/max(2.,R.x/240.));c=pm(floor(clamp(l+w+(d-.5)*.3,0.,1.)*4.+.5)/4.);}
  else if(m==7){vec2 g=mat2(.707,-.707,.707,.707)*(u*k*60.);vec2 f=fract(g)-.5;float rad=sqrt(1.-clamp(l+w,0.,1.))*.62;c=mix(pm(.25+.75*l),C0,1.-smoothstep(rad-.08,rad+.08,length(f)));}
  else if(m==8){float q=(l+w)*9.;float d=abs(fract(q)-.5);c=mix(C0*.85+pm(l)*.25,pm(.35+.65*fract(q/9.+l*.5)),smoothstep(.3,.42,d));}
  else if(m==9)c=pm(.5+.5*sin(l*11.+t*.5));
  else if(m==10)c=pm(1.-l+w);
  else if(m==11){float x=l<.5?l*2.:(1.-l)*2.;c=pm(x*.9+.1*l+w);}
  else if(m==12)c=mix(C0,C2,smoothstep(.05,.95,l+w))+(P-vec3(dot(P,vec3(.333))))*.25;
  else if(m==13){c=mix(P,pm(l+w),.62)*(.75+.35*l);}
  else if(m==14){vec2 o=vec2(1./360.,1./360./k.y);float a=L(u+vec2(o.x,0.)),b=L(u-vec2(o.x,0.)),d=L(u+vec2(0.,o.y)),e=L(u-vec2(0.,o.y));float ed=clamp(length(vec2(a-b,d-e))*9.,0.,1.);c=C0*.6+pm(fract(l*.7+t*.05)+.3)*ed*1.4;}
  else if(m==15){float o=.007+.003*sin(t);c=vec3(pm(L(u+vec2(o,0.))).r,pm(l).g,pm(L(u-vec2(o,0.))).b);}
  else if(m==16){float j=.004*sin(u.y*40.+t*3.);c=pm(L(u+vec2(j,0.)))*(.82+.18*sin(u.y*k.y*360.*3.14159/2.5));}
  else if(m==17){vec3 b=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*.5236+t*.1;b+=pm(L(u+vec2(cos(a),sin(a)/k.y)*.035));}b/=12.;c=pm(l+w)*.75+b*b*.9;}
  else if(m==18){float x=clamp(l*1.1+(P.g-P.b)*1.2+w,0.,1.);c=pm(pow(x,.8));}
  else c=pm(fract(l*2.5+t*.06));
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
    const u = {}; ['T', 'R', 'M', 'TM', 'LO', 'HI', 'NP', 'C0', 'C1', 'C2', 'C3'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('repaint gl', e); G = false; }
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
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.M, mi); g.uniform1f(u.TM, t); g.uniform1f(u.LO, np ? 0 : lv[0]); g.uniform1f(u.HI, np ? 1 : lv[1]); g.uniform1f(u.NP, np);
  ['C0', 'C1', 'C2', 'C3'].forEach((n, i) => g.uniform3fv(u[n], col(P[i + 1])));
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
const autoInk = c => { const [pi, mi] = parse(c), P = PAL[pi]; return mi === 10 && lumOf(P[2]) > .55 ? '#161616' : '#ffffff'; };
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : autoInk(c), fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][3]}`;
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

// 영상: 장면마다 같은 효과를 거는 필터 ('rpt-…' 이름이면 무엇이든, filters.js addResolver)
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

function repaint(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd crpt mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : PAL[parse(c)[0]][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = PAL[parse(el._c)[0]][2]; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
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

const SAMPLE = { html: '안개가 걷히기 전, 숨을 고르고 잠시 눈을 감았다. 오늘은 천천히 가도 괜찮다.', title: '안개 속의 아침', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'repaint', name: '리페인트', info: '내 사진 · 영상을 색 조합으로 다시 칠해요 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => repaint(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '색만 남겼어요', noPhotoTag: '색만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
