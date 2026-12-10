// 템플릿 틀: 스카이 블룸 (Sky Bloom · 이펙트, 12-10 197차 이후). 앤드류 레퍼런스 = 코발트 스카이 역광 캐노피 코드 → 느낌만
// 핵심 = 빛: 사진에서 하늘을 찾아 깊은 하늘색으로 다시 칠하고(구름은 빛나는 볼륨), 밝은 곳은 블룸으로 번지고, 해에서 빛줄기가 내려와요
// 하늘 찾기 = 파란색 + 위쪽의 부드럽고 밝은 곳 (노을 · 흐린 하늘도). 해 = 가장 밝은 곳을 자동으로 (섞는 방식에 따라 고정 자리)
// 아나모픽 줄(스트릭)은 빼요 (앤드류). 그레인은 레퍼런스보다 강하게. 입자는 은은하게 = 빛 가까이에서만 떠오르는 먼지 (눈처럼 떨어지지 않게)
// 모션 유형 A (바로 적용): 빛줄기 · 블룸이 숨 쉬고, 빛줄기가 반짝이며 돌고, 먼지가 천천히 떠올라요. 셰이더가 시간으로 정해서 영상도 같게
// 효과 탭 점선 칸 = 색 조합 20 · 섞는 방식 20 · 속도 · 추가 효과 (없음 · 은은한 입자 · 많은 입자 · 일렁임 · 빛 잔상 · 모두 함께). 사진이 없으면 그려 둔 하늘에 빛만
// 값: c.filter = 'skb-<색>-<섞기>-<입자>' (영상은 같은 이름의 필터로 장면마다) · c.gsp = 속도 · 셔플 = 색 · 섞는 방식 · 추가 효과
import { htmlOf, shape, rng, arOf } from '../../js/formats.js';
import { addFilter, addResolver, srcOf } from '../../js/filters.js';
import { fontOf, fontCssOf } from '../../js/fonts.js';
import { hydrate } from '../../js/stickers.js';

const SAMPLE_PH = 'tpl/skybloom/sample.webp';   // 기본 샘플 (12-10 앤드류가 보낸 바다 노을, 미드저니 · 가로 사진을 해 가운데로 4:5 크롭)
export const SPD = [['stop', '정지', 0], ['slow', '느리게', .5], ['mid', '보통', 1], ['fast', '빠르게', 1.9]];
const spdOf = c => SPD[c?.gsp ?? 2] || SPD[2];
let VSP = 1;

// 색 조합 20 [이름, 하늘 위, 하늘 아래, 빛 색, 잎 색, 색온도(+ 따뜻), 하늘 다시 칠하기 양]
export const PAL = [['원본 빛','#2a4a8a','#7aa0d8','#fff0d8','#7ac040',.04,.18],['코발트 스카이','#0530c8','#1e7ae8','#e8f2ff','#63d61f',-.06,.9],['청록 바다','#05507a','#20a0c0','#e0fff8','#40d0a0',-.04,.8],['새벽 라벤더','#3a2a8a','#a890e0','#f8e8ff','#90c080',-.02,.75],['골든 아워','#2a3a8a','#f0a050','#ffd890','#c0d040',.2,.6],
['노을 핑크','#4a2a7a','#f08aa0','#ffe0d0','#a0c060',.1,.75],['피치 선셋','#5a3a7a','#f8b088','#fff0c8','#b0d050',.14,.7],['딥 블루','#021a70','#0a50b8','#c8e0ff','#3aa030',-.1,.95],['아이스 블루','#2a70b8','#b8e0f8','#ffffff','#a0e0c0',-.14,.8],['오렌지 블루','#0a3a9a','#f09040','#ffe0b0','#80c030',.08,.8],
['라일락 핑크','#6a4aa8','#f0b0d8','#fff0f8','#a0d090',.02,.75],['에메랄드','#0a4a5a','#30b890','#e8fff0','#30d070',-.02,.8],['선샤인','#2a6ad0','#f8e070','#fff8d0','#c0e030',.12,.65],['시네마 틸','#0a3a4a','#2a8a98','#ffd8a8','#70b060',.06,.8],['크림 하늘','#6a88b8','#f0e8d8','#fffaf0','#b0c890',.06,.6],
['벚꽃','#5a6ab8','#f8c8d8','#fff4f4','#a8d080',.04,.7],['앰버 저녁','#2a1a4a','#e07a30','#ffc070','#a0a030',.24,.75],['한밤','#020a30','#1a3070','#a8c0ff','#2a7050',-.16,.9],['흑백 빛','#101010','#909090','#ffffff','#b0b0b0',0,.6],['오로라','#0a1a5a','#30c8a8','#d8fff0','#60e090',-.08,.85]];
// 섞는 방식 20 [이름, 해 X (-1 = 자동), 해 Y, 하늘 볼륨, 블룸, 빛줄기, 빛줄기 길이, 부드러운 빛, 안개, 잎 역광, 대비, 채도, 비네팅, 그레인]
const MIXD = [['자동 빛',-1,0,1,.8,.9,.9,.18,.12,.6,1.15,1.35,.32,1],['쏟아지는 빛줄기',-1,0,.9,.6,1.5,1.05,.15,.1,.5,1.15,1.3,.38,1],['은은한 블룸',-1,0,.9,1.2,.4,.7,.3,.14,.5,1.05,1.25,.28,.9],['왼쪽 위 해',.12,.04,1,.8,1.1,1,.18,.12,.6,1.15,1.35,.34,1],['오른쪽 위 해',.88,.04,1,.8,1.1,1,.18,.12,.6,1.15,1.35,.34,1],
['머리 위 빛',.5,-.08,1,.75,1.2,.95,.18,.1,.6,1.12,1.3,.34,1],['역광',-1,0,.95,1,1.2,.9,.22,.18,1,1.2,1.4,.4,1],['하늘 볼륨',-1,0,1.25,.9,.6,.8,.2,.08,.5,1.2,1.45,.3,1],['꿈결 안개',-1,0,.9,1.1,.8,.9,.42,.34,.5,.95,1.15,.26,.8],['선명한 하늘',-1,0,1.15,.55,.6,.8,.08,.04,.6,1.28,1.55,.3,.9],
['필름 그레인',-1,0,.95,.7,.8,.9,.15,.12,.5,1.12,1.2,.42,1.7],['맑은 오후',.3,.0,1,.6,.7,.85,.12,.06,.7,1.12,1.35,.24,.9],['아침 안개',.2,.1,.85,.9,.9,1,.32,.4,.4,.95,1.1,.26,1],['빛 샤워',.5,-.15,.9,.9,1.6,1.15,.2,.14,.6,1.1,1.3,.36,1],['구름 빛',-1,0,1.2,1.2,.5,.8,.26,.1,.5,1.1,1.3,.3,1],
['낮은 해',.5,.46,.95,1,1.1,.85,.2,.16,.7,1.15,1.35,.36,1],['부드러운 헤일로',-1,0,.95,1.4,.5,.7,.34,.12,.5,1,1.2,.3,.9],['강한 역광',-1,0,1,1.25,1.4,.95,.2,.18,1.2,1.3,1.45,.46,1.1],['깊은 하늘',-1,0,1.3,.7,.7,.85,.12,.04,.5,1.25,1.5,.4,1],['반짝 물결',-1,0,.9,1.5,.7,.8,.12,.06,.5,1.2,1.4,.34,1.1]];
export const MIX = MIXD.map(m => m[0]);
// 추가 효과 (네 번째 점선 칸, 모두 약하게): 없음 · 은은한 입자 (기본, 빛 가까이에서만) · 많은 입자 · 일렁임 (살짝 휜 렌즈 + 느린 물결) · 빛 잔상 (앞 장면을 약하게 겹쳐 빛이 꼬리를 남겨요) · 모두 함께
const PART = ['없음', '은은한 입자', '많은 입자', '일렁임', '빛 잔상', '모두 함께'];
const PFX = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]];   // [입자, 일렁임, 잔상]
const LOOKS = PAL.map((p, i) => ({ id: 'p' + i, name: p[0] }));
const MIXES = MIX.map((m, i) => ({ id: 'm' + i, name: m }));
const PARTS = PART.map((m, i) => ({ id: 'q' + i, name: m }));

// 상세 예시 1 · 2 · 3 (seed 7 · 21 · 35) = 원본 빛 자동 빛 / 코발트 스카이 하늘 볼륨 / 골든 아워 쏟아지는 빛줄기
const EXF = { 7: [0, 0, 1], 21: [1, 7, 1], 35: [4, 1, 2] }, EXT = { 7: '오늘의 빛', 21: '하늘이 깊어지는 시간', 35: '빛이 쏟아지던 저녁' };
const fid = (p, m, k = 1) => `skb-${p}-${m}-${k}`;
const parseId = id => { const m = /^skb-(\d+)-(\d+)(?:-(\d+))?$/.exec(id || ''); return m ? [Math.min(PAL.length - 1, +m[1]), Math.min(MIX.length - 1, +m[2]), Math.min(5, m[3] == null ? 1 : +m[3])] : null; };
const parse = c => (c?.sample && EXF[c.seed]) || parseId(c?.filter) || [(c?.seed | 0) % PAL.length, 0, 1];
export const lookOf = c => LOOKS[parse(c)[0]];
export const mixOf = c => MIXES[parse(c)[1]];
export const partOf = c => PARTS[parse(c)[2]];
const num = id => +String(id).replace(/\D/g, '') || 0;
const lookFid = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return fid(...q); };
const mixFid = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return fid(...q); };
const partFid = (c, id) => { const q = [...parse(c)]; q[2] = num(id); return fid(...q); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const [r, g, b] = hex(h); return (.299 * r + .587 * g + .114 * b) / 255; };

// ── GL (모든 카드가 같이 쓰는 캔버스 하나) ─────────────────────
// T = 사진, B1 = 작게 줄인 사진 (블룸 · 빛줄기 · 하늘 찾기용), B2 = 더 작게 (넓은 빛)
const VS = 'attribute vec2 p;varying vec2 vu;void main(){vu=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 vu;uniform sampler2D T,B1,B2,FB;uniform vec2 R,SUN;uniform float TM,BT,FA,DS,TP,SA,SKY,BL,RY,RL,GW,HZ,LV,CO,ST,VG,GR,PT;uniform vec3 SKT,SKB,LC,LF;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float lm(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}
vec3 bp(vec3 x,float a){return x*smoothstep(a,a+.3,lm(x));}
vec3 bl(sampler2D S,vec2 u,float k){vec3 a=texture2D(S,u).rgb*.36;a+=(texture2D(S,u+vec2(k,0.)).rgb+texture2D(S,u-vec2(k,0.)).rgb+texture2D(S,u+vec2(0.,k)).rgb+texture2D(S,u-vec2(0.,k)).rgb)*.16;return a;}
float fg(vec2 p,float sd){vec2 o=vec2(h2(vec2(sd,1.3)),h2(vec2(sd,7.1)))*500.;return (n2((p+o)/1.15)*.5+n2((p+o*1.7)/2.1)*.32+n2((p-o)/3.6)*.18-.5)*2.4;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 u=vu;float t=TM;float ar=R.x/R.y;
  vec2 q=u+vec2(sin(u.y*9.+t*.5),cos(u.x*8.+t*.42))*.0018;
  if(DS>0.){vec2 cc=q-.5;q=.5+cc*(1.-.05*dot(cc,cc));q+=vec2(sin(q.y*7.+t*.55)+.5*sin(q.y*17.-t*.8),cos(q.x*6.-t*.45)+.5*cos(q.x*15.+t*.7))*.0042;}
  float dsd=floor(t*5.);vec2 pp=u*R;vec2 dj=vec2(h2(floor(pp/1.25)+dsd*.37),h2(floor(pp/1.25)+dsd*.37+19.1))-.5;
  vec3 c=texture2D(T,q+dj*GR*1.2/R).rgb,b=bl(B1,q,1./64.),bb=bl(B2,q,1./32.);
  c*=vec3(1.+TP*.25,1.,1.-TP*.25);
  float L=lm(c),Lb=lm(b);vec3 hv=hsv(c);
  vec2 d=u-SUN;vec2 da=d;da.x*=ar;float dl=length(da);
  float lw=clamp(lm(bp(bb,BT-.15))*2.2+exp(-dl*3.2)*.8,0.,1.);
  float blu=clamp((c.b-max(c.r,c.g))*2.2,0.,1.),blb=clamp((b.b-max(b.r,b.g))*2.2,0.,1.);
  float hs=1.-smoothstep(.055,.215,abs(hv.x-.605));
  float skB=clamp(mix(blu,blb,.5)*.75+hs*hv.y*.8,0.,1.)*smoothstep(.1,.5,L+.16);
  float smo=1.-smoothstep(.04,.16,length(c-b));
  float up=1.-smoothstep(.3,.72,u.y);
  float skP=smo*up*smoothstep(.22,.55,Lb);
  float grn=clamp((c.g-max(c.r,c.b))*2.2,0.,1.);float hl=1.-smoothstep(.045,.2,abs(hv.x-.265));
  float lf=clamp(grn*.85+hl*hv.y*.55,0.,1.);
  float sk=smoothstep(.05,.75,clamp(max(skB,skP*.9)*(1.-lf*.8),0.,1.));
  vec3 sg=mix(SKT,SKB,smoothstep(0.,1.,pow(clamp(u.y*1.25,0.,1.),.82)));
  float Ls=L*mix(1.,clamp(L*1.35,0.,1.2),.4*SKY);vec3 sc=vec3(Ls)+(sg-vec3(lm(sg)))*clamp(Ls/max(lm(sg),.06),.6,1.5);
  sc=mix(sc,vec3(L)*mix(vec3(1.),LC,.35),smoothstep(max(BT,.7),1.02,L));
  c=mix(c,sc,sk*SA*min(SKY,1.));
  c+=max(Lb-BT+.12,0.)*sk*LC*(SKY*.9+.2)*GW*2.;
  float tr=smoothstep(.16,.74,L);
  c=mix(c,LF*(.32+L*1.3)+tr*vec3(.46,.38,.02)*.35,lf*.45*LV);c+=lf*tr*LV*vec3(.3,.42,.08)*.6;
  c=mix(c,mix(c,LC*.85+.1,.5),HZ*(1.-L)*.85*(.3+.7*lw));
  c=(c-.5)*CO+.5;c=max(c,0.);
  float g=lm(c);c=mix(vec3(g),c,ST);
  {float mx=max(max(c.r,c.g),c.b),mn=min(min(c.r,c.g),c.b);c=mix(vec3(lm(c)),c,1.+.3*(1.-clamp((mx-mn)*2.,0.,1.)));float L3=lm(c);c+=.035*(1.-smoothstep(0.,.45,L3));c-=c*.06*smoothstep(.65,1.,L3);}
  vec3 sf=mix(b,bb,.4);c=mix(c,sf*1.05,GW*.4*lw);c+=sf*GW*.3*lw;
  float br=1.+.12*sin(t*.7)+.06*sin(t*1.9);
  c+=(bp(b,BT)*.6+bp(bb,BT-.06)*.5)*BL*br*mix(vec3(1.),LC,.5);
  vec2 dt=d*(RL/16.);vec2 s=u;float il=1.;vec3 ac=vec3(0.);
  for(int i=0;i<16;i++){s-=dt;ac+=bp(texture2D(B1,clamp(s,0.,1.)).rgb,BT-.04)*il;il*=.93;}
  ac/=16.;
  float an=atan(da.y,da.x);
  float shm=.55+.45*n2(vec2(an*9.+t*.12,t*.35))*n2(vec2(an*4.-t*.08,1.7));
  vec3 rays=ac*LC*RY*3.2*shm*(1.+.1*sin(t*.9));
  c+=rays;
  c+=LC*exp(-dl*9.)*.12*(BL+RY)*.5*br;
  float pt=0.;
  if(PT>.5){float dens=PT>1.5?.8:.9;
    for(int k=0;k<3;k++){float fk=float(k);float scl=10.+fk*7.;
      vec2 gp=vec2(u.x*ar,u.y)*scl+vec2(t*.04*(1.+fk*.5)+sin(t*.13+fk*2.)*.25,t*.07*(1.+fk*.35));
      vec2 id=floor(gp),f=fract(gp)-.5;float h=h2(id+fk*17.3);
      if(h>dens){vec2 o=(vec2(h2(id+3.1),h2(id+7.7))-.5)*.6;float r=.06+.1*h2(id+1.3);
        float tw=.55+.45*sin(t*(.8+h*1.4)+h*40.);pt+=smoothstep(r,r*.15,length(f-o))*tw*(.5+fk*.25);}}
    float near=clamp(lm(rays)*2.5+lm(bp(b,BT))*1.6+exp(-dl*3.)*.5,0.,1.);
    float w=PT>1.5?.35+.4*near:.06+.5*near;
    c+=pt*w*mix(LC,vec3(1.),.4)*.55;}
  vec2 vd=(u-.5)*2.;if(ar>1.)vd.x*=ar*.62+.38;else vd.y*=(1./ar)*.62+.38;
  c*=1.-VG*smoothstep(.55,1.35,length(vd));
  c=max(c,0.);c=aces(c*1.02);
  if(FA>0.){vec2 fu=SUN+(u-SUN)*.992;vec3 fv=texture2D(FB,vec2(fu.x,1.-fu.y)).rgb;c=mix(c,max(c,fv*.93),FA);}
  float Lf=lm(c),fm=4.*Lf*(1.-Lf);float ft=t*5.;float fi=floor(ft);
  float gn=mix(fg(u*R,fi),fg(u*R,fi+1.),smoothstep(0.,1.,fract(ft)));
  c*=1.+gn*.11*GR*fm*mix(vec3(1.),LC,.3);
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
const MK = ['SKY', 'BL', 'RY', 'RL', 'GW', 'HZ', 'LV', 'CO', 'ST', 'VG', 'GR'];
let G = null, GEN = 0;   // GEN: 새 GL이면 카드 텍스처도 다시 올려요
function gl() {
  if (G !== null) return G;
  try {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
    if (!g) return (G = false);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; GEN++; });   // 180차 규칙: 아이폰이 WebGL을 끊으면 다음 그리기에서 새로 만들어요
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); g.useProgram(pr);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const l = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    const u = {}; ['T', 'B1', 'B2', 'FB', 'FA', 'DS', 'R', 'SUN', 'TM', 'BT', 'TP', 'SA', 'PT', 'SKT', 'SKB', 'LC', 'LF', ...MK].forEach(k => u[k] = g.getUniformLocation(pr, k));
    g.uniform1i(u.T, 0); g.uniform1i(u.B1, 1); g.uniform1i(u.B2, 2); g.uniform1i(u.FB, 3);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    G = { cv, g, u, vt: null };
  } catch (e) { console.warn('skybloom gl', e); G = false; }
  return G;
}
const newTex = g => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); return t; };
const up = (g, t, src) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); };
const col = h => hex(h).map(v => v / 255);

// 작게 줄인 사진 두 장 (부드럽게 두 번에 나눠 줄여요 = 흐림) + 해 자리 (가장 밝은 곳, 위쪽을 조금 더)
function smalls(src, o = {}) {
  const W = src.width, H = src.height, mk = (w, h) => { const k = o[w] || (o[w] = document.createElement('canvas')); if (k.width !== w || k.height !== h) { k.width = w; k.height = h; } return k; };
  const h1 = Math.max(8, Math.round(64 * H / W)), a = mk(128, Math.round(128 * H / W)), b1 = mk(64, h1), b2 = mk(32, Math.max(4, Math.round(32 * H / W)));
  const ax = a.getContext('2d', { willReadFrequently: true }); ax.imageSmoothingQuality = 'high'; ax.drawImage(src, 0, 0, a.width, a.height);
  const bx = b1.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingQuality = 'high'; bx.drawImage(a, 0, 0, 64, h1);
  const cx = b2.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(b1, 0, 0, b2.width, b2.height);
  return { b1, b2, o };
}
function sunOf(b1) {
  try {
    const w = b1.width, h = b1.height, d = b1.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, L = [];
    for (let i = 0, p = 0; i < d.length; i += 4, p++) L.push([(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255 + (1 - (p / w | 0) / h) * .06, p]);
    L.sort((x, y) => y[0] - x[0]); const n = Math.max(3, Math.round(L.length * .015)); let sx = 0, sy = 0, sw = 0;
    for (let i = 0; i < n; i++) { const [v, p] = L[i], k = v * v; sx += (p % w + .5) / w * k; sy += ((p / w | 0) + .5) / h * k; sw += k; }
    const th = Math.min(.85, Math.max(.45, L[Math.round(L.length * .12)][0] - .03));   // 블룸 · 빛줄기 기준 밝기 = 사진에서 밝은 12% (밝은 사진은 높게 → 하얗게 날아가지 않게)
    return L[0][0] < .55 ? [.3, .05, th] : [sx / sw, sy / sw, th];
  } catch { return [.5, .1, .6]; }
}
// src 그림 + 작은 그림들로 한 장면을 GL 캔버스에 그려요 → GL 캔버스를 돌려줘요. tx = 카드 텍스처 [사진, B1, B2] (없으면 임시로 올려요)
function draw(W, H, q, t, tx, src, sm, sun, fb) {
  const R = gl(); if (!R) return null;
  const { cv, g, u } = R; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.viewport(0, 0, W, H);
  if (!tx) { if (!R.vt || R.vt._g !== g) { R.vt = [newTex(g), newTex(g), newTex(g)]; R.vt._g = g; } tx = R.vt; g.activeTexture(g.TEXTURE0); up(g, tx[0], src); g.activeTexture(g.TEXTURE1); up(g, tx[1], sm.b1); g.activeTexture(g.TEXTURE2); up(g, tx[2], sm.b2); }
  tx.forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); });
  const [pi, mi, ki] = q, P = PAL[pi], D = MIXD[mi], s = D[1] < 0 ? sun : [D[1], D[2]];
  g.uniform2f(u.R, W, H); g.uniform2f(u.SUN, s[0], s[1]); g.uniform1f(u.BT, sun[2] ?? .6); g.uniform1f(u.TM, t); const X = PFX[ki] || PFX[1]; g.uniform1f(u.PT, X[0]); g.uniform1f(u.DS, X[1]);
  const fa = X[2] && fb && fb.ok === W + 'x' + H ? .4 : 0; g.uniform1f(u.FA, fa); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, fa ? fb.tex : tx[0]);
  MK.forEach((k, i) => g.uniform1f(u[k], D[i + 3]));
  g.uniform3fv(u.SKT, col(P[1])); g.uniform3fv(u.SKB, col(P[2])); g.uniform3fv(u.LC, col(P[3])); g.uniform3fv(u.LF, col(P[4])); g.uniform1f(u.TP, P[5]); g.uniform1f(u.SA, P[6]);
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  if (X[2] && fb) { if (!fb.tex || fb.g !== GEN) { fb.tex = newTex(g); fb.g = GEN; } g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, fb.tex); g.copyTexImage2D(g.TEXTURE_2D, 0, g.RGB, 0, 0, W, H, 0); fb.ok = W + 'x' + H; }   // 빛 잔상: 방금 그린 장면을 카드마다 남겨 두고 다음 장면에 아주 약하게 겹쳐요
  return cv;
}

// ── 사진 · 사진이 없을 때의 하늘 ─────────────────────────────
const IM = new Map();
const load = src => { if (!IM.has(src)) { const o = { img: new Image(), ok: false, p: null }; o.p = new Promise(r => { o.img.onload = () => { o.ok = true; r(o); }; o.img.onerror = () => r(o); }); o.img.src = src; IM.set(src, o); } return IM.get(src); };
const photoSrc = c => c?.bg?.id === 'photo' ? srcOf(c.bg) : '';
function fitPhoto(o, W, H, b) {
  const im = o.img, iw = im.naturalWidth, ih = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const s = Math.max(W / iw, H / ih) * Math.max(1, Math.min(2, +b?.z || 1)), w = iw * s, h = ih * s; x.drawImage(im, Math.floor((W - w) * (b?.x ?? 50) / 100) - 1, Math.floor((H - h) * (b?.y ?? 50) / 100) - 1, Math.ceil(w) + 2, Math.ceil(h) + 2);
  return c;
}
// 사진 없이 (효과만): 하늘 그라데이션 + 부드러운 구름 + 해 → 같은 빛 효과가 걸려요
function blankSrc(W, H, pi, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(((seed || 1) ^ 0x5b10) >>> 0);
  const lin = x.createLinearGradient(0, 0, 0, H); lin.addColorStop(0, '#3a64b0'); lin.addColorStop(.62, '#a8c4e8'); lin.addColorStop(.63, '#4a6a5a'); lin.addColorStop(1, '#1e3426'); x.fillStyle = lin; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) { const cx = W * r(), cy = H * (.08 + r() * .45), R = W * (.08 + r() * .16), g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  const sx = W * (.25 + r() * .5), sy = H * (.12 + r() * .2), g = x.createRadialGradient(sx, sy, 0, sx, sy, W * .22); g.addColorStop(0, '#ffffff'); g.addColorStop(.15, 'rgba(255,250,235,.9)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  void pi; return c;
}

// ── 글 (컬러 글로우와 같은 글자 층) ──────────────────────────
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<span[^>]*class="stk"[^>]*data-st="([^"]+)"(?:[^>]*data-v="(l)")?[^>]*>.*?<\/span>/gi, (m, n, v) => `\u0001${n}${v ? '|l' : ''}\u0002`).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n'); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim(); };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const SZK = { xs: .7, s: .85, m: 1, l: 1.18, xl: 1.36 }, LHK = { s: .88, m: 1, l: 1.18 };
// 글자색을 안 골랐으면 흰색 (글자 그림자) — 밝은 하늘 위라도 그림자로 읽혀요
const autoInk = () => '#ffffff';
function textHtml(c) {
  const tt = c.tOn !== false ? titleOf(c) : '', bd = c.nOn !== false || (!tt && c.tOn !== false) ? plain(htmlOf(c)) : '', a = c.align || {}, k = SZK[c.size] || 1, lk = LHK[c.lh] || 1;
  const ink = /^#[0-9a-f]{6}$/i.test(c.ink || '') ? c.ink : autoInk(c), fa = ` data-fx="${c.tfx || ''}" data-mo="${c.tmo || ''}"`;
  const st = `${a.x != null ? `--dx:${+a.x || 0};--dy:${+a.y || 0};` : ''}--gk:${k};--glk:${lk};${c.font ? `font-family:${fontCssOf(fontOf(c.font))};` : ''}color:${ink};text-align:${{ l: 'left', c: 'center', r: 'right' }[a.h || 'l']}${c.bold ? ';font-weight:700' : ''};--tg:${PAL[parse(c)[0]][3]}`;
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

// 영상: 장면마다 같은 효과를 거는 필터 ('skb-…' 이름이면 무엇이든, filters.js addResolver). 작은 그림은 장면마다, 해 자리는 1초마다
const VF = new Map(), VLV = { t: 0, v: [.5, .1, .6], o: {} };
addResolver(id => {
  const q = parseId(id); if (!q) return null;
  if (!VF.has(id)) VF.set(id, { id, m: -1, d: 0, name: MIX[q[1]], run: src => { const n = performance.now(), sm = smalls(src, VLV.o); if (!VLV.t || n - VLV.t > 1000) { VLV.t = n; VLV.v = sunOf(sm.b1); } return draw(src.width, src.height, q, n / 1000 * VSP, null, src, sm, VLV.v) || src; } });
  return VF.get(id);
});
void addFilter;

// ── 카드 ──────────────────────────────────────────────────
const need = c => Promise.all([photoSrc(c) ? load(photoSrc(c)).p : null]);
const ready = c => !photoSrc(c) || load(photoSrc(c)).ok;   // 180차: 사진이 다 풀린 뒤에만 (그 전엔 그리지 않고 이전 그림 그대로)
const titleOf = c => String((c?.sample && EXT[c.exs ?? c.seed]) || c?.title || '').replace(/\s+/g, ' ').trim();

function skybloom(c) {
  const el = document.createElement('div'), ar = arOf(c);
  el.className = 'cd cskb mvx'; shape(el, ar); el._c = c; el.style.aspectRatio = `1 / ${ar}`; { const ps = photoSrc(c); el.style.background = ps ? `#111 url("${ps}") ${c.bg?.x ?? 50}% ${c.bg?.y ?? 50}%/cover` : PAL[parse(c)[0]][2]; }   // 180차: 그리기 전에도 빈 검정 대신 사진
  if (c.bg?.vd) VSP = spdOf(c)[2];
  el.innerHTML = `<canvas class="gcv" width="720" height="${Math.round(720 * ar)}"></canvas>${c.bg?.vd ? '<div class="gvb"><canvas class="bgv"></canvas></div>' : ''}`;
  syncText(el);
  if (ready(c)) paint(el); else need(c).then(() => { el._lk = null; paint(el); });
  if (!c.bg?.vd) watch(el);
  return el;
}
const keyOf = (el, cv) => { const c = el._c, s = photoSrc(c), q = parse(c); return JSON.stringify([cv.width, cv.height, s ? '' : q[0], c.seed, s, s && load(s).ok, c.bg?.x, c.bg?.y, c.bg?.z]); };
// 사진 텍스처는 바뀔 때만 다시 올려요 (카드마다 사진 · 작은 그림 둘 + 해 자리)
function texOf(el) {
  const R = gl(); if (!R) return null;
  const c = el._c, cv = el.querySelector('.gcv'), k = keyOf(el, cv);
  if (el._lk === k && el._tx && el._txg === GEN) return el._tx;
  const s = photoSrc(c), o = s && load(s), W = cv.width, H = cv.height, g = R.g;
  const src = o?.ok && o.img.naturalWidth ? fitPhoto(o, Math.min(W, 900), Math.min(H, Math.round(900 * H / W)), c.bg) : blankSrc(360, Math.round(360 * H / W), parse(c)[0], c.seed);
  if (el._tx && el._txg === GEN) el._tx.forEach(x => g.deleteTexture(x));
  const sm = smalls(src); el._tx = [newTex(g), newTex(g), newTex(g)]; g.activeTexture(g.TEXTURE0); up(g, el._tx[0], src); up(g, el._tx[1], sm.b1); up(g, el._tx[2], sm.b2); el._sun = sunOf(sm.b1); el._txg = GEN;
  el._lk = k; return el._tx;
}
function paint(el, t = 0) {
  const cv = el.querySelector('.gcv'); if (!cv) return;   // 181차: 영상 카드도 커버 사진으로 정지 그림 (영상이 멈추거나 시작될 때 바탕색 대신)
  const t0 = performance.now(), W = cv.width, H = cv.height, x = cv.getContext('2d');
  const live = !!el._t0 && spdOf(el._c)[2] > 0; if (!live && el._fb) el._fb.ok = 0;   // 잔상은 움직이는 동안만 (멈춘 그림 · 썸네일은 잔상 없이)
  const tx = texOf(el), out = tx && draw(W, H, parse(el._c), t * spdOf(el._c)[2], tx, null, null, el._sun, live ? (el._fb ||= {}) : null);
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
      if (!el.isConnected) { LIVE.delete(el); if (el._tx && G && el._txg === GEN) { el._tx.forEach(x => G.g.deleteTexture(x)); el._tx = null; } continue; }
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

// 칩 미리보기 (작은 정사각형): 색 조합 · 섞는 방식 = 내 사진(없으면 샘플)에 그 값만 바꿔서 (입자 칩은 그림 없이 글자만)
const TH = new Map();
async function thumb(c, q, kk) {
  if (TH.has(kk)) return TH.get(kk);
  const s = photoSrc(c) || SAMPLE_PH, o = await load(s).p, R = gl(); if (!R) return '';
  const src = o.ok ? fitPhoto(o, 192, 192, c?.bg) : blankSrc(192, 192, q[0], c?.seed);
  const sm = smalls(src), out = draw(192, 192, q, 1.2, null, src, sm, sunOf(sm.b1)); if (!out) return '';
  const u = out.toDataURL('image/jpeg', .8); TH.set(kk, u); return u;
}
const thK = (c, q) => (photoSrc(c) || SAMPLE_PH) + '|' + q.join('-') + '|' + (c?.bg?.x ?? '') + (c?.bg?.y ?? '');
export const lookThumb = (c, id) => { const q = [...parse(c)]; q[0] = num(id); return thumb(c, q, thK(c, q)); };
export const mixThumb = (c, id) => { const q = [...parse(c)]; q[1] = num(id); return thumb(c, q, thK(c, q)); };

const SAMPLE = { html: '해가 바다로 내려앉는 동안 아무 말도 하지 않았다. 하늘이 천천히 물들고, 물결마다 빛이 남았다.', title: '오늘의 빛', seed: 7, ratio: '45', align: { h: 'l', v: 'b' }, bg: { id: 'photo', src: SAMPLE_PH, w: 653, h: 816, x: 50, y: 50 }, showDate: false };
const blankBg = () => ({ id: 'photo', src: SAMPLE_PH, w: 653, h: 816, x: 50, y: 50 });
const rnd = n => Math.floor(Math.random() * n);

export default {
  id: 'skybloom', name: '스카이 블룸', info: '내 사진 · 영상의 하늘이 깊어지고 빛이 번지는 카드 · 섞는 방식 20 · 색 조합 20 · 입자', paid: true, css: true,
  tools: { photo: 'tab', video: true, look: true, efx: true, ratio: true, emo: true, page: false, shuf: true, style: false, font: false, bg: false, dp: false },
  sample: SAMPLE,
  sampleBg: () => blankBg(),   // 185차: [샘플 사진]
  datePos: 'none',
  blank: () => ({ html: '', title: null, seed: Math.floor(Math.random() * 1e9), filter: fid(rnd(PAL.length), rnd(MIX.length), 1), bg: blankBg(), align: { h: 'l', v: 'b' }, datePos: 'none', showDate: false, ratio: '45' }),
  render: c => skybloom(c),
  fit,
  prep: need,
  // 셔플 = 색 조합 · 섞는 방식 · 추가 효과 모두 새로 (183차 규칙: 셔플은 늘 전체, 앤드류 12-10: 추가 효과도 같이)
  shuffle: c => { const [p, m] = parse(c); let a, b; do a = rnd(PAL.length); while (a === p); do b = rnd(MIX.length); while (b === m); c.filter = fid(a, b, rnd(PART.length)); },
  looks: LOOKS, lookOf, lookThumb, lookFid, lookLabel: '색 조합',
  mixes: MIXES, mixOf, mixThumb, mixFid,
  pats: PARTS, patOf: partOf, patFid: partFid, patLabel: '추가 효과', patIcon: 'fxplus',   // 네 번째 점선 칸 = 추가 효과 (입자 · 잔상, 그림 없는 칩)
  speeds: SPD.map((o, i) => ({ id: i, name: o[1] })), spdOf: c => c?.gsp ?? 2,
  samplePh: SAMPLE_PH,
  noPhoto: c => { c.bg = { id: 'photo', x: 50, y: 50 }; }, noPhotoMsg: '하늘빛만 남겼어요', noPhotoTag: '빛만',
  tone: c => PAL[parse(c)[0]][3],
  perf: el => el._ms,
};
