// 템플릿 틀: 패턴 아스키 (이펙트, 12-09 179차). 앤드류 레퍼런스 = 사진 밝기를 칸마다 재서 선 무늬로 다시 그리는 셰이더
// 내 사진 · 영상을 작은 칸으로 나눠 밝기에 따라 무늬를 5단계로 촘촘하게 (밝으면 비고, 어두우면 빽빽). 아스키 아트 같은 분위기
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 5 · 속도 4 · 패턴 20. 사진이 없으면 색 조합 그라데이션 위 무늬만. 비율 1:1 · 4:5 · 9:16
// 값: c.filter = 'pat-<색>-<섞기>-<패턴>-<칸>' (영상은 같은 이름의 필터로 장면마다, video.js) · c.gsp = 속도 · 셔플 = 색 · 패턴 · 칸 크기
// 그리기: WebGL 캔버스 하나를 모든 카드가 같이 써요 (카드마다 사진 텍스처는 한 번만 올려 두고, 장면마다 그리기 + 카드 캔버스로 복사만)
// 픽셀 느낌 줄이기 (앤드류: 픽셀 룩 싫어함): 무늬 고르기만 칸 단위, 바탕 사진색은 픽셀마다 부드럽게
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/pattern/sample.webp';   // 기본 샘플 (12-09 앤드류가 보낸 꽃 · 바다 사진)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .55], ['mid', '보통', 1.1], ['fast', '빠르게', 2.2]];   // 밝기 물결이 지나가는 빠르기 (rad/s)
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1.1;

// 색 조합 20 [이름, 바탕(종이), 선, 곁들임]
export const PAL = [['먹 · 종이', '#f2ede4', '#1b1b1b', '#b9b2a6'], ['잉크 블루', '#eef1f6', '#1f3a8a', '#9fb3d9'], ['레드 · 크림', '#f6ecdc', '#d1342f', '#e8b9a0'], ['포레스트', '#e9eee4', '#1f4a33', '#a7c0a1'], ['네이비 · 골드', '#14213d', '#f2c14e', '#3d5a80'],
  ['차콜 · 민트', '#1e2124', '#7ff0c8', '#3a4a48'], ['블랙 · 화이트', '#0e0e0e', '#f4f4f4', '#555555'], ['코발트 · 오렌지', '#1f4bff', '#ff8f2a', '#7f9bff'], ['핑크 · 버건디', '#ffd9df', '#8c1236', '#f59bb0'], ['라일락 · 인디고', '#e7defa', '#3a2bd9', '#b8a7f0'],
  ['선셋', '#ffe3c4', '#d9480f', '#ff9f68'], ['올리브 · 크림', '#f4efd8', '#5b5b1f', '#c9c28a'], ['세피아', '#efe2c8', '#5a3e24', '#c9a77c'], ['레몬 · 블랙', '#fff4a3', '#161616', '#e0cf55'], ['스카이 · 네이비', '#d9ecff', '#14365c', '#8fbde6'],
  ['테라코타', '#f3e0d3', '#b5532f', '#dca689'], ['보라 · 라임', '#2b1640', '#c6ff3a', '#6a3d8f'], ['딥 그린 · 피치', '#0f3d2e', '#ffb38a', '#2e6b52'], ['그레이 · 레드', '#d9d9d6', '#e8173a', '#9a9a96'], ['밤 · 시안', '#0b1026', '#22e4ff', '#26306b']];
// 섞는 방식 5 [id, 이름]: 사진 위 선 · 두 색 · 빛 선(어두운 바탕에 사진색 선) · 세 색(밝기별 바탕) · 바랜 사진
export const MIX = [['photo', '사진'], ['duo', '두 색'], ['lite', '빛 선'], ['tri', '세 색'], ['fade', '바랜 사진']];
// 패턴 20 (무늬 이름은 우리 말로)
export const PATS = ['꺾은 선', '물결 호', '동심원', '사각 링', '격자', '육각 링', '마름모', '빗금', '별빛', '물결', '미로', '플러스', '팔각', '비늘', '별 링', '삼각', '보석', '과녁', '지그재그', '꽃잎'];
const CELLS = [84, 68, 54];   // 칸 크기 = 가로 칸 수 (촘촘 · 보통 · 굵게)
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m[1] }));
const PATL = PATS.map((n, i) => ({ id: 'n' + i, name: n }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 사진 · 바랜 사진 · 빛 선, 색 · 무늬도 서로 다르게
const EXF = { 7: [0, 0, 1, 1], 21: [12, 4, 2, 1], 35: [19, 2, 9, 0] }, EXT = { 7: '바다가 보이는 자리', 21: '오래 남을 오후', 35: '밤의 파도' };
const fid = (p, m, n, s) => `pat-${p}-${m}-${n}-${s}`;
const parseId = id => { const m = /^pat-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(PATS.length - 1, +m[3]), Math.min(CELLS.length - 1, +m[4])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, (c?.seed | 0) % PATS.length, 1];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
export const patOf = c => PATL[parse(c)[2]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = parse(c); q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = parse(c); q[1] = num(id); return fid(...q); };
const patFid = (c, id) => { const q = parse(c); q[2] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D T; uniform vec2 R; uniform float N, TM, AMP, LO, HI, NP; uniform int P, M; uniform vec3 BG, INK, ACC;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 blob(vec2 u){float t=TM*.35;float g=.5+.26*sin(u.x*3.1+t)*cos(u.y*2.3-t*.8)+.2*sin((u.x+u.y)*4.2-t*1.3)+.12*cos(u.x*7.-u.y*5.+t*.6);return vec3(clamp(g,0.,1.));}   // 185차: 사진이 없으면 천천히 움직이는 빛 덩어리
vec3 tx(vec2 u){if(NP<.5)return texture2D(T,u).rgb;float g=blob(u).r;return g<.5?mix(INK,ACC,g*2.):mix(ACC,BG,g*2.-1.);}   // 사진 없이: 색 조합으로 물든 빛 덩어리
void main(){
  float asp=R.y/R.x; vec2 cellUv=vec2(vUv.x*N, vUv.y*N*asp); vec2 id=floor(cellUv); vec2 gv=fract(cellUv)-.5;
  vec2 cuv=clamp(vec2((id.x+.5)/N,(id.y+.5)/(N*asp)),0.,1.);
  vec3 pc=tx(cuv), pxc=tx(vUv);
  float luminance=clamp((lum(pc)-LO)/max(.05,HI-LO),0.,1.);   // 사진마다 밝기 범위를 펴요 (밝은 사진도 무늬가 고르게)
  if(M==2) luminance=1.-luminance;
  luminance+=AMP*sin(dot(cuv,vec2(.8,1.3))*7.-TM)*.09;   // 모션: 밝기 물결이 천천히 지나가요
  float pxs=N/R.x; float aa=pxs*1.2; float w=max(.045,pxs*.55);
  int uPatternType=P;
  float d1=1.,d2=1.,d3=1.,d4=1.,d5=1.;
      float nv = fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
      vec2 gvFlip = gv;
      if (nv > 0.5) gvFlip.x = -gvFlip.x;
  
      if (uPatternType == 0) {
        d1=abs(abs(gv.x)+abs(gv.y)-0.2);d2=abs(gvFlip.x-gvFlip.y);
        d3=min(abs(gvFlip.x-gvFlip.y-0.35),abs(gvFlip.x-gvFlip.y+0.35));
        d4=min(d2,d3);d5=min(abs(gv.x-gv.y),abs(gv.x+gv.y));
      } else if (uPatternType == 1) {
        float a1=abs(length(gvFlip-vec2(.5,.5))-.5),a2=abs(length(gvFlip-vec2(-.5,-.5))-.5);
        float a3=abs(length(gvFlip-vec2(.5,-.5))-.5),a4=abs(length(gvFlip-vec2(-.5,.5))-.5);
        d1=abs(length(gv)-.1);d2=a1;d3=min(a1,a2);d4=min(min(a1,a2),min(a3,a4));d5=min(d4,abs(length(gv)-.15));
      } else if (uPatternType == 2) {
        float l=length(gv);d1=abs(l-.1);d2=abs(l-.25);d3=min(abs(l-.15),abs(l-.35));
        d4=min(d3,abs(l-.05));d5=min(min(abs(l-.1),abs(l-.25)),abs(l-.4));
      } else if (uPatternType == 3) {
        float bx=max(abs(gv.x),abs(gv.y));d1=abs(bx-.1);d2=abs(bx-.3);
        d3=min(abs(bx-.2),abs(bx-.4));d4=min(d3,abs(bx-.1));d5=min(min(abs(bx-.1),abs(bx-.25)),abs(bx-.4));
      } else if (uPatternType == 4) {
        d1=abs(gv.x);d2=min(abs(gv.x),abs(gv.y));
        float hsh=min(abs(abs(gv.x)-.25),abs(abs(gv.y)-.25));d3=hsh;d4=min(d2,hsh);
        float outer=min(abs(abs(gv.x)-.45),abs(abs(gv.y)-.45));d5=min(d4,outer);
      } else if (uPatternType == 5) {
        vec2 hq=abs(gv);float hex=max(hq.x*.5+hq.y*.866025,hq.x);
        d1=abs(hex-.1);d2=abs(hex-.25);d3=min(abs(hex-.15),abs(hex-.35));
        d4=min(d3,abs(hex-.05));d5=min(min(abs(hex-.1),abs(hex-.25)),abs(hex-.4));
      } else if (uPatternType == 6) {
        float rh=abs(gv.x)+abs(gv.y);d1=abs(rh-.1);d2=abs(rh-.25);
        d3=min(abs(rh-.15),abs(rh-.35));d4=min(d3,abs(rh-.05));d5=min(min(abs(rh-.1),abs(rh-.25)),abs(rh-.4));
      } else if (uPatternType == 7) {
        float diag1=abs(gv.x-gv.y),diag2=abs(gv.x+gv.y);
        float off1=abs(gv.x-gv.y-.5),off2=abs(gv.x+gv.y-.5);
        d1=diag1;d2=min(diag1,diag2);d3=min(d2,off1);d4=min(d3,off2);d5=min(d4,min(abs(gv.x),abs(gv.y)));
      } else if (uPatternType == 8) {
        float sp=max(abs(gv.x)+abs(gv.y)*.25,abs(gv.y)+abs(gv.x)*.25);
        d1=abs(sp-.1);d2=abs(sp-.2);d3=min(abs(sp-.15),abs(sp-.3));
        d4=min(d3,abs(sp-.05));d5=min(min(abs(sp-.1),abs(sp-.2)),abs(sp-.4));
      } else if (uPatternType == 9) {
        float w1=fract(cellUv.y+sin(cellUv.x*1.5)*.3)-.5;
        float w2=fract(cellUv.y+sin(cellUv.x*1.5+3.1415)*.3)-.5;
        float w3=fract(cellUv.y+sin(cellUv.x*1.5)*.3+.25)-.5;
        float w4=fract(cellUv.y+sin(cellUv.x*1.5+3.1415)*.3+.25)-.5;
        d1=abs(w1);d2=min(abs(w1),abs(w2));d3=min(d2,abs(w3));d4=min(d3,abs(w4));
        d5=min(d4,abs(fract(cellUv.x*2.)-.5));
      } else if (uPatternType == 10) {
        float ml=abs(gvFlip.x-gvFlip.y);
        d1=ml;d2=min(ml,abs(gvFlip.x-gvFlip.y-.5));d3=min(d2,abs(gvFlip.x-gvFlip.y+.5));
        d4=min(d3,abs(gvFlip.x+gvFlip.y));d5=min(d4,min(abs(gv.x),abs(gv.y)));
      } else if (uPatternType == 11) {
        float px=abs(gv.x),py=abs(gv.y);d1=min(px,py);
        d2=min(d1,min(abs(px-.25),abs(py-.25)));d3=min(d2,min(abs(px-.5),abs(py-.5)));
        d4=min(d3,abs(px-py));d5=min(d4,abs(px+py));
      } else if (uPatternType == 12) {
        float oct=max(max(abs(gv.x),abs(gv.y)),(abs(gv.x)+abs(gv.y))*.7071);
        d1=abs(oct-.1);d2=abs(oct-.25);d3=min(abs(oct-.15),abs(oct-.35));
        d4=min(d3,abs(oct-.05));d5=min(min(abs(oct-.1),abs(oct-.25)),abs(oct-.4));
      } else if (uPatternType == 13) {
        vec2 fv=gv;if(mod(id.x,2.)>.5)fv.y+=.5;
        fv=fract(fv+.5)-.5;float sc=length(fv+vec2(0.,.25));
        d1=abs(sc-.35);d2=min(d1,abs(sc-.15));d3=min(d2,abs(sc-.55));
        d4=min(d3,abs(sc-.05));d5=min(d4,min(abs(fv.x),abs(fv.y)));
      } else if (uPatternType == 14) {
        float st=abs(gv.x)+abs(gv.y)+min(abs(gv.x),abs(gv.y));
        d1=abs(st-.1);d2=abs(st-.25);d3=min(abs(st-.15),abs(st-.35));
        d4=min(d3,abs(st-.05));d5=min(min(abs(st-.1),abs(st-.25)),abs(st-.4));
      } else if (uPatternType == 15) {
        float tri=max(abs(gv.x)*.866025+gv.y*.5,-gv.y);
        d1=abs(tri-.1);d2=abs(tri-.25);d3=min(abs(tri-.15),abs(tri-.35));
        d4=min(d3,min(abs(gv.x),abs(gv.y)));d5=min(d4,abs(tri-.05));
      } else if (uPatternType == 16) {
        vec2 hq2=abs(gv);float hex2=max(hq2.x*.5+hq2.y*.866025,hq2.x);
        float l1=abs(gv.x),l2=abs(gv.x*.5+gv.y*.866025),l3=abs(gv.x*.5-gv.y*.866025);
        float iso=min(min(l1,l2),l3);
        d1=abs(hex2-.45);d2=min(d1,iso);d3=min(d2,abs(hex2-.25));
        d4=min(d3,abs(hex2-.1));d5=min(d4,length(gv)-.05);
      } else if (uPatternType == 17) {
        float circ=length(gv),cross2=min(abs(gv.x),abs(gv.y));
        d1=abs(circ-.2);d2=min(abs(circ-.35),abs(circ-.1));d3=min(d2,cross2);
        d4=min(d3,abs(abs(gv.x)-abs(gv.y)));d5=min(d4,abs(circ-.45));
      } else if (uPatternType == 18) {
        float zig=abs(gv.y-abs(gv.x)+.25),zig2=abs(gv.y+abs(gv.x)-.25);
        d1=zig;d2=min(zig,zig2);d3=min(d2,abs(gv.y));d4=min(d3,abs(gv.x));
        d5=min(d4,min(abs(gv.x-.25),abs(gv.y-.25)));
      } else if (uPatternType == 19) {
        float p1=length(gv-vec2(.25,.25)),p2=length(gv-vec2(-.25,-.25));
        float p3=length(gv-vec2(.25,-.25)),p4=length(gv-vec2(-.25,.25));
        d1=min(abs(p1-.25),abs(p2-.25));d2=min(d1,min(abs(p3-.25),abs(p4-.25)));
        d3=min(d2,abs(length(gv)-.15));d4=min(d3,min(abs(gv.x),abs(gv.y)));
        d5=min(d4,abs(length(gv)-.35));
      }
  
      
  float s=1.;
  if(luminance<.18)s=d5; else if(luminance<.36)s=d4; else if(luminance<.54)s=d3; else if(luminance<.72)s=d2; else if(luminance<.9)s=d1;
  float m=1.-smoothstep(w-aa,w+aa,s);
  vec3 bg, ln=INK; float L=lum(pxc);
  if(M==0){bg=pxc;}
  else if(M==1){bg=BG;}
  else if(M==2){bg=INK*.13+BG*.02; ln=min(vec3(1.),pxc*1.25+.08);}
  else if(M==3){ if(lum(BG)>.5) bg=mix(mix(ACC*.55,ACC,smoothstep(.05,.45,L)),BG,smoothstep(.4,.9,L)); else bg=mix(BG,mix(ACC,ACC*1.6,smoothstep(.5,1.,L)),smoothstep(.1,.7,L)); }   // 어두운 종이: 밝을수록 곁들임 색
  else {bg=mix(pxc,BG,.58);}
  gl_FragColor=vec4(mix(bg,ln,m),1.);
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
    const u = {}; ['T', 'R', 'N', 'TM', 'AMP', 'LO', 'HI', 'NP', 'P', 'M', 'BG', 'INK', 'ACC'].forEach(k => u[k] = g.getUniformLocation(pr, k));
    G = { cv, g, u, vt: g.createTexture() };
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  } catch (e) { console.warn('pattern gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const col = h => hex(h).map(v => v / 255);
// src 텍스처(또는 그림)로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요
function draw(W, H, q, t, tex, img, cells, lv = [0, 1], np = 0) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H); g.activeTexture(g.TEXTURE0);
  if (tex) g.bindTexture(g.TEXTURE_2D, tex);
  else { if (!R.vt._init) { R.vt = newTex(g); R.vt._init = 1; } g.bindTexture(g.TEXTURE_2D, R.vt); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); }
  const [pi, mi, ni, si] = q, P = PAL[pi];
  g.uniform1i(u.T, 0); g.uniform2f(u.R, W, H); g.uniform1f(u.N, cells || CELLS[si]); g.uniform1f(u.TM, t); g.uniform1f(u.AMP, 1); g.uniform1f(u.LO, np ? 0 : lv[0]); g.uniform1f(u.HI, np ? 1 : lv[1]); g.uniform1f(u.NP, np);
  g.uniform1i(u.P, ni); g.uniform1i(u.M, mi); g.uniform3fv(u.BG, col(P[1])); g.uniform3fv(u.INK, col(P[2])); g.uniform3fv(u.ACC, col(P[3]));
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  return cv;
}

// ── 사진 · 사진이 없을 때의 그라데이션 ─────────────────────────
// 밝기 범위 (아래 4% · 위 4%): 작은 그림으로 재요
const LVC = document.createElement('canvas'); LVC.width = LVC.height = 32;
function levels(src) {
  try {
    const x = LVC.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, a = [];
    for (let i = 0; i < d.length; i += 4) a.push((.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255);
    a.sort((p, q) => p - q); const lo = a[Math.floor(a.length * .04)], hi = a[Math.floor(a.length * .96)];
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
// 사진 없이: 색 조합으로 부드러운 빛 덩어리 (무늬가 밝기를 따라 번져요)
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
// 글자색을 안 골랐으면: 밝은 종이 바탕(두 색 · 세 색 · 바랜 사진)이면 진하게, 나머지는 흰색
const autoInk = c => { const [pi, mi] = parse(c), P = PAL[pi]; return (mi === 1 || mi === 3 || mi === 4) && lumOf(P[1]) > .6 ? '#161616' : '#ffffff'; };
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

// 영상: 장면마다 같은 무늬를 거는 필터 ('pat-…' 이름이면 무엇이든, filters.js addResolver)
const VF = new Map(), VLV = { t: 0, v: [0, 1] };   // 영상 밝기 범위는 1초마다
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]][1], run: src => { const n = performance.now(); if (!VLV.t || n - VLV.t > 1000) { VLV.t = n; VLV.v = levels(src); } return draw(src.width, src.height, q, n / 1000 * VSP, null, src, 0, VLV.v) || src; } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function pattern(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cpat mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") center/cover` : PAL[parse(c)[0]][1]; }   // 180차: 그리기 전에도 빈 검정 대신 사진 if (c.tmp) el.dataset.mp = c.tmp;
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
  const tx = texOf(el), out = tx && draw(W, H, parse(el._c), t * spdOf(el._c)[2], tx, null, 0, el._lv, noPh(el._c));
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

// 칩 미리보기 (작은 정사각형, 칸을 굵게 해서 무늬가 보이게): 색 조합 · 섞는 방식 · 패턴 = 내 사진(없으면 샘플)에 그 값만 바꿔서
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  const out = draw(192, 192, q, 0, null, src, 18, levels(src)); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };
export const patThumb = (c, id) => { const q = [...parse(c)]; q[2] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '바람이 꽃을 흔들고, 바다는 천천히 빛났다. 오늘은 그걸 오래 바라봤다.', title: '바다가 보이는 자리', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 600, h: 800, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 600, h: 800, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'pattern', name: '패턴 아스키', info: '내 사진 · 영상을 선 무늬로 다시 그려요 · 패턴 20 · 섞는 방식 5', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), 0, rnd(PATS.length), 1), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => pattern(c),
  fit,
  prep: need,
  // 셔플: 색 조합 · 패턴 · 칸 크기 (섞는 방식은 그대로)
  shuffle: c => { const [p, , n] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(PATS.length); while (b === n); c.filter = fid(a, rnd(MIX.length), b, rnd(CELLS.length)); },   // 183차: 섞는 방식도 새로
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PATL, patOf, patThumb, patFid,
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '무늬만 남겼어요', noPhotoTag: '무늬만',
  tone: c => PAL[parse(c)[0]][2],
  perf: el => el._ms,
};
