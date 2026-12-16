// 템플릿 틀: 컬러 레일 (아트, 12-16 242차). 앤드류 레퍼런스(줄마다 색 막대가 다른 속도로 흐르는 패턴)의 느낌만 · 식과 코드는 새로 작성.
// 한 카드 = 같은 굵기의 줄 (셔플마다 아주 얇게 ~ 아주 굵게), 둥근 막대가 아주 천천히 다른 박자로 흘러요 (반쯤은 거의 멈춤). 방향 = 효과 › 방향 칸 (자동 · 가로 · 세로 · 교차)
// 글 카드 그리기는 공용(renderText · fitText), 배경은 공용 코드 배경 엔진(js/bg.js 'rail'). 글자엔 아웃터 글로우 + 드롭 섀도가 기본 (formats.js fsh dg/lg)
import { renderText, fitText } from '../../js/formats.js';

export default {
  id: 'rail', name: '컬러 레일', info: '아트 · 둥근 색 막대가 줄마다 아주 천천히 흘러요', paid: true, rich: true, cls: 'art crail',
  tools: { photo: false, emo: true, page: true, shuf: true, style: true, font: true, bg: 'art', dp: true },
  sample: { pages: ['오늘도 천천히'], bg: { id: 'rail', dim: 'dark', seed: 3 } },
  blank: () => ({ pages: [''], bg: { id: 'rail', dim: 'dark', seed: Math.floor(Math.random() * 1e9) }, align: { h: 'c', v: 'm' }, datePos: 'bottom', font: 'sans', size: 'm' }),
  render: renderText, fit: fitText,
  // 효과 2뎁스 점선 칸: 방향 (bg.dir, 셔플해도 그대로 · 자동 = 셔플마다)
  aopts: [{ id: '', name: '자동' }, { id: 'h', name: '가로' }, { id: 'v', name: '세로' }, { id: 'w', name: '교차' }], aopKey: 'dir', aopLabel: '방향', aopIcon: 'dirs',
};
