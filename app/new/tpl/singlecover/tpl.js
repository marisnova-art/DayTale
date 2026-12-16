// 템플릿 틀: 싱글 커버 (포스터, 12-16 240차). 앤드류 레퍼런스(가사 액자 포스터)의 느낌만, 식과 코드는 새로 작성:
// 바탕 = 같은 사진을 크게 · 흐리게 · 어둡게, 가운데에 움직이지 않는 액자(사진 · 영상) + 그림자, 필기체 제목은 액자 안 (위 · 가운데 · 아래 중 사진이 가장 덜 복잡한 띠 = 자동),
// 내용은 액자 아래 작은 명조 (최대 3줄). 무지개 빛 · 위쪽 캡션 · 코드 글자 없음 (앤드류 12-16 13:33)
// 색감 20 (그림자 · 하이라이트 색 입힘 · 채도 · 대비 · 바탕 밝기 · 따뜻한 빛), 고운 필름 입자. 모션 A형: 바탕이 천천히 숨 쉬고 따뜻한 빛이 흘러요 (액자는 고정)
// 241차 (앤드류): 배치 칸 = 제목 자리 (자동 · 위 · 가운데 · 아래), 액자 모양은 점선 칸 '액자' (정사각 · 세로 · 긴 세로), 둘 다 셔플해도 그대로. 한글 제목 = 노토 세리프 KR 굵게
// c.filter 'sgc-<색감>-<액자>' (영상도 같은 이름의 필터)
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const W0 = 1080;
const SAMPLE_PH = 'tpl/singlecover/sample.webp';   // 기본 사진 (앤드류 12-16 MJ 후지산 밤 거리, 928×1232)
// 색감 20 [이름, 그림자 색, 하이라이트 색, 입힘 양, 채도, 대비, 바탕 밝기, 따뜻한 빛, 글자색]
export const PAL = [
  ['원본', '#000000', '#ffffff', 0, 1, 1, .62, 0, '#ffffff'], ['앰버 필름', '#28140a', '#ffd6a0', .22, .95, 1.05, .58, .5, '#fff4e4'],
  ['블루 아워', '#081228', '#bed7ff', .25, .9, 1.04, .6, 0, '#f2f6ff'], ['크림 페이드', '#3c322d', '#fff0dc', .28, .8, .92, .66, .3, '#fffaf0'],
  ['모노', '#0a0a0c', '#f5f5f0', 0, 0, 1.08, .6, 0, '#ffffff'], ['로즈', '#320f1e', '#ffcdd7', .22, .95, 1.02, .6, .35, '#fff2f4'],
  ['틸 오렌지', '#05232d', '#ffc896', .3, 1.05, 1.08, .56, .4, '#fff6ec'], ['밤 네온', '#140528', '#ffb4e6', .25, 1.1, 1.1, .5, 0, '#fff0fa'],
  ['골든 아워', '#2a1606', '#ffd890', .24, 1, 1.05, .6, .6, '#fff6e0'], ['새벽 안개', '#1a2028', '#e6eef4', .3, .7, .94, .68, 0, '#f8fbff'],
  ['라벤더', '#1e1430', '#e6d6ff', .26, .85, 1, .62, .2, '#f8f2ff'], ['숲 그늘', '#0a1a12', '#d6f0d0', .24, .85, 1.06, .56, 0, '#f2fbf0'],
  ['세피아', '#2a1a0c', '#f4e0c0', .36, .35, 1.04, .6, .3, '#fbf2e2'], ['코퍼', '#2a1008', '#ffc8a0', .26, .95, 1.07, .56, .45, '#fff2e8'],
  ['실버', '#101216', '#eef0f4', .12, .25, 1.06, .62, 0, '#ffffff'], ['피치', '#2c1a18', '#ffdcc8', .24, .9, 1.02, .64, .35, '#fff6f0'],
  ['딥 네이비', '#060a1c', '#c8d6ff', .28, .85, 1.1, .52, 0, '#eef2ff'], ['올리브', '#16180a', '#e8e6c0', .26, .8, 1.04, .6, .2, '#fbfaee'],
  ['장미 먼지', '#2a1418', '#f0d0d4', .28, .7, .98, .62, .25, '#fff4f4'], ['자정', '#04040a', '#b8bcd8', .22, .75, 1.14, .48, 0, '#f0f0fa']];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^sgc-(\d+)(?:-(\d))?$/.exec(id || ''); return m ? Math.min(PAL.length - 1, +m[1]) : null; };
const frmId = id => { const m = /^sgc-\d+-(\d)$/.exec(id || ''); return m ? Math.min(2, +m[1]) : null; };
const EXF = { 7: 0, 21: 1, 35: 2 };   // 예시 7 · 21 · 35 = 원본 · 앰버 필름 · 블루 아워
const parse = c => { if (!c?.filter && EXF[c?.seed] != null) return EXF[c.seed]; const p = parseId(c?.filter); return p != null ? p : EXF[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x5c0e3a) >>> 0)() * PAL.length); };
export const lookOf = c => LOOKS[parse(c)];
const lookFid = (c, id) => `sgc-${num(id)}-${frmOf(c)}`;
// 액자 모양 (0 정사각 1:1 · 1 세로 4:5 · 2 긴 세로 3:4) = 점선 칸 '액자'
const FAR = [1, 1.25, 4 / 3];
export const FRAMES = [{ id: 'f0', name: '정사각' }, { id: 'f1', name: '세로' }, { id: 'f2', name: '긴 세로' }];
const EXR = { 7: 1, 21: 0, 35: 2 };
export const frmOf = c => frmId(c?.filter) ?? EXR[c?.seed] ?? 1;
export const patOf = c => FRAMES[frmOf(c)];
const patFid = (c, id) => `sgc-${parse(c)}-${num(id)}`;
// 배치 = 제목 자리 (O 자동 · A 위 · B 가운데 · C 아래)
export const LAYOUT_NAME = { O: '자동', A: '위', B: '가운데', C: '아래' };
const TY = { A: .22, B: .5, C: .78 };
export const layoutOf = c => (c?.layout in LAYOUT_NAME ? c.layout : 'O');
// 액자 자리 (카드 0..1, 가운데 고정): [x0, y0, 폭, 높이]
const frameOf = (fr, W, H) => { const ar = FAR[fr], fw = W * (ar > 1.1 ? .64 : .72), fh = fw * ar; return [(W - fw) / 2, H * .44 - fh / 2, fw, fh]; };
// 제목 색: 자동(색감의 글자색) + 6
const INKS = ['#ffffff', '#f6ead2', '#e8c47e', '#f4c6ce', '#c4daf2', '#d4d6da'];
export const inkOf = c => Number.isInteger(c?.tink) && INKS[c.tink] ? INKS[c.tink] : PAL[parse(c)][8];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// 씨앗마다: 숨 · 흐름 · 빛 쪽
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 151 + 29) >>> 0);
  return { breath: .5 + r() * .5, drift: .4 + r() * .5, sp: .8 + r() * .4, side: r() < .5 ? 0 : 1 };
}

// ── WebGL: 흐린 바탕 + 가운데 액자 + 그림자 + 색감 + 따뜻한 빛 + 필름 입자. 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform vec2 u_res, u_mres, u_cam; uniform float u_time, u_live, u_breath, u_drift, u_seed, u_side;
uniform vec4 u_fr; uniform vec3 u_sh, u_hi; uniform float u_amt, u_sat, u_con, u_dim, u_leak;
uniform sampler2D u_media, u_blur;
${FILM_GLSL}
vec2 coverIn(vec2 p, vec2 box, float z, vec2 off){   // 칸(box 비율) 안 0..1 → 사진 0..1 (꽉 채우기)
  float ar = box.x / box.y, mr = u_mres.x / u_mres.y; vec2 s = ar > mr ? vec2(1., mr / ar) : vec2(ar / mr, 1.);
  vec2 q = (p - .5) * s / z, lim = .5 - .5 * s / z; q += .5 + clamp(off * lim, -lim, lim); return vec2(q.x, 1. - q.y);   // 텍스처는 아래가 0
}
vec3 blurAt(vec2 q){   // 작은 사진(32칸)을 여러 번 집어서 부드럽게
  vec2 px = 1. / vec2(32., 40.); vec3 c = vec3(0.); float n = 0.;
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) * .62; c += texture2D(u_blur, q + vec2(cos(a), sin(a)) * r * px).rgb; n += 1.; }
  return c / n;
}
void main(){
  vec2 p = vec2(v.x, 1. - v.y);   // 위 → 아래 0..1
  float t = u_time * u_live;
  // 바탕: 크게 · 흐리게 · 천천히 숨 쉬기
  float z = 1.18 + u_breath * .05 * (sin(t * .35) * .5 + .5);
  vec2 d = vec2(sin(t * .07 + u_seed), cos(t * .053 + u_seed * 1.7)) * u_drift * .5;
  vec3 c = blurAt(coverIn(p, u_res, z, d)) * u_dim;
  // 액자 그림자 (아래로 살짝)
  vec2 fc = (u_fr.xy + u_fr.zw * .5) * u_res, fh = u_fr.zw * u_res * .5, pp = p * u_res - vec2(0., u_res.y * .018);
  vec2 dd = abs(pp - fc) - fh; float sd = length(max(dd, 0.)) + min(max(dd.x, dd.y), 0.);
  c *= 1. - .45 * (1. - smoothstep(0., u_res.x * .09, sd));
  // 액자: 고정, 사진 꽉 채우기
  vec2 fp = (p - u_fr.xy) / u_fr.zw;
  float inF = step(0., fp.x) * step(fp.x, 1.) * step(0., fp.y) * step(fp.y, 1.);
  if (inF > .5) c = texture2D(u_media, coverIn(fp, u_fr.zw * u_res, 1., u_cam)).rgb;
  // 색감 (채도 · 대비 · 그림자→하이라이트 색 입힘)
  float L = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(L), c, u_sat); c = clamp((c - .5) * u_con + .5, 0., 1.);
  c = mix(c, mix(u_sh, u_hi, L), u_amt);
  // 따뜻한 빛 (무지개 없음): 한쪽 위에서 천천히 흘러요
  if (u_leak > 0.) {
    vec2 lc = vec2(mix(-.05, 1.05, u_side) + sin(t * .11 + u_seed) * .06, .18 + sin(t * .08 + u_seed * 2.) * .05);
    float r = length((p - lc) * vec2(u_res.x / u_res.y, 1.)) / .68, k = u_leak * (.85 + .15 * sin(t * .4 + u_seed));
    vec3 lk = vec3(1., .67, .35) * .55 * exp(-r * r * 3.2) + vec3(1., .47, .24) * .16 * exp(-r * r * .9);
    c = 1. - (1. - c) * (1. - lk * k);
  }
  c = filmG(clamp(c, 0., 1.), v * u_res, u_time, .09);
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
    const u = {}; ['u_res', 'u_mres', 'u_cam', 'u_time', 'u_live', 'u_breath', 'u_drift', 'u_seed', 'u_side', 'u_fr', 'u_sh', 'u_hi', 'u_amt', 'u_sat', 'u_con', 'u_dim', 'u_leak', 'u_media', 'u_blur'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.u_media, 0); gl.uniform1i(u.u_blur, 1);
    G = { cv, gl, u, tex: new Map(), vt: null };
  } catch (e) { console.warn('singlecover gl', e); G = false; }
  return G;
}
const mkTex = gl => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
function upload(t, src) { const { gl } = G; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
// 흐린 바탕용 작은 사진 (32×40, 두 번 줄여서 부드럽게)
const SM = document.createElement('canvas'), SM2 = document.createElement('canvas');
function small(src) {
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  SM2.width = 128; SM2.height = Math.max(1, Math.round(128 * h / w)); SM2.getContext('2d').drawImage(src, 0, 0, SM2.width, SM2.height);
  SM.width = 32; SM.height = Math.max(1, Math.round(32 * h / w)); SM.getContext('2d').drawImage(SM2, 0, 0, SM.width, SM.height);
  return SM;
}
function texOf(key, src) {   // 사진 텍스처 + 작은 흐린 텍스처 (주소마다 한 번)
  let o = G.tex.get(key); if (o) return o;
  o = { t: mkTex(G.gl), b: mkTex(G.gl), w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; upload(o.t, src); upload(o.b, small(src));
  if (G.tex.size > 12) { const k = G.tex.keys().next().value; G.gl.deleteTexture(G.tex.get(k).t); G.gl.deleteTexture(G.tex.get(k).b); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}
// 장면 → 공용 캔버스. q = 색감 번호, lay = 액자 모양, t = 초 (null = 멈춤)
function scene(w, h, tx, q, fr, S, t, seed, cam = [0, 0]) {
  const { cv, gl, u } = G;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const f = (k, x) => gl.uniform1f(u[k], x), P = PAL[q], F = frameOf(fr, 1, h / w);
  gl.uniform2f(u.u_res, w, h); gl.uniform2f(u.u_mres, tx.w, tx.h); gl.uniform2f(u.u_cam, cam[0], cam[1]);
  gl.uniform4f(u.u_fr, F[0], F[1] / (h / w), F[2], F[3] / (h / w));
  f('u_time', (t || 0) * S.sp + (seed % 97)); f('u_live', t == null ? 0 : 1); f('u_breath', S.breath); f('u_drift', S.drift); f('u_seed', (seed % 997) / 97); f('u_side', S.side);
  gl.uniform3fv(u.u_sh, hex(P[1])); gl.uniform3fv(u.u_hi, hex(P[2])); f('u_amt', P[3]); f('u_sat', P[4]); f('u_con', P[5]); f('u_dim', P[6]); f('u_leak', P[7]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tx.b); gl.activeTexture(gl.TEXTURE0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
// 영상: 같은 색감 ('sgc-<색감>'). 영상 장면 하나 = 카드 전체 (흐린 바탕 + 액자 안 영상)
const VS0 = shapeOf(7), VF = new Map();
addResolver(id => {
  const q = parseId(id); if (q == null) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: PAL[q][0], run: src => {
    if (!gpu()) return src;
    G.vt ||= { t: mkTex(G.gl), b: mkTex(G.gl) }; upload(G.vt.t, src); upload(G.vt.b, small(src)); G.vt.w = src.width; G.vt.h = src.height;
    return scene(src.width, src.height, G.vt, q, frmId(id) ?? 1, VS0, performance.now() / 1000 % 1000, 7);
  } });
  return VF.get(id);
});

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => (c?.bg?.id === 'photo' || c?.bg?.vd) ? srcOf(c.bg) : '';   // 영상이면 커버 장면
const camOf = c => { const b = c?.bg; return b?.id === 'photo' && !b.vd ? [((b.x ?? 50) - 50) / 50, ((b.y ?? 50) - 50) / 50] : [0, 0]; };

// 제목 자리 자동: 액자 안 위 · 가운데 · 아래 띠 중 무늬가 가장 적은 곳 (사진 주인공을 덜 가리게). 사진 · 모양 · 위치마다 한 번
const AY = new Map(), BANDS = [.22, .5, .78];
function autoY(img, fr, cam, key) {
  const k = key + '|' + fr + '|' + cam.join(); if (AY.has(k)) return AY.get(k);
  let best = .5;
  try {
    const ar = FAR[fr], c = document.createElement('canvas'); c.width = 48; c.height = Math.round(48 * ar); const x = c.getContext('2d');
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.max(c.width / iw, c.height / ih), dw = iw * s, dh = ih * s;
    x.drawImage(img, (c.width - dw) * (.5 + cam[0] * .5), (c.height - dh) * (.5 + cam[1] * .5), dw, dh);
    const d = x.getImageData(0, 0, c.width, c.height).data, Wc = c.width, Hc = c.height, L = (i, j) => { const o = (j * Wc + i) * 4; return (d[o] + d[o + 1] + d[o + 2]) / 765; };
    let bv = 1e9;
    for (const cy of BANDS) {
      let e = 0, n = 0;
      for (let j = Math.max(1, Math.floor(Hc * (cy - .13))); j < Math.min(Hc - 1, Hc * (cy + .13)); j++) for (let i = 1; i < Wc - 1; i++) { e += Math.abs(L(i + 1, j) - L(i - 1, j)) + Math.abs(L(i, j + 1) - L(i, j - 1)); n++; }
      e = e / Math.max(1, n) * (cy === .5 ? .92 : 1);   // 비슷하면 가운데
      if (e < bv) { bv = e; best = cy; }
    }
  } catch { best = .5; }
  AY.set(k, best); if (AY.size > 60) AY.delete(AY.keys().next().value);
  return best;
}

// ── 글자 ──
const FTE = "'DT Great Vibes', 'DT Noto Serif KR', cursive", FTK = "'DT Noto Serif KR', 'DT Great Vibes', serif";   // 241차: 한글 제목 = 명조 (프리미어와 같은 노토 세리프 KR 700)
const FB = "'DT EB Garamond', 'DT Gowun Batang', serif", FBK = "'DT Gowun Batang', 'DT EB Garamond', serif";
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? '').replace(/\s+/g, ' ').trim();
const typing = el => !!el.closest('.wr.typ');
const isKo = t => /[가-힣]/.test(t);
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)) }; }
// 글 레이어 (투명 캔버스)
function paintText(cv, c, el) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d'), o = txt(el), lay = layoutOf(c), fr = frmOf(c), [fx, fy, fw, fh] = frameOf(fr, W, H);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
  if (!o.text) return;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  // 제목: 필기체, 액자 가운데 정렬, 세로 자리 자동 (한 줄, 길면 줄이고 그래도 길면 두 줄)
  const T = o.title;
  if (T) {
    const ko = isKo(T), fam = ko ? FTK : FTE, s = photoSrc(c) || SAMPLE_PH, im = load(s), cy = lay !== 'O' ? TY[lay] : im.ok ? autoY(im.img, fr, camOf(c), s) : .5;
    const wt = ko ? 700 : 400; let fs = fw * (ko ? .13 : .2), L = [T];
    const wid = (a, z) => { x.font = `${wt} ${z}px ${fam}`; return Math.max(...a.map(l => x.measureText(l).width)); };
    while (wid(L, fs) > fw * 1.06 && fs > fw * .1) fs *= .95;
    if (wid(L, fs) > fw * 1.06) {   // 두 줄로 (가운데에 가까운 띄어쓰기)
      const w = T.split(' '); if (w.length > 1) { let bi = 1, bv = 1e9; for (let i = 1; i < w.length; i++) { const v = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (v < bv) { bv = v; bi = i; } } L = [w.slice(0, bi).join(' '), w.slice(bi).join(' ')]; }
      fs = fw * (ko ? .115 : .17); while (wid(L, fs) > fw * 1.06 && fs > fw * .06) fs *= .95;
    }
    const lh = fs * (ko ? 1.22 : 1.0), ty = fy + fh * cy - (L.length - 1) * lh / 2 + (ko ? fs * .04 : fs * .05);
    x.font = `${wt} ${fs}px ${fam}`; x.fillStyle = inkOf(c); x.shadowColor = 'rgba(0,0,0,.38)'; x.shadowBlur = fs * .14;
    L.forEach((l, i) => x.fillText(l, W / 2, ty + i * lh)); x.shadowBlur = 0;
  }
  // 내용: 액자 아래 (원본의 작은 글 자리), 작은 명조 가운데, 최대 3줄
  const B = o.body; if (!B) return;
  const kb = isKo(B), bf = W * .032, maxW = W * .72, by = fy + fh + H * .066;   // 241차: 글자 조금 크게 (2.6% → 3.2%)
  x.font = `400 ${bf}px ${kb ? FBK : FB}`; x.fillStyle = 'rgba(255,255,255,.88)'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = bf * .35;
  const words = B.split(' '), lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  if (lines.length > 3) { let l = lines[2]; while (l.length > 1 && x.measureText(l + '…').width > maxW) l = l.slice(0, -1); lines.length = 3; lines[2] = l.replace(/\s+$/, '') + '…'; }
  lines.forEach((l, i) => x.fillText(l, W / 2, by + i * bf * 1.55)); x.shadowBlur = 0;
}

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintScene(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'); if (!cv || !gpu()) return;
  const s = photoSrc(c) || SAMPLE_PH, im = load(s), src = im.ok ? im.img : null; if (!src) { im.p.then(() => im.ok && paintScene(el, t)); return; }
  const k = t == null ? 1 : Math.min(1, 600 / cv.width), w = Math.round(cv.width * k), h = Math.round(cv.height * k);   // 움직일 땐 폭 600까지만 (가볍게)
  const out = scene(w, h, texOf(s, src), parse(c), frmOf(c), shapeOf(c.seed || 1), t, c.seed || 1, camOf(c));
  cv.getContext('2d').drawImage(out, 0, 0, cv.width, cv.height);
  return out;
}
function sgc(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd csgc' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, html = soft(htmlOf(c), edit);
  el.dataset.lay = layoutOf(c);
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mt body" data-f="title" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    <div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="한두 문장으로 오늘을 써 보세요">${html}</div>` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, c.filter, c.seed, layoutOf(c), c.tink, photoSrc(c), c.bg?.x, c.bg?.y]); };
const FCHK = [[`400 40px 'DT Great Vibes'`, 'Aa'], [`400 40px 'DT EB Garamond'`, 'Aa']];
const fontsOk = () => !document.fonts || FCHK.every(([f, s]) => document.fonts.check(f, s));
async function need(c, el) {
  const s = photoSrc(c) || SAMPLE_PH, o = el ? txt(el) : { title: titleOf(c), body: plain(htmlOf(c)) };
  await Promise.all([load(s).p, ...FCHK.map(([f]) => document.fonts?.load(f, 'Aa').catch(() => {})),   // 글꼴 조각은 실제 글자로 불러요
    document.fonts?.load(`700 40px 'DT Noto Serif KR'`, (o.title || '') + '가').catch(() => {}), document.fonts?.load(`400 40px 'DT Gowun Batang'`, (o.body || '') + '가').catch(() => {})]);
}
// 쓰는 동안 글 칸 자리 = 그려질 자리
function place(el) {
  const c = el._c, [fx, fy, fw, fh] = frameOf(frmOf(c), 1, 1.25), ty = TY[layoutOf(c)] ?? .5, t = el.querySelector('.mt'), b = el.querySelector('.mb'); if (!t) return;
  t.style.top = (fy + fh * ty - .07) / 1.25 * 100 + '%'; b.style.top = (fy + fh + .035) / 1.25 * 100 + '%';
}
function fit(el, c0) {
  if (c0) el._c = c0;
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  el.dataset.lay = layoutOf(c); place(el);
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
  const out = scene(160, 200, texOf(s, o.img), q, frmOf(c), shapeOf(7), null, 7);
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.getContext('2d').drawImage(out, 0, -15, 120, 150);
  const u = cv.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
};

const SAMPLE = { html: '길 끝까지 불이 켜져 있었다. 산은 조용히 하얬고 나는 오래 서 있었다.', title: '오늘 밤의 산', seed: 7, bg: { id: 'photo', src: SAMPLE_PH, w: 928, h: 1232, x: 50, y: 50 } };
const firstSeed = () => Math.floor(Math.random() * 1e9);

export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 1; i <= n; i++) paintScene(el, i * .05); return (performance.now() - a) / n; };   // 속도 측정용
export default {
  id: 'singlecover', name: '싱글 커버', info: '흐린 내 사진 위 가운데 액자 · 필기체 제목 · 아래 작은 글의 앨범 커버', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  fonts: [['single.css', 'DT Great Vibes'], ['premiere.css', 'DT EB Garamond']],
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 928, h: 1232, x: 50, y: 50 }),
  blank: () => ({ html: '', title: '', seed: firstSeed(), filter: 'sgc-0-1', bg: { id: 'photo', src: SAMPLE_PH, w: 928, h: 1232, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'O' }),
  render: (c, o) => sgc(c, o),
  fit,
  live: true,   // 꾸미기 · 완료에서도 모션 (main.js 포스터 .play)
  prep: need,
  // 셔플: 제목 자리 · 액자 모양은 그대로, 색감 · 제목 색(자동으로)은 새로, 빛 쪽 · 숨은 main.js가 바꾸는 seed로
  shuffle: c => { c.layout = layoutOf(c); const fr = frmOf(c), p0 = parse(c); let p; do p = Math.floor(Math.random() * PAL.length); while (p === p0); c.filter = `sgc-${p}-${fr}`; },
  looks: LOOKS, lookOf, lookFid, lookThumb, layoutOf, layoutName: LAYOUT_NAME, layouts: ['O', 'A', 'B', 'C'], ploText: true, pats: FRAMES, patOf, patFid, patLabel: '액자', patIcon: 'frame', inkOf, inks: INKS, inkAny: true,
  tone: c => inkOf(c),
};
