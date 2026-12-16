// 포맷 = 데이터 + 그리기. 카드는 가로 1080 기준으로 디자인하고 cqw 단위로 그려서, 화면 크기와 저장 이미지가 같은 모양이에요
import { find as findBg, dimCss, drawCode, segInk, segLight, railLight, glyphLight, glyphLetters, slitLum, swirlLight, neonLight, tunnelLight, smearLight, pwaveLight, eclipseLight, meshLight, pixelLight, retroLight, gbandLight, cubeLight, ccompLight, bmodLight, wintLight, specLight, cityLight, blobLight, lensLight, fieldLight, liquidLight, floatLight, cloudLight, dotwLight, swarmLight, foldLight, crainLight, orbLight, valleyLight, plasmaLight, fractalLight } from './bg.js';
import { bgUrl, keyOf, fidOf, grainLv, GRAPHIC } from './filters.js';
import { rangeAt } from './rich.js';
import { hydrate } from './stickers.js';
import { fontOf, fontCssOf, SIZES } from './fonts.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const px = n => `${(n / 10.8).toFixed(3)}cqw`; // 1080 디자인 px → cqw

export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const newSeed = () => Math.floor(Math.random() * 1e9);
// 예전 카드(*강조* 글)는 서식 글로 바꿔서 읽어요. 한 덩어리 글(html)로 쓰는 템플릿이 같이 써요
const toHtml = t => esc(t || '').replace(/\*(.+?)\*/g, '<b>$1</b>');
export const htmlOf = c => c.html ?? toHtml(c.text);
const rebusHtmlOf = htmlOf;
// 쓰는 중 브라우저가 넣는 붙은 칸(&nbsp;)은 보여 줄 때 보통 칸으로 (줄이 자연스럽게 바뀌게)
export const soft = (h, edit) => edit ? h : h.replace(/&nbsp;/g, ' ');

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const WDL = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const parse = d => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); };
// 카드 날짜 줄: 설정 '날짜 표시'에서 고른 모양 (dot 2026. 10. 29 · 목 / ko 2026년 10월 29일 목요일 / md 10월 29일 목)
export const DATE_FMT = ['dot', 'ko', 'md'];
export const dateFmt = () => { try { return JSON.parse(localStorage.getItem('dz.pref.v1') || '{}').dateFmt || 'dot'; } catch { return 'dot'; } };
export const dateLine = (d, f = dateFmt()) => { const x = parse(d), y = x.getFullYear(), m = x.getMonth() + 1, dd = x.getDate(), w = x.getDay();
  return f === 'ko' ? `${y}년 ${m}월 ${dd}일 ${WDL[w]}` : f === 'md' ? `${m}월 ${dd}일 ${WD[w]}` : `${y}. ${m}. ${dd} · ${WD[w]}`; };
export const weekday = d => WDL[parse(d).getDay()];
export const dateChip = d => { const x = parse(d); return `${x.getMonth() + 1}.${String(x.getDate()).padStart(2, '0')} ${WD[x.getDay()]}`; };

// 비율: 4:5(기본) · 9:16 · 1:1. 쓰기에서 고르고, 피드 · 저장 이미지가 그 비율 그대로예요
export const AR = { 45: 1.25, 916: 16 / 9, 11: 1, 32: 2 / 3, 169: 9 / 16 };   // 세로 ÷ 가로. 가로형 3:2 · 16:9 (11-04)
export const RATIOS = [['45', '4:5'], ['916', '9:16'], ['11', '1:1'], ['32', '3:2'], ['169', '16:9']];
export const RATIO3 = ['45', '916', '11'];   // 146차 (앤드류): 고르는 비율은 4:5 · 9:16 · 1:1 셋만. 예전 가로 카드는 그대로 보여요
export const arOf = c => FORMATS[c?.fmt]?.tools?.ratio === false ? 1.25 : AR[c?.ratio] || 1.25;   // 4:5만 쓰는 틀 (잡지 표지)
export const shape = (el, ar) => { el.dataset.ar = ar; el.classList.toggle('r916', ar > 1.5); el.classList.toggle('r11', ar < 1.1 && ar > .95); el.classList.toggle('r32', ar <= .95 && ar > .6); el.classList.toggle('r169', ar <= .6); el.classList.toggle('rw', ar <= .95); return el; };
// 정보 줄 = 날짜 · 장소 (각각 켜고 끄기), 자리는 위 · 아래. 서명은 늘 맨 아래 왼쪽 · 가운데 · 오른쪽 (모든 장)
export const dateOn = c => c.showDate ?? (!!c.datePos && c.datePos !== 'none');
export const placeOn = c => c.grp ? !!c.plOn && !!(c.place || '').trim() : dateOn(c) && !!(c.place || '').trim() && !c.placeOff;   // 153차 grp(기본 단계 쓰기): 날짜 · 장소 · 서명을 각각 켜고 한 줄로 같이   // 장소는 날짜 줄에 같이 (줄을 끄면 같이 숨어요)
export const dhOf = c => ({ l: 'left', c: 'center', r: 'right' }[c.dh] || 'left');   // 날짜 줄 좌 · 중 · 우
export const infoPos = c => c.datePos === 'top' || c.datePos === 'bottom' ? c.datePos : FORMATS[c.fmt]?.datePos || 'top';
export const signOf = c => !(c.signTxt || '').trim() || c.grp ? '' : c.sg || '';   // 159차 (12-03 앤드류): 단계 쓰기(기본 · 디자인)는 서명이 날짜 · 장소 줄에 같이 (grpSign)   // 158차: 디자인 단계 쓰기(grp)는 서명 켜면 그 틀의 서명 자리에 (기본 글은 날짜 줄에 붙어서 여기선 빈칸)
export const grpSign = c => c && c.grp && c.sgOn && (c.signTxt || '').trim() ? c.signTxt.trim() : '';   // 160-1: 늘 문자열 (예전 카드에서 undefined → vset 홈 멈춤)   // 153차: 서명도 날짜 · 장소 줄에 (한 덩어리로 같이 움직여요)
// 글자 크기 5단계 · 줄 간격 3단계 · 위아래 5자리
export const SIZE5 = ['xs', 's', 'm', 'l', 'xl'];
export const LH = { s: .86, m: 1, l: 1.16 };
export const V5 = ['t', 'tm', 'm', 'bm', 'b'];
const DL = { xs: 2.5, s: 2.8, m: 3.4, l: 4.2, xl: 4.8 };   // 날짜 줄 · 서명 크기 (cqw)


// ── 글포맷 ────────────────────────────────────────────────
// 장마다 배경 · 글 위치를 따로 둘 수 있어요 (c.pst[i]). 없으면 카드 값 (글꼴 · 크기 · 날짜는 늘 카드 전체)
export const pageBg = (c, i) => c.pst?.[i]?.bg || c.bg;
export const pageAlign = (c, i) => c.pst?.[i]?.align || c.align || {};
const PH_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="15" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m18 15-4-4-8 8"/><path d="M21 3v6M18 6h6"/></svg>';
// 직접 고른 색(hex): 밝은 색이면 글이 어둡게
const lum = h => { if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + [...h.slice(1)].map(x => x + x).join('');   // #fff 같은 짧은 색도
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return .2126 * r + .7152 * g + .0722 * b; };
export const inkOn = hex => lum(hex) > .62 ? '#1E1D1B' : '#fff';
export const hexBg = hex => ({ id: 'hex', name: '직접 색', css: hex, tone: hex, ink: inkOn(hex), dim: ['all', '0,0,0', 0] });
// 딤: 약(배경마다 정해 둔 딤) · 중 · 강. 중 · 강은 검게 한 겹 더 덮어요
export const dimLv = d => d === 'd0' ? 0 : d === 'd3' ? 3 : d === 'd2' ? 2 : 1;   // 155차: d0 = 끔
const EXTRA = { 0: 0, 1: 0, 2: .2, 3: .4 };
// 사진 키우기 (b.z 1~2배, 줄이기는 없어요): 꽉 채운 크기에서 그만큼 크게. 칸(가로:세로 = 1:ar)보다 옆으로 긴 사진은 높이 기준
export const zoomOf = b => Math.max(1, Math.min(2, +b?.z || 1));
export const zoomCss = (b, ar) => { const z = zoomOf(b); if (z === 1 || !b.w || !b.h) return ''; const p = (z * 100).toFixed(1) + '%'; return `;background-size:${b.w / b.h > 1 / ar ? 'auto ' + p : p + ' auto'}`; };
// 색 배경 노이즈: 한 번 만든 고운 점 그림을 깔아요 (약 · 중 · 강 = 진하기). 저장 이미지에도 그대로 들어가요
let grainPng = '';
const grainUrl = () => {
  if (grainPng || typeof document === 'undefined') return grainPng;
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d'), im = x.createImageData(n, n), r = rng(20261030);
  for (let i = 0; i < n * n; i++) { const v = r() < .5 ? 0 : 255; im.data.set([v, v, v, Math.round(r() * 46)], i * 4); }
  x.putImageData(im, 0, 0); return (grainPng = cv.toDataURL('image/png'));
};
const GR_OP = [0, .35, .5, .7];   // 11-04: 2단계가 강해서 전체를 낮췄어요 (새 중간 ≈ 예전 약)
const grainLayer = cb => { const lv = grainLv(cb); return lv ? `<div class="bgi grn" style="background-image:url(${grainUrl()});background-size:24cqw;opacity:${GR_OP[lv]}"></div>` : ''; };
function bgLayer(c, page, pages) {
  const cb = pageBg(c, page), b = cb?.id === 'hex' && cb.hex ? hexBg(cb.hex) : findBg(cb?.id);
  const { layer, ink } = dimCss(b, cb?.dim === 'light' ? 'light' : 'dark');
  let dim = layer;   // 그라데이션도 배경마다 정해 둔 딤을 깔아 글이 잘 읽혀요
  if (b.photo && cb?.dim !== 'light') {   // 내 사진 · 영상인 장: 사진이 주인공이라 글이 놓인 쪽만 어둡게
    const v = { tm: 't', bm: 'b' }[pageAlign(c, page).v] || pageAlign(c, page).v || 'b';
    dim = v === 'm' ? 'rgba(0,0,0,.28)' : `linear-gradient(${v === 't' ? '180deg' : '0deg'}, rgba(0,0,0,.52), rgba(0,0,0,.1) 62%)`;
  }
  if (cb?.dim === 'd0') dim = 'transparent';   // 155차: 딤 끔
  const shift = pages > 1 ? page / (pages - 1) : .5;
  let base = '';
  if (b.photo) {   // 내 사진: 고른 위치 그대로 (장으로 나뉘어도). 카드 필터 · 노이즈를 건 사진으로
    const fid = fidOf(c), u = bgUrl(cb, fid);
    base = u ? `<div class="bgi ph" data-fk="${keyOf(cb, fid)}" style="background-image:url(${u});background-position:${cb.x ?? 50}% ${cb.y ?? 50}%${zoomCss(cb, arOf(c))}"></div>`
      : `<div class="bgi ph none"></div><button class="phadd" type="button" aria-label="사진 고르기">${PH_ICON}</button>`;   // 아직 사진이 없는 장
    if (u && cb.vd) base += '<canvas class="bgv"></canvas>';   // 영상: 커버 위에서 재생 (재생 중인 카드만 그려요)
  }
  else if (b.img) base = `<div class="bgi" style="background-image:url(${b.img});background-position:50% ${Math.round(shift * 100)}%"></div>`;
  else if (b.code) base = `<canvas class="bgc" data-code="${b.code}" data-seed="${cb.seed || 1}" data-shift="${shift}"${cb.pal != null ? ` data-pal="${cb.pal}"` : ''}${cb.ap ? ` data-ap="${cb.ap}"` : ''}${cb.dir ? ` data-dir="${cb.dir}"` : ''}${b.code === 'glyph' ? ` data-lt="${glyphLetters(cardText(c)).join('')}"` : ''}${c.grp ? ` data-gr="${grainLv(cb)}"` : cb.grain === false ? ' data-gr="0"' : ''}></canvas>`;   // 161-2차: 단계 쓰기 아트는 노이즈 칩(기본 끔) 그대로
  else base = `<div class="bgi" style="background:${b.css}"></div>${grainLayer(cb)}`;   // 색 배경도 노이즈 (사진은 사진에 구워 넣어요)
  const gfx = b.photo && GRAPHIC.has(c.filter) && cb?.dim !== 'light' ? '<div class="dimL" style="background:rgba(0,0,0,.18)"></div>' : '';   // 그래픽 필터는 점이 굵어 글 뒤를 조금 더
  const ex = EXTRA[dimLv(cb?.dim)];
  let tink = (b.img || b.code || b.photo || cb?.dim === 'light') ? ink : b.ink;
  if (ex >= .4 && tink !== '#fff') tink = '#fff';   // 파스텔 · 밝은 색도 딤 강이면 흰 글
  const more = ex ? `<div class="dimL" style="background:rgba(0,0,0,${ex})"></div>` : '';   // 딤은 늘 어둡게 덮어요 (앤드류 10-28)
  if (b.code === 'slit' && cb?.dim !== 'light') { const sl = slitLayer(c, page, shift, cb.seed || 1, ex, cb); return { html: base + sl.html + more, ink: sl.ink, bink: sl.bink }; }
  if (b.code === 'fractal' && cb?.dim !== 'light') { const lt = fractalLight(cb.seed || 1, cb.pal, cb.ap) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 프랙탈 패턴 (107차)
  if (b.code === 'plasma' && cb?.dim !== 'light') { const lt = plasmaLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 플라즈마 (106차): 글 둘레는 셰이더가 글자색에 맞춰 옅게
  if (b.code === 'glyph' && cb?.dim !== 'light') { const lt = glyphLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 글리프 콜라주 (143차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'valley' && cb?.dim !== 'light') { const lt = valleyLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 앱스트랙트 밸리 (132차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'rail' && cb?.dim !== 'light') { const lt = railLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#16161a' : '#fff' }; }   // 컬러 레일 (242차, 앤드류): 글자에 아웃터 글로우 + 드롭 섀도를 기본으로
  if (b.code === 'segflow' && cb?.dim !== 'light') { const lt = segLight(cb.seed || 1, cb.pal); return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: ex >= .4 ? '#fff' : segInk(cb.seed || 1, cb.pal) }; }   // 세그먼트 플로우 (252차): 제목은 색 조합의 가장 밝은(밝은 바탕은 가장 짙은) 색 + 글로우 · 그림자, 받침 없이
  if (b.code === 'bands' && cb?.dim !== 'light') return { html: base + `<div class="dimL" style="background:${dim}"></div>` + more + '<i class="fsh dg"></i>', ink: tink };   // 오로라 커튼: 12-16 가운데 딤 뺌 → 글로우 · 그림자
  if (b.code === 'mist' && cb?.dim !== 'light') return { html: base + more + '<i class="fsh d"></i>', ink: '#fff' };   // 미스트 리지 (234차): 받침 없이 글자 그림자만
  if (b.code === 'seafield' && cb?.dim !== 'light') return { html: base + more + '<i class="fsh d"></i>', ink: '#fff' };   // 씨 필드 (230차): 받침 없이 글자 그림자만
  if (b.code === 'pwave' && cb?.dim !== 'light') return { html: base + more + '<i class="fsh d"></i>', ink: '#fff' };   // 파티클 웨이브 (226차): 받침 없이 글자 그림자만
  if (b.code === 'smear' && cb?.dim !== 'light') { const lt = smearLight(cb.seed || 1, cb.pal); return { html: base + more + '<i class="fsh d"></i>', ink: lt ? '#1E1B18' : '#fff' }; }   // 웨이브 스미어 (182차): 받침 없이 그림자만
  if (b.code === 'gshape' && cb?.dim !== 'light') return { html: base + more + '<i class="fsh d"></i>', ink: '#fff' };   // 그라데이션 셰이프 (167차): 받침 없이 글자 그림자만
  if (b.code === 'orb' && cb?.dim !== 'light') { const lt = orbLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 루미너스 스피어 (131차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'crain' && cb?.dim !== 'light') { const lt = crainLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 코드 레인 (130차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'fold' && cb?.dim !== 'light') { const lt = foldLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 크롬 폴드 (129차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'swarm' && cb?.dim !== 'light') { const lt = swarmLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 스웜 (128차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'dotw' && cb?.dim !== 'light') { const lt = dotwLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 도트 웨이브 (127차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'cloud' && cb?.dim !== 'light') { const lt = cloudLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 클라우드 텍스처 (126차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'float' && cb?.dim !== 'light') { const lt = floatLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 플로팅 셰이프 (125차): 글 뒤를 가리지 않고 글자에 옅은 그림자만
  if (b.code === 'liquid' && cb?.dim !== 'light') { const lt = liquidLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 리퀴드 (124차): 글 뒤를 가리지 않고 글자에 옅은 그림자만 (app.css .fsh)
  if (b.code === 'field' && cb?.dim !== 'light') { const lt = fieldLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'l' : 'd'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 컬러 필드 (123차): 글 뒤를 가리지 않고 글자에 아주 옅은 그림자만 (app.css .fsh)
  if (b.code === 'lens' && cb?.dim !== 'light') { const lt = lensLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 웨이브 렌즈 (122차): 원 안 직선을 옅게 그려요
  if (b.code === 'blob' && cb?.dim !== 'light') { const lt = blobLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 컬러 블롭 (120차): 전체 채도 · 밝기 폭을 그릴 때 낮춰요
  if (b.code === 'city' && cb?.dim !== 'light') { const lt = cityLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 3D 시티 (118차): 전체 채도 · 밝기 폭을 그릴 때 낮춰요
  if (b.code === 'spec' && cb?.dim !== 'light') { const lt = specLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 스펙트럼 커브 (117차): 전체 채도 · 밝기 폭을 그릴 때 낮춰요
  if (b.code === 'wint' && cb?.dim !== 'light') { const lt = wintLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 웨이브 인터퍼런스 (116차): 전체 밝기 폭을 그릴 때 낮춰요
  if (b.code === 'bmod' && cb?.dim !== 'light') { const lt = bmodLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 블록 모더니즘 (114차): 전체 채도 · 밝기 폭을 그릴 때 낮춰요
  if (b.code === 'ccomp' && cb?.dim !== 'light') { const lt = ccompLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 큐브 컴포지션 (113차): 글 둘레는 그릴 때 채도 · 대비를 낮춰요
  if (b.code === 'cube' && cb?.dim !== 'light') { const lt = cubeLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 미니멀 큐브 (111차): 글은 벽 위라 막 없이
  if (b.code === 'gband' && cb?.dim !== 'light') { const lt = gbandLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 그라데이션 밴드 (110차): 글 둘레는 그릴 때 수평선 색으로 옅게
  if (b.code === 'retro' && cb?.dim !== 'light') { const lt = retroLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 레트로 픽셀 (109차): 글 둘레는 그릴 때 픽셀을 옅게
  if (b.code === 'pixel' && cb?.dim !== 'light') { const lt = pixelLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 픽셀 체커 (105차): 글 둘레는 셰이더가 글자색에 맞춰 연하게
  if (b.code === 'mesh' && cb?.dim !== 'light') { const lt = meshLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 네온 메시 (104차): 가운데는 셰이더가 옅게 비워 둬요
  if (b.code === 'eclipse' && cb?.dim !== 'light') { const lt = eclipseLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 이클립스 링: 12-16 글 뒤 막 뺌 → 글로우 · 그림자
  if (b.code === 'tunnel' && cb?.dim !== 'light') { const lt = tunnelLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more, ink: lt ? '#1E1B18' : '#fff' }; }   // 라이트 터널 (101차)
  if (b.code === 'neon' && cb?.dim !== 'light') { const lt = neonLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 네온 플로우 (100차): 가운데는 셰이더가 비워 둬요
  if (b.code === 'swirl' && cb?.dim !== 'light') { const lt = swirlLight(cb.seed || 1, cb.pal) && ex < .4; return { html: base + more + `<i class="fsh ${lt ? 'lg' : 'dg'}"></i>`, ink: lt ? '#1E1B18' : '#fff' }; }   // 라이트 스월: 12-16 글 뒤 막 뺌 → 글로우 · 그림자
  return { html: base + `<div class="dimL" style="background:${dim}"></div>` + gfx + more, ink: tink };
}

// 슬릿스캔 (11-20): 글 뒤 띠가 밝으면 짙은 글 + 옅은 흰 막, 어두우면 흰 글 + 옅은 딤. 글이 놓인 쪽(위 · 가운데 · 아래)만 덮고, 가장자리는 비네트.
// 아래 날짜 줄 · 서명은 아래 띠 밝기로 따로 (bink). 딤 강(.4)이면 모두 흰 글
const SLIT_V = { t: [.06, .42], tm: [.16, .54], m: [.3, .7], bm: [.46, .84], b: [.58, .94] };
function slitLayer(c, page, shift, seed, ex, cb) {
  const ar = arOf(c), full = 16 / 9, v = pageAlign(c, page).v || 'm', [a0, a1] = SLIT_V[v] || SLIT_V.m;
  const toFull = y => (Math.max(0, full - ar) * shift + Math.min(ar, full) * y) / full;   // 카드 세로 자리 → 9:16 원본 자리
  const dark = slitLum(seed, toFull(a0), toFull(a1), cb?.pal, cb?.ap) > .62 && ex < .4;
  const bDark = (v === 'b' || v === 'bm') ? dark : slitLum(seed, toFull(.86), toFull(.95), cb?.pal, cb?.ap) > .62 && ex < .4;
  const col = dark ? '255,255,255' : '10,8,14', k = dark ? .3 : .38;
  const veil = v === 'm' ? `radial-gradient(ellipse 90% 55% at 50% 50%, rgba(${col},${k}) 0%, rgba(${col},${k * .45}) 55%, rgba(${col},0) 100%)`
    : `linear-gradient(${v === 't' || v === 'tm' ? '180deg' : '0deg'}, rgba(${col},${k}) ${v.length > 1 ? 8 : 0}%, rgba(${col},${k * .42}) 46%, rgba(${col},0) 74%)`;
  const vig = `radial-gradient(120% 95% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${dark && bDark ? .16 : .34}) 100%)`;
  return { html: `<div class="dimL" style="background:${veil}"></div><div class="dimL" style="background:${vig}"></div>`, ink: dark ? '#1E1B18' : '#fff', bink: bDark ? '#1E1B18' : '#fff' };
}

function text(c, { edit = false } = {}) {
  const el = document.createElement('div');
  el.className = 'cd text' + (FORMATS[c.fmt]?.cls ? ' ' + FORMATS[c.fmt].cls : '') + (edit ? ' edit' : '');
  const fo = fontOf(c.font);
  const pages = (c.pages?.length ? c.pages : ['']).map(h => soft(h, edit));
  const dp = infoPos(c), sg = signOf(c), dl = ((DL[c.size] || DL.m) * fo.k).toFixed(3);
  const info = FORMATS[c.fmt]?.tools?.bg === 'combo' ? '' : esc([dateOn(c) ? dateLine(c.date) : '', placeOn(c) ? c.place.trim() : '', grpSign(c)].filter(Boolean).join(' · '));
  const ff = fontCssOf(fo).replace(/"/g, '&quot;'), ls = fo.id === 'sans' ? '' : ';letter-spacing:.04em';
  shape(el, arOf(c));
  const ex = c.ex?.t || (FORMATS[c.fmt] || FORMATS.text).sample.pages[0].replace(/<[^>]+>/g, '');
  const capc = c.fmt !== 'text' && capOn(c);   // 148차: 아트 제목글 = 크게(카드 폭 70~80%) + 효과 · 모션
  if (capc) el.classList.add('capc');   // 새 카드마다 고른 질문 · 문장 (prompts.js)
  const tt = c.grp && c.tOn !== false ? (c.ttl || '').trim() : '';   // 154차: 기본 글쓰기 제목 (체크하면 카드에, 내용의 1.4배)
  const non = c.grp && c.nOn === false && (!!tt || c.tOn === false);   // 내용 체크를 끄면 카드엔 제목만 (제목이 없으면 내용 그대로) · 173-5차: 둘 다 끄면 글 없음
  // 157차 (앤드류): 효과 · 모션은 아트와 기본 글쓰기가 같은 방식. 제목과 내용이 같은 효과 · 모션 (제목 먼저, 내용 0.3초 뒤) + 재생 방식 data-mp
  const mov = capc || !!c.grp, fa = mov ? ` data-fx="${capc ? tfxOf(c) : c.tfx || ''}" data-mo="${capc ? tmoOf(c) : c.tmo || ''}"` : '';
  el.classList.toggle('mvx', mov); if (mov && c.tmp) el.dataset.mp = c.tmp; else delete el.dataset.mp;
  el.classList.toggle('hast', !!tt); el.classList.toggle('non', non); el.classList.toggle('bigt', c.fmt !== 'text' && non);   // 161차: 아트 단계 쓰기 = 제목만 카드에 크게
  el.innerHTML = pages.map((h, i) => {
    const { html, ink, bink } = bgLayer(c, i, pages.length);
    const date = info ? `<div class="dt ${dp === 'top' ? 'dup' : 'ddn'}" style="text-align:${dhOf(c)};font-size:${dl}cqw;font-family:${ff}${ls}">${info}</div>` : '';   // 날짜 줄도 카드 글꼴 · 글자 크기를 따라가요 (글꼴마다 크기 보정)
    const sig = sg ? `<div class="sgn" data-h="${sg}" style="font-size:${dl}cqw;font-family:${ff}${ls}">${esc(c.signTxt)}</div>` : '';   // 서명: 모든 장 맨 아래
    return `<section class="pg${sg ? ' hsg' : ''}" data-i="${i}" style="color:${c.ink || ink};--dl:${dl}cqw${bink && !c.ink ? `;--bink:${bink}` : ''}">${html}
      <div class="tx${pageAlign(c, i).x != null ? ' fr' : ''}" data-k="${fo.k}" data-sz="${SIZES[c.size] || SIZES.m}" data-szk="${c.size || 'm'}" data-v="${pageAlign(c, i).v || 'm'}" style="${pageAlign(c, i).x != null ? `--dx:${+pageAlign(c, i).x || 0};--dy:${+pageAlign(c, i).y || 0};` : ''}font-family:${ff};line-height:${(fo.lh * (LH[c.lh] || 1)).toFixed(3)};letter-spacing:${fo.ls || 'normal'};text-align:${{ l: 'left', c: 'center', r: 'right' }[pageAlign(c, i).h || 'l']}${c.bold ? ';font-weight:700' : ''}">
        ${dp === 'top' && i === 0 ? date : ''}${tt && i === 0 ? `<div class="ttl"${fa}>${esc(tt)}</div>` : ''}
        <div class="body" ${edit ? 'contenteditable="true" spellcheck="false" autocapitalize="off"' : ''} data-ph="${i === 0 ? esc(ex) : '이어서 써 보세요'}"${mov ? `${fa} style="--tg:${toneOf(c)}"` : ''}>${h}</div>
        ${dp === 'bottom' && i === pages.length - 1 ? date : ''}
      </div>${sig}</section>`;
  }).join('');
  el.classList.toggle('empty', !tt && !pages.join('').replace(/<[^>]+>/g, '').trim() && !pages.join('').includes('class="stk"'));
  hydrate(el);
  return el;
}

// 글이 넘치면 그 장이 아래로 길어지고(쓰는 동안 한 장),
// 저장할 때 줄 단위로 여러 장으로 나눠요. 쓰는 화면에서는 나뉠 자리에 점선을 그어 둬요
// 글이 놓인 줄들(위 · 아래 위치). 글자 · 그림 · 날짜 줄을 모아 겹치는 것끼리 한 줄로
export function lines(root) {
  const top = root.getBoundingClientRect().top, boxes = [];
  const add = r => { if (r.height > 1) boxes.push([r.top - top, r.bottom - top]); };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (!n.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); [...r.getClientRects()].forEach(add); }
  root.querySelectorAll('.o svg, .dt').forEach(e => add(e.getBoundingClientRect()));
  boxes.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [t, b] of boxes) {
    const l = out[out.length - 1];
    if (l && t < l[1] - (b - t) * .5) l[1] = Math.max(l[1], b); else out.push([t, b]);
  }
  return out;
}
// 줄들을 한 장 높이(avail)에 맞게 나눈 시작 위치들
export function starts(ls, avail) {
  const s = [0]; let base = 0;
  for (const [t, b] of ls) if (b - base > avail && t > base) { base = t; s.push(t); }
  return s;
}
// 내 사진은 늘 4:5 한 장 크기로 깔아요. 긴 장은 저장할 때 나뉘는 자리마다 같은 사진을 한 장씩 (쓰는 화면 = 저장 결과)
function photoTiles(pg, tx) {
  pg.querySelectorAll('.bgi.ph.more').forEach(b => b.remove());
  const ph = pg.querySelector('.bgi.ph'); if (!ph) return;
  const W = pg.offsetWidth, H = W * (+pg.closest('.cd')?.dataset.ar || 1.25);
  ph.style.height = pg.classList.contains('long') ? H + 'px' : '';
  if (!pg.classList.contains('long')) return;
  const cs = getComputedStyle(tx), pad = parseFloat(cs.paddingTop);
  starts(lines(tx).map(([t, b]) => [t - pad, b - pad]), H - pad - parseFloat(cs.paddingBottom)).slice(1).forEach(off => {
    const m = ph.cloneNode(); m.classList.add('more'); m.style.top = (pad + off) + 'px'; ph.after(m);
  });
}
// 148차: 제목글을 가장 긴 줄이 글 칸 폭의 약 75%가 되게 키워요 (고른 크기가 기준, 최대 2.4배). 넘치면 줄여서 늘 한 장
function bigTitle(tx, over, node) {
  const body = node || tx.querySelector('.body'); if (!body || !body.textContent.trim()) return;
  const base = parseFloat(getComputedStyle(tx).fontSize) || 0, room = tx.clientWidth - parseFloat(getComputedStyle(tx).paddingLeft) - parseFloat(getComputedStyle(tx).paddingRight);
  if (!base || room <= 0) return;
  const widest = () => { const r = document.createRange(); r.selectNodeContents(body); const rows = new Map(); for (const q of r.getClientRects()) { if (q.width < 1) continue; const k = Math.round(q.top); rows.set(k, (rows.get(k) || 0) + q.width); } return Math.max(0, ...rows.values()); };
  const w = widest(); if (!w) return;
  // 149차 (앤드류): 크기 단계마다 가장 긴 줄이 카드 폭의 45 · 60 · 74 · 82 · 90%
  const cw0 = tx.clientWidth || room, goal = Math.min(cw0 * ({ xs: .45, s: .6, m: .74, l: .82, xl: .9 }[tx.dataset.szk] || .75), room * .98);
  let k = Math.max(.5, Math.min(3, goal / w));
  const cw = tx.clientWidth || 1, set = f => { tx.style.fontSize = (f / cw * 100).toFixed(3) + 'cqw'; };
  set(base * k);
  // 150차 (앤드류 아이폰: 제목글이 안 커져요): scrollHeight는 사파리에서 모션 · 효과 그림자까지 넘침으로 재서 계속 줄였어요 → 글 상자 높이(변형 · 그림자 빼고)로만 재요
  const cs = getComputedStyle(tx), tall = () => body.offsetHeight > tx.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) + 1;
  for (let n = 0; n < 12 && (tall() || widest() > room * .995) && k > .3; n++) { k *= .92; set(base * k); }
}
function fitText(el, c) {
  el.querySelectorAll('.pg').forEach(pg => {
    const tx = pg.querySelector('.tx'); if (!tx) return;
    pg.classList.remove('long', 'over'); pg.querySelectorAll('.brk').forEach(b => b.remove());
    // 가운데 정렬은 위로 넘친 부분이 재지지 않아서, 잴 때만 위에서부터 놓아요
    const jc = tx.style.justifyContent; tx.style.justifyContent = 'flex-start';
    tx.classList.add('msr');   // 174-1차: 자유 위치로 옮긴 만큼(변형)은 넘침으로 재지 않아요 (전엔 긴 장으로 바뀌어 위치가 풀렸어요)
    const over = () => tx.scrollHeight > tx.clientHeight + 1;
    // 글자 크기는 고른 그대로(중간 = 카드 폭의 6%). 저절로 줄이지 않고, 넘치면 장이 길어져 저장할 때 나뉘어요
    tx.style.fontSize = px((+tx.dataset.sz || 65) * (+tx.dataset.k || 1));
    if (el.classList.contains('capc')) bigTitle(tx, over);
    else if (el.classList.contains('bigt')) bigTitle(tx, over, tx.querySelector('.ttl'));
    if (over()) pg.classList.add('long');
    tx.style.justifyContent = jc; tx.classList.remove('msr');
    photoTiles(pg, tx);
    // 쓰는 화면: 저장할 때 나뉠 자리(줄 사이)에 점선. 저장과 같은 방법으로 재서 장 수가 같아요
    if (pg.classList.contains('long') && el.classList.contains('edit')) {
      const cs = getComputedStyle(tx), pad = parseFloat(cs.paddingTop), st = starts(lines(tx).map(([t, b]) => [t - pad, b - pad]), pg.offsetWidth * (+el.dataset.ar || 1.25) - pad - parseFloat(cs.paddingBottom));
      st.slice(1).forEach((off, k) => pg.insertAdjacentHTML('beforeend', `<div class="brk" style="top:${(pad + off - 4).toFixed(1)}px"><span>${k + 2}</span></div>`));
    }
  });
  if (c) { const lt = glyphLetters(cardText(c)).join(''); el.querySelectorAll('canvas.bgc[data-code=glyph]').forEach(cv => { cv.dataset.lt = lt; }); }   // 글리프 콜라주: 글을 고치면 그림 속 내 글자도
  el.querySelectorAll('canvas.bgc').forEach(cv => {
    const w = cv.clientWidth; if (!w) return;
    const k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * k), H = Math.min(Math.round(cv.clientHeight * k) || Math.round(W * 1.25), Math.round(W * 16 / 9));
    const key = [cv.dataset.seed, cv.dataset.shift, H, cv.dataset.gr, cv.dataset.pal, cv.dataset.lt, cv.dataset.ap, cv.dataset.dir].join();
    if (cv.width === W && cv.dataset.done === key) return;
    if (cv.width !== W || cv.height !== H) { let t = null; if (cv.dataset.done && cv.width && cv.height) { t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); } cv.width = W; cv.height = H; if (t) cv.getContext('2d').drawImage(t, 0, 0, W, H); }   // 180차: 크기를 바꿔도 이전 그림을 먼저 (다시 그리기가 실패해도 빈 카드가 안 돼요)
    drawCode(cv, +cv.dataset.seed, +cv.dataset.shift); cv.dataset.done = key;
  });
}

// 그리는 틀. 기본(글 + 포토)만 앱 안에 있고, 템플릿 틀은 저마다 폴더(app/new/tpl/<틀>/tpl.js)에 있어서 볼 때만 불러와요
export const FORMATS = {
  // 기본: 글 + 포토 (10-30 합침). 색 배경은 무료, 내 사진 · 영상은 저장 양에 따라 유료(결제 붙일 때). 필터는 사진 · 영상인 장에서만
  text: {
    id: 'text', name: '기본', info: '모든 길이 · 색 · 내 사진 · 영상', paid: false,
    tools: { photo: false, emo: true, page: true, shuf: 'code', filter: 'photo', style: true, font: true, bg: true, dp: true },
    sample: { pages: ['출근길에 버스를 한 대 놓쳤는데 덕분에 하늘을 오래 봤다. 오늘은 그걸로 됐다.'], bg: { id: 'g1', dim: 'dark' } },
    render: text, fit: fitText, rich: true,
  },
};
// 템플릿 틀이 같이 쓰는 공용 그리기 (장으로 쓰는 글 카드)
export { text as renderText, fitText };
// 틀 불러오기: 한 번만, 실패하면 이번에는 다시 안 해요 (빈 자리로 보여요)
const LOAD = {}, BAD = new Set(), FAILS = [];
export const onFail = f => FAILS.push(f);   // 틀 폴더가 없을 때 (템플릿 목록에서 빼요)
const css = href => new Promise(ok => { if (document.querySelector(`link[href="${href}"]`)) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = () => ok(); document.head.appendChild(l); });
export const failed = f => BAD.has(f);
export function ensure(f) {
  if (FORMATS[f]) return Promise.resolve(true);
  if (!/^[a-z0-9-]{2,40}$/.test(f || '') || BAD.has(f)) return Promise.resolve(false);
  return LOAD[f] ||= import(`../tpl/${f}/tpl.js`).then(async m => {
    const d = m.default; if (!d || typeof d.render !== 'function') throw new Error('bad template ' + f);
    if (d.css) await css(new URL(`../tpl/${f}/tpl.css`, import.meta.url).href);
    FORMATS[f] = { fit() {}, ...d, id: f }; return true;
  }).catch(e => { console.warn(e); BAD.add(f); delete LOAD[f]; FAILS.forEach(cb => cb(f)); return false; });
}
// 화면에 필요한 틀이 다 있는지 (없는 것 목록, 실패한 건 빼고)
export const missing = fmts => [...new Set(fmts)].filter(f => f && !FORMATS[f] && !BAD.has(f));
export const ORDER = ['rebus', 'art', 'text'];
// 피드 · 쓰기 위에 보이는 '종류 · 템플릿'
export const LABEL = { lineup: '포스터 · 라인업', lcd: '디자인 · 레트로 액정', rainwin: '이펙트 · 레이니 윈도우', rail: '아트 · 컬러 레일', singlecover: '포스터 · 싱글 커버', tcloud: '디자인 · 블롭 타이포', pastel: '이펙트 · 파스텔 시네마', mist: '아트 · 미스트 리지', impasto: '포스터 · 임파스토', trail: '디자인 · 트레일 타이포', premiere: '포스터 · 프리미어', seafield: '아트 · 씨 필드', cdream: '이펙트 · 코발트 드림', tdial: '디자인 · 타임 다이얼', naturezine: '포스터 · 네이처 진', archive: '포스터 · 아카이브 프린트', ribbon: '디자인 · 리본 타이포', bluehour: '이펙트 · 블루 아워', filmroll: '이펙트 · 필름 롤', skybloom: '이펙트 · 스카이 블룸', silenthour: '이펙트 · 사일런트 아워', spectra: '이펙트 · 스펙트라', mirrorbloom: '이펙트 · 미러 블룸', sequin: '이펙트 · 시퀸', liquidscan: '이펙트 · 리퀴드 스캔', smear: '아트 · 웨이브 스미어', pwave: '아트 · 파티클 웨이브', atelier: '이펙트 · 아틀리에', longshutter: '이펙트 · 롱 셔터', fragments: '이펙트 · 프래그먼츠', staticecho: '이펙트 · 스태틱 에코', repaint: '이펙트 · 리페인트', pattern: '이펙트 · 패턴 아스키', glow: '이펙트 · 컬러 글로우', lline: '디자인 · 라인 레터', dissolve: '디자인 · 디졸브 타이포', spiral: '디자인 · 스파이럴 타이포', sculpt: '디자인 · 워드 스컬프처', gshape: '아트 · 그라데이션 셰이프', text: '기본', mag: '포스터 · 필름 바이브', glyph: '아트 · 글리프 콜라주', rebus: '디자인 · 멤피스 타이포', art: '아트 · 오로라 커튼', hilite: '디자인 · 하이라이트 노트', slit: '아트 · 슬릿스캔', swirl: '아트 · 라이트 스월', neon: '아트 · 네온 플로우', tunnel: '아트 · 라이트 터널', eclipse: '아트 · 이클립스 링', mesh: '아트 · 네온 메시', pixel: '아트 · 픽셀 체커', retro: '아트 · 레트로 픽셀', gband: '아트 · 그라데이션 밴드', cube: '아트 · 미니멀 큐브', ccomp: '아트 · 큐브 컴포지션', valley: '아트 · 앱스트랙트 밸리', orb: '아트 · 루미너스 스피어', crain: '아트 · 코드 레인', fold: '아트 · 크롬 폴드', swarm: '아트 · 스웜', dotw: '아트 · 도트 웨이브', cloud: '아트 · 클라우드 텍스처', float: '아트 · 플로팅 셰이프', liquid: '아트 · 리퀴드', field: '아트 · 컬러 필드', lens: '아트 · 웨이브 렌즈', blob: '아트 · 컬러 블롭', city: '아트 · 3D 시티', spec: '아트 · 스펙트럼 커브', wint: '아트 · 웨이브 인터퍼런스', bmod: '아트 · 블록 모더니즘', plasma: '아트 · 플라즈마', fractal: '아트 · 프랙탈 패턴', pill: '디자인 · 그라데이션 필', dots: '디자인 · 서클 인덱스', wave: '디자인 · 웨이브 타이포', tower: '디자인 · 타이포 타워', symbol: '디자인 · 심볼 타이포', label: '디자인 · 라벨 콜라주', typer: '디자인 · 타이프라이터', vset: '디자인 · 비디오 세팅' };

export function blank(fmt, date) {
  const d = FORMATS[fmt];
  if (d?.blank) return { fmt, date, place: '', ...d.blank() };
  return { fmt, date, place: '', pages: [''], bg: { id: 'g1', dim: 'dark', seed: newSeed() }, align: { h: 'l', v: 'm' }, datePos: 'none', font: 'serif', size: 'm' };
}
export const sampleCard = (fmt, date) => ({ ...blank(fmt, date), ...structuredClone(FORMATS[fmt]?.sample || {}), ...(fmt !== 'text' ? { showDate: false } : {}), sample: true });   // 템플릿 예시엔 날짜 없음 (앤드류 11-20)

// 틀이 아직 없으면(불러오는 중 · 실패) 같은 비율의 빈 자리. 다 불러오면 그 자리에서 카드로 바뀌어요
function waitCard(c, opt) {
  const el = shape(document.createElement('div'), arOf(c)); el.className += ' cd wait'; el.style.aspectRatio = `1 / ${arOf(c)}`;
  ensure(c.fmt).then(ok => { if (!ok || !el.isConnected) return; const n = renderCard(c, opt); el.replaceWith(n); requestAnimationFrame(() => fitCard(n, c)); });
  return el;
}
// 한 덩어리 글로 쓰는 틀: 쓰는 중 낱말 사이 그림 붙이기 · 저장할 때 위아래 여백
export const placeObjects = (root, seed, fmt) => FORMATS[fmt]?.place?.(root, seed) || false;
export const rbMargins = (el, fmt) => FORMATS[fmt]?.margins?.(el) || [72, 72];
// 158차: 디자인 틀(색 조합 칩을 쓰는 한 덩어리 글)의 모션 재생 방식 = 반복 · 한 번 후 멈춤 · 한 번 후 사라짐. --mpd = 틀 모션 한 바퀴(초)
const MPD = { rebus: 3.6, hilite: 7, pill: 7, dots: 7, wave: 5.2, tower: 12, symbol: 3.2, label: 7, typer: 7, vset: 6, sculpt: 8, spiral: 24, dissolve: 7, lline: 10, ribbon: 9.6, trail: 2.8, tcloud: 7.2, lcd: 7 };
const MPI = { sculpt: .84, hilite: .84, dots: .84, label: .9, typer: .96 };   // 159차: 끝 프레임이 사라지는 모양 → 다 보이는 자리에서 멈춤
const isDsgF = c => { const f = FORMATS[c.fmt]; return !!f && !f.rich && f.tools?.bg === 'combo'; };
export function renderCard(c, opt) {
  if (!FORMATS[c.fmt]) return waitCard(c, opt);
  const el = FORMATS[c.fmt].render(c, opt || {});
  if (el && isDsgF(c)) { el.classList.add('dsg'); if (c.tmp) { el.dataset.mp = c.tmp; el.style.setProperty('--mpd', (MPD[c.fmt] || 6) + 's'); el.style.setProperty('--mpi', MPI[c.fmt] || 1); } else delete el.dataset.mp; }
  return el;
}
export function fitCard(el, c) { if (!el.classList.contains("wait")) { FORMATS[c.fmt]?.fit(el, c); multiPg(el, c); fontGate(el); } }
// 254차 (12-16 앤드류: 글자 모션이 두 번 버벅여요): 카드의 글꼴이 실제 글자로 다 받아진 뒤에 모션을 시작해요 (도중에 글꼴이 바뀌며 튀지 않게).
// 카드마다 한 번만 · 1.5초가 지나면 그냥 시작해요
function fontGate(el) {
  if (el._fg || typeof document === 'undefined' || !document.fonts) return;
  const ns = [...el.querySelectorAll('[data-mo]')].filter(n => n.dataset.mo); if (!ns.length) return;
  el._fg = 1; el.classList.add('fwait');
  const go = () => el.classList.remove('fwait');
  try {
    const ps = ns.map(n => { const s = getComputedStyle(n); return document.fonts.load(`${s.fontStyle} ${s.fontWeight} 40px ${s.fontFamily}`, (n.textContent || 'A').slice(0, 300)); });
    Promise.race([Promise.all(ps), new Promise(r => setTimeout(r, 1500))]).then(go, go);
  } catch { go(); }
}
// 176-3차 (12-09 앤드류): 일반 글이 카드 2장 이상이면 폰트 이펙트 · 모션은 쉬어요 (고른 값은 그대로, 1장이 되면 다시)
// 176-4차: 아트(단계 쓰기)도. 쓰는 화면에서 잰 결과를 카드에 적어 두고(c.mpg), 홈 · 저장 이미지처럼 장을 나눠 그릴 때도 그대로 쉬어요
export const isMulti = (el, c) => !!c.grp && !!el && el.classList.contains('text') && FORMATS[c.fmt]?.tools?.bg !== 'combo' && (el.querySelectorAll('.pg').length > 1 || !!el.querySelector('.pg.long'));
function multiPg(el, c) {
  if (!c.grp || !el.classList.contains('text')) return;
  const live = isMulti(el, c), ed = el.classList.contains('edit');
  if (ed) { if (live) c.mpg = 1; else delete c.mpg; }
  const m = live || (!ed && !!c.mpg);
  el.classList.toggle('mpg', m); if (m) el.querySelectorAll('[data-fx],[data-mo]').forEach(e => { e.dataset.fx = ''; e.dataset.mo = ''; });
  if (m) el.querySelectorAll('.tx').forEach(t => { t.dataset.v = 't'; t.classList.remove('fr'); t.style.removeProperty('--dx'); t.style.removeProperty('--dy'); });   // 176-6차: 글이 2장 이상이면 위에서 시작 (골라 둔 위치는 카드에 그대로)
}
// 줄(div·h2·h3·li)과 <br>은 줄바꿈으로: 요약 글에서 줄끼리 붙지 않게
const plain = h => { const d = document.createElement('div'); d.innerHTML = (h || '').replace(/<br\s*\/?>|<\/(div|h2|h3|li|p)>/gi, m => m + '\n'); return d.textContent; };
// 146차 (11-27 앤드류): 아트 · 포스터 = 카드엔 제목글만, 내용글 · 좋은글은 카드 아래 (저장 이미지엔 카드만). 디자인 · 기본은 지금처럼 글이 카드에
export const isCap = c => !!c && c.fmt !== 'text' && !c.grp && (Array.isArray(c.pages) || c.fmt === 'mag' || c.fmt === 'archive' || c.fmt === 'naturezine' || c.fmt === 'premiere' || c.fmt === 'impasto' || c.fmt === 'singlecover' || c.fmt === 'lineup');   // 161차: 단계 쓰기 아트(grp)는 기본 글쓰기처럼 제목 · 내용
export const capOn = c => isCap(c) && (!!c.cap || c.note != null || !!c.quote);   // 새 방식으로 쓴 카드 (예전 카드는 카드 글을 그대로 아래에)
// 148차 (11-27 앤드류): 아트 제목글 효과 12 · 모션 12. 은은하게 · 튀지 않게. 틀마다 기본 조합, 셔플이 바꿔요 (고른 뒤엔 그대로).
// 모션은 홈 가운데 카드(.fi.play)와 쓰기메인에서만 움직이고, 저장 이미지는 다 나타난 모습
export const TFX = [['', '기본'], ['glow', '은은한 글로우'], ['soft', '부드러운 그림자'], ['line', '얇은 외곽선'], ['hollow', '속 빈 글자'], ['show', '그림 비침'], ['grad', '그림 색 그라데이션'], ['grain', '그레인'], ['ink', '잉크 번짐'], ['dual', '이중 겹침'], ['rim', '빛 테두리'], ['glass', '유리']];
export const TMP = [['', '반복'], ['stop', '한 번 후 멈춤'], ['hide', '한 번 후 사라짐']];   // 157차: 모션 재생 방식
export const TMO = [['', '없음'], ['fade', '페이드'], ['rise', '천천히 떠오르기'], ['settle', '내려앉기'], ['focus', '블러에서 또렷하게'], ['chars', '한 글자씩 페이드'], ['type', '타자'], ['seep', '스며들기'], ['near', '다가오기'], ['breath', '숨쉬기'], ['track', '자간 펼치기'], ['sheen', '빛 지나가기']];
export const FX_SOFT = ['glow', 'soft', '', 'show', 'glass', 'rim'], MO_SOFT = ['fade', 'rise', 'focus', 'seep', 'near', 'track', 'chars'];
const hashS = s => [...String(s)].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
export const tfxOf = c => c.tfx ?? FX_SOFT[hashS(c.fmt) % FX_SOFT.length];
export const tmoOf = c => c.tmo ?? MO_SOFT[hashS(c.fmt + 'm') % MO_SOFT.length];
export const firstLine = t => { const s = String(t || '').trim().split(/\n+/)[0] || ''; const m = s.match(/^.+?[.!?。！？](?=\s|$)/); return (m ? m[0] : s).slice(0, 80); };
export const cardText = c => c.pages ? c.pages.map(plain).join('\n') : plain(rebusHtmlOf(c));
// 피드 바탕에 은은하게 번지는 색: 카드의 대표 색
export function toneOf(c) {
  const own = FORMATS[c.fmt]?.tone?.(c); if (own) return own;
  if (c.bg?.id === 'hex' && c.bg.hex) return c.bg.hex;
  const b = findBg(c.bg?.id);
  if (b.photo) return c.bg.tone || b.tone;
  return b.tone || (b.css.match(/#[0-9a-fA-F]{6}/g) || ['#444444'])[b.css.startsWith('#') ? 0 : 1] || '#444444';
}
