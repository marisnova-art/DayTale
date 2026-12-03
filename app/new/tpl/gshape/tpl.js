// 템플릿 틀: 그라데이션 셰이프 (아트, 12-03 167차). 앤드류 레퍼런스(그라데이션이 든 도형이 자유롭게 떠다니는 그림)의 느낌만 · 식과 코드는 새로 작성.
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'gshape'). 글 뒤를 가리지 않고 글자에 옅은 그림자만
// 셔플 = 도형 · 그라데이션 · 개수 · 겹 수 · 길 (+ 칩을 안 골랐으면 색 10가지 중)
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'gshape', name: '그라데이션 셰이프', info: '아트 · 그라데이션이 퍼지는 큰 도형들 · 자유롭게 떠다녀요', paid: true, rich: true, cls: 'art cgshape',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['오늘의 빛'], bg: { id: 'gshape', dim: 'dark', seed: 60 } },
  blank: () => ({ pages: [''], bg: { id: 'gshape', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
