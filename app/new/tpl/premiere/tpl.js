// 템플릿 틀: 프리미어 (포스터, 12-11 233차). 앤드류 레퍼런스(사진 + 큰 세리프 제목 + 네 덩이 글 + 작은 마크)의 느낌만, 식과 코드는 새로 작성:
// 내 사진 · 영상이 화면 가득 + 보정(색감 20 · 글 묶음 자리를 따라가는 어둡게 까는 그라데이션 · 비네트 · 고운 필름 입자), 천천히 다가오고 숨 쉬는 모션 (A형)
// 배치는 늘 같아요 (앤드류 16:32~16:44): 제목 가운데 · 내용 네 덩이(위 왼 · 위 오 · 아래 왼 · 아래 오, 늘 2줄, 같은 크기) · 아래 가운데 마크
// 글 묶음 전체 = 위 · 가운데 · 아래 (배치 칸, 기본 가운데, 셔플해도 그대로). 폰트 한 벌 = 원본 스타일 (영문 제목 Playfair Display + 가운데 한 글자 이탤릭 · 본문 EB Garamond 이탤릭 · 한글 제목 노토 세리프 KR 굵게, 한 가지 색)
// 마크 = 글 키워드 → 원본 느낌의 꽉 찬 엠블럼 14가지 (자동만, 셔플마다 후보 안에서 바뀌어요) · c.filter 'prm-<색감>' (영상도 같은 이름의 필터)
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const W0 = 1080;
const SAMPLE_PH = 'tpl/premiere/sample.webp';   // 기본 사진 (앤드류 12-11 MJ 모래 위 조약돌)
// 색감 20 [이름, 어둡게 까는 색, 색 입힘, 입힘 양, 채도, 대비, 글자색]
export const PAL = [
  ['밤 청록', '#0b1418', '#2b4a58', .22, .85, 1.08, '#f2f4f2'], ['저녁 자주', '#140e18', '#4a2e5c', .2, .9, 1.06, '#f4eef0'],
  ['숲 그늘', '#0a120e', '#1e4d3a', .2, .85, 1.08, '#eef0e6'], ['노을 갈색', '#18100a', '#5c3a20', .18, .95, 1.05, '#f6eee2'],
  ['새벽 블루', '#0c1222', '#26407a', .22, .8, 1.08, '#eef2f8'], ['흑백 필름', '#0e0e10', '#30303a', .12, 0, 1.12, '#f2f2f2'],
  ['원본', '#101010', '#808080', 0, 1, 1.03, '#f5f4f0'], ['골든 아워', '#1a1208', '#7a5426', .2, 1, 1.05, '#fbf1de'],
  ['라벤더 안개', '#141220', '#5a4c7a', .2, .8, 1, '#f3f0f8'], ['딥 네이비', '#070b16', '#1c2c56', .24, .85, 1.1, '#eef1f7'],
  ['장미 먼지', '#170e10', '#6a3a44', .2, .85, 1.04, '#f8eef0'], ['올리브', '#10120a', '#4a5228', .2, .8, 1.06, '#f0f0e4'],
  ['세피아', '#16100a', '#6a4a2a', .26, .35, 1.04, '#f4ecdc'], ['코퍼', '#1a0e08', '#7a3e1e', .2, .95, 1.07, '#f8ebe0'],
  ['틸 앤 앰버', '#081414', '#1e5050', .18, 1, 1.08, '#f4efe4'], ['겨울 회색', '#0e1012', '#4a525a', .18, .6, 1.02, '#f0f2f4'],
  ['자정', '#060608', '#202034', .2, .7, 1.14, '#ecebf2'], ['모스', '#0a100c', '#2e4a30', .2, .8, 1.06, '#eef2ea'],
  ['피치', '#18100e', '#7a4a3c', .18, .9, 1.02, '#fbefe8'], ['실버 모노', '#101012', '#50505a', .14, 0, 1.04, '#f4f4f6']];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^prm-(\d+)$/.exec(id || ''); return m ? Math.min(PAL.length - 1, +m[1]) : null; };
const EXF = { 7: 0, 21: 7, 35: 4 };   // 예시 7 · 21 · 35 = 밤 청록 · 골든 아워 · 새벽 블루
const parse = c => { if (!c?.filter && EXF[c?.seed] != null) return EXF[c.seed]; const p = parseId(c?.filter); return p != null ? p : EXF[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x51a7e3) >>> 0)() * PAL.length); };
export const lookOf = c => LOOKS[parse(c)];
const lookFid = (c, id) => `prm-${num(id)}`;
// 글 묶음 자리 = 배치 칸 (A 위 · B 가운데 · C 아래)
export const LAYOUT_NAME = { A: '위', B: '가운데', C: '아래' };
const YC = { A: .3, B: .5, C: .7 };
export const layoutOf = c => (c?.layout in YC ? c.layout : 'B');
// 제목 색: 자동(색감의 글자색) + 6
const INKS = ['#f6f4ee', '#efe2c4', '#e2bf7e', '#f0c2ca', '#bcd5ee', '#cfd2d6'];
export const inkOf = c => Number.isInteger(c?.tink) && INKS[c.tink] ? INKS[c.tink] : PAL[parse(c)][6];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// ── 마크: 원본 느낌의 작고 꽉 찬 엠블럼 (우리 모양). 키워드 → 후보 ──
const KEY = [
  [/바다|파도|해변|수평선|강|호수|sea|ocean|wave|beach|lake|river/i, ['wave', 'sunhalf']], [/비|우산|장마|눈물|rain|tear/i, ['drops']],
  [/산|숲|나무|길|등산|forest|tree|mountain|path|wood/i, ['peaks', 'pine']], [/꽃|봄|벚꽃|flower|spring|blossom/i, ['flower', 'leaf']],
  [/가을|낙엽|잎|autumn|leaf/i, ['leaf']], [/별|밤|달|night|star|moon/i, ['crescent', 'star']], [/해|햇빛|햇살|아침|노을|sun|morning|sunset|dawn/i, ['sunhalf', 'sparkle']],
  [/커피|카페|차|coffee|cafe|tea/i, ['cup']], [/사랑|좋아|마음|love|heart/i, ['heart']], [/책|읽|글|book|read/i, ['book']], [/눈|겨울|snow|winter/i, ['flake']],
];
const timeMark = () => { const h = new Date().getHours(); return h < 18 && h > 5 ? ['sunhalf', 'sparkle'] : ['crescent', 'star']; };
const hits = t => { const o = []; for (const [re, m] of KEY) if (re.test(t)) o.push(...m); return [...new Set(o)]; };
const marksOf = (title, body) => { const a = hits(title); if (a.length) return a; const b = hits(body); return b.length ? b : timeMark(); };   // 제목 키워드가 먼저, 없으면 내용, 없으면 시간
function emblem(x, n, cx, cy, r) {   // 가운데 (cx, cy), 크기 r. 구멍(destination-out)이 있어서 따로 만든 작은 캔버스에 그려요
  x.save(); x.translate(cx, cy); x.beginPath();
  const P = a => { x.moveTo(a[0][0] * r, a[0][1] * r); a.slice(1).forEach(q => x.lineTo(q[0] * r, q[1] * r)); x.closePath(); };
  const cut = f => { x.globalCompositeOperation = 'destination-out'; x.beginPath(); f(); x.fill(); x.globalCompositeOperation = 'source-over'; };
  if (n === 'peaks') { P([[-1, .55], [-.45, -.45], [-.15, .05], [.2, -.7], [1, .55]]); x.fill(); cut(() => P([[.2, -.7], [.36, -.42], [.26, -.34], [.2, -.44], [.1, -.32], [.06, -.45]])); }
  else if (n === 'wave') { for (const dy of [-.32, .2]) { x.beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24; x.lineTo((-1 + 2 * t) * r, (dy - Math.sin(t * Math.PI * 2) * .16) * r); } for (let i = 24; i >= 0; i--) { const t = i / 24; x.lineTo((-1 + 2 * t) * r, (dy + .16 - Math.sin(t * Math.PI * 2) * .16) * r); } x.closePath(); x.fill(); } }
  else if (n === 'sunhalf') { x.arc(0, .3 * r, .5 * r, Math.PI, 0); x.closePath(); x.fill(); x.fillRect(-r, .38 * r, 2 * r, .1 * r); for (let i = 0; i < 5; i++) { const a = Math.PI + (i + .5) * Math.PI / 5; x.save(); x.translate(Math.cos(a) * .72 * r, .3 * r + Math.sin(a) * .72 * r); x.rotate(a + Math.PI / 2); x.fillRect(-.05 * r, -.12 * r, .1 * r, .24 * r); x.restore(); } }
  else if (n === 'crescent') { x.arc(0, 0, .75 * r, 0, 6.283); x.fill(); cut(() => x.arc(.32 * r, -.18 * r, .62 * r, 0, 6.283)); }
  else if (n === 'drops') { for (const [dx, dy, k] of [[-.5, .1, .7], [0, -.15, .85], [.5, .1, .7]]) { x.beginPath(); const s = r * .42 * k; x.moveTo(dx * r, dy * r - s * 1.3); x.bezierCurveTo(dx * r + s, dy * r - s * .2, dx * r + s, dy * r + s, dx * r, dy * r + s); x.bezierCurveTo(dx * r - s, dy * r + s, dx * r - s, dy * r - s * .2, dx * r, dy * r - s * 1.3); x.fill(); } }
  else if (n === 'leaf') { x.rotate(-.6); x.moveTo(0, -r); x.quadraticCurveTo(.7 * r, 0, 0, r); x.quadraticCurveTo(-.7 * r, 0, 0, -r); x.fill(); cut(() => x.rect(-.03 * r, -.75 * r, .06 * r, 1.5 * r)); }
  else if (n === 'sparkle' || n === 'star') { const k = n === 'star' ? 5 : 4, ir = n === 'star' ? .4 : .22; for (let i = 0; i < k * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / k, rr = (i % 2 ? ir : .95) * r; i ? x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); }
  else if (n === 'flower') { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; x.beginPath(); x.ellipse(Math.cos(a) * .45 * r, Math.sin(a) * .45 * r, .36 * r, .24 * r, a, 0, 6.283); x.fill(); } cut(() => x.arc(0, 0, .16 * r, 0, 6.283)); }
  else if (n === 'pine') { P([[0, -1], [.45, -.3], [.25, -.3], [.65, .3], [.4, .3], [.8, .8], [-.8, .8], [-.4, .3], [-.65, .3], [-.25, -.3], [-.45, -.3]]); x.fill(); }
  else if (n === 'cup') { x.moveTo(-.6 * r, -.2 * r); x.lineTo(.5 * r, -.2 * r); x.quadraticCurveTo(.5 * r, .7 * r, -.05 * r, .7 * r); x.quadraticCurveTo(-.6 * r, .7 * r, -.6 * r, -.2 * r); x.fill(); x.lineWidth = .12 * r; x.strokeStyle = x.fillStyle; x.beginPath(); x.arc(.55 * r, .12 * r, .2 * r, -1.4, 1.4); x.stroke(); for (const dx of [-.25, .1]) { x.beginPath(); x.moveTo(dx * r, -.4 * r); x.quadraticCurveTo((dx + .12) * r, -.6 * r, dx * r, -.8 * r); x.stroke(); } x.fillRect(-.8 * r, .8 * r, 1.4 * r, .08 * r); }
  else if (n === 'heart') { x.moveTo(0, .8 * r); x.bezierCurveTo(-1.1 * r, 0, -.6 * r, -.85 * r, 0, -.35 * r); x.bezierCurveTo(.6 * r, -.85 * r, 1.1 * r, 0, 0, .8 * r); x.fill(); }
  else if (n === 'book') { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(.04 * r * s, -.45 * r); x.quadraticCurveTo(.45 * r * s, -.65 * r, .95 * r * s, -.5 * r); x.lineTo(.95 * r * s, .55 * r); x.quadraticCurveTo(.45 * r * s, .4 * r, .04 * r * s, .6 * r); x.closePath(); x.fill(); } }
  else if (n === 'flake') { x.lineWidth = .14 * r; x.lineCap = 'round'; x.strokeStyle = x.fillStyle; for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, -.9 * r); x.lineTo(0, .9 * r); for (const sy of [-1, 1]) { x.moveTo(0, .55 * r * sy); x.lineTo(.25 * r, .8 * r * sy); x.moveTo(0, .55 * r * sy); x.lineTo(-.25 * r, .8 * r * sy); } x.stroke(); x.restore(); } }
  x.restore();
}
// 씨앗마다: 카메라 (줌 · 흐름 · 숨) + 마크 고르는 수
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 131 + 17) >>> 0);
  return { zoom: 1.04 + r() * .06, drift: .3 + r() * .4, breath: .4 + r() * .4, sp: .7 + r() * .5, mk: Math.floor(r() * 1e6) };
}

// ── WebGL: 사진 + 보정 · 묶음 따라 어둡게 · 비네트 · 필름 입자. 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform vec2 u_res, u_mres, u_cam; uniform float u_time, u_live, u_zoom, u_drift, u_breath, u_seed;
uniform vec3 u_shade, u_tint; uniform float u_amt, u_sat, u_con, u_yc, u_pos;
uniform sampler2D u_media;
${FILM_GLSL}
vec2 cover(vec2 p){   // 화면 0..1 → 사진 0..1 (꽉 채우기 + 천천히 다가오기 + 카메라)
  float ar = u_res.x / u_res.y, mr = u_mres.x / u_mres.y; vec2 s = ar > mr ? vec2(1., mr / ar) : vec2(ar / mr, 1.);
  float t = u_time * u_live, z = u_zoom * (1. + u_breath * .04 * (sin(t * .3) * .5 + .5));
  vec2 d = vec2(sin(t * .06 + u_seed), cos(t * .047 + u_seed * 1.7)) * u_drift * .018;
  vec2 q = (p - .5) * s / z, lim = .5 - .5 * s / z;   // 사진 밖으로 나가지 않게 (빈 가장자리 없음)
  q += .5 + clamp(u_cam * lim + d, -lim, lim);
  return q;
}
float sl(float b, float s){ return s < .5 ? b - (1. - 2. * s) * b * (1. - b) : b + (2. * s - 1.) * ((b < .25 ? ((16. * b - 12.) * b + 4.) * b : sqrt(b)) - b); }
void main(){
  vec3 c = texture2D(u_media, cover(v)).rgb;
  float L = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(L), c, u_sat); c = (c - .5) * u_con + .5; c = clamp(c, 0., 1.);
  vec3 s = vec3(sl(c.r, u_tint.r), sl(c.g, u_tint.g), sl(c.b, u_tint.b)); c = mix(c, s, min(1., u_amt * 2.));   // 색 입힘 (소프트 라이트)
  // 글 묶음 자리를 따라 어둡게 (위 · 가운데 · 아래)
  float y = 1. - v.y, band = .42, a;
  if (u_pos < .5) a = 1. - smoothstep(.25, 1., y / (u_yc + band)) * 1.;
  else if (u_pos > 1.5) a = smoothstep(.0, .75, (y - (u_yc - band)) / (1. - u_yc + band));
  else a = .92 * (1. - smoothstep(.15, 1., abs(y - u_yc) / band));
  c = mix(c, u_shade, clamp(a, 0., 1.) * .9);
  // 비네트
  vec2 q = (v - .5) * vec2(u_res.x / u_res.y, 1.); c *= 1. - .62 * smoothstep(.35, .8, length(q));
  c = filmG(clamp(c, 0., 1.), v * u_res, u_time, .11);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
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
    const u = {}; ['u_res', 'u_mres', 'u_cam', 'u_time', 'u_live', 'u_zoom', 'u_drift', 'u_breath', 'u_seed', 'u_shade', 'u_tint', 'u_amt', 'u_sat', 'u_con', 'u_yc', 'u_pos', 'u_media'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.u_media, 0);
    G = { cv, gl, u, tex: new Map(), vt: null };
  } catch (e) { console.warn('premiere gl', e); G = false; }
  return G;
}
const mkTex = gl => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
function upload(t, src) { const { gl } = G; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
function texOf(key, src) {   // 사진 텍스처 (주소마다 한 번)
  let o = G.tex.get(key); if (o) return o;
  o = { t: mkTex(G.gl), w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; upload(o.t, src);
  if (G.tex.size > 12) { const k = G.tex.keys().next().value; G.gl.deleteTexture(G.tex.get(k).t); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}
// 장면 → 공용 캔버스. q = 색감 번호, lay = 'A'|'B'|'C', t = 초 (null = 멈춤)
function scene(w, h, tx, q, lay, S, t, seed, cam = [0, 0]) {
  const { cv, gl, u } = G;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const f = (k, x) => gl.uniform1f(u[k], x), P = PAL[q];
  gl.uniform2f(u.u_res, w, h); gl.uniform2f(u.u_mres, tx.w, tx.h); gl.uniform2f(u.u_cam, cam[0], cam[1]);
  f('u_time', (t || 0) * S.sp + (seed % 97)); f('u_live', t == null ? 0 : 1); f('u_zoom', S.zoom); f('u_drift', S.drift); f('u_breath', S.breath); f('u_seed', (seed % 997) / 97);
  gl.uniform3fv(u.u_shade, hex(P[1])); gl.uniform3fv(u.u_tint, hex(P[2])); f('u_amt', P[3]); f('u_sat', P[4]); f('u_con', P[5]); f('u_yc', YC[lay]); f('u_pos', 'ABC'.indexOf(lay));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
// 영상: 같은 색감 ('prm-<색감>' 이름이면 무엇이든). 영상 필터엔 글 자리가 없어서 가운데 기준으로 어둡게 깔아요
const VS0 = shapeOf(7), VF = new Map();
addResolver(id => {
  const q = parseId(id); if (q == null) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: PAL[q][0], run: src => { if (!gpu()) return src; G.vt ||= { t: mkTex(G.gl), n: 0 }; upload(G.vt.t, src); G.vt.w = src.width; G.vt.h = src.height; return scene(src.width, src.height, G.vt, q, VLAY.get(id) || 'B', { ...VS0, zoom: 1, drift: 0, breath: 0 }, performance.now() / 1000 % 1000, 7); } });
  return VF.get(id);
});
const VLAY = new Map();   // 영상 카드의 글 자리 (필터 이름마다 마지막으로 그린 카드 기준)

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
const camOf = c => { const b = c?.bg; return b?.id === 'photo' ? [((b.x ?? 50) - 50) / 50, -((b.y ?? 50) - 50) / 50] : [0, 0]; };

// ── 글자 ──
const FT = "'DT Playfair Display', 'DT Noto Serif KR', serif", FTI = "'DT Playfair Display', serif", FTK = "'DT Noto Serif KR', serif";
const FB = "'DT EB Garamond', serif", FBK = "'DT Noto Serif KR', serif";
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? '').replace(/\s+/g, ' ').trim();
const typing = el => !!el.closest('.wr.typ');
const isKo = t => /[가-힣]/.test(t);
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)) }; }
// 내용 → 네 덩이 (문장을 합치거나, 가장 긴 덩이를 어절로 나눠요)
function four(t) {
  let s = t.split(/(?<=[.!?。…])\s+/).map(x => x.trim()).filter(Boolean);
  if (!s.length) return [];
  while (s.length > 4) { let bi = 0, bv = 1e9; for (let i = 0; i < s.length - 1; i++) { const v = s[i].length + s[i + 1].length; if (v < bv) { bv = v; bi = i; } } s.splice(bi, 2, s[bi] + ' ' + s[bi + 1]); }
  let guard = 0;
  while (s.length < 4 && guard++ < 8) { let bi = 0; s.forEach((x, i) => { if (x.length > s[bi].length) bi = i; }); const w = s[bi].split(' '); if (w.length < 2) break; const m = Math.ceil(w.length / 2); s.splice(bi, 1, w.slice(0, m).join(' '), w.slice(m).join(' ')); }
  return s;
}
// 글 레이어 (투명 캔버스)
function paintText(cv, c, el) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d'), o = txt(el), S = shapeOf(c.seed || 1), lay = layoutOf(c);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
  if (!o.text) return;
  const ink = inkOf(c), yc = H * YC[lay], T = o.title, ko = isKo(T);
  // 제목: 영문은 가운데 한 글자 이탤릭 (조금 크게), 한글은 한 가지 굵기 · 한 가지 색
  const chars = [...T], idx = chars.map((ch, i) => /[A-Za-z]/.test(ch) ? i : -1).filter(i => i >= 0), ai = ko ? -1 : idx[Math.floor(idx.length / 2)] ?? -1;
  let fs = W * (ko ? .12 : .155);
  const tf = (z, a) => a ? `italic 700 ${z}px ${FTI}` : `700 ${z}px ${ko ? FTK : FT}`;
  const sp = z => ko ? z * -.02 : z * -.01;
  const tw = z => chars.reduce((w, ch, i) => { x.font = tf(i === ai ? z * 1.06 : z, i === ai); return w + x.measureText(ch).width + sp(z); }, 0) - sp(z);
  if (T) {
    while (tw(fs) > W * .82 && fs > W * .05) fs *= .95;
    let cx = (W - tw(fs)) / 2; x.textBaseline = 'alphabetic'; const by = yc + fs * .34;
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = fs * .12; x.fillStyle = ink;
    chars.forEach((ch, i) => { const a = i === ai; x.font = tf(a ? fs * 1.06 : fs, a); x.fillText(ch, cx, by); cx += x.measureText(ch).width + sp(fs); });
    x.shadowBlur = 0;
  } else fs = W * .12;
  // 네 덩이: 늘 2줄, 넷이 같은 크기로 함께 줄어요. 첫 낱말은 굵게, 영문은 이탤릭
  const B = four(o.body), bw = W * .3; let bf = W * .025;
  const fnt = (kb, lead, z) => `${kb ? '' : 'italic '}${lead ? 700 : 400} ${z}px ${kb ? FBK : FB}`;
  const lw = (ws, kb, z, first) => ws.reduce((w, s, i) => { x.font = fnt(kb, first && i === 0, z); return w + x.measureText(s + (i < ws.length - 1 ? ' ' : '')).width; }, 0);
  const two = (t, z) => { const w = t.split(' '), kb = isKo(t); if (w.length < 2) return [w, []]; let best = null; for (let k = 1; k < w.length; k++) { const a = w.slice(0, k), b = w.slice(k), m = Math.max(lw(a, kb, z, 1), lw(b, kb, z, 0)); if (!best || m < best[0]) best = [m, a, b]; } return [best[1], best[2]]; };
  const fits = z => B.every(t => { const [a, b] = two(t, z), kb = isKo(t); return lw(a, kb, z, 1) <= bw && lw(b, kb, z, 0) <= bw; });
  while (!fits(bf) && bf > W * .017) bf *= .95;
  const lh = bf * 1.45, cols = [W * .27, W * .73], gap = fs * .62, mk = W * .045;
  x.textBaseline = 'alphabetic'; x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = bf * .4;
  const drawBlock = (t, col, y0) => { if (!t) return; const kb = isKo(t), L = two(t, bf); L.forEach((ws, li) => { if (!ws.length) return;
      let s0 = ws; while (s0.length > 1 && lw(s0, kb, bf, !li) > bw) s0 = s0.slice(0, -1); if (s0 !== ws) s0 = [...s0.slice(0, -1), s0[s0.length - 1] + '…'];
      let xx = col - lw(s0, kb, bf, !li) / 2; x.fillStyle = ink; x.globalAlpha = .93;
      s0.forEach((w, i) => { x.font = fnt(kb, !li && i === 0, bf); const s = w + (i < s0.length - 1 ? ' ' : ''); x.fillText(s, xx, y0 + li * lh); xx += x.measureText(s).width; });
      x.globalAlpha = 1; }); };
  const topY = yc - fs * .55 - gap - lh, botY = yc + fs * .45 + gap + bf;
  drawBlock(B[0], cols[0], topY); drawBlock(B[1], cols[1], topY); drawBlock(B[2], cols[0], botY); drawBlock(B[3], cols[1], botY);
  // 마크: 아래 두 덩이 사이 가운데 (키워드 후보 안에서 씨앗마다)
  const M = marksOf(T, o.body), mn = M[S.mk % M.length];
  const e = document.createElement('canvas'); e.width = e.height = Math.ceil(mk * 2.4); const ex = e.getContext('2d'); ex.fillStyle = ink; emblem(ex, mn, e.width / 2, e.height / 2, mk);
  x.shadowBlur = mk * .25; x.drawImage(e, W / 2 - e.width / 2, botY - bf * .35 + lh / 2 - e.height / 2); x.shadowBlur = 0;
}

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintScene(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'); if (!cv || !gpu()) return;
  if (c.filter) VLAY.set(c.filter, layoutOf(c));
  const s = photoSrc(c) || SAMPLE_PH, im = load(s), src = im.ok ? im.img : null; if (!src) { im.p.then(() => im.ok && paintScene(el, t)); return; }
  const k = t == null ? 1 : Math.min(1, 600 / cv.width), w = Math.round(cv.width * k), h = Math.round(cv.height * k);   // 움직일 땐 폭 600까지만 (가볍게)
  const out = scene(w, h, texOf(s, src), parse(c), layoutOf(c), shapeOf(c.seed || 1), t, c.seed || 1, camOf(c));
  cv.getContext('2d').drawImage(out, 0, 0, cv.width, cv.height);
  return out;
}
function prm(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cprm' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, html = soft(htmlOf(c), edit);
  el.dataset.lay = layoutOf(c);
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mt body" data-f="title" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    <div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="네 문장 정도로 오늘을 써 보세요">${html}</div>` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, c.filter, c.seed, c.layout, c.tink, photoSrc(c), c.bg?.x, c.bg?.y]); };
const FCHK = [[`700 40px 'DT Playfair Display'`, 'Aa'], [`italic 700 40px 'DT Playfair Display'`, 'Aa'], [`italic 400 40px 'DT EB Garamond'`, 'Aa'], [`italic 700 40px 'DT EB Garamond'`, 'Aa']];
const fontsOk = () => !document.fonts || FCHK.every(([f, s]) => document.fonts.check(f, s));
async function need(c, el) {
  const s = photoSrc(c) || SAMPLE_PH, o = el ? txt(el) : { title: titleOf(c), body: plain(htmlOf(c)) }, all = (o.title || '') + (o.body || '') + '가';
  await Promise.all([load(s).p, ...FCHK.map(([f]) => document.fonts?.load(f, 'Aa').catch(() => {})),
    document.fonts?.load(`700 40px 'DT Noto Serif KR'`, all).catch(() => {}), document.fonts?.load(`400 40px 'DT Noto Serif KR'`, all).catch(() => {})]);
}
function fit(el, c0) {
  if (c0) el._c = c0;
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  el.dataset.lay = layoutOf(c);
  const want = Math.min(W0, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .12) { cv.width = tv.width = want; cv.height = tv.height = Math.round(want * 1.25); el._k = null; }
  const k = key(el);
  const go = () => { el._k = key(el); paintScene(el); paintText(tv, el._c, el); };
  if (k !== el._k) { el._k = k; const s = photoSrc(c) || SAMPLE_PH; go(); if (!(load(s).ok && fontsOk())) need(c, el).then(go); else need(c, el).then(() => { if (!el._fk) { el._fk = 1; paintText(tv, el._c, el); } }); }
  watch(el);
}
// 모션: 피드 가운데 카드 · 꾸미기 (.play)만. 장면 20번/초
const LIVE = new Set(); let raf = 0, lastS = 0;
const MPD_S = 8;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastS >= 50) { lastS = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      if (!live(el)) { if (el._t0) { el._t0 = 0; paintScene(el); } continue; }
      if (el.querySelector('.avb canvas.bgv')?.style.opacity === '1') continue;   // 영상이 재생 중이면 영상 칸이 그려요
      if (!el._t0) el._t0 = now;
      let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
      paintScene(el, sec);
    } }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

// 색감 줄 미리보기: 내 사진(없으면 기본 사진)으로
const TH = new Map();
export const lookThumb = async (c, id) => {
  const s = photoSrc(c) || SAMPLE_PH, q = num(id), kk = s + '|' + q;
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p; if (!o.ok || !gpu()) return '';
  const out = scene(160, 160, texOf(s, o.img), q, 'B', { ...shapeOf(7), zoom: 1.02 }, null, 7);
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.getContext('2d').drawImage(out, 0, 0, 120, 120);
  const u = cv.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
};

const SAMPLE = { html: '파도가 지나간 자리에 조약돌이 반짝였다. 색이 다른 돌을 하나씩 주웠다. 모래가 발밑에서 따뜻했다. 오늘을 주머니에 넣어 왔다.', title: '바닷가의 오후', seed: 7, layout: 'B', bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 } };
const firstSeed = () => Math.floor(Math.random() * 1e9);

export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 1; i <= n; i++) paintScene(el, i * .05); return (performance.now() - a) / n; };   // 속도 측정용
export default {
  id: 'premiere', name: '프리미어', info: '내 사진 · 영상 + 큰 세리프 제목 · 네 덩이 글 · 작은 마크의 영화 포스터', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  fonts: [['premiere.css', 'DT Playfair Display'], ['premiere.css', 'DT EB Garamond']],
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }),
  blank: () => ({ html: '', title: '', seed: firstSeed(), filter: 'prm-0', bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'B' }),
  render: (c, o) => prm(c, o),
  fit,
  live: true,   // 꾸미기 · 완료에서도 모션 (main.js 포스터 .play)
  prep: need,
  // 셔플: 글 자리(배치)는 그대로, 색감 · 제목 색(자동으로)은 새로, 마크 · 카메라는 main.js가 바꾸는 seed로
  shuffle: c => { c.layout = layoutOf(c); const p0 = parse(c); let p; do p = Math.floor(Math.random() * PAL.length); while (p === p0); c.filter = `prm-${p}`; },
  looks: LOOKS, lookOf, lookFid, lookThumb, layoutOf, layoutName: LAYOUT_NAME, layouts: ['A', 'B', 'C'], inkOf, inks: INKS, inkAny: true,
  ploText: true,
  tone: c => inkOf(c),
};
