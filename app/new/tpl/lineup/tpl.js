// 템플릿 틀: 라인업 (포스터, 12-16 249차). 앤드류 레퍼런스(글리치 배경 위 줄마다 박스가 깔린 글 덩어리 포스터)의 느낌만 — 축제 이름 · 출연자 · 날짜별 배치는 쓰지 않아요.
// 바탕 = 내 사진 · 영상 (없으면 기본 네온 만화경 그림, 앤드류 12-16) 에 글리치: 색 번짐(RGB 어긋남) · 가로로 밀린 조각 · 밝은 줄 · 주사선 · 고운 입자.
// 글 = 굵은 고딕(Pretendard 900). 제목은 크게 (줄마다 박스), 내용은 2~3어절씩 덩어리로 나눠 제목 위아래 빈칸을 읽는 순서대로 채워요 (크기 자동). 날짜 = 큰 숫자 박스.
// 색 조합 20 (박스 · 글자 · 제목 박스 · 제목 글자, 강한 색 · 네온). 배치 = 제목 자리 (자동 · 위 · 가운데 · 아래), 셔플해도 그대로. 셔플 = 색 조합 + 덩어리 나눔 · 정렬 · 글리치 모양.
// 모션 A형: 글리치가 몇 초마다 짧게 튀고, 그때 박스 몇 개가 한 프레임씩 어긋났다 돌아와요. c.filter 'lnu-<색 조합>' (영상도 같은 이름의 필터)
import { esc, htmlOf, soft, shape, rng } from '../../js/formats.js';
import { addResolver, srcOf } from '../../js/filters.js';
import { FILM_GLSL } from '../../js/filmgrain.js';

const W0 = 1080;
const SAMPLE_PH = 'tpl/lineup/sample.webp';   // 기본 그림 (앤드류 12-16 네온 만화경 복도, 4:5로 자름 1024×1280)
// 색 조합 20 [이름, 박스, 글자, 제목 박스, 제목 글자]
export const PAL = [
  ['옐로 블랙', '#FFE600', '#0A0A0A', '#FFE600', '#0A0A0A'], ['형광 그린', '#39FF14', '#050505', '#39FF14', '#050505'],
  ['핫 핑크', '#FF1F8F', '#FFFFFF', '#FF1F8F', '#FFFFFF'], ['시안 블랙', '#00E5FF', '#04040A', '#00E5FF', '#04040A'],
  ['오렌지 블랙', '#FF5A00', '#0A0A0A', '#FF5A00', '#0A0A0A'], ['블랙 옐로', '#0A0A0A', '#FFE600', '#0A0A0A', '#FFE600'],
  ['라임 마젠타', '#C8FF00', '#14001A', '#FF00C8', '#FFFFFF'], ['레드 화이트', '#FF1A1A', '#FFFFFF', '#FF1A1A', '#FFFFFF'],
  ['코발트 라임', '#1F3BFF', '#C8FF00', '#1F3BFF', '#C8FF00'], ['화이트 블랙', '#FFFFFF', '#0A0A0A', '#FFFFFF', '#0A0A0A'],
  ['블랙 형광 그린', '#050505', '#39FF14', '#39FF14', '#050505'], ['핑크 옐로', '#FF1F8F', '#FFE600', '#FFE600', '#0A0A0A'],
  ['일렉트릭 퍼플', '#8A2BFF', '#FFFFFF', '#8A2BFF', '#FFFFFF'], ['시안 핑크', '#00E5FF', '#0A0A0A', '#FF1F8F', '#FFFFFF'],
  ['옐로 레드', '#FFE600', '#E00000', '#FFE600', '#E00000'], ['블랙 시안', '#050505', '#00E5FF', '#050505', '#00E5FF'],
  ['오렌지 코발트', '#FF5A00', '#FFFFFF', '#1F3BFF', '#FFFFFF'], ['네온 민트', '#00FFB3', '#050505', '#00FFB3', '#050505'],
  ['블랙 핑크', '#050505', '#FF4FB0', '#FF4FB0', '#050505'], ['레몬 블랙', '#F4FF3A', '#0A0A0A', '#0A0A0A', '#F4FF3A']];
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const num = id => +String(id).replace(/\D/g, '') || 0;
const parseId = id => { const m = /^lnu-(\d+)$/.exec(id || ''); return m ? Math.min(PAL.length - 1, +m[1]) : null; };
const EXF = { 7: 0, 21: 2, 35: 1 };   // 예시 7 · 21 · 35 = 옐로 블랙 · 핫 핑크 · 형광 그린
const parse = c => { if (!c?.filter && EXF[c?.seed] != null) return EXF[c.seed]; const p = parseId(c?.filter); return p != null ? p : EXF[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x1e7a5c) >>> 0)() * PAL.length); };
export const lookOf = c => LOOKS[parse(c)];
const lookFid = (c, id) => `lnu-${num(id)}`;
// 배치 = 제목 자리 (O 자동 · A 위 · B 가운데 · C 아래)
export const LAYOUT_NAME = { O: '자동', A: '위', B: '가운데', C: '아래' };
const TY = { A: .22, B: .5, C: .76 };
export const layoutOf = c => (c?.layout in LAYOUT_NAME ? c.layout : 'O');
const EXT = { 7: 'B', 21: 'C', 35: 'A' };
const tyOf = c => { const l = layoutOf(c); if (l !== 'O') return TY[l]; const s = c?.seed || 1; return TY[EXT[s] || 'ABC'[Math.floor(rng((s * 7 + 1) >>> 0)() * 3)]]; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// 씨앗마다 글리치 모양: 조각 줄 수 · 세기 · 튀는 박자
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 151 + 29) >>> 0);
  return { nb: 22 + Math.floor(r() * 40), amp: .6 + r() * .6, ph: r() * 6.28, sp: .85 + r() * .4, rgb: .7 + r() * .6 };
}
// 몇 초마다 짧게 튀어요 (0..1)
const burstOf = (t, S) => t == null ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.1 * S.sp + S.ph)), 18);

// ── WebGL: 사진 꽉 채우기 + 글리치 + 주사선 + 입자. 모든 카드가 캔버스 하나를 같이 써요 ──
const VS = 'attribute vec2 a; varying vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
const FS = `precision highp float;
varying vec2 v;
uniform vec2 u_res, u_mres, u_cam; uniform float u_time, u_burst, u_nb, u_amp, u_rgb, u_seed, u_step;
uniform sampler2D u_media;
${FILM_GLSL}
float h1(float n){ return fract(sin(n * 91.345 + u_seed * 17.17) * 47453.5453); }
vec2 coverIn(vec2 p){
  float ar = u_res.x / u_res.y, mr = u_mres.x / u_mres.y; vec2 s = ar > mr ? vec2(1., mr / ar) : vec2(ar / mr, 1.);
  vec2 q = (p - .5) * s, lim = .5 - .5 * s; q += .5 + clamp(u_cam * lim, -lim, lim); return vec2(q.x, 1. - q.y);
}
vec3 at(vec2 p){ return texture2D(u_media, coverIn(vec2(fract(p.x), clamp(p.y, 0., 1.)))).rgb; }
void main(){
  vec2 p = vec2(v.x, 1. - v.y);   // 위 → 아래 0..1
  float B = u_burst;
  // 가로로 밀린 조각: 늘 몇 줄 + 튈 때 더 많이 · 더 멀리
  float row = floor(p.y * u_nb), st = u_step, k = h1(row + st * 13.1), k2 = h1(row * 3.7 + st * 7.3);
  float on = step(1. - (.16 + .5 * B), k);
  p.x += on * (k2 - .5) * u_amp * (.05 + .3 * B);
  // 굵은 띠 하나가 크게 밀려요 (튈 때)
  float br = floor(p.y * 7.), kb = h1(br * 9.1 + st * 3.3); p.x += step(.82, kb) * B * (h1(br + st) - .5) * .35;
  // 색 번짐 (RGB 어긋남)
  float d = (.004 + .016 * B) * u_rgb;
  vec3 c = vec3(at(p + vec2(d, d * .15)).r, at(p).g, at(p - vec2(d, d * .15)).b);
  // 밝은 줄
  float ln = floor(p.y * 260.), kl = h1(ln * 1.7 + floor(st * .5) * 5.1);
  if (kl > .992 - .012 * B) { float hu = h1(ln + 2.); c += (.25 + .35 * B) * clamp(abs(fract(hu + vec3(0., .33, .67)) * 6. - 3.) - 1., 0., 1.); }
  // 주사선 + 살짝 어둡게 (글이 읽히게)
  c *= .84 + .16 * step(1., mod(gl_FragCoord.y, 3.));
  c *= .88;
  c = filmG(clamp(c, 0., 1.), v * u_res, u_time, .05);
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
    const u = {}; ['u_res', 'u_mres', 'u_cam', 'u_time', 'u_burst', 'u_nb', 'u_amp', 'u_rgb', 'u_seed', 'u_step', 'u_media'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(u.u_media, 0);
    G = { cv, gl, u, tex: new Map(), vt: null };
  } catch (e) { console.warn('lineup gl', e); G = false; }
  return G;
}
const mkTex = gl => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
function upload(t, src) { const { gl } = G; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
function texOf(key, src) {
  let o = G.tex.get(key); if (o) return o;
  o = { t: mkTex(G.gl), w: src.naturalWidth || src.width, h: src.naturalHeight || src.height }; upload(o.t, src);
  if (G.tex.size > 12) { const k = G.tex.keys().next().value; G.gl.deleteTexture(G.tex.get(k).t); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}
// 장면 → 공용 캔버스. t = 초 (null = 멈춤: 조각 몇 줄만 밀린 고정 그림)
function scene(w, h, tx, S, t, seed, cam = [0, 0]) {
  const { cv, gl, u } = G;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h);
  const f = (k, x) => gl.uniform1f(u[k], x), B = burstOf(t, S);
  gl.uniform2f(u.u_res, w, h); gl.uniform2f(u.u_mres, tx.w, tx.h); gl.uniform2f(u.u_cam, cam[0], cam[1]);
  f('u_time', (t || 0) + (seed % 97)); f('u_burst', B); f('u_nb', S.nb); f('u_amp', S.amp); f('u_rgb', S.rgb); f('u_seed', (seed % 997) / 97);
  f('u_step', t == null ? 0 : B > .15 ? Math.floor(t * 12) : Math.floor(t * .7));   // 튈 때는 빠르게, 평소엔 아주 가끔 조각이 바뀌어요
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
// 영상: 같은 글리치 ('lnu-<색 조합>', 색 조합은 글 박스만 바꿔요)
const VF = new Map();
addResolver(id => {
  const q = parseId(id); if (q == null) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: PAL[q][0], run: src => {
    if (!gpu()) return src;
    G.vt ||= { t: mkTex(G.gl) }; upload(G.vt.t, src); G.vt.w = src.width; G.vt.h = src.height;
    return scene(src.width, src.height, G.vt, shapeOf(7), performance.now() / 1000 % 1000, 7);
  } });
  return VF.get(id);
});

// ── 그림 불러오기 ──
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => (c?.bg?.id === 'photo' || c?.bg?.vd) ? srcOf(c.bg) : '';
const camOf = c => { const b = c?.bg; return b?.id === 'photo' && !b.vd ? [((b.x ?? 50) - 50) / 50, ((b.y ?? 50) - 50) / 50] : [0, 0]; };

// ── 글자 ──
const FN = "'Pretendard Variable', Pretendard, sans-serif";
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<\/(div|p)>/gi, ' '); return d.textContent.replace(/\s+/g, ' ').trim(); };
const titleOf = c => (c?.title ?? '').replace(/\s+/g, ' ').trim();
const typing = el => !!el.closest('.wr.typ');
function txt(el) { const c = el._c, t = el.querySelector('.mt'), bd = el.querySelector('.mb'); return { text: !typing(el), title: t ? t.textContent.replace(/\s+/g, ' ').trim() : titleOf(c), body: bd ? plain(bd.innerHTML) : plain(htmlOf(c)) }; }
const dateOf = c => { const d = c?.date || new Date().toISOString().slice(0, 10), [, m, dd] = d.split('-'); return `${+m}.${+dd}`; };
// 내용 → 덩어리 (덩어리 = 1~3줄, 줄 = 2~3어절, 긴 어절은 1~2개). 혼자 남는 짧은 어절은 앞 줄에 붙여요
function chunks(body, r) {
  const w = body.split(' ').filter(Boolean), out = []; let i = 0;
  while (i < w.length) { const nl = 1 + Math.floor(r() * 3), L = []; for (let k = 0; k < nl && i < w.length; k++) { const nw = w[i].length > 4 ? 1 + (r() < .5) : 2 + (r() < .35); L.push(w.slice(i, i + nw).join(' ')); i += nw; } out.push(L); }
  const last = out[out.length - 1];
  if (out.length > 1 && last.length === 1 && last[0].length <= 2) { out.pop(); const pv = out[out.length - 1]; pv[pv.length - 1] += ' ' + last[0]; }
  return out;
}
const LCACHE = new Map();
// 배치 (캔버스 px): 제목 띠 + 남은 위 · 아래 칸을 덩어리로 채워요. 모든 덩어리 같은 크기 f (날짜만 1.9배)
function layout(x, W, H, o, c) {
  const seed = c.seed || 1, key = JSON.stringify([W, H, o.title, o.body, seed, tyOf(c), dateOf(c)]); if (LCACHE.has(key)) return LCACHE.get(key);
  const r = rng((seed * 7 + 3) >>> 0), m = W * .05, mf = f => { x.font = `900 ${f}px ${FN}`; };
  const meas = (L, f) => { mf(f); return { w: Math.max(...L.map(s => x.measureText(s).width)) + f * .3, h: L.length * f * 1.02 }; };
  // 제목: 한 줄 (넘치면 줄이고, 그래도 넘치면 두 줄)
  let TL = o.title ? [o.title] : [], tfs = W * .2;
  if (TL.length) {
    const wid = (L, f) => { mf(f); return Math.max(...L.map(s => x.measureText(s).width)); };
    while (wid(TL, tfs) > W - 2 * m && tfs > W * .1) tfs *= .95;
    const tw = o.title.split(' ');
    if (wid(TL, tfs) > W - 2 * m && tw.length > 1) { const h = Math.ceil(tw.length / 2); TL = [tw.slice(0, h).join(' '), tw.slice(h).join(' ')]; tfs = W * .2; }
    while (wid(TL, tfs) > W - 2 * m && tfs > W * .04) tfs *= .95;
  }
  const th = TL.length * tfs * 1.02, ty = TL.length ? H * tyOf(c) - th / 2 : H / 2;
  const ch = o.body ? chunks(o.body, r) : [];
  ch.splice(Math.floor(r() * Math.min(3, ch.length + 1)), 0, { date: 1, L: [dateOf(c)] });
  const zones = TL.length ? [[m, ty - m * .6], [ty + th + m * .6, H - m]].filter(z => z[1] - z[0] > H * .06) : [[m, H - m]];
  const rowsOf = f => { const rows = []; let row = [], rw = 0;
    for (const cc of ch) { const L = cc.L || cc, ff = cc.date ? f * 1.9 : f, mm = meas(L, ff); if (mm.w > W - 2 * m) return null; if (rw + mm.w > W - 2 * m && row.length) { rows.push(row); row = []; rw = 0; } row.push({ L, ff, w: mm.w, h: mm.h, date: cc.date }); rw += mm.w + f * .5; }
    if (row.length) rows.push(row); return rows; };
  const fill = f => { const rows = rowsOf(f); if (!rows) return null; const out = zones.map(() => []); let zi = 0, used = 0;
    for (const R of rows) { const rh = Math.max(...R.map(q => q.h)) + f * .4;
      while (zi < zones.length && used + rh > zones[zi][1] - zones[zi][0] + f * .4) { zi++; used = 0; }
      if (zi >= zones.length) return null; out[zi].push(R); used += rh; }
    return out; };
  let lo = W * .02, hi = W * .1, best = null;
  for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2, z = fill(mid); if (z) { best = [mid, z]; lo = mid; } else hi = mid; }
  const place = [];
  if (best) {
    const [f, Z] = best;
    Z.forEach((rows, zi) => { if (!rows.length) return; const z = zones[zi], hs = rows.map(R => Math.max(...R.map(q => q.h)));
      const free = z[1] - z[0] - hs.reduce((a, b) => a + b, 0), gap = rows.length > 1 ? Math.min(free / (rows.length - 1), f * 1.6) : 0;
      let Y = z[0] + (rows.length > 1 ? Math.max(0, (free - gap * (rows.length - 1)) / 2) : (zi === 0 && zones.length > 1 ? free : free / 2));
      rows.forEach((R, ri) => { const rh = hs[ri], rw = R.reduce((a, q) => a + q.w, 0) + f * .5 * (R.length - 1), mode = r() < .45 ? 'j' : r() < .5 ? 'l' : 'r';
        let X = mode === 'r' ? W - m - rw : m; const g = mode === 'j' && R.length > 1 ? (W - 2 * m - rw + f * .5 * (R.length - 1)) / (R.length - 1) : f * .5;
        R.forEach(q => { place.push({ L: q.L, X: X + q.ff * .15, Y: Y + (r() < .5 ? 0 : rh - q.h), fs: q.ff, date: q.date }); X += q.w + g; }); Y += rh + gap; });
    });
  }
  const out = { TL, tfs, ty, place };
  if (LCACHE.size > 40) LCACHE.delete(LCACHE.keys().next().value);
  LCACHE.set(key, out); return out;
}
// 줄마다 박스 (al: 'l' 왼쪽 기준 X · 'c' 가운데 기준 X)
function block(x, L, X, Y, fs, al, box, ink, pad, jit) {
  x.font = `900 ${fs}px ${FN}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; const lh = fs * 1.02;
  L.forEach((s, i) => { const w = x.measureText(s).width, lx = al === 'c' ? X - w / 2 : X, by = Y + i * lh + fs * .86;
    x.fillStyle = box; x.fillRect(lx - fs * pad + jit, by - fs * .84, w + fs * pad * 2, fs * 1.0); x.fillStyle = ink; x.fillText(s, lx + jit, by); });
}
// 글 레이어 (투명 캔버스). t = 초 (튈 때 박스 몇 개가 어긋나요)
function paintText(cv, c, el, t = null) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d'), o = txt(el);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
  if (!o.text || (!o.title && !o.body)) return;
  const Lo = layout(x, W, H, o, c), P = PAL[parse(c)], S = shapeOf(c.seed || 1), B = burstOf(t, S), rj = rng(((c.seed || 1) + (t == null ? 0 : Math.floor(t * 12))) >>> 0);
  Lo.place.forEach(q => block(x, q.L, q.X, q.Y, q.fs, 'l', q.date ? P[3] : P[1], q.date ? P[4] : P[2], .12, B > .3 && rj() < .25 ? (rj() - .5) * W * .03 : 0));
  if (Lo.TL.length) block(x, Lo.TL, W / 2, Lo.ty, Lo.tfs, 'c', P[3], P[4], .06, B > .5 ? (rj() - .5) * W * .02 : 0);
  el._tb = B > .3 ? Math.floor((t || 0) * 12) : -1;
}

// ── 카드 ──
const live = el => !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
function paintScene(el, t = null) {
  const c = el._c, cv = el.querySelector('.acv'); if (!cv || !gpu()) return;
  const s = photoSrc(c) || SAMPLE_PH, im = load(s), src = im.ok ? im.img : null; if (!src) { im.p.then(() => im.ok && paintScene(el, t)); return; }
  const k = t == null ? 1 : Math.min(1, 600 / cv.width), w = Math.round(cv.width * k), h = Math.round(cv.height * k);   // 움직일 땐 폭 600까지만
  const out = scene(w, h, texOf(s, src), shapeOf(c.seed || 1), t, c.seed || 1, camOf(c));
  cv.getContext('2d').drawImage(out, 0, 0, cv.width, cv.height);
  return out;
}
function lnu(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd clnu' + (edit ? ' edit' : '');
  shape(el, 1.25); el._c = c;
  const b = c.bg, html = soft(htmlOf(c), edit);
  el.innerHTML = `<canvas class="acv" width="540" height="675"></canvas>
    ${b?.vd ? `<div class="avb" data-ar="1.25"><canvas class="bgv"></canvas></div>` : ''}<canvas class="atx" width="540" height="675"></canvas>
    ${edit ? `<div class="mf mt body" data-f="title" contenteditable="true" spellcheck="false" autocapitalize="off" enterkeyhint="done" data-ph="제목">${esc(c.title ?? '')}</div>
    <div class="mf mb body" contenteditable="true" spellcheck="false" data-ph="오늘 있었던 일을 짧게 이어서 써 보세요">${html}</div>` : ''}`;
  if (edit) el.querySelector('.mt').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  return el;
}
const key = el => { const c = el._c, o = txt(el), cv = el.querySelector('.acv'); return JSON.stringify([cv.width, o.text && o.title, o.text && o.body, o.text, c.filter, c.seed, layoutOf(c), c.date, photoSrc(c), c.bg?.x, c.bg?.y]); };
const fontsOk = () => !document.fonts || document.fonts.check(`900 40px 'Pretendard Variable'`, '가A');
async function need(c, el) {
  const s = photoSrc(c) || SAMPLE_PH, o = el ? txt(el) : { title: titleOf(c), body: plain(htmlOf(c)) };
  await Promise.all([load(s).p, document.fonts?.load(`900 40px 'Pretendard Variable'`, (o.title || '') + (o.body || '') + '가A1').catch(() => {})]);
}
// 쓰는 동안 글 칸 자리 = 그려질 자리
function place(el) {
  const c = el._c, ty = tyOf(c), t = el.querySelector('.mt'), b = el.querySelector('.mb'); if (!t) return;
  t.style.top = (ty * 100 - 7) + '%';
  if (ty < .5) { b.style.top = (ty * 100 + 9) + '%'; b.style.height = (92 - ty * 100 - 9) + '%'; } else { b.style.top = '6%'; b.style.height = (ty * 100 - 15) + '%'; }
}
function fit(el, c0) {
  if (c0) el._c = c0;
  const Wd = el.clientWidth; if (!Wd) return;
  el.style.height = Wd * 1.25 + 'px';
  const c = el._c, cv = el.querySelector('.acv'), tv = el.querySelector('.atx'); if (!cv) return;
  place(el);
  const want = Math.min(W0, Math.round(Wd * Math.min(2, devicePixelRatio || 1)));
  if (Math.abs(cv.width - want) / want > .12) { cv.width = tv.width = want; cv.height = tv.height = Math.round(want * 1.25); el._k = null; }
  const k = key(el);
  const go = () => { el._k = key(el); paintScene(el); paintText(tv, el._c, el); };
  if (k !== el._k) { el._k = k; const s = photoSrc(c) || SAMPLE_PH; go(); if (!(load(s).ok && fontsOk())) need(c, el).then(() => { LCACHE.clear(); go(); }); }
  watch(el);
}
// 모션: 피드 가운데 카드 · 꾸미기 (.play)만. 장면 20번/초, 글은 튈 때만 다시
const LIVE = new Set(); let raf = 0, lastS = 0;
const MPD_S = 8;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastS >= 50) { lastS = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      const tv = el.querySelector('.atx');
      if (!live(el)) { if (el._t0) { el._t0 = 0; paintScene(el); if (el._tb !== -1) paintText(tv, el._c, el); } continue; }
      if (!el._t0) el._t0 = now;
      let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
      const vid = el.querySelector('.avb canvas.bgv')?.style.opacity === '1';   // 영상이 재생 중이면 영상 칸이 그려요
      if (!vid) paintScene(el, sec);
      const S = shapeOf(el._c.seed || 1), B = burstOf(sec, S), tb = B > .3 ? Math.floor(sec * 12) : -1;
      if (tb !== el._tb) paintText(tv, el._c, el, sec);
    } }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

// 색 조합 줄 미리보기: 내 사진(없으면 기본 그림) 위에 박스 두 개
const TH = new Map();
export const lookThumb = async (c, id) => {
  const s = photoSrc(c) || SAMPLE_PH, q = num(id), kk = s + '|' + q;
  if (TH.has(kk)) return TH.get(kk);
  const o = await load(s).p; if (!o.ok || !gpu()) return '';
  const out = scene(160, 200, texOf(s, o.img), shapeOf(7), null, 7);
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; const x = cv.getContext('2d'); x.drawImage(out, 0, -15, 120, 150);
  const P = PAL[q]; x.fillStyle = P[3]; x.fillRect(14, 40, 92, 26); x.fillStyle = P[1]; x.fillRect(14, 72, 60, 14); x.fillRect(14, 90, 44, 14);
  x.fillStyle = P[4]; x.fillRect(22, 49, 76, 8); x.fillStyle = P[2]; x.fillRect(19, 77, 50, 4); x.fillRect(19, 95, 34, 4);
  const u = cv.toDataURL('image/jpeg', .82); TH.set(kk, u); return u;
};

const SAMPLE = { html: '아침 커피 한 잔 그리고 늦은 점심 산책 오후 세 시 회의 퇴근길 노을 밤에는 좋아하는 노래 두 곡', title: '오늘의 라인업', seed: 7, bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1280, x: 50, y: 50 } };
const firstSeed = () => Math.floor(Math.random() * 1e9);

export const _bench = (el, n = 20) => { const a = performance.now(); for (let i = 1; i <= n; i++) { paintScene(el, i * .05); paintText(el.querySelector('.atx'), el._c, el, i * .05); } return (performance.now() - a) / n; };
export default {
  id: 'lineup', name: '라인업', info: '글리치 배경 위에 줄마다 박스가 깔린 글 덩어리가 꽉 차는 포스터', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, ratio: false, emo: false, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  datePos: 'none',
  samplePh: SAMPLE_PH, sampleBg: () => ({ id: 'photo', src: SAMPLE_PH, w: 1024, h: 1280, x: 50, y: 50 }),
  blank: () => ({ html: '', title: '', seed: firstSeed(), filter: 'lnu-0', bg: { id: 'photo', src: SAMPLE_PH, w: 1024, h: 1280, x: 50, y: 50 }, datePos: 'none', showDate: false, ratio: '45', layout: 'O' }),
  render: (c, o) => lnu(c, o),
  fit,
  live: true,
  prep: need,
  // 셔플: 제목 자리는 그대로, 색 조합은 새로 (덩어리 나눔 · 정렬 · 글리치 모양은 main.js가 바꾸는 seed로)
  shuffle: c => { c.layout = layoutOf(c); const p0 = parse(c); let p; do p = Math.floor(Math.random() * PAL.length); while (p === p0); c.filter = `lnu-${p}`; },
  looks: LOOKS, lookOf, lookFid, lookThumb, lookLabel: '색 조합', layoutOf, layoutName: LAYOUT_NAME, layouts: ['O', 'A', 'B', 'C'], ploText: true,
  tone: c => PAL[parse(c)][3],
};
