// 템플릿 틀: 사일런트 아워 (Silent Hour · 이펙트, 12-10 196차). 앤드류 레퍼런스 = 야경 스포트라이트 그레이딩 코드 → 느낌만
// 클래식하고 레트로한 그윽한 색 보정 + 살짝 가라앉힌 밤 + 크고 부드러운 빛 한 줄기. 고요하고 조금 스산한 도시 장면 느낌 (작가 이름은 쓰지 않아요)
// 모션 유형 A (바로 적용): 숨 쉬는 미세한 확대 · 바람 같은 일렁임 · 빛이 천천히 떠돌아요. 셰이더가 시간으로 정해서 영상도 같게
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도. 사진이 없으면 저녁 구름 하늘을 비춰요. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'shr-<색>-<섞기>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식
// 그리기: 스펙트라와 같은 방식 (WebGL 캔버스 하나를 모든 카드가 같이 써요, 셰이더 한 번)
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const SAMPLE_PH = 'tpl/silenthour/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 노을 구름과 아파트 실루엣, 미드저니 V9)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];   // 일렁임 · 빛이 떠도는 빠르기
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 그림자색, 빛 물들임색, 채도, 색온도(+ 따뜻), 색 맵 섞기]
export const PAL = [['늦은 오후','#1f5560','#e8c27a',.85,.12,0.35],['밤 식당','#0f3a2c','#e8f0b0',.8,-.02,0.5],['녹턴','#1a5a64','#b8c860',.9,.05,0.45],['세피아 오후','#3a2a1c','#e8c890',.45,.18,0.45],['바랜 녹색','#2a4a38','#d8d8a0',.6,0,0.5],
['새벽 블루','#14305a','#c8d8e8',.7,-.15,0.4],['호박 가로등','#1c2440','#f0a850',.85,.2,0.4],['시네마 틸','#0e4a58','#f0a070',.95,.08,0.3],['흑백 필름','#202020','#f0f0f0',0,0,0],['크림 벽','#3a4a50','#f0e0c0',.7,.08,0.35],
['코발트 밤','#0a1a50','#a8b8f0',.75,-.2,0.45],['와인 밤','#3a1020','#f0b8a0',.8,.06,0.4],['회색 아침','#3a4048','#e0e0d8',.45,-.05,0.25],['올리브 그린','#2a3a10','#d0d080',.8,.04,0.5],['레몬 빛','#203848','#f0e070',.85,.1,0.45],
['장미 황혼','#2a1a3a','#f0b0b0',.8,.08,0.45],['모래 빛','#4a3a2a','#f0d8a8',.6,.14,0.4],['짙은 숲','#0a2a1a','#a8d090',.85,0,0.45],['라벤더 저녁','#2a2050','#e0c8f0',.75,-.05,0.45],['구리 빛','#2a1a10','#f0a060',.85,.22,0.4]];
// 섞는 방식 20 [이름, 빛 X, 빛 Y, 반경, 부드러움, 세로 비율, 밝은 곳 강조, 앰비언트(밤 깊이), 빛 세기, 대비, 블랙, 비네팅, 비스듬한 빛 각도(0 없음), 일렁임]
const MIXD = [['고요한 빛',.62,.5,.6,.85,1.05,.55,.16,1.35,1.15,.06,.45,0,.5],['깊은 밤',.6,.55,.45,.8,1.1,.6,.06,1.6,1.25,.09,.6,0,.5],['늦은 오후 빛줄기',.3,.3,.7,.9,1,.45,.22,1.2,1.15,.05,.35,-35,.4],['옆 창문 빛',.15,.5,.75,.9,1.6,.5,.15,1.4,1.2,.07,.4,0,.4],['위에서 내리는 빛',.5,.05,.85,1,1,.5,.18,1.3,1.1,.05,.4,0,.45],
['구석 빛',.85,.2,.55,.9,1,.55,.12,1.5,1.2,.08,.5,0,.5],['낮게 깔린 빛',.5,1,.7,.9,.7,.5,.14,1.4,1.15,.07,.45,0,.5],['한가운데',.5,.5,.5,.8,1,.55,.1,1.5,1.2,.08,.55,0,.5],['넓고 은은하게',.55,.45,1.1,1,1,.4,.3,1.05,1.05,.04,.3,0,.4],['스산한 바람',.6,.5,.6,.85,1,.55,.12,1.4,1.2,.08,.5,0,1.4],
['석양 빛줄기',.8,.25,.7,.9,1,.45,.18,1.3,1.2,.06,.4,30,.4],['가로등 아래',.35,.15,.45,.85,1.7,.6,.08,1.7,1.25,.09,.55,0,.5],['짙은 대비',.6,.5,.55,.7,1,.65,.08,1.6,1.45,.12,.5,0,.4],['바랜 필름',.55,.5,.9,1,1,.4,.28,1.1,.95,.02,.35,0,.5],['고요한 새벽',.4,.2,.9,1,1,.45,.24,1.1,1.05,.04,.3,0,.3],
['빈 거리',.7,.6,.5,.85,1.2,.6,.1,1.5,1.25,.08,.6,0,.6],['두 줄기 빛',.5,.3,.8,.9,1,.5,.16,1.3,1.15,.06,.4,-55,.4],['밤의 창가',.75,.45,.4,.75,1.4,.65,.07,1.7,1.3,.1,.55,0,.5],['안개 낀 밤',.55,.45,.8,1,1,.4,.2,1.2,.9,.03,.45,0,.8],['마지막 빛',.9,.5,.65,.9,1.3,.5,.12,1.5,1.2,.08,.5,15,.5]];
export const MIX = MIXD.map(m => m[0]);
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 늦은 오후 고요한 빛 · 호박 가로등 깊은 밤 · 녹턴 늦은 오후 빛줄기
const EXF = { 7: [0, 0], 21: [6, 1], 35: [2, 2] }, EXT = { 7: '고요한 시간', 21: '혼자 남은 저녁', 35: '오늘이 저물 때' };
const fid = (p, m) => `shr-${p}-${m}`;
const parseId = id => { const m = /^shr-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2])] : null; };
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
const FS = `precision highp float;${FILM_GLSL}varying vec2 vu;uniform sampler2D T;uniform vec2 R;uniform float PM,TM,NP,LX,LY,RAD,SO,AN,KY,AMB,IN,CO,CRU,VG,SL,DP,SAT,TP;uniform vec3 SH,HT;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 src(vec2 u){if(NP>.5){float cl=fbm(u*vec2(2.2,3.)+vec2(TM*.02,0.));vec3 sky=mix(vec3(.10,.16,.24),vec3(.30,.38,.46),u.y);return mix(sky,vec3(.75,.55,.42),smoothstep(.45,.75,cl)*smoothstep(.15,.6,u.y))*(.6+.4*smoothstep(1.,.3,u.y));}return texture2D(T,clamp(u,0.,1.)).rgb;}
void main(){
  vec2 u=vu;float t=TM;
  float br=1.+sin(t*.31)*.014;vec2 q=(u-.5)/(1.03*br)+.5;q+=vec2(sin(t*.113),cos(t*.091))*.008;
  vec2 np=q*3.2;vec2 w=vec2(fbm(np+vec2(t*.06,0.)),fbm(np+vec2(3.7,t*.045)))-.5;w.y*=.38;q+=w*DP*.012;q.x+=sin(q.y*17.+t*.85)*.0012*DP;
  vec3 c=src(q);
  c*=vec3(1.+TP*.3,1.,1.-TP*.3);
  vec2 lp=vec2(LX+sin(t*.19)*.03,LY+cos(t*.146)*.025);
  vec2 d=u-lp;d.x*=R.x/R.y;d.y/=AN;float dist=length(d);
  float m=1.-smoothstep(RAD*(1.-SO*.92),RAD*(1.+SO*1.35),dist);m=pow(clamp(m,0.,1.),1.6);
  if(abs(SL)>.5){float a=radians(SL);vec2 dn=vec2(cos(a),sin(a));vec2 e=u-lp;e.x*=R.x/R.y;float pr=dot(e,vec2(-dn.y,dn.x));float band=exp(-pr*pr*28.)*(.8+.2*sin(t*.4));if(SL<-50.){float pr2=pr-.28;band=max(band,exp(-pr2*pr2*40.));}m=max(m*.7,band);}
  float L0=lm(c);float key=smoothstep(.04,.52,L0);float lit=m*mix(1.,key,KY);
  c*=AMB+lit*IN;
  c=(c-.28)*CO+.28;c=max(c,0.);c=pow(c,vec3(1./1.06));
  float L1=lm(c);c=mix(vec3(L1),c,mix(SAT*.42,SAT,clamp(lit*1.2,0.,1.)));
  c=max(c-CRU,0.)/(1.-CRU);c=c/(1.+c*.55);
  float L2=clamp(lm(c),0.,1.);
  c+=SH*(1.-smoothstep(0.,.55,L2))*.34;c=mix(c,c*(.6+.8*HT),smoothstep(.18,.95,L2)*.5);
  if(PM>0.){float tt=clamp(lm(c)*1.15,0.,1.);vec3 A=SH*.35,B=mix(SH,HT,.5),C=HT;vec3 pp=tt<.5?mix(A,B,tt*2.):mix(B,C,tt*2.-1.);c=mix(c,pp,PM);}
  vec2 vg=(u-.5)*vec2(R.x/R.y,1.);c*=clamp(1.-VG*pow(clamp(length(vg)/.78,0.,1.6),2.1),0.,1.);
  c=filmG(c,u*R,t,.08);   // 208차: 필름 알갱이
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const MK = ['LX', 'LY', 'RAD', 'SO', 'AN', 'KY', 'AMB', 'IN', 'CO', 'CRU', 'VG', 'SL', 'DP'];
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
    const u = {}; ['T', 'R', 'TM', 'NP', 'PM', 'SAT', 'TP', 'SH', 'HT', ...MK].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('silenthour gl', e); G = false; }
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
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.TM, t); g.uniform1f(u.NP, np); void lv;
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 1]));
  g.uniform3fv(u.SH, col(P[1])); g.uniform3fv(u.HT, col(P[2])); g.uniform1f(u.SAT, P[3]); g.uniform1f(u.TP, P[4]); g.uniform1f(u.PM, P[5]);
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
// 글자색을 안 골랐으면 흰색 (글자 그림자) — 늘 어둡게 가라앉은 장면이라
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

// 영상: 장면마다 같은 효과를 거는 필터 ('shr-…' 이름이면 무엇이든, filters.js addResolver)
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

function silenthour(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cshr mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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

const SAMPLE = { html: '퇴근길에 올려다본 하늘. 구름만 붉게 남고 창문 몇 개에 불이 켜졌다. 아무도 없는 시간이 좋았다.', title: '고요한 시간', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 1056, h: 1024, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 1056, h: 1024, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'silenthour', name: '사일런트 아워', info: '내 사진 · 영상이 고요하고 그윽한 밤빛 장면이 되는 카드 · 섞는 방식 20 · 색 조합 20', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length)), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => silenthour(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 모두 새로 (183차 규칙: 셔플은 늘 전체)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '저녁 하늘빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
