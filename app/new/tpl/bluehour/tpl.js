// 템플릿 틀: 블루 아워 (Blue Hour · 이펙트, 12-10 218차). 앤드류 레퍼런스 = 바이오루미네선트 트와일라잇 코드 → 느낌만 (저녁 색 다시 칠하기 · 형광 빛)
// 핵심 = 어떤 사진이든 해 진 직후 푸른 시간으로: 사진 밝기 · 결은 살리고 색만 저녁으로, 사진 속 작은 불빛(가로등 · 창 · 꽃 · 물 반짝임)이 하나씩 반딧불처럼 숨 쉬며 빛나요
// 모션 유형 A (바로 적용): 빛이 곳곳에서 다른 박자로 천천히 숨 쉬어요. 밝은 곳이 하얗게 날아가지 않게 사진마다 기준(밝은 10%)과 부드러운 톤 압축
// 효과 탭 점선 칸 = 색 조합 20 (저녁 색) · 섞는 방식 20 (밤 깊이 · 빛 크기 · 반짝임 · 헤이즈) · 속도 · 추가 효과 (없음 · 빛줄기 · 반딧불 · 모두 함께)
// 값: c.filter = 'bhr-<색>-<방식>-<추가>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 방식 · 추가 효과 모두
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const SAMPLE_PH = 'tpl/bluehour/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 호숫가 정원 · 종이 등불 · 전구 줄, Gemini · 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1;

// 색 조합 20 [이름, 어두운 색, 가운데 색, 밝은 색, 불빛 색, 하늘 색]
export const PAL = [['블루 아워','#0b1630','#3a4f8a','#c7b8d8','#ffc36a','#3b5ba8'],['바이올렛 더스크','#160c2e','#5a3a8a','#e0a8c8','#ffb070','#6a4aa8'],['오로라','#04161c','#1f6a6a','#b8f0d0','#9affd0','#1d7a7a'],['라벤더 밤','#1a1430','#6a5a9a','#e8d0f0','#ffd08a','#7a6ab8'],['코발트','#050c28','#1f3c9a','#a8c0f0','#ffd27a','#2a4ac0'],
['장밋빛 저녁','#1e0e24','#7a3a6a','#f0b8b0','#ffb860','#a04a7a'],['청록 호수','#061a24','#1d5a78','#a8d8e0','#ffcc80','#2a7090'],['보랏빛 등불','#120a24','#4a2a70','#c8a0e0','#ff9a50','#503a90'],['은빛 새벽','#10141e','#4a5468','#d8dce8','#fff0c0','#5a6a88'],['깊은 바다','#020a18','#123a6a','#7ab0d8','#ffd070','#184a8a'],
['핑크 블루','#0e1430','#4a4a9a','#f0b8d0','#ffc0a0','#5060b0'],['앰버 나이트','#0e0c1a','#3a3050','#e0b080','#ffa040','#3a3a70'],['민트 황혼','#0a1820','#2a6a70','#d0f0e0','#ffe0a0','#3a8080'],['네이비 골드','#070c20','#22346a','#d8c8a0','#ffc040','#23367a'],['바이올렛 블루','#0c0a2a','#3a2a90','#c0b0f0','#ffb8e0','#3a3ab0'],
['저녁 노을','#1a0c20','#6a3060','#ffb890','#ffa050','#8a4070'],['숲의 밤','#06140e','#1e4a3a','#b0d8b8','#ffd890','#1e5a50'],['인디고 레몬','#0a0a28','#2a2a80','#e0e0b0','#fff07a','#2a3a9a'],['안개 블루','#141c28','#5a6a88','#e0e8f0','#ffe0b0','#6a7a9a'],['마젠타 아워','#160a26','#6a2a80','#f0a0d0','#ff80c0','#7a3aa0']];
// 섞는 방식 20 [이름, 밤 깊이, 저녁 색 양, 빛 세기, 빛 크기, 반짝임 빠르기, 헤이즈, 비네팅, 그레인, 채도, 하늘 물들임]
const MIXD = [['블루 아워',.55,.6,.8,.4,.6,.25,.35,1,.95,.6],['은은한 저녁',.35,.45,.55,.3,.4,.15,.25,.9,1,.4],['깊은 밤',.8,.7,1,.45,.5,.3,.5,1.1,.85,.7],['반짝이는 불빛',.6,.6,1,.15,1.2,.15,.35,1,.95,.5],['큰 빛 번짐',.55,.6,1.1,.8,.5,.4,.35,1,.95,.55],
['꿈결',.5,.7,.9,.7,.4,.55,.25,.8,.85,.6],['푸른 단색',.6,.95,.8,.4,.6,.25,.35,1,.6,.5],['색 물들임',.5,.85,.8,.4,.6,.25,.3,1,1.1,.7],['필름 저녁',.5,.55,.7,.4,.5,.3,.45,1.6,.85,.5],['고요한 물가',.45,.5,.6,.5,.3,.35,.3,.9,.9,.6],
['등불 축제',.65,.55,1.3,.3,.9,.2,.4,1,1.05,.45],['새벽 직전',.7,.5,.5,.5,.3,.4,.3,.9,.75,.8],['반딧불 숲',.7,.6,.9,.2,1.4,.15,.45,1,.9,.4],['안개 낀 밤',.6,.6,.8,.7,.4,.7,.3,.9,.8,.5],['선명한 밤',.6,.65,.9,.3,.6,.1,.4,1,1.2,.6],
['은빛 밤',.6,.4,.7,.4,.5,.25,.35,1.1,.4,.4],['네온 도시',.6,.75,1.2,.4,.8,.2,.35,1,1.25,.5],['잔잔한 빛',.4,.5,.6,.5,.3,.3,.25,.8,.95,.5],['깊은 숨',.65,.6,1,.5,.25,.3,.4,1,.9,.6],['한밤 별빛',.85,.75,.8,.25,1.3,.15,.55,1.1,.85,.75]];
export const MIX = MIXD.map(m => m[0]);
// 추가 효과 (네 번째 점선 칸): 없음 · 빛줄기 · 반딧불 (기본) · 모두 함께   [빛줄기, 반딧불, -]
const PART = ['없음', '빛줄기', '반딧불', '모두 함께'];
const PFX = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const PARTS = PART.map((m, i) => ({ id: 'q' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 블루 아워 (반딧불) / 장밋빛 저녁 등불 축제 (빛줄기) / 오로라 반딧불 숲 (모두 함께)
const EXF = { 7: [0, 0, 2], 21: [5, 10, 1], 35: [2, 12, 3] }, EXT = { 7: '물가의 저녁', 21: '등불이 켜질 때', 35: '조용한 밤' };
const fid = (p, m, k = 2) => `bhr-${p}-${m}-${k}`;
const parseId = id => { const m = /^bhr-(\d+)-(\d+)(?:-(\d+))?$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(PART.length - 1, m[3] == null ? 2 : +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 2];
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
const FS = `precision highp float;varying vec2 vu;uniform sampler2D T,B1,B2;uniform vec2 R;uniform float SD,TM,BT,DU,LK,WV,NT,CO,GL,GS,TW,HZ,VG,GR,ST,SKA;uniform vec3 SH,MD,HI,LC,SK;
${FILM_GLSL}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
vec3 bl(sampler2D S,vec2 u,float k){vec3 a=texture2D(S,u).rgb*.36;a+=(texture2D(S,u+vec2(k,0.)).rgb+texture2D(S,u-vec2(k,0.)).rgb+texture2D(S,u+vec2(0.,k)).rgb+texture2D(S,u-vec2(0.,k)).rgb)*.16;return a;}
vec3 ramp(float t){return t<.5?mix(SH,MD,t*2.):mix(MD,HI,t*2.-1.);}
vec3 sq(vec3 c){vec3 x=max(c-.72,0.);return min(c,.72)+x/(1.+x*2.2);}
void main(){
  vec2 u=vu;float t=TM;float ar=R.x/R.y;
  vec3 c=texture2D(T,u).rgb;
  vec3 b=bl(B1,u,1./64.),bb=bl(B2,u,1./32.);
  float L=lm(c);
  float pk=max(L-lm(b)*.9,0.);
  float lit=smoothstep(BT-.1,BT+.12,L)*smoothstep(.015,.12,pk+max(L-BT,0.)*.25);
  float Lt=pow(L,1.+NT*.35)*(1.-NT*.33)+(1.-L)*.035;
  vec3 tone=ramp(clamp(Lt*1.4,0.,1.));
  vec3 keep=c*(Lt/max(L,.02));
  vec3 col=mix(keep,tone*(Lt/max(lm(tone),.03)),CO);
  col=mix(vec3(lm(col)),col,ST);
  float smo=1.-smoothstep(.03,.1,length(c-b));
  float sky=smoothstep(.6,.05,u.y)*smo*smoothstep(.12,.45,L);
  col=mix(col,SK*(.45+Lt*1.1)+col*.25,sky*SKA*.55);
  float sw=smoothstep(.55,1.,sin(t*1.05*(.6+TW*.5)))*.75;   // 219차: 몇 초마다 불빛이 함께 크게 숨
  vec3 core=mix(c,LC*(.6+L*.6),.5);
  col=mix(col,core,lit*.92);
  col+=LC*lit*(.35+sw*.35);
  float br=.68+.32*sin(t*TW*1.7+vn(u*vec2(ar,1.)*5.+3.)*6.283);
  vec3 hp=max(b-bb*.85,0.),cb=texture2D(B1,u).rgb;float spot=smoothstep(.04,.2,lm(hp));vec3 gb=max(b-vec3(BT-.1),0.)/(1.1-BT)*spot,gw=max(bb-vec3(BT-.12),0.)/(1.12-BT)*smoothstep(.02,.12,lm(max(bb-vec3(lm(bb)*.0+.0),0.))-lm(b)*.0)*smoothstep(.0,.15,lm(hp)+.02);
  vec3 glow=mix(vec3(lm(gb)),LC,.75)*gb*(1.-GS*.6)+mix(vec3(lm(gw)),LC,.8)*lm(gw)*(.12+GS*.45);
  col+=glow*GL*br*(2.+sw*1.2);
  col+=LC*lm(gb)*GL*(.6+GS)*.55*(1.+sw);   // 번짐 한 겹 더 (작은 불빛 주변만)
  col=1.-(1.-col)*(1.-LC*lm(gw)*HZ*.45*br);
  if(DU>0.){vec3 s=vec3(0.);for(int i=1;i<7;i++){float d=float(i)*.014*(1.+GS);float w=1.-float(i)/7.;
    s+=(max(texture2D(B1,u+vec2(d/ar,0.)).rgb-BT,0.)+max(texture2D(B1,u-vec2(d/ar,0.)).rgb-BT,0.)+max(texture2D(B1,u+vec2(0.,d)).rgb-BT,0.)+max(texture2D(B1,u-vec2(0.,d)).rgb-BT,0.))*w;}
    col+=lm(s)*LC*.55*DU*br;}
  if(LK>0.){for(int i=0;i<9;i++){float fi=float(i);float P=6.+4.*h2(vec2(fi,SD+.7));float ph=t/P+h2(vec2(fi,SD+1.9));float k=floor(ph),f=fract(ph);
    vec2 p0=vec2(.08+.84*h2(vec2(fi+k*7.1,SD+2.3)),.2+.72*h2(vec2(fi+k*5.3,SD+4.1)));vec2 dv=(vec2(h2(vec2(fi+k,SD+6.)),h2(vec2(fi+k,SD+8.)))-.5)*.32;
    vec2 p=p0+dv*f+vec2(sin(t*.7+fi*1.3),cos(t*.6+fi*2.1))*.012;float dk=1.-smoothstep(.42,.78,lm(texture2D(B2,p).rgb));
    vec2 d=(u-p)*vec2(ar,1.);float r=.007+.007*h2(vec2(fi,SD+3.1));float q=dot(d,d);float a=exp(-q/(r*r))*.95+exp(-q/(r*r*14.))*.35;
    float fa=smoothstep(0.,.18,f)*smoothstep(1.,.7,f)*(.55+.45*sin(t*(2.+h2(vec2(fi,SD+5.)))+fi));col+=LC*a*fa*dk*LK*1.2;}}
  col=sq(col);
  vec2 vd=(vu-.5)*2.;if(ar>1.)vd.x*=ar*.62+.38;else vd.y*=(1./ar)*.62+.38;
  col*=1.-VG*smoothstep(.5,1.35,length(vd));
  col=clamp(col,0.,1.);
  col=filmG(col,vu*R,t,.07*GR);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
const MK = ['NT', 'CO', 'GL', 'GS', 'TW', 'HZ', 'VG', 'GR', 'ST', 'SKA'];
let SEED = 1;   // 219차: 반딧불 자리 = 카드 seed마다 달라요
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
    const u = {}; ['T', 'B1', 'B2', 'R', 'SD', 'TM', 'BT', 'DU', 'LK', 'WV', 'SH', 'MD', 'HI', 'LC', 'SK', ...MK].forEach(k => u[k] = g.getUniformLocation(pr, k));
    g.uniform1i(u.T, 0); g.uniform1i(u.B1, 1); g.uniform1i(u.B2, 2);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    G = { cv, g, u, vt: null };
  } catch (e) { console.warn('bluehour gl', e); G = false; }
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
  const [pi, mi, ki] = q, P = PAL[pi], D = MIXD[mi], X = PFX[ki] || PFX[2];
  g.uniform2f(u.R, W, H); g.uniform1f(u.SD, SEED); g.uniform1f(u.BT, sun?.[2] ?? .6); g.uniform1f(u.TM, t); g.uniform1f(u.DU, X[0]); g.uniform1f(u.LK, X[1]); g.uniform1f(u.WV, X[2]);
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 1]));
  ['SH', 'MD', 'HI', 'LC', 'SK'].forEach((k, i) => g.uniform3fv(u[k], col(P[i + 1])));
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
// 사진 없이 (효과만): 저녁빛 그라데이션 + 따뜻한 불빛 몇 개 → 푸른 저녁 · 불빛만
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

// 영상: 장면마다 같은 효과를 거는 필터 ('bhr-…' 이름이면 무엇이든, filters.js addResolver). 작은 그림은 장면마다, 해 자리는 1초마다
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

function bluehour(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cbhr mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진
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
  SEED = ((el._c?.seed | 0) % 997) + 1;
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
  SEED = 1; const sm = smalls(src), out = draw(192, 192, q, 1.2, null, src, sm, sunOf(sm.b1)); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '등불이 하나둘 켜지고 물 위로 빛이 번졌다. 해가 진 뒤의 이 푸른 시간이 오늘 가장 좋았다.', title: '물가의 저녁', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'bluehour', name: '블루 아워', info: '내 사진 · 영상이 해 진 뒤 푸른 시간이 되고 작은 불빛이 숨 쉬는 카드 · 색 조합 20 · 섞는 방식 20 · 빛줄기 · 반딧불', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 2), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => bluehour(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 · 추가 효과 모두 새로 (183차 규칙 · 앤드류 12-10: 추가 효과도 같이)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, rnd(PART.length)); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PARTS, patOf: partOf, patFid: partFid, patLabel: '추가 효과', patIcon: 'fxplus',   // 네 번째 점선 칸 = 추가 효과 (입자 · 잔상, 그림 없는 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '저녁 빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
