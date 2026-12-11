// 템플릿 틀: 파티클 웨이브 (아트, 12-11 226차). 앤드류 레퍼런스(색 입자가 사인 물결을 타고 도는 3D)의 느낌만 · 식과 코드는 새로 작성.
// 앤드류: 레퍼런스는 볼륨 · 리얼리티가 부족 → 입자로 된 3D 물결 면 + 빛 반짝임 + 초점 흐림(보케) + 깊이 안개 + 먼지, 카드를 꽉 채우게.
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'pwave'). 글 뒤를 가리지 않고 글자에 옅은 그림자만
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'pwave', name: '파티클 웨이브', info: '아트 · 빛나는 입자가 3D 물결을 이뤄 흘러가요', paid: true, rich: true, cls: 'art cpwave',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['빛이 흐르는 밤'], bg: { id: 'pwave', dim: 'dark', seed: 12 } },
  blank: () => ({ pages: [''], bg: { id: 'pwave', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
