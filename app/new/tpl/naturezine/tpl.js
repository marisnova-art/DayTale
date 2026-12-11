// 템플릿 틀: 네이처 진 (포스터, 12-11 227차). 앤드류 레퍼런스(에디토리얼 네이처 포스터 몽타주)의 느낌만, 식과 코드는 새로 작성:
// 내 사진 · 영상이 화면 가득 + 필름 톤(20) · 그레인 · 헤이즈 · 비네트, 사진이 천천히 흘러가고 숨 쉬듯 줌 (A형)
// 앤드류: 제목 · 내용 · 날짜를 모두 같은 작은 글자로 랜덤 칸에 (내용은 문장마다 한 칸, 읽는 순서 유지, 겹침 없음) · •• 기호도 개수 · 자리 랜덤
// 폰트 = 프리텐다드 (한글 · 영문 한 가족, 영문은 대문자 + 넓은 자간) · 글자 크기 = 배치 칸 작게 · 보통 · 크게 (기본 크게 = 카드 폭 4%)
// 거울 = 하프톤 자리의 점선 칸 (없음 · 상하 · 좌우) · c.filter 'nzn-<톤>-<거울>' (영상도 같은 이름의 필터) · 셔플 = 톤 · 거울 · 글 칸 · 카메라
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const W0 = 1080;
const SAMPLE_PH = 'tpl/naturezine/sample.webp';   // 기본 사진 (앤드류 12-11 MJ 안개 숲길 터널)
// 톤 20 [이름, 채도, 대비, 블랙 리프트, 온도(+따뜻), 틴트(+마젠타), 모노, 헤이즈, 글로우, 비네트]
export const PAL = [
  ['원본', 1, 1, 0, 0, 0, 0, 0, .15, .25], ['네이처 진', .9, 1.04, .06, .03, -.02, 0, .25, .3, .4], ['웜 필름', .95, 1.06, .07, .13, .02, 0, .2, .35, .4], ['쿨 미스트', .8, .96, .1, -.1, 0, 0, .4, .25, .35],
  ['모스 그린', .85, 1.02, .07, -.02, -.09, 0, .25, .25, .45], ['페이디드 세피아', .45, .95, .1, .16, .03, 0, .3, .2, .4], ['모노', 0, 1.08, .05, 0, 0, 1, .2, .25, .45], ['새벽 블루', .85, 1, .08, -.16, .04, 0, .35, .3, .4],
  ['골든 아워', 1.05, 1.05, .04, .18, .04, 0, .25, .45, .35], ['포그', .7, .88, .14, 0, 0, 0, .55, .2, .3], ['라벤더', .85, 1, .08, -.04, .1, 0, .3, .3, .4], ['이끼 숲', .8, 1.08, .05, .02, -.12, 0, .2, .2, .5],
  ['바랜 여름', .75, .92, .12, .08, .04, 0, .35, .3, .3], ['밤 숲', .8, 1.12, .02, -.08, -.03, 0, .1, .35, .55], ['코퍼', .9, 1.06, .06, .2, .07, 0, .2, .35, .45], ['실버 모노', 0, .98, .1, -.02, 0, 1, .35, .2, .35],
  ['피치', .9, 1, .08, .1, .07, 0, .3, .35, .35], ['틸 앤 앰버', 1, 1.06, .05, .04, -.05, 0, .2, .3, .45], ['스노우', .6, .94, .12, -.06, 0, 0, .5, .25, .25], ['노을 숲', 1.05, 1.04, .05, .15, .1, 0, .25, .4, .45]];
export const MIRS = ['거울 없음', '상하 거울', '좌우 거울'];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^nzn-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(2, +m[2])] : null; };
// 예시 7 · 21 · 35 = 네이처 진 · 쿨 미스트 · 골든 아워 (거울 없음)
const EXF = { 7: [1, 0], 21: [3, 0], 35: [8, 0] };
const mirPick = r => { const x = r(); return x < .72 ? 0 : x < .86 ? 1 : 2; };
const parse = c => (!c?.filter && EXF[c?.seed]) || parseId(c?.filter) || EXF[c?.seed] || (r => [1 + Math.floor(r() * (PAL.length - 1)), mirPick(r)])(rng(((c?.seed || 1) ^ 0x2e9a31) >>> 0));
export const lookOf = c => LOOKS[parse(c)[0]];
const lookFid = (c, id) => `nzn-${num(id)}-${parse(c)[1]}`;
const PATS = MIRS.map((n, i) => ({ id: 'm' + i, name: n }));
const patOf = c => PATS[parse(c)[1]];
const patFid = (c, id) => `nzn-${parse(c)[0]}-${num(id)}`;
// 글자 크기 = 배치 칸 (A 작게 · B 보통 · C 크게)
export const LAYOUT_NAME = { A: '글자 작게', B: '글자 보통', C: '글자 크게' };
// 227-3차 점: 네 자리 모두 두 점, 모양 6가지 중 하나 (앤드류 227-3: 원 · 네모 · 세모 · 다이아몬드 · 십자 · 반짝이) (넓이를 원과 비슷하게 맞춰 무게가 같아 보이게, 한 카드 한 모양)
const DOTS = ['원', '네모', '세모', '다이아몬드', '십자', '반짝이'];
function mark(x, k, X, Y, r) {
  const poly = P => { x.moveTo(X + P[0][0], Y + P[0][1]); for (const [u, v] of P.slice(1)) x.lineTo(X + u, Y + v); x.closePath(); };
  x.beginPath();
  if (k === 0) x.arc(X, Y, r, 0, 6.2832);
  else if (k === 1) { const h = r * .886; x.rect(X - h, Y - h, h * 2, h * 2); }
  else if (k === 2) { const a = r * 2.694, hh = a * .866; poly([[0, -hh * 2 / 3], [a / 2, hh / 3], [-a / 2, hh / 3]]); }
  else if (k === 3) { const d = r * 1.253; poly([[0, -d], [d, 0], [0, d], [-d, 0]]); }
  else if (k === 4) { const L = r * 1.35, w = r * .52; x.rect(X - L, Y - w / 2, L * 2, w); x.rect(X - w / 2, Y - L, w, L * 2); }
  else { const L = r * 1.75, w = r * .42; poly([[0, -L], [w, -w], [L, 0], [w, w], [0, L], [-w, w], [-L, 0], [-w, -w]]); }
  x.fill();
}
// 227-4차 효과 › 점 칸: [랜덤] + 6 모양 (card.dot, 셔플해도 그대로)
const DOT_SVG = ['<circle cx="12" cy="12" r="5"/>', '<rect x="7.6" y="7.6" width="8.8" height="8.8"/>', '<path d="M12 5.3 18.7 17H5.3z"/>', '<path d="M12 5.7 18.3 12 12 18.3 5.7 12z"/>', '<path d="M10.6 5.3h2.8v5.3h5.3v2.8h-5.3v5.3h-2.8v-5.3H5.3v-2.8h5.3z"/>', '<path d="M12 3.5 14 10l6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2z"/>'];
const DOT_OPTS = [{ id: 'r', name: '랜덤' }, ...DOTS.map((name, i) => ({ id: String(i), name }))];
const dotOf = c => DOT_OPTS.find(o => o.id === String(Number.isInteger(c.dot) ? c.dot : 'r')) || DOT_OPTS[0];
const dotIcon = id => id === 'r' ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/></svg>' : `<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none">${DOT_SVG[+id]}</svg>`;
const FSK = { A: .026, B: .032, C: .04 };
export const layoutOf = c => (c?.layout in FSK ? c.layout : 'C');
// 씨앗마다: 카메라 (줌 · 위치 · 흐름 · 숨) + 글 칸 배치
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 151 + 29) >>> 0);
  return { zoom: 1.06 + r() * .22, cx: r() - .5, cy: r() - .5, drift: .3 + r() * .5, breath: .2 + r() * .5, sp: .6 + r() * .6, lseed: Math.floor(r() * 1e9) };
}

// ── WebGL: 사진 + 톤 · 헤이즈 · 글로우 · 비네트 · 그레인. 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform vec2 u_res, u_mres, u_cam; uniform float u_time, u_live, u_zoom, u_drift, u_breath, u_mir, u_seed;
uniform float u_sat, u_con, u_lift, u_temp, u_tint, u_mono, u_haze, u_glow, u_vig;
uniform sampler2D u_media;
${FILM_GLSL}
vec2 cover(vec2 p){   // 화면 0..1 → 사진 0..1 (꽉 채우기 + 줌 + 카메라)
  float ar = u_res.x / u_res.y, mr = u_mres.x / u_mres.y; vec2 s = ar > mr ? vec2(1., mr / ar) : vec2(ar / mr, 1.);
  float t = u_time * u_live, z = u_zoom * (1. + u_breath * .035 * (sin(t * .35) * .5 + .5));
  vec2 d = vec2(sin(t * .07 + u_seed), cos(t * .053 + u_seed * 1.7)) * u_drift * .025;
  vec2 q = (p - .5) * s / z, lim = .5 - .5 * s / z;   // 사진 밖으로 나가지 않게 (빈 가장자리 없음)
  vec2 off = u_cam * lim + d;
  q += .5 + clamp(off, -lim, lim);
  return q;
}
vec3 pic(vec2 p){ return texture2D(u_media, cover(p)).rgb; }
void main(){
  vec2 p = v;
  if (u_mir > .5 && u_mir < 1.5 && p.y < .5) p.y = 1. - p.y;   // 상하 거울: 위 절반 = 아래를 뒤집어
  if (u_mir > 1.5 && p.x > .5) p.x = 1. - p.x;                 // 좌우 거울: 오른쪽 = 왼쪽을 뒤집어
  vec3 c = pic(p);
  // 글로우: 밝은 곳만 살짝 번지게 (4방향 · 가볍게)
  vec3 gl = vec3(0.); float R = .012;
  for (int i = 0; i < 4; i++) { float a = float(i) * 1.571 + .785; vec3 s = pic(p + vec2(cos(a), sin(a) * u_res.x / u_res.y) * R); gl += max(s - .6, 0.); }
  c += gl / 4. * u_glow * 1.6;
  // 톤
  float L = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(L), c, u_sat); c = (c - .5) * u_con + .5; c = u_lift + c * (1. - u_lift);
  c.r += u_temp * .22; c.b -= u_temp * .22; c.g -= u_tint * .15; c.rb += u_tint * .05;
  if (u_mono > .5) c = vec3(dot(c, vec3(.2126, .7152, .0722)));
  // 헤이즈: 위쪽 · 밝은 곳에 옅은 안개
  float hz = u_haze * (.25 + .5 * smoothstep(.2, 1., v.y));
  c = mix(c, vec3(.92, .9, .86) * (.7 + .3 * L), hz * .35);
  // 비네트
  vec2 q = v - .5; c *= 1. - u_vig * smoothstep(.35, .85, length(q * vec2(1., 1.1)));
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
    const u = {}; ['u_res', 'u_mres', 'u_cam', 'u_time', 'u_live', 'u_zoom', 'u_drift', 'u_breath', 'u_mir', 'u_seed', 'u_sat', 'u_con', 'u_lift', 'u_temp', 'u_tint', 'u_mono', 'u_haze', 'u_glow', 'u_vig', 'u_media'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.u_media, 0);
    G = { cv, gl, u, tex: new Map(), vt: null };
  } catch (e) { console.warn('naturezine gl', e); G = false; }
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
// 장면 그리기 → 공용 캔버스. tx = {t, w, h}, q = [톤, 거울], S = shapeOf, cam = 사진 위치(사진 칸 x · y), t = 초 (null = 멈춤)
function scene(w, h, tx, q, S, t, seed, cam = [0, 0]) {
  const { cv, gl, u } = G;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const f = (k, x) => gl.uniform1f(u[k], x), P = PAL[q[0]];
  gl.uniform2f(u.u_res, w, h); gl.uniform2f(u.u_mres, tx.w, tx.h); gl.uniform2f(u.u_cam, cam[0], cam[1]);
  f('u_time', (t || 0) * S.sp + (seed % 97)); f('u_live', t == null ? 0 : 1); f('u_zoom', S.zoom); f('u_drift', S.drift); f('u_breath', S.breath); f('u_mir', q[1]); f('u_seed', (seed % 997) / 97);
  ['u_sat', 'u_con', 'u_lift', 'u_temp', 'u_tint', 'u_mono', 'u_haze', 'u_glow', 'u_vig'].forEach((k, i) => f(k, P[i + 1]));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
// 영상: 같은 톤 · 거울 ('nzn-<톤>-<거울>' 이름이면 무엇이든)
const VS0 = shapeOf(7), VF = new Map();
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: PAL[q[0]][0], run: src => { if (!gpu()) return src; G.vt ||= { t: mkTex(G.gl), n: 0 }; upload(G.vt.t, src); G.vt.w = src.width; G.vt.h = src.height; return scene(src.width, src.height, G.vt, q, { ...VS0, zoom: 1, drift: 0, breath: 0 }, performance.now() / 1000 % 1000, 7); } });
  return VF.get(id);
});

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
const camOf = c => { const b = c?.bg; return b?.id === 'photo' ? [((b.x ?? 50) - 50) / 50, -((b.y ?? 50) - 50) / 50] : [0, 0]; };

// ── 글자: 프리텐다드, 영문은 대문자, 넓은 자간, 모두 같은 크기 ──
const FN = "'Pretendard Variable', 'Pretendard', sans-serif";
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? '').replace(/\s+/g, ' ').trim();
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const dateOf = c => { const d = c?.date; if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); const x = new Date(y, m - 1, dd); return `${y}.${String(m).padStart(2, '0')}.${String(dd).padStart(2, '0')} ${DAYS[x.getDay()]}`; };
const typing = el => !!el.closest('.wr.typ');
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)), date: dateOf(c) }; }
// 내용 → 문장마다 한 칸 (한 줄 ~16자, 최대 3줄, 넘으면 다음 칸). 한 낱말이 너무 길면 글자로 끊어요
function split(text, n = 16) {
  const out = [];
  text.split(/(?<=[.!?。…])\s+/).forEach(s => { s = s.trim(); if (!s) return; const L = []; let cur = '';
    for (let w of s.split(' ')) { while (w.length > n) { if (cur) { L.push(cur); cur = ''; } L.push(w.slice(0, n)); w = w.slice(n); } if ((cur + ' ' + w).trim().length > n && cur) { L.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) L.push(cur);
    for (let i = 0; i < L.length; i += 3) out.push(L.slice(i, i + 3)); });
  return out.slice(0, 9);
}
// 글 레이어 (투명 캔버스): 칸 = 3열(왼 · 가운데 · 오른) × 8줄. 상자끼리 겹치지 않게, 내용은 읽는 순서대로
function paintText(cv, c, el) {
  const Wp = cv.width, Hp = cv.height, x = cv.getContext('2d'), o = txt(el), S = shapeOf(c.seed || 1), r = rng(S.lseed >>> 0);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, Wp, Hp);
  const fs = Wp * FSK[layoutOf(c)], ls = fs * .14, lh = fs * 1.45, pad = fs * 1.4;
  x.fillStyle = 'rgba(245,244,238,.95)'; x.textBaseline = 'top'; x.font = `500 ${fs}px ${FN}`;
  x.shadowColor = 'rgba(0,0,0,.28)'; x.shadowBlur = fs * .6;
  const lw = t => { let w = 0; for (const ch of t) w += x.measureText(ch).width + ls; return w - ls; };
  const putLine = (t, X, Y, al) => { const w = lw(t); let px = al === 'l' ? X : al === 'c' ? X - w / 2 : X - w; for (const ch of t) { x.fillText(ch, px, Y); px += x.measureText(ch).width + ls; } };
  const cols = [[.06, 'l'], [.5, 'c'], [.94, 'r']], rows = [.045, .17, .3, .43, .57, .7, .83, .955], half = rows.length / 2;
  const slots = []; rows.forEach((y, ri) => cols.forEach((cc, ci) => slots.push({ ri, ci, x: cc[0], al: cc[1], y })));
  const boxes = [];
  const boxOf = (lines, s) => { const w = Math.max(...lines.map(lw)), h = lines.length * lh, X = s.x * Wp, y = s.y * Hp - (s.ri >= half ? h : 0), x0 = s.al === 'l' ? X : s.al === 'c' ? X - w / 2 : X - w; return [x0, y, x0 + w, y + h]; };
  const fits = b => b[0] >= Wp * .04 && b[2] <= Wp * .96 && b[1] >= Hp * .03 && b[3] <= Hp * .975 && !boxes.some(q => b[0] < q[2] + pad && b[2] > q[0] - pad && b[1] < q[3] + pad && b[3] > q[1] - pad);
  const place = (lines, cand) => { for (const s of cand) { const b = boxOf(lines, s); if (fits(b)) { boxes.push(b); s.u = 1; lines.forEach((ln, i) => putLine(ln, s.x * Wp, b[1] + i * lh, s.al)); return s; } } return null; };
  const sh = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const up = t => t.toUpperCase();
  const rd = Math.max(1.6, Wp * .0058), g = rd * 4.2, shp0 = Math.floor(r() * DOTS.length), shp = Number.isInteger(c.dot) && c.dot >= 0 && c.dot < DOTS.length ? c.dot : shp0;   // 227-4차: 고른 점 모양 (없으면 랜덤)
  const spots = sh([[.5, .032, 0], [.5, .968, 0], [.034, .5, 1], [.966, .5, 1]]);
  spots.forEach(([dx, dy]) => { const X = dx * Wp, Y = dy * Hp, e = g * 1.2; boxes.push([X - e, Y - e, X + e, Y + e]); });
  if (o.text) {
    if (o.title) place(split(up(o.title), 20)[0] || [up(o.title)], sh(slots));
    if (o.date) place([o.date], sh(slots));
    const body = split(up(o.body)); let last = null; const ord = s => s.ri * 3 + s.ci;
    body.forEach((ln, i) => { const L = slots.filter(s => !s.u && (!last || ord(s) > ord(last))); const k = Math.max(2, Math.floor(L.length / (body.length - i))); const s = place(ln, sh(L.slice(0, k)).concat(L.slice(k))); if (s) last = s; });
  }
  // 227-1차 점: 위·아래·왼쪽·오른쪽 가운데 네 자리 모두 (앤드류 227-2: 항상), 한 카드엔 한 모양 (7가지), 글은 점 자리를 피해요
  x.shadowBlur = fs * .3;
  spots.forEach(([dx, dy, side]) => { const X = dx * Wp, Y = dy * Hp; for (const u of [-.5, .5]) mark(x, shp, X + (side ? 0 : u * g), Y + (side ? u * g : 0), rd); });

}

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintScene(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'); if (!cv || !gpu()) return;
  const s = photoSrc(c) || SAMPLE_PH, im = load(s), src = im.ok ? im.img : null; if (!src) { im.p.then(() => im.ok && paintScene(el, t)); return; }
  const k = t == null ? 1 : Math.min(1, 600 / cv.width), w = Math.round(cv.width * k), h = Math.round(cv.height * k);   // 움직일 땐 폭 600까지만 (가볍게)
  const out = scene(w, h, texOf(s, src), parse(c), shapeOf(c.seed || 1), t, c.seed || 1, camOf(c));
  cv.getContext('2d').drawImage(out, 0, 0, cv.width, cv.height);
  return out;
}
function nzn(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd cnzn' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, html = soft(htmlOf(c), edit);
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mt body" data-f="title" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    <div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="오늘 하루를 짧게 써 보세요">${html}</div>` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, o.date, c.filter, c.seed, c.layout, c.dot, photoSrc(c), c.bg?.x, c.bg?.y]); };
const fontsOk = () => !document.fonts || document.fonts.check(`500 40px 'Pretendard Variable'`, 'A가');
async function need(c) {
  const s = photoSrc(c) || SAMPLE_PH;
  await Promise.all([load(s).p, document.fonts?.load(`500 40px 'Pretendard Variable'`, 'A가').catch(() => {})]);
}
function fit(el, c0) {
  if (c0) el._c = c0;
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  const want = Math.min(W0, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .12) { cv.width = tv.width = want; cv.height = tv.height = Math.round(want * 1.25); el._k = null; }
  const k = key(el);
  const go = () => { el._k = key(el); paintScene(el); paintText(tv, el._c, el); };
  if (k !== el._k) { const s = photoSrc(c) || SAMPLE_PH; if (load(s).ok && fontsOk()) go(); else need(c).then(go); }
  watch(el);
}
// 모션: 피드 가운데 카드 · 꾸미기 (.play)만. 장면 20번/초 (가볍게: 움직일 땐 폭 720까지만)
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

// 톤 · 거울 줄 미리보기: 내 사진(없으면 기본 사진)으로 (작은 정사각형)
const TH = new Map();
export const lookThumb = (c, id) => thumbQ(c, [num(id), parse(c)[1]]);
export const patThumb = (c, id) => thumbQ(c, [parse(c)[0], num(id)]);
async function thumbQ(c, q) {
  const s = photoSrc(c) || SAMPLE_PH, kk = s + '|' + q.join('-');
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p; if (!o.ok || !gpu()) return '';
  const out = scene(160, 160, texOf(s, o.img), q, { ...shapeOf(7), zoom: 1.02 }, null, 7);
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.getContext('2d').drawImage(out, 0, 0, 120, 120);
  const u = cv.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
}

const SAMPLE = { html: '안개 낀 숲길을 천천히 걸었다. 나무 사이로 빛이 번졌다. 오늘은 조용히 시작해도 괜찮다.', title: '빛이 스미는 숲', seed: 7, bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 } };
const firstSeed = () => Math.floor(Math.random() * 1e9);

export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 1; i <= n; i++) paintScene(el, i * .05); return (performance.now() - a) / n; };   // 속도 측정용
export default {
  id: 'naturezine', name: '네이처 진', info: '내 사진 · 영상 + 필름 톤 · 작은 글이 여백에 흩어지는 자연 잡지', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  fonts: [],
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }),
  blank: () => ({ html: '', title: '', seed: firstSeed(), filter: 'nzn-1-0', bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1024, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'C' }),
  render: (c, o) => nzn(c, o),
  fit,
  live: true,   // 꾸미기 · 완료에서도 모션 (main.js 포스터 .play)
  prep: need,
  // 셔플: 글자 크기(배치)는 그대로, 톤 · 거울은 새로 (글 칸 · 카메라는 main.js가 바꾸는 seed로)
  shuffle: c => { c.layout = layoutOf(c); const [p0] = parse(c); let p; do p = 1 + Math.floor(Math.random() * (PAL.length - 1)); while (p === p0); c.filter = `nzn-${p}-${mirPick(Math.random)}`; },
  looks: LOOKS, lookOf, lookFid, lookThumb, layoutOf, layoutName: LAYOUT_NAME, layouts: ['A', 'B', 'C'], inkOf: () => '#f5f4ee',
  ploText: true,
  dots: DOT_OPTS, dotOf, dotIcon, dotLabel: '점', dotIc: 'dot2',
  pats: PATS, patOf, patFid, patThumb, patLabel: '거울', patIcon: 'layers',
  tone: () => '#f5f4ee',
};
