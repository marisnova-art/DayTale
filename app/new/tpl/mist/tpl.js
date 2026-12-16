// 템플릿 틀: 미스트 리지 (아트, 12-16 234차). 앤드류 레퍼런스(노을 하늘 + 안개에 묻히는 겹겹 능선)의 느낌만 · 식과 코드는 새로 작성.
// 하늘 7단 색 띠 · 능선 3~7겹(먼 겹일수록 안개색, 골짜기 안개) · 흐르는 안개 · 달 · 밤 별 · 아주 적은 빛 입자 (새 떼 없음, 앤드류).
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'mist'). 글 뒤를 가리지 않고 글자에 옅은 그림자만
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'mist', name: '미스트 리지', info: '아트 · 노을 하늘 아래 능선이 겹겹이 안개에 묻혀요', paid: true, rich: true, cls: 'art cmist',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['안개 속의 아침'], bg: { id: 'mist', dim: 'dark', seed: 12 } },
  blank: () => ({ pages: [''], bg: { id: 'mist', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
