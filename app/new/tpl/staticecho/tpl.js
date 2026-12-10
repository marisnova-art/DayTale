// 템플릿 틀: 스태틱 에코 (Static Echo · 이펙트, 12-10 186차). 앤드류 레퍼런스 = 사진 · 영상을 흔들고 깨는 글리치 코드 → 느낌만
// 오늘의 장면이 신호처럼 흔들리다 남은 잔상. 사진은 알아볼 수 있게 남기고, 잔잔히 흔들리다 가끔 크게 깨져요 (셰이더가 시간으로 정해서 영상도 같게)
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 색 빛 덩어리가 깨져요. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'aft-<색>-<섞기>-<방향>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식 · 방향
// 그리기: 리페인트와 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/staticecho/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 빛 복도 이미지)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1.1], ['fast', '빠르게', 2.2]];   // 색이 밝기를 따라 흐르는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 갈라지는 색 A, B, 단색 모니터(1)]
export const PAL = [['원래 색', '#ff0000', '#00ffff', 0], ['레드 · 시안', '#ff2a3c', '#18e6ff', 0], ['마젠타 · 그린', '#ff1fd0', '#2cff7a', 0], ['블루 · 옐로', '#2a5bff', '#ffe23a', 0], ['오렌지 · 블루', '#ff7a1a', '#1f6bff', 0],
  ['핑크 · 민트', '#ff7ab8', '#6fffd8', 0], ['퍼플 · 라임', '#9b4dff', '#c6ff3a', 0], ['흑백', '#ffffff', '#9a9a9a', 1], ['앰버 모니터', '#ffb52e', '#ff6a00', 1], ['그린 모니터', '#3dff7a', '#0fae4a', 1],
  ['블루 모니터', '#5fb4ff', '#2a5cff', 1], ['네온 핑크 · 블루', '#ff3d9a', '#3d7bff', 0], ['코랄 · 틸', '#ff6f61', '#14b8a6', 0], ['골드 · 바이올렛', '#f5c542', '#7a3dff', 0], ['레드 · 블루', '#ff2d2d', '#2d5bff', 0],
  ['체리 · 스카이', '#e0124f', '#7cc8ff', 0], ['라임 · 마젠타', '#b8ff2e', '#ff2ec8', 0], ['바이올렛 · 오렌지', '#8a3dff', '#ff8a1f', 0], ['아이스 · 로즈', '#bfefff', '#ff9bb8', 0], ['세피아', '#e8c48a', '#8a5a2b', 1]];
// 섞는 방식 20 (영문 이름은 주석: Old Tape · Datamosh · CRT · Liquid · Pixel Drift · Broken Frame · Pixel Sort · RGB Split · Signal Noise · Wave Tear · Slice · Mirror · Echo · Interlace · Melt · Zoom Burst · Bit Crush · Ghost · Scan Roll · Chroma Shift)
export const MIX = ['오래된 테이프', '번진 장면', '브라운관', '흐르는 기억', '세로 밀림', '조각난 순간', '줄 정렬', '색 분리', '신호 잡음', '물결 찢김', '가로 조각', '거울 반쪽', '겹친 잔상', '엇갈린 줄', '녹아내림', '튕긴 확대', '깎인 색', '흐린 유령', '롤링 화면', '색 흔들림'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 조각난 순간 · 오래된 테이프 · 겹친 잔상
const EXF = { 7: [0, 5, 0], 21: [8, 0, 0], 35: [13, 12, 1] }, EXT = { 7: '오늘의 잔상', 21: '흔들려도 괜찮아', 35: '다시 떠오른 장면' };
const fid = (p, m, d) => `aft-${p}-${m}-${d}`;
const parseId = id => { const m = /^aft-(\d+)-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(1, +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 0];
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
uniform sampler2D T; uniform vec2 R; uniform float M, TM, NP, DIR, MONO; uniform vec3 A, B;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 raw(vec2 q){if(DIR>.5)q=q.yx;q=clamp(q,0.,1.);if(NP>.5){float t=TM*.35;float g=clamp(.5+.26*sin(q.x*3.1+t)*cos(q.y*2.3-t*.8)+.2*sin((q.x+q.y)*4.2-t*1.3)+.12*cos(q.x*7.-q.y*5.+t*.6),0.,1.);return mix(B*.25,A,g*g)*.9+g*.1;}return texture2D(T,q).rgb;}   // 사진 없이: 색 빛 덩어리
vec3 tone(vec3 c){float l=lm(c);if(MONO>.5)return mix(B*l*.6,A,smoothstep(.15,1.,l))*1.05;return mix(c,mix(B*.45,A,smoothstep(.05,.95,l))*1.08,.38);}
vec3 ph(vec2 q){return tone(raw(q));}
vec3 split(vec2 q,float o){float a=lm(raw(q+vec2(o,0.))),b=lm(raw(q-vec2(o,0.)));vec3 c=ph(q);vec3 s=A*a+B*b;return mix(c,clamp(s*.75+c*.35,0.,1.),.85);}
void main(){
  vec2 u=vUv; if(DIR>.5)u=u.yx;
  float tt=TM, y=u.y, x=u.x; int m=int(M+.5); vec3 c;
  float sg=floor(tt/1.7), sf=fract(tt/1.7), bu=.12+.88*step(.5,h1(sg+.5))*pow(sin(sf*3.14159),6.);   // 잔잔히 흔들리다 가끔 크게 깨지는 순간
  float band=step(1.-(.12+.35*bu),h1(floor(y*40.)+floor(tt*6.)*13.)); float bo=(h1(floor(y*40.)*3.1+floor(tt*6.))-.5)*.25*(.3+bu);
  if(m==0){float j=(n1(y*80.+tt*20.)-.5)*.006+band*bo*.25;float tr=smoothstep(.0,.02,abs(fract(y-tt*.07)-.5));vec2 q=vec2(x+j+(1.-tr)*.03,y);vec3 a=split(q,.004+.006*bu);vec3 s=(ph(q-vec2(.006,0.))+ph(q-vec2(.012,0.)))*.5;c=mix(a,s,.35)*(.9+.1*sin(y*R.y*1.6));}
  else if(m==1){vec2 b=floor(u*vec2(16.,20.));float k=step(.8-.4*bu,h2(b+floor(tt*3.)));vec2 o=(vec2(h2(b+7.),h2(b+3.))-.5)*vec2(.25,.06)*k;vec2 q=u+o;q.x-=k*fract(q.x*8.)*.05;c=split(q,.003+.01*k);}
  else if(m==2){vec2 d=u-.5;float r2=dot(d,d);vec2 q=.5+d*(1.+r2*.28);c=split(q+vec2(band*bo*.15,0.),.003+.004*bu);c*=.78+.22*sin(y*R.y*2.1);c*=smoothstep(.75,.25,length(d*vec2(1.,1.1)));if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)c=vec3(0.);}
  else if(m==3){vec2 w=vec2(n2(u*3.+vec2(tt*.3,0.)),n2(u*3.+vec2(0.,tt*.25)+5.))-.5;c=split(u+w*(.07+.06*bu),.004);}
  else if(m==4){float o=sin(x*31.+tt*2.)*.03*(.5+bu)+(h1(floor(x*60.))-.5)*.04*step(.7,h1(floor(x*60.)+floor(tt*4.)));c=split(vec2(x,y+o),.003);}
  else if(m==5){vec2 b=floor(u*vec2(24.,30.));float k=step(.97-.5*bu,h2(b+floor(tt*5.)));vec2 o=(vec2(h2(b*1.3+floor(tt*5.)),h2(b*2.1))-.5)*vec2(.35,.12)*k;c=split(u+o+vec2(band*bo,0.),.004+.012*k);}
  else if(m==6){float rw=floor(y*R.y/3.);float sel=step(.45-.3*bu,h1(rw*.37+floor(tt*2.)));float st=h1(rw*1.7)*.6;float qx=x>st?mix(x,st,.85*sel*smoothstep(st,st+.4,x)):x;c=split(vec2(qx,y),.003);}
  else if(m==7){c=split(u,.012+.02*bu+band*.03);}
  else if(m==8){vec3 a=split(u+vec2(band*bo*.3,0.),.004);c=a+(h2(u*R+floor(tt*24.))-.5)*(.25+.2*bu);float ln=step(.985-.03*bu,h1(floor(y*R.y/2.)+floor(tt*12.)*.77));c=mix(c,vec3(h1(y+tt)),ln*.7);}
  else if(m==9){float o=sin(y*18.+tt*1.5)*.04+sin(y*47.-tt)*.015+band*bo;c=split(vec2(x+o*(.6+bu),y),.005);}
  else if(m==10){float sl=floor(y*12.+n1(tt)*2.);float o=(h1(sl+floor(tt*2.))-.5)*.22*(.4+bu);c=split(vec2(x+o,y),.004+abs(o)*.04);}
  else if(m==11){float mx=x<.5?x:1.-x+(.02+.03*bu)*sin(y*9.+tt);c=split(vec2(mx+band*bo*.2,y),.004);}
  else if(m==12){vec3 a=ph(u),b1=ph(u+vec2(.035+.02*bu,0.)),b2=ph(u-vec2(.06,0.));c=a*.62+A*lm(b1)*.38+B*lm(b2)*.3;}
  else if(m==13){float r=mod(floor(y*R.y/3.),2.);float o=(r-.5)*(.012+.02*bu)+band*bo*.3;c=split(vec2(x+o,y),.003);}
  else if(m==14){float d=n1(x*40.+3.+tt*.2)*n1(x*7.)*(.1+.15*bu);float q=y-d*smoothstep(0.,1.,y+.2);c=mix(split(vec2(x,q),.003),ph(vec2(x,q-.02)),.25);}
  else if(m==15){float sl=floor(y*7.+tt);float z=1.+(h1(sl)-.3)*.25*(.5+bu);c=split(vec2(.5+(x-.5)/z,y)+vec2(band*bo*.2,0.),.004+.006*bu);}
  else if(m==16){vec3 a=split(u,.003);float lv=9.-3.*bu;c=floor(a*lv+.5)/lv;}
  else if(m==17){vec3 a=ph(u);float g=lm(a);c=mix(vec3(g),a,.35)*.85+(A*.25+B*.15)*lm(ph(u+vec2(.05,.01)))+(h2(u*R+floor(tt*24.))-.5)*.12;}
  else if(m==18){float r=fract(y+tt*.08);float seam=smoothstep(.0,.015,r)*smoothstep(1.,.97,r);c=split(vec2(x+band*bo*.2,r),.004)*(.3+.7*seam)+vec3(1.)*(1.-smoothstep(.0,.008,abs(r-.985)))*.25;}
  else {float sl=floor(y*24.+tt*3.);float k=h1(sl);vec3 tc=k<.33?A:k<.66?B:vec3(1.);vec3 a=split(u,.004+.006*bu);c=mix(a,a*tc*1.3,.35+.3*step(.6,h1(sl+2.)));}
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
    const u = {}; ['T', 'R', 'M', 'TM', 'NP', 'DIR', 'MONO', 'A', 'B'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('staticecho gl', e); G = false; }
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
  const [pi, mi, di] = q, P = PAL[pi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.M, mi); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np); g.uniform1f(u.DIR, di); g.uniform1f(u.MONO, P[3]);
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
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][1]}`;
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

// 영상: 장면마다 같은 효과를 거는 필터 ('aft-…' 이름이면 무엇이든, filters.js addResolver)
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

function staticecho(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cech mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : PAL[parse(c)[0]][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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

const SAMPLE = { html: '지나간 장면이 자꾸 떠올랐다. 흔들려도 오늘은 오늘대로 남겨 두기로 했다.', title: '오늘의 잔상', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 900, h: 900, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'staticecho', name: '스태틱 에코', info: '내 사진 · 영상이 흔들리고 깨지는 잔상 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), Math.random() < .8 ? 0 : 1), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => staticecho(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, Math.random() < .8 ? 0 : 1); },   // 방향은 가로 80% · 세로 20%
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '잔상만 남겼어요', noPhotoTag: '잔상만',
  tone: c => PAL[parse(c)[0]][1],
  perf: el => el._ms,
};
