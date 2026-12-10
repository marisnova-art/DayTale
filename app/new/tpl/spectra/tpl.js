// 템플릿 틀: 스펙트라 (Spectra · 이펙트, 12-10 195차). 앤드류 레퍼런스 = 사진 색을 공식으로 바꾸는 렌더 코드 → 느낌만
// 사진 색을 지우고 밝기를 7색 스펙트럼으로 다시 칠해요. 밝은 바탕 · 그림자는 종이(또는 검은 필름)로 남고 윤곽은 가는 선으로 빛나요 (표본 · 엑스레이 느낌)
// 모션 유형 A (바로 적용): 처음부터 스캔 빛 선이 밝기 층을 따라 훑고 지나가며 윤곽을 밝혀요. 셰이더가 시간으로 정해서 영상도 같게
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 빛 덩어리를 칠해요. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'spc-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: 리퀴드 스캔과 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/spectra/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 흰 바탕 작약, Gemini 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];   // 스캔 빛 선이 지나가는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 7색 어두움→밝음, 윤곽 색]
export const PAL = [
['열화상',['#05001a','#2a0080','#9000a8','#e8143c','#ff7400','#ffd000','#fffbd0'],'#00f0ff'],
['스펙트럼',['#2a0066','#0038ff','#00b8ff','#00d870','#ffe000','#ff6000','#ff0050'],'#ffffff'],
['엑스레이 블루',['#00060f','#001c3c','#003a6e','#2a74a0','#66aacc','#b0dcee','#f2fcff'],'#7df9ff'],
['오로라',['#020a1a','#0a2e5c','#0b7a8a','#21d4a0','#a6ff7a','#e8ffb0','#ffffff'],'#ff4fd8'],
['네온 핑크',['#12001a','#4a0066','#a0007a','#ff1f8e','#ff7ab8','#ffc0dc','#fff0f6'],'#00ffd0'],
['선셋',['#1a0526','#5a1450','#b02a5a','#ff5a4a','#ff9a3c','#ffd27a','#fff4d6'],'#5ad8ff'],
['골드',['#100800','#3a2200','#7a4a08','#c08a1e','#e8c058','#f8e6a4','#fffbea'],'#ffffff'],
['라임 독',['#001000','#003a10','#007a20','#22c030','#8aff3c','#d8ff8a','#f8fff0'],'#ff3cac'],
['울트라 바이올렛',['#08001a','#24005a','#5000b0','#8a3cff','#c08aff','#e6ccff','#faf6ff'],'#ffe600'],
['딥 씨',['#000814','#00264a','#005a7a','#0094a0','#3cd0c0','#a8f0e0','#f0fffb'],'#ff8a3c'],
['체리',['#140004','#4a000e','#8a0820','#d01e3c','#ff6a7a','#ffb8c0','#fff2f4'],'#3cffb0'],
['모노 필름',['#000000','#1e1e1e','#444444','#777777','#aaaaaa','#d8d8d8','#ffffff'],'#ff2a2a'],
['세피아 표본',['#140a04','#3a2412','#6a4626','#9a7048','#c4a07a','#e6d0b4','#fbf6ee'],'#2a6aff'],
['애시드',['#001a14','#00604a','#00c08a','#c8ff00','#ffe600','#ff8a00','#ff0090'],'#ffffff'],
['캔디',['#2a1a5a','#5a5ad8','#6ac8ff','#7affc8','#fff07a','#ffaad0','#fff6fb'],'#ff3c7a'],
['인프라레드',['#000000','#2a0040','#8a0040','#ff0030','#ff6a6a','#ffd0d0','#ffffff'],'#00ff8a'],
['코발트 오렌지',['#000a2a','#002a8a','#1a5aff','#8aa8ff','#ffb07a','#ff6a1a','#fff0e0'],'#ffffff'],
['민트 크림',['#0a2a24','#1a5a4a','#3a9a80','#7ad0b0','#b8ecd4','#e6faf0','#fffdf6'],'#ff6a8a'],
['라벤더 안개',['#1a1430','#3a3070','#6a5ab0','#9a8ad8','#c8bcf0','#ebe4fc','#fdfbff'],'#ffb03c'],
['프리즘 화이트',['#3a2aff','#2ab0ff','#2affb0','#d8ff3a','#ffb03a','#ff3a8a','#ffffff'],'#000000']];
// 섞는 방식 20 [이름, KP 바탕 남김 문턱(0 없음), BGM 0 흰 종이 · 1 검은 필름, MP 칠 세기, RP 반복, PO 단계, HP 원래 색, CH 색 번짐, EG 윤곽, EW 두께, EO 윤곽만, CT 등고선, IV 반전, WG 번짐 빛, SC 스캔]
// (영문: Specimen · X-Ray · Full Paint · Edge Light · Poster 5 · Poster 3 · True Hue · Scan Lines · Chroma Bleed · Soft Specimen · Night Specimen · Neon Edge · Contour · Inverted · Spectrum Bands · Fluoro · Ink Edge · Night Contour · Soft Glow · Double Edge)
const MIXD=[
['표본',.66,0,1,1,0,0,0,.9,1,0,0,0,0,1],
['엑스레이',.66,1,1,1,0,0,0,1,1,0,0,1,0,1],
['전체 칠',0,0,1,1,0,0,0,.6,1,0,0,0,0,1],
['윤곽 빛',.66,0,1,1,0,0,0,1,1.2,.85,0,0,0,1],
['포스터 5단',.66,0,1,1,5,0,0,.8,1,0,0,0,0,1],
['포스터 3단',0,0,1,1,3,0,0,.8,1.2,0,0,0,0,1],
['원래 색 살림',.66,0,1,1,0,.65,0,.8,1,0,0,0,0,1],
['스캔 선만',.66,0,1,1,0,0,0,1,1,1,0,0,0,1.6],
['색 번짐',.66,0,1,1,0,0,1,.8,1,0,0,0,0,1],
['은은한 표본',.66,0,.55,1,0,0,0,.6,1,0,0,0,0,.8],
['밤 표본',.66,1,1,1,0,0,0,1,1.2,0,0,0,0,1],
['네온 윤곽',.66,1,1,1,0,0,0,1,1.4,.8,0,1,.3,1.2],
['등고선',.66,0,1,1,0,0,0,1,1,.9,9,0,0,1],
['반전 칠',0,0,1,1,0,0,0,.7,1,0,0,1,0,1],
['스펙트럼 띠',0,0,1,2,7,0,0,.6,1,0,0,0,0,1],
['형광 표본',.66,0,1,1.4,0,0,.4,1,1,0,0,0,0,1.2],
['잉크 윤곽',.66,0,.35,1,0,.3,0,1,1,.55,0,0,0,1],
['밤 등고선',.66,1,1,1,0,0,0,1,1.2,.92,11,1,0,1],
['은은한 빛',.66,0,1,1,0,0,0,.9,1.6,0,0,0,.6,1],
['겹 윤곽',.66,0,1,1,4,.3,.6,1,1.6,.3,0,0,0,1.2]];
export const MIX = MIXD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 열화상 표본 · 엑스레이 블루 엑스레이 · 네온 핑크 윤곽 빛
const EXF = { 7: [0, 0], 21: [2, 1], 35: [4, 3] }, EXT = { 7: '오늘의 작약', 21: '조용한 숨', 35: '피어나는 선' };
const fid = (p, m) => `spc-${p}-${m}`;
const parseId = id => { const m = /^spc-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = 'attribute vec2 p;varying vec2 vu;void main(){vu=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vu;
uniform sampler2D T; uniform vec2 R; uniform float TM,NP,LO,HI,KP,BGM,MP,RP,PO,HP,CH,EG,EW,EO,CT,IV,WG,SC; uniform vec3 P[7]; uniform vec3 EC;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 src(vec2 u){if(NP>.5){float t=TM*.3;float g=.5+.24*sin(u.x*5.1+t)*cos(u.y*4.3-t*.8)+.18*sin((u.x+u.y)*7.2-t*1.2)+.1*cos(u.x*11.-u.y*9.+t*.6);return vec3(clamp(g,0.,1.));}return texture2D(T,clamp(u,0.,1.)).rgb;}
float L(vec2 u){return (lm(src(u))-LO)/max(HI-LO,.55);}   // 윤곽은 밝기를 덜 늘려서 재요 (매끈한 바탕의 잡티가 선이 되지 않게)
vec3 pal(float t){t=clamp(t,0.,1.)*6.;vec3 c=P[0];for(int i=0;i<6;i++){float f=float(i);if(t>=f)c=mix(P[i],P[i+1],clamp(t-f,0.,1.));}return c;}
float tri(float x){return 1.-abs(1.-mod(x,2.));}
void main(){
  vec2 u=vu;vec2 px=vec2(1./R.x,1./R.y)*EW*R.y/610.;
  vec2 co=vec2(1.,.35)*CH*.005;
  vec3 c=src(u);if(CH>0.){c.r=src(u+co).r;c.b=src(u-co).b;}
  float raw=lm(c);float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  float l=clamp((raw-LO)/(HI-LO),0.,1.);
  float e,e2=0.;
  {float a=L(u+vec2(-px.x,-px.y)),b=L(u+vec2(0.,-px.y)),d=L(u+vec2(px.x,-px.y)),f=L(u+vec2(-px.x,0.)),g=L(u+vec2(px.x,0.)),h=L(u+vec2(-px.x,px.y)),i=L(u+vec2(0.,px.y)),j=L(u+vec2(px.x,px.y));
   float gx=(d+2.*g+j)-(a+2.*f+h),gy=(h+2.*i+j)-(a+2.*b+d);e=smoothstep(.12,.36,length(vec2(gx,gy)));}
  if(WG>0.){vec2 q=px*3.;float gx=L(u+vec2(q.x,0.))-L(u-vec2(q.x,0.)),gy=L(u+vec2(0.,q.y))-L(u-vec2(0.,q.y));e2=smoothstep(.04,.3,length(vec2(gx,gy)))*WG;}
  float t=IV>.5?1.-l:l;
  if(PO>1.5)t=floor(t*PO*.999)/(PO-1.);
  float tt=RP>1.01?tri(t*RP):t;
  vec3 m=pal(tt);
  if(HP>0.){vec3 hc=c-lm(c);m=mix(m,clamp(lm(m)+hc*1.8,0.,1.),HP);}
  vec3 col=mix(c,m,MP);
  vec3 paper=BGM<.5?vec3(.975,.97,.96):vec3(.025,.025,.035);
  float km=KP>0.&&NP<.5?max(smoothstep(KP-.05,KP+.03,raw)*(1.-smoothstep(.035,.08,sat)),smoothstep(.9,.96,raw)):0.;
  // 스캔: 밝기 층을 따라 빛 선이 훑고 지나가요
  float ph=fract(TM*.075);float dd=abs(l-ph);dd=min(dd,1.-dd);float band=exp(-dd*dd*700.);float ln=exp(-dd*dd*9000.);
  if(CT>0.){float d=abs(fract(l*CT-TM*.05)-.5);e=max(e,(1.-smoothstep(.02,.12,d))*.9*(1.-km));}
  col=mix(col,paper,clamp(EO*(1.-km)+km,0.,1.));
  vec3 ec=CT>0.?(BGM<.5?mix(pal(tt*.5),EC,.25):mix(m,EC,.3)):EC;
  float eb=e*EG*(.55+.9*band*SC)+e2*(.5+.5*band*SC);
  col=mix(col,ec,clamp(eb,0.,1.));
  vec3 hi=BGM<.5&&EO+km>.5?mix(ec,vec3(0.),.15):mix(ec,vec3(1.),.5);
  col=mix(col,hi,clamp(ln*SC*.55*(1.-km),0.,1.));
  col+=(h2(vu*R+fract(TM)*37.)-.5)*.02;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
const MK = ['KP', 'BGM', 'MP', 'RP', 'PO', 'HP', 'CH', 'EG', 'EW', 'EO', 'CT', 'IV', 'WG', 'SC'];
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
    const u = {}; ['T', 'R', 'TM', 'NP', 'LO', 'HI', ...MK, 'EC'].forEach(k => u[k] = g.getUniformLocation(pr, k)); u.P = g.getUniformLocation(pr, 'P[0]');
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('spectra gl', e); G = false; }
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
  const [pi, mi] = q, P = PAL[pi], D = MIXD[mi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.LO, np ? 0 : lv[0]); g.uniform1f(u.HI, np ? 1 : lv[1]); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np);
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 1]));
  g.uniform3fv(u.P, new Float32Array(P[1].flatMap(col))); g.uniform3fv(u.EC, col(P[2]));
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
// 글자색을 안 골랐으면: 흰 종이로 남는 방식(표본 · 윤곽 빛 · 등고선 …)이면 진하게, 아니면 흰색 (글자 그림자)
const paperOf = c => { if (noPh(c)) return false; const D = MIXD[parse(c)[1]]; return D[1] > 0 && !D[2]; };
const autoInk = c => paperOf(c) ? '#1c1c1e' : '#ffffff';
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

// 영상: 장면마다 같은 효과를 거는 필터 ('spc-…' 이름이면 무엇이든, filters.js addResolver)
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

function spectra(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cspc mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][1][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = PAL[parse(el._c)[0]][1][2]; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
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

const SAMPLE = { html: '꽃집에서 데려온 작약 한 송이. 하얀 탁자 위에서 빛만 남기고 조용히 피었다.', title: '오늘의 작약', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'spectra', name: '스펙트라', info: '내 사진 · 영상을 7색 스펙트럼으로 다시 칠하는 표본 카드 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => spectra(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '스펙트럼 빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][1][4],
  perf: el => el._ms,
};
