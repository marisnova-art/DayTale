// 템플릿 틀: 씨 필드 (아트, 12-11 230차). 앤드류 레퍼런스(하늘 · 바다 두 색면 + 빛나는 수평선)의 느낌만 · 식과 코드는 새로 작성.
// 하늘이 비치는 바다, 해 · 달 아래 빛길, 원근으로 촘촘해지는 물결 결, 밤엔 은은한 별. 배경은 공용 코드 배경 엔진(js/bg.js 'seafield').
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'seafield', name: '씨 필드', info: '아트 · 하늘과 바다가 빛나는 수평선에서 만나요', paid: true, rich: true, cls: 'art csfd',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['수평선 너머'], bg: { id: 'seafield', dim: 'dark', seed: 12 } },
  blank: () => ({ pages: [''], bg: { id: 'seafield', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
};
