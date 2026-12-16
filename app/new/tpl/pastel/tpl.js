// 템플릿 틀: 파스텔 시네마 (Pastel Cinema · 이펙트, 12-16 236차). 앤드류 레퍼런스 = 시네마틱 컬러 그레이딩 코드 → 장점만
// 사진의 밝기와 결은 그대로 두고, 색상만 파스텔 기준색 2~3개로 모아요 (색 하모니). 옅은 블랙 · 눌린 하이라이트 · 따뜻한 빛 / 차가운 그림자
// 모션 유형 A (바로 적용): 창으로 들어온 오후 햇빛(빛 띠 · 창살 그림자 · 나뭇잎 그림자)이 천천히 지나가고, 밝은 곳이 은은하게 번져요(할레이션)
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 파스텔 빛 덩어리. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'pst-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: 사일런트 아워와 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const SAMPLE_PH = 'tpl/pastel/sample.webp';   // 기본 샘플 (12-16 앤드류 Gemini: 창가 카페 테이블 · 딸기 케이크 · 라떼, 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];   // 햇빛이 지나가는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 기준색 A, B, C (색상을 이 셋 쪽으로 모아요), 하이라이트 빛, 그림자 색]
export const PAL = [['크림 골드','#f2dfb0','#d9a35b','#8fa8a0','#fff0d0','#3a4a50'],['더스티 핑크','#e8b4b0','#8a3a48','#c8b89a','#ffe6e0','#3a2430'],['머스터드 틸','#d9b04a','#2f7f80','#c87a50','#fff0c0','#12303a'],['세이지 크림','#a8b890','#efe2c4','#6f8a70','#f5f0dc','#2a3a30'],['바랜 블루','#8fb0c8','#e8dcc8','#5a7890','#eef4f8','#1e2c40'],
['민트 피치','#9fd8c0','#f3b59a','#f0e0b0','#fff0e4','#234040'],['라벤더 레몬','#b8a8d8','#efe08a','#8a7ab0','#fbf6e0','#2a2440'],['코랄 틸','#f08a70','#3f9090','#f3d0a0','#ffe8d8','#10343a'],['살구 하늘','#f5b88a','#9cc4e0','#e8d8c0','#fff0e0','#24344a'],['장밋빛 회색','#d8a8a8','#9a9aa0','#e8d8d0','#fbeeee','#2e2a30'],
['올리브 버터','#a8a860','#f0e0a0','#7a6a40','#faf2d0','#2a2a18'],['체리 크림','#c84a50','#f0e0c8','#6a8a80','#fff0e0','#301820'],['하늘 분홍','#a8d0e8','#f0b8c8','#f8f0e0','#fff4f6','#283048'],['모래 바다','#e0c8a0','#4a8ab0','#c09070','#fff4e0','#183048'],['피스타치오','#b8d0a0','#f0d8c0','#8aa880','#f8f8e8','#283828'],
['테라코타','#c8704a','#e8c8a8','#5a8070','#ffe8d4','#2a1a14'],['버블검','#f0a0c0','#a0d8f0','#fff0a0','#fff0f8','#302840'],['빈티지 그린','#5a8a6a','#e8d8b0','#c06050','#f5ecd0','#142a20'],['겨울 우유','#d8e0e8','#b0b8d0','#f0e8e0','#ffffff','#303848'],['오렌지 블루','#f0a050','#4870a0','#f0e0c0','#ffe8c8','#142440']];
// 섞는 방식 20 [이름, 모으는 세기, 채도, 블랙 올림, 화이트, 따뜻한 하이라이트, 차가운 그림자, 할레이션, 빛 종류(0 없음 · 1 빛 띠 · 2 창살 · 3 나뭇잎), 빛 세기, 빛 각도, 비네팅, 대비, 바램]
const MIXD = [['은은한 오후',.5,.8,.05,.95,.35,.25,.3,1,.35,-30,.3,.95,.1],['파스텔 가득',.8,.7,.08,.94,.3,.2,.2,1,.3,-25,.25,.9,.2],['창가 햇살',.55,.8,.05,.95,.45,.2,.35,2,.55,-35,.35,1,.08],['나뭇잎 그림자',.5,.85,.05,.95,.35,.25,.3,3,.5,-20,.3,1,.1],['따뜻한 하이라이트',.45,.85,.04,.96,.8,.1,.35,1,.3,-30,.3,1,.05],
['차가운 그림자',.45,.8,.06,.95,.15,.8,.2,1,.25,-30,.35,1,.08],['따뜻함 · 차가움',.5,.8,.05,.95,.7,.7,.3,1,.3,-30,.35,1.02,.08],['바랜 필름',.55,.65,.12,.9,.35,.3,.25,1,.25,-30,.3,.85,.25],['선명한 파스텔',.6,1.05,.03,.97,.3,.2,.3,1,.3,-30,.25,1.05,.05],['크림 빛 번짐',.5,.75,.06,.93,.5,.15,.75,1,.35,-30,.3,.92,.12],
['이른 아침',.5,.7,.07,.95,.15,.45,.2,1,.35,-55,.3,.92,.15],['늦은 오후',.5,.85,.04,.95,.75,.2,.45,2,.5,-20,.4,1,.08],['두 색만',.95,.75,.05,.95,.3,.2,.25,1,.3,-30,.3,.95,.15],['원본에 가깝게',.25,.95,.03,.97,.25,.15,.2,1,.25,-30,.25,1,.03],['커튼 사이 빛',.55,.8,.05,.95,.4,.2,.35,1,.6,-78,.35,1,.08],
['오후의 창살',.6,.75,.06,.94,.4,.25,.3,2,.6,-45,.35,.98,.1],['흔들리는 잎',.6,.75,.06,.94,.35,.3,.25,3,.6,-15,.3,.95,.12],['소프트 포커스',.5,.75,.06,.93,.4,.2,.9,1,.3,-30,.25,.9,.12],['빛 없이 색만',.6,.8,.05,.95,.35,.25,.2,0,0,0,.3,.98,.1],['깊은 시네마',.55,.85,.02,.95,.45,.45,.3,1,.35,-30,.5,1.12,.06]];
export const MIX = MIXD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 크림 골드 창가 햇살 · 더스티 핑크 나뭇잎 그림자 · 민트 피치 파스텔 가득
const EXF = { 7: [0, 2], 21: [1, 3], 35: [5, 1] }, EXT = { 7: '오후 세 시의 창가', 21: '천천히, 달콤하게', 35: '오늘의 작은 영화' };
const fid = (p, m) => `pst-${p}-${m}`;
const parseId = id => { const m = /^pst-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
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
const FS = `precision highp float;${FILM_GLSL}varying vec2 vu;uniform sampler2D T;uniform vec2 R;uniform float TM,HS,SK,BL,WH,WM,CL,HAL,LT,LS,LA,VG,CO,FD;uniform vec3 HA,HB,HC,HI,SHC;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float hd(float a,float b){float d=b-a;return d-floor(d+.5);}
// 색상 하모니: 기준색 셋 쪽으로 (가까울수록 세게, 부드럽게 섞여서 띠가 생기지 않게)
float pull(float h,float s){float a=0.,w=0.;vec3 H=vec3(HA.x,HB.x,HC.x),S=vec3(HA.y,HB.y,HC.y);for(int i=0;i<3;i++){float hh=i==0?H.x:i==1?H.y:H.z,ss=i==0?S.x:i==1?S.y:S.z;float d=hd(h,hh),k=exp(-d*d*22.)*(.25+ss);a+=k*d;w+=k;}return h+HS*a/(w+1e-4);}
float lightOf(vec2 u,float t){if(LT<.5)return 0.;vec2 e=u-.5;e.x*=R.x/R.y;float an=radians(LA);vec2 dn=vec2(cos(an),sin(an)),pn=vec2(-dn.y,dn.x);float x=dot(e,dn),y=dot(e,pn);
  float pos=sin(t*.11)*.42;   // 햇빛이 천천히 왔다 갔다
  if(LT<1.5){float b=exp(-pow((y-pos)/.2,2.));return b*(.85+.15*sin(t*.37));}
  if(LT<2.5){vec2 c=vec2(x*.9-pos*.3,y-pos);float reg=exp(-dot(c,c)*3.2);vec2 f=fract(vec2(x*2.6+.5,(y-pos)*2.1+.5));float pane=smoothstep(.03,.09,f.x)*smoothstep(.97,.91,f.x)*smoothstep(.03,.09,f.y)*smoothstep(.97,.91,f.y);return reg*pane;}
  float reg=exp(-pow((y-pos)/.32,2.));float lf=fbm(vec2(x,y)*5.5+vec2(t*.05,t*.03)+fbm(vec2(x,y)*2.+t*.04)*.8);return reg*smoothstep(.48,.62,lf);}
void main(){
  vec2 u=vu;float t=TM;
  float br=1.+sin(t*.23)*.005;vec2 q=(u-.5)/(1.012*br)+.5;   // 숨 쉬는 아주 작은 확대
  vec3 c=texture2D(T,clamp(q,0.,1.)).rgb;float L0=lm(c);
  // 할레이션: 밝은 곳 둘레 8방향 (사진 원본에서)
  float gl=0.;vec2 rr=vec2(R.y/R.x,1.)*.014;for(int i=0;i<8;i++){float a=float(i)*.785+.39;vec2 o=vec2(cos(a),sin(a))*rr;gl+=smoothstep(.68,.98,lm(texture2D(T,clamp(q+o,0.,1.)).rgb))+smoothstep(.68,.98,lm(texture2D(T,clamp(q+o*2.2,0.,1.)).rgb))*.6;}gl/=12.8;
  // 색 하모니 (밝기 · 결은 그대로)
  vec3 h=hsv(c);h.x=fract(pull(h.x,h.y));h.y=clamp(h.y*SK,0.,1.);vec3 c2=rgb(h);c2*=L0/max(lm(c2),.002);c=mix(c,clamp(c2,0.,1.4),smoothstep(.02,.12,hsv(c).y)+.0);
  // 톤: 대비 · 블랙 올림 · 하이라이트 누르기
  c=pow(max(c,0.),vec3(.9));c=(c-.45)*CO+.45;c=max(c,0.);   // 파스텔은 조금 밝게c=c/(1.+c*(1.-WH)*1.6);c=mix(vec3(BL)+SHC*BL*.8,vec3(WH),c);
  float L=clamp(lm(c),0.,1.);
  vec3 wc=mix(vec3(1.,.86,.68),HI,.45),cc=mix(vec3(.7,.84,1.),normalize(SHC+.05)*1.2,.4);
  c=mix(c,c*wc*1.08,smoothstep(.5,1.,L)*WM*.55);c=mix(c,c*cc,(1.-smoothstep(0.,.42,L))*CL*.55);
  // 팔레트 물들임: 밝기 → [그림자색 → B → A → 하이라이트] 그라데이션을 색으로만 섞어요 (밝기 · 결은 사진 그대로) — 색이 옅은 사진도 팔레트가 보이게
  float Lt=clamp(lm(c),0.,1.);vec3 cA=rgb(vec3(HA.x,min(HA.y,.55),.85)),cB=rgb(vec3(HB.x,min(HB.y,.55),.7));
  vec3 pa=Lt<.33?mix(SHC*1.6,cB,Lt*3.):Lt<.7?mix(cB,cA,(Lt-.33)/.37):mix(cA,HI,(Lt-.7)/.3);pa*=Lt/max(lm(pa),.002);
  c=mix(c,clamp(pa,0.,1.2),clamp(.28+FD*1.4,0.,.75)*smoothstep(.0,.15,Lt));
  // 오후 햇빛 (지나가는 빛) + 할레이션 숨
  float lt=lightOf(u,t)*LS;vec3 sun=mix(vec3(1.,.82,.58),HI,.35);c+=sun*lt*(.18+.55*c)*.75;c=mix(c,c*vec3(1.04,1.,.95),lt*.4);
  c+=mix(vec3(1.,.6,.42),HI,.4)*gl*HAL*.32*(.85+.15*sin(t*.5));
  vec2 vg=(u-.5)*vec2(R.x/R.y,1.);c*=clamp(1.-VG*pow(clamp(length(vg)/.8,0.,1.6),2.2),0.,1.);
  c=filmG(c,u*R,t,.05);   // 208차: 필름 알갱이 (둥글고 고운)
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const MK = ['HS', 'SK', 'BL', 'WH', 'WM', 'CL', 'HAL', 'LT', 'LS', 'LA', 'VG', 'CO', 'FD'];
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
    const u = {}; ['T', 'R', 'TM', 'HA', 'HB', 'HC', 'HI', 'SHC', ...MK].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('pastel gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// 기준색 → [색상 0~1, 채도, 밝기] (셰이더가 색상 쪽으로 모을 때 써요)
const hsvOf = h => { const [r, g, b] = col(h), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let x = 0; if (d) { x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; x /= 6; if (x < 0) x += 1; } return [x, mx ? d / mx : 0, mx]; };
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요
function draw(W, H, q, t, tex, img, lv = [0, 1], np = 0) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi] = q, P = PAL[pi], D = MIXD[mi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.TM, t); void lv; void np;
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 1]));
  g.uniform3fv(u.HA, hsvOf(P[1])); g.uniform3fv(u.HB, hsvOf(P[2])); g.uniform3fv(u.HC, hsvOf(P[3])); g.uniform3fv(u.HI, col(P[4])); g.uniform3fv(u.SHC, col(P[5]));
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
// 사진 없이: 기준색 세 가지의 부드러운 파스텔 빛 덩어리 (햇빛이 그 위를 지나가요)
function blankSrc(W, H, pi, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), P = PAL[pi], r = rng(((seed || 1) ^ 0x51a7) >>> 0);
  const lin = x.createLinearGradient(0, 0, W * .3, H); lin.addColorStop(0, P[4]); lin.addColorStop(1, P[2]); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) { const cx = W * (.1 + r() * .8), cy = H * (.1 + r() * .8), R = Math.max(W, H) * (.25 + r() * .35), g = x.createRadialGradient(cx, cy, 0, cx, cy, R), k = P[1 + (i % 3)]; g.addColorStop(0, k + 'dd'); g.addColorStop(1, k + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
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

// 영상: 장면마다 같은 효과를 거는 필터 ('pst-…' 이름이면 무엇이든, filters.js addResolver)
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

function pastel(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cpst mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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

const SAMPLE = { html: '창가 자리에 앉아 딸기 케이크를 천천히 먹었다. 햇빛이 테이블 위를 지나가는 동안 아무 생각도 하지 않았다.', title: '오후 세 시의 창가', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'pastel', name: '파스텔 시네마', info: '내 사진 · 영상이 파스텔 색의 영화 한 장면이 되는 카드 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => pastel(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '파스텔 빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][1],
  perf: el => el._ms,
};
