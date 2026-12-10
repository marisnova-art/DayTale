// 템플릿 틀: 리본 타이포 (디자인, 12-10 220차). 앤드류 레퍼런스(글이 적힌 리본이 용수철처럼 감긴 키네틱 포스터)의 느낌만.
// 내 글이 리본 앞면을 따라 ' · '로 이어 반복돼요. 리본이 뒤집힌 안쪽 면은 그라데이션. 모양 4 (셔플): 용수철 · 물결 용수철 · 비스듬한 나선 · 깔때기
// 모션 (앤드류 12-10): 위에서 아래로 떨어지는 장력. 4.8초마다 한 바퀴 툭 떨어졌다 살짝 되튕기고, 나머지 절반은 멈춰 글을 읽어요. 아래쪽은 조금 늦게 따라오며 흐느적여요 (약하게)
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요 (리본 = 삼각형 띠, 앞뒤는 gl_FrontFacing, 깊이 버퍼로 겹침). 그린 뒤 카드 캔버스로 복사만
import { rng, esc, soft, htmlOf, dateChip, weekday, dateOn, placeOn, infoPos, signOf, grpSign, dhOf, shape, arOf } from '../../js/formats.js';
import { contrast, isHex } from '../../js/combo.js';

const SAMPLE = { html: '별일 없는 하루였지만 마음이 조금 넓어졌다', seed: 7, pal: 0 };
// 색 조합 20 [이름, 바탕, 띠, 글자, 뒷면 그라데이션 (2~7색)]
export const PAL = [
  ['흑백 스펙트럼', '#ffffff', '#0b0b0b', '#ffffff', ['#0b0b0b', '#d8402a', '#f2a03c', '#f6d36b', '#5a86c8', '#e9a6c6', '#0b0b0b']],
  ['노을 띠', '#f6efe6', '#1b1b1b', '#f6efe6', ['#2a1a3a', '#e0503a', '#f6a04c', '#ffd9a0', '#f6a04c', '#2a1a3a']],
  ['코발트', '#eef2fa', '#1d3ea8', '#ffffff', ['#0d1a5c', '#3a6ee8', '#9ed0ff', '#ffffff', '#3a6ee8', '#0d1a5c']],
  ['빨강 노랑', '#fff8e8', '#d8281e', '#fff8e8', ['#d8281e', '#ff8a1e', '#ffd23a', '#fff3b0', '#ff8a1e', '#d8281e']],
  ['밤 네온', '#0b0c12', '#15161e', '#f2f2f2', ['#1a0b3a', '#7a2cff', '#ff3aa8', '#ffb03a', '#3ae0ff', '#1a0b3a']],
  ['파스텔', '#fbf6f2', '#ffffff', '#2a2a2a', ['#ffd6e0', '#ffe9b8', '#d6f2d8', '#cfe4ff', '#e6d6ff', '#ffd6e0']],
  ['먹과 금', '#f3eee3', '#121212', '#e9cf8a', ['#121212', '#5a4220', '#e9cf8a', '#fff2c8', '#5a4220', '#121212']],
  ['민트 코랄', '#eaf6f1', '#0f3d36', '#eaf6f1', ['#0f3d36', '#2fb59a', '#bff0dc', '#ff9a80', '#e0503a', '#0f3d36']],
  ['라벤더', '#f1edf8', '#2e2160', '#f1edf8', ['#2e2160', '#7a5cd8', '#c8b6ff', '#ffd0ec', '#7a5cd8', '#2e2160']],
  ['홀로그램', '#f4f4f6', '#16161a', '#ffffff', ['#b8f0ff', '#d8c8ff', '#ffd0f0', '#fff4c0', '#c8ffe0', '#b8f0ff']],
  ['오렌지 블루', '#f2ede4', '#ff5a1e', '#ffffff', ['#0a2a6a', '#2a6ae0', '#ffffff', '#ff5a1e', '#0a2a6a']],
  ['초록 숲', '#eef0e2', '#1f3a1a', '#eef0e2', ['#1f3a1a', '#5a8a2a', '#c8e070', '#f6f0b0', '#5a8a2a', '#1f3a1a']],
  ['핑크 레드', '#fff0f2', '#e0284a', '#fff0f2', ['#7a0a22', '#e0284a', '#ff8aa8', '#ffe0e8', '#ff8aa8', '#7a0a22']],
  ['스카이', '#ffffff', '#5aa8ff', '#ffffff', ['#0a3a7a', '#5aa8ff', '#c8e8ff', '#ffffff', '#ffd86a', '#0a3a7a']],
  ['모노', '#e9e9e9', '#ffffff', '#111111', ['#111111', '#555555', '#bbbbbb', '#ffffff', '#777777', '#111111']],
  ['레트로', '#f4e9d2', '#2a4a6a', '#f4e9d2', ['#d8402a', '#f2a03c', '#f4d28a', '#5a9a8a', '#2a4a6a', '#d8402a']],
  ['포도 라임', '#f6f8ea', '#4a1a6a', '#e6ff7a', ['#4a1a6a', '#a04ad8', '#e6ff7a', '#ffffff', '#a04ad8', '#4a1a6a']],
  ['검정 빨강', '#0f0f10', '#e8231e', '#0f0f10', ['#0f0f10', '#5a0a0a', '#e8231e', '#ff9a7a', '#e8231e', '#0f0f10']],
  ['크림 블루', '#f7f1e3', '#f7f1e3', '#1d3e7a', ['#1d3e7a', '#4a7ad8', '#a8c8ff', '#f7f1e3', '#4a7ad8', '#1d3e7a']],
  ['선셋 바다', '#eaf0f6', '#0e2238', '#ffd9a0', ['#0e2238', '#2a5a8a', '#e07a5a', '#ffd9a0', '#e07a5a', '#0e2238']],
];
// 색 칩: 띠 색 + 그라데이션 한 조각
const COMBOS = PAL.map(p => [p[0], `linear-gradient(135deg, ${p[2]} 0 48%, ${p[4][2]} 48% 74%, ${p[4][4] || p[4][1]} 74%)`]);
export const SHAPES = ['용수철', '물결 용수철', '비스듬한 나선', '깔때기'];
export function palOf(c) {
  const p = c?.pal;
  if (Number.isInteger(p) && PAL[p]) return { i: p, bg: PAL[p][1], band: PAL[p][2], ink: PAL[p][3], grad: PAL[p][4] };
  if (isHex(p)) { const band = p.toUpperCase(); return { i: -1, bg: '#ffffff', band, ink: contrast(band, '#ffffff') >= 2.4 ? '#ffffff' : '#111111', grad: PAL[0][4] }; }
  const i = { 7: 0, 21: 4, 35: 6 }[c?.seed] ?? Math.floor(rng(((c?.seed || 1) ^ 0x5bd1e995) >>> 0)() * PAL.length);   // 예시 1 · 2 · 3 = 흑백 스펙트럼 · 밤 네온 · 먹과 금
  return { i, bg: PAL[i][1], band: PAL[i][2], ink: PAL[i][3], grad: PAL[i][4], auto: true };
}
// 모양: 씨앗마다 감긴 수 · 반지름 · 띠 폭 · 기울기가 조금씩 달라요. 예시 씨앗 7 · 21 · 35 = 용수철 · 물결 · 비스듬한
const EXS = { 7: 0, 21: 1, 35: 2 };
export function shapeOf(seed) {
  const r = rng(((seed || 1) * 31 + 7) >>> 0), s = Math.floor(r() * 4);
  return { shape: EXS[seed] ?? s, turns: 4.5 + r() * 3, R: .40 + r() * .06, bw: .048 + r() * .024, tiltX: .07 + r() * .12, slant: (r() - .5) * .5, over: .08 + r() * .14, wav: .12 + r() * .14 };
}
const plainOf = h => { const t = document.createElement('div'); t.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|p|li|h2|h3)>/gi, ' '); return t.textContent.replace(/\s+/g, ' ').trim(); };
const FONT = "'DT Gowun Batang', serif", RH = 80, ROWW = 2048;
const fontOk = () => { try { return document.fonts.check(`400 40px 'DT Gowun Batang'`, '가'); } catch { return true; } };
const hex3 = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

// ── WebGL (모든 카드가 같이 써요) ──
let G = null, GEN = 0;
const VS = `attribute vec3 aP; attribute vec2 aU; attribute float aN; varying vec2 vU; varying float vN; void main(){ gl_Position = vec4(aP, 1.); vU = aU; vN = aN; }`;
const FS = `precision highp float; uniform sampler2D T; uniform vec2 TS; uniform float UW, FL, GLn, GN; uniform vec3 GC[7]; varying vec2 vU; varying float vN;
void main(){
  bool fr = vN > 0.; if (FL > .5) fr = !fr;   // 글은 늘 리본 바깥 면에
  vec3 c;
  if (fr) { float s = mod(vU.x, UW), row = floor(s / ${ROWW}.), x = s - row * ${ROWW}.; c = texture2D(T, vec2(x / TS.x, (row * ${RH}. + clamp(vU.y, .01, .99) * ${RH}.) / TS.y)).rgb; }
  else { float t = fract(vU.x / GLn) * (GN - 1.), id = floor(t), f = smoothstep(0., 1., t - id); c = GC[0];
    for (int i = 0; i < 6; i++) { if (float(i) == id) c = mix(GC[i], GC[i + 1], f); } }
  c *= 1. - clamp((.55 - abs(vN)) * .5, 0., .26);   // 가장자리로 돌아갈수록 살짝 어둡게
  gl_FragColor = vec4(c, 1.);
}`;
function gl() {
  if (G) return G;
  const cv = document.createElement('canvas'), g = cv.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: true, depth: true });
  if (!g) return null;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 아이폰이 WebGL을 끊으면 다음 그리기에서 새로 만들어요
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(o)); return o; };
  const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
  const U = n => g.getUniformLocation(pr, n);
  G = { cv, g, pr, buf: g.createBuffer(), aP: g.getAttribLocation(pr, 'aP'), aU: g.getAttribLocation(pr, 'aU'), aN: g.getAttribLocation(pr, 'aN'),
    T: U('T'), TS: U('TS'), UW: U('UW'), FL: U('FL'), GLn: U('GLn'), GN: U('GN'), GC: U('GC'), tex: new Map(), gen: GEN };
  return G;
}
// 앞면 글 텍스처 (글 + ' · ', 2048 폭 줄로 접어서). 카드 글 · 색이 같으면 다시 안 만들어요
function textTex(text, P) {
  const key = text + '|' + P.band + P.ink + '|' + fontOk(); let o = G.tex.get(key); if (o) return o;
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = RH * .62;
  x.font = `400 ${fs}px ${FONT}`; const unit = text + '    ·    ', uw = Math.max(200, Math.ceil(x.measureText(unit).width)), rows = Math.min(12, Math.ceil(uw / ROWW));
  let h = 1; while (h < rows * RH) h *= 2;
  c.width = ROWW; c.height = h; x.fillStyle = P.band; x.fillRect(0, 0, ROWW, h);
  x.font = `400 ${fs}px ${FONT}`; x.fillStyle = P.ink; x.textBaseline = 'middle';
  for (let r = 0; r < rows; r++) { x.save(); x.beginPath(); x.rect(0, r * RH, ROWW, RH); x.clip(); x.fillText(unit, -r * ROWW, r * RH + RH * .54); x.fillText(unit, -r * ROWW + uw, r * RH + RH * .54); x.restore(); }
  const g = G.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
  g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c);
  g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  o = { t, uw: Math.min(uw, rows * ROWW), h };
  if (G.tex.size > 24) { const k = G.tex.keys().next().value; g.deleteTexture(G.tex.get(k).t); G.tex.delete(k); }
  G.tex.set(key, o); return o;
}

// 떨어지는 장력 (앤드류 12-10 시안 3): 4.8초 한 번, 앞 절반에 떨어지고 되튕김, 뒤 절반은 멈춰요
const CY = 4.8, ease = q => { q = Math.min(1, q / .5); return 1 - Math.exp(-6 * q) * Math.cos(6.5 * q); }, E1 = ease(1);
const SZ = { xs: .72, s: .86, m: 1, l: 1.16, xl: 1.32 };
// 리본 점 만들기 → 삼각형 띠 (x, y, z, u, v, n)
function mesh(W, H, S, t, size) {
  const live = t != null, R = W * S.R, bw = W * S.bw * (SZ[size] || 1), Ht = H * (1 + S.over * 2), th1 = S.turns * Math.PI * 2;
  const cosX = Math.cos(S.tiltX), sinX = Math.sin(S.tiltX), cs = Math.cos(S.slant), sn = Math.sin(S.slant), cam = W * 2.6;
  const lag = f => { if (!live) return [0, 0]; const q = t - f * .2, c = Math.floor(q / CY), pp = ((q % CY) + CY) % CY / CY; return [-(c + ease(pp) / E1) * Math.PI * 2, pp]; };
  const N = Math.min(2400, Math.ceil(th1 * R / 3)), out = new Float32Array((N + 1) * 2 * 6), k = RH / bw;
  let arc = 0, prev = null;
  for (let i = 0; i <= N; i++) {
    const th = th1 * i / N, f = th / th1; let rr = R;
    if (S.shape === 1) rr *= .9 + S.wav * Math.sin(f * Math.PI * 3 + 1);
    if (S.shape === 3) rr *= .45 + .75 * f;
    const [sp, pp] = lag(f), bounce = live ? Math.exp(-7 * pp) * Math.sin(pp * 20) : 0, a = th + sp;
    const sway = live ? W * f * f * (.022 * Math.exp(-5 * pp) * Math.sin(pp * 16 - f * 3) + .006 * Math.sin(t * .9 - f * 4)) : 0;
    const X0 = rr * Math.cos(a) + sway, Z0 = rr * Math.sin(a), Yc = (Math.pow(f, 1.35) * 1.05 - .52) * Ht * (1 + .04 * bounce * f), nz = Math.sin(a);   // 바깥 면이 보이면 +, 안쪽 면이 보이면 −
    for (let e = 0; e < 2; e++) {
      const Y = Yc + (e - .5) * bw; let X = X0, Y2 = Y * cosX - Z0 * sinX; const Z2 = Y * sinX + Z0 * cosX;
      const X3 = X * cs - Y2 * sn; Y2 = X * sn + Y2 * cs; X = X3;
      const p = cam / (cam - Z2), sx = W / 2 + X * p, sy = H / 2 + Y2 * p, o = (i * 2 + e) * 6;
      out[o] = sx / W * 2 - 1; out[o + 1] = 1 - sy / H * 2; out[o + 2] = -Z2 / (W * 2); out[o + 4] = e; out[o + 5] = nz;
      if (e === 0) { if (prev) arc += Math.hypot(sx - prev[0], sy - prev[1]); prev = [sx, sy]; }
    }
    out[i * 12 + 3] = out[i * 12 + 9] = arc;   // 길이 (화면 px) → 아래에서 글 텍스처 px로
  }
  for (let i = 0; i <= N; i++) { const u = (arc - out[i * 12 + 3]) * k + 4000; out[i * 12 + 3] = out[i * 12 + 9] = u; }   // 바깥 면에서 글이 왼→오로 읽히게 길이를 뒤집어요
  return { v: out, n: (N + 1) * 2, glen: 1400 * k * (W / 1000) };
}

// 그리기: el 카드 캔버스에. t = 초 (null = 멈춘 그림)
function paint(el, t = null) {
  const t0 = performance.now(), cv = el.querySelector('.rbc'), c = el._c; if (!cv || !c || !el.clientWidth) return;
  const txt = plainOf(el.querySelector('.rb.body')?.innerHTML || ''), text = txt || plainOf(SAMPLE.html), seed = c.seed || 1;
  const dpr = Math.min(2, window.devicePixelRatio || 1), Wp = Math.round(el.clientWidth * dpr), Hp = Math.round(el.clientHeight * dpr);
  if (!Wp || !Hp) return;
  if (cv.width !== Wp || cv.height !== Hp) { cv.width = Wp; cv.height = Hp; }
  const g0 = gl(); if (!g0) return;
  const { g } = G, P = palOf(c), S = shapeOf(seed), tx = textTex(text, P), M = mesh(Wp, Hp, S, t, c.size);
  if (G.cv.width !== Wp || G.cv.height !== Hp) { G.cv.width = Wp; G.cv.height = Hp; }
  g.viewport(0, 0, Wp, Hp); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
  g.bindBuffer(g.ARRAY_BUFFER, G.buf); g.bufferData(g.ARRAY_BUFFER, M.v, g.DYNAMIC_DRAW);
  g.enableVertexAttribArray(G.aP); g.vertexAttribPointer(G.aP, 3, g.FLOAT, false, 24, 0);
  g.enableVertexAttribArray(G.aU); g.vertexAttribPointer(G.aU, 2, g.FLOAT, false, 24, 12);
  g.enableVertexAttribArray(G.aN); g.vertexAttribPointer(G.aN, 1, g.FLOAT, false, 24, 20);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tx.t); g.uniform1i(G.T, 0); g.uniform2f(G.TS, ROWW, tx.h); g.uniform1f(G.UW, tx.uw); g.uniform1f(G.FL, 0);
  const gc = P.grad.slice(0, 7); while (gc.length < 7) gc.push(gc[gc.length - 1]);
  g.uniform3fv(G.GC, new Float32Array(gc.flatMap(hex3))); g.uniform1f(G.GN, Math.min(7, P.grad.length)); g.uniform1f(G.GLn, M.glen);
  g.drawArrays(g.TRIANGLE_STRIP, 0, M.n);
  const x = cv.getContext('2d'); x.clearRect(0, 0, Wp, Hp); x.drawImage(G.cv, 0, 0);
  el._ms = performance.now() - t0;
}

// 모션: 피드 가운데 카드 · 꾸미기 (.play) 인 카드만. 재생 방식 '한 번' = 그 시간만큼 움직이고 멈춰요
const LIVE = new Set(); let raf = 0, lastT = 0;
const MPD_S = 9.6;
function tick(now) {
  raf = 0; if (!LIVE.size) return;
  if (now - lastT >= 30) {
    lastT = now;
    for (const el of LIVE) {
      if (!el.isConnected) { LIVE.delete(el); continue; }
      const on = !!el.closest(':is(.fi, .tt, .rp).play:not(.intro)') && !el.closest('.intro');
      if (!on) { if (el._t0) { el._t0 = 0; paint(el); } continue; }
      if (!el._t0) el._t0 = now;
      let sec = (now - el._t0) / 1000; if (el.dataset.mp && sec > MPD_S) { if (el._held) continue; sec = MPD_S; el._held = 1; } else el._held = 0;
      paint(el, sec);
    }
  }
  if (LIVE.size) raf = requestAnimationFrame(tick);
}
const watch = el => { LIVE.add(el); if (!raf) raf = requestAnimationFrame(tick); };

function ribbon(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd crbn' + (edit ? ' edit' : '');
  const P = palOf(c), s = el.style;
  s.setProperty('--bg', P.bg); s.setProperty('--ink', P.band);
  const html = soft(htmlOf(c), edit), empty = !plainOf(html);
  const foot = [dateOn(c) ? `${dateChip(c.date).split(' ')[0]} ${weekday(c.date)}` : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).map(esc).join(' · ');
  const sg = signOf(c), fz = { xs: 3.2, s: 3.5, m: 3.7, l: 4.2, xl: 4.6 }[c.size] || 3.7;
  el.dataset.dp = foot ? infoPos(c) : 'none'; el.dataset.seed = c.seed || 1;
  el.classList.toggle('hsg', !!sg);
  shape(el, arOf(c));
  el.innerHTML = `<div class="rb body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''}>${empty && !edit ? '<span class="ph">오늘 있었던 일을 써 보세요.</span>' : html}</div>
    <div class="rbw${empty ? ' smp' : ''}" aria-hidden="true"><canvas class="rbc"></canvas></div>
    <div class="foot" style="font-size:${fz}cqw;justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[dhOf(c)]}"><span>${foot}</span></div>${sg ? `<div class="sgn" data-h="${sg}" style="font-size:${fz}cqw">${esc(c.signTxt)}</div>` : ''}`;
  el.classList.toggle('empty', empty);
  el._c = c;
  return el;
}
function fit(el, c) {
  const W = el.clientWidth; if (!W) return;
  el.style.height = W * (+el.dataset.ar || 1.25) + 'px';
  if (c) el._c = c;
  if (!fontOk()) document.fonts.load(`400 40px 'DT Gowun Batang'`, '가나다라마바사').then(() => paint(el));
  el._t0 = 0; paint(el); watch(el);
}
function place(root) {
  const el = root.closest('.cd.crbn'); if (!el || !el._c) return false;
  if (el.clientWidth) { el.querySelector('.rbw')?.classList.remove('smp'); paint(el); }
  return false;
}

export default {
  id: 'ribbon', name: '리본 타이포', info: '글 · 사진 없음 · 셔플마다 새 리본', paid: true, css: true,
  tools: { photo: false, emo: false, page: false, shuf: true, style: true, font: false, bg: 'combo', dp: true, al: false },
  combos: COMBOS,
  sample: SAMPLE,
  datePos: 'bottom',
  blank: () => ({ html: '', seed: Math.floor(Math.random() * 1e9), size: 'm', align: { h: 'c', v: 'm' }, datePos: 'bottom' }),
  render: (c, o) => { const el = ribbon(c, o); el.dataset.size = c.size || 'm'; return el; },
  fit, margins: () => [90, 90], place,
  tone: c => palOf(c).band,
};
