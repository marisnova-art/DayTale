// 템플릿 틀: 아카이브 프린트 (포스터, 12-11 222차). 앤드류 레퍼런스(블루프린트 글리치 포스터 엔진)의 바탕 알고리즘을 그대로 살려요:
// 스캔한 종이 위 잉크 한 색 · 내 사진/영상이 하프톤으로 찍히고 아래부터 픽셀 조각으로 바스러져 흩어져요 · 가로 글리치 띠 · 바탕의 코드 글자 칸(랜덤, 계속 바뀜)
// 우리 것: 위 기록 줄(DAYZINE ARCHIVE · 날짜 · 장소) · 제목(영문 블랙레터 · 한글 함렛 Black, 길면 두 줄) · 제목 옆 장식 8가지(셔플) · 아래 띠 + 내 글
// 룩 = 잉크 · 종이 20 + 하프톤 4 (c.filter 'arc-<룩>-<하프톤>', 영상도 같은 이름의 필터) · 배치 A 제목 위 · B 제목 아래 · C 제목 겹침 · 셔플 = 룩 · 하프톤 · 장식 · 코드
// 모션 (A형): 사진이 아주 살짝 숨 쉬고, 흩어진 조각이 천천히 떠다니고, 가끔 글리치 띠가 지나가요. 코드 글자는 몇 줄씩 새로 찍혀요
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { ic } from '../../js/icons.js';

const W0 = 1080, H0 = 1350;
const SAMPLE_PH = 'tpl/archive/sample.webp';   // 기본 사진 (앤드류 12-11 MJ 빛나는 꽃, 검은 바탕 → 자동 뒤집기로 종이 위 꽃)
// 룩 20 [이름, 잉크, 종이]
export const PAL = [['블루프린트', '#1f3bb3', '#f2efe6'], ['시아노타입', '#123a8f', '#e7edf4'], ['카본 블랙', '#1c1c1c', '#efe9dc'], ['레드 스탬프', '#b3231f', '#f4efe4'], ['세피아', '#6b4a1f', '#f5eede'],
  ['바이올렛', '#4a2bb3', '#f1edf6'], ['그린 레저', '#0f5f3f', '#eef2e4'], ['미드나잇', '#14224f', '#eceadf'], ['버건디', '#7a1430', '#f3ebe6'], ['올리브', '#4d5a1c', '#f1efe0'],
  ['틸', '#0e6470', '#e9f1ef'], ['오렌지 잉크', '#c24a12', '#f6efe3'], ['플럼', '#5b2350', '#f2ebef'], ['그래파이트', '#3a3d44', '#ecebe7'], ['코발트 크림', '#2343c9', '#f7f0dc'],
  ['녹슨 빨강', '#8f2d1d', '#efe6d6'], ['숲', '#1f4a2c', '#e8ecdf'], ['인디고', '#2a2f7a', '#e9e8f1'], ['밤 종이 (흰 잉크)', '#ece6d8', '#1a1c22'], ['청사진 (흰 잉크)', '#e9eefb', '#183a8c']];
export const HT = ['점묘', '도트', '줄', '빗금'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^arc-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(HT.length - 1, +m[2])] : null; };
// 예시 7 · 21 · 35 = 블루프린트 점묘 · 세피아 도트 · 카본 블랙 점묘
const EXF = { 7: [0, 0], 21: [4, 1], 35: [2, 0] };
const htPick = r => { const x = r(); return x < .38 ? 0 : x < .76 ? 1 : x < .9 ? 2 : 3; };   // 줄 · 빗금은 피사체를 가려서 덜 자주
const parse = c => (!c?.filter && EXF[c?.seed]) || parseId(c?.filter) || EXF[c?.seed] || (r => [Math.floor(r() * PAL.length), htPick(r)])(rng(((c?.seed || 1) ^ 0x4a7c15) >>> 0));
export const lookOf = c => LOOKS[parse(c)[0]];
const lookFid = (c, id) => `arc-${num(id)}-${parse(c)[1]}`;
// 씨앗마다: 장식 · 코드 배치 · 바스러짐 · 글리치 세기
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 131 + 17) >>> 0);
  return { mark: { 7: 0, 21: 5, 35: 3 }[seed] ?? Math.floor(r() * 8), cseed: Math.floor(r() * 1e6), htScale: 2.2 + r() * .8, htAngle: (r() * 24 - 6) * Math.PI / 180,
    dissolve: .42 + r() * .28, dBlock: 8 + r() * 4, dRange: .26 + r() * .14, sprinkle: .45 + r() * .35, glitch: .3 + r() * .35, gBands: 90 + r() * 40, gSpeed: .06 + r() * .08,
    offY: .06 + r() * .06, fadeTop: .26 + r() * .14 };
}
// 배치: A 제목 위 (레퍼런스) · B 제목 아래 (띠 바로 위) · C 제목 겹침 (사진 아래쪽에 크게)
export const LAYOUT_NAME = { A: '제목 위', B: '제목 아래' };   // 223차 앤드류: 겹침은 빼요
export const layoutOf = c => { if (['A', 'B'].includes(c?.layout)) return c.layout; if (c?.layout === 'C') return 'B'; return rng(((c?.seed || 1) ^ 0x5bd10028) >>> 0)() < .62 ? 'A' : 'B'; };
const inkOf = c => PAL[parse(c)[0]][1];   // 223차: 제목도 룩 잉크 (제목 색 칸 대신 하프톤 칸)
const PATS = HT.map((n, i) => ({ id: 'h' + i, name: n }));
const patOf = c => PATS[parse(c)[1]];
const patFid = (c, id) => `arc-${parse(c)[0]}-${num(id)}`;
const firstSeed = () => { for (;;) { const s = Math.floor(Math.random() * 1e9); if (layoutOf({ seed: s }) === 'A') return s; } };

// ── WebGL: 레퍼런스 장면 셰이더 (종이 · 하프톤 · 바스러짐 · 글리치 띠). 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform vec2 u_res, u_mres, u_mOff; uniform float u_time, u_live, u_htMode, u_htScale, u_htAngle, u_mScale, u_fadeTop, u_dissolve, u_dBlock, u_dRange, u_sprinkle, u_glitch, u_gBands, u_gSpeed, u_seed, u_breath, u_cut, u_top, u_inv;
uniform vec3 u_ink, u_paper; uniform sampler2D u_media;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p + n + 7.13)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.03; a *= .5; } return s; }
float B2(vec2 a){ a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
float bayer8(vec2 p){ return (B2(p * .25) * .0625 + B2(p * .5) * .25 + B2(p)) / 1.3125; }
float lineK(vec2 g, float d, float cell){ float s = sin(g.y / cell * 2.6) * .5 + .5; return step(s, d * 1.15); }
void main(){
  vec2 px = v * u_res; float SC = u_res.y / 1100.; vec2 pv = px / SC; float t = u_time;
  // 종이
  vec3 col = u_paper; float dk = step(dot(u_paper, vec3(.333)), .4);   // 어두운 종이면 결을 밝게
  float fib = fbm(pv * .55) * .6 + fbm(pv * vec2(.035, .5)) * .4;
  col *= 1. - .06 * (fib - .35) * (1. - 2. * dk);
  float st = fbm(pv * .0035 + u_seed * 3.7); col *= 1. - .06 * smoothstep(.52, .85, st) * (1. - dk);
  col *= 1. - .011 * (sin(pv.y * .055 + u_seed * 20.) * .5 + .5);
  col *= 1. - .05 * pow(clamp(length(v - .5) * 1.28, 0., 1.), 2.4);
  // 사진 자리 (세로를 75% 이상 채우게)
  vec2 mres = max(u_mres, vec2(1.)); float fit = min(u_res.x * .92 / mres.x, u_res.y * (u_top - u_cut + .2) / mres.y);   // 224차: 폭 92%까지 크게, 넘치는 위는 종이로 흐려져요
  float s = fit * u_mScale * (1. + .006 * u_breath * sin(t * .55));
  vec2 ds = mres * s, org = vec2((u_res.x - ds.x) * .5, u_res.y * u_cut - ds.y * .04) + u_mOff * u_res, uvm = (px - org) / ds;
  // 글리치 띠
  float bandH = u_res.y / max(u_gBands, 4.), bid = floor(px.y / bandH), tg = floor(t * (.25 + u_gSpeed * 5.)), hb = h21(vec2(bid, u_seed * 13.1 + tg));
  if (hb < .2 * clamp(u_glitch, 0., 2.)) { float hb2 = h21(vec2(bid + 13., u_seed + tg)); uvm.x += (hb2 - .5) * .13 * u_glitch;
    if (hb2 > .55) uvm.x = mix(uvm.x, h21(vec2(bid + 31., u_seed * 7.)), .82 * clamp(u_glitch, 0., 1.));
    if (h21(vec2(bid + 77., tg)) > .8) uvm.y += (h21(vec2(bid, tg + 3.)) - .5) * .015 * u_glitch; }
  // 바스러짐: 아래부터 픽셀 조각 (흩어진 조각은 천천히 떠다녀요)
  vec2 bp = floor(pv / max(u_dBlock, 2.)); float rb = h21(bp + u_seed * 31.7);
  float df = u_dissolve * (.35 + .65 * fbm(bp * .13 + u_seed)) * smoothstep(.62, -.08, uvm.y) + u_dissolve * .4 * smoothstep(.14, 0., min(uvm.x, 1. - uvm.x)) * smoothstep(.85, .25, uvm.y);
  vec2 uvS = uvm; float vis = 1.;
  if (rb < df) { if (h21(bp + vec2(7.7, u_seed * 3.)) < .42) vis = 0.; else uvS = uvm + (h22(bp + vec2(3.1, u_seed)) - .5) * u_dRange * vec2(1.7, .9) + u_live * vec2(sin(t * .5 + rb * 40.), cos(t * .37 + rb * 23.)) * .01; }
  float inside = smoothstep(0., .004, uvS.x) * smoothstep(1., .996, uvS.x) * smoothstep(0., .004, uvS.y) * smoothstep(1., .996, uvS.y) * vis;
  vec3 mc = texture2D(u_media, clamp(uvS, 0., 1.)).rgb; float L = dot(mc, vec3(.299, .587, .114)); L = mix(L, pow(1. - L, .68), u_inv);   // 어두운 바탕 사진은 뒤집어서 종이 위에
  L = clamp((L - .5) * 1.22 + .57, 0., 1.); L = smoothstep(0., .93, L);   // 밝은 배경은 종이로
  float mA = inside * smoothstep(1., 1. - max(u_fadeTop, .001), uvS.y);
  // 하프톤
  float ca = cos(u_htAngle), sa = sin(u_htAngle); vec2 hp = mat2(ca, -sa, sa, ca) * pv; float cell = max(u_htScale, .8), d = 1. - L, k = 0.;
  if (u_htMode < .5) k = step(bayer8(hp / cell) * .92 + .04 + (h21(px + floor(t)) * .05 - .025), d);
  else if (u_htMode < 1.5) { vec2 c = fract(hp / (cell * 3.4)) - .5; float rad = sqrt(clamp(d, 0., 1.)) * .62; k = 1. - smoothstep(rad - .06, rad + .06, length(c)); }
  else if (u_htMode < 2.5) k = lineK(hp, d, cell * 1.6);
  else { float c2 = max(cell * 1.7, 1.4);
    k += step(.16, d) * lineK(vec2(hp.x + hp.y, hp.y - hp.x) * .7071, min(d * 1.2, 1.), c2); k += step(.42, d) * lineK(vec2(hp.x - hp.y, hp.y + hp.x) * .7071, min(d * 1.1, 1.), c2);
    k += step(.66, d) * lineK(hp, d, c2); k += step(.86, d) * lineK(hp.yx, d, c2); k = clamp(k, 0., 1.); }
  float cut = smoothstep(u_cut - .03, u_cut + .01, v.y) * smoothstep(u_top + .025, u_top - .01, v.y);   // 글 자리 · 띠는 종이만
  col = mix(col, u_ink, k * mA * cut);
  // 종이 위 잔해
  if (h21(bp + vec2(19.3, u_seed * 5.)) < u_sprinkle * .085 * smoothstep(.8, .18, v.y) * cut) col = mix(col, u_ink, mix(.35, 1., h21(bp + 91.)) * step(.25, h21(bp + vec2(2., u_seed))));
  gl_FragColor = vec4(col, 1.);
}`;
let G = null;
function gpu() {
  if (G !== null) return G;
  G = false;
  try {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, alpha: false });
    if (!gl) return G;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; });   // 아이폰이 WebGL을 끊으면 다음 그리기에서 새로 만들어요
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const u = {}; ['u_res', 'u_mres', 'u_mOff', 'u_time', 'u_live', 'u_htMode', 'u_htScale', 'u_htAngle', 'u_mScale', 'u_fadeTop', 'u_dissolve', 'u_dBlock', 'u_dRange', 'u_sprinkle', 'u_glitch', 'u_gBands', 'u_gSpeed', 'u_seed', 'u_breath', 'u_cut', 'u_top', 'u_inv', 'u_ink', 'u_paper', 'u_media'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.u_media, 0);
    G = { cv, gl, u, tex: new Map(), vt: null };
  } catch (e) { console.warn('archive gl', e); G = false; }
  return G;
}
const mkTex = gl => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
function upload(t, src) { const { gl } = G; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
// 사진 텍스처 (주소마다 한 번)
function texOf(key, src) {
  let o = G.tex.get(key); if (o) return o;
  o = { t: mkTex(G.gl), w: src.naturalWidth || src.width, h: src.naturalHeight || src.height, inv: darkEdge(src) }; upload(o.t, src);
  if (G.tex.size > 12) { const k = G.tex.keys().next().value; G.gl.deleteTexture(G.tex.get(k).t); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}
// 테두리가 어두운 사진(밤 · 검은 바탕)인지: 그러면 밝기를 뒤집어 찍어요 (검은 바탕이 잉크 덩어리가 되지 않게)
const EC = document.createElement('canvas'); EC.width = EC.height = 24;
function darkEdge(src) {
  try { const x = EC.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let s = 0, n = 0;
    for (let y = 0; y < 24; y++) for (let k = 0; k < 24; k++) if (y < 2 || y > 21 || k < 2 || k > 21) { const i = (y * 24 + k) * 4; s += (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255; n++; }
    return s / n < .3 ? 1 : 0; } catch (e) { return 0; }
}
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
// 장면 그리기 → 공용 캔버스. tx = {t, w, h}, q = [룩, 하프톤], S = shapeOf, t = 초 (null = 멈춤)
function scene(w, h, tx, q, S, t, seed) {
  const { cv, gl, u } = G;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const f = (k, x) => gl.uniform1f(u[k], x), P = PAL[q[0]];
  gl.uniform2f(u.u_res, w, h); gl.uniform2f(u.u_mres, tx.w, tx.h); gl.uniform2f(u.u_mOff, 0, S.offY * .3); f('u_cut', S.cut ?? .2); f('u_top', S.top ?? .84); f('u_inv', tx.inv || 0);
  f('u_time', t || 0); f('u_live', t == null ? 0 : 1); f('u_htMode', q[1]); f('u_htScale', S.htScale); f('u_htAngle', S.htAngle); f('u_mScale', 1);
  f('u_fadeTop', S.fadeTop); f('u_dissolve', S.dissolve); f('u_dBlock', S.dBlock); f('u_dRange', S.dRange); f('u_sprinkle', S.sprinkle); f('u_glitch', S.glitch); f('u_gBands', S.gBands); f('u_gSpeed', S.gSpeed);
  f('u_seed', (seed % 997) / 97); f('u_breath', t == null ? 0 : 1);
  gl.uniform3f(u.u_ink, ...hex3(P[1])); gl.uniform3f(u.u_paper, ...hex3(P[2]));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
// 영상: 장면마다 같은 룩 · 하프톤 ('arc-<룩>-<하프톤>' 이름이면 무엇이든)
const VS0 = shapeOf(7), VF = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: PAL[q[0]][0], run: src => { if (!gpu()) return src; G.vt ||= { t: mkTex(G.gl), n: 0 }; upload(G.vt.t, src); G.vt.w = src.width; G.vt.h = src.height; if (G.vt.n++ % 30 === 0) G.vt.inv = darkEdge(src); return scene(src.width, src.height, G.vt, q, { ...VS0, offY: 0, fadeTop: .2, cut: .22, top: .79 }, performance.now() / 1000 % 1000, 7); } });
  return VF.get(id);
});

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
// 사진이 없으면: 석고 덩어리 같은 기본 모양 (한 번)
let DEF = null;
function defImg() {
  if (DEF) return DEF;
  const c = document.createElement('canvas'); c.width = 720; c.height = 900; const x = c.getContext('2d'), r = rng(9021);
  x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, 720, 900);
  const blob = (cx, cy, rad, tone, n) => { x.save(); x.translate(cx, cy); x.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = rad * (.72 + .28 * Math.sin(a * 3 + r() * 6) + .12 * Math.sin(a * 7 + r() * 6)); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 1.25); } x.closePath();
    const g = x.createRadialGradient(-rad * .3, -rad * .35, rad * .1, 0, 0, rad * 1.3); g.addColorStop(0, `rgb(${tone + 70},${tone + 70},${tone + 70})`); g.addColorStop(.6, `rgb(${tone},${tone},${tone})`); g.addColorStop(1, `rgb(${tone - 60},${tone - 60},${tone - 60})`); x.fillStyle = g; x.fill(); x.restore(); };
  blob(350, 330, 150, 120, 40); blob(270, 300, 95, 150, 32); blob(450, 360, 100, 135, 32); blob(360, 620, 260, 105, 48); blob(250, 700, 160, 140, 36); blob(490, 730, 170, 125, 36);
  return (DEF = c);
}

// ── 글자 ──
const FT = "'DT UnifrakturMaguntia'", FK = "'DT Hahmlet'", FM = "'DT Courier Prime', 'DT Nanum Gothic Coding', monospace";
const latin = ch => /[\u0000-ɏ -⁯]/.test(ch);
// 제목: 영문(블랙레터 400) · 한글(함렛 900)을 글자 덩어리마다 다른 글꼴로
const runs = t => { const out = []; for (const ch of t) { const L = latin(ch) || (ch === ' ' && out.length && out[out.length - 1][0]); if (out.length && out[out.length - 1][0] === L) out[out.length - 1][1] += ch; else out.push([L, ch]); } return out; };
const fontOf = (L, fs) => L ? `400 ${fs}px ${FT}, serif` : `900 ${fs}px ${FK}, serif`;
function tWidth(x, t, fs) { let w = 0; for (const [L, s] of runs(t)) { x.font = fontOf(L, fs); w += x.measureText(s).width; } return w; }
function tDraw(x, t, X, Y, fs) { let w = X; for (const [L, s] of runs(t)) { x.font = fontOf(L, fs); x.fillText(s, w, Y); w += x.measureText(s).width; } return w; }
// 한 줄에 다 들어가면 한 줄, 넘치면 어절로 두 줄 (크기 조금 줄여서), 그래도 넘치면 더 줄여요
function titleLines(x, t, fs0, maxW) {
  if (tWidth(x, t, fs0) <= maxW) return { fs: fs0, lines: [t] };
  const ws = t.split(' ');
  if (ws.length > 1) {
    let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), fs = fs0 * .8, m = Math.max(tWidth(x, a, fs), tWidth(x, b, fs)); if (!best || m < best.m) best = { m, lines: [a, b] }; }
    let fs = fs0 * .8; if (best.m > maxW) fs *= maxW / best.m; return { fs, lines: best.lines };
  }
  return { fs: fs0 * maxW / tWidth(x, t, fs0), lines: [t] };
}
// 제목 옆 장식 8가지 (원본의 나침반 별 대신 우리 모양)
function mark(x, i, r) {
  const spark = (n, L, w, a0 = 0, vy = 1) => { x.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k * 2 * Math.PI / n, v = Math.abs(Math.sin(a)) > .9 ? vy : 1; x.lineTo(Math.cos(a) * L * v, Math.sin(a) * L * v); const b = a + Math.PI / n; x.lineTo(Math.cos(b) * w, Math.sin(b) * w); } x.closePath(); x.fill(); };
  const concave = (L, H = L) => { x.beginPath(); x.moveTo(0, -H); x.quadraticCurveTo(0, 0, L, 0); x.quadraticCurveTo(0, 0, 0, H); x.quadraticCurveTo(0, 0, -L, 0); x.quadraticCurveTo(0, 0, 0, -H); x.fill(); };
  const dot = (X, Y, rr) => { x.beginPath(); x.arc(X, Y, rr, 0, 7); x.fill(); };
  const line = (a, b, c, d, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  const lw = Math.max(.6, r * .018);
  x.strokeStyle = x.fillStyle;
  if (i === 0) { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + Math.PI / 16; line(Math.cos(a) * r * .14, Math.sin(a) * r * .14, Math.cos(a) * r * .42, Math.sin(a) * r * .42, lw); } spark(4, r * .8, r * .07, 0, 1.25); spark(4, r * .34, r * .05, Math.PI / 4); }
  else if (i === 1) { concave(r * .5, r * .85); x.save(); x.translate(r * .62, -r * .5); concave(r * .16, r * .26); x.restore(); x.save(); x.translate(r * .5, r * .55); concave(r * .1, r * .16); x.restore(); dot(-r * .5, -r * .55, r * .045); }
  else if (i === 2) { const P = [[0, 0], [r * .55, -r * .5], [r * .9, -r * .1], [r * .7, r * .55], [r * .2, r * .75]]; for (let k = 1; k < P.length; k++) line(P[k - 1][0], P[k - 1][1], P[k][0], P[k][1], lw); concave(r * .3, r * .55); P.slice(1).forEach(([X, Y], k) => dot(X, Y, r * (.04 + (k % 2) * .025))); }
  else if (i === 3) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); line(0, 0, ca * r * .78, sa * r * .78, lw * 2); for (const tt of [.35, .58]) { const X = ca * r * tt, Y = sa * r * tt, l = r * (tt < .5 ? .2 : .14); for (const s of [-1, 1]) { const b = a + s * Math.PI / 3.2; line(X, Y, X + Math.cos(b) * l, Y + Math.sin(b) * l, lw * 1.5); } } } spark(6, r * .2, r * .07, -Math.PI / 2); }
  else if (i === 4) { for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * Math.PI / 4); x.translate(0, -r * .42); concave(r * .09, r * (k % 2 ? .26 : .38)); x.restore(); } spark(4, r * .16, r * .04, 0); }
  else if (i === 5) { for (let k = 0; k < 4; k++) { const s = 1 - k * .22; x.lineWidth = k ? lw : lw * 2; x.beginPath(); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 - Math.PI / 2; x.lineTo(Math.cos(a) * r * .85 * s, Math.sin(a) * r * .85 * s * (j % 2 ? 1 : 1.2)); const b = a + Math.PI / 4; x.lineTo(Math.cos(b) * r * .12 * s, Math.sin(b) * r * .12 * s); } x.closePath(); x.stroke(); } dot(0, 0, r * .05); }
  else if (i === 6) { for (let k = 0; k < 7; k++) { const o = (k - 3) * r * .045; x.globalAlpha = (1 - Math.abs(k - 3) * .22) * x.globalAlpha; line(r * .1, o * .6, r * (.9 + (3 - Math.abs(k - 3)) * .12), o * 2.4 + r * .25, lw); } x.globalAlpha = 1; x.save(); x.rotate(.25); spark(4, r * .5, r * .06, 0, 1.3); x.restore(); }
  else { x.lineWidth = lw; for (const a of [-.5, .6]) { x.save(); x.rotate(a); x.beginPath(); x.ellipse(0, 0, r * .78, r * .22, 0, .25, Math.PI * 2 - .25); x.stroke(); x.restore(); } spark(4, r * .62, r * .06, 0, 1.2); dot(r * .62, -r * .38, r * .045); }
}
// 바탕 코드 칸 (랜덤 · 셔플마다 새로, 모션 중 몇 글자씩 바뀌어요). 낱말은 우리 기록 느낌으로
const HEXC = '0123456789ABCDEF';
const OPS = ['PUSH', 'MOV', 'CALL', 'LOAD', 'XOR', 'NOP', 'RET', 'CMP', 'DEC', 'JMP', 'LEA', 'SHL', 'ADD', 'SUB', 'MUL', 'TEST'];
const KEYS = ['DAY_LOG:', 'MEMO_BUF:', 'LIGHT_LVL:', 'WALK.STEP:', 'TIDE:', 'ARCHIVE:', 'PAGE_IDX:', 'WEATHER:', 'SIGNAL:', 'TRACE:', 'SLEEP_TM:', 'INDEX:', 'RECALL:', 'FRAME_NO:', 'NOTE.TXT:', 'CACHE:'];
const VALS = ['QUIET_HOURS', 'LOW_TIDE_04', 'AFTERNOON.SUN', 'RAIN_ON_GLASS', 'PAPER_DUST', 'SLOW_WALK', 'MORNING_CAL', 'OLD_PHOTO_17', 'WIND_SW_3', 'TEA.WARM', 'STATIC_NOON', 'DUSK_0712', 'BLUE_HOUR', 'LINEN_WHITE', 'ECHO_LOOP', 'FOLDED_MAP'];
const rHex = (r, n) => { let s = ''; for (let i = 0; i < n; i++) s += HEXC[(r() * 16) | 0]; return s; };
function codeBlocks(seed, lay) {
  const r = rng(seed * 7919 + 11 >>> 0), B = [];
  const mk = (x, y, n, cols, mode) => { const a = []; for (let i = 0; i < n; i++) {
    if (mode === 'kv') { const k = KEYS[(r() * KEYS.length) | 0], v = r() < .7 ? VALS[(r() * VALS.length) | 0] : rHex(r, 4 + ((r() * 6) | 0)); a.push(r() < .28 ? k : k.padEnd(13, ' ') + v); }
    else if (mode === 'asm') a.push('0x' + rHex(r, 8) + '  ' + OPS[(r() * OPS.length) | 0].padEnd(5, ' ') + ' ' + rHex(r, 4) + rHex(r, 4).toLowerCase());
    else { let s = ''; for (let c = 0; c < cols; c++) s += rHex(r, 3 + ((r() * 3) | 0)) + (r() < .4 ? '. ' : '  '); a.push(s); } }
    B.push({ x, y, lines: a, ph: r() * 6.28 }); };
  mk(.035, .1, 16, 0, 'asm'); mk(.035, .34 + r() * .04, 10, 3, 'hex'); mk(.36 + r() * .03, .13, 12, 4, 'hex'); mk(.7, .1, 24, 0, 'kv'); mk(.035, .48 + r() * .03, 8, 0, 'asm');
  if (r() < .8) mk(.38 + r() * .05, .34, 5, 3, 'hex'); if (r() < .6) mk(.06 + r() * .1, .6, 4, 0, 'asm');
  return B;
}
function scramble(B) { const r = Math.random; for (const b of B) for (let i = 0; i < b.lines.length; i++) if (r() < .1) { const l = b.lines[i].split(''); for (let k = 0, n = 1 + (r() * 3 | 0); k < n; k++) { const j = (r() * l.length) | 0; if (l[j] !== ' ') l[j] = HEXC[(r() * 16) | 0]; } b.lines[i] = l.join(''); } }
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? 'Quiet Archive').replace(/\s+/g, ' ').trim();
const recNo = c => String(((c?.seed || 1) % 9973)).padStart(4, '0');
const typing = el => !!el.closest('.wr.typ');
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() || 'Quiet Archive' : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)) }; }
// 자리 (카드 높이 비율, 위에서부터). 223차 앤드류: 배치 2개, 내 글은 제목 반대쪽, 위 · 아래 둘 다 띠(색인 카드 칸 + 눈금)
// A 제목 위: 위 띠 → 제목 → 사진 → 내 글 → 아래 띠 · B 제목 아래: 위 띠 → 내 글 → 사진 → 제목 → 아래 띠
const LY = { A: { t0: .088, tEnd: .19, b0: .785, b1: .9, cut: .225, top: .83 }, B: { t0: .785, tEnd: .9, b0: .098, b1: .205, cut: .215, top: .785 } };
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// 띠: 칸 3개 (작은 이름 + 값, 세로선으로 나눔), 위아래 가는 선 두 줄
function band(x, Wp, Hp, y, cells, down) {
  const x0 = Wp * .035, x1 = Wp * .965, w = x1 - x0, hs = Hp * .02, ch = hs * 2.25, lw = Math.max(1, Hp * .0011);
  const cy = down ? y : y + Hp * .006;
  x.globalAlpha = .85; x.fillRect(x0, cy, w, lw); x.fillRect(x0, cy + ch, w, lw);   // 223-1차 앤드류: 칸 위아래 선 두 줄만 (눈금 없음)
  let cx = x0; const ws = [.24, .42, .34];
  cells.forEach(([lab, val], i) => {
    const cw = w * ws[i];
    if (i) { x.globalAlpha = .7; x.fillRect(cx, cy + ch * .12, lw, ch * .76); }
    const px = cx + (i ? hs * .7 : 0);
    x.globalAlpha = .72; x.font = `${hs * .66}px ${FM}`; x.textBaseline = 'top'; x.fillText(lab, px, cy + ch * .14);
    x.globalAlpha = .92; x.font = `${hs * .98}px ${FM}`; let v = val; while (v.length > 1 && x.measureText(v).width > cw - hs * 1.4) v = v.slice(0, -1); x.fillText(v, px, cy + ch * .5);
    cx += cw;
  });
  x.globalAlpha = 1;
}
const code2 = (r, a) => a[(r() * a.length) | 0];
// 글 레이어 그리기 (투명 캔버스 위 잉크)
function paintText(cv, c, el) {
  const Wp = cv.width, Hp = cv.height, x = cv.getContext('2d'), o = txt(el), lay = layoutOf(c), L = LY[lay], ink = PAL[parse(c)[0]][1], paper = PAL[parse(c)[0]][2], S = shapeOf(c.seed || 1);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, Wp, Hp); x.fillStyle = ink;
  // 바탕 코드 칸 (띠와 내 글 자리는 비워요)
  el._B ||= codeBlocks(S.cseed, lay);
  const r = rng(S.cseed * 131 + 7 >>> 0), fs = Hp * .0118, lh = fs * 1.5, cw = fs * .6, yA = Hp * .1, yZ = Hp * .9, skip = y => y < yA || y > yZ || (y > Hp * (L.b0 - .012) && y < Hp * L.b1);
  x.font = `${fs}px ${FM}`; x.textBaseline = 'top';
  for (const b of el._B) { const bx = b.x * Wp, by = b.y * Hp;
    for (let i = 0; i < b.lines.length; i++) { const y = by + i * lh; if (skip(y)) continue; const la = .3 + .55 * r(), bd = .55 + .45 * Math.sin(y / Hp * 1600 * .045 + b.ph), ln = b.lines[i]; let X = bx;
      for (let k = 0; k < ln.length; k++) { const ch = ln[k]; if (ch !== ' ') { let a = la * bd * (.55 + .45 * r()); if (r() < .06) a *= .25; x.globalAlpha = Math.max(.05, Math.min(1, a)) * .8; const jy = (r() - .5) * fs * .1; x.fillText(ch, X, y + jy); if (r() < .25) { x.globalAlpha *= .4; x.fillText(ch, X + .6, y + jy); } } X += cw; if (X > Wp * .975) break; } } }
  // 위 띠 · 아래 띠 (날짜 · 장소가 없으면 랜덤 코드)
  const rr = rng(S.cseed + 91 >>> 0), dt = c.date ? `${String(c.date).slice(0, 10).replace(/-/g, '.')} ${DAYS[new Date(c.date).getDay()] || ''}`.trim() : '', pl = (c.place || '').trim();
  const letter = 'ABCDEFGHJKLMN'[(rr() * 13) | 0], shelf = `${letter}-${String(1 + (rr() * 48 | 0)).padStart(2, '0')}`, pg = `${1 + (rr() * 8 | 0)} / ${9 + (rr() * 6 | 0)}`;
  band(x, Wp, Hp, Hp * .016, [['NO.', recNo(c)], dt ? ['DATE', dt] : ['FILE', `${code2(rr, ['FL', 'RC', 'AR'])}-${rHex(rr, 4)}`], pl ? ['PLACE', pl] : ['ROOM', `${1 + (rr() * 9 | 0)}0${1 + (rr() * 9 | 0)}`]], true);
  band(x, Wp, Hp, Hp * .93, [['SHELF', shelf], ['PAGE', pg], ['INDEX', rHex(rr, 8)]], false);
  if (!o.text) { x.globalAlpha = 1; return; }
  // 제목 (+ 장식). A = 위 띠 바로 아래, B = 아래 띠 바로 위
  x.globalAlpha = .97; x.textBaseline = 'alphabetic'; x.fillStyle = inkOf(c);
  const T = titleLines(x, o.title, Hp * .064, Wp * .78), lh2 = T.fs * 1.08, n = T.lines.length;
  const y0 = lay === 'A' ? Hp * L.t0 + T.fs * .86 : Hp * L.tEnd - T.fs * .22 - (n - 1) * lh2;
  T.lines.forEach((ln, i) => { const w = tWidth(x, ln, T.fs), X = (Wp - w) / 2 - (i === n - 1 ? T.fs * .4 : 0), Y = y0 + i * lh2;
    if (lay === 'B') { x.save(); x.strokeStyle = paper; x.lineWidth = T.fs * .1; x.lineJoin = 'round'; let ww = X; for (const [Lt, s2] of runs(ln)) { x.font = fontOf(Lt, T.fs); x.strokeText(s2, ww, Y); ww += x.measureText(s2).width; } x.restore(); }
    const end = tDraw(x, ln, X, Y, T.fs);
    if (i === n - 1) { x.save(); x.translate(end + T.fs * .78, Y - T.fs * .36); mark(x, S.mark, T.fs * .62); x.restore(); } });
  // 내 글: 제목 반대쪽, 제목 글꼴로 작게 · 가운데 (223-2차 앤드류, 최대 3줄)
  if (o.body) {
    x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.globalAlpha = .95; const mw = Wp * .86;
    const wrap = fb => { const out = []; let ln = '';
      for (const wd of o.body.split(' ')) { const t2 = ln ? ln + ' ' + wd : wd; if (tWidth(x, t2, fb) <= mw) { ln = t2; continue; } if (ln) out.push(ln); ln = ''; for (const ch of wd) { if (tWidth(x, ln + ch, fb) > mw && ln) { out.push(ln); ln = ch; } else ln += ch; } }
      if (ln) out.push(ln); return out; };
    let fb = Hp * .034, lines = wrap(fb); const room = (L.b1 - L.b0) * Hp;
    while (fb > Hp * .022 && lines.length * fb * 1.32 > room) { fb *= .92; lines = wrap(fb); }
    const lb = fb * 1.32, maxL = Math.max(1, Math.min(3, Math.floor(room / lb))), sh = lines.slice(0, maxL);
    if (lines.length > maxL) { let l = sh[maxL - 1]; while (l && tWidth(x, l + '…', fb) > mw) l = l.slice(0, -1); sh[maxL - 1] = l + '…'; }
    const top = lay === 'A' ? Hp * L.b1 - sh.length * lb : Hp * L.b0;   // A = 아래 띠 쪽에 붙여서, B = 위 띠 쪽에 붙여서
    sh.forEach((l, i) => tDraw(x, l, (Wp - tWidth(x, l, fb)) / 2, top + i * lb + fb * .95, fb));
  }
  x.globalAlpha = 1;
}

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintScene(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'); if (!cv || !gpu()) return;
  const s = photoSrc(c), im = s && load(s), src = im?.ok ? im.img : (!s ? defImg() : null); if (!src) return;
  const tx = texOf(s || 'def', src), q = parse(c), S = { ...shapeOf(c.seed || 1), cut: LY[layoutOf(c)].cut, top: LY[layoutOf(c)].top };
  const out = scene(cv.width, cv.height, tx, q, S, t, c.seed || 1);
  cv.getContext('2d').drawImage(out, 0, 0);
}
function arc(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd carc' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, has = !!photoSrc(c), html = soft(htmlOf(c), edit), L = LY[layoutOf(c)], P = PAL[parse(c)[0]];
  el.style.setProperty('--ink', inkOf(c)); el.style.setProperty('--paper', P[2]); [['--tt', L.t0], ['--th', L.tEnd - L.t0], ['--bt', L.b0], ['--bh', L.b1 - L.b0]].forEach(([k, v]) => el.style.setProperty(k, (v * 100).toFixed(2) + '%'));
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="오늘 하루를 짧게 써 보세요">${html}</div>
    <div class="mf mt body" data-f="title" data-l="${layoutOf(c)}" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    ${has ? '' : `<button class="phadd mpa" aria-label="사진 · 영상">${ic('plus')}<span>사진 · 영상</span></button>`}` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, c.filter, c.seed, c.layout, photoSrc(c), c.date, c.place]); };
const fontsOk = () => !document.fonts || (document.fonts.check(`400 40px ${FT}`, 'Aa') && document.fonts.check(`40px 'DT Courier Prime'`, 'A0'));
async function need(c) {
  const s = photoSrc(c), t = titleOf(c) + '가나다';
  const t2 = t + plain(htmlOf(c)).slice(0, 60);
  await Promise.all([s ? load(s).p : null, document.fonts?.load(`400 40px ${FT}`, t2), document.fonts?.load(`900 40px ${FK}`, t2).catch(() => {}), document.fonts?.load(`900 40px ${FK}`, t).catch(() => {}),
    document.fonts?.load(`40px 'DT Courier Prime'`, 'A0').catch(() => {}), document.fonts?.load(`40px 'DT Nanum Gothic Coding'`, '가나' + plain(htmlOf(c)).slice(0, 40)).catch(() => {})]);
}
function fit(el, c0) {
  if (c0) { if (el._c && (el._c.seed !== c0.seed || el._c.layout !== c0.layout)) el._B = null; el._c = c0; }
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  const want = Math.min(W0, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .12) { cv.width = tv.width = want; cv.height = tv.height = Math.round(want * 1.25); el._k = null; }
  const k = key(el);
  const go = () => { el._k = key(el); paintScene(el); paintText(tv, el._c, el); };
  if (k !== el._k) { const s = photoSrc(c); if ((!s || load(s).ok) && fontsOk()) go(); else need(c).then(go); }
  watch(el);
}
// 모션: 피드 가운데 카드 · 꾸미기 (.play)만. 장면 15번/초, 코드 글자 3번/초
const LIVE = new Set(); let raf = 0, lastS = 0, lastT = 0;
const MPD_S = 8;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  const doS = now - lastS >= 66, doT = now - lastT >= 330; if (doS) lastS = now; if (doT) lastT = now;
  if (doS || doT) for (const el of LIVE) {
    if (!el.isConnected) { LIVE.delete(el); continue; }
    if (!live(el)) { if (el._t0) { el._t0 = 0; paintScene(el); } continue; }
    if (el.querySelector('.avb canvas.bgv')?.style.opacity === '1') continue;   // 영상이 재생 중이면 영상 칸이 그려요
    if (!el._t0) el._t0 = now;
    let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
    if (doS) paintScene(el, sec);
    if (doT && el._B) { scramble(el._B); paintText(el.querySelector('.atx'), el._c, el); }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

// 룩 줄 미리보기: 내 사진(없으면 기본 사진)을 그 룩으로 (작은 정사각형)
const TH = new Map();
export const lookThumb = (c, id) => thumbQ(c, [num(id), parse(c)[1]]);
export const patThumb = (c, id) => thumbQ(c, [parse(c)[0], num(id)]);
async function thumbQ(c, q) {
  const s = photoSrc(c) || SAMPLE_PH, kk = s + '|' + q.join('-');
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p; if (!o.ok || !gpu()) return '';
  const out = scene(160, 160, texOf(s, o.img), q, { ...shapeOf(7), offY: 0, fadeTop: .1, dissolve: .25, cut: .06, top: .97 }, null, 7);
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.getContext('2d').drawImage(out, 0, 0, 120, 120);
  const u = cv.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
}

const SAMPLE = { html: '밤에 핀 꽃을 오래 바라봤다. 조용한 것들이 오래 남는다.', title: 'Quiet Archive', seed: 7, bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }, showDate: false };

export default {
  id: 'archive', name: '아카이브 프린트', info: '내 사진 · 영상이 잉크 한 색 인쇄물로 · 제목 · 짧은 글', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  fonts: [['extra.css', 'DT UnifrakturMaguntia'], ['type.css', 'DT Courier Prime']],
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }),   // 224차: [사진 바꾸기 · 사진 없이 · 샘플 사진]
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '기본 모양만 남겼어요', noPhotoTag: '기본 모양',
  blank: () => ({ html: '', title: 'Quiet Archive', seed: firstSeed(), filter: 'arc-0-0', bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'A' }),
  render: (c, o) => arc(c, o),
  fit,
  live: true,   // 꾸미기 · 완료에서도 모션 (main.js 포스터 .play)
  prep: need,
  // 셔플: 배치는 그대로, 룩 · 하프톤은 새로 (장식 · 코드는 main.js가 바꾸는 seed로)
  shuffle: c => { c.layout = layoutOf(c); const [p0] = parse(c); let p; do p = Math.floor(Math.random() * PAL.length); while (p === p0); c.filter = `arc-${p}-${htPick(Math.random)}`; },
  looks: LOOKS, lookOf, lookFid, lookThumb, layoutOf, layoutName: LAYOUT_NAME, layouts: ['A', 'B'], inkOf,
  pats: PATS, patOf, patFid, patThumb, patLabel: '하프톤', patIcon: 'pat',
  tone: c => PAL[parse(c)[0]][1],
};
