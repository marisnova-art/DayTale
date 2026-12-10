// 템플릿 틀: 아틀리에 (Atelier · 이펙트, 12-10 189차). 앤드류 레퍼런스 = 색 필터 모음 코드 → 그중 '그림처럼'만 살려서 (리페인트와 겹치지 않게)
// 내 사진 · 영상이 그린 그림처럼 바뀌어요: 붓 뭉침(유화) · 번짐과 종이 결(수채화) · 선(펜 · 잉크) · 결선(파스텔 · 연필) · 점(점묘). 화풍 20 × 물감 톤 20
// 모션: 사진이 붓으로 칠하듯 군데군데 그림으로 바뀌고 (2.2초), 다 바뀌면 붓결이 천천히 살랑여요. 정지 그림 · 썸네일 = 다 칠한 그림
// 값: c.filter = 'atl-<톤>-<화풍>' (영상은 같은 이름의 필터, 낮춘 해상도로 그리고 늘 다 칠한 채로) · c.gsp = 속도
// 그리기 (가볍게): 무거운 그림 패스는 카드마다 한 번만 (가로 540 이하) 텍스처에 그려 두고, 모션은 그 그림을 섞고 흔드는 가벼운 패스만 매번
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/atelier/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 들꽃 오솔길 사진, 제미나이 마크는 지웠어요)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .6], ['mid', '보통', 1], ['fast', '빠르게', 1.6]];   // 칠해지는 · 살랑이는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];

// 물감 톤 20 [이름, 어두운 쪽 색, 밝은 쪽 색, 세기 (0 = 원래 색, 1 = 흑백)]
export const PAL = [['원본', '#000000', '#ffffff', 0], ['따뜻한 오후', '#3a2010', '#ffe0a8', .4], ['새벽 블루', '#101a38', '#cfe0ff', .4], ['세피아', '#2a1a0c', '#f0d8b0', .75], ['올리브', '#1c2008', '#eae6b0', .45],
  ['라벤더', '#221838', '#ece0ff', .4], ['로즈', '#30101c', '#ffd6e2', .4], ['민트', '#0c2a24', '#d8fff0', .4], ['코랄', '#301008', '#ffc0a8', .42], ['먹', '#0a0a0a', '#f4f0e6', 1],
  ['파스텔', '#5a5070', '#fff4f8', .45], ['가을', '#301404', '#ffc060', .5], ['겨울', '#14202c', '#f0f6ff', .5], ['레몬', '#2a2a08', '#fff6a0', .4], ['바다', '#002838', '#b0f0ff', .45],
  ['노을', '#2c0820', '#ffb070', .5], ['숲', '#06200e', '#d0f0b0', .45], ['크림 종이', '#3a3024', '#fff8ea', .35], ['버건디', '#2a0410', '#f8d0c0', .5], ['인디고', '#080c30', '#d8dcff', .55]];
// 화풍 20 [이름, K 붓 뭉침, Q 색 단계, E 선, WC 번짐, PP 종이 결, HT 결선, DT 점, SAT 채도, MONO (1 먹 · 2 종이 위 선), WP 붓결 흔들림, EW 선 굵기]
const STD = [['유화', 4, 0, 0, 0, .25, 0, 0, 1.1, 0, .8, 1], ['두꺼운 유화', 6, 9, 0, 0, .2, 0, 0, 1.15, 0, 1.4, 1], ['수채화', 0, 0, 0, .9, .7, 0, 0, .95, 0, .5, 1], ['번진 수채화', 0, 0, 0, 1.2, .7, 0, 0, 1, 0, 1.6, 1], ['펜 드로잉', 0, 0, 1, 0, .5, .5, 0, 1, 2, 0, 1],
  ['잉크 담채', 0, 0, .85, .7, .6, 0, 0, .85, 0, .4, 1], ['과슈', 3, 6, 0, 0, .35, 0, 0, 1.2, 0, .6, 1], ['파스텔', 2, 0, 0, 0, .9, .55, 0, .85, 0, .5, 1], ['크레용', 0, 5, 0, 0, 1, .9, 0, 1.05, 0, .3, 1], ['연필 스케치', 0, 0, .55, 0, .7, 1, 0, 1, 2, 0, 1],
  ['목판화', 0, 2, .9, 0, .4, 0, 0, 1, 1, 0, 1.6], ['리노컷', 2, 3, .7, 0, .3, 0, 0, 1.3, 0, .2, 1.4], ['점묘', 0, 0, 0, 0, .4, 0, 6, 1.15, 0, 0, 1], ['팔레트 나이프', 5, 7, 0, 0, .2, 0, 0, 1.1, 0, 2, 1], ['만화 톤', 2, 4, .9, 0, .2, 0, 0, 1.1, 0, 0, 1.2],
  ['프레스코', 3, 0, 0, .3, .9, 0, 0, .75, 0, .4, 1], ['색연필', 0, 0, .3, 0, .7, .75, 0, 1, 0, .2, 1], ['먹 번짐', 0, 0, .5, .9, .6, 0, 0, 1, 1, .6, 1], ['스테인드', 2, 5, 1, 0, .2, 0, 0, 1.25, 0, .3, 2.4], ['꿈결 유화', 4, 0, 0, .4, .2, 0, 0, 1.2, 0, 1.1, 1]];
export const MIX = STD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 유화 따뜻한 오후 · 수채화 새벽 블루 · 연필 스케치 크림 종이
const EXF = { 7: [1, 0], 21: [2, 2], 35: [17, 9] }, EXT = { 7: '들꽃이 핀 길', 21: '천천히 걷는 날', 35: '오늘의 풍경' };
const fid = (p, m) => `atl-${p}-${m}`;
const parseId = id => { const m = /^atl-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = parse(c); q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = parse(c); q[1] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나, 셰이더 둘) ─────────────
const VS = `attribute vec2 p; varying vec2 vu; void main(){ vu=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*8.7)*.0625;}`;
// 무거운 패스: 화풍 그림 (카드마다 한 번). T = 사진, T2 = 1/3 크기 사진 (선 · 번짐용)
const FH = `precision highp float;
varying vec2 vu; uniform sampler2D T, T2; uniform vec2 R; uniform float K, Q, E, WC, PP, HT, DT, SAT, MONO, WP, EW, NP;
${NOISE}
vec3 src(vec2 u){ u=clamp(u,0.,1.); if(NP>.5){float g=clamp(.5+.3*sin(u.x*3.1)*cos(u.y*2.3)+.2*sin((u.x+u.y)*4.2),0.,1.);return mix(vec3(.25,.35,.55),vec3(1.,.82,.55),g)+vec3(.1,.05,0.)*sin(u.y*9.);} return texture2D(T,u).rgb; }   // 사진 없이: 물감 덩어리
vec3 srcB(vec2 u){ if(NP>.5) return src(u); return texture2D(T2,clamp(u,0.,1.)).rgb; }
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
float hat(vec2 q,float an,float per){float cs=cos(an),sn=sin(an);vec2 a=mat2(cs,sn,-sn,cs)*q;float ln=abs(fract(a.y/per+n(a*.04)*.7)-.5)*2.;return (1.-smoothstep(.18,.5,ln))*smoothstep(.25,.6,n(vec2(a.x/16.,a.y/per)));}
void main(){
  vec2 px=1./R, u=vu; vec2 w=vec2(fb(u*5.),fb(u*5.+3.1))-.5; u+=w*WP*.006;   // 붓결
  vec3 c=src(u);
  if(K>.5){vec3 m0=vec3(0),m1=m0,m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0;float cn=0.;   // 붓 뭉침 (네 방향 중 가장 고른 쪽 색)
    for(int i=0;i<=6;i++)for(int j=0;j<=6;j++){if(float(i)>K||float(j)>K)continue;vec2 o=vec2(float(i),float(j))*px*1.4;
      vec3 a=src(u-o),b=src(u+o*vec2(1,-1)),d=src(u+o*vec2(-1,1)),e=src(u+o);m0+=a;s0+=a*a;m1+=b;s1+=b*b;m2+=d;s2+=d*d;m3+=e;s3+=e*e;cn+=1.;}
    m0/=cn;m1/=cn;m2/=cn;m3/=cn;float v0=dot(s0/cn-m0*m0,vec3(1)),v1=dot(s1/cn-m1*m1,vec3(1)),v2=dot(s2/cn-m2*m2,vec3(1)),v3=dot(s3/cn-m3*m3,vec3(1));
    float mv=min(min(v0,v1),min(v2,v3));c=mv==v0?m0:mv==v1?m1:mv==v2?m2:m3;}
  if(DT>.5){vec2 g=vu*R/DT,gi=floor(g);float bd=9.;vec3 bc=vec3(1);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 ce=gi+vec2(i,j)+.5+(vec2(h(gi+vec2(i,j)),h(gi+vec2(i,j)+7.))-.5)*.8;float d=length(g-ce)*(.85+.3*h(ce+3.));if(d<bd){bd=d;bc=src(ce*DT/R);}}
    c=mix(bc,vec3(.97,.95,.9),smoothstep(.68,.8,bd));}   // 점묘
  vec3 bl=vec3(0); if(WC>0.){for(int i=0;i<12;i++){float a=float(i)*.5236,r=(1.+mod(float(i),3.))*2.2;bl+=srcB(u+vec2(cos(a),sin(a))*px*r*(1.+WC));}bl/=12.;   // 수채 번짐
    float ed=smoothstep(.04,.22,length(srcB(u)-bl));c=mix(c,bl,.55);c*=1.-WC*.18*ed;c=1.-(1.-c)*(1.-.2*WC);c=mix(vec3(L(c)),c,.85);
    float pg=fb(vu*R/22.);c*=1.-WC*.18*(pg-.45);}
  if(Q>.5){float l0=L(c);vec3 ch=c/(l0+.001);float lq=floor(l0*Q+.5)/Q;c=mix(c,ch*lq,.85);c=floor(c*(Q+2.)+.5)/(Q+2.)*.4+c*.6;}
  c=mix(vec3(L(c)),c,SAT);
  vec3 pap=vec3(.97,.955,.92); float lB=L(srcB(u));
  if(MONO>1.5) c=pap;   // 펜 · 연필: 종이 위에 선만
  else if(MONO>.5){float l=mix(L(c),lB,.5);if(Q>.5){vec2 q=vu*R;float cut=sin(q.y*.55+fb(q/40.)*9.);c=vec3(step(.5+.18*cut*(1.-abs(l-.5)*2.),l));c=mix(c,pap,step(.5,c.x));}else c=mix(vec3(.12),pap,smoothstep(.05,.95,l));}
  if(E>0.){vec2 o=px*EW*1.5;float tl=L(srcB(u+vec2(-o.x,-o.y))),tc=L(srcB(u+vec2(0,-o.y))),tr=L(srcB(u+vec2(o.x,-o.y))),ml=L(srcB(u+vec2(-o.x,0))),mr=L(srcB(u+vec2(o.x,0))),bl2=L(srcB(u+vec2(-o.x,o.y))),bc2=L(srcB(u+vec2(0,o.y))),br=L(srcB(u+vec2(o.x,o.y)));
    float gx=tr+2.*mr+br-tl-2.*ml-bl2,gy=bl2+2.*bc2+br-tl-2.*tc-tr,sb=length(vec2(gx,gy));float ln=smoothstep(.17,.45,sb)*E*(.75+.25*n(vu*R/5.));c=mix(c,vec3(.09,.08,.08),ln);}
  if(HT>0.){vec2 q=vu*R;float d=1.-(MONO>1.5?lB:mix(L(c),lB,.6));float k=max(hat(q,.62,6.)*smoothstep(.15,.55,d),hat(q,-.75,5.)*smoothstep(.45,.85,d))*HT;
    vec3 ink=MONO>1.5?vec3(.18,.17,.17):c*.62;c=mix(MONO>1.5?c:mix(pap,c,.78),ink,k);}
  if(PP>0.){float g=fb(vu*R/3.)*.6+fb(vu*R/40.)*.4;c*=1.-PP*.13*(g-.4);}
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
// 가벼운 패스 (매번): 그려 둔 그림 P를 살랑 흔들고, 물감 톤을 입히고, 칠해지는 만큼 사진 O와 섞어요
const FC = `precision highp float;
varying vec2 vu; uniform sampler2D P, O; uniform float REV, TM, WP, TA, NP; uniform vec3 A, B;
${NOISE}
void main(){
  vec2 u=vu, w=(vec2(fb(u*4.+vec2(TM*.06,0.)),fb(u*4.+vec2(3.1,-TM*.06)))-.5)*WP*.006*step(.001,TM);
  vec3 c=texture2D(P,vec2(u.x+w.x,1.-u.y-w.y)).rgb; float l=dot(c,vec3(.299,.587,.114));
  if(TA>.99) c=vec3(l); else if(TA>0.){ vec3 gr=mix(A,B,smoothstep(0.,1.,l)); c=mix(c,gr,min(1.,TA*1.3)); }
  if(REV<.999){ float rv=fb(u*4.)*.7+fb(u*22.)*.3, m=smoothstep(rv-.08,rv+.02,REV*1.25-.12); c=mix(NP>.5?c*.2:texture2D(O,u).rgb,c,m); }   // 붓으로 칠하듯 군데군데
  gl_FragColor=vec4(c,1.);
}`;
const HK = ['K', 'Q', 'E', 'WC', 'PP', 'HT', 'DT', 'SAT', 'MONO', 'WP', 'EW'];
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처 · 그림도 다시
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 끊기면 다음 그리기에서 새로
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const mk = (fs, names) => { const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(pr); const u = {}; names.forEach(k => u[k] = g.getUniformLocation(pr, k)); return { pr, u, ap: g.getAttribLocation(pr, 'p') }; };
    const ph = mk(FH, ['T', 'T2', 'R', 'NP', ...HK]), pc = mk(FC, ['P', 'O', 'REV', 'TM', 'WP', 'TA', 'NP', 'A', 'B']);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), g.STATIC_DRAW);
    G = { cv, g, ph, pc, fb: g.createFramebuffer(), vt: null, vt2: null, vp: null };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('atelier gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
const use = (R, P) => { const g = R.g; g.useProgram(P.pr); g.enableVertexAttribArray(P.ap); g.vertexAttribPointer(P.ap, 2, g.FLOAT, false, 0, 0); };
// 무거운 패스 → 텍스처 pt (크기 pw × ph). kmax: 영상은 붓 뭉침을 줄여요
function paintTo(R, pt, pw, ph, mi, t1, t2, np, kmax = 6) {
  const g = R.g, s = STD[mi], k = pw / 488;
  g.bindTexture(g.TEXTURE_2D, pt); if (pt._w !== pw || pt._h !== ph) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, pw, ph, 0, g.RGBA, g.UNSIGNED_BYTE, null); pt._w = pw; pt._h = ph; }
  g.bindFramebuffer(g.FRAMEBUFFER, R.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, pt, 0);
  use(R, R.ph); const u = R.ph.u; g.viewport(0, 0, pw, ph);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, t2); g.uniform1i(u.T, 0); g.uniform1i(u.T2, 1);
  g.uniform2f(u.R, pw, ph); g.uniform1f(u.NP, np);
  HK.forEach((key, i) => g.uniform1f(u[key], key === 'K' ? Math.min(kmax, Math.round(s[i + 1] * Math.max(.5, k))) : key === 'DT' ? s[i + 1] * k : s[i + 1]));
  g.drawArrays(g.TRIANGLES, 0, 6); g.bindFramebuffer(g.FRAMEBUFFER, null);
}
// 가벼운 패스 → GL 캔버스 (W × H)
function compose(R, W, H, q, pt, ot, rev, tm, np) {
  const { cv, g } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  use(R, R.pc); const u = R.pc.u, P = PAL[q[0]], s = STD[q[1]]; g.viewport(0, 0, W, H);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, pt); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, ot); g.uniform1i(u.P, 0); g.uniform1i(u.O, 1);
  g.uniform1f(u.REV, rev); g.uniform1f(u.TM, tm); g.uniform1f(u.WP, .6 + s[10] * .6); g.uniform1f(u.NP, np);
  g.uniform3fv(u.A, col(P[1])); g.uniform3fv(u.B, col(P[2])); g.uniform1f(u.TA, P[3]);
  g.drawArrays(g.TRIANGLES, 0, 6); return cv;
}
// 1/3 크기 사본 (선 · 번짐용, 부드럽게)
const small = src => { const w = Math.max(16, Math.round(src.width / 3)), h = Math.max(16, Math.round(src.height / 3)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c; };
const upload = (g, t, src) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); return t; };
const HW = 540;   // 무거운 패스 최대 가로
// 칠해지기 → 살랑: 시간(초, 속도 곱한 값) → 칠해진 정도
const ez = x => x < .5 ? 2 * x * x : -1 + (4 - 2 * x) * x, cl = x => Math.max(0, Math.min(1, x));
const revOf = t => ez(cl((t - .4) / 2.2));
const SKIP = () => 2.6;   // 다 칠해질 때까지 (초)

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
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#2a2420'; x.fillRect(0, 0, W, H); return c;   // 사진 없이: 셰이더가 빛 덩어리를 그려요 (NP)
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

// 영상: 장면마다 같은 효과를 거는 필터 ('atl-…' 이름이면 무엇이든, filters.js addResolver). 영상은 가로 360으로 그리고 (붓 뭉침 3까지), 시작할 때 한 번 칠해진 뒤 붓결이 살랑 (190차)
const VF = new Map();
function vrun(q, src, ctx) {
  const R = gl(); if (!R) return null; const g = R.g;
  if (!R.vt) { R.vt = newTex(g); R.vt2 = newTex(g); R.vp = newTex(g); }
  upload(g, R.vt, src); upload(g, R.vt2, small(src));
  const pw = Math.min(360, src.width), ph = Math.max(1, Math.round(pw * src.height / src.width));
  paintTo(R, R.vp, pw, ph, q[1], R.vt, R.vt2, 0, 3);
  const t = vT(q, ctx); return compose(R, src.width, src.height, q, R.vp, R.vt, revOf(t), t, 0);   // 190차: 영상도 시작할 때 한 번 칠해져요
}
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: (src, ctx) => vrun(q, src, ctx) || src });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function atelier(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd catl mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : '#2a2420'; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c), q = parse(c); return JSON.stringify([cv.width, cv.height, s ? '' : q[0], c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 텍스처 · 1/3 사본은 바뀔 때만, 그림(무거운 패스)은 사진 · 화풍이 바뀔 때만 다시 그려요 (카드마다 하나)
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv), mi = parse(c)[1], g = R.g;
  if (!(el._lk === k && el._tx && el._txg === GEN)) {
    const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height;
    const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W));
    if (el._txg === GEN) [el._tx, el._t2, el._pt].forEach(t => t && g.deleteTexture(t));
    el._tx = upload(g, newTex(g), src); el._t2 = upload(g, newTex(g), small(src)); el._pt = newTex(g); el._pm = -1; el._txg = GEN; el._lk = k;
  }
  if (el._pm !== mi) { const W = cv.width, H = cv.height, pw = Math.min(HW, W), ph = Math.round(pw * H / W); paintTo(R, el._pt, pw, ph, mi, el._tx, el._t2, noPh(c)); el._pm = mi; }
  return el._pt;
}
function paint(el, t = null) {   // t = null: 정지 그림 (다 칠한 그림) · 숫자: 움직이는 중 (초)
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const q = parse(el._c), k = spdOf(el._c)[2], live = t != null && k > 0, pt = texOf(el), out = pt && compose(G, W, H, q, pt, el._tx, live ? revOf(t * k) : 1, live ? t * k : 0, noPh(el._c));
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; if (el._eb !== el.style.background) { try { const d = x.getImageData(1, cv.height >> 1, 1, 1).data; el.style.background = `rgb(${d[0]},${d[1]},${d[2]})`; el._eb = el.style.background; } catch (e) {} }   /* 203차: 그린 뒤 카드 바탕 = 가장자리 색 (둥근 모서리 가장자리에 사진 · 검정이 1px 선처럼 비치지 않게) */ }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = '#2a2420'; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만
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
      if (!el.isConnected) { LIVE.delete(el); if (G && el._txg === GEN) [el._tx, el._t2, el._pt].forEach(t => t && G.g.deleteTexture(t)); el._tx = el._t2 = el._pt = null; el._lk = null; continue; }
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
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192), g = R.g;
  if (!R.tt) { R.tt = newTex(g); R.tt2 = newTex(g); R.tp = newTex(g); }
  upload(g, R.tt, src); upload(g, R.tt2, small(src)); paintTo(R, R.tp, 192, 192, q[1], R.tt, R.tt2, o.ok ? 0 : 1);
  const out = compose(R, 192, 192, q, R.tp, R.tt, 1, 0, o.ok ? 0 : 1); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '들꽃 사이로 난 길을 천천히 걸었다. 오늘은 그림 같은 하루였다.', title: '들꽃이 핀 길', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'atelier', name: '아틀리에', info: '내 사진 · 영상이 그린 그림처럼 바뀌어요 · 화풍 20 · 물감 톤 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => atelier(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',   // 칩 이름은 편집기 공통 (색 조합 · 섞는 방식), 내용은 물감 톤 · 화풍
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '물감만 남겼어요', noPhotoTag: '물감만',
  tone: () => '#2a2420',
  perf: el => el._ms,
  replay: c => { REP.set(cardKey(c), (REP.get(cardKey(c)) || 0) + 1); },   // 190차: 3/3에서 전개를 한 번 더
  intro: c => SKIP(c),   // 190차: 펼쳐지는 데 걸리는 시간 (초, 보통 속도) — 나중 MP4 길이용
};
