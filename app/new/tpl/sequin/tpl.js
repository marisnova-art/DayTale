// 템플릿 틀: 시퀸 (Sequin · 이펙트, 12-10 192차). 앤드류 레퍼런스 = 사진을 칸마다 도형으로 바꾸는 픽셀 코드 → 느낌만
// 사진 색 그대로인 작은 도형(원 · 네모 · 삼각 · 다이아 · 육각 · 십자 · 별 · 선)이 밝기만큼 커지고, 겹치는 곳은 빛처럼 더해져 스팽글처럼 반짝여요
// 모션 유형 A (바로 적용): 도형이 부드러운 노이즈를 따라 커졌다 작아지고, 빛줄기가 대각선으로 지나가며 반짝여요 (뒤집힘 없음, 앤드류 12-10)
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도 · 움직임 3 (한 번 반짝 · 쉬었다 반복 · 계속 반복). 사진이 없으면 색 빛 덩어리가 도형이 돼요
// 값: c.filter = 'sqn-<색>-<섞기>-<움직임>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식 (움직임은 그대로)
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요. 셰이더 한 번 (칸마다 이웃 3×3 칸의 도형만 확인)
// 한 번 반짝 = 롱 셔터의 190차 방식: 카드마다 처음 한 번, 같은 값이면 멈춘 모습을 이어가고, 값을 바꾸거나 3/3에 가면 한 번 더
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/sequin/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 새벽 열기구, 제미나이 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1], ['fast', '빠르게', 1.7]];   // 반짝임 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];

// 색 조합 20 [이름, 바탕, 어두운 쪽, 밝은 쪽, 물들임, 홀로]
export const PAL = [['원본 색', '#07070a', '#000000', '#ffffff', 0, 0], ['밤 무대', '#04050e', '#1a1450', '#9fc4ff', .45, 0], ['골드', '#0b0803', '#3a2208', '#ffd98a', .75, 0], ['실버', '#0a0b0e', '#2b2f3a', '#f2f6ff', .92, 0], ['로즈 골드', '#0e0607', '#4a1a22', '#ffc9b8', .7, 0],
  ['네온', '#05010c', '#3a00a0', '#3dfcff', .55, 0], ['홀로그램', '#06060c', '#000000', '#ffffff', 0, 1], ['파스텔', '#14121a', '#7a6a9a', '#ffe6f2', .55, 0], ['웜', '#0c0604', '#5a1a08', '#ffd0a0', .45, 0], ['쿨', '#03070c', '#08305a', '#c8f0ff', .45, 0],
  ['루비', '#0c0204', '#5a0010', '#ff7a8a', .65, 0], ['에메랄드', '#020a06', '#00402a', '#8affc8', .65, 0], ['사파이어', '#02040e', '#001a6a', '#8ab8ff', .65, 0], ['샴페인', '#0c0a06', '#4a3a22', '#fff2d6', .7, 0], ['코퍼', '#0a0503', '#4a1e0a', '#ffb27a', .7, 0],
  ['라벤더', '#08060e', '#3a2a6a', '#efe0ff', .6, 0], ['선셋', '#0c0406', '#6a1030', '#ffc070', .55, 0], ['모노', '#050505', '#000000', '#ffffff', 1, 0], ['오션', '#020a0e', '#003a4a', '#9ff8ff', .55, 0], ['디스코', '#080408', '#000000', '#ffffff', .15, .6]];
// 섞는 방식 20 [이름, 도형 0 원 · 1 네모 · 2 삼각 · 3 다이아 · 4 육각 · 5 십자 · 6 별 · 7 선, 배치 0 격자 · 1 벌집, 크기 0 밝기 · 1 반전 · 2 고르게, 회전 0 없음 · 1 밝기 따라 · 2 살랑, 흩어짐, 칸 수(가로), 겹침]
const MIXD = [['동그란 시퀸', 0, 1, 0, 2, 0, 52, 1.15], ['네모 타일', 1, 0, 0, 1, 0, 44, 1.05], ['삼각 비늘', 2, 1, 0, 2, 0, 46, 1.2], ['다이아 반짝', 3, 0, 0, 2, 0, 48, 1.25], ['벌집', 4, 1, 2, 0, 0, 44, 1],
  ['십자 별빛', 5, 0, 0, 1, 0, 44, 1.2], ['작은 별', 6, 1, 0, 2, 0, 40, 1.35], ['선 결', 7, 0, 0, 1, 0, 54, 1.3], ['촘촘한 점', 0, 0, 0, 0, 0, 72, .95], ['큰 원', 0, 0, 0, 2, 0, 26, 1.25],
  ['반전 원', 0, 1, 1, 2, 0, 50, 1.1], ['흩어진 비즈', 0, 0, 2, 2, .35, 46, .8], ['겹친 빛 원', 0, 1, 0, 2, 0, 38, 1.7], ['반전 다이아', 3, 1, 1, 2, 0, 46, 1.2], ['돌아가는 네모', 1, 1, 0, 2, 0, 40, 1.1],
  ['큰 별', 6, 0, 0, 2, 0, 24, 1.45], ['겹친 비늘', 2, 0, 1, 2, 0, 36, 1.45], ['가는 선 물결', 7, 1, 0, 2, 0, 62, 1.4], ['육각 반짝', 4, 0, 0, 2, 0, 36, 1.05], ['흩어진 별', 6, 0, 0, 2, .4, 42, 1.3]];
export const MIX = MIXD.map(m => m[0]);
export const PLAY = ['한 번 반짝', '쉬었다 반복', '계속 반복'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const PLAYS = PLAY.map((m, i) => ({ id: 'q' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 동그란 시퀸 원본 색 · 다이아 반짝 골드 (쉬었다 반복) · 겹친 빛 원 홀로그램 (계속 반복)
const EXF = { 7: [0, 0, 0], 21: [2, 3, 1], 35: [6, 12, 2] }, EXT = { 7: '새벽의 열기구', 21: '오늘도 떠올라', 35: '반짝이는 아침' };
const fid = (p, m, k) => `sqn-${p}-${m}-${k}`;
const parseId = id => { const m = /^sqn-(\d+)-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(PLAY.length - 1, +m[3])] : null; };
const parse = c => [...((c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 0])];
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
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D T; uniform vec2 R; uniform float TM, NP, NC, SH, LAY, SZM, ROT, JIT, K, AMT, HOL, EN, SW; uniform vec3 BG, A, B;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 src(vec2 q){q=clamp(q,0.,1.);if(NP>.5){float t=TM*.35;float g=clamp(.5+.26*sin(q.x*3.1+t)*cos(q.y*2.3-t*.8)+.2*sin((q.x+q.y)*4.2-t*1.3)+.12*cos(q.x*7.-q.y*5.+t*.6),0.,1.);return .5+.5*cos(6.283*(g*.8+q.y*.3+vec3(0.,.33,.67)))*g+g*.2;}return texture2D(T,q).rgb;}
float sdBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdTri(vec2 p,float r){const float k=1.7320508;p.y=-p.y;p.x=abs(p.x)-r;p.y=p.y+r/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}
float sdHex(vec2 p,float r){const vec3 k=vec3(-.866025404,.5,.577350269);p=abs(p);p-=2.*min(dot(k.xy,p),0.)*k.xy;p-=vec2(clamp(p.x,-k.z*r,k.z*r),r);return length(p)*sign(p.y);}
float sdStar(vec2 p,float r,float rf){const vec2 k1=vec2(.809016994375,-.587785252292);const vec2 k2=vec2(-.809016994375,-.587785252292);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float sdf(vec2 q,float r){int s=int(SH+.5);
  if(s==0)return length(q)-r;if(s==1)return sdBox(q,vec2(r*.8))-r*.08;if(s==2)return sdTri(q,r*.95);if(s==3)return abs(q.x)+abs(q.y)-r*1.05;
  if(s==4)return sdHex(q,r*.88);if(s==5)return min(sdBox(q,vec2(r,r*.28)),sdBox(q,vec2(r*.28,r)));if(s==6)return sdStar(q,r*1.05,.45);return sdBox(q,vec2(r,r*.16));}
vec3 grade(vec3 c){float l=lm(c);c=clamp(mix(vec3(l),c,1.25),0.,1.);return mix(c,mix(A,B,smoothstep(.02,.98,l)),AMT);}
void main(){
  vec2 p=vUv*R; float cs=R.x/NC, aa=max(.8,R.x/600.); vec3 acc=vec3(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    float cy=floor(p.y/cs)+float(j); float off=LAY>.5&&mod(cy,2.)>.5?.5:0.; float cx=floor(p.x/cs-off)+float(i); vec2 id=vec2(cx,cy); float hs=h2(id);
    vec2 ce=(vec2(cx+off,cy)+.5)*cs; ce+=(vec2(hs,h2(id+7.))-.5)*cs*JIT*2.+vec2(sin(TM*.7+hs*6.3),cos(TM*.6+hs*5.1))*cs*JIT*.25*EN;
    vec3 col=src(ce/R); float l=lm(col);
    float s=SZM<.5?.5+.5*l:SZM<1.5?.5+.5*(1.-l):.9;
    float nz=n2(ce/R.x*3.2+vec2(TM*.22,TM*.17));   // 부드러운 노이즈 → 커졌다 작아짐
    float d1=dot(ce/R,vec2(.62,.38)); float sw=EN*smoothstep(.13,0.,abs(d1-SW));   // 대각선으로 지나가는 빛줄기
    float r=cs*.5*K*s*(1.+EN*.34*(nz-.5)*2.+sw*.12);
    float an=ROT>.5&&ROT<1.5?l*6.283:hs*.4; if(ROT>.5)an+=EN*sin(TM*.55+hs*6.283)*(ROT>1.5?.5:.8);
    vec2 q=p-ce; q=vec2(q.x*cos(an)+q.y*sin(an),-q.x*sin(an)+q.y*cos(an));
    float a=clamp(.5-sdf(q,r)/aa,0.,1.);
    vec3 c2=grade(col); if(HOL>0.)c2=mix(c2,clamp(c2*(.6+.9*(.5+.5*cos(6.283*(nz*.9+hs*.3+d1*.6+vec3(0.,.33,.67))))),0.,1.),HOL);
    float tw=EN*pow(max(0.,nz*1.6-.6),3.)*.35;
    c2=c2*(.92+tw+sw*.35)+vec3(1.)*(sw*sw*.45*(.5+.5*hs)+tw*.3);
    acc=1.-(1.-acc)*(1.-clamp(c2,0.,1.)*a*.92);
  }
  vec3 base=mix(BG,grade(src(vUv))*.4,.4);
  vec3 c=1.-(1.-base)*(1.-acc); c+=(h2(vUv*R+fract(TM)*37.)-.5)*.02;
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
    const u = {}; ['T', 'R', 'TM', 'NP', 'NC', 'SH', 'LAY', 'SZM', 'ROT', 'JIT', 'K', 'AMT', 'HOL', 'EN', 'SW', 'BG', 'A', 'B'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('sequin gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요. e = [반짝임 세기 0~1, 빛줄기 위치]
function draw(W, H, q, t, tex, img, e = [0, -9], np = 0) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi] = q, P = PAL[pi], M = MIXD[mi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np);
  g.uniform1f(u.SH, M[1]); g.uniform1f(u.LAY, M[2]); g.uniform1f(u.SZM, M[3]); g.uniform1f(u.ROT, M[4]); g.uniform1f(u.JIT, M[5]); g.uniform1f(u.NC, M[6]); g.uniform1f(u.K, M[7]);
  g.uniform3fv(u.BG, col(P[1])); g.uniform3fv(u.A, col(P[2])); g.uniform3fv(u.B, col(P[3])); g.uniform1f(u.AMT, P[4]); g.uniform1f(u.HOL, P[5]);
  g.uniform1f(u.EN, e[0]); g.uniform1f(u.SW, e[1]);
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  return cv;
}
// 움직임: 시간(초, 속도 곱한 값) → [반짝임 세기, 빛줄기 위치]. 한 번 지나가는 데 2.6초, 앞뒤로 부드럽게 켜지고 꺼져요
const cl = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }, DUR = 2.6, REST = 2;
const once = t => [ss(0, .5, t) * (1 - ss(DUR - .3, DUR + .5, t)), -.2 + t / DUR * 1.45];
export const eOf = (mode, t) => {
  if (mode === 0) return t > DUR + .5 ? [0, -9] : once(t);
  if (mode === 1) { const P = DUR + .5 + REST, x = ((t % P) + P) % P; return x > DUR + .5 ? [0, -9] : once(x); }
  const x = ((t % (DUR + .8)) + DUR + .8) % (DUR + .8); return [1, -.2 + x / DUR * 1.45];
};
// 한 번 반짝이 끝날 때까지 (초): 쉬었다 반복도 쉬는 때부터 · 계속 반복은 처음부터
const SKIP = (c, q = parse(c)) => q[2] === 2 ? 0 : DUR + .5;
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
  const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, (W - w) * (b?.x ?? 50) / 100, (H - h) * (b?.y ?? 50) / 100, w, h);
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

}
function fitTitle(el) {
  const t = el.querySelector('.ttl'); if (!t) return; t.style.fontSize = '';
  const lh = parseFloat(getComputedStyle(t).lineHeight) || 1; let f = parseFloat(getComputedStyle(t).fontSize), f0 = f;
  for (let i = 0; i < 6 && t.offsetHeight > lh * 2.2 && f > f0 * .65; i++) { f *= .9; t.style.fontSize = f + 'px'; }
}


// 영상: 장면마다 같은 효과를 거는 필터 ('sqn-…' 이름이면 무엇이든, filters.js addResolver). 영상도 시작할 때 한 번 반짝, 그 뒤로는 고른 움직임
const VF = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: (src, ctx) => { const t = vT(q, ctx); return draw(src.width, src.height, q, t, null, src, eOf(q[2], t)) || src; } });
  return VF.get(id);
});
void addFilter;
// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function sequin(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd csqn mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;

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
function paint(el, t = null) {   // t = null: 정지 그림 (반짝임 없이 고요한 모습) · 숫자: 움직이는 중 (초)
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림 (영상이 멈추거나 시작될 때 바탕색 대신)
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const q = parse(el._c), k = spdOf(el._c)[2], live = t != null && k > 0, tx = texOf(el), out = tx && draw(W, H, q, live ? t * k : 0, tx, null, live ? eOf(q[2], t * k) : [0, -9], noPh(el._c));
  if (out && !G?.g?.isContextLost?.()) { x.drawImage(out, 0, 0); cv._drawn = 1; }
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = PAL[parse(el._c)[0]][1]; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
  el._ms = performance.now() - t0;
}

// 190차 방식 (한 번 반짝): 카드마다 처음 한 번만. 같은 카드 · 같은 값이면 다음부터는 멈춘 모습을 이어가요.
// 꾸미기에서 값(색 · 섞는 방식 · 움직임 · 사진)을 바꾸면 다시 한 번. 3/3에 들어가면 replay()로 한 번 더. 영상도 시작할 때 한 번
const DEV = new Map(), DEVV = new WeakMap(), REP = new Map();
const cardKey = c => c?.id || c;
const devKey = c => JSON.stringify([parse(c), photoSrc(c), c?.bg?.x, c?.bg?.y, c?.bg?.z, REP.get(cardKey(c)) || 0]);
const tOf = (el, now) => { const k = spdOf(el._c)[2] || 1; return (el._t0 ? (now - el._t0) / 1000 : el._acc || 0) + (el._sk || 0) / k; };
function devCheck(el, now) {
  const c = el._c, dk = devKey(c); if (el._dk === dk) return;
  el._dk = dk; el._sk = DEV.get(cardKey(c)) === dk ? SKIP(c) : 0; DEV.set(cardKey(c), dk); el._t0 = now; el._acc = 0;
}
// 영상: 이 영상(ctx)이 시작된 뒤 몇 초인지 (처음 본 영상이면 0부터, 이미 반짝인 영상이면 그 뒤부터)
const vT = (q, ctx) => { if (!ctx) return SKIP({}, q); const now = performance.now(); if (ctx._a0 == null) { const id = JSON.stringify(q); ctx._a0 = now; ctx._sk = DEVV.get(ctx.b || ctx) === id ? SKIP({ filter: '' }, q) : 0; DEVV.set(ctx.b || ctx, id); } return (now - ctx._a0) / 1000 + ctx._sk; };

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만 (초당 30번). 멈추면 그 장면 그대로
const LIVE = new Set(); let raf = 0, lastT = 0;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 32) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); if (el._tx && G) { G.g.deleteTexture(el._tx); el._tx = null; } continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._acc = (now - el._t0) / 1000; el._t0 = 0; } continue; }
      if (!el._t0) el._t0 = now - (el._acc || 0) * 1000;
      devCheck(el, now);
      if (!spdOf(el._c)[2] && el._t1) continue;
      const q = parse(el._c), tt = tOf(el, now) * (spdOf(el._c)[2] || 1);
      if (q[2] === 0 && tt > DUR + .5 && el._still === el._dk) continue;   // 한 번 반짝이 끝나면 더 그리지 않아요
      el._t1 = 1; el._still = q[2] === 0 && tt > DUR + .5 ? el._dk : null;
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
  if (ready(el._c)) { el._still = null; paint(el, el._t0 || el._acc != null ? tOf(el, performance.now()) : null); }
}

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  const out = draw(192, 192, q, 0, null, src, [0, -9], o.ok ? 0 : 1); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = parse(c); q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = parse(c); q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '해가 뜨기 전, 열기구들이 하나둘 떠올랐다. 오늘은 나도 조금 가볍게 시작해 보기로 했다.', title: '새벽의 열기구', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'sequin', name: '시퀸', info: '내 사진 · 영상이 사진 색 도형으로 반짝이는 카드 · 섞는 방식 20 · 색 조합 20 · 움직임 3', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 0), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => sequin(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체), 움직임은 고른 그대로
  shuffle: c => { const [p, m, k] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, k); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PLAYS, patOf: playOf, patFid: playFid, patLabel: '움직임', patIcon: 'loop',   // 네 번째 점선 칸 = 움직임 (롱 셔터와 같은 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '반짝이는 빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][3],
  perf: el => el._ms,
  replay: c => { REP.set(cardKey(c), (REP.get(cardKey(c)) || 0) + 1); },   // 3/3에서 한 번 더 반짝
  intro: c => (parse(c)[2] === 2 ? DUR + .8 : DUR + .5),   // 한 번 반짝이는 데 걸리는 시간 (초, 보통 속도) — 나중 MP4 길이용
};
