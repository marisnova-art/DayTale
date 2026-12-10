// 208차 (12-10 앤드류): 필름 그레인 공통 — "막"처럼 위에 얹힌 디지털 노이즈 대신 고운 필름 알갱이
// 규칙: 네모 픽셀 점이 아니라 크기가 다른 둥근 알갱이 3단, 사진 밝기에 곱하듯 스며들게 (중간톤에서 가장, 밝은 곳 · 깊은 그림자는 거의 없이), 천천히 바뀌어요
// GLSL: 셰이더 안에 넣어 쓰는 함수 filmG(색, 화면 픽셀 좌표, 시간, 세기)
export const FILM_GLSL = `
float fgmH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fgmN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fgmH(i),fgmH(i+vec2(1.,0.)),f.x),mix(fgmH(i+vec2(0.,1.)),fgmH(i+vec2(1.,1.)),f.x),f.y);}
float fgmS(vec2 p,float s){vec2 o=vec2(fgmH(vec2(s,1.3)),fgmH(vec2(s,7.1)))*500.;return (fgmN((p+o)/1.15)*.5+fgmN((p+o*1.7)/2.1)*.32+fgmN((p-o)/3.6)*.18-.5)*2.4;}
vec3 filmG(vec3 c,vec2 px,float t,float amt){float L=clamp(dot(c,vec3(.299,.587,.114)),0.,1.);float fm=.25+3.*L*(1.-L);float ft=t*5.,fi=floor(ft);
  float g=mix(fgmS(px,fi),fgmS(px,fi+1.),smoothstep(0.,1.,fract(ft)));return c*(1.+g*amt*fm)+g*amt*.04;}
`;

// 캔버스 2D용: 둥근 알갱이 타일 (한 번만 만들어요) + 깔 때마다 자리를 조금씩 바꿔서 그림 위에 고정된 막처럼 보이지 않게
let TILE = null;
export function filmTile() {
  if (TILE) return TILE;
  const N = 384, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), im = x.createImageData(N, N), d = im.data;
  const H = (i, j, s) => { const v = Math.sin((i % N) * 127.1 + (j % N) * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (px, py, sc, s) => {   // 이어지는 타일 (가장자리에서 반복이 끊기지 않게 칸 수로 감아요)
    const n = Math.round(N / sc), u = px / N * n, v = py / N * n, i = Math.floor(u), j = Math.floor(v); let fx = u - i, fy = v - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (a, b) => H(((a % n) + n) % n, ((b % n) + n) % n, s);
    return (h(i, j) * (1 - fx) + h(i + 1, j) * fx) * (1 - fy) + (h(i, j + 1) * (1 - fx) + h(i + 1, j + 1) * fx) * fy;
  };
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const g = (vn(px, py, 1.15, 1) * .5 + vn(px, py, 2.1, 2) * .32 + vn(px, py, 3.6, 3) * .18 - .5) * 2.4, o = (py * N + px) * 4;
    d[o] = d[o + 1] = d[o + 2] = Math.max(0, Math.min(255, 128 + g * 70)); d[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return (TILE = c);
}
// soft-light로 깔아요 (가운데 회색 = 그대로, 중간톤에서 가장 잘 보이고 밝은 곳 · 그림자는 약하게). 자리는 1초에 5번 바뀌어요
export function filmFill(x, W, H, a, still = false) {
  if (!(a > 0)) return;
  const p = x.createPattern(filmTile(), 'repeat'); if (!p) return;
  if (!still && p.setTransform && typeof DOMMatrix !== 'undefined') { const k = Math.floor(performance.now() / 200), r = v => { const s = Math.sin(k * 12.9898 + v * 78.233) * 43758.5453; return (s - Math.floor(s)) * 384; }; p.setTransform(new DOMMatrix().translateSelf(r(1), r(2))); }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = Math.min(1, a); x.fillStyle = p; x.fillRect(0, 0, W, H); x.restore();
}
