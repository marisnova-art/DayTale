// 템플릿 틀: 웨이브 스미어 (아트, 12-09 182차). 앤드류 레퍼런스(그림을 줄마다 물결로 밀어 늘이는 효과)의 느낌만 · 사진 없이, 식과 코드는 새로 작성.
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'smear'). 글 뒤를 가리지 않고 글자에 옅은 그림자만
// 셔플 = 방향 · 가장자리 · 원본 · 겹 수 · 세기 · 촘촘함 · 흔들림 (+ 칩을 안 골랐으면 색 12가지 중)
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'smear', name: '웨이브 스미어', info: '아트 · 색 띠가 물결로 밀려 늘어나요 · 찢어진 가장자리', paid: true, rich: true, cls: 'art csmear',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['파도 같은 하루'], bg: { id: 'smear', dim: 'dark', seed: 21 } },
  blank: () => ({ pages: [''], bg: { id: 'smear', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
