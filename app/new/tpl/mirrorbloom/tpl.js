// 템플릿 틀: 미러 블룸 (Mirror Bloom · 이펙트, 12-10 194차). 앤드류 레퍼런스 = 크로매틱 포스터 코드 (만화경 · 거울 · 팔레트 맵 · 블룸) → 느낌만
// 우리 이펙트에 없던 만화경 · 거울이 중심: 내 사진 · 영상을 조각으로 잘라 거울처럼 돌려 붙여 꽃처럼 피어나는 무늬. 색은 원본 또는 사이키델릭 포스터 톤
// 모션 유형 A (바로 적용): 무늬가 천천히 돌고 사진 안에서 보는 자리가 조금씩 흘러가 계속 새로 피어나요. 멈췄다 다시 가운데로 오면 이어서
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 색 꽃잎 무늬가 만화경이 돼요. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'mbl-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: 리퀴드 스캔과 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/mirrorbloom/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 위에서 본 꽃다발, 제미나이 마크 지움)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];   // 무늬가 도는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 팔레트 5색 | null(사진 색), 맵 세기, 반복(밴드), 포스터 단계, 디더, 블룸, 특수 0 없음 · 1 솔라 · 2 프리즘]
export const PAL = [['원본', null, 0, 1, 0, 0, .25, 0], ['원본 블룸', null, 0, 1, 0, 0, .9, 0], ['애시드 레인보우', ['#7a00ff', '#00c3ff', '#00ff66', '#ffcc00', '#ff0090'], .85, 2, 0, 0, .4, 0], ['열화상', ['#000010', '#3300aa', '#ff0033', '#ffaa00', '#ffffff'], 1, 1, 0, 0, .3, 0], ['네온 레이브', ['#0a0014', '#00ffee', '#ff00ff', '#ffee00', '#ffffff'], .9, 1.5, 0, 0, .5, 0],
  ['베이퍼', ['#2d1b69', '#7b2ff7', '#f72fd0', '#ff9de6', '#ffe9f7'], .85, 1, 0, 0, .4, 0], ['라임', ['#001a00', '#008f11', '#3dff00', '#ccff00', '#f8ffd0'], .85, 1, 0, 0, .3, 0], ['적외선', ['#02001a', '#5a00a8', '#e8143c', '#ff9500', '#fff3c4'], .95, 1, 0, 0, .3, 0], ['딥 오션', ['#000428', '#004e92', '#00c6ff', '#7dffd4', '#eafffb'], .85, 1, 0, 0, .4, 0], ['선셋 헤이즈', ['#1a0533', '#7a1f7a', '#ff3f6c', '#ff9e4f', '#ffe66d'], .85, 1, 0, 0, .4, 0],
  ['모노 포스터', ['#000000', '#3a3a3a', '#8c8c8c', '#d4d4d4', '#ffffff'], 1, 1, 4, .25, 0, 0], ['사이버 그레이프', ['#0d0221', '#460a68', '#c700b6', '#ff2079', '#00f0ff'], .9, 1.5, 0, 0, .4, 0], ['파스텔 꿈', ['#6a5a8a', '#a8a0e0', '#ffb8d8', '#ffe2b8', '#fffaf0'], .75, 1, 0, 0, .35, 0], ['골드 미러', ['#140a00', '#5a3a08', '#c8901e', '#ffd98a', '#fff6dc'], .95, 1.5, 0, 0, .4, 0], ['루비 로즈', ['#140006', '#5a0018', '#d01848', '#ff8aa8', '#ffe8ee'], .9, 1, 0, 0, .35, 0],
  ['민트 글라스', ['#00201a', '#00604e', '#20c8a0', '#a8ffe4', '#f0fffa'], .85, 1, 0, 0, .35, 0], ['원본 포스터', null, 0, 1, 5, .2, .15, 0], ['솔라', null, 0, 1, 0, 0, .3, 1], ['크롬 밴드', ['#000000', '#555555', '#ffffff', '#444444', '#dddddd'], 1, 3, 0, 0, .2, 0], ['프리즘', null, 0, 1, 0, 0, .35, 2]];
// 섞는 방식 20 [이름, 종류 0 만화경 · 1 좌우 거울 · 2 상하 거울 · 3 네 방향 · 4 소용돌이 만화경 · 5 타일 · 6 가운데 만화경 · 7 대각 거울 · 8 타일 만화경 · 9 고리, 조각 수, 확대, 도는 방향]
const MIXD = [['만화경 6', 0, 6, .8, 1], ['만화경 8', 0, 8, .8, -1], ['만화경 12', 0, 12, .85, 1], ['삼각 만화경', 0, 3, .75, 1], ['사각 만화경', 0, 4, .8, -1],
  ['좌우 거울', 1, 2, 1, 1], ['상하 거울', 2, 2, 1, 1], ['네 방향 거울', 3, 4, 1, 1], ['소용돌이 6', 4, 6, .8, 1], ['소용돌이 10', 4, 10, .85, -1],
  ['타일 반복', 5, 2, 1, 1], ['가운데 만화경', 6, 8, .8, 1], ['큰 꽃 16', 0, 16, .9, -1], ['오각 만화경', 0, 5, .8, 1], ['좁은 만화경', 0, 6, .42, 1],
  ['넓은 만화경', 0, 6, 1.25, -1], ['대각 거울', 7, 4, 1, 1], ['타일 만화경', 8, 6, .7, 1], ['반사 고리', 9, 6, .9, 1], ['소용돌이 거울', 4, 4, 1, -1]];
export const MIX = MIXD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 만화경 6 원본 · 소용돌이 6 베이퍼 · 큰 꽃 16 골드 미러
const EXF = { 7: [0, 0], 21: [5, 8], 35: [13, 12] }, EXT = { 7: '오늘의 꽃', 21: '피어나는 마음', 35: '빛나는 하루' };
const fid = (p, m) => `mbl-${p}-${m}`;
const parseId = id => { const m = /^mbl-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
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
uniform sampler2D T; uniform vec2 R; uniform float TM, NP, TY, NS, ZM, DR, MX, RP, PO, DI, BL, SP; uniform vec3 P0, P1, P2, P3, P4;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec2 mir(vec2 q){return 1.-abs(1.-mod(q,2.));}
vec3 src(vec2 q){q=mir(q);if(NP>.5){float t=TM*.25;vec2 g=q*5.+vec2(.5*sin(t*.3),0.);vec2 id=floor(g);vec2 f=fract(g)-.5;f+=(vec2(h2(id),h2(id+3.))-.5)*.25;   // 사진 없이: 작은 색 꽃이 가득한 무늬
  float a=atan(f.y,f.x),r=length(f),k=5.+floor(h2(id+9.)*4.);float pe=.5+.5*cos(a*k+t+h2(id)*6.);float fl=smoothstep(.04,0.,r-.2-.13*pe);float ce=smoothstep(.08,.0,r-.02);
  vec3 hc=.55+.45*cos(6.283*(h2(id+5.)+vec3(0.,.33,.67)));vec3 bg=vec3(.06,.16,.08)+.06*sin(g.x*3.+g.y*2.);return mix(bg,hc*(.7+.3*pe),fl)+vec3(1.,.85,.4)*ce*.6;}return texture2D(T,q).rgb;}
vec3 pal(float t){t=clamp(t,0.,1.)*4.;if(t<1.)return mix(P0,P1,t);if(t<2.)return mix(P1,P2,t-1.);if(t<3.)return mix(P2,P3,t-2.);return mix(P3,P4,t-3.);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec2 warp(vec2 u){
  float a=R.x/R.y;vec2 p=u-.5;p.x*=a;int ty=int(TY+.5);float rot=TM*.07*DR;
  vec2 dc=.5+vec2(sin(TM*.11),cos(TM*.09))*.12;   // 사진 안에서 보는 자리가 천천히 흘러요
  float ang=atan(p.y,p.x),rad=length(p);
  if(ty==0||ty==4||ty==6||ty==9){
    if(ty==4)ang+=rad*3.2*DR;
    if(ty==9)rad=abs(fract(rad*2.2-TM*.03)-.5)*.9;
    float sg=6.2831853/NS;ang=mod(ang+rot,sg);ang=abs(ang-sg*.5);
    vec2 q=vec2(cos(ang),sin(ang))*rad*ZM;q.x/=a;return q+dc;}
  if(ty==1){vec2 q=rt(rot*.3)*vec2(abs(p.x),p.y);q.x/=a;return q*ZM+dc;}
  if(ty==2){vec2 q=vec2(p.x,abs(p.y));q.x/=a;return q*ZM+dc+vec2(sin(TM*.05)*.05,0.);}
  if(ty==3){vec2 q=abs(rt(rot*.5)*abs(p));q.x/=a;return q*ZM+dc;}
  if(ty==5){vec2 q=p*2.6+vec2(TM*.04,TM*.03);return mir(q)*.5+dc-.25;}
  if(ty==7){vec2 q=rt(rot*.4)*abs(rt(.7854)*p);q.x/=a;return q*ZM+dc;}
  vec2 tp=p*2.;vec2 id=floor(tp+.5);vec2 f=tp-id;float an=atan(f.y,f.x),rr=length(f);float sg=6.2831853/NS;an=mod(an+rot*(mod(id.x+id.y,2.)>.5?1.:-1.),sg);an=abs(an-sg*.5);vec2 q=vec2(cos(an),sin(an))*rr*ZM;q.x/=a;return q+dc;
}
void main(){
  vec2 q=warp(vUv);vec3 c;
  if(SP>1.5)c=vec3(src(q+vec2(.006,0.)).r,src(q).g,src(q-vec2(.006,0.)).b);else c=src(q);
  if(TY>5.5&&TY<6.5){vec2 pp=vUv-.5;pp.x*=R.x/R.y;float d=length(pp);c=mix(src(vUv),c,smoothstep(.36,.32,d));c*=1.-.35*smoothstep(.31,.34,d)*smoothstep(.39,.35,d);}   // 가운데만: 가장자리는 사진 그대로
  if(BL>0.){vec3 b=vec3(0.);for(int i=0;i<6;i++){float an=float(i)*1.047+.3;vec3 s=src(q+vec2(cos(an),sin(an))*.018);b+=s*smoothstep(.55,.95,lm(s));}c+=b/6.*BL*1.2;}   // 밝은 곳이 은은하게 번져요
  if(SP>.5&&SP<1.5)c=mix(c,abs(c*2.-1.),.85);
  if(DI>0.)c+=(h2(vUv*R)-.5)*DI;
  if(PO>1.5)c=floor(clamp(c,0.,1.)*(PO-.001))/(PO-1.);
  if(MX>0.){float t=fract(lm(clamp(c,0.,1.))*RP*.999);c=mix(c,pal(t),MX);}
  c+=(h2(vUv*R+fract(TM)*37.)-.5)*.02;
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
    const u = {}; ['T', 'R', 'TM', 'NP', 'TY', 'NS', 'ZM', 'DR', 'MX', 'RP', 'PO', 'DI', 'BL', 'SP', 'P0', 'P1', 'P2', 'P3', 'P4'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('mirrorbloom gl', e); G = false; }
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
  const [pi, mi] = q, P = PAL[pi], M = MIXD[mi], cs = P[1] || ['#000000', '#000000', '#000000', '#000000', '#000000']; void lv;
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np);
  g.uniform1f(u.TY, M[1]); g.uniform1f(u.NS, M[2]); g.uniform1f(u.ZM, M[3]); g.uniform1f(u.DR, M[4]);
  ['P0', 'P1', 'P2', 'P3', 'P4'].forEach((k, i) => g.uniform3fv(u[k], col(cs[i])));
  g.uniform1f(u.MX, P[2]); g.uniform1f(u.RP, P[3]); g.uniform1f(u.PO, P[4]); g.uniform1f(u.DI, P[5]); g.uniform1f(u.BL, P[6]); g.uniform1f(u.SP, P[7]);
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
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${(PAL[parse(c)[0]][1] || ['', '', '', '#ffd98a'])[3]}`;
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

// 영상: 장면마다 같은 효과를 거는 필터 ('mbl-…' 이름이면 무엇이든, filters.js addResolver)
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

function mirrorbloom(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cmbl mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : '#1a1020'; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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
  else if (!G) { const s = photoSrc(el._c), o = s && load(s); if (o?.ok) x.drawImage(fitPhoto(o, W, H, el._c.bg), 0, 0); else { x.fillStyle = '#1a1020'; x.fillRect(0, 0, W, H); } cv._drawn = 1; }   // GL이 아예 없으면 사진만 (잠깐 끊긴 것이면 이전 그림 그대로)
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

const SAMPLE = { html: '꽃집 앞을 지나다 한 다발을 샀다. 집에 와서 펼쳐 보니 마음이 활짝 피었다.', title: '오늘의 꽃', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'mirrorbloom', name: '미러 블룸', info: '내 사진 · 영상이 만화경처럼 피어나는 카드 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => mirrorbloom(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '무늬만 남겼어요', noPhotoTag: '무늬만',
  tone: c => (PAL[parse(c)[0]][1] || ['', '', '', '#ffd98a'])[3],
  perf: el => el._ms,
};
