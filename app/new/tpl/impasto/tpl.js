// 템플릿 틀: 임파스토 (포스터, 12-11 233차). 앤드류 레퍼런스(바탕색 위 비뚤어진 사각 박스 + 모서리 글)의 느낌만, 식과 코드는 새로 작성:
// 내 사진이 두꺼운 유화(임파스토)로 바뀌어 사각 계열 박스 안에 들어가요. 붓 뭉침 → 결 따라 붓질(평평한 물감, 두께 = 알파) → 두께에 비끼는 빛 · 캔버스 올
// 박스 모양 6 (사각 · 비뚤어진 사각 · 깎인 사각 · 여섯 모 · 사다리꼴 · 평행사변형, 앤드류: 사각 계열만) · 기울기 · 크기 · 자리 랜덤 + 그림자
// 글 = 제목(굵게) + 내용(작게)이 박스 바깥 모서리 한 곳에 (점선 박스 없음) · 바탕색 20 (룩 칸) · 그림 칸 = 임파스토(기본) · 원본
// c.filter 'imp-<바탕색>-<그림>' (영상도 같은 이름의 필터) · 모션 (A형): 4.5초마다 박스가 다음 모양으로 옮겨 가고, 빛이 천천히 흔들려 물감 결이 반짝여요
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';

const W0 = 1080, VW = 600, VH = 750;   // 그리기 좌표 600 × 750 (4:5)
const SAMPLE_PH = 'tpl/impasto/sample.webp';   // 기본 사진 (앤드류 12-11 Gemini 해바라기, 표시 지움)
// 바탕색 20 [이름, 바탕, 글자색]
export const PAL = [['코발트', '#1f4aa8', '#0f1424'], ['슬레이트', '#2a3640', '#f1ede4'], ['포레스트', '#1e5a3c', '#f1ede4'], ['샌드', '#d9a26e', '#1a1612'], ['버밀리언', '#a8341f', '#f6efe4'],
  ['미드나잇', '#18213a', '#efe9dc'], ['올리브', '#5d6435', '#f3eedf'], ['머스터드', '#d4a424', '#17140c'], ['테라코타', '#b4573a', '#f8efe6'], ['세이지', '#9fb09a', '#16191a'],
  ['크림', '#ece3cf', '#1b1a17'], ['차콜', '#2b2a2a', '#efe8da'], ['프러시안', '#173f5f', '#f1ece2'], ['로즈', '#d98f8c', '#1d1414'], ['라일락', '#a99ac4', '#15131c'],
  ['틸', '#1f6f6c', '#f3efe5'], ['버건디', '#5c1f2a', '#f4ebe2'], ['스카이', '#8fb6d6', '#121820'], ['피스타치오', '#b9c98a', '#151810'], ['오커', '#b9822e', '#16110a']];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const PATS = [{ id: 'm0', name: '임파스토' }, { id: 'm1', name: '원본' }];
export const SHAPES = ['사각', '비뚤어진 사각', '깎인 사각', '여섯 모', '사다리꼴', '평행사변형'];
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^imp-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(1, +m[2])] : null; };
const EXF = { 7: [0, 0], 21: [4, 0], 35: [3, 0] };   // 예시 7 · 21 · 35 = 코발트 · 버밀리언 · 샌드
const parse = c => (!c?.filter && EXF[c?.seed]) || parseId(c?.filter) || EXF[c?.seed] || [Math.floor(rng(((c?.seed || 1) ^ 0x1a9f37) >>> 0)() * PAL.length), 0];
export const lookOf = c => LOOKS[parse(c)[0]];
const lookFid = (c, id) => `imp-${num(id)}-${parse(c)[1]}`;
const patOf = c => PATS[parse(c)[1]];
const patFid = (c, id) => `imp-${parse(c)[0]}-${num(id)}`;
export const LAYOUT_NAME = { A: '' };   // 배치 칸 없음 (글은 박스 모서리, 셔플로)
export const layoutOf = () => 'A';
const inkOf = c => PAL[parse(c)[0]][2];
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return (.299 * v[0] + .587 * v[1] + .114 * v[2]) / 255; };

// ── 박스 모양: 단위 상자(-1..1) 안 48점 (모양끼리 점마다 이어져서 옮겨 갈 때 부드럽게) ──
function resample(p, N = 48) {
  const seg = []; let L = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, d]); L += d; }
  const out = []; let k = 0, acc = 0;
  for (let j = 0; j < N; j++) { const t = j / N * L; while (acc + seg[k][2] < t) { acc += seg[k][2]; k = (k + 1) % seg.length; } const [a, b, d] = seg[k], q = (t - acc) / (d || 1); out.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]); }
  return out;
}
function outline(id, r) {
  const j = () => (r() - .5) * .22, sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let p;
  if (id === 0) p = sq;
  else if (id === 1) p = sq.map(v => [v[0] + j(), v[1] + j()]);
  else if (id === 2) { const c = r() * 4 | 0, e = .3 + r() * .25; p = []; sq.forEach((v, i) => { if (i !== c) return p.push(v); const a = sq[(i + 3) % 4], b = sq[(i + 1) % 4]; p.push([v[0] + (a[0] - v[0]) * e / 2, v[1] + (a[1] - v[1]) * e / 2], [v[0] + (b[0] - v[0]) * e / 2, v[1] + (b[1] - v[1]) * e / 2]); }); }
  else if (id === 3) { const a = .25 + r() * .25, b = .2 + r() * .3; p = [[-1, -1 + a], [-.1, -1], [1, -1 + b * .6], [1, 1 - b], [.1, 1], [-1, 1 - a * .5]]; }
  else if (id === 4) { const a = .12 + r() * .12; p = r() < .5 ? [[-1 + a, -1], [1 - a, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, -1], [1 - a, 1], [-1 + a, 1]]; }
  else { const a = (.1 + r() * .1) * (r() < .5 ? 1 : -1); p = [[-1 + Math.max(0, a) * 2, -1], [1 + Math.min(0, a) * 2, -1], [1 - Math.max(0, a) * 2, 1], [-1 - Math.min(0, a) * 2, 1]]; }
  let bi = 0, bd = 9; p.forEach((v, i) => { const d = Math.hypot(v[0] + 1, v[1] + 1); if (d < bd) { bd = d; bi = i; } });   // 왼쪽 위 꼭짓점부터
  return resample(p.slice(bi).concat(p.slice(0, bi)));
}
const SC = new Map();
function sceneOf(seed, k = 0) {   // 씨앗 + 차례 k → 박스 하나 (모양 · 크기 · 기울기 · 자리 · 글 모서리)
  const kk = seed + ':' + k; if (SC.has(kk)) return SC.get(kk);
  const r = rng(((seed || 1) * 977 + k * 131 + 7) >>> 0), id = Math.floor(r() * 6);
  const pts = outline(id, r); let w = .58 + r() * .24; const asp = .95 + r() * .5; let h = w * VW * asp / VH; if (h > .64) { h = .64; w = h * VH / asp / VW; }
  const ang = (r() - .5) * .16, corner = r() * 4 | 0, cx = .5 + (r() - .5) * (.9 - w) * .7, cy = (corner > 1 ? .45 : .57) + (r() - .5) * (.8 - h) * .25;
  const o = { id, pts, w, h, ang, cx, cy, corner };
  if (SC.size > 400) SC.clear(); SC.set(kk, o); return o;
}
const mixS = (a, b, t) => ({ id: t < .5 ? a.id : b.id, pts: a.pts.map((p, i) => [p[0] + (b.pts[i][0] - p[0]) * t, p[1] + (b.pts[i][1] - p[1]) * t]), w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t, ang: a.ang + (b.ang - a.ang) * t, cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, corner: t < .5 ? a.corner : b.corner });
const PER = 4.5, MOV = 1.6;   // 4.5초마다, 1.6초 동안 옮겨 가요
function sceneAt(seed, t) {
  if (t == null) return sceneOf(seed, 0);
  const k = Math.floor(t / PER), q = Math.min(1, (t - k * PER) / MOV), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
  const S = q >= 1 ? sceneOf(seed, k + 1) : mixS(sceneOf(seed, k), sceneOf(seed, k + 1), e);
  return { ...S, cy: S.cy + Math.sin(t * .7) * .006 };
}

// ── WebGL: 붓 뭉침 → 붓질(두께) → 빛. 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 p; varying vec2 vu; void main(){ vu = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const NO = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float L(vec3 c){return dot(c,vec3(.299,.587,.114));}`;
// 1) 붓 뭉침 (네 방향 중 가장 고른 쪽 색). 알파 = 밝기 두께 (영상용)
const F1 = `precision highp float; varying vec2 vu; uniform sampler2D T; uniform vec2 R; uniform float KR; ${NO}
vec3 s(vec2 u){return texture2D(T,clamp(u,0.,1.)).rgb;}
void main(){vec2 px=1./R;vec3 m0=vec3(0),m1=m0,m2=m0,m3=m0,s0=m0,s1=m0,s2=m0,s3=m0;float cn=0.;
 for(int i=0;i<=3;i++)for(int j=0;j<=3;j++){if(float(i)>KR||float(j)>KR)continue;vec2 o=vec2(float(i),float(j))*px*1.2;vec3 a=s(vu-o),b=s(vu+o*vec2(1,-1)),d=s(vu+o*vec2(-1,1)),e=s(vu+o);
 m0+=a;s0+=a*a;m1+=b;s1+=b*b;m2+=d;s2+=d*d;m3+=e;s3+=e*e;cn+=1.;}
 m0/=cn;m1/=cn;m2/=cn;m3/=cn;float v0=dot(s0/cn-m0*m0,vec3(1)),v1=dot(s1/cn-m1*m1,vec3(1)),v2=dot(s2/cn-m2*m2,vec3(1)),v3=dot(s3/cn-m3*m3,vec3(1));
 float mv=min(min(v0,v1),min(v2,v3));vec3 c=mv==v0?m0:mv==v1?m1:mv==v2?m2:m3;
 float l=L(c);vec3 c2=mix(vec3(l),c,1.18);gl_FragColor=vec4(clamp(c2,0.,1.),.3+.45*l+.15*n(vu*R*.08));}`;
// 2) 붓질: 결(밝기 경계) 방향의 길쭉한 붓 자국을 가운데 색으로 평평하게. 큰 붓 17 + 디테일 많은 곳엔 작은 붓 8. 알파 = 물감 두께
const F2 = `precision highp float; varying vec2 vu; uniform sampler2D T, O; uniform vec2 R; uniform float SD; ${NO}
vec3 s(vec2 u){return texture2D(T,clamp(u,0.,1.)).rgb;}
vec3 so(vec2 u){return texture2D(O,clamp(u,0.,1.)).rgb;}
vec2 tg(vec2 u,vec2 px){float gx=0.,gy=0.;for(int i=-1;i<=1;i++){vec2 o=vec2(float(i))*px*3.;
 gx+=L(s(u+vec2(px.x*3.,o.y)))-L(s(u-vec2(px.x*3.,-o.y)));gy+=L(s(u+vec2(o.x,px.y*3.)))-L(s(u-vec2(-o.x,px.y*3.)));}
 vec2 gr=vec2(gx,gy);float m=length(gr);float a=n(u*2.5+SD)*6.28;vec2 f=vec2(cos(a),sin(a));return m>.02?normalize(mix(f,vec2(-gr.y,gr.x)/m,smoothstep(.02,.12,m))):f;}
vec4 layer(vec2 q,float S,float sd,vec2 px,out float cov){vec2 gi=floor(q/S);float best=-1.;vec4 res=vec4(0);cov=0.;
 for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 id=gi+vec2(i,j);vec2 c=(id+.5+(vec2(h1(id+sd),h1(id+sd+9.1))-.5)*.9)*S;
  vec2 cu=c*px;vec2 t=tg(cu,px);vec2 d=q-c;d=vec2(dot(d,t),dot(d,vec2(-t.y,t.x)));
  float ln=S*(1.5+h1(id+sd+3.)*.8),wd=S*(.55+h1(id+sd+5.)*.25);
  float e=(d.x*d.x)/(ln*ln)+(d.y*d.y)/(wd*wd)+(n(d*.25+id)-.5)*.25;
  if(e<1.){float pr=h1(id+sd+7.);if(pr>best){best=pr;cov=1.;
   vec3 col=mix(s(cu+t*px*d.x*.6),so(q*px),.18);
   float prof=1.-d.y*d.y/(wd*wd);float br=n(vec2(d.x*.08,d.y*.9)+id*3.)*.5;float rid=smoothstep(.55,1.,e)*.35;
   res=vec4(col,clamp(.25+prof*.45+br*.2+rid,0.,1.));}}}
 return res;}
void main(){vec2 px=1./R,q=vu*R;float c1,c2;
 vec4 a=layer(q,17.,SD,px,c1);vec4 b=layer(q,8.,SD+31.,px,c2);
 vec2 g2=vec2(L(so(vu+vec2(px.x*2.,0)))-L(so(vu-vec2(px.x*2.,0))),L(so(vu+vec2(0,px.y*2.)))-L(so(vu-vec2(0,px.y*2.))));
 float det=smoothstep(.05,.18,length(g2));
 vec4 r=c1>0.?a:vec4(s(vu),.3);if(c2>0.&&(det>h1(floor(q/8.)+SD)*.9||c1<1.))r=b;
 vec3 c=r.rgb;float l=L(c);c=mix(vec3(l),c,1.25);c=(c-.5)*1.1+.5;gl_FragColor=vec4(clamp(c,0.,1.),r.a);}`;
// 3) 빛 (매번): 물감 두께에 비끼는 빛 + 캔버스 올. OR = 원본 (사진 그대로)
const F3 = `precision highp float; varying vec2 vu; uniform sampler2D T; uniform vec2 R, FS, UO, US; uniform float LA, LZ, OR; ${NO}
float hh(vec2 u){return texture2D(T,u).a;}
void main(){vec2 u=UO+vu*US;vec4 o=texture2D(T,u);
 if(OR>.5){gl_FragColor=vec4(o.rgb,1.);return;}
 vec2 px=1./R;float hx=hh(u+vec2(px.x,0))-hh(u-vec2(px.x,0)),hy=hh(u+vec2(0,px.y))-hh(u-vec2(0,px.y));
 vec2 cq=vu*FS;float wv=(sin(cq.x*2.3)*.5+.5)*(sin(cq.y*2.3+sin(cq.x*.5))*.5+.5);
 vec3 N=normalize(vec3(-hx*3.4,hy*3.4,1.));N=normalize(N+vec3(wv-.5,wv-.5,0)*.05);
 vec3 Ld=normalize(vec3(cos(LA),sin(LA),LZ));float df=dot(N,Ld);
 vec3 Hv=normalize(Ld+vec3(0,0,1));float sp=pow(max(dot(N,Hv),0.),30.)*.32*smoothstep(.3,.65,o.a);
 vec3 c=o.rgb*(.74+.36*df)+vec3(1.,.97,.9)*sp;c*=.94+.08*wv;
 vec2 e=min(vu,1.-vu);c*=.9+.1*smoothstep(0.,.08,min(e.x,e.y));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
let G = null;
function gpu() {
  if (G !== null) return G;
  G = false;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: false });
    if (!g) return G;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; });   // 180차 규칙: 끊기면 다음 그리기에서 새로 (그림도 다시)
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const prog = (fs, names) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(p); const u = {}; names.forEach(k => { u[k] = g.getUniformLocation(p, k); }); return { p, u, ap: g.getAttribLocation(p, 'p') }; };
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    G = { cv, g, buf: b, P1: prog(F1, ['T', 'R', 'KR']), P2: prog(F2, ['T', 'O', 'R', 'SD']), P3: prog(F3, ['T', 'R', 'FS', 'UO', 'US', 'LA', 'LZ', 'OR']), tex: new Map(), fb: g.createFramebuffer(), vt: null };
  } catch (e) { console.warn('impasto gl', e); G = false; }
  return G;
}
function mkTex(w, h, src) {
  const { g } = G, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
  [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
  if (src) upload(t, src); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
  return t;
}
function upload(t, src) { const { g } = G; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); }
function run(P, inT, out, w, h, uni) {
  const { g } = G;
  g.bindFramebuffer(g.FRAMEBUFFER, out ? G.fb : null); if (out) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, out, 0);
  g.viewport(0, 0, w, h); g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, G.buf);
  g.enableVertexAttribArray(P.ap); g.vertexAttribPointer(P.ap, 2, g.FLOAT, false, 0, 0);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, inT); g.uniform1i(P.u.T, 0);
  if (uni.O) { g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, uni.O); g.uniform1i(P.u.O, 1); g.activeTexture(g.TEXTURE0); }
  for (const k in uni) { if (k === 'O' || !P.u[k]) continue; const v = uni[k]; Array.isArray(v) ? g.uniform2f(P.u[k], v[0], v[1]) : g.uniform1f(P.u[k], v); }
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  if (out) g.bindFramebuffer(g.FRAMEBUFFER, null);
}
const OW = 560;   // 그림 폭 (사진마다 한 번)
function texOf(key, src) {   // 사진 → { raw, oil(처음 쓸 때 한 번), w, h }
  let o = G.tex.get(key); if (o) return o;
  const iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height, w = OW, h = Math.round(ih / iw * OW);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
  o = { raw: mkTex(0, 0, c), oil: null, w, h };
  if (G.tex.size > 10) { const k = G.tex.keys().next().value, d = G.tex.get(k); G.g.deleteTexture(d.raw); d.oil && G.g.deleteTexture(d.oil); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}
function oilOf(o) {
  if (o.oil) return o.oil;
  const t1 = mkTex(o.w, o.h), t2 = mkTex(o.w, o.h);
  run(G.P1, o.raw, t1, o.w, o.h, { R: [o.w, o.h], KR: 3 }); run(G.P2, t1, t2, o.w, o.h, { R: [o.w, o.h], SD: 3.7, O: o.raw });
  G.g.deleteTexture(t1); o.oil = t2; return t2;
}
// 그림 한 장 (박스 크기, 커버) → 공용 캔버스
function painting(o, mode, bw, bh, gw, gh, la) {
  const { cv } = G; if (cv.width !== gw || cv.height !== gh) { cv.width = gw; cv.height = gh; }
  const ia = o.w / o.h, fa = bw / bh; let us = [1, 1], uo = [0, 0];
  if (fa > ia) { us = [1, ia / fa]; uo = [0, (1 - us[1]) / 2]; } else { us = [fa / ia, 1]; uo = [(1 - us[0]) / 2, 0]; }
  run(G.P3, mode ? o.raw : (o.vid ? o.raw : oilOf(o)), null, gw, gh, { R: [o.w, o.h], FS: [bw, bh], UO: uo, US: us, LA: la, LZ: .75, OR: mode ? 1 : 0 });
  return cv;
}

// ── 바탕: 색 + 은은한 빛 + 고운 둥근 필름 입자 (한 번 만들어 둬요) ──
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas'); c.width = 900; c.height = 1125; const x = c.getContext('2d'), r = rng(5);
  for (let i = 0; i < 52000; i++) { const s = r() < .7 ? .6 : r() < .8 ? .9 : 1.3, l = r() < .45; x.fillStyle = l ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.07)'; x.beginPath(); x.arc(r() * 900, r() * 1125, s, 0, 6.3); x.fill(); }
  return (GRAIN = c);
}
const SHD = document.createElement('canvas');   // 그림자: 1/4 크기로 흐리게 그려서 늘려요 (매번 큰 shadowBlur 안 써요)
// 장면 그리기: 바탕 + 그림자 + 박스(그림). x = 2D, D = 배율 (실제 px / 600)
function drawScene(x, D, c, S, o, la, mode) {
  const P = PAL[parse(c)[0]];
  x.setTransform(D, 0, 0, D, 0, 0); x.globalCompositeOperation = 'source-over';
  x.fillStyle = P[1]; x.fillRect(0, 0, VW, VH);
  const rg = x.createRadialGradient(VW * .45, VH * .4, 50, VW * .5, VH * .5, VW * .9); rg.addColorStop(0, 'rgba(255,255,255,.07)'); rg.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = rg; x.fillRect(0, 0, VW, VH);
  x.globalCompositeOperation = lum(P[1]) > .5 ? 'multiply' : 'source-over'; x.drawImage(grain(), 0, 0, VW, VH); x.globalCompositeOperation = 'source-over';
  const fw = S.w * VW, fh = S.h * VH, cx = S.cx * VW, cy = S.cy * VH;
  const path = new Path2D(); S.pts.forEach((p, i) => { const X = p[0] * fw / 2, Y = p[1] * fh / 2; i ? path.lineTo(X, Y) : path.moveTo(X, Y); }); path.closePath();
  // 그림자
  const k = .25 * D; SHD.width = Math.ceil(VW * k); SHD.height = Math.ceil(VH * k); const sx = SHD.getContext('2d');
  sx.setTransform(k, 0, 0, k, -4000, 0); sx.translate(cx + 5, cy + 10); sx.rotate(S.ang); sx.shadowColor = 'rgba(0,0,0,.4)'; sx.shadowBlur = 26 * k; sx.shadowOffsetX = 4000; sx.fillStyle = '#000'; sx.fill(path);   // 모양은 왼쪽 밖에, 그림자만 제자리에
  x.drawImage(SHD, 0, 0, VW, VH);
  // 박스 안 그림
  let a = 9, b = -9, e = 9, f = -9; S.pts.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); e = Math.min(e, p[1]); f = Math.max(f, p[1]); });
  const bx = a * fw / 2, by = e * fh / 2, bw = (b - a) * fw / 2, bh = (f - e) * fh / 2;
  x.save(); x.translate(cx, cy); x.rotate(S.ang); x.clip(path);
  if (o) { const gk = Math.min(D, 1.6), gw = Math.max(8, Math.round(bw * gk)), gh = Math.max(8, Math.round(bh * gk)); x.drawImage(painting(o, mode, bw, bh, gw, gh, la), bx, by, bw, bh); }
  else { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(bx, by, bw, bh); }
  x.restore();
}

// ── 글: 박스 바깥 모서리 한 곳 (제목 굵게 + 내용 작게, 같은 글꼴) ──
const FONT = "'Pretendard Variable', 'Pretendard', sans-serif";
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? '').replace(/\s+/g, ' ').trim();
const typing = el => !!el.closest('.wr.typ');
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)) }; }
function wrap(x, t, maxW, maxL) {   // 어절로 줄 나누기 (최대 maxL줄, 넘치면 …)
  const out = [];
  for (const para of t.split('\n')) { let cur = ''; for (const w of para.split(' ').filter(Boolean)) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width <= maxW || !cur) cur = n; else { out.push(cur); cur = w; } } if (cur) out.push(cur); }
  if (out.length > maxL) { out.length = maxL; let s = out[maxL - 1]; while (s.length > 1 && x.measureText(s + '…').width > maxW) s = s.slice(0, -1); out[maxL - 1] = s + '…'; }
  return out.map(s => { let z = s; if (x.measureText(z).width > maxW) { while (z.length > 1 && x.measureText(z + '…').width > maxW) z = z.slice(0, -1); z += '…'; } return z; });
}
function paintText(cv, c, el, S) {
  const x = cv.getContext('2d'), D = cv.width / VW, o = txt(el);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  if (!o.text || (!o.title && !o.body)) return;
  x.setTransform(D, 0, 0, D, 0, 0);
  const T1 = 30, T2 = 18, maxW = VW * .5; let t1 = T1;
  x.font = `800 ${t1}px ${FONT}`; while (o.title && x.measureText(o.title).width > VW * .62 && t1 > 18) { t1 -= 1; x.font = `800 ${t1}px ${FONT}`; }
  x.font = `600 ${T2}px ${FONT}`; const lines = o.body ? wrap(x, o.body, maxW, 3) : [];
  x.font = `800 ${t1}px ${FONT}`; const tw0 = o.title ? x.measureText(o.title).width : 0; x.font = `600 ${T2}px ${FONT}`;
  const tw = Math.max(tw0, ...lines.map(l => x.measureText(l).width)), bh = (o.title ? t1 * 1.3 : 0) + lines.length * T2 * 1.45;
  const sxn = S.corner % 2 ? 1 : -1, syn = S.corner > 1 ? 1 : -1, fw = S.w * VW, fh = S.h * VH, cx = S.cx * VW, cy = S.cy * VH;
  const wp = S.pts.map(p => { const a = p[0] * fw / 2, b = p[1] * fh / 2; return [cx + a * Math.cos(S.ang) - b * Math.sin(S.ang), cy + a * Math.sin(S.ang) + b * Math.cos(S.ang)]; });
  const X = sxn < 0 ? Math.min(...wp.map(p => p[0])) : Math.max(...wp.map(p => p[0])), Y = syn < 0 ? Math.min(...wp.map(p => p[1])) : Math.max(...wp.map(p => p[1]));
  let tx = sxn < 0 ? X : X - tw, ty = syn < 0 ? Y - bh - VH * .022 : Y + VH * .026;
  tx = Math.max(VW * .06, Math.min(VW * .94 - tw, tx)); ty = Math.max(VH * .045, Math.min(VH * .955 - bh, ty));
  x.fillStyle = inkOf(c); x.textBaseline = 'top'; x.textAlign = 'left';
  let y = ty; if (o.title) { x.font = `800 ${t1}px ${FONT}`; x.fillText(o.title, tx, y); y += t1 * 1.3; }
  x.font = `600 ${T2}px ${FONT}`; lines.forEach((l, i) => x.fillText(l, tx, y + i * T2 * 1.45));
}

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
const lightAt = t => t == null ? 2.3 : 2.3 + Math.sin(t * .55) * 1.1;

// 영상: 같은 바탕색 · 그림 ('imp-<바탕색>-<그림>'). 영상은 가볍게 (붓 뭉침 + 밝기 두께, 폭 320), 박스는 멈춰 있고 빛만 흔들려요
const VSEED = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  return { id, m: -1, d: 0, name: PAL[q[0]][0], run: src => {
    if (!gpu()) return src;
    const w = 320, h = Math.round(src.height / src.width * 320);
    if (!G.vt || G.vt.sw !== src.width || G.vt.w !== w || G.vt.h !== h) { G.vt = { src: mkTex(src.width, src.height), raw: null, w, h, sw: src.width, vid: true }; G.vt.k = mkTex(w, h); }
    upload(G.vt.src, src);
    run(G.P1, G.vt.src, G.vt.k, w, h, { R: [src.width, src.height], KR: 2 });
    const o = { raw: q[1] ? G.vt.src : G.vt.k, w: q[1] ? src.width : w, h: q[1] ? src.height : h, vid: true };
    const out = G.vout || (G.vout = document.createElement('canvas')); if (out.width !== src.width || out.height !== src.height) { out.width = src.width; out.height = src.height; }
    const seed = VSEED.get(id) || 7;
    drawScene(out.getContext('2d'), src.width / VW, { filter: id }, sceneOf(seed, 0), o, lightAt(performance.now() / 1000 % 1000), q[1]);
    return out;
  } };
});

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintAll(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  const vid = !!c.bg?.vd, S = sceneAt(c.seed || 1, vid ? null : t), mode = parse(c)[1];
  if (c.filter) VSEED.set(c.filter, c.seed || 1);
  if (!vid && gpu()) {
    const s = photoSrc(c) || SAMPLE_PH, im = load(s);
    if (!im.ok) { im.p.then(() => im.ok && paintAll(el, t)); }
    else { const o = texOf(s, im.img); drawScene(cv.getContext('2d'), cv.width / VW, c, S, o, mode ? 0 : lightAt(t), mode); }
  } else if (!vid) drawScene(cv.getContext('2d'), cv.width / VW, c, S, null, 0, 1);
  if (t == null || !vid) paintText(tv, c, el, S);
}
function imp(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cimp' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, html = soft(htmlOf(c), edit);
  el.style.setProperty('--bgc', PAL[parse(c)[0]][1]); el.style.setProperty('--ink', inkOf(c));
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mt body" data-f="title" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    <div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="두세 줄로 오늘을 써 보세요">${html}</div>` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, c.filter, c.seed, photoSrc(c), !!c.bg?.vd]); };
const fontsOk = () => { try { return document.fonts.check(`800 40px 'Pretendard Variable'`, '가A'); } catch { return true; } };
async function need(c) { const s = photoSrc(c) || SAMPLE_PH; await Promise.all([load(s).p, document.fonts?.load(`800 40px 'Pretendard Variable'`, '가A').catch(() => {})]); }
function fit(el, c0) {
  if (c0) el._c = c0;
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  el.style.setProperty('--bgc', PAL[parse(c)[0]][1]); el.style.setProperty('--ink', inkOf(c));
  const want = Math.min(W0, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .12) { cv.width = tv.width = want; cv.height = tv.height = Math.round(want * 1.25); el._k = null; }
  const k = key(el);
  const go = () => { el._k = key(el); paintAll(el, el._t0 ? (performance.now() - el._t0) / 1000 : null); };
  if (k !== el._k) { el._k = k; go(); if (!(load(photoSrc(c) || SAMPLE_PH).ok && fontsOk())) need(c).then(go); }
  watch(el);
}
// 모션: 피드 가운데 카드 · 꾸미기 (.play)만. 20번/초. 그릴 땐 캔버스 폭 720까지만 (가볍게)
const LIVE = new Set(); let raf = 0, lastS = 0;
const MPD_S = 9;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastS >= 50) { lastS = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      if (!live(el)) { if (el._t0) { el._t0 = 0; paintAll(el); } continue; }
      if (el._c?.bg?.vd) continue;   // 영상 카드는 영상 칸이 그려요
      if (!el._t0) el._t0 = now;
      let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
      paintAll(el, sec);
    } }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

// 룩(바탕색) · 그림 칸 미리보기: 작은 카드 (내 사진, 없으면 기본 사진)
const TH = new Map();
export const lookThumb = (c, id) => thumbQ(c, [num(id), parse(c)[1]]);
export const patThumb = (c, id) => thumbQ(c, [parse(c)[0], num(id)]);
async function thumbQ(c, q) {
  const s = photoSrc(c) || SAMPLE_PH, kk = s + '|' + q.join('-');
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p; if (!o.ok || !gpu()) return '';
  const cv = document.createElement('canvas'); cv.width = 120; cv.height = 150;
  const S = { ...sceneOf(7, 0), w: .5, h: .44, cx: .5, cy: .5, ang: -.05 };
  drawScene(cv.getContext('2d'), 120 / VW, { filter: `imp-${q[0]}-${q[1]}` }, S, texOf(s, o.img), q[1] ? 0 : 2.3, q[1]);
  const sq = document.createElement('canvas'); sq.width = sq.height = 120; sq.getContext('2d').drawImage(cv, 0, -15);
  const u = sq.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
}

const SAMPLE = { html: '오후 네 시의 빛이 노란 꽃잎 위에 머물렀다.', title: '해바라기 정원', seed: 7, bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, showDate: false };
const firstSeed = () => Math.floor(Math.random() * 1e9);
export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 1; i <= n; i++) paintAll(el, i * .23); return (performance.now() - a) / n; };   // 속도 측정용

export default {
  id: 'impasto', name: '임파스토', info: '내 사진 · 영상이 두꺼운 유화로 · 사각 박스 · 모서리 제목과 글', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }),
  blank: () => ({ html: '', title: '', seed: firstSeed(), filter: 'imp-0-0', bg: { id: 'photo', src: SAMPLE_PH, w: 895, h: 1120, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'A' }),
  render: (c, o) => imp(c, o),
  fit,
  live: true,   // 꾸미기 · 완료에서도 모션 (main.js 포스터 .play)
  prep: need,
  // 셔플: 그림(임파스토 · 원본)은 그대로, 바탕색은 새로 (박스 모양 · 자리 · 글 모서리는 main.js가 바꾸는 seed로)
  shuffle: c => { const [p0, m] = parse(c); let p; do p = Math.floor(Math.random() * PAL.length); while (p === p0); c.filter = `imp-${p}-${m}`; c.layout = 'A'; },
  looks: LOOKS, lookOf, lookFid, lookThumb, lookLabel: '바탕색', layoutOf, layoutName: LAYOUT_NAME, layouts: ['A'], inkOf,
  pats: PATS, patOf, patFid, patThumb, patLabel: '그림', patIcon: 'img',
  tone: c => PAL[parse(c)[0]][1],
};
