// 템플릿 틀: 필름 롤 (Film Roll · 이펙트, 12-10 209차). 앤드류 레퍼런스 = 아날로그 드리프트 필름 에뮬레이션 코드 → 느낌만
// 핵심 = 필름의 물성: 검정을 들어 올린 바랜 톤 · 그림자/하이라이트 스플릿 톤 · 밝은 곳 가장자리에 번지는 할레이션 · 우유빛 헤이즈 · 필름 알갱이 (208차 공통 그레인 + 색 알갱이)
// 모션 유형 A (바로 적용): 알갱이가 살아 있고 노출이 아주 살짝 깜빡여요. 추가 효과 = 먼지 · 스크래치가 스치고, 빛샘이 숨 쉬고, 필름이 살짝 흔들려요
// 효과 탭 점선 칸 = 색 조합 20 (스플릿 톤) · 섞는 방식 20 (필름 종류) · 속도 · 추가 효과 (없음 · 먼지 · 빛샘 · 흔들림 · 모두 함께)
// 값: c.filter = 'flr-<색>-<필름>-<추가>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 필름 · 추가 효과 모두
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const SAMPLE_PH = 'tpl/filmroll/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 해 질 녘 돌길 골목 · 가로등, Gemini · 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1;

// 색 조합 20 [이름, 그림자 색, 하이라이트 색, 할레이션 색, 색온도]
export const PAL = [['바이올렛 앰버','#3f3a63','#e8c288','#ff6a44',.06],['틸 오렌지','#2a5560','#f0b070','#ff7040',.06],['올리브 크림','#3d4a2f','#e8d27a','#ffc050',.1],['라벤더 피치','#4a4270','#e6c090','#ff7a50',.04],['청록 레몬','#1f5a58','#f0e090','#ffb040',.02],
['밤 가로등','#2f4550','#f0c070','#ff8a3c',.12],['모브 로즈','#5b4a86','#e0c8a8','#ff5a5a',-.02],['그린 시안','#2a5048','#d8e8d0','#ff9060',-.06],['코발트 크림','#28407a','#f0e0c0','#ff8050',-.04],['브라운 골드','#4a3424','#f0d090','#ffa040',.16],
['네이비 핑크','#22305a','#f8c8c0','#ff6070',0],['포레스트 앰버','#1e3a26','#f0c890','#ff9040',.08],['플럼 레몬','#4a2848','#f0e8a0','#ff7050',.04],['슬레이트 살구','#3a4450','#f8c8a0','#ff8060',.05],['청색 새벽','#203a68','#d8e0f0','#ff9a80',-.12],
['와인 크림','#4a2030','#f0dcc0','#ff5040',.08],['민트 코랄','#2a5a50','#f8c0a8','#ff6a50',0],['차콜 은빛','#303438','#e8e8e0','#ffa080',-.02],['세피아','#3a2a1c','#e8c890','#ff9050',.2],['보랏빛 저녁','#3a2a5a','#f0c0a0','#ff6a60',.02]];
// 섞는 방식 20 (필름 종류) [이름, 바랜 정도, 대비, 채도, 스플릿 톤, 할레이션, 할레이션 기준, 블룸, 헤이즈, 비네팅, 그레인, 색 알갱이, 흑백, 크로스, 색 번짐]
const MIXD = [['아날로그 필름',.22,1.1,1,.5,.8,.6,.2,.22,.4,1,.25,0,0,.3],['따뜻한 네거',.18,1.08,1.08,.45,.7,.62,.15,.15,.35,.9,.2,0,0,.25],['바랜 슬라이드',.32,1.15,.85,.55,.5,.65,.1,.25,.35,1,.3,0,0,.3],['바이올렛 섀도',.24,1.1,.85,.75,.45,.66,.1,.12,.42,1.2,.3,0,0,.3],['가로등 헤이즈',.3,1,.95,.55,1.5,.5,.6,.4,.4,.9,.2,0,0,.2],
['여름 네거',.16,1.15,1.25,.4,.55,.68,.15,.2,.3,1,.25,0,0,.25],['만료 필름',.36,.95,.8,.6,.6,.6,.2,.3,.5,1.4,.45,0,.4,.4],['흑백 실버',.14,1.25,0,.25,.35,.7,.15,.1,.45,1.3,0,1,0,0],['크로스 프로세스',.12,1.2,1.2,.5,.6,.62,.15,.1,.4,1.1,.3,0,1,.35],['뮤지엄 더스크',.28,1.12,.9,.55,.6,.62,.15,.3,.35,1.1,.25,0,0,.25],
['코닥 오후',.15,1.12,1.15,.4,.6,.66,.2,.12,.3,.9,.2,0,.15,.2],['바랜 폴라',.38,.9,.85,.5,.4,.66,.2,.35,.3,.8,.2,0,.2,.2],['깊은 네거',.1,1.25,1.05,.5,.7,.6,.15,.08,.5,1.1,.25,0,0,.3],['꿈결 헤이즈',.3,.95,.95,.45,1.1,.52,.7,.45,.3,.8,.2,0,0,.2],['거친 입자',.24,1.15,.95,.5,.6,.62,.1,.15,.45,1.9,.5,0,0,.35],
['은은한 할레이션',.2,1.05,1,.4,1.3,.55,.3,.18,.35,.9,.2,0,0,.2],['저녁 필름',.26,1.1,.95,.6,.9,.58,.25,.25,.45,1.1,.25,0,0,.3],['녹빛 필름',.22,1.1,.9,.55,.5,.64,.15,.2,.4,1.1,.3,0,.3,.3],['흑백 매트',.3,1.05,0,.35,.3,.7,.1,.2,.4,1.2,0,1,0,0],['선명한 네거',.1,1.2,1.2,.35,.5,.68,.1,.05,.3,.8,.15,0,0,.15]];
export const MIX = MIXD.map(m => m[0]);
// 추가 효과 (네 번째 점선 칸): 없음 · 먼지 (기본) · 빛샘 · 흔들림 · 모두 함께   [먼지, 빛샘, 흔들림]
const PART = ['없음', '먼지', '빛샘', '흔들림', '모두 함께'];
const PFX = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const PARTS = PART.map((m, i) => ({ id: 'q' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 바이올렛 앰버 아날로그 필름 (먼지) / 밤 가로등 가로등 헤이즈 (빛샘) / 차콜 은빛 흑백 실버 (모두 함께)
const EXF = { 7: [0, 0, 1], 21: [5, 4, 2], 35: [17, 7, 4] }, EXT = { 7: '저녁 산책', 21: '불이 켜지는 골목', 35: '오래 남을 장면' };
const fid = (p, m, k = 1) => `flr-${p}-${m}-${k}`;
const parseId = id => { const m = /^flr-(\d+)-(\d+)(?:-(\d+))?$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(PART.length - 1, m[3] == null ? 1 : +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 1];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
export const partOf = c => PARTS[parse(c)[2]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const partFid = (c, id) => { const q = [...parse(c)]; q[2] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
// T = 사진, B1 = 작게 줄인 사진 (할레이션), B2 = 더 작게 (넓은 블룸 · 헤이즈)
const VS = 'attribute vec2 p;varying vec2 vu;void main(){vu=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 vu;uniform sampler2D T,B1,B2;uniform vec2 R;uniform float TM,BT,TP,DU,LK,WV,FD,CO,ST,SP,HAL,HT,BLM,HZ,VG,GR,GC,BW,XP,CA;uniform vec3 SH,HI,HC;
${FILM_GLSL}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 bl(sampler2D S,vec2 u,float k){vec3 a=texture2D(S,u).rgb*.36;a+=(texture2D(S,u+vec2(k,0.)).rgb+texture2D(S,u-vec2(k,0.)).rgb+texture2D(S,u+vec2(0.,k)).rgb+texture2D(S,u-vec2(0.,k)).rgb)*.16;return a;}
vec3 bp(vec3 x,float a){return x*smoothstep(a,a+.3,lm(x));}
void main(){
  vec2 u=vu;float t=TM;float ar=R.x/R.y;float fi=floor(t*8.);
  if(WV>0.){u+=(vec2(h2(vec2(fi,3.1)),h2(vec2(fi,7.7)))-.5)*vec2(.0016,.0024);u.y+=sin(t*.7)*.0012;}
  vec2 cc=u-.5;float ca=CA*(.4+length(cc)*1.6)/R.x*2.;vec2 cd=normalize(cc+1e-5);
  vec3 c=vec3(texture2D(T,u+cd*ca).r,texture2D(T,u).g,texture2D(T,u-cd*ca).b);
  vec3 b=bl(B1,u,1./64.),bb=bl(B2,u,1./32.);
  c*=vec3(1.+TP*.25,1.,1.-TP*.25);
  c*=1.+(h2(vec2(fi,1.9))-.5)*.03;
  c=(c-.5)*CO+.5;c=max(c,0.);
  if(XP>0.){vec3 x=vec3(pow(c.r,.85),c.g*1.04,pow(c.b,1.2)*.9+.05);c=mix(c,x,XP);}
  float L=lm(c);
  c=mix(vec3(L),c,ST);
  if(BW>.5)c=vec3(L);
  c+=(SH-vec3(lm(SH)))*SP*(1.-smoothstep(0.,.55,L))*1.1+(HI-vec3(lm(HI)))*SP*smoothstep(.4,1.,L)*.8;
  float th=max(HT,BT-.05);
  vec3 hb=bp(b,th),hw=bp(bb,th-.08);
  c+=(hb*.55+hw*.75)*HC*HAL*.9;
  c+=hw*BLM*.6*mix(vec3(1.),HI,.4);
  if(HZ>0.){vec3 hz=mix(HI,vec3(1.),.55);float gd=mix(1.,.6,u.y);c=mix(c,1.-(1.-c)*(1.-hz*HZ*gd*.55),.85);}
  c=FD*.42*mix(SH*1.4,vec3(1.),.5)+c*(1.-FD*.5);
  if(LK>0.){vec2 lp=vec2(.88+sin(t*.31)*.06,.16+cos(t*.23)*.08);vec2 dd=(u-lp)*vec2(ar,1.);float bln=exp(-dot(dd,dd)*5.)*(.75+.25*sin(t*.9));float sk=exp(-abs(u.x-lp.x)*5.)*.35;vec3 lc=mix(HC,vec3(1.,.85,.6),.3)*(bln+sk)*.55;c=1.-(1.-c)*(1.-lc);}
  vec2 vd=(vu-.5)*2.;if(ar>1.)vd.x*=ar*.62+.38;else vd.y*=(1./ar)*.62+.38;
  c*=1.-VG*smoothstep(.5,1.35,length(vd));
  if(DU>0.){float ds=floor(t*9.);vec2 g=vu*vec2(ar,1.)*22.;vec2 id=floor(g),f=fract(g)-.5;float h=h2(id+ds*1.73);
    if(h>.985){vec2 o=(vec2(h2(id+ds+3.1),h2(id+ds+7.7))-.5)*.7;float r=.04+.1*h2(id+ds+1.3);float dv=smoothstep(r,r*.3,length((f-o)*vec2(1.,.6+h2(id+ds)*.8)));c=mix(c,h2(id+ds+9.)>.35?c*.35:min(c+.35,1.),dv*.85);}
    float sx=h2(vec2(ds,5.2));if(sx>.6){float x0=h2(vec2(ds,8.1));float ln=exp(-pow((vu.x-x0)*R.x/1.1,2.))*smoothstep(0.,.3,vu.y)*smoothstep(1.,.7,vu.y);c=mix(c,c*.55+.12,ln*.6);}}
  c=clamp(c,0.,1.);
  float fi2=floor(t*5.);
  c=filmG(c,vu*R,t,.11*GR);
  if(GC>0.){vec2 px=vu*R;float L2=lm(c);float fm=.3+3.*L2*(1.-L2);c*=1.+vec3(fgmS(px+31.,fi2+3.),fgmS(px+77.,fi2+5.)*.5,fgmS(px+13.,fi2+9.))*GC*GR*.07*fm;}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const MK = ['FD', 'CO', 'ST', 'SP', 'HAL', 'HT', 'BLM', 'HZ', 'VG', 'GR', 'GC', 'BW', 'XP', 'CA'];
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
    const u = {}; ['T', 'B1', 'B2', 'R', 'TM', 'BT', 'TP', 'DU', 'LK', 'WV', 'SH', 'HI', 'HC', ...MK].forEach(k => u[k] = g.getUniformLocation(pr, k));
    g.uniform1i(u.T, 0); g.uniform1i(u.B1, 1); g.uniform1i(u.B2, 2);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    G = { cv, g, u, vt: null };
  } catch (e) { console.warn('filmroll gl', e); G = false; }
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
// 할레이션 기준 밝기 = 사진에서 밝은 10% (밝은 사진이 통째로 번지지 않게)
function sunOf(b1) {
  try {
    const w = b1.width, h = b1.height, d = b1.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, L = [];
    for (let i = 0; i < d.length; i += 4) L.push((.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255);
    L.sort((x, y) => y - x); return [.5, .5, Math.min(.85, Math.max(.4, L[Math.round(L.length * .1)] - .02))];
  } catch { return [.5, .5, .6]; }
}
function draw(W, H, q, t, tx, src, sm, sun) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H);
  if (!tx) { if (!R.vt || R.vt._g !== g) { R.vt = [newTex(g), newTex(g), newTex(g)]; R.vt._g = g; } tx = R.vt; g.activeTexture(g.TEXTURE0); up(g, tx[0], src); g.activeTexture(g.TEXTURE1); up(g, tx[1], sm.b1); g.activeTexture(g.TEXTURE2); up(g, tx[2], sm.b2); }
  tx.forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); });
  const [pi, mi, ki] = q, P = PAL[pi], D = MIXD[mi], X = PFX[ki] || PFX[1];
  g.uniform2f(u.R, W, H); g.uniform1f(u.BT, sun?.[2] ?? .6); g.uniform1f(u.TM, t); g.uniform1f(u.DU, X[0]); g.uniform1f(u.LK, X[1]); g.uniform1f(u.WV, X[2]);
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 1]));
  g.uniform3fv(u.SH, col(P[1])); g.uniform3fv(u.HI, col(P[2])); g.uniform3fv(u.HC, col(P[3])); g.uniform1f(u.TP, P[4]);
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  return cv;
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
// 사진 없이 (효과만): 저녁빛 그라데이션 + 따뜻한 불빛 몇 개 → 필름 톤 · 할레이션만
function blankSrc(W, H, pi, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(((seed || 1) ^ 0xf11a) >>> 0);
  const lin = x.createLinearGradient(0, 0, 0, H); lin.addColorStop(0, '#2c3a5a'); lin.addColorStop(.55, '#6a6a78'); lin.addColorStop(1, '#2a2622'); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 6; i++) { const cx = W * (.1 + r() * .8), cy = H * (.25 + r() * .55), R = W * (.03 + r() * .08), g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 3); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(.25, 'rgba(255,200,130,.7)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  void pi; return c;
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

// 영상: 장면마다 같은 효과를 거는 필터 ('flr-…' 이름이면 무엇이든, filters.js addResolver). 작은 그림은 장면마다, 해 자리는 1초마다
const VF = new Map(), VLV = { t: 0, v: [.5, .1, .6], o: {} };
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: src => { const n = performance.now(), sm = smalls(src, VLV.o); if (!VLV.t || n - VLV.t > 1000) { VLV.t = n; VLV.v = sunOf(sm.b1); } return draw(src.width, src.height, q, n / 1000 * VSP, null, src, sm, VLV.v) || src; } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function filmroll(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cflr mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진
  if (c.bg?.vd) VSP = spdOf(c)[2];
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c), q = parse(c); return JSON.stringify([cv.width, cv.height, s ? '' : q[0], c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 텍스처는 바뀔 때만 다시 올려요 (카드마다 사진 · 작은 그림 둘 + 해 자리)
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k && el._tx && el._txg === GEN) return el._tx;
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height, g = R.g;
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W), parse(c)[0], c.seed);
  if (el._tx && el._txg === GEN) el._tx.forEach(x => g.deleteTexture(x));
  const sm = smalls(src); el._tx = [newTex(g), newTex(g), newTex(g)]; g.activeTexture(g.TEXTURE0); up(g, el._tx[0], src); up(g, el._tx[1], sm.b1); up(g, el._tx[2], sm.b2); el._sun = sunOf(sm.b1); el._txg = GEN;
  el._lk = k; return el._tx;
}
function paint(el, t = 0) {
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림 (영상이 멈추거나 시작될 때 바탕색 대신)
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const tx = texOf(el), out = tx && draw(W, H, parse(el._c), t * spdOf(el._c)[2], tx, null, null, el._sun);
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
      if (!el.isConnected) { LIVE.delete(el); if (el._tx && G && el._txg === GEN) { el._tx.forEach(x => G.g.deleteTexture(x)); el._tx = null; } continue; }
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

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서 (입자 칩은 그림 없이 글자만)
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  const sm = smalls(src), out = draw(192, 192, q, 1.2, null, src, sm, sunOf(sm.b1)); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '불이 하나둘 켜지는 골목을 천천히 걸었다. 오래된 필름 사진처럼 오늘이 조금 바래서 남았으면.', title: '저녁 산책', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'filmroll', name: '필름 롤', info: '내 사진 · 영상이 필름으로 찍은 듯 바래고 빛이 번지는 카드 · 필름 20 · 색 조합 20 · 먼지 · 빛샘', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 1), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => filmroll(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 필름 · 추가 효과 모두 새로 (183차 규칙 · 앤드류 12-10: 추가 효과도 같이)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, rnd(PART.length)); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PARTS, patOf: partOf, patFid: partFid, patLabel: '추가 효과', patIcon: 'fxplus',   // 네 번째 점선 칸 = 추가 효과 (입자 · 잔상, 그림 없는 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '필름 빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
