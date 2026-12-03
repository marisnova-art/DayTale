// 161차 (12-03 앤드류): AI 꾸미기. AI가 그림을 새로 그리지 않고, 템플릿마다 정해 둔 조절값을 안전한 범위 안에서 골라요 (그리기는 코드).
// 지금은 리퀴드 한 개로 시험 → 좋으면 다른 아트로 넓혀요. 조절값 순서 = bg.js apOf('흐름,크기감,개수,방울 크기,속도')
import { LIQUID_PAL } from './bg.js';

export const AIART = {
  liquid: {
    pal: LIQUID_PAL.map(p => p[0]),
    // [키, 이름, 최소, 최대, 설명] — 구도: w f n b, 모션: s
    params: [
      ['w', '흐름 세기', .06, .26, '낮으면 잔잔한 물결, 높으면 크게 녹아 휘어요'],
      ['f', '무늬 크기감', 1.2, 3.4, '낮으면 큰 덩어리, 높으면 잘고 촘촘한 무늬'],
      ['n', '방울 개수', 14, 60, '적으면 단순하고 시원하게, 많으면 화려하게'],
      ['b', '방울 크기', .7, 1.8, '작으면 점점이, 크면 면이 넓게'],
      ['s', '흐르는 속도', .35, 2, '느리면 고요하게, 빠르면 경쾌하게'],
    ],
  },
};
export const aiArtOf = fmt => AIART[fmt] || null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 서버 답 → 카드에 넣을 값 (범위 밖은 잘라요)
export function apFrom(meta, P, cur) {
  const old = String(cur || '').split(',').map(Number);
  return meta.params.map(([k, , a, b], i) => {
    const v = P && Number.isFinite(+P[k]) ? +P[k] : Number.isFinite(old[i]) ? old[i] : (a + b) / 2;
    return +clamp(v, a, b).toFixed(k === 'n' ? 0 : 3);
  }).join(',');
}
