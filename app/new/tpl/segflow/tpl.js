// 템플릿 틀: 디지털 리버 (아트, 12-16 252차). 앤드류 레퍼런스(비스듬한 판 위 디지털 숫자 패턴이 줄마다 어긋나게 흐름)의 느낌만 · 식과 코드는 새로 작성.
// 칸마다 완성된 디지털 글자 하나 (7획 숫자 · 16진수 · 16획 알파벳), 줄마다 다른 속도로 흐르고 10번 중 7번은 위아래 반대 방향(지그재그).
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'segflow'). 글자색은 색 조합마다 + 글로우 · 그림자 (받침 없이)
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'segflow', name: '디지털 리버', info: '아트 · 디지털 숫자가 줄마다 어긋나게 흘러요', paid: true, rich: true, cls: 'art csgf',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['신호가 닿을 때까지'], bg: { id: 'segflow', dim: 'dark', seed: 40 } },
  blank: () => ({ pages: [''], bg: { id: 'segflow', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
