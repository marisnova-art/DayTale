// 갖고 싶은 하루 · 모바일 1차: 피드 → 포맷 고르기 → 쓰기 → 완료·저장
import { aiArtOf, apFrom } from './aiart.js';
import { ic } from './icons.js';
import * as S from './store.js';
import { exampleText, quoteText, dayQuestion } from './prompts.js';
import { FORMATS, ORDER, LABEL, ensure, missing, blank, sampleCard, renderCard, fitCard, cardText, isCap, capOn, firstLine, RATIO3, TFX, TMO, TMP, FX_SOFT, MO_SOFT, tfxOf, tmoOf, newSeed, placeObjects, dateChip, weekday, toneOf, pageBg, AR, RATIOS, arOf, dateOn, placeOn, infoPos, signOf, SIZE5, V5, dimLv, inkOn, dateLine, DATE_FMT, zoomOf, zoomCss, lines, starts } from './formats.js';
import { FREE, G12, KIND, find as findBg, drawCode, PERF, RAIL_PAL, SEG_PAL, SMEAR_PAL, PW_PAL, SF_PAL, MR_PAL, GSHAPE_PAL, AURORA_PAL, SLIT_PAL, FRACTAL_PAL, SWIRL_PAL, NEON_PAL, TUNNEL_PAL, ECLIPSE_PAL, MESH_PAL, PIXEL_PAL, RETRO_PAL, GBAND_PAL, CUBE_PAL, CCOMP_PAL, BMOD_PAL, WINT_PAL, SPEC_PAL, CITY_PAL, BLOB_PAL, LENS_PAL, FIELD_PAL, LIQUID_PAL, FLOAT_PAL, CLOUD_PAL, DOTW_PAL, SWARM_PAL, FOLD_PAL, CRAIN_PAL, ORB_PAL, VALLEY_PAL, GLYPH_PAL, PLASMA_PAL } from './bg.js';
import { buildPages, saveImages } from './export.js';
import { saveCard, pill, pillOff } from './save.js';
import * as A from './account.js';
import * as Y from './sync.js';
import { clean, offsetsOf, rangeAt } from './rich.js';
import { FONTS, fontOf, fontCssOf } from './fonts.js';
import { NAMES as STK, hydrate, preloadAll } from './stickers.js';
import * as P from './photos.js';
import { FILTERS, filterOf, fidOf, grainLv, srcOf, thumb as fthumb } from './filters.js';
import * as V from './video.js';
import { LOGO } from './logo.js';
import { weather as wxNow, paint as paintMood, panelCss, MODES as BG_MODES, mode as bgMode, reset as resetMood, PAGE_G, PAGE_S } from './mood.js';
import * as T from './templates.js';
import { COMBOS, comboOf, paintCombo, isHex } from './combo.js';
import * as PC from './pc.js';
const TPL = T;   // 함수 안에서 T를 다른 뜻(달 · 길이)으로 쓰는 곳용

const app = document.getElementById('app');
const HOME_START = [['last', '마지막에 본 보기'], ['1', '1열'], ['2', '2열'], ['cal', '캘린더']];
{ const h = S.pref('homeStart', '1'),   /* 152차 (앤드류): 기본 = 1열 홈 */ put = (k, v) => S.pref(k) !== v && S.setPref(k, v); if (h === 'cal') put('homeCal', true); else if (h === '1' || h === '2') { put('homeCal', false); put('cols', +h); } }   // 11-12: 앱을 열 때만
const stillBg = () => document.documentElement.classList.toggle('still', S.pref('bgMotion', true) === false); stillBg();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function toast(msg) { pill(msg); }   // 11-06: 아래 흰 알림은 없애고, 모든 알림은 위 가운데 상태 알림 하나로
const soon = () => toast('다음 단계에서 열려요');

// 목록 시트 (10-23 UI 키트): 위에 흐린 제목, 묶음마다 둥근 카드, 지우기는 빨간색으로 따로. 바깥을 누르면 닫혀요
let lockN = 0, lockY = 0;
// 11-12 74차: 시트가 열린 동안 뒤 화면 멈추기. 예전처럼 body를 고정(position:fixed)하면 페이지가 '스크롤 없는 화면'이 되고,
// 아이폰 홈 화면 앱은 그때 화면 바닥을 시계 줄 높이만큼 위로 잡아요(시트 아래 틈). 그래서 페이지는 그대로 두고 손가락 · 휠 스크롤만 막아요
const canScroll = (el, stop) => { for (; el && el !== stop; el = el.parentElement) { const o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true; } return false; };
const noScroll = e => { if (e.touches && e.touches.length > 1) return; if (!canScroll(e.target, document.body)) e.preventDefault(); };
function lockBg() { if (lockN++) return; lockY = scrollY; addEventListener('touchmove', noScroll, { passive: false }); addEventListener('wheel', noScroll, { passive: false }); }
function unlockBg() { if (!lockN || --lockN) return; removeEventListener('touchmove', noScroll); removeEventListener('wheel', noScroll); hdHold = performance.now() + 120; if (Math.abs(scrollY - lockY) > 1) scrollTo(0, lockY); }
let sheetBack = null;   // 11-12: 목록 시트에서 연 다음 시트가 돌아갈 곳
function sheet(head, groups0) {
  const mk = typeof groups0 === 'function' ? groups0 : () => groups0, groups = mk();   // 함수로 주면 돌아올 때 새 값(메모 수 등)으로 다시 그려요
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  const all = groups.flat();
  bg.innerHTML = `<div class="sheet"><div class="grab"></div>${head ? `<p class="sh">${esc(head)}</p>` : ''}${groups.map(g => `<div class="grp">${g.map(it => `<button class="it${it.red ? ' red' : ''}${it.on ? ' on' : ''}" data-i="${all.indexOf(it)}">${ic(it.icon, 'i-' + it.icon)}${it.label}</button>`).join('')}</div>`).join('')}</div>`;
  let shut = false;
  const close = () => { if (shut) return; shut = true; bg.classList.add('out'); unlockBg(); setTimeout(() => bg.remove(), 300); };
  bg.addEventListener('click', e => { const b = e.target.closest('.it'); if (!b && e.target.closest('.sheet')) return; close(); if (b) { sheetBack = () => sheet(head, mk); try { all[+b.dataset.i].run(); } finally { setTimeout(() => { sheetBack = null; }, 0); } } });
  lockBg(); document.body.appendChild(bg);
}

// 템플릿 견본 칸 (11-06 템플릿 틀): 정지 그림(t.thumb)이 있으면 그림만, 없으면 진짜 카드. 1,000개가 넘어도 목록이 가볍게.
// 92차 (앤드류): 템플릿 칸은 진짜 카드로, 칸마다 랜덤 씨앗 = 볼 때마다 다른 색 조합 · 그림 (칸은 화면 가까이 올 때만 그려요)
// 정지 그림 칸은 화면 가운데 하나만 진짜 카드로 바꿔 움직여요 (liveMid → liveThumb). bare = 글 없이(아트), r45 = 4:5로
function tplTile(host, t, bare = true, r45 = false) {
  if (!host || !t) return;
  host.querySelectorAll(':scope > .cd, :scope > img.tth').forEach(x => x.remove());   // 잠금 표시 등은 그대로
  const rnd = host._rnd ||= newSeed();
  if (t.thumb && !host._live && !rnd) { Object.assign(host.dataset, { th: t.id, bare: bare ? 1 : 0, r45: r45 ? 1 : 0 }); host.insertAdjacentHTML('beforeend', `<img class="tth" src="${esc(t.thumb)}" alt="" loading="lazy" decoding="async">`); return; }
  const c = T.exCard(t, 0, bare, rnd); if (r45 && c.ratio) c.ratio = '45'; mount(host, c);
}
let liveTh = null;
function liveThumb(list) {
  const H = innerHeight, W = innerWidth; let best = null, bd = 1e9;
  list.forEach(it => { const h = it.querySelector('[data-th]'); if (!h) return; const r = h.getBoundingClientRect();
    if (!r.width || r.bottom <= H * .3 || r.top >= H * .6 || r.right <= 0 || r.left >= W) return;
    const d = Math.abs((r.top + r.bottom) / 2 - H * .45) + Math.abs((r.left + r.right) / 2 - W / 2) * .5; if (d < bd) { bd = d; best = h; } });
  if (best === liveTh) return;
  const swap = (h, on) => { const t = T.tpl(h.dataset.th); if (!t) return; h._live = on; tplTile(h, t, h.dataset.bare === '1', h.dataset.r45 === '1'); const it = h.closest('.tt, .fi, .wt'); if (it) it.dataset.kd = ''; };
  if (liveTh?.isConnected) swap(liveTh, 0);
  liveTh = best; if (best) swap(best, 1);
}

// 카드를 넣고 나서 크기에 맞춰 다시 재요 (글꼴이 늦게 와도 한 번 더)
function mount(host, c, opt) {
  const el = renderCard(c, opt); host.appendChild(el);
  requestAnimationFrame(() => fitCard(el, c));
  document.fonts?.ready.then(() => fitCard(el, c));
  return el;
}

// 색 막대 (쓰기 화면 · 새 책): 흰색 → 색들 → 검정. p = 0~1
const HUE = [[0, '#ffffff'], [.08, '#ff4d4d'], [.2, '#ffb84d'], [.32, '#f7f24a'], [.46, '#4de07a'], [.6, '#4dc9ff'], [.74, '#6b5cff'], [.88, '#e04dff'], [1, '#1a1a1a']];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hueAt = p => {
  p = Math.max(0, Math.min(1, p)); let i = 1; while (i < HUE.length - 1 && HUE[i][0] < p) i++;
  const [p0, c0] = HUE[i - 1], [p1, c1] = HUE[i], t = (p - p0) / (p1 - p0 || 1), a = hx(c0), b = hx(c1);
  return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * t).toString(16).padStart(2, '0')).join('');
};

/* ── 라우터 ─────────────────────────────────────────── */
// 화면마다 필요한 그리는 틀: 기본 템플릿 · 내 카드 · 쓰다 만 글 · 휴지통 (모든 화면) + 템플릿 화면은 정지 그림이 없는 템플릿 + 쓰기는 그 템플릿
function fmtsFor(r, a) {
  const out = [...ORDER, ...S.cards().map(c => c.fmt)];   // 앱 안 기본 템플릿 틀(ORDER)은 늘: 피드 견본 카드에 써요
  S.drafts().forEach(d => d.card && out.push(d.card.fmt)); S.trash().forEach(c => out.push(c.fmt));
  if (r === 'tpl' || r === 'pick' || r === 'ti' || r === 'mark') { T.TEMPLATES.forEach(t => out.push(t.fmt)); T.heroes().forEach(h => out.push(h.t?.fmt)); }   // 위 판은 늘 진짜 카드
  if (r === 'ti' && a) out.push(T.tpl(a)?.fmt);
  if (r === 'write' && a?.startsWith('t-')) out.push(T.tpl(a.slice(2))?.fmt);
  else if (r === 'write' && a && !a.startsWith('draft-')) out.push(a);
  return out;
}
let cleanup = null, curHash = null, lastHash = null;
// 235차 (앤드류 12-16: 닫기 · 뒤로가 느려요): 템플릿 홈 · 홈은 떠날 때 지우지 않고 그대로 숨겨 뒀다가, 돌아오면 바로 다시 보여 줘요 (인스타처럼)
//   view 가 keepA = { wire } 를 두면 살려 둘 수 있는 화면. wire() = 움직임 · 듣기를 다시 켜고, 끄는 함수를 돌려줘요
//   저장한 것(카드 · 초안 · 즐겨찾기 · 설정)이 바뀌었거나 날이 바뀌었으면 새로 그려요
let keepA = null; const PARKED = new Map();
const hkey = h => (h || '').replace(/^#\/?/, '');
const ksig = () => [S.rev(), T.TEMPLATES.length, homeView(), isPaidUser(), S.today(), innerWidth].join('|');
function park() {
  const k = keepA; keepA = null; if (!k || curHash == null || !k.el?.isConnected || location.hash === curHash) return;   // 같은 화면 다시 그리기(refresh)는 그대로 새로
  const y = scrollY; cleanup?.(); cleanup = null;   // 칸을 빼기 전에 자리부터
  const frag = document.createDocumentFragment(); while (app.firstChild) frag.appendChild(app.firstChild);
  PARKED.delete(hkey(curHash)); PARKED.set(hkey(curHash), { frag, wire: k.wire, el: k.el, sig: ksig(), y });
  while (PARKED.size > 2) PARKED.delete(PARKED.keys().next().value);   // 폰 메모리: 둘까지만
}
function unpark() {
  const k = hkey(location.hash), p = PARKED.get(k); if (!p) return false;
  PARKED.delete(k); if (p.sig !== ksig() || homeAt || reopen || keepY != null) return false;   // 고치고 돌아와 그 카드로 가야 하면 새로 그려요
  app.replaceChildren(p.frag); keepA = { wire: p.wire, el: p.el }; cleanup = p.wire();
  window.scrollTo(0, p.y); requestAnimationFrame(() => { if (curHash === location.hash && Math.abs(scrollY - p.y) > 2) window.scrollTo(0, p.y); });
  requestAnimationFrame(placeCap); navFade();
  return true;
}
// 235차: 화면에 보이는 칸은 바로, 미리 그리는 칸(화면 밖)은 한 프레임에 조금씩 — 처음 열 때 화면이 멈추지 않게
function lazyDraw(draw, rootMargin) {
  const q = []; let raf = 0;
  const drain = () => { raf = 0; const t = performance.now(); while (q.length && performance.now() - t < 8) { const el = q.shift(); if (el.isConnected) draw(el); } if (q.length) raf = requestAnimationFrame(drain); };
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const r = e.boundingClientRect; if (r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) draw(e.target); else q.push(e.target); });
    if (q.length && !raf) raf = requestAnimationFrame(drain);
  }, { rootMargin });
  return { observe: el => io.observe(el), unobserve: el => io.unobserve(el), disconnect: () => { io.disconnect(); cancelAnimationFrame(raf); raf = 0; q.length = 0; } };
}   // 뒤로 = 바로 전 화면 (책 → 책장 · 달력)
// 56차 (11-12): 아래 메뉴 탭은 앱을 켜 둔 동안 각자 마지막 위치를 기억해요 (인스타 · X처럼). 앱을 새로 열면 모두 처음부터
const tabY = {};
let tabGo = null;
const tabOf = h => { const [r, a] = (h || '').replace(/^#\/?/, '').split('/'); if (!r) return 'home:' + homeView(); if (r === 'search' && !a) return 'search'; if (r === 'mark') return 'mark'; if (r === 'set' && !a) return 'set'; return null; };
function route() {
  { const k = tabOf(curHash); if (k) tabY[k] = scrollY; }   // 떠나는 탭의 자리 (쓰기는 따로 기억해요)
  const back = tabGo && tabOf(tabGo) && tabOf(tabGo) === tabOf(location.hash) ? tabY[tabOf(location.hash)] : 0; tabGo = null;
  park();
  cleanup?.(); cleanup = null; navTimer(); $('.nbx')?.remove();
  if (lockN) { lockN = 1; unlockBg(); }   // 시트가 열린 채 화면이 바뀌면 멈춤을 풀어요
  const [r, a] = location.hash.replace(/^#\/?/, '').split('/');
  // 템플릿 틀은 볼 때만 불러와요: 이 화면에 필요한 틀이 없으면 먼저 받고 다시 그려요 (뒤로 기록은 그대로)
  const need = missing(fmtsFor(r, a));
  if (need.length) { const h = location.hash; Promise.all(need.map(ensure)).then(() => { if (location.hash === h) route(); }); return; }
  lastHash = curHash; curHash = location.hash;
  document.documentElement.classList.remove('hd');
  if (unpark()) return;
  window.scrollTo(0, 0);
  if (back > 0) { hdHold = performance.now() + 1200; const h0 = curHash; let n = 0; const put = () => { if (curHash !== h0) return; window.scrollTo(0, back); if (Math.abs(scrollY - back) > 2 && ++n < 12) setTimeout(put, 80); }; requestAnimationFrame(() => requestAnimationFrame(put)); }   // 칸이 늦게 그려져도 자리까지 (최대 ~1초)
  if (r !== 'write') pickEx = null;   // 포맷 고르기에서 보여 준 예시 글은 바로 이어지는 쓰기에서만
  if (r !== 'edit') editFrom = null;   // 책장 · 달력에서 고치러 간 기록은 고치기 화면 동안만
  if (r === 'pick' && a?.startsWith('all:')) return viewPick(a);
  if (r === 'pick' || r === 'tpl') return viewTpl();   // 11-11: 쓰기 홈 + 템플릿 홈 = 하나
  if (r === 'shelf' || r === 'book') return location.replace('#/mark');   // 11-11: 책장은 뺐어요 (책 데이터는 그대로 숨겨 둬요)
  if (r === 'mark') return viewMarks();
  if (r === 'write') return viewWrite({ fmt: a });
  if (r === 'edit') return viewWrite({ id: a });
  if (r === 'like') return viewWrite({ like: a });
  if (r === 'feed' || r === 'done') return viewFeed(a);
  if (r === 'at') return viewFeed(a, true);
  if (r === 'search') return viewSearch(a === 'pick');
  if (r === 'cal') return viewCal(a);
  if (!r && homeView() === 'cal') return viewCal();
  if (r === 'me') return viewMe();
  if (r === 'ti') return viewIntro(a);
  if (r === 'alarm') return viewNotes(false);
  if (r === 'set') return viewSet(a);
  if (r === 'login') return viewLogin(a);
  return viewFeed();
}
window.addEventListener('hashchange', route);
const go = h => { location.hash = h; };
// 154차: 글쓰기로 들어가자마자 키보드 — 누른 그 순간에 숨은 칸을 잡아 두면(아이폰은 누른 순간에만 키보드를 열어요) 쓰기 화면이 글 칸으로 넘겨 받아요
function primeKb() {
  const i = document.createElement('input'); i.className = 'kbprime'; i.setAttribute('aria-hidden', 'true'); i.tabIndex = -1;
  i.style.cssText = 'position:fixed;left:0;top:30%;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0';
  document.body.appendChild(i); i.focus({ preventScroll: true });
  setTimeout(() => i.remove(), 1500);
}
const goNow = h => { if (location.hash === h) route(); else location.replace(h); };   // 같은 주소면 다시 그리기만

/* ── 피드 ───────────────────────────────────────────── */
// 11-12: 홈 보기 세 가지. 'cal' 이면 캘린더, 아니면 cols(1 · 2)
const homeView = () => S.pref('homeCal', false) ? 'cal' : S.pref('cols', 2) === 2 ? 2 : 1;
const viewBtn = (v = homeView()) => { return `<button class="cb" data-a="view" aria-label="${v === 'cal' ? '캘린더 보기' : v + '열 보기'}">${ic(v === 'cal' ? 'cal' : v === 2 ? 'col2' : 'col1')}</button>`; };
function nextView(v = homeView()) {   // 1열 → 2열 → 캘린더 → 1열 (완료 뒤 피드처럼 지금 화면이 다르면 그 화면에서)
  if (v === 1) { S.setPref('cols', 2); S.setPref('homeCal', false); }
  else if (v === 2) S.setPref('homeCal', true);
  else { S.setPref('homeCal', false); S.setPref('cols', 1); }
}
function nav(on) {
  const T = me => me ? ' on" data-on="1' : '';   // 235차: 아이콘은 누르자마자 켜져요 (캡슐은 뒤에서 따라와요)   // 71 (11-06): 아이콘이 켜지는 건 캡슐이 도착한 뒤 (처음 열 때만 바로)
  return `<nav class="nav"><i class="ncap" aria-hidden="true"${capA ? ` style="${capNow()}"` : ' style="opacity:0"'}></i>
    <button class="nb${T(on === 'home')}" data-n="home" aria-label="홈">${ic('home')}<span class="nl">홈</span></button>
    <button class="nb${T(on === 'search')}" data-n="search" aria-label="검색">${ic('search')}<span class="nl">검색</span></button>
    <button class="nb nw${T(on === 'write')}" data-n="write" aria-label="쓰기">${ic('pen')}<span class="nl">쓰기</span></button>
    <button class="nb${T(on === 'mark')}" data-n="mark" aria-label="책갈피">${ic('bookmark')}<span class="nl">책갈피</span></button>
    <button class="nb${T(on === 'me')}" data-n="me" aria-label="프로필"><span class="av"${avStyle()}></span><span class="nl">프로필</span></button></nav>`;   // 11-12: 인스타처럼 프로필은 맨 오른쪽 탭
}
let navWas = null, calY0 = 0;   // calY0 = 75차 홈 캘린더가 처음 자리 잡은 높이   // 바로 전 화면의 메뉴 바탕 (바뀌면 천천히 넘어가요)
function navFade() {
  requestAnimationFrame(() => {   // 화면 색(무드)이 칠해진 뒤에 재요
    const n = $('.nav'); if (!n) return;
    const cs = getComputedStyle(n), now = cs.backgroundImage + '|' + cs.backgroundColor, was = navWas; navWas = now;
    if (!was || was === now) return;
    const [bi, bc] = was.split('|'), f = document.createElement('i'); f.className = 'nfade';
    f.style.backgroundImage = bi === 'none' ? '' : bi; f.style.backgroundColor = bc; n.prepend(f);
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease' }).onfinish = () => f.remove();
  });
}
function bindNav() {
  // 75차 (11-13): 홈인데 내려가 있으면 맨 위로, 이미 맨 위면 위쪽 보기 버튼과 같이 1열 → 2열 → 캘린더 → 1열
  const home = () => { const cal = $('.calv.hm'), y0 = cal ? calY0 : 0; return ($('main.feed:not(.mkf)') || cal) ? (Math.abs(scrollY - y0) > 4 ? window.scrollTo({ top: y0, behavior: 'smooth' }) : $('[data-a=view]')?.click()) : (tabGo = '#/', go('#/')); };   // 캘린더는 처음 연 자리(오늘)가 '맨 위'   // 검색 결과 칸도 .feed 모양을 써서 main만
  const find = () => $('.srch') ? ($('.srch .fld input').focus(), window.scrollTo({ top: 0, behavior: 'smooth' })) : (tabY.search ? 0 : kbNow(), tabGo = '#/search', go('#/search'));   // 56차: 보던 자리가 있으면 키보드는 안 올려요
  // 11-11: 책장 · 템플릿 탭 대신 캘린더 · 책갈피. 쓰기 = 템플릿 홈 (바로 쓰기가 맨 위)
  const top = (sel, h) => () => $(sel) ? window.scrollTo({ top: 0, behavior: 'smooth' }) : (tabGo = h, go(h));
  const mark = top('.mkv', '#/mark'), write = top('.tmv', '#/pick'), me = top('.setv.stab', '#/set');
  $$('.nb').forEach(b => b.onclick = () => { $$('.nb.on').forEach(x => x !== b && x.classList.remove('on')); b.classList.add('on'); ({ home, search: find, write, mark, me }[b.dataset.n] || soon)(); });   // 235차: 누른 순간 켜져요
  $$('[data-a=me]').forEach(b => b.onclick = () => go('#/set'));   // 11-11: 프로필을 누르면 바로 설정 (내 기록은 설정 안으로)
  requestAnimationFrame(placeCap); navFade();
}
// 62 (11-06): 켜진 탭 뒤 캡슐. 화면이 바뀌어도 앞 탭 자리에서 출발해 새 탭으로 미끄러져요
// 65 (11-06): 0.8초. 브라우저 애니메이션으로 돌려서 무거운 화면이 그려지는 동안에도 끊기지 않고, 메뉴가 새로 그려져도(홈은 한 번 더) 그 자리부터 이어 가요
// 70 (11-06): 캡슐 하나가 모든 이동을 해요. 쓰기로 갈 때 = 가운데까지 미끄러져 와서(0.8초) 동그랗게 오므라들어 그대로 둘레 원이 되고,
//   이어서 쓰기 동그라미가 52 → 40px로 줄어 그 안에 들어가요(0.3초). 쓰기에서 나갈 때는 거꾸로
const CAPD = 250, CAPW = 150, CAPE = 'cubic-bezier(.22,.8,.3,1)';
let capA = null;   // { from, to, kf, bkf, dur, t0, el, held }
const capSt = (n, on) => { const nw = on.classList.contains('nw'), w = PC.wide() ? on.offsetWidth : nw ? 52 : 64, cs = getComputedStyle(n);
  return { x: on.offsetLeft + (on.offsetWidth - w) / 2, w, nw, bg: cs.getPropertyValue(nw ? '--capw' : '--capbg').trim() }; };
const capSeen = () => { const c = capA.el; if (c?.isConnected) { const cs = getComputedStyle(c); return { x: new DOMMatrix(cs.transform).m41, w: parseFloat(cs.width), nw: capA.to.nw, bg: cs.backgroundColor }; } return capA.held ? capA.from : capA.to; };
const capNow = () => { const v = capSeen(); return `transform:translateX(${v.x}px);width:${v.w}px;background-color:${v.bg}`; };   // 메뉴를 새로 그릴 때 캡슐이 지금 보이는 모양 (한 프레임도 튀지 않게)
function capFrames(f, t) {
  const F = v => ({ transform: `translateX(${v.x}px)`, width: v.w + 'px', backgroundColor: v.bg });
  if (t.nw && !f.nw) { const k = CAPD / (CAPD + CAPW);   // 가운데까지 캡슐 모양 그대로 → 오므라들며 둘레 원 → 쓰기 동그라미가 줄어 들어감
    return { dur: CAPD + CAPW, kf: [{ ...F(f), easing: CAPE }, { ...F({ ...f, x: t.x - (f.w - t.w) / 2 }), offset: k, easing: 'ease-out' }, F(t)],
      bkf: [{ borderWidth: '0px' }, { borderWidth: '0px', offset: k, easing: 'ease-out' }, { borderWidth: '6px' }] }; }
  if (f.nw && !t.nw) { const k = CAPW / (CAPD + CAPW);   // 쓰기 동그라미가 커지고 → 캡슐이 늘어나 새 탭으로
    return { dur: CAPD + CAPW, kf: [{ ...F(f), easing: 'ease-out' }, { ...F({ ...t, x: f.x - (t.w - f.w) / 2 }), offset: k, easing: CAPE }, F(t)],
      bkf: [{ borderWidth: '6px', easing: 'ease-out' }, { borderWidth: '0px', offset: k }, { borderWidth: '0px' }] }; }
  return { dur: CAPD, kf: [{ ...F(f), easing: CAPE }, F(t)], bkf: null };
}
function placeCap() {
  const n = $('.nav'), cap = n && $('.ncap', n); if (!cap) return;
  const on = $('.nb[data-on]', n); if (!on) { cap.style.opacity = 0; return; }
  const lit = () => { $$('.nb.on', n).forEach(b => b !== on && b.classList.remove('on')); on.classList.add('on'); };
  const to = capSt(n, on), now = performance.now(), same = (a, b) => a.x === b.x && a.nw === b.nw;
  if (capA && capA.el === cap && same(capA.to, to)) return;   // 같은 메뉴에 같은 자리
  let from = to, el = 0, keep = null;
  if (capA) {
    if (same(capA.to, to) && (capA.held || now - capA.t0 < capA.dur)) { keep = capA; from = capA.from; el = capA.held ? 0 : now - capA.t0; }   // 새로 그려진 메뉴: 하던 움직임 이어서
    else if (!same(capA.to, to)) from = capSeen();
  }
  capA?.el?.getAnimations?.().forEach(a => a.cancel());
  cap.style.transform = `translateX(${to.x}px)`; cap.style.width = to.w + 'px'; cap.style.backgroundColor = to.bg; cap.style.opacity = 1;
  const fr = keep || capFrames(from, to), bt = $('.nb.nw', n);
  const A = capA = { from, to, kf: fr.kf, bkf: fr.bkf, dur: fr.dur, t0: now - el, el: cap };
  if (same(from, to) && from.w === to.w) return lit();
  const ans = [cap.animate(fr.kf, { duration: fr.dur, easing: 'linear' })];
  if (fr.bkf && bt) ans.push(bt.animate(fr.bkf, { duration: fr.dur, easing: 'linear' }));
  ans.forEach(an => an.currentTime = el);
  // 71: 캡슐이 도착하면 그때 켜진 모양으로 (쓰기로 갈 땐 동그라미가 줄어들기 시작할 때)
  const litAt = fr.bkf && to.nw ? CAPD : fr.dur - CAPD * .3;   // 끝 0.24초는 거의 멈춘 꼬리라, 눈에 도착한 때(97%)에 켜요
  const watch = () => { if (capA !== A || !on.isConnected) return; const t = ans[0].currentTime; if (ans[0].playState === 'finished' || (t != null && t >= litAt)) return lit(); requestAnimationFrame(watch); };
  requestAnimationFrame(watch);
  if (el) return;
  // 새 화면을 그리느라 바쁜 동안은 출발 자리에서 기다렸다가, 화면이 한가해지면(두 프레임이 40ms 안) 그때 출발 — 앞부분이 건너뛰지 않게
  ans.forEach(an => an.pause()); A.held = true; let last = -1e9;
  const wait = t => { if (capA !== A) return; if (t - last < 40 || t - now > 450) { ans.forEach(an => an.play()); A.held = false; A.t0 = performance.now(); return; } last = t; requestAnimationFrame(wait); };
  requestAnimationFrame(wait);
}
addEventListener('resize', () => { capA = null; placeCap(); });
// 하단 메뉴 (61, 11-06): 아래로 내리면 아래로 사라지고, 조금만 올려도 바로 다시 (맨 위 · 맨 아래에서는 늘 보여요). 크기는 그대로
const REV = 80, FLICK = 28;   // 11-12: 인스타처럼. 위로 모아 80px, 또는 한 번에 28px 넘게(휙)
const upper = () => { let acc = 0; return dy => { if (dy > 0) { acc = 0; return false; } acc -= dy; return acc > REV || -dy > FLICK; }; };
{ let y0 = 0; const up = upper();
  addEventListener('scroll', () => {
    const n = $('.nav'), y = scrollY; if (!n) return;
    if (lockN || performance.now() < hdHold) { y0 = lockN ? lockY : y; return; }   // 시트가 열린 동안은 그대로
    const end = y + innerHeight >= document.documentElement.scrollHeight - 40;
    if (y <= 60 || end) n.classList.remove('out'); else if (y - y0 > 6) { n.classList.add('out'); up(1); } else if (up(y - y0)) n.classList.remove('out');
    y0 = y;
  }, { passive: true }); }
// 152차 (앤드류): 5초 동안 아무 조작이 없으면 메뉴 막대가 숨고, 화면 어디든 만지면 다시 나와요 (카드를 누르면 메뉴도 나오고 카드도 열려요)
// 아래 알림 배너가 떠 있거나 시트가 열린 동안은 숨기지 않아요
const NAV_IDLE = 5000; let navIdle = 0;
const navSleep = () => { const n = $('.nav'); if (!n) return; if (lockN || $('.nbx:not(.down)') || $('.sheet-bg')) { navIdle = setTimeout(navSleep, NAV_IDLE); return; } n.classList.add('out'); };
const navTimer = () => { clearTimeout(navIdle); navIdle = setTimeout(navSleep, NAV_IDLE); };
addEventListener('pointerdown', () => { const n = $('.nav'); if (n && !lockN) n.classList.remove('out'); navTimer(); }, true);
addEventListener('scroll', navTimer, { passive: true }); addEventListener('keydown', navTimer, true);
// 2 (11-11): 홈처럼 모든 화면에서 내리면 위 머리(쓰기 검색 · 칩, 검색 칸, 캘린더 판, 책갈피 · 설정 위 줄)가 숨고, 올리면 바로 나와요
let hdHold = 0;   // 화면이 스스로 스크롤할 때(캘린더 날짜 누르기)는 그대로
{ let y0 = 0; const up = upper();
  addEventListener('scroll', () => {
    const y = scrollY, R = document.documentElement;
    if (lockN || performance.now() < hdHold) { y0 = lockN ? lockY : y; return; }   // 11-12: 시트가 열려 뒤 화면을 고정한 동안은 그대로 (책갈피 머리가 다시 나오던 것)
    if (y <= 60) R.classList.remove('hd'); else if (y - y0 > 6) { R.classList.add('hd'); up(1); } else if (up(y - y0)) R.classList.remove('hd');
    y0 = y;
  }, { passive: true }); }
// 아이폰은 누른 그 순간에만 키보드를 올려 줘요: 화면이 바뀌기 전에 빈 칸에 먼저 커서를 두고, 새 화면의 검색 칸이 이어받아요
function kbNow() {
  const t = document.createElement('input'); t.className = 'kbtmp'; t.setAttribute('aria-hidden', 'true');
  document.body.appendChild(t); t.focus(); setTimeout(() => t.remove(), 1500);
}

// 피드: 위 줄은 흐림 없이 같이 스크롤돼요. 화면 가운데 카드만 움직이고, 그 카드 색이 바탕에 은은하게 번져요
// 예전에 검게 떠진 영상 커버(커버를 따로 안 고른 카드): 피드에서 처음 제대로 재생될 때 그 장면으로 바꿔 저장해요
function fixCover(c, i, b, cov) {
  if (!c.id) return;
  Object.assign(b, { ph: cov.ph, tone: cov.tone });
  if (c.pst?.[i]?.bg && c.pst[i].bg !== b) Object.assign(c.pst[i].bg, { ph: cov.ph, tone: cov.tone });
  if (i === 0 && c.bg?.vd === b.vd) Object.assign(c.bg, { ph: cov.ph, tone: cov.tone });
  S.saveCard(c);
}
// 1열(카드 크게 · 아이콘 줄 · 글 한 줄)과 2열(핀터레스트처럼 카드마다 제 비율, 아래는 쓴 때 · ⋯만). 로고 줄 알림 왼쪽 버튼으로 바꾸고, 고른 걸 기억해요 (처음은 2열)
function viewFeed(fresh, quiet) {
  const mine = S.cards(), two = S.pref('cols', 2) === 2;
  app.innerHTML = `<div class="amb"><div class="mo"></div><b></b><b></b><b></b><i></i><i></i><s></s></div><header class="ftop"><button class="logo" data-a="top" aria-label="맨 위로">${LOGO}</button><div class="rt">${viewBtn(two ? 2 : 1)}<button class="cb" data-a="bell" aria-label="알림">${ic('bell')}</button></div></header><div class="bn${two ? ' two' : ''}" hidden></div>
    <main class="feed${two ? ' two' : ''}">${two ? '<div class="mc"></div><div class="mc"></div>' : ''}</main>${nav('home')}`;
  bindNav(); { const bl = $('[data-a=bell]'); bl.onclick = () => go('#/alarm'); bl.classList.toggle('dot', unread()); }
  $('[data-a=top]').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const feed = $('.feed');
  // 내 카드가 적으면 우리 카드(포맷 예시)를 아래에. N년 전 오늘 카드는 위에서 두 번째, NEW 포맷 카드는 8장마다 하나
  const list = mine.map(c => ({ c }));
  const rec = recallOf(mine);   // 152차: N년 전 오늘은 피드 대신 아래 알림 배너로
  // 152차 (앤드류): 피드엔 견본 카드를 끼우지 않아요 (쓰기 홈이 그 역할). 새 템플릿은 아래 알림 배너로
  // 11-11: 처음엔 칸만, 화면 가까이(위아래 한 화면 반) 오면 그려요. 카드가 많아도 홈이 바로 떠요
  const lz = lazyDraw(it => it._draw?.(), '1200px 0px');   // 235차: 보이는 카드 먼저
  if (two) {   // 더 짧은 열에 차례로 (높이 = 비율 + 아래 줄)
    const cols = $$('.mc', feed), h = [0, 0];
    list.forEach(({ c, x }) => { const i = h[1] < h[0] ? 1 : 0; cols[i].appendChild(feedItem(c, true, { ...x, lazy: lz })); h[i] += arOf(c) + .16; });
  } else list.forEach(({ c, x }) => feed.appendChild(feedItem(c, false, { ...x, lazy: lz })));
  // 152차: 아래 알림 배너 (홈을 열 때, 부팅 화면이 걷힌 뒤)
  if (!fresh && !quiet) { const h = location.hash; setTimeout(() => { if (location.hash === h && $('.feed')) bottomBanner(rec); }, bootDone ? 700 : 2200); }
  // 1열 ↔ 2열: 보던 카드가 바뀐 화면에서도 가운데에 오게
  if (homeAt) { const id = homeAt; homeAt = null; const it = $(`.feed .fi[data-k="${id}"]`); if (it && it !== $('.feed .fi')) { const put = () => it.scrollIntoView({ block: 'center' }); put(); setTimeout(put, 400); } }
  $('[data-a=view]').onclick = () => {
    const k = scrollY > 40 ? cur?.dataset.k : null; nextView(two ? 2 : 1);   // 맨 위에서 바꾸면 맨 위 그대로
    if (homeView() === 'cal') { cleanup?.(); cleanup = null; return viewCal(); }
    cleanup?.(); cleanup = null; viewFeed(null); scrollTo(0, 0);
    const it = k && $(`.feed .fi[data-k="${k}"]`);   // 첫 카드면 맨 위 그대로
    if (it && it !== $('.feed .fi')) { const put = () => it.scrollIntoView({ block: 'center' }); put(); setTimeout(put, 400); }
  };

  // 화면에 보이는 카드는 모두 움직이고(아트 · 그림 문장 · 영상), 밖으로 나가면 멈춰요. 바탕 색은 가운데 카드
  // 오로라: 화면 가운데에 고정된 둥근 번짐. 두 겹을 번갈아 켜서 색이 천천히 바뀌어요 (아이폰도 모서리 없이)
  const amb = $('.amb'), gl = $$('i', amb); let gi = 0, gc = '';
  const glow = t => { if (!t || t === gc) return; gc = t; gi ^= 1; gl[gi].style.background = `radial-gradient(circle 110vmax at 50% 45%, ${t}, transparent)`; gl[gi].classList.add('on'); gl[gi ^ 1].classList.remove('on'); };
  let raf = 0, cur = null;
  // 11-04 폰 발열: 움직이는 건 화면 가운데에 가장 가까운 카드 하나만 (1열 · 2열 같음). 2열에서 좌우가 똑같이 가까우면 10초마다 번갈아
  const pickMid = () => {
    raf = 0;
    const mid = innerHeight * .45, ds = [];
    $$('.feed .fi').forEach(it => {
      const r = it.querySelector('.fx').getBoundingClientRect(), on = r.bottom > 0 && r.top < innerHeight;
      ds.push({ it, d: Math.abs((r.top + r.bottom) / 2 - mid), on });
      if (on && !it.dataset.seen) { it.dataset.seen = 1; it.classList.add('intro'); setTimeout(() => it.classList.remove('intro'), 1800); if (it.dataset.promo) promoSeen(it._card.fmt); }
    });
    const vis = ds.filter(x => x.on).sort((a, b) => a.d - b.d), best = vis[0]?.it || null;   // 바탕 빛 = 가운데 카드 색 (움직일 카드는 64 규칙, liveMid)
    if (best === cur) return;
    cur = best; if (cur) glow(cur.dataset.tone);
  };
  // 로고 줄: 내리면 숨고, 올리면 바로 다시 (맨 위에선 늘 보여요)
  const head = $('.ftop'), hup = upper(); let lastY = scrollY;
  const onHead = () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    if (focus) return;
    head.classList.toggle('stuck', y > 8);
    if (y <= 8) head.classList.remove('up'); else if (dy > 6) { head.classList.add('up'); hup(1); } else if (hup(dy)) head.classList.remove('up');
  };
  let idle = 0; const wake = () => { amb.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => amb.classList.add('idle'), 4000); };   // 손을 멈추고 4초 뒤 바탕 빛도 멈춰요
  const onScroll = () => { onHead(); wake(); if (!raf) raf = requestAnimationFrame(pickMid); };
  const onVis = () => document.body.classList.toggle('paused', document.hidden);
  // 아트 배경은 가운데 카드만 그림 자체가 흘러요: 빛줄기가 천천히 일렁이고 색이 줄기를 따라 흘러요 (그래픽 칩으로 화면 속도대로)
  let anim = 0, feedTimer = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let nt = 0;
  const tick = now => {
    anim = requestAnimationFrame(tick);
    if (document.hidden) return;
    if (++nt % 20 === 0) pickMid();   // 스크롤 없이 카드가 화면에 들어와도 (장 나누기 · 사진이 늦게 오면)
    if (nt % 2 === 0 && !focus) $$('.fi.play .view canvas.bgc').forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01));   // 초당 30번이면 충분해요
    feedVideo();
  };
  // 영상도 화면에 보이는 카드들 (여러 장이면 보이는 장, 가운데에 가까운 순서로 최대 4개). 크게 보기 중에는 그 카드만. 나머지는 커버 장면
  const one = (cv, c) => { const pg = cv.closest('.pg'), i = +(pg?.dataset.i || 0), b = pageBg(c, i); return b?.vd ? { cv, b, fid: fidOf(c), onCover: cov => fixCover(c, i, b, cov) } : null; };
  const feedVideo = () => {
    if (document.hidden) return V.sync([]);
    if (focus) return;   // 11-11: 크게 보기는 스스로 (가운데 하나만)
    const mid = innerHeight * .45, out = [];
    $$('.feed .fi.play').forEach(it => {
      const cv = $$('.view canvas.bgv', it).find(x => { const r = x.getBoundingClientRect(), w = x.closest('.view').getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.left > w.left - r.width / 2 && r.left < w.left + r.width / 2; });
      const o = cv && one(cv, it._card); if (o) { const r = cv.getBoundingClientRect(); o.d = Math.abs((r.top + r.bottom) / 2 - mid); out.push(o); }
    });
    V.sync(out.sort((a, b) => a.d - b.d).slice(0, 1));   // 영상은 한 번에 하나
  };
  const wire = () => {   // 235차: 처음 · 다시 보여 줄 때 같이
    const stopMood = paintMood(amb);
    wake(); addEventListener('scroll', onScroll, { passive: true }); document.addEventListener('visibilitychange', onVis);
    $$('.feed .fi').forEach(it => { if (it._draw && !it._drawn) lz.observe(it); });
    if (!still) anim = requestAnimationFrame(tick); else feedTimer = setInterval(() => { pickMid(); feedVideo(); }, 300);
    const live = liveMid(() => $$('.feed .fi'), { video: false, art: false, home: true, overlay: false, hold: () => !!focus });   // 영상 · 아트 그리기는 아래 tick · feedVideo 가 .play 카드로
    setTimeout(pickMid, 80);
    return () => { lz.disconnect(); live(); clearTimeout(idle); stopMood(); cancelAnimationFrame(anim); clearInterval(feedTimer); V.stop(); removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVis); closeFocus(true); };
  };
  cleanup = wire(); keepA = !fresh && !hkey(location.hash) ? { wire, el: feed } : null;

  // 방금 쓰거나 고친 카드: 그 자리로 가서 살짝 커지며 나와요. 고치다 뒤로 오면 그 자리로만 (주소는 홈으로 되돌려 둬요)
  if (fresh) {
    history.replaceState(null, '', '#/');
    const it = $(`.feed .fi[data-id="${fresh}"]`);
    if (it) { it._draw?.();
      const put = () => { if (it !== $('.feed .fi')) it.scrollIntoView({ block: 'center' }); };
      put(); setTimeout(put, 400);   // 긴 카드가 장으로 나뉜 뒤 한 번 더
      if (!quiet) { it.classList.add('fresh'); setTimeout(() => it.classList.remove('fresh'), 1200); }
    }
    if (askLater) { askLater = false; maybeAskLogin(); }
  }
}
// 쓴 때 (인스타처럼): 방금 · N분 전 · N시간 전 · 어제 · N일 전 · M월 D일 · YYYY년 M월 D일. 고쳐도 처음 쓴 때 그대로
function ago(c) {
  const t = new Date(c.created || c.date + 'T12:00:00'), now = new Date(), min = (now - t) / 6e4;
  if (min < 1) return '방금';
  if (min < 60) return `${Math.floor(min)}분 전`;
  if (min < 1440) return `${Math.floor(min / 60)}시간 전`;
  const day = x => Math.floor((x.getTime() - x.getTimezoneOffset() * 6e4) / 864e5), n = day(now) - day(t);
  if (n <= 1) return '어제';
  if (n < 7) return `${n}일 전`;
  return (t.getFullYear() !== now.getFullYear() ? `${t.getFullYear()}년 ` : '') + `${t.getMonth() + 1}월 ${t.getDate()}일`;
}

// 카드를 저장할 때와 같은 4:5 장들로 나눠서, 여러 장이면 옆으로 넘겨 보는 모양으로 (늘 첫 장부터). onCount(지금 장, 모두)
function pageInto(view, c, onCount) {
  requestAnimationFrame(() => setTimeout(async () => {
    const W = view.clientWidth; if (!W) return;
    const { h, nodes } = await buildPages(c, W, Math.min(2, devicePixelRatio || 1));
    if (nodes.length > 1) {
      // 손으로 넘기기 전에는 옆 넘김을 붙이지 않아요 (아이폰이 마지막 장으로 붙여 버리지 않게)
      const pages = document.createElement('div'); pages.className = 'pgs nosnap'; pages.append(...nodes);
      const snapOn = () => pages.classList.remove('nosnap');
      pages.addEventListener('touchstart', snapOn, { once: true, passive: true }); pages.addEventListener('pointerdown', snapOn, { once: true });
      const paint = () => onCount(Math.round(pages.scrollLeft / pages.clientWidth) + 1, nodes.length);
      pages.addEventListener('scroll', paint, { passive: true });
      view.innerHTML = ''; view.appendChild(pages);
      const first = () => { if (pages.classList.contains('nosnap')) { pages.scrollLeft = 0; paint(); } };
      first(); requestAnimationFrame(first); [150, 500, 1200].forEach(ms => setTimeout(first, ms));
    } else view.style.aspectRatio = '';
    h.remove();
  }, 40));
}

// 카드 한 장. 긴 카드는 4:5 장들을 옆으로 밀어 봐요. 누르면 그 카드 전체를 화면 가득(다시 누르면 피드로).
// 1열 아래: 책갈피 · 저장 · 고치기 · 이 포맷으로 쓰기 · 글만보기 · 지우기 · 장 수(여러 장일 때) / 글 첫머리 한 줄 / 언제 썼는지
// tile = 2열 칸: 카드 + [쓴 때 · ⋯] (여러 장이면 카드 위 오른쪽에 1/N). 우리 카드는 [NEW 이름 · ✎]
// x.recall = N년 전 오늘로 위에 한 번 더 나온 카드, x.promo = 피드 중간의 NEW 포맷 카드
// 11-04 3차: 켜진 알림 = 반복이거나 아직 안 지난 것. 카드 아래 줄 표시 (책갈피 · 알림 · 메모)
const alarmOn = c => !!c.alarm && ((c.alarm.rep && c.alarm.rep !== 'none') || new Date(`${c.alarm.d}T${c.alarm.t || '00:00'}`) > new Date());
const flagsOf = (c, memo) => c.sample ? '' : [c.mark && 'bookmark', alarmOn(c) && 'bell', false].filter(Boolean).map(k => `<i class="fl">${ic(k, 'i-' + k)}</i>`).join('');
function syncCard(c) { $$(`.fi[data-id="${c.id}"]`).forEach(it => { if (it._card && it._card !== c) Object.assign(it._card, { memos: c.memos, alarm: c.alarm, mark: c.mark }); it._sync?.(); }); }
const hasVideo = c => [c.bg, ...(c.pst || []).map(p => p?.bg)].some(b => b?.vd);   // 영상이 든 카드 (그림 안에 작은 영상 표시)
function feedItem(c, tile, x = {}) {
  const it = document.createElement('article'); it.className = 'fi' + (tile ? ' tile' : ''); it._card = c; it.dataset.tone = toneOf(c); if (c.id && !x.recall) it.dataset.id = c.id; it.dataset.k = x.recall ? 'r:' + c.id : x.promo ? 'p:' + c.fmt : c.id || 's:' + c.fmt; it._card = c;
  if (x.promo) it.dataset.promo = 1;
  const f = FORMATS[c.fmt], when = x.recall ? `<i class="rc">${x.recall}년 전 오늘</i>` : ago(c);
  // 11-11: 카드 아래 = 쓴 때 · ⋯ 줄 + 글 한 줄. 1열은 '더 보기'로 그 자리에서 글 전체와 메모 모두 (인스타처럼), 2열은 글 한 줄만 (누르면 크게 보기)
  const memo = !c.sample;
  it.innerHTML = `<div class="fx"><div class="view"></div><span class="pc bd" hidden><b></b></span></div>
      ${tile && !c.sample && !x.recall && flat(c) ? '<p class="ex1"></p>' : ''}<p class="mt">${c.sample ? `<span><i class="nw">NEW</i>${f.name}</span><button class="cb" data-a="use" aria-label="이 포맷으로 쓰기">${ic('pen')}</button>`
        : `<span>${when}<span class="fls">${flagsOf(c, tile)}</span></span><button class="cb" data-a="more" aria-label="더 보기">${ic('more')}</button>`}</p>${tile ? '' : `<p class="ex"${memo || x.ex ? '' : ' hidden'}></p>`}`;
  const fx = $('.fx', it), view = $('.view', it), pc = $('.pc', it);
  view.style.aspectRatio = (1 / arOf(c)).toFixed(4);   // 처음부터 카드 비율 칸: 긴 카드가 장으로 나뉘기 전에 길게 보였다 줄어들지 않게 (나뉘지 않는 카드는 나중에 풀어요)
  // 9:16은 자르지 않고 4:5 높이에 맞춰 가운데로. 양옆은 같은 카드 배경을 흐리고 조금 어둡게 깔아요 (글 · 날짜 · 서명은 빼고, 1열 피드에서만)
  let blr = null;
  if (!tile && arOf(c) > 1.5) {
    fx.classList.add('tall');
    // 150차 (앤드류): 뒤에 깔던 흐린 바탕판은 지워요 → 9:16 카드만 가운데, 양옆은 앱 바탕
  }
  const ex = $('.ex', it), ex1 = $('.ex1', it);
  if (ex1) { ex1.textContent = flat(c); ex1.onclick = () => fx.click(); }
  const exOpen = () => {   // 글 전체 + 그 아래 메모 모두 (최근 메모가 위)
    const ms = [...(c.memos || [])].reverse();
    const q = capOn(c) && c.quote?.t?.trim() ? c.quote : null;
    ex.innerHTML = `<span class="tf"></span>${q ? '<span class="xq"><span></span><small></small></span>' : ''}${ms.length ? `<span class="xms">${ms.map(m => `<span class="xm1"><span></span><small>${stamp(m.at)}</small></span>`).join('')}</span>` : ''}`;
    $('.tf', ex).textContent = bodyText(c);
    if (q) { $('.xq > span', ex).textContent = q.t.trim(); $('.xq small', ex).textContent = (q.src || '').trim(); }
    $$('.xm1 > span', ex).forEach((el, i) => { el.textContent = ms[i].t; });
  };
  const exLine = () => {
    if (!ex) return; if (x.ex) { ex.innerHTML = x.ex(); return; }
    if (c.sample) { ex.hidden = true; return; }
    const t = flat(c), n = c.memos?.length || 0;
    if (ex.classList.contains('open')) { ex.hidden = false; return exOpen(); }
    ex.innerHTML = '<span class="t1"></span><button class="xmore" hidden>더 보기</button>'; $('.t1', ex).textContent = t; ex.hidden = !t && !n;
    requestAnimationFrame(() => { const s1 = $('.t1', ex), b = $('.xmore', ex); if (s1 && b) b.hidden = !(n || s1.scrollHeight > s1.clientHeight + 1 || s1.scrollWidth > s1.clientWidth + 1 || (capOn(c) && c.quote?.t?.trim())); ex.classList.toggle('hm', !b.hidden); });
  };
  if (ex && !x.ex) { ex.classList.add('xcap'); ex.onclick = () => { if (ex.classList.contains('open')) { ex.classList.remove('open'); exLine(); } else if ($('.xmore', ex) && !$('.xmore', ex).hidden) { ex.classList.add('open'); exOpen(); } }; }
  it._sync = () => { const f = $('.fls', it); if (f) f.innerHTML = flagsOf(c, tile); exLine(); };   // 메모 · 알림 · 책갈피가 바뀌면 바로
  if (x.open && ex && !c.sample && (flat(c) || c.memos?.length)) ex.classList.add('open');   // 76차: 책갈피는 처음부터 글 전체 + 메모 모두 (눌러서 접을 수 있어요)
  exLine();   // 1열: 글 한 줄 + 더 보기. 검색에서는 찾은 낱말이 든 곳부터
  const draw = () => {   // 11-11: 그리기 (홈은 화면 가까이 왔을 때만)
    if (it._drawn) return; it._drawn = 1;
    if (blr) mount(blr, { ...c, pages: c.pages ? [''] : c.pages, pst: c.pst ? [c.pst[0]].filter(Boolean) : c.pst, html: c.html != null ? '&nbsp;' : c.html, place: '', showDate: false, datePos: 'none', sg: '', signTxt: '' });
    mount(view, c);
    // 146차: 그림이 그려지면 뒤 바탕색을 빼요 (둥근 모서리 위아래에 바탕색이 가는 줄로 비치던 것)
    const unTone = (n = 0) => { if (!it.isConnected && n) return; if (view.querySelector('.cd:not(.wait)')) fx.style.background = ''; else if (n < 20) setTimeout(() => unTone(n + 1), 300); };
    requestAnimationFrame(() => unTone());
    pageInto(view, c, (i, n) => { if (pc) { pc.hidden = false; $('b', pc).textContent = `${i}/${n}`; } });
  };
  it._draw = draw; fx.style.background = toneOf(c);
  if (x.lazy) x.lazy.observe(it); else draw();
  fx.addEventListener('click', () => x.open ? x.open(it, c) : openFocus(it, c));
  const on = (k, fn) => { const b = $(`[data-a=${k}]`, it); if (b) b.onclick = fn; };
  on('use', () => go(c.tpl && T.tpl(c.tpl) ? `#/write/t-${c.tpl}` : `#/write/${c.fmt}`));
  on('edit', () => go(`#/edit/${c.id}`));
  on('save', () => saveCard(c));
  const mark = () => { c.mark = !c.mark; S.saveCard(c, false); $('[data-a=mark]', it)?.classList.toggle('on', c.mark); syncCard(c); toast(c.mark ? '책갈피에 넣었어요' : '책갈피에서 뺐어요'); };
  const del = async () => {   // 한 번 물어보고 지워요. 지운 카드는 휴지통에 30일
    if (!(await ask('이 카드를 지울까요?', '삭제'))) return;
    S.removeCard(c.id); $$(`.feed .fi[data-k="${c.id}"], .feed .fi[data-k="r:${c.id}"]`).forEach(x => x.remove()); x.onDel?.();
  };
  // 글만보기 (1열): 요약 한 줄 ↔ 글 전체. 다시 누르면 접혀요
  on('read', () => {
    if (!ex) return;
    const open = !ex.classList.contains('open');
    ex.classList.toggle('open', open); if (open) ex.textContent = feedText(c).replace(/\n{3,}/g, '\n\n').trim(); else exLine();
    $('[data-a=read]', it).classList.toggle('on', open);
  });
  on('mark', mark); on('del', del); on('like', () => goLike(c));
  // ⋯: 책갈피 · 이미지 저장 · 고치기 · 이 포맷으로 쓰기 | 지우기. 위에 날짜 · 종류
  on('more', () => sheet(`${+c.date.slice(5, 7)}월 ${+c.date.slice(8, 10)}일 · ${T.labelOf(c) || ''}`, () => [[
    { icon: 'bookmark', label: c.mark ? '책갈피 빼기' : '책갈피', on: c.mark, run: mark },
    { icon: 'save', label: '이미지 저장', run: () => saveCard(c) },
    { icon: 'pen', label: '고치기', run: () => go(`#/edit/${c.id}`) },
    { icon: 'grid', label: '이 포맷으로 쓰기', run: () => goLike(c) },
  ], cardExtra(c), [{ icon: 'trash', label: '지우기', red: true, run: del }]]));
  return it;
}
// N년 전 오늘: 오늘과 같은 월 · 일에 예전 해에 쓴 카드 (가장 최근 해 하나)
function recallOf(mine) {
  const t = S.today(), md = t.slice(5), y = +t.slice(0, 4);
  const c = mine.find(m => m.date?.slice(5) === md && +m.date.slice(0, 4) < y);
  if (c) return { c, n: y - +c.date.slice(0, 4) };
  // 테스트 동안만: 맞는 카드가 없으면 가장 오래된 내 카드를 1년 전 오늘로 (출시 전에 TEST_RECALL = false)
  const old = TEST_RECALL && mine.filter(m => m.date && m.date < t).at(-1);
  return old ? { c: old, n: 1 } : null;
}
const TEST_RECALL = false;   // 145차 앤드류: 테스트 카드 끔 (실제로 예전 해 같은 날 카드가 있을 때만)
// NEW 포맷 카드: 아직 안 써 본 포맷만, 하루에 한 번씩 세서 3번 보면 더는 안 나와요
function promoFormats(mine) {
  const seen = S.pref('promo', {});
  return ORDER.filter(f => !mine.some(m => m.fmt === f) && (seen[f]?.n || 0) < 3);
}
function promoSeen(f) {
  const seen = S.pref('promo', {}), d = S.today(), o = seen[f] || { n: 0 };
  if (o.d === d) return;
  seen[f] = { n: o.n + 1, d }; S.setPref('promo', seen);
}

// 152차 (앤드류): 아래 알림 배너. 메뉴 막대 바로 위로 올라와요. 누르면 이동 · ✕ 닫기 · 그대로 두면 3초 뒤 내려가요
// 한 자리 · 한 번에 하나 · 종류마다 하루 한 번. 순서: (공지) → 새 템플릿 → N년 전 오늘
// 새 템플릿 = 7일 안에 올라온 템플릿들을 랜덤 순서로 3초마다 하나씩, 한 바퀴 돌면 내려가요. 쓰는 중 · 시트가 열린 동안엔 안 떠요
const NB_MS = 3000;
function bottomBanner(rec) {
  if ($('.nbx') || lockN) return;
  const day = S.today(), seen = S.pref('nbDay', {});
  const fresh = T.newest().filter(t => (new Date(day) - new Date(t.added)) / 864e5 <= 7);
  let kind = null;
  if (fresh.length && seen.tpl !== day) kind = 'tpl';
  else if (rec && seen.rec !== day) kind = 'rec';
  if (!kind) return;
  seen[kind] = day; S.setPref('nbDay', seen);
  const el = document.createElement('div'); el.className = 'nbx down'; el.setAttribute('role', 'button');
  el.innerHTML = `<div class="th"></div><div class="tx"><small></small><b></b></div><button class="nbc" aria-label="닫기">${ic('close')}</button>`;
  document.body.appendChild(el);
  const put = () => { const n = $('.nav'); if (n) el.style.bottom = Math.max(12, innerHeight - n.getBoundingClientRect().top + 10) + 'px'; };
  put();
  const th = $('.th', el), sm = $('small', el), tt = $('b', el);
  let at = null, timer = 0, gone = false;
  const list = kind === 'tpl' ? fresh.map(t => [Math.random(), t]).sort((x, y) => x[0] - y[0]).map(x => x[1]) : [];
  const fill = i => {
    th.innerHTML = '';
    if (kind === 'tpl') { const t = list[i]; at = '#/ti/' + t.id; sm.textContent = '새 템플릿'; tt.innerHTML = `<i class="nw">NEW</i>${esc(t.name)}`; tplTile(th, t, true, true); }
    else { const c = rec.c; at = '#/at/' + c.id; sm.textContent = `${rec.n}년 전 오늘`; tt.textContent = cardText(c).replace(/\s+/g, ' ').trim() || T.labelOf(c) || ''; mount(th, c); }
  };
  const hide = () => { if (gone) return; gone = true; clearTimeout(timer); el.classList.add('down'); setTimeout(() => el.remove(), 400); };
  let i = 0; fill(0);
  const tick = () => {
    if (gone) return;
    if ($('.nav')?.classList.contains('out') || $('.sheet-bg')) return hide();   // 피드를 내려 메뉴가 숨으면 같이
    if (kind === 'tpl' && i < list.length - 1) { i++; el.classList.add('sw'); setTimeout(() => { if (!gone) { fill(i); el.classList.remove('sw'); } }, 180); timer = setTimeout(tick, NB_MS); return; }
    hide();
  };
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('down')));
  timer = setTimeout(tick, NB_MS);
  $('.nbc', el).onclick = e => { e.stopPropagation(); hide(); };
  el.onclick = () => { const h = at; hide(); if (h) go(h); };
}

// 글만보기 (2열 ⋯): 포맷과 상관없이 글만, 한 가지 글꼴 · 크기. 바탕은 무료 그라데이션 중 하나 + 살짝 어둡게. 누르면 닫혀요
function openRead(c) {
  const gs = FREE.filter(b => b.kind === 'g'), b = gs[Math.floor(Math.random() * gs.length)];
  const parts = !c.pages ? [cardText(c)] : (c.pages || []).map(h => cardText({ ...c, pages: [h] }));
  const d = c.date || S.today(), place = (c.place || '').trim();
  const rv = document.createElement('div'); rv.className = 'rv';
  rv.innerHTML = `<div class="rbg" style="background:${b.css}"></div><div class="rin"><p class="dl">${+d.slice(0, 4)}년 ${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일${place ? ' · ' + esc(place) : ''}</p>
    ${parts.map(t => t.replace(/\n{3,}/g, '\n\n').trim()).filter(Boolean).map(t => `<div class="tx">${esc(t)}</div>`).join('<div class="pb"></div>')}</div>`;
  document.body.appendChild(rv);
  requestAnimationFrame(() => requestAnimationFrame(() => rv.classList.add('in')));
  rv.addEventListener('click', () => { rv.classList.remove('in'); setTimeout(() => rv.remove(), 300); });
}

// 완료한 카드의 영상을 하나씩 줄여요. 줄이면 카드는 새 영상 번호 · 처음부터 · 고른 길이로 (원본은 아무 카드도 안 쓰면 하루 뒤 지워져요)
let shrinkQ = Promise.resolve();
function shrinkLater(id) {
  shrinkQ = shrinkQ.then(async () => {
    const c0 = S.card(id); if (!c0) return;
    const bgs = [c0.bg, ...(c0.pst || []).map(p => p?.bg)].filter(b => b?.vd && !b.small), seen = new Map();
    for (const b of bgs) {
      if (!seen.has(b.vd)) seen.set(b.vd, await V.shrink(b));
      const r = seen.get(b.vd); if (!r) continue;
      const c = S.card(id); if (!c) return;
      [c.bg, ...(c.pst || []).map(p => p?.bg)].filter(x => x?.vd === b.vd && (x.t0 || 0) === (b.t0 || 0)).forEach(x => { x.cvt = Math.max(0, (x.cvt ?? x.t0 ?? 0) - (x.t0 || 0)); x.vd = r.vd; x.t0 = 0; x.dur = r.dur; x.small = 1; });
      S.saveCard(c, false);
      console.info('video shrink', Math.round(r.from / 1e4) / 100, '→', Math.round(r.size / 1e4) / 100, 'MB');
    }
  }).catch(e => console.warn('shrinkLater', e));
}

/* ── 카드 ⋯ 메모 · 알림 · 정보 (11-04) ─────────────────── */
// 메모 = 카드에 남기는 가벼운 내 메모 (그날 기분 등). 카드 이미지에는 안 들어가고, 큰 화면 카드 아래 · 검색에 나와요. 카드와 함께 휴지통으로 가요
// 알림 = 이 카드를 다시 보게 날짜 · 시간 (+ 반복). 때가 되면 알림 목록에 1번 장과 함께 쌓여요 (지우지 않아요)
const REP = [['none', '안 함'], ['day', '매일'], ['week', '매주'], ['year', '매년']];
const two = n => String(n).padStart(2, '0');
const ymdOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const hmOf = d => `${two(d.getHours())}:${two(d.getMinutes())}`;
const stamp = iso => { const d = new Date(iso); return `${md(ymdOf(d))} ${hmOf(d)}`; };
const alarmShort = a => `${+a.d.slice(5, 7)}.${+a.d.slice(8, 10)}${a.rep && a.rep !== 'none' ? ' · ' + REP.find(r => r[0] === a.rep)[1] : ''}`;
// 시트 위 묶음: 메모 (몇 개) · 알림 (날짜) · 정보
function cardExtra(c) {
  const n = c.memos?.length || 0;
  return [
    // 146차 (앤드류): 메모는 뺐어요. 이미 쓴 메모는 카드 아래 글 끝(더 보기)에 그대로 보여요
    { icon: 'bell', label: `알림${c.alarm ? `<span class="sval">${alarmShort(c.alarm)}</span>` : ''}`, on: alarmOn(c), run: () => alarmSheet(c) },
    { icon: 'info', label: '정보', run: () => infoSheet(c) },
  ];
}
// 메모 시트: 최근 것이 위. 아래 입력 줄 (키보드가 오르면 시트도 그 위로). 메모마다 ⋯ = 고치기 · 지우기
function memoSheet(c) {
  const sh = panelSheet(`<div class="grab"></div><p class="sh">메모</p><div class="mml"></div>
    <div class="mib"><textarea rows="1" maxlength="500" placeholder="메모 남기기" enterkeyhint="enter"></textarea><button data-a="send" aria-label="남기기" disabled>${ic('send')}</button></div>`, 'msh');
  const el = sh.el, list = $('.mml', el), ta = $('textarea', el), send = $('[data-a=send]', el);
  let editing = null;
  const save = () => { const m = S.card(c.id); if (m) { m.memos = c.memos; S.saveCard(m, false); } refreshFocusMemo(c); };
  const paint = () => {
    const ms = [...(c.memos || [])].reverse();
    list.innerHTML = ms.length ? ms.map(m => `<div class="mm" data-m="${m.id}"><p>${esc(m.t)}</p><small>${stamp(m.at)}${m.ed ? ' · 고침' : ''}</small><button class="cb" data-a="mm" aria-label="더 보기">${ic('more')}</button></div>`).join('')
      : `<p class="mno">카드에 남기는 나만의 메모예요<br>이미지에는 들어가지 않아요</p>`;
  };
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; send.disabled = !ta.value.trim(); };
  ta.addEventListener('input', grow);
  send.onclick = () => {
    const t = ta.value.trim(); if (!t) return;
    c.memos = c.memos || [];
    if (editing) { const m = c.memos.find(x => x.id === editing); if (m) { m.t = t; m.ed = new Date().toISOString(); } editing = null; ta.placeholder = '메모 남기기'; }
    else c.memos.push({ id: S.uid(), t, at: new Date().toISOString() });
    ta.value = ''; grow(); save(); paint(); list.scrollTop = 0;
  };
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-a=mm]'); if (!b) return;
    const id = b.closest('.mm').dataset.m, m = c.memos.find(x => x.id === id); if (!m) return;
    sheet(null, [[{ icon: 'pen', label: '고치기', run: () => { editing = id; ta.value = m.t; ta.placeholder = '메모 고치기'; grow(); ta.focus(); } }],
      [{ icon: 'trash', label: '지우기', red: true, run: async () => { if (!(await ask('이 메모를 지울까요?', '지우기'))) return; c.memos = c.memos.filter(x => x.id !== id); if (editing === id) { editing = null; ta.value = ''; grow(); } save(); paint(); } }]]);
  });
  paint();
}
// 큰 화면: 카드 바로 아래 메모 (최근 것이 위, 쓴 때)
const focusRow = c => `<div class="fi fmt"><p class="mt"><span>${ago(c)}<span class="fls">${flagsOf(c, false)}</span></span><button class="cb" data-a="more" aria-label="더 보기">${ic('more')}</button></p></div>`;
function memoHtml(c) {   // 11-11: 크게 보기 카드 아래 = 글 전체 + 메모 모두 (펼친 채로)
  const ms = [...(c.memos || [])].reverse(), t = feedText(c).replace(/\n{3,}/g, '\n\n').trim();
  return (t ? `<p class="ftx">${esc(t)}</p>` : '') + (ms.length ? `<div class="fms">${ms.map(m => `<div class="fm"><p>${esc(m.t)}</p><small>${stamp(m.at)}</small></div>`).join('')}</div>` : '');
}
function refreshFocusMemo(c) {
  const box = focus && focus.c.id === c.id && $('.fmemo', focus.ov); if (box) box.innerHTML = memoHtml(c);
  syncCard(c);
}
// 알림 시트: 날짜 · 시간 · 반복. 처음엔 일주일 뒤 밤 9시. 흰 완료 / 있으면 알림 지우기 (빨강)
function alarmSheet(c) {
  const a0 = c.alarm, def = new Date(Date.now() + 7 * 864e5);
  let rep = a0?.rep || 'none';
  const sh = panelSheet(`<div class="grab"></div><p class="sh">알림</p>
    <div class="grp"><label class="ir"><span>날짜</span><input type="date" data-k="d" value="${a0?.d || ymdOf(def)}" min="${S.today()}"></label>
    <label class="ir"><span>시간</span><input type="time" data-k="t" value="${a0?.t || S.pref('remindAt', '21:00')}"></label></div>
    <div class="seg4">${REP.map(([k, l]) => `<button data-r="${k}">${l}</button>`).join('')}</div>
    <p class="mno">이 카드를 그때 다시 보여 드려요</p>
    <button class="okp" data-a="ok">완료</button>${a0 ? '<button class="okp g red" data-a="off">알림 지우기</button>' : ''}`, 'ash');
  const el = sh.el, dIn = $('[data-k=d]', el), tIn = $('[data-k=t]', el);
  const paint = () => $$('[data-r]', el).forEach(b => b.classList.toggle('on', b.dataset.r === rep));
  $$('[data-r]', el).forEach(b => b.onclick = () => { rep = b.dataset.r; paint(); }); paint();
  const put = a => { c.alarm = a; const m = S.card(c.id); if (m) { if (a) m.alarm = a; else delete m.alarm; S.saveCard(m, false); } if (!a) delete c.alarm; refreshFocusMemo(c); };
  $('[data-a=ok]', el).onclick = () => {
    const d = dIn.value || ymdOf(def), t = tIn.value || '21:00';
    if (rep === 'none' && new Date(`${d}T${t}`) <= new Date()) return toast('지난 때예요');
    put({ d, t, rep, set: new Date().toISOString() }); sh.close(); pill(`${alarmShort(c.alarm)} ${t}`, 'check');
  };
  $('[data-a=off]', el)?.addEventListener('click', () => { put(null); sh.close(); pill('알림을 지웠어요', 'check'); });
}
// 정보 시트: 이 카드가 어떻게 만들어졌는지 + 글만보기 + 흰 '이 포맷으로 쓰기'
function infoSheet(c) {
  const t = T.tplOfCard(c), b = pageBg(c, 0);
  const bgName = b?.id === 'photo' ? (b.vd ? '내 영상' : '내 사진') : b?.id === 'hex' ? '직접 색' : b?.id ? `${KIND[findBg(b.id).kind] || ''} ${findBg(b.id).name || ''}`.trim() : '—';
  const txt = cardText(c), n = !c.pages ? 1 : (c.pages || []).length || 1;
  const dt = iso => iso ? stamp(iso) : '—';
  const edited = c.updated && c.created && Date.parse(c.updated) - Date.parse(c.created) > 6e4;
  const rows = [['종류', t?.kind || '기본'], ['템플릿', t?.name || '기본'], ['비율', (RATIOS.find(r => r[0] === (c.ratio || '45')) || RATIOS[0])[1]],
    ['글꼴', c.font ? fontOf(c.font).name : '—'], ['배경', bgName], ['장 · 글자', `${n}장 · ${[...txt.replace(/\s/g, '')].length}자`],
    ['쓴 날', dt(c.created)], ...(edited ? [['고친 날', dt(c.updated)]] : []), ...((c.place || '').trim() ? [['장소', esc(c.place.trim())]] : [])];
  const sh = panelSheet(`<div class="grab"></div><p class="sh">정보</p>
    <div class="grp">${rows.map(([k, v]) => `<div class="ir"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div class="grp"><button class="it" data-a="read">${ic('read')}글만보기</button></div>
    <button class="okp" data-a="like">이 포맷으로 쓰기</button>`, 'ish');
  $('[data-a=read]', sh.el).onclick = () => { sh.close(); openRead(c); };
  $('[data-a=like]', sh.el).onclick = () => { sh.close(); closeFocus(true); goLike(c); };
}

/* ── 알림 목록 ───────────────────────────────────────── */
// 한 화면: 위에 스위치 (쓰기 알림 + 시간 · 새 포맷 소식), 아래에 알림 전부 (오늘 · 이번 주 · 달마다). 지우지 않아요
// 종류 3가지: 다시 보기 (카드 1번 장) · 새 포맷 소식 · 공지 · 이벤트. 안 읽은 것은 파란 점, 종에도 점
const notes = () => S.pref('notes', []);
function syncNotes() {
  const now = new Date(), list = notes(), have = new Set(list.map(n => n.key));
  let changed = false;
  const add = n => { if (have.has(n.key)) return; have.add(n.key); list.push(n); changed = true; };
  S.cards().forEach(c => {
    const a = c.alarm; if (!a?.d) return;
    let at = new Date(`${a.d}T${a.t || '21:00'}`); if (at > now) return;
    if (a.rep && a.rep !== 'none') {   // 반복: 지나간 것 중 마지막 한 번만 쌓고, 다음 때로 넘겨요
      const step = d => { const x = new Date(d); if (a.rep === 'day') x.setDate(x.getDate() + 1); else if (a.rep === 'week') x.setDate(x.getDate() + 7); else x.setFullYear(x.getFullYear() + 1); return x; };
      let last = at; while (step(last) <= now) last = step(last);
      add({ key: `c:${c.id}:${last.toISOString()}`, k: 'card', cid: c.id, at: last.toISOString() });
      const nx = step(last); c.alarm = { ...a, d: ymdOf(nx) };
    } else { add({ key: `c:${c.id}:${at.toISOString()}`, k: 'card', cid: c.id, at: at.toISOString() }); delete c.alarm; }
    S.saveCard(c, false);
  });
  // 새 템플릿: 처음 쓴 날로부터 2주 전 것부터 (연습용 템플릿은 빼요)
  let from = S.pref('notesFrom', null); if (!from) { from = now.toISOString(); S.setPref('notesFrom', from); }
  const since = Date.parse(from) - 14 * 864e5;
  T.TEMPLATES.filter(t => !t.dummy && Date.parse(t.added + 'T09:00:00') >= since && Date.parse(t.added + 'T09:00:00') <= now).forEach(t => add({ key: 't:' + t.id, k: 'tpl', tid: t.id, at: new Date(t.added + 'T09:00:00').toISOString() }));
  if (changed) S.setPref('notes', list);
  return list;
}
const unread = () => syncNotes().some(n => !n.read);
function viewNotes(fromSet) {
  const list = [...syncNotes()].sort((a, b) => b.at.localeCompare(a.at));
  const on = S.pref('remind', false), tm = TIMES.find(x => x[0] === S.pref('remindAt', '21:00'))?.[1] || '밤 9:00';
  const sw = sgrp(srow('pen', '쓰기 알림', '', { tg: on, a: 'remind' }), srow('clock', '시간', tm, { go: '#/set/alarmtime' }), srow('spark', '새 포맷 소식', '', { tg: S.pref('news', false), a: 'news' }));
  const today = S.today(), wk = Date.now() - 7 * 864e5;
  const grpOf = n => { const d = ymdOf(new Date(n.at)); if (d === today) return '오늘'; if (Date.parse(n.at) >= wk) return '이번 주'; return d.slice(0, 4) === today.slice(0, 4) ? `${+d.slice(5, 7)}월` : `${d.slice(0, 4)}년 ${+d.slice(5, 7)}월`; };
  const when = n => { const d = new Date(n.at), s = ymdOf(d); return s === today ? hmOf(d) : `${md(s)} ${hmOf(d)}`; };
  const rowOf = n => {
    const i = list.indexOf(n);
    if (n.k === 'card') { const c = S.card(n.cid); return `<button class="nrw${n.read ? '' : ' new'}" data-i="${i}"><span class="nth"><span class="view"></span></span><span class="nt"><b>다시 볼 카드예요</b><small>${c ? esc(cardText(c).replace(/\s+/g, ' ').trim().slice(0, 60)) || esc(T.labelOf(c) || '') : '지운 카드예요'}</small><small>${when(n)}</small></span></button>`; }
    if (n.k === 'tpl') { const t = T.tpl(n.tid); return `<button class="nrw${n.read ? '' : ' new'}" data-i="${i}"><span class="nth sq"><span class="view"></span></span><span class="nt"><b>새 템플릿이 나왔어요</b><small>${esc(t?.name || '')} · ${esc(t?.kind || '')}</small><small>${when(n)}</small></span></button>`; }
    return `<button class="nrw${n.read ? '' : ' new'}" data-i="${i}"><span class="nth ic0">${ic('bell')}</span><span class="nt"><b>${esc(n.title || '공지')}</b><small>${esc(n.body || '')}</small><small>${when(n)}</small></span></button>`;
  };
  const head = fromSet ? sw : `<details class="nsw"><summary class="sgp"><span class="srw">${ic('bell')}<span class="l">알림 설정</span><span class="v"><span>${on ? '쓰기 알림 켜짐' : ''}</span>${ic('next')}</span></span></summary>${sw}</details>`;
  setShell('알림', `${head}<div class="nls"></div>${list.length ? '' : `<div class="empty"><span class="i">${ic('bell')}</span><b>아직 알림이 없어요</b><span>카드 ⋯ › 알림에서 다시 볼 때를 정해 보세요</span></div>`}<div class="nmore"></div>`, { up: fromSet ? '#/set' : '#/' });
  [['remind', 'remind'], ['news', 'news']].forEach(([a, k]) => $(`[data-a=${a}]`).onclick = e => { e.preventDefault(); const v = !S.pref(k, false); S.setPref(k, v); e.currentTarget.querySelector('.tg').classList.toggle('on', v); });
  const host = $('.nls'); let shown = 0, lastG = null, gp = null;
  const more = () => {   // 30개씩, 내리면 이어서
    list.slice(shown, shown + 30).forEach(n => {
      const g = grpOf(n);
      if (g !== lastG) { host.insertAdjacentHTML('beforeend', `<h4 class="nh">${g}</h4><div class="sgp ngp"></div>`); gp = host.lastElementChild; lastG = g; }
      gp.insertAdjacentHTML('beforeend', rowOf(n));
      const b = gp.lastElementChild, v = $('.view', b);
      if (n.k === 'card') { const c = S.card(n.cid); if (c) { v.style.aspectRatio = (1 / arOf(c)).toFixed(4); mount(v, { ...c, pages: c.pages?.slice(0, 1), pst: c.pst?.slice(0, 1) }); } }
      if (n.k === 'tpl') tplTile(v, T.tpl(n.tid), false, true);
    });
    shown = Math.min(list.length, shown + 30);
  };
  more();
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting && shown < list.length) more(); }); io.observe($('.nmore'));
  host.addEventListener('click', e => {
    const b = e.target.closest('.nrw'); if (!b) return;
    const n = list[+b.dataset.i]; if (!n) return;
    if (!n.read) { const all = notes(), x = all.find(y => y.key === n.key); if (x) { x.read = true; S.setPref('notes', all); } n.read = true; b.classList.remove('new'); }
    if (n.k === 'card') { const c = S.card(n.cid); if (!c) return toast('지운 카드예요'); return openFocus(b, c); }
    if (n.k === 'tpl') return go('#/ti/' + n.tid);
    go('#/set/news');
  });
  cleanup = () => { io.disconnect(); closeFocus(true); };
}

// 비슷한 카드 (크게 보기 끝): 내 카드 중 다른 해 같은 날 → 같은 장소 → 같은 종류 · 배경 → 가까운 날짜 순으로 5장
function related(c) {
  const day = x => Date.parse((x.date || '') + 'T12:00:00') / 864e5;
  const t = day(c), place = (c.place || '').trim();
  return S.cards().filter(m => m.id !== c.id).map(m => {
    let sc = 0;
    if (m.date?.slice(5) === c.date?.slice(5) && m.date !== c.date) sc += 100;
    if (place && (m.place || '').trim() === place) sc += 50;
    if (m.fmt === c.fmt) sc += 15;
    if (c.bg?.id && m.bg?.id === c.bg.id) sc += 20;
    sc += Math.max(0, 10 - Math.abs(day(m) - t) / 3);
    return { m, sc };
  }).sort((a, b) => b.sc - a.sc).map(x => x.m);   // 11-11: 수 제한 없이 (점수 → 날짜가 가까운 순)
}
function relHtml(list, head = '비슷한 카드', cur, mk = esc) {
  return list.length ? `<h4>${head}</h4><div class="rl">${list.map(m => `<button class="rr${m.id === cur ? ' on' : ''}" data-id="${m.id}"><div class="th"></div><div class="m"><small>${+m.date.slice(0, 4)}년 ${+m.date.slice(5, 7)}월 ${+m.date.slice(8, 10)}일 · ${T.labelOf(m)}</small><p>${mk(cardText(m).replace(/\s+/g, ' ').trim())}</p></div></button>`).join('')}</div>` : '';
}

// 확인 창: 취소 · 빨간 버튼. 바깥을 누르면 취소
function ask(msg, yes, o = {}) {   // o.white: 지우는 게 아닌 확인 (흰 버튼) · o.one: 버튼 하나 (닫기)
  return new Promise(done => {
    const bg = document.createElement('div'); bg.className = 'ask-bg';
    bg.innerHTML = `<div class="ask" role="alertdialog"><p>${msg}</p><div${o.one ? ' class="one"' : ''}>${o.one ? '' : '<button data-r="0">취소</button>'}<button class="${o.white ? 'wht' : 'red'}" data-r="1">${yes}</button></div></div>`;
    bg.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === bg) { bg.classList.add('out'); setTimeout(() => bg.remove(), 160); done(b?.dataset.r === '1'); } });
    document.body.appendChild(bg);
  });
}

// 크게 보기: 카드 전체를 나누지 않은 긴 한 장으로. 피드 카드 자리에서 커지며 나오고, 길면 위아래로 밀어 읽어요.
// 짧으면 화면 가운데. 누르면 제자리로 줄어들며 피드로
let focus = null;
// 화면 첫 줄 자리(--top = 시계 줄 + 30px)를 실제 픽셀로. env()는 글자로만 읽혀서 재 봐요
function topGap() {
  const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;height:var(--top)'; document.body.appendChild(p);
  const h = p.offsetHeight; p.remove(); return h;
}
// opt.found = { q, list }: 검색에서 열면 끝에 비슷한 카드 대신 검색 결과 전부 (순서 그대로, 지금 보는 줄만 밝게 + 몇 번째인지)
function openFocus(it, c, opt = {}) {
  if (focus) return;
  const view = $('.view', it), r = view.getBoundingClientRect();
  const ov = document.createElement('div'); ov.className = 'fv';
  ov.innerHTML = '<div class="fvs"><div class="fi fvb"></div></div>';   // .play 은 liveMid 가 (가운데 하나만)
  const sc = $('.fvs', ov), box = $('.fvb', ov);
  document.body.appendChild(ov);
  const el = renderCard(c); box.appendChild(el); fitCard(el, c);
  const T = box.clientWidth, H = box.offsetHeight;
  // 11-12 74차: 인스타처럼 길이와 상관없이 늘 ← 줄 바로 아래부터 (짧은 카드를 가운데 두던 것 뺌)
  const top = topGap() + 52;
  box.style.marginTop = top + 'px';
  // 피드 칸 크기로 줄이면서 칸 밖(긴 카드의 아래쪽)은 같은 움직임으로 잘라요: 위 · 아래가 함께 들어가요
  const clip = () => `inset(0 0 ${Math.max(0, H - r.height * T / r.width)}px 0 round ${6 * T / r.width}px)`;
  const from = () => { const b = box.getBoundingClientRect(), k = r.width / T; return `translate(${r.left - b.left}px,${r.top - b.top}px) scale(${k})`; };
  box.style.transition = 'none'; box.style.transform = from(); box.style.clipPath = clip(); view.style.visibility = 'hidden';
  // 뒤 피드는 그대로(보던 자리 유지)
  ov.addEventListener('wheel', e => { if (sc.scrollHeight <= sc.clientHeight) e.preventDefault(); }, { passive: false });
  requestAnimationFrame(() => requestAnimationFrame(() => { box.style.transition = ''; ov.classList.add('in'); box.style.transform = ''; box.style.clipPath = 'inset(0 0 0 0 round 14px)'; }));
  // 11-04: 크게 보기는 모두 왼쪽 위 ‹ 뒤로로만 닫혀요 (내려 읽다 눌러도 안 닫히게)
  // 11-11: 위 줄 = ← 뒤로(바로 전 카드) · ✕ 닫기(두 장째부터, 처음 연 화면 그 자리로). 홈처럼 내리면 숨고 올리면 나와요
  const hd = document.createElement('div'); hd.className = 'fvh';
  hd.innerHTML = `<button class="cb fvx" aria-label="뒤로">${ic('back')}</button><button class="cb fvc" aria-label="닫기" hidden>${ic('close')}</button>`; ov.appendChild(hd);
  const bk = $('.fvx', hd), cx = $('.fvc', hd);
  bk.addEventListener('click', e => { e.stopPropagation(); if (focus?.stack?.length) return focus.back(); closeFocus(); });
  cx.addEventListener('click', e => { e.stopPropagation(); closeFocus(); });
  { let y0 = 0; sc.addEventListener('scroll', () => { const y = sc.scrollTop, dy = y - y0; y0 = y; hd.classList.toggle('sc', y > 8); if (y <= 8) hd.classList.remove('up'); else if (dy > 6) hd.classList.add('up'); else if (dy < -2) hd.classList.remove('up'); }, { passive: true }); }
  focus = { ov, box, view, from, clip, y: scrollY, c, onClose: opt.onClose, stack: [] };
  // 60 고침 (11-05): 크게 보기는 어디서 열어도 스스로 움직여요 (책 · 달력 · 검색에서 열어도 아트 흐름 · 영상)
  box._card = c; box.dataset.kd = 1;   // 맨 위 카드도 움직일 후보 (표시 알약은 안 붙여요)
  focus.live = liveMid(() => [box, ...$$('.rmas .fi:not(.rph)', ov)], { overlay: false, keep: true });
  if (!c.sample && c.id) { const fm = document.createElement('div'); fm.className = 'rel fmemo'; fm.innerHTML = focusRow(c) + memoHtml(c); sc.appendChild(fm);
    fm.addEventListener('click', e => { if (!e.target.closest('[data-a=more]')) return; e.stopPropagation(); focusMenu(); }); }   // 메모: 카드 바로 아래
  if (!c.sample && c.id) {   // 끝에 비슷한 카드: 누르면 그 카드가 이 화면에서 바뀌고, 닫으면 처음 연 카드 자리로
    const rel = document.createElement('div'); rel.className = 'rel'; sc.appendChild(rel);
    const fill = cc => {
      const f = opt.found;
      if (opt.seq) { rel.innerHTML = ''; return; }   // 책에서 열면 비슷한 카드 대신 좌우로 넘기기
      if (!f || !f.rows) return fillMas(cc, f);
      rel.innerHTML = relHtml(f.list, `${esc(f.q)} 검색 결과 <b>${f.list.findIndex(m => m.id === cc.id) + 1}/${f.list.length}</b>`, cc.id, f.hl);
      $$('.rr', rel).forEach(b => { const m = S.card(b.dataset.id); if (!m) return; const th = $('.th', b); th.style.background = toneOf(m); th.classList.toggle('short', arOf(m) < 1.25); mount(th, m); b.onclick = e => { e.stopPropagation(); swap(m); }; });
    };
    // 비슷한 카드 2열: 더 짧은 열에 차례로, 20장씩 (아래 가까이 오면 이어서). 누르면 그 카드가 크게 (지금 카드와 보던 자리는 뒤로를 위해 기억)
    let mas = [], put = 0, hs = [0, 0];
    const lazy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; lazy.unobserve(e.target); const ph = e.target, m = ph._card; if (!ph.isConnected) return;
      const t = feedItem(m, true, { open: () => { focus.stack.push({ c: focus.c, y: sc.scrollTop }); swap(m); } }); ph.replaceWith(t);
    }), { root: sc, rootMargin: '600px 0px' });
    const more = () => {
      const cols = $$('.rmas .mc', rel); if (!cols.length || put >= mas.length) return;
      mas.slice(put, put + 10).forEach(m => {   // 자리만: 카드 비율 칸 + 아래 줄 높이 (그리는 건 보일 때)
        const i = hs[1] < hs[0] ? 1 : 0, ph = document.createElement('div'); ph.className = 'fi tile rph'; ph._card = m;
        ph.innerHTML = `<div class="fx" style="aspect-ratio:${(1 / arOf(m)).toFixed(4)};background:${toneOf(m)}"></div><p class="mt"></p>`;
        cols[i].appendChild(ph); lazy.observe(ph); hs[i] += arOf(m) + .22;
      });
      put = Math.min(mas.length, put + 10);
    };
    const fillMas = (cc, f) => {
      mas = f ? f.list.filter(m => m.id !== cc.id) : related(cc); put = 0; hs = [0, 0];
      rel.innerHTML = mas.length ? `<h4>${f ? `${esc(f.q)} 검색 결과` : '비슷한 카드'}</h4><div class="feed two rmas"><div class="mc"></div><div class="mc"></div></div>` : '';
      more();
    };
    sc.addEventListener('scroll', () => { if (sc.scrollTop + sc.clientHeight > sc.scrollHeight - 1200) more(); }, { passive: true });
    focus.lazy = lazy;
    focus.back = () => { const p = focus.stack.pop(); if (!p) return; swap(p.c, true); requestAnimationFrame(() => { for (let k = 0; k < 60 && sc.scrollHeight - sc.clientHeight < p.y && put < mas.length; k++) more(); sc.scrollTop = p.y; }); };
    const swap = (m, keep) => {
      box.innerHTML = ''; const el2 = renderCard(m); box.appendChild(el2); fitCard(el2, m); box._card = m;
      box.style.marginTop = (topGap() + 52) + 'px';   /* 72차: 비슷한 카드로 바꿀 때도 가운데 말고 위에 (첫 크게 보기와 같게) */
      focus.c = m; focus.swapped = true; fill(m); $('.fmemo', ov).innerHTML = focusRow(m) + memoHtml(m); if (!keep) sc.scrollTo(0, 0);
      $('.fvc', ov).hidden = !focus.stack.length; $('.fvh', ov).classList.remove('up');
    };
    fill(c);
    // 책에서 연 크게 보기: 좌우로 밀면 책 순서대로 앞 · 뒤 카드 (위아래는 그 카드 읽기)
    if (opt.seq) {
      let p0 = null;
      ov.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; });
      ov.addEventListener('pointerup', e => {
        if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        ov._step(dx < 0 ? 1 : -1);
      });
      ov._step = n => {   // n = 1 다음 카드, -1 앞 카드 (PC ←/→ 도 이걸로)
        if (focus?.ov !== ov || focus.closing) return; const dx = -n;
        const i = opt.seq.findIndex(m => m.id === focus.c.id), m = opt.seq[i + (dx < 0 ? 1 : -1)];
        if (!m) return pill(dx < 0 ? '마지막 카드예요' : '첫 카드예요');
        box.style.transition = 'transform .18s ease, opacity .18s ease'; box.style.transform = `translateX(${dx < 0 ? -40 : 40}px)`; box.style.opacity = '0';
        setTimeout(() => { swap(m); box.style.transition = 'none'; box.style.transform = `translateX(${dx < 0 ? 40 : -40}px)`; requestAnimationFrame(() => { box.style.transition = 'transform .22s ease, opacity .22s ease'; box.style.transform = ''; box.style.opacity = ''; }); }, 180);
      };
    }
  }
}
function focusMenu() {
  const c = focus?.c; if (!c) return;
  const redraw = () => { const fm = focus && $('.fmemo', focus.ov); if (fm) fm.innerHTML = focusRow(focus.c) + memoHtml(focus.c); };
  const mark = () => { c.mark = !c.mark; S.saveCard(c, false); syncCard(c); redraw(); toast(c.mark ? '책갈피에 넣었어요' : '책갈피에서 뺐어요'); };
  const del = async () => {
    if (!(await ask('이 카드를 지울까요?', '삭제'))) return;
    S.removeCard(c.id); closeFocus(true); $$(`.fi[data-k="${c.id}"], .fi[data-k="r:${c.id}"], .fi[data-id="${c.id}"]`).forEach(x => x.remove());
  };
  sheet(`${+c.date.slice(5, 7)}월 ${+c.date.slice(8, 10)}일 · ${T.labelOf(c) || ''}`, () => [[
    { icon: 'bookmark', label: c.mark ? '책갈피 빼기' : '책갈피', on: c.mark, run: mark },
    { icon: 'save', label: '이미지 저장', run: () => saveCard(c) },
    { icon: 'pen', label: '고치기', run: () => go(`#/edit/${c.id}`) },
    { icon: 'grid', label: '이 포맷으로 쓰기', run: () => goLike(c) },
  ], cardExtra(c), [{ icon: 'trash', label: '지우기', red: true, run: del }]]);
}
function closeFocus(now) {
  if (!focus || focus.closing) return;
  const f = focus; f.closing = true; f.lazy?.disconnect(); f.live?.(); f.ov.querySelector('.fvh')?.classList.add('out');
  const done = () => { f.view.style.visibility = ''; f.ov.remove(); if (scrollY !== f.y) scrollTo(0, f.y); focus = null; f.onClose?.(f.c); };
  if (now) return done();
  if (f.swapped) { f.view.style.visibility = ''; f.ov.classList.add('fade'); return setTimeout(done, 300); }   // 다른 카드로 바꿨으면 그냥 사라지고 처음 자리 그대로
  f.ov.classList.remove('in'); f.box.style.transform = f.from(); f.box.style.clipPath = f.clip();
  setTimeout(done, 380);
}

/* ── 검색 ───────────────────────────────────────────── */
// 칸에 치는 대로 바로 찾아요: 글 · 장소 · 종류(포맷 이름) · 날짜. 결과는 홈 2열과 같은 칸 + 찾은 낱말이 든 문장 + 날짜 · 장소.
// 비었을 때는 최근 검색 · 장소 · 종류 · 책갈피 목록 (모두 같은 목록 줄). 줄을 누르면 칸에 그 글자가 들어가고 왼쪽 아이콘만 바뀌어요.
// 결과 카드를 누르면 카드 보기(1열 한 장) → 카드를 누르면 큰 화면 + 끝에 검색 결과 목록. 포맷 고르기의 검색도 이 화면 (왼쪽에 뒤로)
const PIN = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const CLK = '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const ymd = d => `${+d.slice(0, 4)}년 ${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
const md = d => (d.slice(0, 4) !== S.today().slice(0, 4) ? `${+d.slice(0, 4)}년 ` : '') + `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`;
// 146차: 카드 아래 글 = 아트 · 포스터는 내용글 (+ 좋은글), 기본 · 디자인은 카드 글 그대로
const quoteLine = q => q?.t?.trim() ? `“${q.t.trim()}”${q.src?.trim() ? ' — ' + q.src.trim() : ''}` : '';
const bodyText = c => capOn(c) ? (c.note || '').replace(/\n{3,}/g, '\n\n').trim() : [c.grp ? (c.ttl || '').trim() : '', cardText(c).replace(/\n{3,}/g, '\n\n').trim()].filter(Boolean).join('\n');   // 157-5: 제목 다음 빈 줄 없이 바로 내용   // 154차: 기본 글쓰기 제목은 카드 아래 글 맨 위에
const feedText = c => capOn(c) ? [bodyText(c), quoteLine(c.quote)].filter(Boolean).join('\n\n') : c.grp ? bodyText(c) : cardText(c);   // 157-5: 기본 단계 쓰기도 제목 다음 줄에 바로 내용
const flat = c => feedText(c).replace(/\s+/g, ' ').trim();
// 찾은 낱말을 드래그한 것처럼 (모서리 없는 반투명 네모)
function hl(t, words) {
  const lw = t.toLowerCase(), hit = new Array(t.length).fill(false);
  words.forEach(w => { if (!w) return; let i = 0; while ((i = lw.indexOf(w, i)) >= 0) { for (let k = i; k < i + w.length; k++) hit[k] = true; i += w.length; } });
  let out = '', on = false;
  for (let i = 0; i < t.length; i++) { if (hit[i] !== on) { out += on ? '</mark>' : '<mark>'; on = hit[i]; } out += esc(t[i]); }
  return out + (on ? '</mark>' : '');
}
// 날짜 말: 오늘 · 어제 · 올해 · 작년 · 재작년 · 2025(년) · 10월 · 10월 3일 · 작년 10월 · 2025년 10월 3일. 날짜 말이 아니면 null
function dateQ(q) {
  const t = S.today(), Y = +t.slice(0, 4), p2 = n => String(n).padStart(2, '0'), day = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
  const s = q.replace(/\s+/g, ' ').trim();
  if (s === '오늘') return { from: t, to: t, label: ymd(t) };
  if (s === '어제') { const d = new Date(Date.parse(t + 'T12:00:00') - 864e5), y = day(d.getFullYear(), d.getMonth() + 1, d.getDate()); return { from: y, to: y, label: ymd(y) }; }
  const m = s.match(/^(?:(올해|작년|재작년|(\d{4})년?)\s*)?(?:(\d{1,2})월(?:\s*(\d{1,2})일)?)?$/);
  if (!m || (!m[1] && !m[3])) return null;
  const y = m[2] ? +m[2] : { 올해: Y, 작년: Y - 1, 재작년: Y - 2 }[m[1]];
  const mo = m[3] ? +m[3] : 0, d = m[4] ? +m[4] : 0;
  if (mo > 12 || d > 31 || (m[2] && (y < 1900 || y > 2100))) return null;
  if (!y) return { mo, d, label: d ? `${mo}월 ${d}일` : `${mo}월` };   // 해 없이 10월 · 10월 3일 = 해마다
  if (!mo) return { from: day(y, 1, 1), to: day(y, 12, 31), label: `${y}년` };
  if (!d) return { from: day(y, mo, 1), to: day(y, mo, 31), label: `${y}년 ${mo}월` };
  return { from: day(y, mo, d), to: day(y, mo, d), label: ymd(day(y, mo, d)) };
}
const inDate = (c, r) => c.date && (r.from ? c.date >= r.from && c.date <= r.to : +c.date.slice(5, 7) === r.mo && (!r.d || +c.date.slice(8, 10) === r.d));

function viewSearch(fromPick) {
  const mine = S.cards();
  app.innerHTML = `${MOOD}<div class="srch">${/* 75차: 검색 탭도 큰 제목 없이 검색창이 맨 위 */''}<header class="sbar">${fromPick ? `<button class="cb bk" data-a="back" aria-label="뒤로">${ic('back')}</button>` : ''}
    <label class="fld"><span class="li">${ic('search')}</span><input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="검색 · 글, 장소, 날짜, 포맷"><button class="x" data-a="clr" aria-label="지우기" hidden>${ic('close')}</button></label></header>
    <main class="sbody"></main></div>${fromPick ? '' : nav('search')}`;
  bindNav();
  const stopMood = paintMood($('.amb'));   // 10-31: 템플릿홈과 같은 바탕
  const inp = $('.srch input'), body = $('.sbody'), li = $('.srch .li'), clr = $('[data-a=clr]');
  $('[data-a=back]')?.addEventListener('click', () => go('#/pick'));
  let mode = null, words = [], found = [], shown = 0, timer = 0, sv = null;   // mode = { k: 'place' | 'fmt' | 'mark', v }

  // 최근 검색 (5개, 같은 건 위로)
  const recents = () => S.pref('recent', []);
  const remember = () => {
    const q = inp.value.trim(); if (!q) return;
    S.setPref('recent', [{ q, k: mode?.k, v: mode?.v }, ...recents().filter(r => r.q !== q || r.k !== mode?.k)].slice(0, 5));
  };
  const icon = m => !m ? ic('search') : m.k === 'place' ? PIN : m.k === 'mark' ? ic('bookmark') : `<span class="fth" style="background:${toneOf(sampleCard(m.v, S.today()))}"></span>`;
  const setMode = (m, q) => { mode = m; inp.value = q; li.innerHTML = icon(m); run(); };

  // 처음 화면: 목록 줄 (장소 · 종류는 많이 쓴 순 3줄, 더 있으면 더보기로 그 자리에서 펼침)
  const count = key => { const n = new Map(); mine.forEach(c => { const k = key(c); if (k) n.set(k, (n.get(k) || 0) + 1); }); return [...n].sort((a, b) => b[1] - a[1]); };
  const row = (icn, label, n, extra = '') => `<button class="it" ${extra}>${icn}<span class="tl">${label}</span>${n ? `<span class="n">${n}</span>` : ''}</button>`;
  const group = (head, rows, k) => rows.length ? `<h4>${head}</h4><div class="grp${rows.length > 3 ? ' fold' : ''}" data-g="${k}">${rows.join('')}${rows.length > 3 ? '<button class="it more" data-a="more">더보기</button>' : ''}</div>` : '';
  // 11-11: 검색에서 열어 본 카드 (최근 6장, 다시 보면 맨 앞으로)
  const seenIds = () => S.pref('seenCards', []);
  const seen = c => S.setPref('seenCards', [c.id, ...seenIds().filter(id => id !== c.id)].slice(0, 6));
  function home() {
    const rc = recents(), mk = mine.filter(c => c.mark).length;
    const byId = new Map(mine.map(c => [c.id, c])), sc = seenIds().map(id => byId.get(id)).filter(Boolean);
    body.innerHTML = `<div class="sl">${rc.length ? `<h4>최근 검색</h4><div class="grp">${rc.map((r, i) => `<div class="it rcn" data-i="${i}">${r.k ? icon(r) : CLK}<span class="tl">${esc(r.q)}</span><button class="x" data-a="rm" aria-label="지우기">${ic('close')}</button></div>`).join('')}</div>` : ''}
      ${sc.length ? '<h4>최근 본 카드</h4><div class="feed two sres sseen"><div class="mc"></div><div class="mc"></div></div>' : ''}
      ${group('장소', count(c => (c.place || '').trim()).map(([p, n]) => row(PIN, esc(p), n, `data-k="place" data-v="${esc(p)}"`)), 'place')}
      ${group('종류', count(c => c.fmt).filter(([f]) => LABEL[f]).map(([f, n]) => row(icon({ k: 'fmt', v: f }), LABEL[f], n, `data-k="fmt" data-v="${f}"`)), 'fmt')}
      ${mk ? `<div class="grp">${row(ic('bookmark'), '책갈피', mk, 'data-k="mark" data-v="1"')}</div>` : ''}</div>`;
    $$('.rcn', body).forEach(el => {
      const r = rc[+el.dataset.i];
      el.onclick = e => { if (e.target.closest('[data-a=rm]')) { S.setPref('recent', recents().filter(x => !(x.q === r.q && x.k === r.k))); return home(); } setMode(r.k ? { k: r.k, v: r.v } : null, r.q); };
    });
    $$('[data-k]', body).forEach(b => b.onclick = () => setMode({ k: b.dataset.k, v: b.dataset.v }, b.dataset.k === 'fmt' ? LABEL[b.dataset.v] : b.dataset.k === 'mark' ? '책갈피' : b.dataset.v));
    $$('[data-a=more]', body).forEach(b => b.onclick = () => { const g = b.closest('.grp'), open = g.classList.toggle('open'); b.textContent = open ? '접기' : '더보기'; });
    if (sc.length) { found = sc; words = []; dqNow = null; const cols = $$('.sseen .mc', body), h = [0, 0]; sc.forEach(c => { const i = h[1] < h[0] ? 1 : 0; cols[i].appendChild(tile(c)); h[i] += arOf(c) + .3; }); }
  }

  // 찾기
  function run() {
    clearTimeout(timer);
    const q = inp.value.trim(); clr.hidden = !inp.value;
    if (!q) { mode = null; li.innerHTML = icon(null); return home(); }
    words = mode ? [] : q.toLowerCase().split(/\s+/).filter(Boolean);
    let head = '', fmts = [], dq = null;
    if (mode?.k === 'place') found = mine.filter(c => (c.place || '').trim() === mode.v);
    else if (mode?.k === 'fmt') { found = mine.filter(c => c.fmt === mode.v); fmts = T.TEMPLATES.filter(t => t.fmt === mode.v && !t.dummy).slice(0, 1); }
    else if (mode?.k === 'mark') found = mine.filter(c => c.mark);
    else {
      const hay = c => [flat(c), (c.memos || []).map(m => m.t).join(' '), c.place || '', T.labelOf(c) || '', c.date ? ymd(c.date) : ''].join(' ').toLowerCase();
      const has = c => { const h = hay(c); return words.every(w => h.includes(w)); };
      dq = dateQ(q);
      if (dq) {   // 그 기간 카드 (최근 날짜가 위) → 글에 같은 말이 있는 카드는 그 뒤에
        const inR = mine.filter(c => inDate(c, dq)).sort((a, b) => b.date.localeCompare(a.date));
        found = [...inR, ...mine.filter(c => !inDate(c, dq) && flat(c).toLowerCase().includes(q.toLowerCase()))];
        head = `${dq.label} · `;
      } else found = mine.filter(has);
      fmts = T.TEMPLATES.filter(t => !t.dummy && words.every(w => T.hit(t, w)));   // 163차: 예전 포맷 3개가 아니라 모든 템플릿 (이름 · 종류 · 태그)
    }
    // 포맷 줄: 최대 3줄, 더 있으면 더보기로 그 자리에서 펼침. 쓰기 아이콘을 누르면 그 포맷으로 쓰기
    const fl = fmts.map(t => `<div class="fr" data-f="${t.id}"><div class="th"></div><div class="m"><b>${mode ? esc(t.name) : hl(t.name, words)}</b><small>${esc(t.kind)}</small></div><button class="cb" data-a="use" aria-label="이 템플릿으로 쓰기">${ic('pen')}</button></div>`);
    body.innerHTML = `${fl.length ? `<div class="fgrp${fl.length > 3 ? ' fold' : ''}">${fl.join('')}${fl.length > 3 ? '<button class="fmore" data-a="fmore">더보기</button>' : ''}</div>` : ''}
      ${found.length ? `<p class="cnt">${head}내 카드 <b>${found.length}</b></p><div class="feed two sres"><div class="mc"></div><div class="mc"></div></div>`
        : `<div class="empty"><span class="i">${ic('search')}</span><b>찾는 카드가 없어요</b></div>`}`;
    $$('.fr', body).forEach(r => { const t = T.tpl(r.dataset.f); if (!t) return; mount($('.th', r), T.exCard(t, 0, true, newSeed())); $('[data-a=use]', r).onclick = () => go(`#/write/t-${t.id}`); });
    $('[data-a=fmore]', body)?.addEventListener('click', e => { const g = e.target.closest('.fgrp'), open = g.classList.toggle('open'); e.target.textContent = open ? '접기' : '더보기'; });
    shown = 0; more(dq);
  }
  // 결과 칸: 더 짧은 열에 차례로, 30장씩 (내리면 이어서)
  let hs = [0, 0], dqNow = null;
  function more(dq) {
    if (dq !== undefined) { dqNow = dq; hs = [0, 0]; }
    const cols = $$('.sres .mc', body); if (!cols.length) return;
    found.slice(shown, shown + 30).forEach(c => { const i = hs[1] < hs[0] ? 1 : 0; cols[i].appendChild(tile(c)); hs[i] += arOf(c) + .3; });
    shown = Math.min(found.length, shown + 30);
  }
  // 찾은 낱말이 든 곳부터 두 줄 (앞이 잘리면 …)
  const snip = c => {
    const t = flat(c); if (!words.length) return esc(t.slice(0, 80));
    const lt = t.toLowerCase(), at = Math.min(...words.map(w => { const i = lt.indexOf(w); return i < 0 ? 1e9 : i; }));
    if (at === 1e9) { const m = (c.memos || []).find(x => words.some(w => x.t.toLowerCase().includes(w))); if (m) return '메모 · ' + hl(m.t.slice(0, 80), words); }   // 메모에서 찾은 카드
    const st = at === 1e9 || at < 12 ? 0 : at - 8;
    return (st ? '…' : '') + hl(t.slice(st, st + 90), words);
  };
  const metaOf = c => {
    const d = c.date ? md(c.date) : '', pl = (c.place || '').trim();
    const dh = dqNow && inDate(c, dqNow) ? `<mark>${esc(d)}</mark>` : esc(d);
    const ph = mode?.k === 'place' ? `<mark>${esc(pl)}</mark>` : hl(pl, words);
    const fm = mode?.k === 'fmt' || (words.length && words.every(w => (T.labelOf(c) || '').toLowerCase().includes(w)) && !words.every(w => `${flat(c)} ${pl}`.toLowerCase().includes(w))) ? `<mark>${esc(T.labelOf(c))}</mark>` : '';
    return [dh, pl ? ph : '', fm].filter(Boolean).join(' · ');
  };
  function tile(c) {
    const it = document.createElement('article'); it.className = 'fi tile'; it.dataset.id = c.id; it._card = c;
    it.innerHTML = `<div class="fx"><div class="view"></div><span class="pc bd" hidden></span></div><div class="sm"><p>${snip(c)}</p><small>${metaOf(c)}</small></div>`;
    const view = $('.view', it), pc = $('.pc', it);
    mount(view, c); pageInto(view, c, (i, n) => pcNum(pc, `${i}/${n}`));
    it.onclick = () => { remember(); seen(c); if (!focus) openFocus(it, c, { found: { q: inp.value.trim() || '최근 본 카드', list: found.slice() } }); };   // 11-11: 홈과 같은 크게 보기
    return it;
  }

  // 카드 보기 (1열 한 장 + 아이콘 줄 + 찾은 곳 한 줄). 카드를 누르면 큰 화면, 끝에 검색 결과 전부. ✕는 결과 그 자리로
  function openCard(c) {
    closeCard();
    const list = found.slice(), q = inp.value.trim(), w = words.slice();
    sv = document.createElement('div'); sv.className = 'scv';
    sv.innerHTML = `<header class="svt"><button class="cb" data-a="x" aria-label="뒤로">${ic('back')}</button></header><div class="svb"></div>`;
    const it = feedItem(c, false, { open: (el, cc) => openFocus(el, cc, { found: { q, list, hl: t => hl(t, w) } }), ex: () => snip(c), onDel: () => { closeCard(); run(); } });
    it.classList.add('play'); $('.svb', sv).appendChild(it);
    $('[data-a=x]', sv).onclick = closeCard;
    document.body.appendChild(sv); inp.blur();
    requestAnimationFrame(() => sv?.classList.add('in'));
  }
  function closeCard() { if (!sv) return; const s = sv; sv = null; closeFocus(true); s.classList.remove('in'); setTimeout(() => s.remove(), 250); }

  inp.addEventListener('input', () => {
    if (mode) { mode = null; li.innerHTML = icon(null); }   // 줄로 고른 걸 고치면 보통 검색으로
    clearTimeout(timer); timer = setTimeout(run, 120);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); remember(); inp.blur(); } });
  clr.addEventListener('click', e => { e.preventDefault(); setMode(null, ''); inp.focus(); });
  // 결과를 내리면 키보드가 내려가요. 바닥 가까이 오면 다음 30장
  let y0 = scrollY;
  const onScroll = () => {
    if (document.activeElement === inp && Math.abs(scrollY - y0) > 12) inp.blur();
    $('.srch')?.classList.toggle('sc', scrollY > 8);   // 내리면 위 칸 뒤를 흐리게
    if (shown < found.length && innerHeight + scrollY > document.body.scrollHeight - 900) more();
  };
  const onFocus = () => { y0 = scrollY; };
  inp.addEventListener('focus', onFocus);
  addEventListener('scroll', onScroll, { passive: true });
  // 카드 보기 · 큰 화면의 움직이는 배경 (아트는 흐르고, 영상은 그 카드만)
  let anim = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = now => {
    anim = requestAnimationFrame(tick);
    if (document.hidden) return V.sync([]);
    if (focus) return;   // 크게 보기는 스스로
    const host = sv; if (!host) return;   // 결과 칸 영상은 liveMid 가 맡아요
    if (!still) $$('.fi.play canvas.bgc', host.closest('.fv, .scv') || host).forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01));
    const cv = $$('canvas.bgv', host).find(x => { const r = x.getBoundingClientRect(); return r.width && r.left > -r.width / 2 && r.left < innerWidth - r.width / 2; });
    const cc = focus?.c || sv?.querySelector('.fi')?._card, pg = cv?.closest('.pg'), i = +(pg?.dataset.i || 0), b = cv && cc && pageBg(cc, i);
    V.sync(b?.vd ? [{ cv, b, fid: fidOf(cc) }] : []);
  };
  anim = requestAnimationFrame(tick);
  const live = liveMid(() => $$('.srch .sbody .fi'));   // 60: 결과 칸도 가운데 하나만 움직여요
  cleanup = () => { live(); stopMood(); cancelAnimationFrame(anim); V.stop(); removeEventListener('scroll', onScroll); clearTimeout(timer); closeFocus(true); if (sv) { sv.remove(); sv = null; } };

  home();
  // 키보드: 누른 순간 올려 둔 빈 칸에서 이어받아요
  inp.focus(); $$('.kbtmp').forEach(t => t.remove());
}

/* ── 책장 · 달력 ─────────────────────────────────────── */
// 책장: 책등을 가로로 쌓아요. 위에는 저절로 생기는 책(올해 · 책갈피 · 지난해), 한 칸 띄우고 내가 만든 책(최근에 만든 책이 위).
// 두께 = 40px + 카드 1장마다 0.2px (최대 140). 책등은 평평한 색 + 종이 질감만. 오른쪽 위 캡슐로 책장 ↔ 달력 (마지막에 본 쪽을 기억)
const p2 = n => String(n).padStart(2, '0');
const WD = '일월화수목금토';
const dayOf = d => new Date(d + 'T12:00:00');
const addDays = (d, n) => { const t = dayOf(d); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
const localDay = iso => { const t = new Date(iso); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
const thick = n => Math.min(140, 40 + n * .2);
const NO_RANGE = '----.--.-- – --.--';
// 기간: 2026.07.28 – 08.04 (해를 넘기면 양쪽에 연도)
function rangeOf(list) {
  const ds = list.map(c => c.date).filter(Boolean).sort(); if (!ds.length) return NO_RANGE;
  const a = ds[0].replace(/-/g, '.'), b = ds.at(-1).replace(/-/g, '.');
  return `${a} – ${a.slice(0, 4) === b.slice(0, 4) ? b.slice(5) : b}`;
}
// 날짜 순 (최근이 위). 같은 날은 나중에 쓴 카드가 위
const byDate = list => list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || '').localeCompare(a.created || ''));
// 시간은 그날 쓴 카드만 (지난 날짜로 쓴 카드는 쓴 시간이 그날이 아니라서)
function timeOf(c) {
  if (!c.created || localDay(c.created) !== c.date) return '';
  const t = new Date(c.created), h = t.getHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${p2(t.getMinutes())}`;
}
// 날짜 머리: 오늘 · 어제 · 10월 25일 · (올해가 아니면) 2025년 10월 29일
function dayHead(d, n) {
  const t = S.today(), md2 = (d.slice(0, 4) !== t.slice(0, 4) ? `${+d.slice(0, 4)}년 ` : '') + `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`, wd = WD[dayOf(d).getDay()];
  const rel = d === t ? '오늘' : d === addDays(t, -1) ? '어제' : '';
  return rel ? [rel, `${md2} ${wd} · 카드 ${n}`] : [md2, `${wd} · 카드 ${n}`];
}

// 저절로 생기는 책 색 (지난해는 차례로 돌려 써요)
const AUTO_YEAR = ['#2349E0', '#FF7A4D'], AUTO_MARK = ['#F4A6C8', '#3a1d2a'];
const AUTO_PAST = [['#9FB2CF', '#26324a'], ['#D9C9A8', '#3a2e1a'], ['#6F8A72', '#eef4e4'], ['#B98A86', '#2e1a1a']];
function shelfBooks() {
  const all = S.cards(), Y = S.today().slice(0, 4);
  const years = [...new Set(all.map(c => c.date?.slice(0, 4)).filter(Boolean))].filter(y => y !== Y).sort().reverse();
  const yb = (y, [color, ink]) => ({ id: 'y' + y, name: y, icon: 'cal', color, ink, cards: all.filter(c => c.date?.startsWith(y)) });
  const auto = [yb(Y, AUTO_YEAR), { id: 'mark', name: '책갈피', icon: 'bookmark', color: AUTO_MARK[0], ink: AUTO_MARK[1], cards: all.filter(c => c.mark) }, ...years.map((y, i) => yb(y, AUTO_PAST[i % AUTO_PAST.length]))];
  const byId = new Map(all.map(c => [c.id, c]));
  const mine = S.books().map(b => ({ ...b, mine: true, ink: inkOn(b.color), cards: b.ids.map(id => byId.get(id)).filter(Boolean) }));
  return { auto, mine };
}
const bookOf = id => { const { auto, mine } = shelfBooks(); return [...auto, ...mine].find(b => b.id === id) || null; };

// 책등 한 권. o.h = 두께, o.du = 더미, o.tail = 오른쪽 끝에 붙일 것(체크)
function spine(b, o = {}) {
  const n = o.du ? 0 : b.cards?.length || 0, ff = b.font ? fontCssOf(fontOf(b.font)) : '';
  return `<button class="sp${o.du ? ' du' : ''}" data-b="${esc(b.id || '')}" style="background-color:${b.color};--sc:${b.color};color:${b.ink || inkOn(b.color)};height:${o.h || thick(n)}px">
    <span class="tt"${ff ? ` style="font-family:${ff}"` : ''}>${b.icon ? ic(b.icon, b.icon === 'bookmark' ? 'f' : '') : ''}<span>${esc(b.name || '')}</span></span>
    <span class="mt">${o.du ? NO_RANGE : rangeOf(b.cards || [])}<br>카드 ${n}</span>${o.tail || ''}</button>`;
}
// 긴 이름은 작아지고(최소 16px · 담기 줄은 14px), 그래도 넘치면 …
function fitSpines(root, max = 22, min = 16) {
  const run = () => $$('.sp .tt > span', root).forEach(s => {
    const tt = s.parentElement; let fs = max; tt.style.fontSize = fs + 'px';
    while (s.scrollWidth > s.clientWidth + 1 && fs > min) tt.style.fontSize = --fs + 'px';
  });
  run(); document.fonts?.ready.then(run);
}
// 처음 책장이 비어 보이지 않게: 반투명 더미 책등 (0장, 날짜 자리만). 내 책이 생기면 줄고 3권부터 사라져요. 누르면 그 이름 · 색으로 새 책
const DUMMY = [['출근길에 쓴 것들', '#F05A2C', 72], ['여름 여행', '#1F3D2E', 56], ['읽고 남긴 문장', '#7B4CE0', 86, 'serif'], ['혼자 걷기', '#C8F23A', 48], ['고마운 사람', '#4A1F2A', 64, 'serif'], ['비 오는 날', '#E9E2D2', 52]];
const capsule = on => `<div class="cap"><button class="${on === 'shelf' ? 'on' : ''}" data-v="shelf" aria-label="책장">${ic('spines')}</button><button class="${on === 'cal' ? 'on' : ''}" data-v="cal" aria-label="달력">${ic('cal')}</button></div>`;
const bindCap = () => $$('.cap [data-v]').forEach(b => b.onclick = () => { if (!b.classList.contains('on')) location.replace('#/' + b.dataset.v); });   // 탭이라 뒤로 기록은 안 쌓아요

const MOOD = '<div class="amb"><div class="mo"></div><s></s></div><div class="tgr lo"></div>';   // 템플릿홈 · 책장 · 달력 · 책 · 프로필이 같은 바탕 (노이즈 약하게)
function viewShelf() {
  S.setPref('shelfView', 'shelf');
  const { auto, mine } = shelfBooks(), du = mine.length >= 3 ? 0 : 6 - mine.length * 2;
  app.innerHTML = `${MOOD}<div class="shv mood">
    <header class="shtop cpn" style="background-image:${panelCss()}"><div class="tl"><h1>책장</h1><button class="cb vio" data-a="save" aria-label="책장 이미지 저장">${ic('save')}</button><button class="cb" data-a="new" aria-label="새 책">${ic('plus')}</button></div>${capsule('shelf')}</header>
    ${mine.length >= 15 ? `<div class="bkf"><label class="fld"><span class="li">${ic('search')}</span><input type="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="책 이름"></label></div>` : ''}
    <div class="spines">${auto.map(b => spine(b)).join('')}<div class="gap"></div>${mine.map(b => spine(b)).join('')}${DUMMY.slice(0, du).map(([name, color, h, font], i) => spine({ id: 'du' + i, name, color, font }, { du: 1, h })).join('')}</div></div>${nav('shelf')}`;
  bindNav(); bindCap();
  const stopMood = paintMood($('.amb'));
  fitSpines(app);
  $('[data-a=save]').onclick = soon;   // 책장 이미지: 참고 그림이 오면
  $('[data-a=new]').onclick = () => bookSheet(null, () => route());
  $$('.spines .sp').forEach(sp => sp.onclick = () => {
    if (sp.classList.contains('du')) { const [name, color, , font] = DUMMY[+sp.dataset.b.slice(2)]; return bookSheet({ name, color, font }, () => route()); }
    go('#/book/' + encodeURIComponent(sp.dataset.b));
  });
  const f = $('.bkf input');
  f?.addEventListener('input', () => { const q = f.value.trim().toLowerCase(); $$('.spines .sp').forEach(sp => { const b = mine.find(x => x.id === sp.dataset.b); if (b) sp.hidden = !!q && !b.name.toLowerCase().includes(q); }); });
  cleanup = () => { stopMood(); closeRun(true); };
}

// 책갈피 (11-11): 책갈피한 카드만 날짜별 1열. 누르면 크게 보기, ⋯ 에서 책갈피를 빼면 바로 빠져요
function viewMarks() {
  const list = byDate(S.cards().filter(c => c.mark));
  app.innerHTML = `${MOOD}<div class="shv mkv mood"><main class="feed mkf"></main></div>${nav('mark')}`;
  bindNav();
  const stopMood = paintMood($('.amb')), feed = $('.mkf');
  let stop = () => {};
  if (list.length) { list.forEach(c => feed.appendChild(feedItem(c, false, { open: true }))); stop = liveMid(() => $$('.mkf .fi')); if (keepY != null) { const y = keepY; keepY = null; requestAnimationFrame(() => scrollTo(0, y)); } }
  else feed.innerHTML = `<div class="empty"><span class="i">${ic('bookmark')}</span><b>책갈피한 카드가 여기 모여요</b></div>`;
  const onSc = () => $('.mkv')?.classList.toggle('sc', scrollY > 8);
  addEventListener('scroll', onSc, { passive: true });
  cleanup = () => { stop(); stopMood(); closeFocus(true); removeEventListener('scroll', onSc); };
}
// 날짜별 2열 (책 · 달력 같이): 날짜 머리 + 2열 칸(더 짧은 열에 차례로) + 칸 아래 [시간 · ⋯] (홈 2열과 같은 줄). 칸은 화면 가까이 올 때 그려요
// 63 (11-06): 영상 카드 = 영상 아이콘, 움직이는 카드(아트 흐름 · 움직이는 아이콘) = 반짝임 둘. 오른쪽 위 쪽수 알약 안 (쪽수가 없어도 아이콘만)
const motionKind = it => (it._card && hasVideo(it._card)) ? 'video' : (it._card && T.tplOfCard(it._card)?.motion === false) ? '' : it.querySelector('canvas.bgc, .cd.rebus .o[data-m], .cd.hilite .hm, .cd.gpl .gp.g, .cd.cdots .cdot, .cd.cwave .wvc, .cd.ctwr .tk, .cd.csym .sy, .cd.clab .ln, .cd.ctyp .tk, .cd.cvst .vpl, .cd.cscu .pc, .cd.cspr .spc, .cd.cdsv .d2, .cd.clnl .llc, .cd.crbn .rbc, .cd.ctdl .tdc, .cd.clcd .lcc, .cd.carc .acv, .cd.cnzn .acv, .cd.cprm .acv, .cd.cimp .acv, .cd.csgc .acv, .cd.clnu .acv, .cd.ctrl .trc, .cd.ctcl .tcc, .cd.cglw .gcv, .cd.cpat .gcv, .cd.crpt .gcv, .cd.cech .gcv, .cd.cfrg .gcv, .cd.clsh .gcv, .cd.catl .gcv, .cd.clqs .gcv, .cd.csqn .gcv, .cd.cmbl .gcv, .cd.cspc .gcv, .cd.cshr .gcv, .cd.cpst .gcv, .cd.cskb .gcv, .cd.cflr .gcv, .cd.cbhr .gcv, .cd.ccbd .gcv, .cd.crwn .gcv, .cd.mvx [data-mo]:not([data-mo=""])') ? 'spark2' : '';   // 157-4: 글자 모션 카드도 움직이는 카드
function pcNum(pc, t) { if (!pc) return; let b = $('b', pc); if (!b) { b = document.createElement('b'); pc.appendChild(b); } b.textContent = t; pc.hidden = !t && !$('.kic', pc); }
function markKind(it) {
  return;   // 152차 (앤드류): 모션 ✨ · 영상 배지는 안 붙여요 (무엇인지 알아보기 어려워서). 장 번호(1/3)만 남아요
  if (it.dataset.kd || !it.querySelector('.cd')) return; it.dataset.kd = 1;
  const k = motionKind(it); if (!k) return;
  const host = it.querySelector('.fx') || it.querySelector('.tc') || it.querySelector('.cd'); let pc = host && host.querySelector(':scope > .pc');
  if (!host) return;
  if (!pc) { pc = document.createElement('span'); pc.className = 'pc bd kp'; pc.innerHTML = '<b></b>'; host.appendChild(pc); }
  if (!$('b', pc)) { const t = pc.textContent; pc.textContent = ''; pc.innerHTML = '<b></b>'; $('b', pc).textContent = t; }
  pc.querySelectorAll(':scope > .ic, :scope > .kic').forEach(x => x.remove());
  pc.insertAdjacentHTML('afterbegin', `<i class="kic">${ic(k)}</i>`); pc.hidden = false;
}
// 64 (11-06): 움직일 카드 고르기. 후보는 화면에 보이는 '움직이는 카드'만.
// ① 화면 가운데 영역(위에서 30~60%)에 걸친 카드 ② 홈 맨 위(스크롤 전)에서는 맨 위 줄 카드 (88차) ③ 나란히 둘이면 왼쪽부터 → 끝나면 오른쪽 (영상 = 한 번 다 돌면, 모션 = 6초)
// 스크롤하는 동안은 모두 멈추고, 멈추고 0.3초 뒤 다시 골라요. 2분 동안 화면을 안 만지면 멈추고, 만지면 바로 이어서
let lastTouch = Date.now(), lastScroll = 0;
['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(e => addEventListener(e, () => { lastTouch = Date.now(); }, { passive: true, capture: true }));
addEventListener('scroll', () => { lastScroll = lastTouch = Date.now(); }, { passive: true, capture: true });
const IDLE = 120e3, SETTLE = 300, MOT = 6000;
const movable = it => motionKind(it) !== '';
const boxOf = it => (it.querySelector('.fx, .tc') || it).getBoundingClientRect();
function chooseMoving(list, home) {
  const H = innerHeight, W = innerWidth, z0 = H * .3, z1 = H * .6, vis = [];
  for (const it of list) { if (!it.querySelector('.cd') || !movable(it)) continue; const r = boxOf(it); if (!r.width || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue; vis.push({ it, r }); }
  let cand = vis.filter(x => x.r.bottom > z0 && x.r.top < z1), lead;
  if (home && scrollY < 10 && vis.length) { cand = vis; lead = vis.slice().sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)[0]; }   // 88차: 홈 맨 위에선 늘 첫 줄부터 (가운데 규칙이면 둘째 줄 · 키 큰 9:16만 돌았어요)
  else if (cand.length) lead = cand.slice().sort((a, b) => Math.abs((a.r.top + a.r.bottom) / 2 - H * .45) - Math.abs((b.r.top + b.r.bottom) / 2 - H * .45))[0];
  else return [];
  const side = cand.filter(x => x === lead || (Math.abs(x.r.left - lead.r.left) > 20 && Math.min(x.r.bottom, lead.r.bottom) - Math.max(x.r.top, lead.r.top) > .5 * Math.min(x.r.height, lead.r.height)));
  return side.sort((a, b) => a.r.left - b.r.left).slice(0, 2).map(x => x.it);
}
function liveMid(items, { video = true, art = true, home = false, hold = () => false, overlay = true, all = false, keep = false } = {}) {
  let anim = 0, n = 0, best = null, pair = [], pi = 0, since = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const covered = () => overlay && (runv || focus || document.querySelector('.scv, .brd'));
  const set = b => { if (b === best) return; best?.classList.remove('play'); best = b; best?.classList.add('play'); since = Date.now(); };
  const vidOf = b => { const c = b?._card, cv = c && ($('.view', b) ? $$('.view canvas.bgv', b) : $$('canvas.bgv', b)).find(x => { const r = x.getBoundingClientRect(), w = (x.closest('.view') || b).getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.left > w.left - r.width / 2 && r.left < w.left + r.width / 2; }); /* 11-12: 홈과 같게 = 카드 안(.view) 지금 보이는 장의 영상만 (책갈피 영상이 안 돌던 것) */ if (!cv) return null; const i = +(cv.closest('.pg')?.dataset.i || 0), bg = pageBg(c, i); return bg?.vd ? { cv, b: bg, fid: fidOf(c), onCover: cov => fixCover(c, i, bg, cov) } : null; };
  const lenMs = b => { const v = b && b._card && hasVideo(b._card) && vidOf(b); return v ? V.lenOf(v.b) * 1000 + 300 : MOT; };
  const pick = () => {
    const list = items(); liveThumb(list); list.forEach(markKind);
    const now = Date.now(), next = all ? list.slice(0, 1) : chooseMoving(list, home);
    if (next.length !== pair.length || next.some((x, i) => x !== pair[i])) { pair = next; pi = 0; }
    else if (pair.length > 1 && now - since > lenMs(pair[pi])) pi = (pi + 1) % pair.length;
    set(pair[pi] || null);
    if (video) { const v = vidOf(best); V.sync(v ? [v] : []); }
  };
  const rest = () => { set(null); pair = []; if (video) V.sync([]); };
  const tick = now => {
    anim = requestAnimationFrame(tick);
    if (document.hidden) return;
    if (covered()) { set(null); pair = []; return; }   // 위 창이 영상을 맡아요 (여기서 멈추게 하면 그 창 영상까지 꺼져요)
    const moving = Date.now() - lastScroll < SETTLE;
    if (++n % 10 === 1) { const t = Date.now(); if (keep && moving && !hold()) { /* 73차: 크게 보기는 내리는 동안 영상을 끄고 켜지 않아요 (매번 처음으로 감기 = 버벅임) */ } else if (hold() || moving || t - lastTouch > IDLE) rest(); else pick(); }
    if (art && !still && best && !moving && n % 2 === 0) $$('canvas.bgc', best).forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01));
  };
  anim = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(anim); set(null); if (video && !covered()) V.sync([]); };
}
function dayList(host, list, onOpen, onMore, n = 2) {   // n = 열 수 (달력 3열, 11-04). 76차: 날짜마다 .dg 묶음 (캘린더에서 날짜 머리가 위에 붙었다가 다음 날짜에 밀려 올라가요)
  const groups = new Map(); list.forEach(c => { const d = c.date || S.today(); if (!groups.has(d)) groups.set(d, []); groups.get(d).push(c); });
  host.innerHTML = [...groups].map(([d, cs]) => { const [b, s] = dayHead(d, cs.length); return `<section class="dg"><div class="dh" data-d="${d}"><b>${b}</b><span>${s}</span></div><div class="f2${n === 3 ? ' f3' : n === 1 ? ' f1' : ''}" data-d="${d}">${'<div class="mc"></div>'.repeat(n)}</div></section>`; }).join('');
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const it = e.target, c = it._card, view = $('.view', it), pc = $('.pc', it); mount(view, c); pageInto(view, c, (i, n) => pcNum(pc, `${i}/${n}`)); }), { rootMargin: '900px 0px' });
  groups.forEach((cs, d) => {
    const cols = $$(`.f2[data-d="${d}"] .mc`, host), h = cols.map(() => 0);
    cs.forEach(c => {
      const it = document.createElement('article'); it.className = 'fi tile dt'; it.dataset.id = c.id; it._card = c;
      it.innerHTML = `<div class="fx"><div class="view" style="aspect-ratio:${(1 / arOf(c)).toFixed(4)};background:${toneOf(c)}"></div><span class="pc bd" hidden></span>${n === 3 ? `<span class="bl bd fls"${flagsOf(c, true) ? '' : ' hidden'}>${flagsOf(c, true)}</span>` : ''}</div><p class="mt"><span>${timeOf(c)}${n === 3 ? '' : `<span class="fls">${flagsOf(c, true)}</span>`}</span><button class="cb" data-a="more" aria-label="더 보기">${ic('more')}</button></p>`;
      $('.fx', it).onclick = () => onOpen(c, it);
      $('[data-a=more]', it).onclick = () => onMore(c);
      it._sync = () => { const f = $('.fls', it); if (!f) return; f.innerHTML = flagsOf(c, true); if (f.classList.contains('bl')) f.hidden = !f.innerHTML; };
      const i = h.indexOf(Math.min(...h)); cols[i].appendChild(it); h[i] += arOf(c) + .1;   // 가장 짧은 열에
      io.observe(it);
    });
  });
  const live = liveMid(() => $$('.fi', host));   // 60: 가운데 카드 하나만 움직여요
  return () => { io.disconnect(); live(); };
}

// 카드 ⋯ (책장 · 달력 · 큰 화면 공통): 홈과 같은 목록. 내 책 안에서 열면 '이 책에서 빼기'도
let editFrom = null, reopen = null, keepY = null, likeBack = null, homeAt = null;   // 11-12: 이 포맷으로 쓰기에서 뒤로 = 누른 화면의 그 카드 자리
const goLike = c => { likeBack = { y: lockN ? lockY : scrollY, id: c.id, from: location.hash }; go(`#/like/${c.id}`); };   // 책장 · 달력에서 고치러 가면, 끝나고 그 화면의 그 카드로 (큰 화면도 다시)
function cardMenu(c, o = {}) {
  const mark = () => { c.mark = !c.mark; S.saveCard(c, false); syncCard(c); toast(c.mark ? '책갈피에 넣었어요' : '책갈피에서 뺐어요'); };
  const out = () => { const bk = S.book(o.book.id); if (!bk) return; bk.ids = bk.ids.filter(id => id !== c.id); S.saveBook(bk); toast('이 책에서 뺐어요'); dropCard(c.id); };
  const del = async () => { if (!(await ask('이 카드를 지울까요?', '삭제'))) return; S.removeCard(c.id); dropCard(c.id); };
  sheet(`${+c.date.slice(5, 7)}월 ${+c.date.slice(8, 10)}일 · ${T.labelOf(c) || ''}`, () => [[
    { icon: 'bookmark', label: c.mark ? '책갈피 빼기' : '책갈피', on: c.mark, run: mark },
    { icon: 'save', label: '이미지 저장', run: () => saveCard(c) },
    { icon: 'pen', label: '고치기', run: () => { editFrom = { hash: location.hash, id: c.id }; go(`#/edit/${c.id}`); } },
    { icon: 'grid', label: '이 포맷으로 쓰기', run: () => goLike(c) },
  ], cardExtra(c), ...(o.book?.mine ? [[{ icon: 'out', label: '이 책에서 빼기', run: out }]] : []), [{ icon: 'trash', label: '지우기', red: true, run: del }]]);
}
// 지우거나 책에서 뺀 카드: 큰 화면이 열려 있으면 그 카드만 접히며 빠지고(다음 카드가 올라와요), 닫을 때 아래 화면을 보던 자리 그대로 다시 그려요
function dropCard(id) {
  if (runv) {
    const s = runv.items.find(x => x._card.id === id); runv.dirty = true;
    if (s) { s.style.height = s.offsetHeight + 'px'; s.classList.add('gone'); requestAnimationFrame(() => { s.style.height = '0px'; }); setTimeout(() => s.remove(), 320); runv.items = runv.items.filter(x => x !== s); }
    if (!runv.items.length) closeRun();
    return;
  }
  refresh();
}
function refresh() { keepY = scrollY; route(); }
// 다시 그린 뒤: 보던 자리로, 고치고 왔으면 그 카드를 큰 화면으로
function settle(list, open) {
  if (keepY != null) { const y = keepY; keepY = null; scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); return true; }
  if (reopen) {
    const c = list.find(x => x.id === reopen); reopen = null; if (!c) return false;
    $(`.fi.dt[data-id="${c.id}"]`)?.scrollIntoView({ block: 'center' });
    open(c); return true;
  }
  return false;
}

// 책 머리 (11-04 6차): 책 보기 · 책으로 읽기 똑같이. 줄1 = ‹ 뒤로 · (내 책) ⋯ · 책장/달력 같은 캡슐 [책으로 읽기 | 리스트], 줄2 = ‹ 책 이름 + 기간 › (앞 책 · 다음 책, 아래 슬라이더 ‹ › 와 같은 동그라미 없는 화살표)
let bookSwap = false;   // ‹ › 로 책을 바꿀 때는 책으로 읽기가 서서히 뜨지 않고 바로 (깜빡임 없게)
function bookHead(b, on, cls = '') {
  const ff = b.font ? fontCssOf(fontOf(b.font)) : '', ink = b.ink || inkOn(b.color);
  const { auto, mine } = shelfBooks(), all = [...auto, ...mine], i = all.findIndex(x => x.id === b.id);
  const view = b.cards.length ? `<div class="cap bcap"><button class="${on === 'read' ? 'on' : ''}" data-v="read" aria-label="책으로 읽기">${ic('read')}</button><button class="${on === 'list' ? 'on' : ''}" data-v="list" aria-label="리스트로 보기">${ic('grid')}</button></div>` : '';
  return `<header class="bh bhd ${cls}" style="background-color:${b.color};color:${ink}"><div class="bar"><button class="cb" data-a="back" aria-label="뒤로">${ic('back')}</button><span class="sp"></span>${b.mine ? `<button class="cb" data-a="more" aria-label="더 보기">${ic('more')}</button>` : ''}${view}</div>
    <div class="bnv"><button class="cb mv" data-bk="${all[i - 1]?.id || ''}" ${i > 0 ? '' : 'disabled'} aria-label="앞 책">${ic('back')}</button><div class="bt"><h2${ff ? ` style="font-family:${ff}"` : ''}>${esc(b.name)}</h2><p>${rangeOf(b.cards)} · 카드 ${b.cards.length}</p></div><button class="cb mv" data-bk="${all[i + 1]?.id || ''}" ${i >= 0 && i < all.length - 1 ? '' : 'disabled'} aria-label="다음 책">${ic('next')}</button></div></header>`;
}
const bindBookNav = root => $$('[data-bk]', root).forEach(x => x.onclick = () => { if (!x.dataset.bk) return; bookSwap = true; location.replace('#/book/' + encodeURIComponent(x.dataset.bk)); });
/* 책 열기: 책 색 블록(종이 질감) 가운데에 제목 + 기간 · 장수, 아래는 날짜별 2열. 위는 뒤로 · ⋯(내 책만) */
function viewBook(id) {
  const b = bookOf(id); if (!b) return location.replace('#/shelf');
  const list = byDate(b.cards), ff = b.font ? fontCssOf(fontOf(b.font)) : '';
  // 10-31: 바탕 = 템플릿홈과 같은 배경, 위 판 = 책 색 (종이 결) · 달력처럼 위에 붙어 있고 높이는 전보다 반
  app.innerHTML = `${MOOD}<div class="shv bkv mood">
    ${bookHead(b, 'list')}
    <main class="days"></main></div>${nav('shelf')}`;
  bindNav(); bindBookNav(app);
  const stopMood = paintMood($('.amb'));
  const back = () => /^#\/(shelf|cal)/.test(lastHash || '') ? history.back() : location.replace('#/shelf');
  $('[data-a=back]').onclick = back;
  const days = $('.days');
  let stop = () => {};
  const open = c => openRun(list, c, { book: b });
  if (list.length) { stop = dayList(days, list, open, c => cardMenu(c, { book: b })); settle(list, open); }
  else days.innerHTML = `<div class="empty"><span class="i">${ic('spines')}</span><b>아직 담은 카드가 없어요</b></div>`;
  const more = () => sheet(`${b.name} · 카드 ${b.cards.length}`, [[
    { icon: 'pen', label: '책 수정', run: () => bookSheet(S.book(b.id), () => route()) },
    ...(list.length ? [{ icon: 'out', label: '카드 빼기', run: () => pickOut(b, list) }] : []),
  ], [{ icon: 'trash', label: '책 삭제', red: true, run: async () => {
    if (!(await ask('이 책을 지울까요?<small>카드는 그대로 남아요</small>', '삭제'))) return;
    S.removeBook(b.id); toast('책을 지웠어요'); location.replace('#/shelf');
  } }]]);
  $('[data-a=more]')?.addEventListener('click', more);
  let closeRd = null;   // 책으로 읽기가 처음 (2열로 바꾸면 다음에도 2열)
  const read = () => { closeRd = openReader(b, list, () => { closeRd = null; }, { back, more }); };
  $('[data-v=read]', app)?.addEventListener('click', () => { if (closeRd || $('.brd')) return; S.setPref('bookView', 'read'); bookSwap = true; read(); bookSwap = false; });
  if (list.length && S.pref('bookView', 'read') !== 'grid') read();
  bookSwap = false;
  const onSc = () => $('.bkv')?.classList.toggle('sc', scrollY > 8);
  addEventListener('scroll', onSc, { passive: true });
  cleanup = () => { $('.brd')?.remove(); stop(); stopMood(); closeRun(true); $('.obar')?.remove(); $('.nav.hid')?.classList.remove('hid'); removeEventListener('scroll', onSc); };
}
// 책으로 읽기 (11-04 5차): 위 = 책 열 때의 표지 판 (책 색 + 종이 결 · 가운데 책 이름) · ‹ 뒤로 · 2열. 바탕 = 무드 바탕 (조금 어둡게)
// 표지 → 카드의 장마다 한 쪽 (종이 = 표지 색 그대로, 아래 날짜 · 2/3장) → 끝. 넘김은 반듯하게 옆으로만
// 이동은 아래 한 줄에만: 왼쪽 [‹ 슬라이더 ›] (끄는 동안 손 위 'n쪽 · 날짜' + 종이 미리보기만 바뀌고, 놓으면 그 쪽) · 오른쪽 [목차 n / N쪽] = 그 줄 위로 목차 판 (쪽 번호 · 달별)
// 쪽의 카드를 누르면 크게 보기 (좌우로 밀면 앞 · 뒤 카드, ‹ 뒤로 = 마지막에 본 카드의 쪽). 다시 열면 마지막에 읽던 쪽부터
// 책 쪽 마지막 방법: 카드 전체를 W 넓이로 그려서, 장 높이(W × 비율)보다 길면 그 높이씩 잘라 여러 장으로 (길지 않으면 null)
async function sliceCard(c, W, ar, force, at = document.body) {
  // at = 책 줄(.rtr): 책 쪽과 똑같은 틀 안에서 재야 글자 크기(cqw) · 줄 자리가 맞아요
  const H = Math.round(W * ar), h = document.createElement('section'); h.className = 'rp';
  h.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;';
  h.innerHTML = `<div class="bpc"><div class="rv0 view" style="width:${W}px"><div class="slc" style="position:relative;height:${H}px;overflow:hidden;"><div class="slin" style="position:absolute;left:0;right:0;top:0;"></div></div></div></div>`; at.appendChild(h);
  const box = h.querySelector('.slin');
  try {
    const el = renderCard(c); el.classList.add('slfg'); box.appendChild(el); fitCard(el, c);   // 잘라 넣을 자리와 똑같은 틀에서 재요
    // 글꼴이 다 받아진 뒤에 재요 (받기 전 글꼴로 재면 줄 높이가 달라 줄 중간에서 잘려요)
    const fams = new Set([...el.querySelectorAll('*')].slice(0, 400).map(x => getComputedStyle(x).fontFamily).filter(Boolean));
    await Promise.all([...fams].map(f => document.fonts?.load(`500 20px ${f}`, '가나다abc').catch(() => {})));
    await new Promise(r => requestAnimationFrame(() => r())); await document.fonts?.ready; fitCard(el, c);
    const tot = Math.max(el.scrollHeight, el.offsetHeight); if (!force && !(tot > H * 1.15)) return null;
    // 11-05: 줄 사이에서 끊어요 (글 줄이 반쯤 잘리지 않게). 장마다 위아래 여백 8%, 뒤 바탕은 글을 지운 같은 카드
    const pad = Math.round(H * .08), avail = H - pad * 2;
    // 줄은 글 상자(디자인 = .rb, 글 = .tx)에서 재요 (저장 이미지의 장 나누기와 같은 곳). 카드 위에서부터의 자리로 바꿔요
    const root = el.querySelector('.rb') || el.querySelector('.tx') || el, dy = root.getBoundingClientRect().top - el.getBoundingClientRect().top;
    const ls = lines(root).map(([t, b]) => [t + dy, b + dy]);
    let st = ls.length ? starts(ls, avail) : [0];
    if (!ls.length) { st = []; for (let y = 0; y < tot; y += H) st.push(y); }
    if (st.length > 1) { const last = st[st.length - 1], rest = ls.filter(([t]) => t >= last); if (rest.length <= 1 && last > tot - H * .25) st.pop(); }   // 끝의 날짜 줄만 남은 장은 빼요
    st = st.slice(0, 30);
    const bk = el.cloneNode(true); bk.classList.remove('slfg'); bk.classList.add('slbk');
    return st.map((off, k) => {
      const end = k + 1 < st.length ? st[k + 1] : Math.min(tot, off + avail), top = k ? off - pad : 0;
      const w = document.createElement('div'); w.className = 'slc'; w.style.cssText = `position:relative;height:${H}px;overflow:hidden;`;
      const b2 = bk.cloneNode(true); b2.style.cssText += `;position:absolute;left:0;right:0;top:0;height:${H}px;min-height:0;`;
      const clip = document.createElement('div'); clip.style.cssText = `position:absolute;left:0;right:0;top:${k ? pad : 0}px;height:${end - off + (k ? 0 : off)}px;overflow:hidden;`;
      const cl = el.cloneNode(true); cl.style.marginTop = -(k ? off : 0) + 'px'; clip.appendChild(cl);
      const src = [...el.querySelectorAll('canvas')]; [...b2.querySelectorAll('canvas')].forEach((cv, i) => { const a = src[i]; if (!a?.width) return; cv.width = a.width; cv.height = a.height; try { cv.getContext('2d').drawImage(a, 0, 0); } catch {} });   // 그린 바탕(코드 그림)도 옮겨요
      w.append(b2, clip); return w;
    });
  } catch (e) { console.warn('book slice', e); return null; } finally { h.remove(); }
}
function openReader(b, list, onGrid, hx = {}) {
  const ff = b.font ? fontCssOf(fontOf(b.font)) : '', cards = list.slice();   // 읽는 차례 = 리스트와 같이 최근 → 처음 (11-04 앤드류)
  const ink = b.ink || inkOn(b.color), N = cards.length;
  const rd = document.createElement('div'); rd.className = 'brd'; rd.style.setProperty('--pp', b.color); rd.style.setProperty('--bc', b.color); rd.style.setProperty('--pk', ink);
  rd.innerHTML = `<div class="amb"><div class="mo"></div><s></s></div><i class="rdim"></i>
    ${bookHead(b, 'read', 'rbh')}
    <div class="rtr"><section class="rp cov"><div class="ci" style="background-color:${b.color};color:${ink}"><h2${ff ? ` style="font-family:${ff}"` : ''}>${esc(b.name)}</h2><p>${rangeOf(b.cards)}<br>카드 ${N}</p></div></section></div>
    <div class="rpv" hidden></div>
    <div class="rtoc rfs" hidden></div>
    <div class="rbb"><div class="sl"><button class="cb" data-a="prev" aria-label="앞 쪽">${ic('back')}</button><span class="trk"><em class="dpl" hidden></em><input type="range" min="0" max="0" value="0" aria-label="쪽 옮기기"></span><button class="cb" data-a="next" aria-label="다음 쪽">${ic('next')}</button></div>
      <button class="tc" data-a="toc" aria-label="목차">${ic('list')}<span></span></button></div>`;
  if (bookSwap) rd.classList.add('in', 'now');
  document.body.appendChild(rd); bindBookNav(rd);
  const stopMood = paintMood($('.amb', rd));
  const tr = $('.rtr', rd), sl = $('.rbb input', rd), dpl = $('.dpl', rd), tcl = $('.tc span', rd), pv = $('.rpv', rd), toc = $('.rtoc', rd);
  const marks = S.pref('bookAt', {}), want = marks[b.id];   // { c: 카드 id, p: 장 } 마지막에 읽던 쪽
  let ps = $$('.rp', rd), raf = 0, dead = false, built = false, moving = 0, lastAt = -1, sliding = false;
  const pages = () => ps.filter(p => p.dataset.c != null);
  const cur = () => Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
  const lab = j => { const p = ps[j]; if (!p) return ''; if (p.classList.contains('cov')) return '표지'; if (p.classList.contains('end')) return '끝'; const c = cards[+p.dataset.c]; return `${pages().indexOf(p) + 1}쪽${c?.date ? ' · ' + md(c.date) : ''}`; };
  const paint = () => {
    raf = 0; const k = cur(), tot = ps.length, pg = pages(), p = ps[k], at = pg.indexOf(p), T = pg.length;
    tcl.textContent = at >= 0 ? `${at + 1} / ${T}쪽` : `${T}쪽${built ? '' : ' …'}`;
    sl.max = Math.max(0, tot - 1); if (!sliding) { sl.value = k; fillSl(); }
    $('[data-a=prev]', rd).disabled = k <= 0; $('[data-a=next]', rd).disabled = built && k >= tot - 1;
    if (p?.dataset.c != null && k !== lastAt) { lastAt = k; marks[b.id] = { c: cards[+p.dataset.c].id, p: +p.dataset.p }; S.setPref('bookAt', marks); }
    rdVideo();
  };
  // 49 (11-05): 영상은 지금 보는 쪽 하나만 소리 없이 재생, 넘기면 멈추고 커버로. 목차 · 쪽 찾기 중에는 멈춤
  const rdVideo = () => {
    if (focus) return;   // 크게 보기가 위에 있으면 그쪽이 맡아요
    if (dead || document.hidden || !toc.hidden || sliding) return V.sync([]);
    const p = ps[cur()], c = p?.dataset.c != null ? cards[+p.dataset.c] : null, cv = c && $('canvas.bgv', p);
    if (!cv) return V.sync([]);
    const i = +(cv.closest('.pg')?.dataset.i ?? p.dataset.p ?? 0), bg = pageBg(c, i);
    V.sync(bg?.vd ? [{ cv, b: bg, fid: fidOf(c), onCover: cov => fixCover(c, i, bg, cov) }] : []);
  };
  const onVis = () => rdVideo(); document.addEventListener('visibilitychange', onVis);
  const live = liveMid(() => { const p = ps[cur()]; return p?.dataset.c != null ? [p] : []; }, { video: false, overlay: false, all: true, hold: () => !toc.hidden || sliding || !!focus });
  // 종이 넓이: 책 줄의 넓이 · 높이(날짜 줄 32 빼고) 중 작은 쪽에 맞춰요 (머리가 커져도 종이가 넘치지 않게)
  const fitPw = () => { const pw = Math.floor(Math.max(120, Math.min(tr.clientWidth - 56, (tr.clientHeight - 8 - 34) * .75))); rd.style.setProperty('--pw', pw + 'px'); return pw; };
  fitPw();
  const fillSl = () => sl.style.setProperty('--sf', ((+sl.max ? +sl.value / +sl.max : 0) * 100).toFixed(1) + '%');
  let idleT = 0;
  tr.addEventListener('scroll', () => { moving = 1; clearTimeout(idleT); idleT = setTimeout(() => { moving = 0; }, 260); if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  requestAnimationFrame(() => { paint(); rd.classList.add('in'); });
  const calm = () => new Promise(ok => { const t = () => (dead || (!moving && !sliding)) ? ok() : setTimeout(t, 120); t(); });   // 넘기는 중이면 멈췄을 때까지 기다려요
  const goTo = (j, smooth) => tr.scrollTo({ left: Math.max(0, Math.min(ps.length - 1, j)) * tr.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
  // 쪽 만들기: 카드마다 장을 나눠서 차례로 뒤에 붙여요
  (async () => {
    fitPw();
    // 종이 안쪽 넓이 · 높이를 실제로 재요 (여백 %는 종이가 아니라 쪽 넓이 기준이라 계산이 어긋나요)
    const probe = document.createElement('section'); probe.className = 'rp'; probe.style.cssText = `position:absolute;left:0;top:0;width:${tr.clientWidth}px;visibility:hidden;`;
    probe.innerHTML = '<div class="bpc"></div>'; tr.appendChild(probe);
    const pb = $('.bpc', probe), pcs = getComputedStyle(pb);
    const sz = { w: Math.floor(pb.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight)), h: Math.floor(pb.clientHeight - parseFloat(pcs.paddingTop) - parseFloat(pcs.paddingBottom)) };
    probe.remove();   // 종이(3:4)의 안쪽 (여백 11%씩) 그대로. 더 크게 재면 종이에 들어가며 줄어 장 나눈 자리가 어긋나요 (11-05)
    for (let i = 0; i < N && !dead; i++) {
      await calm(); if (dead) return;
      const c = cards[i], ar = arOf(c), W = Math.floor(Math.min(sz.w, sz.h / ar));
      const tryB = async x => { try { const r = await buildPages(x, W, Math.min(2, devicePixelRatio || 1)); r.h.remove(); return r.nodes || []; } catch (e) { console.warn('book page', e); return []; } };
      let nodes = await tryB(c), made = nodes.length > 0;   // made = 저장 이미지와 같은 장 나누기로 만든 장 (다시 맞추지 않아요: 피드와 같이)
      if (!nodes.length && !dead) { nodes = await tryB({ ...blank(c.fmt, c.date), ...c }); made = nodes.length > 0; }   // 예전 카드: 빠진 값을 채워 한 번 더
      if (dead) return;
      // 그래도 1장뿐이면 (예전 카드 · 아이폰): 카드를 길게 그려 보고 장 높이보다 길면 잘라서 여러 쪽으로
      if (nodes.length <= 1) { const sl = await sliceCard(c, W, ar, false, tr); if (sl) { nodes = sl; made = true; } }
      if (nodes.length < (c.pages?.length || 1)) { nodes = (c.pages?.length ? c.pages : ['']).map((_, k) => renderCard({ ...c, pages: c.pages?.slice(k, k + 1), pst: c.pst?.slice(k, k + 1) })); made = false; }
      await calm(); if (dead) return;
      let slices = null;
      nodes.forEach((n, j) => {
        const s = document.createElement('section'); s.className = 'rp'; s.dataset.c = i; s.dataset.p = j; s._card = c;
        s.innerHTML = `<div class="bpc"><div class="rv0 view" style="width:${W}px"></div></div><p class="rf"><span>${c.date ? ymd(c.date) : ''}</span><span>${nodes.length > 1 ? `${j + 1}/${nodes.length}장` : ''}</span></p>`;
        $('.rv0', s).appendChild(n); tr.appendChild(s);
        // 11-05: 나눠 만든 장은 다시 맞추지 않아요 (다시 맞추면 아이폰에서 잘라 둔 자리가 풀려 첫 장 글이 나와요). 새로 그린 카드만 맞춰요
        if (!made && n.classList?.contains('cd')) requestAnimationFrame(() => fitCard(n, c));
        // 그 장이 비어 나오면 (아이폰): 카드를 길게 그려 같은 자리(j번째 장 높이)를 잘라 넣어요. 첫 장으로 되돌리지 않게
        requestAnimationFrame(() => requestAnimationFrame(async () => {
          const h = n.getBoundingClientRect?.().height || 0;
          const empty = !!(cardText(c) || '').trim() && !(n.textContent || '').trim() && !n.querySelector('img, canvas, video, svg');
          if (h > 20 && !empty) return;
          const sl = await (slices ||= sliceCard(c, W, ar, true, tr)); const x = sl?.[Math.min(j, sl.length - 1)]; if (!x || dead) return;
          $('.rv0', s).replaceChildren(x.cloneNode(true));
        }));
      });
      ps = $$('.rp', rd);
      if (want && c.id === want.c) { const j = ps.findIndex(p => p.dataset.c == i && +p.dataset.p === Math.min(want.p, nodes.length - 1)); if (j > 0) requestAnimationFrame(() => goTo(j)); }   // 마지막에 읽던 쪽으로
      if (!raf) raf = requestAnimationFrame(paint);
    }
    if (dead) return;
    tr.insertAdjacentHTML('beforeend', `<section class="rp end"><div class="ci" style="color:${ink}"><b${ff ? ` style="font-family:${ff}"` : ''}>끝</b><p>${esc(b.name)}</p></div></section>`);
    ps = $$('.rp', rd); built = true; paint();
  })();
  // 슬라이더: 끄는 동안엔 책 줄은 그대로 두고, 미리보기 종이 한 장만 바꿔 보여줘요 (깜빡임 없게). 놓으면 그 쪽으로 한 번
  const preview = j => {
    const p = ps[j]; if (!p) return; if (p.dataset.c != null && !p.querySelector('.rv0 > *')) { pv.hidden = true; rd.classList.remove('pving'); return; } const cl = p.cloneNode(true); cl.style.cssText = ''; cl.classList.add('pvp');
    const a = $$('canvas', p), z = $$('canvas', cl); z.forEach((cv, i) => { try { cv.getContext('2d').drawImage(a[i], 0, 0); } catch {} });
    pv.style.top = tr.offsetTop + 'px'; pv.style.height = tr.clientHeight + 'px'; pv.replaceChildren(cl); pv.hidden = false; rd.classList.add('pving');
  };
  const showDpl = () => { const f = +sl.max ? +sl.value / +sl.max : 0; dpl.textContent = lab(+sl.value); dpl.hidden = false; dpl.style.left = `calc(${f.toFixed(4)} * (100% - 22px) + 11px)`; };
  let slT = 0;
  sl.addEventListener('input', () => { if (!toc.hidden) closeToc(); sliding = true; fillSl(); showDpl(); preview(+sl.value); clearTimeout(slT); slT = setTimeout(slEnd, 600); });
  const slEnd = () => { clearTimeout(slT); if (!sliding) return; sliding = false; const j = +sl.value; goTo(j); requestAnimationFrame(() => requestAnimationFrame(() => { pv.hidden = true; pv.replaceChildren(); rd.classList.remove('pving'); })); setTimeout(() => { if (!sliding) dpl.hidden = true; }, 400); };
  ['change', 'pointerup', 'pointercancel', 'touchend', 'touchcancel', 'lostpointercapture'].forEach(ev => sl.addEventListener(ev, slEnd));
  // ‹ › : 한 번 = 한 쪽, 꾹 누르면 계속
  [['prev', -1], ['next', 1]].forEach(([k, d]) => {
    const bt = $(`[data-a=${k}]`, rd); let t0 = 0, t1 = 0;
    const step = () => goTo(cur() + d, true);
    const stop = () => { clearTimeout(t0); clearInterval(t1); };
    bt.addEventListener('pointerdown', () => { stop(); t0 = setTimeout(() => { t1 = setInterval(() => goTo(cur() + d), 160); }, 450); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => bt.addEventListener(ev, stop));
    bt.addEventListener('click', step);
  });
  // 목차 판: 아래 줄 위로 열려요 (맨 위 = 쪽 번호 칸 · 이동, 아래 = 달별 목차). 번호 칸을 누르면 목차는 숨고 키보드 바로 위 한 줄로
  const vv = window.visualViewport;
  const kbFit = () => { if (!rd.classList.contains('kb') || !vv) { toc.style.bottom = ''; return; } toc.style.bottom = Math.max(0, innerHeight - vv.height - vv.offsetTop) + 8 + 'px'; };
  vv?.addEventListener('resize', kbFit); vv?.addEventListener('scroll', kbFit);
  const closeToc = () => { toc.hidden = true; toc.replaceChildren(); rd.classList.remove('toc', 'kb'); kbFit(); if (!dead) rdVideo(); };
  const openToc = () => {
    V.sync([]);   // 목차를 여는 동안 영상 멈춤
    slEnd(); const pg = pages(), T = pg.length; if (!T) return;
    toc.style.top = ($('.rbh', rd).offsetHeight + 8) + 'px';   // 45: 머리 바로 아래부터
    const at = Math.max(0, pg.indexOf(ps[cur()]));
    const first = new Map(); pg.forEach((p, j) => { if (!first.has(p.dataset.c)) first.set(p.dataset.c, j); });
    const curC = pg[at]?.dataset.c, byM = new Map();
    cards.forEach((c, i) => { if (!first.has(String(i))) return; const m = (c.date || S.today()).slice(0, 7); if (!byM.has(m)) byM.set(m, []); byM.get(m).push([c, i]); });
    const mLab = m => (m.slice(0, 4) !== S.today().slice(0, 4) ? `${+m.slice(0, 4)}년 ` : '') + `${+m.slice(5, 7)}월`;
    const dLab = c => c.date ? `${+c.date.slice(5, 7)}.${+c.date.slice(8, 10)}` : '';
    const line = c => (cardText(c) || '').replace(/\s+/g, ' ').trim().slice(0, 60) || TPL.labelOf(c) || '카드';
    toc.innerHTML = `<p class="sh">목차</p><div class="rfd"><label class="rfi"><input type="number" inputmode="numeric" min="1" max="${T}" value="${at + 1}" enterkeyhint="go"><span>/ ${T}쪽${built ? '' : ' …'}</span></label><button class="rgo" data-a="go">이동</button></div>
      <div class="tls"><div class="grp"><button class="it" data-j="-1">${ic('page')}표지</button></div>
      ${[...byM].map(([m, cs]) => `<p class="rmh">${mLab(m)}</p><div class="grp">${cs.map(([c, i]) => `<button class="rto${String(i) === curC ? ' on' : ''}" data-j="${first.get(String(i))}"><span class="th"></span><span class="t"><b>${esc(line(c))}</b><small>${dLab(c)}${String(i) === curC ? ' · 읽는 중' : ''}</small></span><span class="n">${first.get(String(i)) + 1}쪽</span></button>`).join('')}</div>`).join('')}</div>`;
    toc.hidden = false; rd.classList.add('toc');
    const jump = j => { closeToc(); goTo(j < 0 ? 0 : ps.indexOf(pg[Math.max(0, Math.min(T - 1, j))])); };
    const num = $('.rfi input', toc);
    num.addEventListener('focus', () => { rd.classList.add('kb'); kbFit(); }); num.addEventListener('blur', () => setTimeout(() => { rd.classList.remove('kb'); kbFit(); }, 120));
    $('[data-a=go]', toc).onclick = () => jump((+num.value || 1) - 1);
    num.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); jump((+num.value || 1) - 1); } };
    $$('[data-j]', toc).forEach(x => x.onclick = () => jump(+x.dataset.j));
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const c = cards[+pg[+e.target.closest('[data-j]').dataset.j].dataset.c]; const v = document.createElement('div'); v.className = 'view'; e.target.appendChild(v); mount(v, { ...c, ratio: '45' }); }), { root: $('.tls', toc) });
    $$('.rto .th', toc).forEach(t => io.observe(t));
    $('.rto.on', toc)?.scrollIntoView({ block: 'center' });
  };
  $('[data-a=toc]', rd).onclick = () => toc.hidden ? openToc() : closeToc();
  const onRs = () => fitPw(); addEventListener('resize', onRs);
  const close = () => { dead = true; live(); V.stop(); document.removeEventListener('visibilitychange', onVis); removeEventListener('resize', onRs); clearTimeout(slT); closeToc(); closeFocus(true); rd.classList.remove('in'); setTimeout(() => rd.remove(), 300); };
  $('[data-a=back]', rd).onclick = () => { close(); hx.back ? hx.back() : location.replace('#/shelf'); };
  $('[data-a=more]', rd)?.addEventListener('click', () => hx.more?.());
  $('[data-v=list]', rd).onclick = () => { S.setPref('bookView', 'grid'); close(); rd.remove(); onGrid?.(); };   // 캡슐로 바꿀 때는 바로 (서서히 사라지며 겹치지 않게)
  // 표지를 누르면 첫 쪽으로, 끝을 누르면 표지로. 카드 쪽을 누르면 크게 보기. 목차가 열려 있으면 먼저 닫아요
  tr.addEventListener('click', e => {
    if (!toc.hidden) return closeToc();
    const p = e.target.closest('.rp'); if (!p) return;
    if (p.dataset.c == null) return goTo(p.classList.contains('end') ? 0 : 1, true);
    const c = cards[+p.dataset.c];
    openFocus(p, c, { seq: cards, onClose: last => {   // 마지막에 본 카드의 첫 쪽으로
      const i = cards.findIndex(x => x.id === last.id), at = ps.findIndex(x => +x.dataset.c === i);
      if (at >= 0 && i !== +p.dataset.c) goTo(at);
      setTimeout(rdVideo, 350);   // 닫히면 보던 쪽 영상 다시
    } });
  });
  return close;
}

const mixHex = (a, b, t) => { if (!/^#[0-9a-f]{6}$/i.test(a || '')) return '#f3efe6'; const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// 카드 빼기: 칸마다 동그라미, 골라서 이 책에서만 빼요 (카드는 그대로)
function pickOut(b, list) {
  const days = $('.days'), sel = new Set(); days.classList.add('pick');
  const bar = document.createElement('div'); bar.className = 'obar';
  bar.innerHTML = `<button class="okp g" data-a="no">취소</button><button class="okp" data-a="out" disabled>빼기</button>`;
  document.body.appendChild(bar); $('.nav')?.classList.add('hid');
  const out = $('[data-a=out]', bar);
  const paint = () => { out.disabled = !sel.size; out.textContent = sel.size ? `카드 ${sel.size}개 빼기` : '빼기'; };
  const end = () => { days.classList.remove('pick'); $$('.fi.dt.sel', days).forEach(x => x.classList.remove('sel')); bar.remove(); $('.nav')?.classList.remove('hid'); days.removeEventListener('click', tap, true); };
  const tap = e => { const it = e.target.closest('.fi.dt'); if (!it) return; e.stopPropagation(); const id = it.dataset.id; sel.has(id) ? sel.delete(id) : sel.add(id); it.classList.toggle('sel', sel.has(id)); paint(); };
  days.addEventListener('click', tap, true);
  $('[data-a=no]', bar).onclick = end;
  out.onclick = () => { const bk = S.book(b.id); if (!bk) return end(); bk.ids = bk.ids.filter(id => !sel.has(id)); S.saveBook(bk); toast(`카드 ${sel.size}개를 뺐어요`); end(); route(); };
}

/* 달력: 글이 있는 날을 찾아가는 길 (빈 달력이 아니에요). 둥근 패널(우리 무드 배경 + 고운 노이즈) 안에 큰 "10월" + "2026 ⌄" · 캡슐, 주간 띠.
   띠는 한 주(일~토, 설정에서 월~일)씩 손을 따라 넘어가고, 처음 쓴 날의 주부터 이번 주까지만. 글이 있는 날만 눌러지고, 누른 칸이 그 자리에서 흰색.
   아래 ⌄를 누르거나 끌면 월간으로 펼쳐져요(⌃로 접어요). 목록은 날짜별 2열(최근이 위). 날짜를 누르면 목록이 그날로 가고, 목록을 내리면 띠가 따라와요 */
const weekStart = () => S.pref('weekStart', (() => { try { return ['KR', 'JP', 'US', 'CA', 'TW', 'BR', 'MX', 'IL', 'PH', 'IN'].includes(new Intl.Locale(navigator.language).maximize().region) ? 0 : 1; } catch { return 0; } })());
const weekOf = (d, ws) => addDays(d, -((dayOf(d).getDay() - ws + 7) % 7));
const nextMonth = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${p2(mo + 1)}`; };
function viewCal(month) {
  S.setPref('shelfView', 'cal');
  const all = byDate(S.cards().filter(c => c.date)), T = S.today(), ws = weekStart();
  const cnt = new Map(); all.forEach(c => cnt.set(c.date, (cnt.get(c.date) || 0) + 1));
  const days = [...cnt.keys()];   // 최근이 앞
  const first = days.at(-1) || T, last = days[0] > T ? days[0] : T;
  const WK = PC.wide() ? 14 : 7;   // PC(넓은 화면): 띠 한 장 = 2주
  const weeks = []; for (let w = weekOf(first, ws); w <= last; w = addDays(w, WK)) weeks.push(w);
  const months = []; for (let m = first.slice(0, 7); m <= last.slice(0, 7); m = nextMonth(m)) months.push(m);
  let act = (month && days.find(d => d.startsWith(month))) || (cnt.has(T) ? T : days.find(d => d <= T) || days[0] || T);   // 프로필 달 카드에서 오면 그달
  const cell = (d, wd) => { const n = cnt.get(d) || 0; return `<button data-d="${d}" class="${d === act ? 'on' : ''}" ${n ? '' : 'disabled'}>${wd ? `<i>${WD[dayOf(d).getDay()]}</i>` : ''}<b>${+d.slice(8)}</b><small>${n || ''}</small></button>`; };
  const monthGrid = m => {
    const d1 = `${m}-01`, start = weekOf(d1, ws), end = nextMonth(m) + '-01'; let h = '';
    for (let d = start; d < end; d = addDays(d, 1)) h += d.startsWith(m) ? cell(d) : '<span></span>';
    return `<div class="mo1" data-m="${m}"><div class="mg2">${h}</div></div>`;
  };
  app.innerHTML = `${MOOD}<div class="shv calv hm mood">
    <header class="cpn" style="background-image:${panelCss()}">
      <div class="ftop ctop"><button class="logo" data-a="top" aria-label="맨 위로">${LOGO}</button><div class="rt">${viewBtn('cal')}<button class="cb" data-a="bell" aria-label="알림">${ic('bell')}</button></div></div>
      <div class="crow"><button class="mon" data-a="ym"><b></b><span><em></em>${ic('back')}</span></button></div>
      <div class="wks">${weeks.map(w => `<div class="wk" data-w="${w}">${Array.from({ length: WK }, (_, i) => cell(addDays(w, i), 1)).join('')}</div>`).join('')}</div>
      <div class="mow"><div class="mwd">${Array.from({ length: 7 }, (_, i) => `<i>${WD[(ws + i) % 7]}</i>`).join('')}</div><div class="mos">${months.map(monthGrid).join('')}</div></div>
      <button class="grip" aria-label="월간으로 펼치기"></button></header>
    <main class="days"></main></div>${nav('home')}`;
  bindNav(); bindCap();
  $('.ctop [data-a=top]').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  { const bl = $('.ctop [data-a=bell]'); bl.onclick = () => go('#/alarm'); bl.classList.toggle('dot', unread()); }
  $('.ctop [data-a=view]').onclick = () => { nextView('cal'); if (location.hash.replace(/^#\/?/, '')) go('#/'); else { cleanup?.(); cleanup = null; viewFeed(); scrollTo(0, 0); } };
  const stopMood = paintMood($('.amb'));
  const panel = $('.cpn'), wks = $('.wks'), mos = $('.mos'), list = $('.days');
  const label = d => { $('.mon b').textContent = `${d.slice(0, 4)}년 ${+d.slice(5, 7)}월`; };
  let listLock = 0, stripLock = 0;
  const locked = t => performance.now() < t;
  const toWeek = (d, smooth) => { const i = weeks.findIndex(w => d >= w && d <= addDays(w, WK - 1)); if (i < 0) return; const x = i * wks.clientWidth; if (Math.abs(wks.scrollLeft - x) < 2) return; stripLock = performance.now() + (smooth ? 700 : 120); wks.scrollTo({ left: x, behavior: smooth ? 'smooth' : 'instant' }); };
  const toMonth = d => { const i = months.indexOf(d.slice(0, 7)); if (i >= 0) mos.scrollTo({ left: i * mos.clientWidth, behavior: 'instant' }); };
  const mark = d => { act = d; $$('.cpn [data-d].on').forEach(x => x.classList.remove('on')); $$(`.cpn [data-d="${d}"]`).forEach(x => x.classList.add('on')); label(d);
    $$('.days .dh.act').forEach(x => x.classList.remove('act')); $(`.days .dh[data-d="${d}"]`)?.classList.add('act'); };
  // 그날 머리줄로 (패널 바로 아래)
  const jump = (d, smooth = true) => {
    const el = $(`.dh[data-d="${d}"]`, list)?.closest('.dg'); if (!el) return;   // 76차: 머리는 위에 붙어 있을 수 있어서 묶음 자리로 재요
    const y = el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(panel).top) || 0) - panel.offsetHeight - 16;   // 패널 아래 16px 띄워서 (11-12: 판이 위 줄 아래에 붙어요)
    listLock = performance.now() + (smooth ? 900 : 150); hdHold = listLock + 100;
    scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'instant' });
  };
  const setAct = (d, smooth = true) => { mark(d); toWeek(d, smooth); jump(d, smooth); };
  // 날짜 누르기 (글이 있는 날만 눌러져요). 월간에서 누르면 그 주로 접히면서
  wks.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b && !b.disabled) setAct(b.dataset.d); });
  mos.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; mark(b.dataset.d); fold(false); requestAnimationFrame(() => { toWeek(b.dataset.d, false); jump(b.dataset.d); }); });
  // 띠를 밀어 멈추면: 그 주에 글이 있으면 그 주의 가장 최근 날로, 없으면 이름만
  let st = 0;
  wks.addEventListener('scroll', () => {
    clearTimeout(st); if (locked(stripLock)) return;
    st = setTimeout(() => {
      const w = weeks[Math.round(wks.scrollLeft / wks.clientWidth)]; if (!w || (act >= w && act <= addDays(w, WK - 1))) return;
      const d = days.find(x => x >= w && x <= addDays(w, WK - 1));
      if (d) { mark(d); jump(d); } else label(addDays(w, 3));
    }, 140);
  }, { passive: true });
  mos.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const m = months[Math.round(mos.scrollLeft / mos.clientWidth)]; if (m) label(m + '-01'); }, 120); }, { passive: true });
  // 손잡이: 누르거나 아래로 당기면 월간, 다시 누르거나 위로 밀면 주간. 주간 띠 · 월간 달력을 아래위로 끌어도 같아요 (옆으로는 넘기기)
  const fold = open => { panel.classList.toggle('mo', open); $('.grip').setAttribute('aria-label', open ? '주간으로 접기' : '월간으로 펼치기'); if (open) toMonth(act); else { label(act); toWeek(act, false); } };
  const grip = $('.grip'); let gy = null, gd = 0;
  grip.addEventListener('pointerdown', e => { gy = e.clientY; gd = 0; grip.setPointerCapture?.(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (gy != null) gd = e.clientY - gy; });
  grip.addEventListener('pointerup', () => { if (gy == null) return; gy = null; const open = panel.classList.contains('mo'); if (Math.abs(gd) < 8) fold(!open); else if (gd > 24 && !open) fold(true); else if (gd < -24 && open) fold(false); });
  grip.addEventListener('pointercancel', () => { gy = null; });
  [wks, mos].forEach(el => {
    let p0 = null;
    el.addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointermove', e => { if (!p0) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { p0 = null; return; }   // 옆으로 = 넘기기
      if (Math.abs(dy) > 28) { const open = panel.classList.contains('mo'); if (dy > 0 && !open) fold(true); else if (dy < 0 && open) fold(false); p0 = null; } });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { p0 = null; }));
  });
  // 목록을 내리면: 패널 바로 아래 걸친 날짜가 띠에서 흰색, 주가 바뀌면 띠도 넘어가요
  let raf = 0;
  const onScroll = () => {
    if (locked(listLock) || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; if (locked(listLock)) return;
      const edge = panel.getBoundingClientRect().bottom + 24;
      let d = null; for (const h of $$('.dh', list)) { if (h.getBoundingClientRect().top <= edge) d = h.dataset.d; else break; }
      if (d && d !== act) { mark(d); if (!panel.classList.contains('mo')) toWeek(d, true); }
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  // "2026 ⌄": 글이 있는 해 사이만 ‹ ›, 글이 있는 달만 눌러져요(아래 숫자 = 카드 수). 누르면 그 달 마지막으로 쓴 날로
  $('[data-a=ym]').onclick = () => {
    const years = [...new Set(days.map(d => d.slice(0, 4)))].sort(); if (!years.length) return;
    let y = years.includes(act.slice(0, 4)) ? act.slice(0, 4) : years.at(-1);
    const recent = days.find(d => d <= T) || days[0];
    const sh = panelSheet('', 'ymk');
    const draw = () => {
      const yi = years.indexOf(y);
      sh.el.innerHTML = `<div class="grab"></div><div class="yr"><button data-y="-1" ${yi <= 0 ? 'disabled' : ''} aria-label="이전 해">${ic('prev')}</button><b>${y}</b><button data-y="1" ${yi >= years.length - 1 ? 'disabled' : ''} aria-label="다음 해">${ic('next')}</button></div>
        <div class="mg">${Array.from({ length: 12 }, (_, i) => { const m = `${y}-${p2(i + 1)}`, n = days.filter(d => d.startsWith(m)).reduce((a, d) => a + cnt.get(d), 0);
          return `<button data-m="${m}" class="${act.startsWith(m) ? 'on' : ''}" ${n ? '' : 'disabled'}>${i + 1}월${n ? `<small>${n}</small>` : ''}</button>`; }).join('')}</div>
        <button class="okp g" data-a="today">${recent === T ? '오늘' : '가장 최근'}</button>`;
      $$('[data-y]', sh.el).forEach(b => b.onclick = () => { y = years[yi + +b.dataset.y]; draw(); });
      $$('[data-m]', sh.el).forEach(b => b.onclick = () => { sh.close(); fold(false); setAct(days.find(d => d.startsWith(b.dataset.m))); });
      $('[data-a=today]', sh.el).onclick = () => { sh.close(); fold(false); setAct(recent); };
    };
    draw();
  };
  label(act);
  let stop = () => {};
  const open = (c, it) => { it = it || $(`.days .fi.dt[data-id="${c.id}"]`); if (it) openFocus(it, c); };   // 11-11: 홈과 같은 크게 보기
  if (all.length) {
    stop = dayList(list, all, open, c => cardMenu(c), 2);   // 11-11: 캘린더 2열로 되돌림 (앤드류)
    // 내리다 멈추면 가장 가까운 날짜 머리가 위 판 바로 아래에 와요 (11-04). 판 높이가 바뀌면(달 펼치기) 그 높이로
    const cpn = $('.cpn'), setH = () => { const r = document.documentElement.style; r.setProperty('--cph', cpn.offsetHeight + 'px'); r.setProperty('--cpb', ((parseFloat(getComputedStyle(cpn).top) || 0) + cpn.offsetHeight) + 'px'); };   // 76차 --cpb = 판 아래 끝 (날짜 머리가 붙는 자리)
    setH(); const ro = new ResizeObserver(setH); ro.observe(cpn);   // 11-05: 날짜에 끌려 붙기(스냅) 없음, 손 뗀 자리 그대로
    const stopList = stop; stop = () => { stopList(); ro.disconnect(); document.documentElement.classList.toggle('csnap', false); };
    list.insertAdjacentHTML('beforeend', `<p class="firstd">처음 쓴 날 · ${ymd(first)}</p>`);
    requestAnimationFrame(() => { toWeek(act, false); mark(act); if (!settle(all, open)) jump(act, false); requestAnimationFrame(() => { calY0 = scrollY; }); });   // 75차: 처음 자리 = 홈 버튼의 '맨 위'
  } else { list.innerHTML = `<div class="empty"><span class="i">${ic('cal')}</span><b>아직 쓴 카드가 없어요</b></div>`; requestAnimationFrame(() => { toWeek(T, false); calY0 = scrollY; }); }
  cleanup = () => { stop(); stopMood(); closeRun(true); closeFocus(true); removeEventListener('scroll', onScroll); clearTimeout(st); cancelAnimationFrame(raf); };
}

// 우리 시트 틀 (목록 시트와 같은 모양 · 움직임). 바깥을 누르면 닫혀요. 키보드가 오르면 시트도 그 위로
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function panelSheet(html, cls = '') {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet bks ${cls}">${html}</div>`;
  const el = $('.sheet', bg), vv = window.visualViewport;
  const back = sheetBack; sheetBack = null;
  if (back && $('.sh', el)) { const b = document.createElement('button'); b.className = 'cb shb'; b.setAttribute('aria-label', '뒤로'); b.innerHTML = ic('back'); el.prepend(b); b.onclick = () => { close(); setTimeout(back, 120); };
    el.classList.add('hasb'); requestAnimationFrame(() => { const t = $('.sh', el); if (t) b.style.top = t.offsetTop + 'px'; }); }   // 자리만 맞춰요 (높이는 그대로)
  const fit = () => { if (!vv) return; if (innerHeight - vv.height < 120) { bg.style.top = bg.style.height = bg.style.bottom = ''; if (STANDALONE) { bg.style.top = '0px'; bg.style.bottom = 'auto'; bg.style.height = Math.max(innerHeight, screen.height) + 'px'; } return; }   // 152차: 홈 화면 앱은 키보드를 내린 뒤 바닥을 짧게 잡을 때가 있어서, 화면 끝까지   // 11-12: 키보드가 떴을 때만 맞춰요 (아이폰 홈 화면 앱에서 아래 틈이 생기지 않게)
    bg.style.top = vv.offsetTop + 'px'; bg.style.height = vv.height + 'px'; bg.style.bottom = 'auto'; };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  // 150차 (앤드류: AI 시트 아래 빈 공간): 키보드가 내려가는 중에 연 시트는 키보드 높이에 맞춘 채 남을 때가 있어요 (아이폰이 마지막 resize를 안 줄 때) → 열고 나서 몇 번 · 시트를 만질 때마다 다시 맞춰요
  fit(); [80, 300, 650, 1100].forEach(t => setTimeout(fit, t)); el.addEventListener('pointerdown', fit, true);
  let shut = false;
  const close = () => { if (shut) return; shut = true; vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); document.activeElement?.blur?.(); bg.classList.add('out'); unlockBg(); setTimeout(() => bg.remove(), 300); };
  bg.addEventListener('click', e => { if (e.target === bg) close(); });
  lockBg(); document.body.appendChild(bg);
  return { bg, el, close };
}

// 새 책 · 책 수정: 위 책등 미리보기가 바로 바뀌어요. 이름(최대 20자) · 색 = 쓰기 화면과 같은 색 막대 · 글꼴 = 글꼴 탭과 같은 칸. 흰 만들기
function bookSheet(b0, done) {
  const edit = !!b0?.id;
  let name = b0?.name || '', pos = b0?.pos ?? (b0?.color ? null : .07 + Math.random() * .8), color = b0?.color || hueAt(pos), font = b0?.font || 'serif';
  const sh = panelSheet(`<div class="grab"></div><div class="bl pv"></div>
    <label class="inp"><input maxlength="20" enterkeyhint="done" autocomplete="off" placeholder="책 이름" value="${esc(name)}"><small></small></label>
    <div class="hbar"><i ${pos == null ? 'hidden' : ''}></i></div>
    <div class="fst">${FONTS.map(o => `<button class="fn ${o.id === font ? 'sel' : ''}" data-f="${o.id}" style="font-family:${fontCssOf(o)};font-size:${Math.round(19 * o.k)}px"><span>${o.name}</span></button>`).join('')}</div>
    <button class="okp" data-a="ok">${edit ? '완료' : '만들기'}</button>`, 'nbk');
  const el = sh.el, inp = $('input', el), knob = $('.hbar i', el), ok = $('[data-a=ok]', el);
  const paint = () => {
    $('.pv', el).innerHTML = spine({ name: name || '책 이름', color, font, cards: b0?.id ? bookOf(b0.id)?.cards : [] }, { h: 52 });
    $('.pv .sp', el).classList.toggle('ph', !name);
    fitSpines(el, 18, 14);
    $('small', el).textContent = `${[...name].length}/20`; ok.disabled = !name.trim();
    if (pos != null) { knob.hidden = false; knob.style.left = pos * 100 + '%'; }
  };
  inp.addEventListener('input', () => { if ([...inp.value].length > 20) inp.value = [...inp.value].slice(0, 20).join(''); name = inp.value; paint(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  const bar = $('.hbar', el); let d = null;
  const at = e => { const r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
  bar.addEventListener('pointerdown', e => { e.preventDefault(); d = e.pointerId; bar.setPointerCapture?.(e.pointerId); pos = at(e); color = hueAt(pos); paint(); });
  bar.addEventListener('pointermove', e => { if (d !== e.pointerId) return; pos = at(e); color = hueAt(pos); paint(); });
  const upH = () => { d = null; }; bar.addEventListener('pointerup', upH); bar.addEventListener('pointercancel', upH);
  $$('.fn', el).forEach(x => { x.addEventListener('pointerdown', e => e.preventDefault()); x.onclick = () => { font = x.dataset.f; $$('.fn', el).forEach(y => y.classList.toggle('sel', y === x)); paint(); }; });
  // 긴 글꼴 이름은 칸에 맞게
  const fitNames = () => $$('.fn', el).forEach(x => { const s = x.firstElementChild, room = x.clientWidth - 12; if (s.offsetWidth > room) x.style.fontSize = Math.floor(parseFloat(x.style.fontSize) * room / s.offsetWidth) + 'px'; });
  fitNames(); document.fonts?.ready.then(fitNames);
  ok.onclick = () => {
    if (!name.trim()) return;
    const b = edit ? { ...S.book(b0.id) } : { id: S.uid(), ids: [], created: new Date().toISOString() };
    Object.assign(b, { name: name.trim(), color, pos, font }); S.saveBook(b);
    sh.close(); done?.(b);
  };
  paint();
  if (!edit) inp.focus();   // 누른 그 순간이라 아이폰도 키보드가 바로
}

// 책에 담기 (카드 ⋯): 내 책 책등 줄에 체크(여러 권, 저절로 생기는 책은 없어요). 끝에 "+ 새 책". 흰 완료 → "N권에 담았어요"
function putSheet(c, pre) {
  const mine = shelfBooks().mine;
  const had = new Set(mine.filter(b => b.ids.includes(c.id)).map(b => b.id)), sel = new Set(pre || had);
  const sh = panelSheet(`<div class="grab"></div><p class="sh">책에 담기</p>${mine.length ? `<div class="bl">${mine.map(b => spine(b, { h: 52, tail: `<span class="ck${sel.has(b.id) ? ' on' : ''}">${ic('check')}</span>` })).join('')}</div>` : ''}
    <button class="nrow" data-a="new">${ic('plus')}새 책</button><button class="okp" data-a="ok">완료</button>`, 'put');
  fitSpines(sh.el, 18, 14);
  $$('.bl .sp', sh.el).forEach(sp => sp.onclick = () => { const id = sp.dataset.b; sel.has(id) ? sel.delete(id) : sel.add(id); $('.ck', sp).classList.toggle('on', sel.has(id)); });
  $('[data-a=new]', sh.el).onclick = () => { sh.close(); bookSheet(null, nb => putSheet(c, [...sel, nb.id])); };
  $('[data-a=ok]', sh.el).onclick = () => {
    sh.close();
    let add = 0, out = 0;
    S.books().forEach(b => {
      const has = b.ids.includes(c.id), want = sel.has(b.id);
      if (has === want) return;
      b.ids = want ? [...b.ids, c.id] : b.ids.filter(id => id !== c.id); S.saveBook(b); want ? add++ : out++;
    });
    if (add) toast(`${sel.size}권에 담았어요`); else if (out) toast('책에서 뺐어요');
  };
}

/* 큰 화면 (책장 · 달력): 누른 카드가 맨 위, 위아래로 밀면 같은 묶음의 카드가 날짜순으로 큰 카드로 이어져요(위 = 최근).
   카드마다 위에 날짜 줄. 닫으면 처음 눌렀던 자리 그대로. 카드는 화면 가까이 올 때 그리고, 위쪽 카드가 길어지면 보던 자리를 지켜요 */
let runv = null;
function openRun(list, c0, o = {}) {
  closeRun(true);
  const ov = document.createElement('div'); ov.className = 'runv';
  ov.innerHTML = `<div class="fvs"><div class="runl"></div></div><i class="rtop"></i><button class="cb rx" aria-label="뒤로">${ic('back')}</button>`;
  const sc = $('.fvs', ov), box = $('.runl', ov);
  document.body.appendChild(ov);
  const W = box.clientWidth;
  const items = list.map(c => {
    const s = document.createElement('section'); s.className = 'ri'; s._card = c;
    const t = timeOf(c), d = c.date || S.today();
    s.innerHTML = `<p class="dl"><span>${d.slice(0, 4) !== S.today().slice(0, 4) ? `${+d.slice(0, 4)}년 ` : ''}${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일 ${WD[dayOf(d).getDay()]}${t ? ' · ' + t : ''}</span><button class="cb" data-a="more" aria-label="더 보기">${ic('more')}</button></p><div class="fi play fvb" style="min-height:${Math.round(W * arOf(c))}px"></div>`;
    $('[data-a=more]', s).onclick = () => cardMenu(c, o);
    box.appendChild(s); return s;
  });
  const draw = s => { if (s._on) return; s._on = 1; const b = $('.fvb', s), el = renderCard(s._card); b.appendChild(el); fitCard(el, s._card); document.fonts?.ready.then(() => fitCard(el, s._card)); b.style.minHeight = ''; };
  // 위쪽 칸 높이가 바뀌면 그만큼 스크롤을 옮겨 보던 카드가 그대로 (아이폰은 스크롤 고정이 없어서 직접)
  const hs = new Map();
  const ro = new ResizeObserver(es => es.forEach(e => {
    const s = e.target, h = s.offsetHeight, old = hs.get(s); hs.set(s, h);
    if (old != null && h !== old && s.offsetTop < sc.scrollTop) sc.scrollTop += h - old;
  }));
  items.forEach(s => ro.observe(s));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); } }), { root: sc, rootMargin: '1200px 0px' });
  const at = Math.max(0, list.indexOf(c0)), first = items[at];
  draw(first);
  sc.scrollTop = first.offsetTop - parseFloat(getComputedStyle(box).paddingTop);
  items.forEach(s => io.observe(s));
  $('.rx', ov).onclick = () => closeRun();
  requestAnimationFrame(() => ov.classList.add('in'));
  // 가운데 카드만 움직여요 (아트는 흐르고, 영상은 그 장)
  let anim = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = now => {
    anim = requestAnimationFrame(tick);
    if (document.hidden) return V.sync([]);
    const mid = innerHeight / 2; let best = null, bd = 1e9;
    runv.items.forEach(s => { if (!s._on) return; const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const dd = Math.abs((r.top + r.bottom) / 2 - mid); if (dd < bd) { bd = dd; best = s; } });
    if (!best) return V.sync([]);
    if (!still) $$('canvas.bgc', best).forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01));
    const c = best._card, cv = $$('canvas.bgv', best).find(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    const pg = cv?.closest('.pg'), b = cv && pageBg(c, +(pg?.dataset.i || 0));
    V.sync(b?.vd ? [{ cv, b, fid: fidOf(c) }] : []);
  };
  anim = requestAnimationFrame(tick);
  runv = { ov, items, stop: () => { cancelAnimationFrame(anim); io.disconnect(); ro.disconnect(); V.stop(); } };
}
function closeRun(now) {
  if (!runv) return; const r = runv; runv = null; r.stop();
  if (now) return r.ov.remove();
  if (r.dirty) refresh();   // 지우거나 뺀 카드가 있으면 아래 화면을 보던 자리 그대로 다시
  r.ov.classList.remove('in'); setTimeout(() => r.ov.remove(), 300);
}

/* ── 템플릿 메인 ─────────────────────────────────────── */
// 시안 4 (10-31): 홈 무드 바탕 + 고운 노이즈. 검색 · 칩 · 위 판만 글라스, 위치 · 크기는 다른 화면과 같아요.
// 칩(전체 · 종류(디자인 · 아트 …) · 키워드)과 ♥ 즐겨찾기는 같은 화면에서 아래만 2열로 바꿔요. 카드를 누르면 템플릿 소개
const tstate = { f: '홈', q: '', sort: 'new' };   // 소개에서 돌아오면 보던 그대로
// 162차: 아트 색 칩 목록 · 칩 그림 (예전 배경 줄 · 단계 쓰기 컬러 탭이 같이 써요)
const PALS_OF = id => id === 'bands' ? AURORA_PAL : id === 'slit' ? SLIT_PAL : id === 'fractal' ? FRACTAL_PAL : (neon => id === 'rail' ? RAIL_PAL : id === 'mist' ? MR_PAL : id === 'segflow' ? SEG_PAL : id === 'seafield' ? SF_PAL : id === 'pwave' ? PW_PAL : id === 'smear' ? SMEAR_PAL : id === 'gshape' ? GSHAPE_PAL : id === 'glyph' ? GLYPH_PAL : id === 'valley' ? VALLEY_PAL : id === 'orb' ? ORB_PAL : id === 'crain' ? CRAIN_PAL : id === 'fold' ? FOLD_PAL : id === 'swarm' ? SWARM_PAL : id === 'dotw' ? DOTW_PAL : id === 'cloud' ? CLOUD_PAL : id === 'float' ? FLOAT_PAL : id === 'liquid' ? LIQUID_PAL : id === 'field' ? FIELD_PAL : id === 'lens' ? LENS_PAL : id === 'blob' ? BLOB_PAL : id === 'city' ? CITY_PAL : id === 'spec' ? SPEC_PAL : id === 'wint' ? WINT_PAL : id === 'bmod' ? BMOD_PAL : id === 'ccomp' ? CCOMP_PAL : id === 'cube' ? CUBE_PAL : id === 'gband' ? GBAND_PAL : id === 'retro' ? RETRO_PAL : id === 'plasma' ? PLASMA_PAL : id === 'pixel' ? PIXEL_PAL : id === 'mesh' ? MESH_PAL : id === 'eclipse' ? ECLIPSE_PAL : id === 'tunnel' ? TUNNEL_PAL : neon ? NEON_PAL : SWIRL_PAL)(id === 'neon');
const CHIP_BG = (id, c) => id === 'slit' ? `linear-gradient(180deg, ${c[1].map(z => z[2][0]).join(', ')})` : id === 'fractal' ? `radial-gradient(circle at 40% 40%, ${c[5]} 0 10%, ${c[4]} 22%, ${c[3]} 40%, ${c[2]} 62%, ${c[1]})` : id === 'bands' ? `linear-gradient(115deg, ${c[3] || '#1a1030'} 0 18%, ${c[5][0]} 34%, ${c[5][1]} 60%, ${c[5][2]} 82%, ${c[4] || '#06140e'})` : (neon => id === 'rail' ? `linear-gradient(180deg, ${c[1]} 0 18%, ${c[2][0]} 18% 36%, ${c[1]} 36% 46%, ${c[2][1]} 46% 64%, ${c[1]} 64% 72%, ${c[2][2]} 72% 88%, ${c[2][3]} 88%)` : id === 'segflow' ? `repeating-linear-gradient(115deg, ${c[1]} 0 5px, ${c[2]} 5px 8px)` : id === 'mist' ? `linear-gradient(${c[1][6]}, ${c[1][4]} 45%, ${c[1][2]} 70%, ${c[1][1]})` : id === 'seafield' ? `linear-gradient(${c[1]}, ${c[2]} 49%, ${c[5]} 50%, ${c[3]} 51%, ${c[4]})` : id === 'pwave' ? `radial-gradient(120% 70% at 50% 100%, ${c[6]} 0 6%, ${c[5]} 18%, ${c[4]} 34%, ${c[3]} 52%, transparent 70%), linear-gradient(${c[1]}, ${c[2]})` : id === 'smear' ? `linear-gradient(100deg, ${c[1]} 0 12%, ${c[2]} 30%, ${c[3]} 52%, ${c[4]} 74%, ${c[1]} 92%)` : id === 'gshape' ? `radial-gradient(circle at 30% 30%, ${c[2][0]} 0, ${c[2][1]} 22%, ${c[2][2]} 36%, transparent 37%), conic-gradient(from 30deg at 70% 70%, ${c[2][3]}, ${c[2][4]}, ${c[2][0]}, ${c[2][3]}), ${c[1]}` : id === 'glyph' ? `radial-gradient(circle at 70% 30%, ${c[3][0]} 0 16%, transparent 17%), conic-gradient(from 45deg at 32% 68%, ${c[2][4]} 0 25%, transparent 0 100%), linear-gradient(135deg, ${c[2][0]}, ${c[1]})` : id === 'valley' ? `radial-gradient(120% 60% at 30% 100%, ${c[3]} 0 50%, transparent 51%), radial-gradient(120% 60% at 75% 78%, ${c[2]} 0 50%, transparent 51%), ${c[1]}` : id === 'orb' ? `radial-gradient(circle at 32% 36%, ${c[3][0]} 0, transparent 30%), radial-gradient(circle at 68% 62%, ${c[3][2]} 0, transparent 34%), radial-gradient(circle at 40% 78%, ${c[3][1]} 0, transparent 24%), radial-gradient(circle, ${c[1]}, ${c[2]})` : id === 'crain' ? `repeating-linear-gradient(90deg, transparent 0 3px, ${c[6] ? '#FF5AA0' : c[3]} 3px 4px, transparent 4px 7px), linear-gradient(${c[1]}, ${c[2]})` : id === 'fold' ? `repeating-linear-gradient(55deg, ${c[2]} 0 3px, ${c[1]} 6px, ${c[2]} 9px)` : id === 'swarm' ? `radial-gradient(circle at 30% 40%, ${c[3][0]} 0 1.5px, transparent 2.5px), radial-gradient(circle at 60% 55%, ${c[3][1]} 0 1.5px, transparent 2.5px), radial-gradient(circle at 45% 70%, ${c[3][2]} 0 1.5px, transparent 2.5px), radial-gradient(circle at 70% 30%, ${c[3][3]} 0 1.5px, transparent 2.5px), linear-gradient(${c[1]}, ${c[2]})` : id === 'dotw' ? `radial-gradient(circle, transparent 0 1px, ${c[1]} 2.2px) 0 0 / 5px 5px, linear-gradient(90deg, ${c[2].join(', ')})` : id === 'cloud' ? `radial-gradient(circle at 30% 35%, ${c[1][3]} 0, transparent 42%), radial-gradient(circle at 70% 70%, ${c[1][2]} 0, transparent 50%), linear-gradient(135deg, ${c[1][1]}, ${c[1][0]})` : id === 'float' ? `radial-gradient(circle at 32% 38%, ${c[2][0]} 0 22%, transparent 24%), conic-gradient(from 30deg at 68% 66%, ${c[2][1]} 0 33%, ${c[2][2]} 0 66%, transparent 0), ${c[1]}` : id === 'liquid' ? `radial-gradient(circle at 35% 35%, ${c[2][0]} 0 38%, transparent 40%), radial-gradient(circle at 70% 72%, ${c[2][1]} 0 34%, transparent 36%), ${c[1]}` : id === 'field' ? `linear-gradient(135deg, ${c[1][0]} 0 50%, ${c[1][1]} 50%), ${c[1][0]}` : id === 'lens' ? `radial-gradient(circle, ${c[1]} 0 30%, ${c[3]} 31% 35%, transparent 36%), linear-gradient(180deg, ${c[2].join(', ')})` : id === 'blob' ? `radial-gradient(circle at 30% 35%, ${c[1][1]} 0 22%, transparent 42%), radial-gradient(circle at 70% 68%, ${c[1][2]} 0 20%, transparent 40%), ${c[1][0]}` : id === 'city' ? `linear-gradient(180deg, ${c[4]} 0 50%, ${c[2]} 50%)` : id === 'spec' ? `linear-gradient(135deg, ${c[1].join(', ')})` : id === 'wint' ? `linear-gradient(180deg, ${c[1]} 0 18%, ${c[2][0]} 18%, ${c[2][1]} 55%, ${c[2][2]})` : id === 'bmod' ? `linear-gradient(135deg, ${c[2][0]} 0 33%, ${c[2][1]} 33% 66%, ${c[2][2]} 66%)` : id === 'ccomp' ? `conic-gradient(${c[2][0]} 0 25%, ${c[2][1]} 0 50%, ${c[2][2]} 0 75%, ${c[2][3]} 0) 50% 50% / 62% 62% no-repeat, ${c[1]}` : id === 'cube' ? `linear-gradient(${c[3]}, ${c[3]}) 50% 72% / 36% 36% no-repeat, linear-gradient(180deg, ${c[1]} 0 60%, ${c[2]} 60%)` : id === 'gband' ? `linear-gradient(90deg, transparent 0 48%, rgba(0,0,0,.08) 48% 52%, transparent 52%), linear-gradient(180deg, ${c[1]}, ${c[2]} 28%, ${c[3]} 50%, ${c[2]} 72%, ${c[1]})` : id === 'retro' ? (c[5] ? `radial-gradient(circle, ${c[1]} 0 22%, transparent 24%), conic-gradient(#FF5A7A, #FFD25A, #5AD7FF, #A47CF4, #FF5A7A)` : `radial-gradient(circle, ${c[2]} 0 20%, ${c[1]} 22% 34%, ${c[3]} 36% 50%, ${c[1]} 52% 64%, ${c[4]} 66%)`) : id === 'plasma' ? `radial-gradient(circle at 70% 28%, ${c[3]} 0%, transparent 55%), linear-gradient(160deg, ${c[2]}, ${c[1]})` : id === 'pixel' ? (c[4] ? 'conic-gradient(#FFE14A 0 25%, #29D8FF 0 50%, #FF3B3B 0 75%, #2A4BFF 0) 0 0 / 50% 50%' : `conic-gradient(${c[2]} 0 25%, ${c[3]} 0 50%, ${c[2]} 0 75%, ${c[3]} 0) 0 0 / 50% 50%, ${c[1]}`) : id === 'mesh' ? `radial-gradient(circle at 30% 30%, transparent 0 26%, ${c[3]} 30%, ${c[2]} 36%, transparent 42%), radial-gradient(circle at 75% 72%, transparent 0 26%, ${c[3]} 30%, ${c[2]} 36%, transparent 42%), ${c[1]}` : id === 'eclipse' ? `radial-gradient(circle at 58% 42%, ${c[2]} 0 30%, transparent 40%), conic-gradient(${c[3]}, ${c[4]}, ${c[5]}, ${c[6]}, ${c[3]})` : id === 'tunnel' ? `radial-gradient(circle, ${c[2]} 0 14%, transparent 52%), conic-gradient(${c[3]}, ${c[1]} 25%, ${c[4]} 50%, ${c[1]} 75%, ${c[3]})` : neon ? `radial-gradient(circle at 32% 34%, ${c[2][0]} 0 16%, transparent 46%), radial-gradient(circle at 68% 68%, ${c[2][1]} 0 16%, transparent 46%), ${c[1]}` : `radial-gradient(circle at 50% 50%, ${c[2]} 0%, ${c[1]} 70%)`)(id === 'neon');
const isPaidUser = () => S.pref('plan', 'free') === 'paid';
const HEART = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
function viewTpl() {
  pickEx = exampleText();
  const free = T.heroes().find(h => h.k === 'free')?.t, paid = isPaidUser();
  const lock = t => t.paid && !paid && t !== free;   // 테스트 동안은 표시만 (모두 열려 있어요)
  const chips = [['홈', '전체'], ...(T.favs().length ? [['fav', '즐겨찾기']] : []), ...T.kinds().map(k => [k, k]), ...T.tagOrder().map(t => [t, t]), ['all', '모든 템플릿']];   // 80차: 맨 끝 = 모든 템플릿   // 11-04: 즐겨찾기는 홈 옆 칩으로 (비어 있으면 숨겨요)
  app.innerHTML = `<div class="amb"><div class="mo"></div></div><div class="tgr"></div><div class="tmv">
    <div class="stb"></div><main class="tbody"><div class="ttop"></div>
    <div class="tstk"><div class="tch">${chips.map(([c, n]) => `<button data-c="${esc(c)}">${esc(n)}</button>`).join('')}</div></div>
    <div class="tlist"></div></main></div>${nav('write')}`;   // 11-13 v4: 제목 · 검색 없음. 위 = 바로 쓰기 · 오늘의 무료 (늘 그대로), 칩부터 아래 = 목록
  // 바로 쓰기 (11-11): 글쓰기 · 포토쓰기 · 쓰다 만 글. 아이폰은 누른 그 순간에만 사진첩을 열어 줘서 여기서 바로
  const picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*,video/*'; picker.hidden = true; app.appendChild(picker);
  picker.onchange = () => { const fl = picker.files?.[0]; if (!fl) return; writeIntent = { photo: fl }; go('#/write/text'); };
  // 11-13 v4: 큰 판 하나. 바탕 = 마지막에 쓴 카드의 바탕(사진 · 색)을 크게 흐리게, 위 = 날짜 · 날씨 + 오늘의 질문(두 줄)
  const quick = () => `<section class="wbx wq" data-b="b1"><div class="qbg"></div><div class="qh"><small class="qd">${dayLine()}</small><b>${esc(dayQuestion()).replace('\n', '<br>')}</b></div><div class="trow b1">
      <button class="wt wk" data-k="color"><div class="wc"></div><div class="wsx"></div><div class="wl">${ic('pen')}글쓰기</div></button>
      <button class="wt wk" data-k="photo"><div class="wc"><div class="phs"></div></div><div class="wl">${ic('img')}포토·영상쓰기</div></button>
      ${S.drafts().map(d => `<button class="wt wd" data-d="${d.id}"><div class="wc"></div><span class="pd">${whenOf(d.at)}</span><span class="x" data-x="${d.id}" role="button" aria-label="지우기">${ic('close')}</span><div class="wl">${ic('pen')}이어쓰기</div></button>`).join('')}</div></section>`;
  const smpPh = `./bg/photo-sample${['', '2', '3', '4', '5'][Math.floor(Math.random() * 5)]}.webp`;
  const fillQuick = body => {
    const q = $('.wq', body); if (!q) return;
    { const SMPL = ['오늘은 바람이 좋았다', '커피 한 잔,\n조금 느린 오후', '퇴근길 하늘이\n유난히 예뻤다', '오늘의 나에게\n수고했어', '작은 일에\n크게 웃은 날', '비 냄새가 나는 저녁'];
      const fc = G12(), b = fc[   /* 217차 (앤드류): 선명한 12개는 템플릿 홈 글쓰기 카드에만, 글쓰기 안은 24개 그대로 */Math.floor(Math.random() * fc.length)], w = $('.wsx', q);
      mount($('[data-k=color] .wc', q), { ...blank('text', S.today()), bg: { id: b.id }, pages: [''], showDate: false });
      w.innerHTML = esc(SMPL[Math.floor(Math.random() * SMPL.length)]).replace('\n', '<br>'); w.style.color = b.ink; if (b.ink !== '#fff') w.style.textShadow = 'none'; }
    $$('.wt[data-d]', q).forEach(b => { const d = S.draft(b.dataset.d); if (d) mount($('.wc', b), { ...d.card, ratio: '45' }); });
    const pbg = c => c.pst?.[0]?.bg || c.bg;
    const last = S.cards().find(c => pbg(c) && !c.sample);
    if (last) {
      mount($('.qbg', q), { ...blank('text', S.today()), bg: pbg(last), pages: [''], showDate: false, ratio: '45' });
      const t = toneOf({ ...last, bg: pbg(last) }), m = /^#([0-9a-f]{6})$/i.exec(t || '');   // 79차: 밝은 바탕이면 판을 한 단계 더 눌러요 (흰 글씨 · 칸이 또렷하게)
      if (m) { const v = parseInt(m[1], 16); if (((v >> 16) * .299 + ((v >> 8) & 255) * .587 + (v & 255) * .114) / 255 > .62) q.classList.add('lt'); }
    } else { q.classList.add('smp'); $('.qbg', q).style.backgroundImage = `url(${smpPh})`; }
    // 81차: 포토·영상쓰기 칸 = 가장 최근 사진 · 영상 카드의 장면 (영상이면 커버 장면, 없으면 예시 사진)
    const pc = S.cards().find(c => { const b = pbg(c); return (!c.fmt || c.fmt === 'text') && b?.id === 'photo' && b.ph; });   // 173-3차: 템플릿 카드(이펙트 · 포스터)는 빼요
    $('[data-k=photo] .phs', q).style.backgroundImage = `url(${smpPh})`;   // 199차: 카드 없을 때 예시 사진 5장 중 하나 (들어올 때마다)
    if (pc) { const b = pbg(pc); P.ensure(b.ph).then(() => { const u = P.url(b.ph), el = $('[data-k=photo] .phs', q); if (u && el) el.style.background = `url(${u}) ${b.x ?? 50}% ${b.y ?? 50}%/cover`; }).catch(() => {}); }
    q.classList.toggle('two', $$('.wt', q).length === 2);   // 2개면 가운데, 3개 이상이면 왼쪽부터 (세 번째가 걸쳐 보여요)
    snapOne($('.trow', q));
  };
  bindNav();
  const tile = t => `<button class="tt" data-t="${t.id}"><div class="tc"></div><div class="nm"><span>${esc(t.name)}</span>${T.isFav(t.id) ? HEART : ''}</div></button>`;
  // 11-11: 견본 칸은 화면 가까이(가로 줄 포함) 온 것만 그려요. 쓰기 탭이 바로 떠요
  const tq = lazyDraw(b => { if (b.isConnected && !$('.tc .cd', b)) tplTile($('.tc', b), T.tpl(b.dataset.t)); }, '600px 400px');
  let timer = 0, heroGo = null;
  // 위 (늘 그대로): 바로 쓰기 판 + 오늘의 무료 · 추천 판. 옆으로 넘기기 + 5초마다 저절로 (손대면 멈춤)
  const cardOf = t => T.exCard(t, 0, true, newSeed());
  const top = () => {
    const box = $('.ttop');
    const fr = T.heroes().find(h => h.k === 'free'), used = new Set(fr ? [fr.t] : []);
    const pick3 = l => l.filter(t => !used.has(t)).slice(0, 3).map(t => (used.add(t), t));
    const hs = [...(fr ? [{ k: 'free', t: fr.t, label: paid ? '오늘 추천' : '오늘 무료' }] : []), ...pick3(T.newest()).map(t => ({ k: 'new', t, label: '새로 나온' })), ...pick3(T.sorted('pop')).map(t => ({ k: 'pop', t, label: '인기' }))];
    const ext = hs.length > 1 ? [hs[hs.length - 1], ...hs, hs[0]] : hs;   // 200차: 끝없이 — 앞뒤에 복사 한 장씩
    box.innerHTML = `${quick()}<div class="thero"><div class="ths gls">${ext.map(h => `<button class="tday" data-t="${h.t.id}"><div class="hbg"></div><div class="th"></div><div class="tdx"><em class="gls">${h.label}</em><b>${esc(h.t.name)}</b><p>${esc(T.line(h.t.desc[0]))}</p></div></button>`).join('')}</div><div class="mdots" data-for="ths"></div></div>`;
    fillQuick(box);
    const cs = hs.map(h => cardOf(h.t)), cx = hs.length > 1 ? [cs[cs.length - 1], ...cs, cs[0]] : cs;
    cx.forEach((c, i) => { mount($$('.tday .th', box)[i], c); mount($$('.tday .hbg', box)[i], { ...c, title: '', pages: [''], html: '' }); });
    const ths = $('.ths', box), dots = $('[data-for=ths]', box), n = hs.length, loop = n > 1, W = () => Math.max(1, ths.clientWidth);
    // 203차: 카드 · 글 칸을 정수 픽셀에 (소수 자리에 놓이면 카드 가장자리에 뒤 바탕이 1px 선처럼 비쳐요)
    const snap = () => { const w = ths.clientWidth, tw = Math.floor(w * .4 / 4) * 4; ths.style.setProperty('--hw', tw + 'px'); ths.style.setProperty('--hp', Math.floor((w - tw * 2 - 8) / 2) + 'px'); };
    snap(); addEventListener('resize', snap);
    const raw = () => Math.round(ths.scrollLeft / W());
    const k = () => loop ? (raw() - 1 + n) % n : raw();   // 진짜 몇 번째 (점 · 자동 넘김)
    const jump = i => { ths.style.scrollSnapType = 'none'; ths.scrollLeft = i * W(); requestAnimationFrame(() => { ths.style.scrollSnapType = ''; }); };
    if (loop) jump(1);
    const pd = () => { dots.innerHTML = n < 2 ? '' : Array.from({ length: n }, (_, i) => `<i class="${i === k() ? 'on' : ''}"></i>`).join(''); };   // 장 수만큼 다
    let se = 0;   // 멈추면: 복사 장에 서 있으면 진짜 장으로 몰래 옮겨요
    const settle = () => { if (!loop) return; const r = raw(); if (r === 0) jump(n); else if (r === n + 1) jump(1); };
    pd(); ths.addEventListener('scroll', () => { pd(); clearTimeout(se); se = setTimeout(settle, 140); }, { passive: true });
    const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches && loop;
    const go1 = () => ths.scrollTo({ left: (raw() + 1) * W(), behavior: 'smooth' });
    const start = () => { clearInterval(timer); if (auto && ths.isConnected) timer = setInterval(go1, 5000); };
    let rs = 0; const hold = () => { clearInterval(timer); clearTimeout(rs); }, release = () => { clearTimeout(rs); rs = setTimeout(start, 4000); };   // 손 떼고 4초 뒤 다시
    ths.addEventListener('touchstart', hold, { passive: true }); ths.addEventListener('pointerdown', hold);
    ths.addEventListener('touchend', release, { passive: true }); ths.addEventListener('pointerup', release);
    heroGo = start;
    wxNow().then(() => { const d = $('.wq .qd'); if (d) d.textContent = dayLine(); });   // 날씨가 늦게 오면 그때 채워요
  };
  // 201차 (12-10 앤드류): 3열 격자는 24개씩, 아래로 내리면 이어서 (끝에 닿기 전에 미리)
  const PAGE = 24; let moreIO = null;
  const more = (box, list) => {
    moreIO?.disconnect(); if (!box) return;
    let i = 0; const tail = document.createElement('i'); tail.className = 'tmore';
    const add = () => { const h = list.slice(i, i + PAGE).map(t => tile(t)).join(''); i += PAGE; tail.remove(); box.insertAdjacentHTML('beforeend', h); $$('.tt', box).forEach(b => b.dataset.o || (b.dataset.o = 1, tq.observe(b))); if (i < list.length) { box.after(tail); moreIO.observe(tail); } };
    moreIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { moreIO.unobserve(tail); add(); } }, { rootMargin: '900px 0px' });
    add();
  };
  // 칩부터 아래 (목록): 전체 = 줄들 + 모든 템플릿, 다른 칩 = 그 칩 템플릿 3열
  const paint = () => {
    const f = tstate.f, q = tstate.q.trim();
    $$('.tch button').forEach(b => b.classList.toggle('on', b.dataset.c === f));
    const body = $('.tlist'); body.innerHTML = '';
    if (f === '홈' && !q) {
      const seen = new Set(), rows = [];
      const row = (title, list, c) => { const l = list.filter(t => !seen.has(t)).slice(0, 8); if (l.length >= 2) { l.forEach(t => seen.add(t)); rows.push({ title, l, c }); } };
      // 11-27 (앤드류): 테마 줄은 날마다 새로 섞어요 (그날은 그대로) — 예전엔 올린 차례 앞 8개라 늘 같은 템플릿
      T.tagOrder().slice(0, 4).forEach(g => row(g, T.daily(T.TEMPLATES.filter(t => t.tags.includes(g)), g), g));
      T.kinds().forEach(k => row(k, T.daily(T.TEMPLATES.filter(t => t.kind === k), k), k));   // 종류마다 한 줄 (관리자 순서)
      // 첫 줄: 새로 나온 · 인기 · 자주 쓴 탭 (아래 줄만 바뀌어요). 다른 줄과 겹쳐도 돼요
      const SORTS = [['new', '새로 나온'], ['pop', '인기'], ...(Object.keys(T.mineCount()).length ? [['mine', '자주 쓴']] : [])];
      if (!SORTS.some(x => x[0] === tstate.sort)) tstate.sort = 'new';
      const first = '';
      const DS = T.TAG_DESC;
      const cnt = c => T.kinds().includes(c) ? T.TEMPLATES.filter(t => t.kind === c).length : T.TEMPLATES.filter(t => t.tags.includes(c)).length;
      const hd = (b, sm, c) => `<div class="tsec2"${c ? ` data-c="${esc(c)}"` : ''}><div><b>${esc(b)}</b><small>${esc(sm)}</small></div>${c ? `<span class="gt">모두 보기${ic('next')}</span>` : ''}</div>`;
      body.innerHTML = `${rows.map(r => `${hd(r.title, [DS[r.c], SHOW_N && cnt(r.c)].filter(Boolean).join(' · '), r.c)}<div class="trow">${r.l.map(t => tile(t)).join('')}</div>`).join('')}
        ${hd('모든 템플릿', ['최근에 올린 순서', SHOW_N && T.TEMPLATES.length].filter(Boolean).join(' · '))}<div class="tg2" data-more="all"></div>`;
      $$('.tt', body).forEach(b => tq.observe(b)); more($('[data-more=all]', body), T.newest());
      // 줄마다 점 · 대시 (밀어서 볼 쪽 수)
      $$('.trow.__x', body).forEach(r => { const d = r.nextElementSibling; const p = () => { const m = Math.max(1, Math.ceil(r.scrollWidth / r.clientWidth - .05)); d.innerHTML = dotsHtml(m, Math.round(r.scrollLeft / Math.max(1, r.scrollWidth - r.clientWidth) * (m - 1)) || 0); }; p(); r.addEventListener('scroll', p, { passive: true }); });
    } else {   // 칩 · 즐겨찾기 · 모두 보기: 3열 전부
      let l = T.newest();
      if (f === 'fav') { const fv = T.favs(); l = fv.map(T.tpl).filter(Boolean); }
      else if (T.kinds().includes(f)) l = l.filter(t => t.kind === f);
      else if (f.startsWith('s:')) l = T.sorted(f.slice(2));
      else if (f !== '홈' && f !== 'all') l = l.filter(t => t.tags.includes(f));
      l = l.filter(t => T.hit(t, q));
      // 80차: 칩 결과 위에 제목 (이름 · 개수)
      const nm = f.startsWith('s:') ? ({ new: '새로 나온', pop: '인기', mine: '자주 쓴' }[f.slice(2)] || '') : (chips.find(x => x[0] === f)?.[1] || f);
      const bk = `<div class="tsec tbk" data-a="tback" role="button" aria-label="뒤로"><b>${ic('back')}${esc(nm)}${SHOW_N ? ` · ${l.length}` : ''}</b></div>`;   // 215차 (앤드류 12-10): 칩으로 들어가면 제목 앞 뒤로 (누르면 '전체')
      body.innerHTML = l.length ? `${bk}<div class="tg2 solo" data-more="sel"></div>`
        : `${f === '홈' ? '' : bk}<div class="tempty"><span class="i">${f === 'fav' && !q ? HEART : ic('search')}</span><b>${f === 'fav' && !q ? '하트 누른 템플릿이 여기 모여요' : '맞는 템플릿이 없어요'}</b></div>`;
      $$('.tt', body).forEach(b => tq.observe(b)); more($('[data-more=sel]', body), l);
    }
  };
  // 칩을 누르면 목록만 바뀌고, 칩이 맨 위에 붙는 자리로 가요 ('전체'는 이미 아래에 있을 때만)
  const setF0 = f => { tstate.f = f; paint(); const st = $('.tstk'), y = $('.tlist').getBoundingClientRect().top + scrollY - st.offsetHeight - (parseFloat(getComputedStyle(st).top) || 0); if (f !== '홈' || scrollY > y) { hdHold = performance.now() + 900; document.documentElement.classList.remove('hd'); window.scrollTo({ top: y, behavior: 'smooth' }); } };   // 스스로 내려갈 땐 칩을 숨기지 않아요
  const setF = f => { if (tstate.f === '홈' && f !== '홈') { tstate.hy = scrollY; history.pushState({ tf: 1 }, ''); } else if (f === '홈' && tstate.f !== '홈' && history.state?.tf) return history.back(); setF0(f); };
  const myHash = location.hash, onPop = () => { if (location.hash !== myHash || tstate.f === '홈' || history.state?.tf || !document.querySelector('.tbody .tsec.tbk')) return;   // 주소(#)가 바뀌는 이동도 popstate가 와요   // 소개에서 돌아올 때(아직 소개 화면)는 그대로
    tstate.f = '홈'; paint(); requestAnimationFrame(() => window.scrollTo(0, tstate.hy || 0)); };
  $('.tch').onclick = e => { const b = e.target.closest('[data-c]'); if (b) setF(b.dataset.c); };
  $('.tbody').onclick = e => {
    if (e.target.closest('[data-a=tback]')) return setF('홈');
    const k = e.target.closest('.wq [data-k]')?.dataset.k;
    if (k === 'color') { writeIntent = { color: true }; primeKb(); return go('#/write/text'); }
    if (k === 'photo') { picker.value = ''; return picker.click(); }
    const x = e.target.closest('.wq [data-x]');
    if (x) { e.stopPropagation(); return ask('쓰다 만 글을 지울까요?', '지우기').then(ok => { if (!ok) return; S.clearDraft(x.dataset.x); const q = x.closest('.wq'), r = $('.trow', q); x.closest('.wt').remove(); q.classList.toggle('two', $$('.wt', q).length === 2); r.scrollTo({ left: 0, behavior: 'smooth' }); pill('지웠어요', 'check'); }); }
    const dr = e.target.closest('.wq .wt[data-d]'); if (dr) return go('#/write/draft-' + dr.dataset.d);
    const sb = e.target.closest('.tbs [data-s]');
    if (sb) {   // 탭: 그 줄만 다시 (위 판 · 다른 줄은 그대로)
      tstate.sort = sb.dataset.s; $$('.tbs button').forEach(b => b.classList.toggle('on', b === sb));
      $('.tabs [data-c]').dataset.c = 's:' + tstate.sort;
      const r = $('[data-row=sort]'); r.innerHTML = T.sorted(tstate.sort).slice(0, 8).map(t => tile(t)).join(''); r.scrollLeft = 0;
      $$('.tt', r).forEach(b => tq.observe(b)); r.dispatchEvent(new Event('scroll')); return;
    }
    const c = e.target.closest('.tsec [data-c], .tsec2[data-c]'); if (c) { $(`.tch [data-c="${c.dataset.c}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' }); return setF(c.dataset.c); }
    const t = e.target.closest('[data-t]'); if (t) go('#/ti/' + t.dataset.t);
  };
  top(); paint();
  const y = tstate.y || 0; if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  const stk = $('.tstk'), keep = () => { tstate.y = scrollY; const sc = stk.getBoundingClientRect().top <= (parseFloat(getComputedStyle(stk).top) || 0) + 1 && scrollY > 8; stk.classList.toggle('sc', sc); $('.tmv')?.classList.toggle('scd', sc); };   // 붙어 있을 때만 뒤 흐림
  // 위 판의 아트 미리보기는 빛이 천천히 흘러요 (화면에 보일 때만)
  const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wire = () => {   // 235차: 처음 · 다시 보여 줄 때 같이 (움직임 · 듣기 켜기)
    let anim = 0;
    const stopMood = paintMood($('.amb'));
    addEventListener('popstate', onPop); addEventListener('scroll', keep, { passive: true });
    $$('.tbody .tt').forEach(b => { if (!$('.tc .cd', b) && !$('.tc .tth', b)) tq.observe(b); });
    { const tl = $('.tbody .tmore'); if (tl && moreIO) moreIO.observe(tl); }
    heroGo?.();
    let fr = 0;   // 235차: 위 판은 화면에 보이는 장만, 초당 30번 (옆 장 · 복사 장까지 매번 그리던 것)
    const tick = now => { anim = requestAnimationFrame(tick); if (still || ++fr % 2) return; const h = $('.thero'); if (!h || h.getBoundingClientRect().bottom < 0) return; $$('canvas.bgc', h).forEach(cv => { if (!cv.width) return; const r = cv.getBoundingClientRect(); if (r.right > 0 && r.left < innerWidth) drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01); }); };
    anim = requestAnimationFrame(tick);
    const live = liveMid(() => $$('.tbody .tt'), { video: false });   // 60: 견본 칸도 가운데 하나만 움직여요
    return () => { removeEventListener('popstate', onPop); tq.disconnect(); moreIO?.disconnect(); clearInterval(timer); cancelAnimationFrame(anim); live(); stopMood(); removeEventListener('scroll', keep); };
  };
  cleanup = wire(); keepA = hkey(location.hash) === 'pick' ? { wire, el: $('.tmv') } : null;
}

// 템플릿 소개: 큰 미리보기(아트는 흐르는 빛이 움직여요). 옆으로 넘기면 같은 템플릿의 다른 예시, X 왼쪽에 '예시 1/3'
function viewIntro(id) {
  const t = T.tpl(id); if (!t) return location.replace('#/pick');
  const free = T.heroes().find(h => h.k === 'free')?.t, paid = isPaidUser();
  const sub = [t.kind, t === free ? (paid ? '오늘 추천' : '오늘 무료') : ''].filter(Boolean).join(' · ');
  const cards = t.ex.map((_, i) => T.exCard(t, i));
  // 211차 (앤드류 12-10: 계속 바뀌는 게 장점): 1번 = 목록 썸네일과 같은 그림, 2 · 3번 = 들어올 때마다 셔플한 새 조합. 카드 안 예시 글은 순서가 매번 달라요
  { const n = t.ex.length, off = Math.floor(Math.random() * n), tx = e => typeof e === 'string' ? e : e[0];
    cards.forEach((c, i) => { const e = t.ex[(i + off) % n]; if (typeof t.ex[i % n] === 'string') c.html = tx(e); else c.pages = [tx(e)]; }); }
  if (t.kind === '이펙트') cards.forEach(c => { c.tOn = false; c.nOn = false; });   // 212차 (앤드류 12-10): 이펙트 예시도 아트처럼 글 없이 (사진 위 효과만)
  const vary = () => { let ch = 0; cards.forEach((c, i) => { const f = FORMATS[c.fmt]; if (!i || c._vr || !f) return; c._vr = ch = 1;
    if (!f.shuffle && typeof t.ex[i % t.ex.length] !== 'string' && c.bg?.seed != null) { c.bg.seed = newSeed(); return; }   // 아트: 그림 씨앗
    c.exs = c.seed; delete c.pal; f.shuffle?.(c); c.seed = newSeed(); }); return ch; };   // 이펙트 · 디자인 · 포스터: 셔플과 같게 (exs = 예시 제목은 그대로)
  if (!vary()) ensure(t.fmt).then(ok => { if (ok && vary() && $('.tiv')) $$('.tpg .tcd').forEach((el, i) => { if (i && cards[i]) { el.innerHTML = ''; mount(el, cards[i]); } }); });
  app.innerHTML = `<div class="tiv"><div class="tip">${cards.map(c => `<div class="tpg${c.ratio === '916' ? ' full' : ''}" style="--ar:${arOf(c)}"><div class="tcd"></div>${c.ratio === '916' ? '<div class="tsh"></div>' : ''}</div>`).join('')}</div>
    <div class="tnum">${cards.map((_, i) => `<button class="gls${i ? '' : ' on'}" data-i="${i}" aria-label="예시 ${i + 1}">${i + 1}</button>`).join('')}</div><button class="tcl gls" data-a="x" aria-label="닫기">${ic('close')}</button>
    <div class="tlow"><em>${sub}</em><h2>${esc(t.name)}</h2><p>${esc(t.desc.map(T.line).reduce((o, d) => !o ? d : o + (/[.,!?]$/.test(o) ? ' ' : ' · ') + d, ''))}</p>
    <div class="tcta"><button class="w" data-a="go">${ic('pen')}이 템플릿으로 쓰기</button><button class="hb gls" data-a="heart" aria-label="즐겨찾기">${HEART}</button></div></div></div>`;
  // 카드 높이 = 위 버튼 아래 ~ 설명 글 위 40px (글 줄 수 · 기기마다 달라서 직접 재요)
  const room = () => { const tv = $('.tiv'), c = $('.tpg:not(.full) .tcd') || $('.tcd'); tv.style.setProperty('--room', Math.max(120, $('.tlow').getBoundingClientRect().top - 40 - c.getBoundingClientRect().top) + 'px'); };
  room();
  let lastH = '';
  const ro = () => { const c = $('.tpg:not(.full) .tcd') || $('.tcd'), h = Math.round($('.tlow').getBoundingClientRect().top) + '|' + Math.round(c.getBoundingClientRect().top); if (h === lastH) return; lastH = h; room(); $$('.tpg .tcd').forEach((el, i) => { el.innerHTML = ''; mount(el, cards[i]); }); };
  // 글꼴이 늦게 들어와 설명 줄 수가 바뀌어도 (아이폰) · 화면이 바뀌어도 카드를 다시 맞춰요
  const obs = new ResizeObserver(ro); obs.observe($('.tlow')); addEventListener('resize', ro); document.fonts?.ready.then(ro);
  cards.forEach((c, i) => mount($$('.tpg .tcd')[i], c));
  const pg = $('.tip');
  const k = () => Math.round(pg.scrollLeft / Math.max(1, pg.clientWidth));
  pg.addEventListener('scroll', () => $$('.tnum button').forEach((b, i) => b.classList.toggle('on', i === k())), { passive: true });
  $$('.tnum button').forEach(b => b.onclick = () => pg.scrollTo({ left: +b.dataset.i * pg.clientWidth, behavior: 'smooth' }));
  const hb = $('[data-a=heart]'); hb.classList.toggle('on', T.isFav(t.id));
  hb.onclick = () => { const on = T.toggleFav(t.id); hb.classList.toggle('on', on); toast(on ? '즐겨찾기에 담았어요' : '즐겨찾기에서 뺐어요'); };
  $('[data-a=x]').onclick = () => lastHash ? history.back() : location.replace('#/pick');
  $('[data-a=go]').onclick = () => go('#/write/t-' + t.id);   // 유료 · 오늘 무료 확인은 결제를 붙일 때
  // 지금 보이는 예시의 아트 그림만 움직여요
  let anim = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ro: 설명 글 · 카드 위치가 바뀌면 (아이폰 글꼴 · 화면) 매 프레임 확인해서 카드를 다시 맞춰요
  const tick = now => { anim = requestAnimationFrame(tick); ro(); if (still) return; const p = $$('.tpg')[k()]; p && $$('canvas.bgc', p).forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - t0) / 1000 + .01)); };
  anim = requestAnimationFrame(tick);
  document.documentElement.classList.add('blk');   // 아이폰 홈 막대 자리까지 검정 (html · body 바탕)
  // 52차: 아이폰 홈 화면 앱에서 이 화면 틀이 화면 바닥보다 짧게 끝나면(그 아래는 그릴 수 없음), 홈 막대 여백을 빼서 버튼을 틀 바닥 가까이로
  { const lowFit = () => { const tv = $('.tiv'); if (!tv) return; const st = navigator.standalone || matchMedia('(display-mode: standalone)').matches, gap = screen.height - tv.getBoundingClientRect().bottom; tv.classList.toggle('short', !!st && innerHeight > innerWidth && gap > 20 && gap < 90); };
    scrollTo(0, 1); requestAnimationFrame(lowFit); setTimeout(lowFit, 400); }
  cleanup = () => { cancelAnimationFrame(anim); removeEventListener('resize', ro); obs.disconnect(); document.documentElement.classList.remove('blk'); };
}

/* ── 포맷 고르기 ─────────────────────────────────────── */
// 예시 글을 하나 골라 글 · 아트 · 포토 카드에 보여 주고, 쓰기로 들어가면 같은 글이 흐리게 이어져요 (그림 문장은 정해 둔 예시)
let pickEx = null, writeIntent = null;   // writeIntent: 쓰기 홈에서 고른 시작 (컬러 = 배경 탭 열고 마지막 색, 사진 = 고른 사진으로)
// 쓰기 메인 (10-31 시안 write-main-1031 board-v2, QA 10-31): 맨 위 '기본으로 쓰기' 띠 → 오늘의 추천(큰 판) → 이어 쓰기(있을 때만) → 최근 쓴 템플릿 → 즐겨찾기 → NEW → 템플릿 더 보기. 카드를 누르면 자세히 보기로 바로.
// 줄은 옆으로 밀고 점 · 대시. 템플릿 카드를 누르면 크게 보기(이 템플릿으로 쓰기 · 자세히 보기), 이어 쓰기 카드는 바로 이어 써요. 빈 줄은 숨겨요
const REC_T = { 밤: '밤에 쓰기 좋은', 비: '비 오는 날엔', 눈: '눈 오는 날엔', 아침: '아침에 쓰기 좋은', 겨울: '겨울에 어울리는', 봄: '봄에 어울리는', 여름: '여름에 어울리는', 가을: '가을에 어울리는', 짧은글: '짧게 남기는 날', 감성: '감성 가득한 날' };
// 11-13 쓰기 탭 위 작은 줄: 날짜 · 날씨 (날씨는 3시간 안에 받은 것만)
const WXK = { sun: '맑음', suncloud: '구름 조금', cloud: '흐림', rain: '비', snow: '눈', thunder: '천둥', fog: '안개' };
const dayLine = (now = new Date()) => { let w = ''; try { const x = JSON.parse(localStorage.getItem('daytale.wx') || 'null'); if (x && Date.now() - x.at < 3 * 3600e3 && WXK[x.kind]) w = ` · ${WXK[x.kind]}${x.temp != null ? ` ${x.temp}°` : ''}`; } catch {} return `${now.getMonth() + 1}월 ${now.getDate()}일 ${'일월화수목금토'[now.getDay()]}요일${w}`; };
// 78차: 새 버전 확인. 앱으로 돌아올 때(다른 앱 갔다 오기) version.txt가 지금과 다르면 저절로 새로 고쳐요. 쓰는 중엔 안 해요
const BUILD = '253', BUILD_TAG = '12-16 253차';
// 201차 (12-10 앤드류): 템플릿 개수 숫자는 아직 적어 보여서 숨김. 몇백 개가 되면 true
const SHOW_N = false;
let verAt = 0;
const checkVer = () => {
  if (document.hidden || Date.now() - verAt < 20e3) return; verAt = Date.now();
  fetch('./version.txt', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(v => { v = v.trim(); if (v && v !== BUILD && !/^#\/(write|like)/.test(location.hash)) { let k = ''; try { k = sessionStorage.getItem('dz.rl') || ''; } catch {} if (k === v) return; try { sessionStorage.setItem('dz.rl', v); } catch {} location.reload(); } })   /* 160-2: 같은 버전으로는 한 번만 새로고침 (옛 파일이 남아 있으면 계속 새로고침되던 것) */.catch(() => {});
};
document.addEventListener('visibilitychange', checkVer); addEventListener('focus', checkVer);
const whenOf = iso => { const d = iso.slice(0, 10), t = S.today(); if (d === t) return '오늘'; const y = new Date(t + 'T00:00:00'); y.setDate(y.getDate() - 1); return d === `${y.getFullYear()}-${p2(y.getMonth() + 1)}-${p2(y.getDate())}` ? '어제' : `${+d.slice(5, 7)}.${d.slice(8, 10)}`; };
// 가로 줄: 짧게 한 번 밀어도 한 장씩 착 (CSS 스냅만으론 반 넘게 밀어야 넘어가서 2~3번 밀게 돼요)
function snapOne(r) {
  const items = () => [...r.children].filter(c => c.offsetWidth);
  const pos = el => { const max = r.scrollWidth - r.clientWidth, a = getComputedStyle(el).scrollSnapAlign.split(' ').pop(), pl = parseFloat(getComputedStyle(r).scrollPaddingLeft) || 0, pr = parseFloat(getComputedStyle(r).scrollPaddingRight) || 0;
    const x = a === 'start' ? el.offsetLeft - r.offsetLeft - pl : a === 'end' ? el.offsetLeft - r.offsetLeft + el.offsetWidth - r.clientWidth + pr : el.offsetLeft - r.offsetLeft + el.offsetWidth / 2 - r.clientWidth / 2;
    return Math.max(0, Math.min(max, x)); };
  const near = () => { const l = items(); let k = 0, d = 1e9; l.forEach((el, i) => { const v = Math.abs(pos(el) - r.scrollLeft); if (v < d) { d = v; k = i; } }); return k; };
  let x0 = null, y0 = 0, k0 = 0, dx = 0, t = 0;
  r.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; k0 = near(); dx = 0; }, { passive: true });
  r.addEventListener('touchmove', e => { if (x0 != null) dx = e.touches[0].clientX - x0; }, { passive: true });
  r.addEventListener('touchend', e => {
    if (x0 == null) return; const ady = Math.abs(e.changedTouches[0].clientY - y0); x0 = null;
    if (Math.abs(dx) < 24 || ady > Math.abs(dx)) return;
    const dir = dx < 0 ? 1 : -1, go1 = () => { const l = items(), k = Math.max(0, Math.min(l.length - 1, k0 + dir)); if (near() === k0 && k !== k0) r.scrollTo({ left: pos(l[k]), behavior: 'smooth' }); };
    clearTimeout(t); const wait = () => { clearTimeout(t); t = setTimeout(() => { r.removeEventListener('scroll', wait); go1(); }, 90); };
    r.addEventListener('scroll', wait, { passive: true }); wait();
  }, { passive: true });
}
// 쓰기 홈 (11-04): 높이가 같은 상자 3개. ① 기본 = 컬러로 쓰기 · 사진으로 쓰기 + 쓰다 만 글 ② 오늘의 추천 | NEW ③ 최근 | 즐겨찾기
// 모두 보기는 이 화면 안에서 (#/pick/all:<탭>) 열리고, 뒤로 · 옆으로 밀기로 돌아와요. 아래에 템플릿 더 보기 하나
let pickTab = { b2: 'rec', b3: 'recent' }, pickY = 0;
function pickLists() {
  const seen = new Set(), recent = [];
  [...S.cards()].sort((x, y) => (y.created || '').localeCompare(x.created || '')).forEach(c => { const t = c.fmt !== 'text' && T.tplOfCard(c); if (t && !seen.has(t.id)) { seen.add(t.id); recent.push(t); } });
  const rec = [], rs = new Set();
  T.heroes().forEach(h => { if (!rs.has(h.t.id)) { rs.add(h.t.id); rec.push(h.t); } });
  T.tagOrder().slice(0, 3).forEach(g => T.TEMPLATES.filter(t => t.tags.includes(g)).forEach(t => { if (!rs.has(t.id)) { rs.add(t.id); rec.push(t); } }));
  return { rec, new: T.newest(), recent, fav: T.favs().map(T.tpl).filter(Boolean) };
}
const PICK_N = { rec: '오늘의 추천', new: 'NEW', recent: '최근', fav: '즐겨찾기' };
const lastColor = () => { const b = S.pref('lastBg', null); return b && b.id && b.id !== 'photo' ? b : { id: 'g1', dim: 'dark' }; };
function viewPick(sub) {
  pickEx = exampleText();
  const L = pickLists();
  const cardFor = t => { const c = T.exCard(t, 0, false, newSeed()); if (c.ratio) c.ratio = '45'; return c; };
  const tile = t => `<button class="wt" data-t="${t.id}"><div class="wc"></div><div class="wl">${esc(t.name)}<small>${esc(t.kind)}</small></div></button>`;
  if (sub?.startsWith('all:') && L[sub.slice(4)]) {   // 모두 보기: 같은 화면 안 2열
    const k = sub.slice(4);
    app.innerHTML = `${MOOD}<main class="wmn wall"><header class="shtop"><div class="tl"><button class="cb" data-a="back" aria-label="뒤로">${ic('back')}</button><h1>${PICK_N[k]}</h1></div></header>
      <div class="tg2 solo">${L[k].map(t => `<button class="tt" data-t="${t.id}"><div class="tc"></div><div class="nm"><span>${esc(t.name)}</span></div></button>`).join('')}</div></main>${nav('write')}`;
    bindNav();
    const stopMood = paintMood($('.amb'));
    $$('.tt').forEach(b => tplTile($('.tc', b), T.tpl(b.dataset.t)));
    $('[data-a=back]').onclick = () => { if (/^#\/pick\/?$/.test(lastHash || '')) history.back(); else location.replace('#/pick'); };
    $('.wall').addEventListener('click', e => { const b = e.target.closest('.tt[data-t]'); if (b) go('#/ti/' + b.dataset.t); });
    cleanup = () => { stopMood(); };
    return;
  }
  const drafts = () => S.drafts().map(d => `<button class="wt wd" data-d="${d.id}"><div class="wc"></div><span class="pd">${whenOf(d.at)}</span><span class="x" data-x="${d.id}" role="button" aria-label="지우기">${ic('close')}</span></button>`).join('');
  const tabs = (box, keys) => { const ks = keys.filter(k => L[k].length); if (!ks.length) return null; if (!ks.includes(pickTab[box])) pickTab[box] = ks[0]; return ks; };
  const t2 = tabs('b2', ['rec', 'new']), t3 = tabs('b3', ['recent', 'fav']);
  const head = (box, ks) => `<div class="bxh"><span class="tbs">${ks.map(k => `<button data-s="${k}" class="${k === pickTab[box] ? 'on' : ''}">${PICK_N[k]}</button>`).join('')}</span><button class="all" data-all="${box}">모두 보기</button></div>`;
  const row = box => L[pickTab[box]].slice(0, 8).map(tile).join('');
  app.innerHTML = `${MOOD}<main class="wmn"><header class="shtop"><div class="tl"><h1>쓰기</h1></div></header>
    <section class="wbx gls" data-b="b1"><div class="bxh"><span class="tbs"><button class="on">기본</button></span></div><div class="trow b1">
      <button class="wt wk" data-k="color"><div class="wc"></div><div class="wsx"></div><div class="wl">${ic('pen')}글쓰기</div></button>
      <button class="wt wk" data-k="photo"><div class="wc"><div class="phs"></div></div><div class="wl">${ic('img')}포토·영상쓰기</div></button>
      ${drafts()}</div></section>
    ${t2 ? `<section class="wbx gls" data-b="b2">${head('b2', t2)}<div class="trow">${row('b2')}</div></section>` : ''}
    ${t3 ? `<section class="wbx gls" data-b="b3">${head('b3', t3)}<div class="trow">${row('b3')}</div></section>` : ''}
    <div class="tcta wmore"><button class="w" data-a="more">${ic('layers')}템플릿 더 보기</button></div>
  </main>${nav('write')}`;
  bindNav();
  const stopMood = paintMood($('.amb'));
  const tz = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; tz.unobserve(e.target); const b = e.target; if (!b.isConnected) return;
    if (b.dataset.t) tplTile($('.wc', b), T.tpl(b.dataset.t), false, true);
    else { const d = S.draft(b.dataset.d); if (d) mount($('.wc', b), { ...d.card, ratio: '45' }); }
  }), { rootMargin: '600px 600px' });   // 11-11: 화면 가까이 온 칸만 그려요 (가로 줄도)
  const fill = root => { $$('.wt[data-t], .wt[data-d]', root).forEach(b => tz.observe(b)); };
  mount($('[data-k=color] .wc'), { ...blank('text', S.today()), bg: lastColor(), pages: [''], showDate: false });
  fill(app); $$('.trow').forEach(snapOne);
  if (pickY) { const y = pickY; pickY = 0; requestAnimationFrame(() => scrollTo(0, y)); }
  // 사진으로 쓰기: 아이폰은 누른 그 순간에만 사진첩을 열어 줘서 여기서 바로 열고, 고르면 그 사진으로 쓰기 화면
  const picker = document.createElement('input'); picker.type = 'file'; picker.accept = 'image/*,video/*'; picker.hidden = true; app.appendChild(picker);
  picker.onchange = () => { const fl = picker.files?.[0]; if (!fl) return; writeIntent = { photo: fl }; go('#/write/text'); };
  $('.wmn').addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k === 'color') { writeIntent = { color: true }; primeKb(); return go('#/write/text'); }
    if (k === 'photo') { picker.value = ''; return picker.click(); }
    const x = e.target.closest('[data-x]');
    if (x) { e.stopPropagation(); return ask('쓰다 만 글을 지울까요?', '지우기').then(ok => { if (!ok) return; S.clearDraft(x.dataset.x); const q = x.closest('.wq'), r = $('.trow', q); x.closest('.wt').remove(); q.classList.toggle('two', $$('.wt', q).length === 2); r.scrollTo({ left: 0, behavior: 'smooth' }); pill('지웠어요', 'check'); }); }
    const d = e.target.closest('.wt[data-d]'); if (d) return go('#/write/draft-' + d.dataset.d);
    const s = e.target.closest('.tbs [data-s]');
    if (s) { const box = s.closest('[data-b]').dataset.b; pickTab[box] = s.dataset.s; $$('.tbs button', s.parentNode).forEach(b => b.classList.toggle('on', b === s)); const r = $(`[data-b=${box}] .trow`); r.innerHTML = row(box); r.scrollLeft = 0; fill(r); return; }
    const a = e.target.closest('[data-all]'); if (a) { pickY = scrollY; return go('#/pick/all:' + pickTab[a.dataset.all]); }
    if (e.target.closest('[data-a=more]')) return go('#/tpl');
    const b = e.target.closest('.wt[data-t]'); if (b) { pickY = scrollY; go('#/ti/' + b.dataset.t); }   // 카드 = 자세히 보기 (닫으면 여기로)
  });
  cleanup = () => { tz.disconnect(); stopMood(); };
}
// 이 포맷으로 쓰기: 그 카드의 모습(배경 · 글꼴 · 크기 · 비율 · 날짜 줄 · 서명 자리)을 그대로, 글은 비우고 날짜는 오늘로.
// 내 사진 · 영상은 그 카드 것이라 빼요 (포토 포맷은 빈 사진 자리로)
function likeCard(src) {
  if (!src || !FORMATS[src.fmt]) return null;
  const c = blank(src.fmt, S.today()); if (src.tpl) c.tpl = src.tpl;
  const noPh = b => b?.id === 'photo' ? { id: 'photo', dim: b.dim || 'dark' } : clone(b);
  ['font', 'size', 'ratio', 'lh', 'bold', 'ink', 'inkPos', 'align', 'datePos', 'dh', 'showDate', 'placeOff', 'sg', 'filter', 'leak'].forEach(k => { if (src[k] !== undefined) c[k] = clone(src[k]); });
  c.signTxt = S.pref('sign', src.signTxt || '');
  if (src.bg && c.pages) c.bg = noPh(src.bg);   // 아트 그림도 같은 씨앗 그대로
  if (src.pst?.[0] && c.pages) c.pst = [{ bg: noPh(src.pst[0].bg), align: clone(src.pst[0].align) }];
  if (FORMATS[c.fmt].rich) c.ex = exampleText();
  return c;
}

/* ── 쓰기 ───────────────────────────────────────────── */
// 시안(write2) 그대로: 위 줄 · 날짜·제목·장소 · 카드(모든 포맷 카드 위에 바로 써요) · 도구 줄 · 키보드 자리(키보드 또는 패널)
// 키보드 처리는 지금 앱(shell.js trackKeyboard · editor.css)에서 아이폰으로 검증한 방식을 그대로 써요:
// 키보드가 있을 때만 보이는 화면(--vvt · --vvh)에 맞춰 고정. 카드는 키보드 위 공간에 통째로 들어가는 크기로 한 번 정하고 바꾸지 않아요
function viewWrite({ fmt, id, like }) {
  const isNew = !id;
  let card, did = S.uid();   // 새 카드마다 쓰다 만 글 자리 하나
  if (id) card = S.card(id);
  else if (fmt?.startsWith('draft-')) { did = fmt.slice(6); card = S.draft(did)?.card; }
  else if (like) card = likeCard(S.card(like));
  else {   // 새 카드는 마지막에 쓴 글꼴 · 날짜 줄 · 비율 · 서명 자리로
    const tp = fmt?.startsWith('t-') ? T.tpl(fmt.slice(2)) : null;   // 템플릿으로 쓰기: #/write/t-<템플릿 id>
    if (fmt?.startsWith('t-') && !tp) return go('#/pick');
    card = blank(tp ? tp.fmt : fmt, S.today());
    if (tp) card.tpl = tp.id;   // 카드에 템플릿 이름표
    if (card.fmt === 'text') { card.font = fontOf(S.pref('font', card.font)).id; const dp = S.pref('datePos', ''); if (dp === 'top' || dp === 'bottom') card.datePos = dp; const dh = S.pref('dh', ''); if (dh) card.dh = dh; }
    card.showDate = card.tpl || card.fmt !== 'text' ? S.pref('tdate:' + card.fmt, false) : S.pref('showDate:' + card.fmt, dateOn(card));   // 템플릿은 날짜 기본 끔 (앤드류 11-20). 켜면 다음에도 켜진 채
    card.ratio = S.pref('ratio', '45'); card.sg = S.pref('sg', ''); card.signTxt = S.pref('sign', '');
    if (FORMATS[card.fmt]?.rich) card.ex = pickEx || exampleText();   // 흐린 예시 글: 질문 7 · 문장 3 (디자인 포맷은 정해 둔 예시). 포맷 고르기에서 본 그 글
    pickEx = null;
    if (writeIntent?.color && card.fmt === 'text') card.bg = { ...lastColor(), seed: newSeed() };
  }
  const intent = writeIntent; writeIntent = null;
  if (!card || !FORMATS[card.fmt]) return go('#/');
  const f = { ...FORMATS[card.fmt], tools: T.toolsOf(card) }, rich = !!f.rich;   // 도구 = 틀 기본값 + 템플릿이 바꾼 것   // 장으로 쓰는 포맷(글 · 아트)
  if (f.tools.ratio === false && card.ratio && card.ratio !== '45') card.ratio = '45';   // 142차: 4:5만 쓰는 틀은 물려받은 비율(1:1 등) 대신 늘 4:5
  if (!rich && card.html == null) { card.html = renderCard(card).querySelector('.rb').innerHTML; card.html = clean(card.html); delete card.text; }
  // 146차 (11-27 앤드류): 아트 · 포스터 = 키보드 쓰기에서 내용글 · (좋은글) · 제목글 칸에 따로 써요. 카드엔 제목글만 (포스터는 잡지 제목 + 본문 자리에 내용글 첫 문장).
  // 내용글 · 좋은글은 홈에서 카드 아래 (저장 이미지엔 카드만). 장 나누기는 없어요 (카드 1장)
  // 161차 (12-03 앤드류): 아트도 3단계 쓰기 (지금은 AI 꾸미기가 있는 아트 1개로 시험: 리퀴드). 새 카드 · 단계로 쓴 카드만 (예전 카드는 예전 쓰기)
  const artS = rich && !!aiArtOf(card.fmt) && (isNew || !!card.grp);
  if (artS && !card.grp) { card.grp = 1; delete card.cap; delete card.note; }
  // 166차 (12-03 앤드류): 포스터(필름 바이브)도 3단계. 제목 = 잡지 제목(card.title ↔ 제목 칸), 내용 = 종이 본문(card.html). 예전 카드는 예전 쓰기
  const posS = !rich && !!f.tools.look && (isNew || !!card.grp);
  if (posS && !card.grp) { card.grp = 1; if (isNew) card.title = null; if (card.note) card.html = esc(card.note).replace(/\n/g, '<br>'); delete card.cap; delete card.note; }
  if (posS) card.ttl = card.title || '';
  const efS = posS && !!f.tools.efx, poS = posS && !efS;   // 178차: poS = 포스터만   // 173차 (12-04 앤드류): 이펙트 = 포스터처럼 3단계 · 2/3 사진 · 영상 · 이펙트 · 비율 · 셔플 · AI 꾸미기
  const aiM = artS || posS || (!rich && f.tools.bg === 'combo' && aiArtOf(card.fmt)?.design) ? aiArtOf(card.fmt) : null;   // 239차: 디자인도 AI 꾸미기 (aiart design: true 템플릿만, 지금은 블롭 타이포)
  const cap = isCap(card), mag = cap && !rich, artCap = cap && rich;
  if (cap && !card.cap) {   // 예전 카드: 여러 장이면 하나로 합쳐 제목글로 (내용글은 비어 있어요)
    if (rich && card.pages.length > 1) { card.pages = [card.pages.filter(h => h && h.replace(/<[^>]+>|&nbsp;|\s/g, '')).join('<br>')]; if (card.pst) card.pst = [card.pst[0]].filter(Boolean); }
    if (mag && card.note == null && card.html && !card.sample) card.note = card.html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
    card.cap = 1;
  }
  if (cap) { if (card.note == null) card.note = ''; if (mag) card.html = esc(firstLine(card.note)); }
  if (mag && isNew && card.title === 'Film Vibes' && !card.note) card.title = null;   // 새 표지: 예시 제목은 칸에 안 넣어요 (비워 두면 표지엔 예시 제목)
  if (!RATIO3.includes(card.ratio || '45') && isNew) card.ratio = '45';
  // 153차 (12-02 앤드류): 기본 글쓰기 = 3단계 (1 글쓰기 · 2 꾸미기 · 3 완료). 위 칸 · 아래 칸(키보드 높이)이 단계마다 같아요.
  // 날짜 · 장소 · 서명은 각각 켜고 끄고, 켠 것들이 한 줄로 붙어 같이 움직여요 (grp, 기본 위치 아래 왼쪽 · 기본 모두 꺼짐)
  // 158차 (12-03 앤드류): 디자인 템플릿도 같은 3단계 (1 내용만 · 2 비율 · 서식 · 컬러 · 셔플 · 3 완료). 틀은 기본과 같고 칩만 디자인에 맞게
  const dsg = !rich && !cap && f.tools.bg === 'combo';
  const CMB = f.combos || COMBOS;   // 169차: 틀만의 색 조합 (워드 스컬프처 20)
  const stp = card.fmt === 'text' && !card.tpl || dsg || artS || posS, s1t = dsg || posS;   // s1t: 1단계는 기본 글 카드 모양으로 (디자인 · 포스터)
  if (stp && !card.grp) {
    const pOn = placeOn(card), sOn = !!signOf(card);
    Object.assign(card, { grp: 1, plOn: pOn, sgOn: sOn });
    if (!id && !fmt?.startsWith('draft-')) Object.assign(card, { showDate: false, plOn: false, sgOn: false, datePos: 'bottom', dh: 'l' });
  }
  if (artS && isNew) Object.assign(card, { tOn: true, nOn: false, tfx: tfxOf(card), tmo: tmoOf(card) });   // 161차: 아트 = 카드엔 제목만 크게, 내용은 카드 아래
  if (stp && isNew) { if (!(card.place || '').trim()) card.place = S.pref('places', [])[0] || ''; if (!(card.signTxt || '').trim()) card.signTxt = S.pref('sign', ''); }
  const st = { panel: null, tab: intent?.color ? 'bg' : f.tools.look ? (efS ? 'fx' : posS ? 'bgx' : card.bg?.vd && posS ? 'vid' : 'img') : 'fmt',   // 166-2차: 영상 표지는 영상 탭부터
    hist: [clone(card)], hi: 0, timer: 0, pg: 0, sel: null, composing: false, step: stp ? (id ? 2 : 1) : 0, item: null };
  const root = document.documentElement;
  // 158차: 디자인 1단계는 기본처럼 글만 (카드 대신 기본 글 카드 모양으로 보여 주고, 쓴 글은 card.html에). 그림 · 표시는 2단계 카드에서
  const MAXC = !rich && f.tools?.max || 0;   // 160차: 글자 수 상한 (멤피스 120 · 라벨 60)
  const nsp = t => String(t || '').replace(/\s/g, '').length;
  const cutN = (t, n) => { let k = 0, i = 0; for (const ch of t) { if (!/\s/.test(ch) && ++k > n) break; i += ch.length; } return t.slice(0, i).replace(/\s+$/, ''); };
  const capH = () => { if (!MAXC) return; const d = document.createElement('div'); d.innerHTML = card.html || ''; if (nsp(d.textContent) > MAXC) card.html = esc(cutN(d.textContent, MAXC)); };
  const s1c = () => ({ ...blank('text', card.date), pages: [card.html || ''], grp: 1, ex: null });
  const vc = () => s1t && st.step === 1 ? s1c() : card;
  const objs = b => !(s1t && st.step === 1) && placeObjects(b, card.seed, card.fmt);
  // 장마다 배경 · 글 위치 (글카드). ps() = 보고 있는 장의 값(없으면 카드 값으로 채워요). 첫 장 값은 card.bg · align에도 (피드 색 · 예전 카드)
  const ps = (i = st.pg) => {
    if (!rich) return card;
    card.pst = card.pages.map((_, j) => card.pst?.[j] || { bg: clone(card.bg), align: clone(card.align || { h: 'l', v: 'm' }) });
    return card.pst[i];
  };
  const syncFirst = () => { if (rich && card.pst?.[0]) { card.bg = clone(card.pst[0].bg); card.align = clone(card.pst[0].align); } };
  const pgLab = () => rich && card.pages.length > 1 ? `${st.pg + 1}장` : null;   // 여러 장이면 몇째 장이 바뀌었는지
  // 기본 포맷(글 + 포토): 6번째 칸 = 이미지 탭 (사진 · 딤 · 노이즈 · 필터 + 영상 칸). 배경 탭은 색만
  const photoPg = () => rich && ps().bg?.id === 'photo' && !!srcOf(ps().bg);

  root.classList.add('wmode');
  // 키보드를 내린 스타일 보기(큰 카드 + 3줄)와 키보드를 올린 쓰기 보기(1줄). 모든 줄은 같은 7칸이라 세로로 맞아요 (늘어도 최대 8칸)
  // 1줄 = 탭: 스타일 키보드 · 서식 · 글꼴 · 배경 · 셔플 · 되돌리기 · 다시하기 / 쓰기: 키보드 · 이모티콘 · 새 장 · 사진 · (빈칸) · 되돌리기 · 다시하기
  // 2줄 = 고른 탭의 선택지 (서식: 크기 · 좌우 · 위아래 / 글꼴: ‹ › + 이름 / 배경: 사진 · 밝게어둡게 + 색)
  // 포토 포맷은 쓰는 중 줄에 사진 칸이 없어요 (팔레트 1칸 · 빈 장 가운데 버튼에서 골라요)
  // 8칸: 스타일 보기 = 키보드 · 비율 · 서식 · 글꼴 · 배경 · 셔플/필터 · ↶ · ↷ / 쓰기 보기 = 키보드 · 이모티콘 · 새 장 · 사진 · 빈칸 · 빈칸 · ↶ · ↷.
  // 지금 못 쓰는 칸은 숨겨요(빈칸). 되돌리기 · 다시하기만 흐리게 남아요
  // 디자인 템플릿 중 사진을 받는 틀(tools.photo 'tab', 타이프라이터 97차): 기본 글쓰기처럼 컬러 칸 오른쪽에 이미지 칸 + 셔플 (글꼴 칸 자리를 써서 8칸). 키보드 줄엔 사진 칸 없음
  const imgTab = f.tools.photo === 'tab';
  const T1 = [['kb', ''], ['ratio', 's'], ...(f.tools.look ? [] : [['fmt', 's']]), ...(imgTab ? [] : [['font', 's']]), ['bg', 's'], ...(imgTab ? [['img', 's'], ...(f.tools.look ? [['lay', 's']] : []), ['shuf', 's']] : [[f.tools.filter ? 'img' : 'shuf', 's']]), ['emo', 'w'], ['page', 'w'], ['quote', 'w'], ['ai', 'w'], ['undo', ''], ['redo', ''], ['clear', 'w']];   // 11-27 앤드류: 키보드 줄 = 키보드 · 이모티콘 · 장 나누기 · 인용 · AI · ↶ · ↷ · 삭제(01:01 앤드류: 맨 끝, 동그라미 X) (사진은 키보드 내린 배경 줄에서)   // ai = AI 글쓰기 (11-20, 모든 포맷)
  // 153차: 단계 쓰기 1줄 = 2단계 탭(비율 · 서식 · 글꼴 · 컬러 · 사진 · 영상 · ↶ · ↷) / 1단계 도구(이모티콘 · 인용 · AI · ↶ · ↷ · 모두 지우기)
  const B4 = stp;   // 178차: 이펙트도 / 177차: 포스터도 같은 틀   // 174차: 일반 · 포토 · 영상 4뎁스 꾸미기 / 175차: 디자인도 같은 틀
  const NOK = new Set(!B4 ? [] : efS ? ['loc', 'col', ...(f.bopts ? [] : ['flt'])] : posS ? ['ratio', 'fmt', 'font', 'loc', 'col', 'tfx', 'tmo', ...(f.sampleBg ? [] : ['delph']), 'emo', 'quote', ...(f.tools.video === false ? ['vpick'] : [])] : artS ? ['pick', 'vpick', 'filter'] : dsg ? [...(f.fontOn ? [] : ['font']), 'loc', 'emo', 'quote', 'tpos', 'bold', 'ink', ...(f.tools.al === false ? ['al'] : []), 'pick', 'vpick', 'flt', ...(aiM ? [] : ['aiD']), 'tfx', 'mo', ...(f.noPlay ? ['tmo'] : [])] : ['shuf', 'aiD']);   // 175차: 이 템플릿에서 못 쓰는 칸 (흐리게)
  const T1S = false && efS ? [['ratio', 's'], ['fmt', 's'], ['img', 's'], ['efx', 's'], ['shuf', 's'], ['aid', 's'], ['emo', 'w'], ['quote', 'w'], ['ai', 'w'], ['undo', ''], ['redo', ''], ['clear', 'w']]   // 173차 이펙트
    : false && posS ? [['img', 's'], ['vid', 's'], ['plo', 's'], ['shuf', 's'], ['aid', 's'], ['emo', 'w'], ['quote', 'w'], ['ai', 'w'], ['undo', ''], ['redo', ''], ['clear', 'w']]   // 177차: 포스터도 새 틀   // 166차 포스터: 사진 · 배치 · 룩 · 셔플 · AI 꾸미기
    : false ? []   // 161차 아트: 셔플 = 바로, AI 꾸미기 = 탭(고르고 만들어 보기)   // 158차 디자인: 셔플은 탭이 아니라 누를 때마다 바로
    : [['ratio', 's'], ['fmt', 's'], ['font', 's'], ['bgx', 's'], ['fx', 's'], ['loc', 's'], ['emo', 'w'], ['quote', 'w'], ['ai', 'w'], ['undo', ''], ['redo', ''], ['clear', 'w']];   // 174차 (12-04 앤드류): 일반 · 포토 · 영상 = 비율 · 서식 · 폰트 · 배경 · 효과 · 위치 · ↶ · ↷ (최대 4줄)
  const TIC = { vid: 'video', aid: 'ai', plo: 'lay', look: 'filter', bgx: 'img', fx: 'spark', loc: 'loc' }, TAB_L = { efx: '이펙트', plo: '배치', look: '룩', aid: 'AI 꾸미기', shuf: '셔플', ratio: '비율', fmt: '서식', font: '글꼴', bg: '컬러', img: '사진', vid: '영상', emo: '이모티콘', quote: '인용', ai: 'AI 글쓰기', undo: '되돌리기', redo: '다시 하기', clear: '모두 지우기' };
  if (efS && !B4) TAB_L.img = '사진 · 영상';   // 173-2차
  if (B4) Object.assign(TAB_L, { font: '폰트', bgx: '배경', fx: '효과', loc: '위치' });
  const tbHtml = L => L.map(([k, m]) => k ? `<button class="k t ${m} ${k === 'ratio' ? 'rt' : ''}" data-t="${k}"${NOK.has(k) ? ' data-no="1"' : ''} aria-label="${stp ? TAB_L[k] || k : k}">${k === 'ratio' ? '' : stp && (k === 'ai' || k === 'aid') ? '<b class="ait">AI</b>' : ic(TIC[k] || k)}</button>` : `<span class="${m}"></span>`).join('');
  app.innerHTML = `<div class="wr ${rich ? 'rich' : 'plain'}${stp ? ' stp' : ''}${dsg ? ' dsg' : ''}${dsg && f.title ? ' dsgt' : ''}${posS ? ' pos' : ''}${efS ? ' efs' : ''}">
    ${stp ? `<header class="top wzt"><button class="cb" data-a="back" aria-label="닫기">${ic('close')}</button><div class="wzn"><button class="wzp" data-a="prev">이전</button><button class="wzp w" data-a="ok">다음</button></div></header>
    <div class="wzi"><b class="l1"></b><span class="l2 stt"></span></div>`
    : `<header class="top"><button class="cb" data-a="back" aria-label="뒤로">${ic('back')}</button><div class="nm stt"></div><button class="cb w" data-a="ok" aria-label="완료">${ic('check')}</button></header>`}
    ${stp ? `<div class="wtt"><button class="whd" data-k="t"><i></i><span>제목</span></button><input class="wzti" maxlength="40" enterkeyhint="next" autocomplete="off" spellcheck="false" placeholder="${dsg && !f.title ? '이 템플릿은 제목 없이 내용만 써요' : '제목 · 카드에 크게 들어가요'}"${dsg && !f.title ? ' readonly tabindex="-1"' : ''}></div>` : ''}
    <div class="area">${stp ? `<button class="whd wnh" data-k="n"><i></i><span>내용</span></button>` : ''}<section class="stage"></section>${stp ? `<div class="wza"><div class="wzrows"></div>
      <div class="wzbot"><label class="wzal"><span>추가 입력</span><input class="wzin" maxlength="80" enterkeyhint="go" autocomplete="off" spellcheck="false"></label><button class="okp wzgo" data-w="go">만들기</button></div><div class="wzab"></div></div>` : ''}</div>
    ${stp ? `<div class="wzc"><button class="wck" data-c="d"><i></i><span></span></button><button class="wck" data-c="p"><i></i><span></span></button><button class="wck" data-c="s"><i></i><span></span></button>
      <label class="wce"><i></i><input autocomplete="off" enterkeyhint="done" spellcheck="false"><button class="wcx" type="button" aria-label="완료">${ic('check')}</button></label></div>` : ''}
    ${stp ? '<div class="wzb">' : ''}
    <div class="tb g6">${tbHtml(stp ? T1S : T1)}</div>
    <div class="st2 g6"></div>
    ${stp ? '<div class="wzsb"></div><div class="wz3"></div></div>' : ''}
    ${stp ? `<div class="wzk"><div class="wkh">${ic('kb')}<span>눌러서 쓰기</span></div></div><div class="wzs"><button data-a="save">${ic('save')}저장</button><button data-a="share">${ic('send')}공유</button><button class="fin" data-a="fin">완료</button></div>` : ''}
    <div class="st3 g6">
      <button class="wide w5 inf" aria-label="날짜 · 장소 · 서명"><span></span></button><button class="k dpc" aria-label="날짜 줄 자리"></button><button class="k sgc" aria-label="서명 자리"></button><button class="k svb" aria-label="이미지 저장">${ic('save')}</button>
    </div>
    <div class="ipn">
      <div class="g6"><button class="wide w8 dt" aria-label="날짜">${ic('date')}<span></span></button></div>
      <div class="g6"><label class="wide w8 pl">${ic('pin')}<input class="pi" maxlength="20" placeholder="장소" aria-label="장소" enterkeyhint="next"></label></div>
      <div class="g6"><label class="wide w8 sl">${ic('pen')}<input class="si" maxlength="24" placeholder="서명" aria-label="서명" enterkeyhint="done"></label></div>
      <div class="g6"><button class="wide w8 ok" aria-label="닫기">닫기</button></div>
    </div>
    <div class="aip">
      <div class="g6"><label class="wide w8 al">${ic('ai')}<input class="ai" maxlength="80" placeholder="키워드 · 주제" aria-label="키워드 · 주제" enterkeyhint="go"></label></div>
      <div class="g6"><button class="wide w2 len" data-l="t" aria-label="제목 문장">제목 문장</button><button class="wide w2 len" data-l="2" aria-label="2줄 문장">2줄 문장</button><button class="wide w2 len" data-l="5" aria-label="5줄 문장">5줄 문장</button><button class="wide w2 go" aria-label="만들기">만들기</button></div>
      <div class="g6"><button class="wide w8 ok" aria-label="닫기">닫기</button></div>
    </div>
    <div class="recent"></div>
    <div class="panel"></div></div>`;
  const wr = $('.wr'), stage = $('.stage'), panel = $('.panel');
  let capx = null;
  const cf = k => capx && $(`[data-c="${k}"]`, capx);
  if (cap) {
    wr.classList.add('wcap');
    capx = document.createElement('div'); capx.className = 'capx';
    const ce = pt => `contenteditable="${pt ? 'plaintext-only' : 'true'}" spellcheck="false" autocapitalize="off"`;
    capx.innerHTML = `<p class="clb">내용글</p><div class="body cx cn" data-c="note" ${ce(1)} data-ph="오늘 있었던 일을 자유롭게"></div>
      <div class="cq" hidden><p class="clb">좋은글</p><div class="cqb"><div class="body cx" data-c="qt" ${ce(1)} data-ph="마음에 남은 문장"></div><div class="body cx cs" data-c="qs" ${ce(1)} data-ph="출처 · 책, 사람"></div></div></div>
      <p class="clb">제목글</p><div class="body cx ct" data-c="title" ${ce(mag)} data-ph="카드에 들어가요 · 키워드나 한두 줄"></div>`;
    // 좋은글을 비워 두고 다른 칸으로 가면 좋은글 칸을 닫아요
    capx.addEventListener('focusout', () => setTimeout(() => {
      const a = document.activeElement?.dataset?.c;
      if (card.quote && a !== 'qt' && a !== 'qs' && !card.quote.t?.trim() && !card.quote.src?.trim()) { delete card.quote; push(); paintCap(); }
    }, 0));
  }

  /* 키보드: shell.js trackKeyboard와 같은 계산. 키보드 높이는 기억해 두고 패널도 같은 높이로 열어요 */
  const vv = window.visualViewport;
  let raf = 0, kbh = S.pref('kbh', 0), wasOpen = false;
  if (kbh < 240) kbh = 0;   // 157-1: 반쯤 올라온 순간을 잰 작은 값(예: 194)은 버려요
  let measured = !!kbh;
  if (!kbh) kbh = Math.round(innerHeight * .42);
  root.style.setProperty('--kbh', kbh + 'px');
  // 156차 (앤드류: 쓰기 아래 빈 곳): 아이폰 홈 화면 앱은 화면 바닥을 실제보다 짧게 잡을 때가 있어요 → 모자란 만큼(--sgap) 쓰기 화면을 화면 끝까지 늘려요
  let sgap = -1;
  const gapFit = () => { const g = STANDALONE && innerHeight > innerWidth ? Math.max(0, Math.min(100, Math.round(screen.height - innerHeight))) : 0; if (g === sgap) return false; sgap = g; root.style.setProperty('--sgap', g + 'px'); return true; };
  gapFit();
  const kb = () => {
    raf = 0; if (!vv) return;
    if (gapFit()) sizeCard();
    // 11-27: 열림 판단은 밀린 만큼(offsetTop)을 빼지 않은 높이로도 봐요. 글이 한꺼번에 바뀌면 아이폰이 커서 쪽으로 화면을 밀어 올려서
    // (offsetTop↑) 키보드가 내려간 것처럼 읽히던 문제 (인용 · 모두 지우기 · ↶ · ↷ 뒤 1차 화면으로 가던 것)
    const h = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)), open = h > 80 || innerHeight - vv.height > 80;
    root.style.setProperty('--vvh', Math.round(vv.height) + 'px'); root.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px');
    root.classList.toggle('kb-open', open);
    if (open && h > 240 && Math.abs(h - kbh) > 4) {
      kbh = h; S.setPref('kbh', h); root.style.setProperty('--kbh', h + 'px');
      if (!measured) sizeCard();   // 이 휴대폰에서 처음 잰 키보드: 카드 크기를 한 번만 다시 맞춰요
      measured = true;
    }
    if (open && st.waitKb) endWait();
    // 아이폰 키보드의 내림 단추로 내려도 스타일 보기로 (글 칸에 커서만 남아 있지 않게)
    if (!stp && wasOpen && !open && !st.panel && !st.waitKb && (st.hold || document.activeElement?.matches?.('.wr .body'))) {
      // 0.3초 뒤 다시 재서 그래도 내려가 있을 때만 · 도구 줄을 누른 직후(0.8초)는 쉬어요
      clearTimeout(st.kbT);
      const check = () => {
        if (gone || st.panel || st.waitKb || root.classList.contains('kb-open')) return;
        if (Date.now() - (st.toolAt || 0) < 800) return;   // 도구를 누른 뒤 내려간 키보드는 사용자가 내린 게 아니에요 → 키보드 쓰기 그대로
        if (Math.round(innerHeight - vv.height) > 80) return;
        st.hold = false;   // 아이폰 키보드의 내림 · ✓ = 글 완료 → 쓰기메인
        if (document.activeElement?.matches?.('.wr .body')) document.activeElement.blur();
        mode();
      };
      st.kbT = setTimeout(check, 300);
    }
    if (wasOpen && !open && !st.panel && infOpen() && !document.activeElement?.matches?.('.ipn input')) closeInf();   // 키보드 위 ✓로 내려도 날짜 · 장소 · 서명 화면을 닫아요
    wasOpen = open;
    if (!open && (scrollY || vv.offsetTop)) scrollTo(0, 0);   // 아이폰이 키보드를 내린 뒤 화면을 밀어 둔 채로 두지 않게
    applySize(); keepCaret();
  };
  const soonKb = () => { if (!raf) raf = requestAnimationFrame(kb); };
  let gone = false;   // 쓰기 화면을 떠난 뒤에는 늦게 온 키보드 재기가 피드 스크롤을 맨 위로 돌리지 않게
  const remeasure = () => [250, 600, 1200].forEach(ms => setTimeout(() => gone || kb(), ms));
  vv?.addEventListener('resize', soonKb); vv?.addEventListener('scroll', soonKb);
  addEventListener('focusout', remeasure);
  let lastW = innerWidth;
  const onResize = () => { if (innerWidth !== lastW) { lastW = innerWidth; sizeCard(); } soonKb(); };   // 돌렸을 때만 다시 재요
  addEventListener('resize', onResize);
  cleanup = () => {
    gone = true; cancelAnimationFrame(raf);
    vv?.removeEventListener('resize', soonKb); vv?.removeEventListener('scroll', soonKb);
    removeEventListener('focusout', remeasure); removeEventListener('resize', onResize);
    clearTimeout(st.timer); clearTimeout(st.waitT); clearTimeout(st.popT); V.stop();
    root.classList.remove('wmode', 'kb-open', 'pan');
  };

  /* 카드 크기는 하나: 쓰는 동안에도 화면 폭(양옆 16)을 그대로 써요. 키보드에 가려지는 아래쪽은 커서를 따라 화면이 움직여요 */
  const sizes = { w: 0, v: 0 };
  function sizeCard() {
    // 쓰기 보기 = 화면 폭(양옆 16). 스타일 보기 = 카드 한 장(4:5)이 다 보이는 크기 (작은 폰에서는 조금 좁아져요)
    const area = $('.area'), deco = stp && st.step !== 1, styleView = deco || !wr.classList.contains('typ') && !wr.classList.contains('inf') && !root.classList.contains('kb-open');
    sizes.w = Math.floor(Math.max(160, wr.clientWidth - 32));
    if (deco && area.clientHeight) { sizes.v = Math.max(120, Math.min(wr.clientWidth - 56, Math.floor((area.clientHeight - 24) / arOf(card)))); return applySize(true); }   // 155-1: 2/3 · 3/3 = 카드 박스 안쪽 여백(12)까지 빼고 박스 안에 다 들어가게
    if (styleView && area.clientHeight) sizes.v = Math.min(sizes.w, Math.floor((area.clientHeight - 20) / arOf(card)));
    else if (!sizes.v) sizes.v = sizes.w;
    applySize(true);
  }
  function applySize(force) {
    const writing = !(stp && st.step !== 1) && (wr.classList.contains('typ') || wr.classList.contains('inf') || root.classList.contains('kb-open') || root.classList.contains('pan'));   // 155-1: 꾸미기 · 완료는 키보드 상태와 상관없이 카드 보기
    let cw = writing ? sizes.w : sizes.v;
    if (cap && wr.classList.contains('typ') && !wr.classList.contains('inf')) cw = 92;   // 키보드 쓰기: 왼쪽 작은 카드 (149차)
    if (wr.classList.contains('inf')) { const ah = $('.area').clientHeight; if (ah > 40) cw = Math.max(80, Math.min(sizes.w, Math.floor((ah - 12) / arOf(card)))); }   // 날짜 · 장소 · 서명 화면: 카드 한 장이 다 보이게 줄여요
    if (!force && wr.style.getPropertyValue('--cw') === cw + 'px') return;
    wr.style.setProperty('--cw', cw + 'px'); wr.style.setProperty('--ar', arOf(card));
    if (el) { fitCard(el, vc()); scrollToPage(st.pg, false); requestAnimationFrame(keepCaret); }
  }

  // 기록: 셔플·배경·정렬은 바로, 글은 잠깐 멈췄을 때 한 칸씩
  const persist = () => { if (isNew) S.saveDraft(did, card); };
  const push = () => { clearTimeout(st.timer); st.timer = 0; st.hist = st.hist.slice(0, st.hi + 1); st.hist.push(clone(card)); if (st.hist.length > 80) st.hist.shift(); st.hi = st.hist.length - 1; tools(); persist(); };
  const flush = () => { if (st.timer) push(); };   // 쓰던 글을 먼저 기록해 두고 바꿔요 (되돌리면 바로 앞 모습으로)
  const pushLater = () => { clearTimeout(st.timer); st.timer = setTimeout(push, 700); persist(); tools(); };
  const hasText = () => cardText(card).trim().length > 0 || (stp && !!(card.ttl || '').trim()) || (rich && card.pages.some(h => h.includes('class="stk"'))) || (cap && !!((card.note || '').trim() || card.quote?.t?.trim()));   // 이모티콘만 있어도 쓴 거예요
  // 위 가운데: 지금 장 / 저장될 장 수 · 글자 수. 긴 장은 점선마다 한 장으로 세요(저장할 때 그렇게 나뉘어요)
  function count() {
    if (stp) return paintInfo();
    const n = `${(cardText(card) + (cap ? card.note || '' : '')).replace(/\s/g, '').length}자`, nm = $('.wr .stt');
    if (st.popT || !nm) return;   // 알림이 떠 있는 동안은 그대로
    if (!hasText()) return (nm.textContent = card.ex?.by || '');   // 예시가 문장이면 위 가운데에 작가 이름
    if (!rich || !el || cap) return (nm.textContent = n);
    const box = stage.getBoundingClientRect(), mid = box.top + Math.min(box.height, el.getBoundingClientRect().height) / 2;
    let total = 0, at = 0;
    $$('.pg', el).forEach((pg, i) => {
      const parts = pg.querySelectorAll('.brk').length + 1;
      if (i === st.pg) { const r = pg.getBoundingClientRect(); at = total + Math.max(0, Math.min(parts - 1, Math.floor((mid - r.top) / (r.height / parts)))); }
      total += parts;
    });
    nm.textContent = total > 1 ? `${at + 1} / ${total}장 · ${n}` : n;
  }
  stage.addEventListener('scroll', () => count(), { passive: true });

  /* 아래 줄: 날짜 · 장소 · 서명 글자(4칸, 누르면 키보드 화면에서 셋을 같이 입력) · 날짜 줄 자리(상좌 → … → 하우 → 꺼짐) · 서명 자리(좌 → 중 → 우 → 꺼짐) · 이미지 저장(2칸).
     키보드 화면은 입력만: 날짜(누르면 달력) · 장소 · 서명. 자리는 카드 전체가 보이는 쓰기 화면에서 정해요 */
  const ipn = $('.ipn'), infb = $('.st3 .inf'), dpc = $('.st3 .dpc'), sgc = $('.st3 .sgc'), dtb = $('.ipn .dt'), pi = $('.ipn .pi'), si = $('.ipn .si'), recent = $('.recent');
  const DPS = [['top', 'l', '상좌'], ['top', 'c', '상중'], ['top', 'r', '상우'], ['bottom', 'l', '하좌'], ['bottom', 'c', '하중'], ['bottom', 'r', '하우']];
  const SGN = { l: '서명 · 왼쪽', c: '서명 · 가운데', r: '서명 · 오른쪽' };
  function paintMeta() {
    const dOn = dateOn(card), sg = signOf(card);
    const parts = [dOn ? dateChip(card.date) : '', placeOn(card) ? card.place.trim() : '', sg ? card.signTxt.trim() : ''].filter(Boolean);   // 켜 둔 것만 카드에 보이는 그대로
    $('span', infb).textContent = parts.join(' · ') || '날짜 · 장소 · 서명'; infb.classList.toggle('mo', !parts.length);
    $('span', dtb).textContent = dateChip(card.date);
    if (document.activeElement !== pi) pi.value = card.place || '';
    if (document.activeElement !== si) si.value = card.signTxt || '';
    dpc.innerHTML = ic(dOn ? 'p' + infoPos(card)[0] + (card.dh || 'l') : 'poff'); dpc.classList.toggle('hid', !f.tools.dp);
    sgc.innerHTML = ic(sg ? { l: 'sl', c: 'sc', r: 'sr' }[sg] : 'soff');
    if (stp) { paintChk(); paintInfo(); }
  }
  const infOpen = () => wr.classList.contains('inf') && !wr.classList.contains('aiw');
  const aiOpen = () => wr.classList.contains('aiw');
  function openInf() { st.hold = false; if (st.panel) closePanel(false); wr.classList.add('inf'); paintMeta(); applySize(true); }
  function closeInf() {
    if (!infOpen()) return;
    if (st.panel === 'date') closePanel(false);
    wr.classList.remove('inf', 'ki'); document.activeElement?.blur?.(); flush(); paintMeta(); applySize(true);
    setTimeout(() => { if (!document.activeElement?.matches?.('input, .body')) { scrollTo(0, 0); kb(); } }, 300);
  }
  // 날짜 · 장소 · 서명 칸: 키보드 화면을 열고 장소에 커서 (아이폰은 누르는 순간에 커서를 넣어야 키보드가 올라와요)
  infb.addEventListener('pointerdown', e => { e.preventDefault(); openInf(); pi.focus({ preventScroll: true }); });
  $$('button', ipn).forEach(b => b.addEventListener('pointerdown', e => e.preventDefault()));
  $('.ok', ipn).onclick = closeInf;
  // 날짜: 키보드 자리에 우리 달력 판 (세 줄은 위에 그대로). 고르면 다시 장소로
  dtb.onclick = () => { st.hold = false; flush(); if (st.panel === 'date') return closePanel(false); document.activeElement?.blur?.(); st.calM = card.date.slice(0, 7); openPanel('date'); };
  // 날짜 줄 자리: 상좌 → 상중 → 상우 → 하좌 → 하중 → 하우 → 꺼짐 (꺼도 날짜 · 장소 값은 그대로)
  dpc.addEventListener('pointerdown', e => e.preventDefault());
  dpc.onclick = () => {
    flush();
    const i = dateOn(card) ? DPS.findIndex(([v, h]) => v === infoPos(card) && h === (card.dh || 'l')) : -1, n = DPS[i + 1];
    if (n) { card.showDate = true; card.datePos = n[0]; card.dh = n[1]; pop(n[2], null, '날짜 줄'); } else { card.showDate = false; pop('꺼짐', null, '날짜 줄'); }
    paintMeta(); push(); draw();
  };
  // 서명 자리: 좌 → 중 → 우 → 꺼짐. 적어 둔 서명이 없으면 키보드 화면의 서명 줄로
  sgc.addEventListener('pointerdown', e => {
    e.preventDefault(); flush();
    const txt = (card.signTxt || S.pref('sign', '')).trim();
    if (!txt) { openInf(); return si.focus({ preventScroll: true }); }
    card.signTxt = txt; card.sg = { '': 'l', l: 'c', c: 'r', r: '' }[card.sg || ''] ?? '';
    paintMeta(); push(); draw(); pop(card.sg ? SGN[card.sg] : '서명 꺼짐');
  });
  // 장소: 쓰는 대로 카드에. 키보드 위에 최근 장소
  function paintRecent() {
    const q = pi.value.trim(), all = S.pref('places', []);
    const list = all.filter(x => x !== q && (!q || x.includes(q))).slice(0, 10);
    recent.innerHTML = list.map(x => `<button class="chip2">${esc(x)}</button>`).join('');
    recent.classList.toggle('none', !list.length || document.activeElement !== pi);
    $$('button', recent).forEach((b, i) => {
      b.addEventListener('pointerdown', e => e.preventDefault());
      b.onclick = () => { pi.value = list[i]; card.place = list[i]; card.placeOff = false; paintMeta(); draw(); push(); si.focus({ preventScroll: true }); };
    });
  }
  pi.addEventListener('input', () => { card.place = pi.value; card.placeOff = false; if (pi.value.trim() && !dateOn(card)) card.showDate = true; paintMeta(); paintRecent(); draw(); pushLater(); });
  si.addEventListener('input', () => {
    const v = si.value.trim(); card.signTxt = v;
    if (v && !card.sg) card.sg = S.pref('sgLast', 'r');   // 서명을 적으면 켜져요 (마지막에 둔 자리, 처음엔 오른쪽)
    paintMeta(); draw(); pushLater();
  });
  pi.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); si.focus({ preventScroll: true }); } });
  si.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); closeInf(); } });
  [pi, si].forEach(x => {
    x.addEventListener('focus', () => { if (!infOpen()) openInf(); if (st.panel) closePanel(false); wr.classList.add('ki'); paintRecent(); applySize(true); });
    x.addEventListener('blur', () => { setTimeout(() => { if (!document.activeElement?.matches?.('.ipn input')) { wr.classList.remove('ki'); paintRecent(); } }, 0); if (x === si && si.value.trim()) S.setPref('sign', si.value.trim()); flush(); });
  });
  // 글을 누르면 판을 닫고 쓰기로
  stage.addEventListener('pointerdown', () => { if (aiOpen()) { if (!st.aiBusy) closeAi(); } else if (infOpen()) closeInf(); }, true);

  /* AI 글쓰기 (11-20): 키워드 · 주제 + 제목 문장/2줄 문장/5줄 문장(11-27) → 만들기. 쓴 글이 있으면 그 뒤에 붙이고, 다시 만들기는 방금 넣은 글만 바꿔요.
     날짜 · 장소 · 서명 화면과 같은 자리(키보드 위 입력 줄). 글은 서버(ai-write)가 만들어요 (키는 서버에만) */
  const aip = $('.aip'), ain = $('.aip .ai'), aigo = $('.aip .go');
  st.aiLen = ({ s: '2', l: '5' })[S.pref('aiLen', '2')] || S.pref('aiLen', '2');   // 11-27: 짧게/길게 → 제목 · 2줄 · 5줄 문장 (예전 값은 2줄 · 5줄로)
  const aiCur = () => cap ? (st.aiLen === 't' ? fieldVal('title') : card.note || '') : rich ? (card.pages[st.pg] || '') : (card.html || '');
  function paintAi() {
    $$('.len', aip).forEach(b => b.classList.toggle('sel', b.dataset.l === st.aiLen));
    const again = st.ai && st.ai.at === aiCur() && st.ai.topic === ain.value.trim();
    aigo.textContent = st.aiBusy ? '만드는 중' : again ? '다시' : '만들기';   // 11-27: 칸이 좁아져서(길이 버튼 3개) '다시'
    aigo.classList.toggle('busy', !!st.aiBusy); aigo.classList.toggle('mo', !ain.value.trim() && !st.aiBusy);
  }
  function openAi() {
    if (st.panel) closePanel(false); if (infOpen()) closeInf();
    flush(); wr.classList.add('inf', 'aiw'); paintAi(); applySize(true); tools();
    ain.focus({ preventScroll: true });
  }
  function closeAi() {
    if (!aiOpen()) return;
    wr.classList.toggle('aiw', false); wr.classList.toggle('inf', false); wr.classList.toggle('ki', false);
    document.activeElement?.blur?.(); applySize(true); tools();
    if (st.hold) { caretEnd(st.pg); mode(); return; }   // 키보드 쓰기에서 연 AI → 닫으면 키보드 쓰기로 (11-27)
    setTimeout(() => { if (!document.activeElement?.matches?.('input, .body')) { scrollTo(0, 0); kb(); } }, 300);
  }
  const aiLang = () => { const l = (navigator.language || 'ko').slice(0, 2); return ['ko', 'en', 'ja', 'es', 'fr'].includes(l) ? l : 'en'; };
  async function aiMake() {
    const topic = ain.value.trim();
    if (st.aiBusy) return;
    if (!topic) { shake(aigo); return ain.focus({ preventScroll: true }); }
    const C = window.APP_CONFIG || {};
    if (!C.SUPABASE_URL || !navigator.onLine) return pop('인터넷에 연결해 주세요');
    flush(); if (rich) ps();
    const cur = aiCur(), again = st.ai && st.ai.at === cur;
    const base = again ? st.ai.base : cur;   // 다시 만들기: 방금 넣은 글을 빼고 그 앞 글에 붙여요
    st.aiBusy = true; paintAi();
    let j = null;
    try {
      const r = await fetch(`${C.SUPABASE_URL}/functions/v1/ai-write`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: C.SUPABASE_ANON_KEY, authorization: `Bearer ${C.SUPABASE_ANON_KEY}` }, body: JSON.stringify({ topic, len: st.aiLen, lang: aiLang(), date: card.date, design: !rich }) });
      j = await r.json().catch(() => null);
      if (!r.ok || !j?.text) j = { error: j?.error || 'upstream' };
    } catch { j = { error: 'net' }; }
    st.aiBusy = false;
    if (!wr.isConnected) return;
    if (j.error) { paintAi(); return pop(j.error === 'busy' ? '잠시 뒤 다시 해 주세요' : j.error === 'net' ? '인터넷에 연결해 주세요' : '지금은 못 만들어요'); }
    if (cap) {   // 146차: 제목 문장 → 제목글(바꿔 넣기), 2줄 · 5줄 → 내용글 뒤에
      const t = st.aiLen === 't', txt = String(j.text).trim();
      const nv = t ? (mag ? txt.replace(/\s+/g, ' ') : esc(txt).replace(/\n/g, '<br>')) : (base.trim() ? base.replace(/\s+$/, '') + '\n\n' : '') + txt;
      if (!t) { card.note = nv; if (mag) card.html = esc(firstLine(nv)); } else if (mag) card.title = nv; else card.pages[0] = nv;
      st.ai = { base, at: nv, topic };
    } else {
    const add = rich ? esc(j.text).replace(/\n/g, '<br>') : esc(j.text);
    const plain = base.replace(/<br\s*\/?>/g, '').replace(/<[^>]+>/g, '').trim();
    const next = !plain ? add : rich ? `${base}<br><br>${add}` : `${base.replace(/(\s|&nbsp;)+$/, '')} ${add}`;
    if (rich) card.pages[st.pg] = next; else { card.html = next; capH(); }
    st.ai = { base, at: card.html ?? next, topic };
    }
    S.setPref('aiLen', st.aiLen);
    push(); draw(); paintCap(true); count(); tools(); paintAi(); applySize(true);
    pop(({ t: '제목 문장', 5: '5줄 문장' })[st.aiLen] || '2줄 문장', null, 'AI 글쓰기');
  }
  // 146차 (11-27 앤드류): AI 시트 — 내용글 [없음/1~5줄] · 제목글 [없음/키워드/1줄/2줄] (기본 · 디자인 = 글 [1~5줄]) + 감성 · 주제 칩 + 추가 입력.
  // 결과는 시트 안에서 바로 고치기 · 다시 · 넣기. 넣은 뒤 ✨ = 다시 생성(같은 설정, 시트 없이 바꿔 넣기, ↶로 되돌림) / 설정하기(마지막 선택으로 시트)
  const AI_MOOD = ['잔잔한', '설레는', '쓸쓸한', '따뜻한', '다짐', '감사', '위로', '유쾌한'];
  const AI_TOPIC = ['날씨', '산책', '카페', '일', '사람', '여행', '음식', '밤'];   // 149차: 4×2 격자
  const aiKey = cap ? 'aiSet' : dsg ? 'aiSetD' : posS ? 'aiSetP' : stp ? 'aiSetS' : 'aiSet1';
  const aiSet = Object.assign({ b: dsg || posS ? 2 : 3, h: posS ? 'kw' : cap || (stp && !dsg) ? '1' : '', m: '', t: '', x: '' }, S.pref(aiKey, {}));
  if (!cap && (!stp || dsg)) { aiSet.h = ''; if (!aiSet.b) aiSet.b = dsg ? 2 : 3; }   // 158차: 디자인은 제목 없이 내용만 (기본 2줄)
  // 158차 (12-03 앤드류): 디자인 · 아트 · 포스터 AI = 템플릿의 관련 검색어 · 태그 중심. 낱말 칩은 처음 4개가 켜져 있고, 끄고 켠 건 템플릿마다 기억해요
  const tplM = T.tplOfCard(card), tplW = (tplM?.words || []).slice(0, 6);
  const aiWK = 'aiW:' + (tplM?.id || card.fmt);
  const aiW = () => { const on = S.pref(aiWK, null); return Array.isArray(on) ? tplW.filter(w => on.includes(w)) : tplW.slice(0, 4); };
  const aiWT = w => { const cur = aiW(); S.setPref(aiWK, cur.includes(w) ? cur.filter(x => x !== w) : [...cur, w]); };
  const aiTpl = () => tplM && card.fmt !== 'text' ? { name: tplM.name || '', kind: tplM.kind || '', desc: (Array.isArray(tplM.desc) ? tplM.desc.join(' ') : tplM.desc || '').slice(0, 200), tags: (tplM.tags || []).slice(0, 6), words: aiW() } : null;
  const aiSum = () => [aiSet.b ? `${cap ? '내용글' : stp ? '내용' : '글'} ${aiSet.b}줄` : '', aiSet.h ? `${stp ? '제목' : '제목글'} ${aiSet.h === 'kw' ? '키워드' : aiSet.h + '줄'}` : '', aiSet.m, aiSet.t].filter(Boolean).join(' · ');
  async function aiCall(prev) {
    const C = window.APP_CONFIG || {};
    if (!C.SUPABASE_URL || !navigator.onLine) return { error: 'net' };
    const src = cap && !aiSet.b && aiSet.h ? (card.note || '').trim() : stp && !aiSet.b && aiSet.h ? cardText(card).trim() : '';   // 제목글만: 이미 쓴 내용글에서 줄여요
    try {
      const r = await fetch(`${C.SUPABASE_URL}/functions/v1/ai-write`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: C.SUPABASE_ANON_KEY, authorization: `Bearer ${C.SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ v: 2, body: aiSet.b, head: aiSet.h, mood: aiSet.m, topic: aiSet.t, extra: aiSet.x, src, prev, lang: aiLang(), date: card.date, tpl: aiTpl() }) });
      const j = await r.json().catch(() => null);
      return r.ok && j && (j.body || j.head) ? { body: j.body || '', head: j.head || '' } : { error: j?.error || 'upstream' };
    } catch { return { error: 'net' }; }
  }
  const aiErr = e => e === 'busy' ? '잠시 뒤 다시 해 주세요' : e === 'net' ? '인터넷에 연결해 주세요' : '지금은 못 만들어요';
  const aiPrev = res => [res?.body, res?.head].filter(Boolean).join(' / ');
  function aiPut(res) {   // 아트 · 포스터: 칸 글을 바꿔 넣어요. 기본 · 디자인: 먼저 쓴 글 뒤에 (다시 생성은 방금 넣은 것만 바꿔요)
    flush();
    if (cap) {
      if (res.body) { card.note = res.body; if (mag) card.html = esc(firstLine(res.body)); }
      if (res.head) { if (mag) card.title = res.head.replace(/\n+/g, ' '); else card.pages[0] = esc(res.head).replace(/\n/g, '<br>'); }
    } else {
      const cur = rich ? card.pages[st.pg] || '' : card.html || '';
      const base = st.aiLast && st.aiLast.at === cur ? st.aiLast.base : cur, add = rich ? esc(res.body).replace(/\n/g, '<br>') : esc(res.body);   // 153차: 줄은 줄대로
      const plain = base.replace(/<br\s*\/?>/g, '').replace(/<[^>]+>|&nbsp;/g, '').trim();
      const next = !plain ? add : rich ? `${base}<br><br>${add}` : `${base.replace(/(\s|&nbsp;)+$/, '')} ${add}`;
      if (rich) card.pages[st.pg] = next; else { card.html = next; capH(); }
      st.aiLast = { ...(st.aiLast || {}), base, at: rich ? next : card.html };
    }
    { const pv = st.aiLast?.prev || []; st.aiLast = { ...(st.aiLast || {}), res, prev: pv[pv.length - 1] === aiPrev(res) ? pv : [...pv, aiPrev(res)].slice(-3) }; }
    push(); if (cap) { draw(); paintCap(true); } else if (typingNow() || st.hold) setBodies(card); else draw();
    count(); tools(); applySize(true);
  }
  const backToKb = () => { st.hold = true; caretEnd(st.pg); mode(); };   // 누른 그 순간에 칸을 잡아야 아이폰 키보드가 다시 올라와요
  function aiSheet(waited) {
    flush(); st.hold = true; document.activeElement?.blur?.();   // 149차 (앤드류): 키보드를 먼저 내려요 (시트를 가리지 않게)
    // 152차 (앤드류: 시트 아래 빈 공간): 키보드가 다 내려간 뒤에 열어요 (내려가는 중에 열면 아이폰이 짧게 잡은 바닥에 붙어요)
    const vv = window.visualViewport;
    if (!waited && vv && innerHeight - vv.height > 80) { const t0 = performance.now(); const w = () => { if (innerHeight - vv.height <= 80 || performance.now() - t0 > 900) setTimeout(() => aiSheet(true), 120); else requestAnimationFrame(w); }; return requestAnimationFrame(w); }
    let res = null, busy = false, prev = [...(st.aiLast?.prev || [])];
    const sh = panelSheet(`<div class="grab"></div><p class="sh">AI 글쓰기</p><div class="aib"></div>`, 'ais');
    const box = $('.aib', sh.el);
    sh.bg.addEventListener('click', e => { if (e.target === sh.bg) backToKb(); });
    const chips = (k, opts) => `<div class="ach" data-k="${k}" style="--n:${opts.length > 6 ? 4 : opts.length}">${opts.map(([v, l]) => `<button class="chp${String(aiSet[k]) === String(v) ? ' sel' : ''}" data-v="${esc(String(v))}">${esc(l)}</button>`).join('')}</div>`;
    function paint() {
      if (res) {
        box.innerHTML = `<p class="asum">${esc(aiSum())}</p>
          ${res.body ? `<p class="aq">${cap ? '내용글' : '글'}</p><div class="abox" data-r="body" contenteditable="plaintext-only" spellcheck="false">${esc(res.body)}</div>` : ''}
          ${res.head ? `<p class="aq">제목글</p><div class="abox" data-r="head" contenteditable="plaintext-only" spellcheck="false">${esc(res.head)}</div>` : ''}
          <p class="ahint">글을 눌러 바로 고칠 수 있어요</p>
          <div class="aibt"><button class="okp sec${busy ? ' wk' : ''}" data-a="again">${busy ? '만드는 중' : '다시'}</button><button class="okp" data-a="put">넣기</button></div>`;
        return;
      }
      const nums = n0 => Array.from({ length: 6 - n0 }, (_, i) => [i + n0, i + n0 ? `${i + n0}줄` : '없음']);
      box.innerHTML = (cap ? `<p class="aq">내용글</p>${chips('b', nums(0))}<p class="aq">제목글</p>${chips('h', [['', '없음'], ['kw', '키워드'], ['1', '1줄'], ['2', '2줄']])}`
        : `<p class="aq">글</p>${chips('b', nums(1))}`)
        + (tplW.length ? `<p class="aq">${esc(tplM?.name || '템플릿')} 낱말</p><div class="ach" data-k="tw" style="--n:3">${tplW.map(w => `<button class="chp${aiW().includes(w) ? ' sel' : ''}" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : '')   // 158차
        + `<p class="aq">감성</p>${chips('m', AI_MOOD.map(x => [x, x]))}<p class="aq">주제</p>${chips('t', AI_TOPIC.map(x => [x, x]))}
          <p class="aq">추가 입력</p><label class="inp aix"><input maxlength="80" enterkeyhint="done" autocomplete="off" value="${esc(aiSet.x)}"></label>
          <button class="okp${busy ? ' wk' : ''}" data-a="go"${!aiSet.b && !aiSet.h ? ' disabled' : ''}>${busy ? '만드는 중' : '만들기'}</button>`;
      const inp = $('.aix input', box);
      inp.oninput = () => { aiSet.x = inp.value; };
      inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); inp.blur(); } };
    }
    async function make() {
      if (busy) return;
      busy = true; paint();
      S.setPref(aiKey, { b: aiSet.b, h: aiSet.h, m: aiSet.m, t: aiSet.t, x: aiSet.x });
      const r = await aiCall(prev);
      busy = false;
      if (!sh.bg.isConnected) return;
      if (r.error) { paint(); return pop(aiErr(r.error)); }
      res = r; prev = [...prev, aiPrev(r)].slice(-3); paint();
    }
    box.addEventListener('click', e => {
      const c = e.target.closest('.chp');
      if (c) {
        const k = c.closest('.ach').dataset.k, v = c.dataset.v;
        if (k === 'tw') { aiWT(v); return paint(); }
        if (k === 'b') aiSet.b = +v; else if (k === 'h') aiSet.h = v; else aiSet[k] = aiSet[k] === v ? '' : v;   // 감성 · 주제는 다시 누르면 빼요
        return paint();
      }
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'go' || a === 'again') return make();
      if (a === 'put') {
        $$('.abox', box).forEach(b => { res[b.dataset.r] = b.innerText.replace(/​/g, '').trim(); });
        if (!res.body && !res.head) return;
        st.aiLast = { ...(st.aiLast || {}), prev };
        backToKb(); sh.close(); aiPut(res); pop('넣었어요', null, 'AI 글쓰기');
      }
    });
    paint();
  }
  async function aiAgain() {   // 다시 생성: 같은 설정 · 시트 없이 · 앞선 결과와 다르게
    if (st.aiBusy) return;
    st.aiBusy = true; const nm = $('.wr .stt'); clearTimeout(st.popT); st.popT = 1; nm.textContent = '만드는 중'; nm.classList.add('ntc', 'aibz');
    const r = await aiCall(st.aiLast?.prev || []);
    st.aiBusy = false; st.popT = 0; nm.classList.remove('ntc', 'aibz');
    if (!wr.isConnected) return;
    if (r.error) return pop(aiErr(r.error));
    aiPut(r); pop('다시 만들었어요', null, 'AI 글쓰기');
  }
  // 239-1차 (12-16 앤드류): 넣은 뒤 AI를 다시 눌러도 '다시 생성 · 설정하기' 작은 시트 없이 늘 같은 AI 글쓰기 시트 (지난 설정 그대로). 넣기는 방금 AI가 넣은 글만 바꿔요 (aiPut · st.aiLast)
  function aiTap() { return aiSheet(); }
  $$('button', aip).forEach(b => b.addEventListener('pointerdown', e => e.preventDefault()));
  $$('.len', aip).forEach(b => { b.onclick = () => { st.aiLen = b.dataset.l; paintAi(); }; });
  aigo.onclick = aiMake;
  $('.ok', aip).onclick = closeAi;
  ain.addEventListener('input', paintAi);
  ain.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); aiMake(); } });
  ain.addEventListener('focus', () => { wr.classList.add('ki'); applySize(true); });
  ain.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== ain) { wr.classList.toggle('ki', false); applySize(true); } }, 0); });
  // 사진 저장: 카드에 정한 그대로 모든 장을 바로 (쓰기 화면에 그대로 있어요. 완료 전이면 아직 쓰는 중)
  const svb = $('.st3 .svb');
  svb.addEventListener('pointerdown', e => e.preventDefault());
  svb.onclick = () => { flush(); saveCard(clone(card)); };

  // 알림은 모두 위 가운데 상태 자리에 1초쯤 (글꼴 이름은 그 글꼴로). 어두운 위 줄이라 어떤 배경에서도 보여요
  function pop(text, font, kind) {   // kind가 있으면 두 줄: 작은 회색 종류 + 이름
    if (stp) {   // 153차: 단계 쓰기 = 정보창 2줄(회색)에 잠깐
      const l2 = $('.wzi .l2'); clearTimeout(st.popT); if (!l2) return;
      l2.textContent = kind ? `${kind} · ${text}` : text; l2.classList.add('ntc');
      st.popT = setTimeout(() => { st.popT = 0; l2.classList.remove('ntc'); paintInfo(); }, 1200); return;
    }
    const nm = $('.wr .stt'); clearTimeout(st.popT);
    if (kind) nm.innerHTML = `<small>${esc(kind)}</small>${esc(text)}`; else nm.textContent = text;
    nm.classList.toggle('two', !!kind); nm.classList.add('ntc'); nm.style.fontFamily = font ? fontCssOf(font) : ''; nm.style.fontSize = font ? Math.round(20 * font.k) + 'px' : '';
    if (font) document.fonts?.load(`20px '${font.fam}'`, text);
    nm.classList.remove('flash'); void nm.offsetWidth; nm.classList.add('flash');
    st.popT = setTimeout(() => { st.popT = 0; nm.classList.remove('ntc', 'flash', 'two'); nm.style.fontFamily = nm.style.fontSize = ''; count(); }, 1200);
  }

  /* 카드 그리기. 글만 바뀌면 그 자리에서 바꾸고(키보드가 내려가지 않게), 장 수·배경·날짜 같은 틀이 바뀔 때만 새로 그려요 */
  let el = null, shape = '';
  const look = () => [card.ratio, card.lh, card.bold, card.ink, card.showDate, card.placeOff, card.sg, card.signTxt, card.dh, card.plOn, card.sgOn, card.ttl, card.tOn, card.nOn];
  const shapeOf = () => stp && st.step === 1 ? 'S1' : JSON.stringify(rich ? [card.pages.length, card.bg, card.align, card.pst, card.datePos, card.date, card.place, card.font, card.size, card.filter, card.leak, card.tfx, card.tmo, card.tmp, ...look()] : [card.date, card.place, card.size, card.align, card.datePos, card.seed, card.pal, card.bg?.ph, card.bg?.src, card.bg?.vd, card.filter, card.layout, card.tink, card.font, card.tmp, ...look()]);   // 셔플(seed)하면 종이색까지 새로 (11-20)
  const bodies = () => $$('.body', el);
  // 글 칸의 값: 장(글 · 아트) · 한 덩어리 글(디자인) · 따로 쓰는 칸(data-f, 잡지 표지 제목 = 글자만)
  const valOf = (c, b, i) => b.dataset.f ? esc(c[b.dataset.f] ?? '') : rich ? (c.pages[i] ?? '') : c.html;
  const pageOf = b => b.closest('.pg') ? +b.closest('.pg').dataset.i : 0;
  const caretIn = b => { const s = getSelection(); return s.rangeCount && b.contains(s.anchorNode) ? offsetsOf(b, s.getRangeAt(0)) : null; };
  const setCaret = (b, ab) => { const s = getSelection(); s.removeAllRanges(); s.addRange(rangeAt(b, ...ab)); };
  function draw() {
    if (posS) card.title = (card.ttl || '').replace(/\s+/g, ' ').trim() || null;   // 166차: 비우면 표지엔 예시 제목
    const s = shapeOf();
    if (el && s === shape) {
      bodies().forEach((b, i) => {
        const want = valOf(card, b, i), at = caretIn(b);
        if (clean(b.innerHTML) !== want) { b.innerHTML = want; hydrate(b); }
        if (!rich) objs(b);
        if (at && document.activeElement === b) setCaret(b, at);
      });
    } else {
      const nel = renderCard(vc(), { edit: true }); el ? el.replaceWith(nel) : stage.appendChild(nel); el = nel; shape = s;
      if (rich) el.addEventListener('scroll', () => { const i = pageAtScroll(); if (i !== st.pg) { st.pg = i; count(); paintRow2(); tools(); syncVideo(); } }, { passive: true });   // 보는 장이 바뀌면 그 장의 배경 · 위치를 보여 줘요
    }
    el.classList.toggle('empty', !hasText());
    if (cap) { bodies().forEach(b => { if (b.isContentEditable) { b.contentEditable = 'false'; b.removeAttribute('tabindex'); } }); if (el.nextSibling !== capx) el.after(capx); paintCap(); }   // 아트 · 포스터: 카드 위 글은 아래 칸에서만 써요
    if (stp && st.step !== 1) bodies().forEach(b => { if (b.isContentEditable) { b.contentEditable = 'false'; b.removeAttribute('tabindex'); } });   // 153차: 꾸미기 · 완료에서는 글을 못 고쳐요 (1단계에서)
    fitCard(el, vc()); tools(); panAxes();
    if (dsg || efS || (poS && f.live)) { const on = st.step > 1; stage.classList.toggle('rp', on); stage.classList.toggle('play', on); }   // 158차: 꾸미기 · 완료에서 디자인 틀의 모션이 보여요 (피드와 같은 규칙). 160차: 'tt'는 템플릿 타일 클래스(.tt .lk 자물쇠)와 부딪혀서 'rp'로
    if (rich) scrollToPage(st.pg, false);
    count(); syncVideo();
  }
  // 아트 · 포스터 칸 값 ↔ 카드 (제목글: 아트 = 카드 첫 장 글, 포스터 = 잡지 제목)
  const fieldVal = (k, c = card) => k === 'note' ? c.note || '' : k === 'qt' ? c.quote?.t || '' : k === 'qs' ? c.quote?.src || '' : mag ? c.title || '' : c.pages[0] || '';
  const readField = b => b.dataset.c === 'title' && !mag ? clean(b.innerHTML) : b.innerText.replace(/\u200B/g, '').replace(/\n$/, '');
  function paintCap(force) {
    if (!capx) return;
    $$('.cx', capx).forEach(b => {
      const k = b.dataset.c, html = k === 'title' && !mag, want = fieldVal(k);
      if (readField(b) === want || (b === document.activeElement && !force)) return;
      if (b === document.activeElement) {   // 키보드가 올라온 채로 바꾸기 (아이폰은 칸 내용을 갈아 끼우면 키보드를 닫아요)
        const r = document.createRange(); r.selectNodeContents(b); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        st.prog = true; try { document.execCommand(want ? (html ? 'insertHTML' : 'insertText') : 'delete', false, want); } catch {} st.prog = false;
        if (readField(b) !== want) { if (html) b.innerHTML = want; else b.textContent = want; }
      } else if (html) b.innerHTML = want; else b.textContent = want;
      if (!want) b.innerHTML = '';
      if (html) hydrate(b);
    });
    $('.cq', capx).hidden = !card.quote;
  }
  function capTyped(b) {
    const k = b.dataset.c;
    if (!b.textContent.replace(/\u200B/g, '').trim() && !b.querySelector('.stk') && b.innerHTML) b.innerHTML = '';   // 비우면 안내 글자가 다시 보여요
    const v = readField(b);
    if (k === 'note') { card.note = v; if (mag) card.html = esc(firstLine(v)); }
    else if (k === 'qt' || k === 'qs') card.quote = { ...(card.quote || { t: '', src: '' }), [k === 'qt' ? 't' : 'src']: v };
    else if (mag) card.title = v.replace(/\s+/g, ' ').replace(/^ /, '');
    else card.pages[0] = v;
    draw(); pushLater(); requestAnimationFrame(keepCaret);
  }
  // 영상인 장을 보고 있으면 그 장만 재생 (정지 상태는 기억해요). 다른 장으로 가면 멈추고 커버
  function syncVideo() {
    const pb = el ? (rich ? ps(st.pg).bg : card.bg) : null, cv = pb?.vd && (rich ? $(`.pg[data-i="${st.pg}"] canvas.bgv`, el) : $('canvas.bgv', el));   // 디자인 틀도 영상 칸이 있으면 (잡지 표지)
    if (cv) V.start(cv, pb, fidOf(card), { paused: !!st.vpause, onTick: tickTL }); else V.stop();
  }
  const step = () => el.querySelector('.pg') ? el.querySelector('.pg').offsetWidth + 12 : 1;
  const pageAtScroll = () => Math.max(0, Math.min(card.pages.length - 1, Math.round(el.scrollLeft / step())));
  function scrollToPage(i, smooth = true) { if (rich && el) el.scrollTo({ left: i * step(), behavior: smooth ? 'smooth' : 'instant' }); }

  // 커서가 늘 보이게: 긴 글로 카드가 길어지면 칸 안에서만 스크롤 (editor.js keepCaret과 같은 방식)
  function keepCaret() {
    if (!typingNow() && !st.panel) return;   // 스타일 보기에서는 보던 자리 그대로 (남은 커서 자리로 끌려가지 않게)
    const s = getSelection(); if (!s.rangeCount || !el) return;
    const n = s.anchorNode; if (!n || !(el.contains(n) || capx?.contains(n))) return;
    const box = stage.getBoundingClientRect(), gap = 24, rect = caretRect(s.getRangeAt(0));
    if (!rect) return;
    const want = rect.bottom;
    if (want > box.bottom - gap) stage.scrollTop += want - (box.bottom - gap);
    else if (rect.top < box.top + 8) stage.scrollTop -= (box.top + 8) - rect.top;
  }
  // 커서 위치. 그림 바로 뒤나 빈 줄처럼 위치가 안 나오는 곳은 옆 글자나 앞 그림으로 재요 (글은 건드리지 않아요)
  function caretRect(r) {
    const ok = x => x && (x.height || x.top) ? x : null;
    let rc = ok(r.getClientRects()[0]); if (rc) return rc;
    const c = r.startContainer, o = r.startOffset, q = document.createRange();
    if (c.nodeType === 3 && o > 0) { q.setStart(c, o - 1); q.setEnd(c, o); const l = q.getClientRects(); if ((rc = ok(l[l.length - 1]))) return rc; }
    if (c.nodeType === 3 && o < c.length) { q.setStart(c, o); q.setEnd(c, o + 1); if ((rc = ok(q.getClientRects()[0]))) return rc; }
    const node = c.nodeType === 1 ? c.childNodes[o - 1] || c.childNodes[o] || c : c.parentElement;
    return ok((node.nodeType === 1 ? node : node.parentElement).getBoundingClientRect());
  }

  /* 입력: 모든 포맷이 카드 위 글(.body)에 바로 써요. 한글 조합 중에는 손대지 않아요 */
  function typed(b) {
    if (b.dataset.c) return capTyped(b);
    const i = pageOf(b); st.pg = i;
    if (!b.textContent.trim() && b.innerHTML && !b.querySelector('li,h2,h3,.stk')) b.innerHTML = '';   // 비우면 예시 글이 다시 보여요
    if (b.dataset.f) card[b.dataset.f] = b.textContent.replace(/\s+/g, ' ').replace(/^ /, '');   // 따로 쓰는 칸 (잡지 표지 제목: card.title, 글자만)
    else if (rich) card.pages[i] = clean(b.innerHTML);
    else {
      if (MAXC && nsp(b.textContent) > MAXC) {   // 160차 (12-03 앤드류): 한 장 고정 템플릿은 글자 수 상한 (공백 빼고). 넘친 만큼 끝에서 덜어요
        st.prog = true; const r = document.createRange(); r.selectNodeContents(b); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        document.execCommand('insertText', false, cutN(b.textContent, MAXC)); st.prog = false; pop(`${MAXC}자까지 써요`);
      }
      card.html = clean(b.innerHTML);
      const at = caretIn(b);
      if (objs(b) && at) setCaret(b, at);   // 단어를 다 쓰고 띄어 쓰면 그림이 붙어요
    }
    el.classList.toggle('empty', !hasText());
    fitCard(el, vc()); count(); tools(); pushLater(); requestAnimationFrame(keepCaret);
  }
  // 사진이 아직 없는 장(포토 포맷): 가운데 사진 버튼 → 그 장의 사진 고르기 (글쓰기 커서는 안 생겨요)
  stage.addEventListener('pointerdown', e => { if (e.target.closest?.('.phadd')) { e.preventDefault(); e.stopPropagation(); } }, true);
  stage.addEventListener('click', e => { const b = e.target.closest?.('.phadd'); if (!b) return; e.stopPropagation(); st.pg = +(b.closest('.pg')?.dataset.i) || 0; pickPhoto(); }, true);
  stage.addEventListener('compositionstart', () => { st.composing = true; });
  stage.addEventListener('compositionend', e => { st.composing = false; const b = e.target.closest?.('.body'); if (b) typed(b); });
  stage.addEventListener('input', e => {
    if (st.prog) return;   // 코드로 바꾸는 중 (setBodies)
    const b = e.target.closest?.('.body'); if (!b) return;
    if (e.isComposing || st.composing) { el.classList.remove('empty'); fitCard(el, vc()); requestAnimationFrame(keepCaret); return; }
    typed(b);
  });
  stage.addEventListener('focusin', e => {
    const b = e.target.closest?.('.body'); if (!b) return;
    st.pg = pageOf(b); st.hold = true;   // 키보드 쓰기에 들어옴
    if (b.dataset.c) st.capF = b.dataset.c;
    if (st.panel) closePanel(false);
    mode();
  });
  stage.addEventListener('focusout', () => setTimeout(mode, 0));
  stage.addEventListener('paste', e => { if (!e.target.closest?.('.body')) return; e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  // 빈 장에서 지우기를 누르면 그 장을 없애고 앞 장 끝으로
  stage.addEventListener('keydown', e => {
    const b = e.target.closest?.('.body'); if (!b || e.key !== 'Backspace' || !rich) return;
    const sel = getSelection(), n = sel.anchorNode, o = sel.anchorOffset;   // 이모티콘 뒤 보이지 않는 칸은 같이 지워서 한 번에 이모티콘이 지워지게
    if (sel.isCollapsed && n?.nodeType === 3 && o > 0 && n.data[o - 1] === '\u200B') { n.deleteData(o - 1, 1); sel.collapse(n, o - 1); }
    const i = pageOf(b);
    if (i > 0 && !b.textContent) { e.preventDefault(); ps(); card.pages.splice(i, 1); card.pst.splice(i, 1); st.pg = i - 1; push(); draw(); caretEnd(st.pg); }
  });
  // 카드의 빈 곳을 눌러도 쓰기로 (글 끝에 커서). 다른 장을 누르면 그 장으로
  stage.addEventListener('click', e => {
    if (stp) { if (st.step === 1 && !e.target.closest('.body')) caretEnd(st.pg); return; }   // 153차: 1단계만 글쓰기 (빈 곳을 눌러도 글 끝에 커서)
    if (cap) { if (e.target.closest('.cd') && !capx.contains(e.target) && !typingNow()) caretEnd(); return; }   // 아트 · 포스터: 카드 = 아래 칸으로
    if (e.target.closest('.body')) return;
    const pg = e.target.closest('.pg');
    if (!rich) return e.target.closest('.cd') && !typingNow() && caretEnd(0);   // 이미 쓰는 칸이 있으면 그대로 (잡지 표지: 제목을 누른 뒤 화면이 바뀌어 같은 자리 클릭이 본문으로 가던 것)
    if (!pg) return;
    const i = +pg.dataset.i; if (i !== st.pg) { st.pg = i; scrollToPage(i); }
    caretEnd(i);
  });
  function caretEnd(i) {
    const b = cap ? cf(st.capF && !(st.capF[0] === 'q' && !card.quote) ? st.capF : 'note') : bodies()[i]; if (!b) return;
    b.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(b); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }
  // 11-27: 키보드가 올라온 채로 글을 통째로 바꾸기 (모두 지우기 · ↶ · ↷). 글 칸을 새로 만들지 않고 브라우저 편집 명령으로 바꿔요
  // (iPhone은 쓰던 칸의 내용을 코드로 갈아 끼우면 키보드를 닫아요). 결과가 다르면 같은 칸에 그대로 넣어요
  function setBodies(want) {
    const act = document.activeElement;
    st.prog = true;
    bodies().forEach((b, i) => {
      const html = valOf(want, b, i);
      if (clean(b.innerHTML) === html) return;
      if (b === act) {
        const r = document.createRange(); r.selectNodeContents(b); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        try { document.execCommand(html ? 'insertHTML' : 'delete', false, html); } catch {}
        if (!html && b.textContent === '' && !b.querySelector('.stk')) b.innerHTML = '';
        if (clean(b.innerHTML) !== html) b.innerHTML = html;
        hydrate(b);
      } else { b.innerHTML = html; hydrate(b); }
      if (!rich) objs(b);
    });
    st.prog = false;
    if (act && bodies().includes(act)) { const r = document.createRange(); r.selectNodeContents(act); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
    el.classList.toggle('empty', !hasText());
    paintCap(true);
    fitCard(el, vc()); count(); tools(); requestAnimationFrame(keepCaret);
  }

  /* 쓰기 보기 = 글 칸에 커서가 있거나 이모티콘 판이 열렸을 때. 아니면 스타일 보기 */
  const typingNow = () => !!document.activeElement?.closest?.('.wr .body');
  function mode() {
    const w = stp ? st.step === 1 : typingNow() || st.panel === 'emo' || !!st.waitKb || !!st.hold;   // 11-27: 키보드 쓰기는 ⌨ · 위 ✓(글 완료) · 아이폰 키보드 내림으로만 나가요 (st.hold)
    if (wr.classList.contains('typ') !== w) { wr.classList.toggle('typ', w); applySize(cap); if (el && !rich) fitCard(el, vc()); requestAnimationFrame(() => { count(); keepCaret(); }); }
    tools(); panAxes();
    if (stp) paintInfo();
  }

  /* 도구 줄. 포맷이 안 쓰는 도구는 어둡게, 누르면 살짝 흔들림 */
  const enabled = k => {
    if (stp && ['ratio', 'fmt', 'font', 'bg', 'img', 'vid', 'aid', 'plo', 'look', 'efx', 'bgx', 'fx', 'loc'].includes(k)) return true;
    if (stp && k === 'page') return false;
    if (k === 'ratio') return f.tools.ratio !== false;
    if (k === 'lay') return !!f.tools.look;   // 잡지 표지 배치   // 잡지 표지: 4:5만
    if (k === 'kb' || k === 'undo' || k === 'redo') return true;
    if (k === 'page' && cap) return false;   // 아트 · 포스터는 카드 1장 (146차)
    if (k === 'photo' || k === 'emo' || k === 'page') return !!f.tools[k];
    if (k === 'ai') return true;   // AI 글쓰기: 모든 포맷
    if (k === 'clear') return hasText();   // 모두 지우기: 글이 있을 때만
    if (k === 'quote') return cap || efS || !!(rich && f.tools.page);   // 178-1차: 이펙트도 (내용에 "문장 — 출처")   // 아트 · 포스터 = 좋은글 칸   // 문장 넣기: 글포맷 · 아트
    if (k === 'fmt') return !!f.tools.style;
    if (k === 'font') return !!(f.tools.style && f.tools.font);
    if (k === 'img') return !!f.tools.filter || imgTab;
    const v = f.tools[k]; return k === 'shuf' && v === 'code' ? !!findBg(ps().bg?.id).code : !!v;
  };
  function tools() {
    const typ = wr.classList.contains('typ');
    $$('.tb .t').forEach(b => {
      const k = b.dataset.t;
      if (k === 'undo') return b.classList.toggle('off', st.hi <= 0 && !st.timer);
      if (k === 'redo') return b.classList.toggle('off', st.hi >= st.hist.length - 1);
      if (k === 'ratio' && poS) b.textContent = '4:5';   // 177차 포스터: 4:5 고정 (흐리게)
      if (NOK.has(k)) { b.classList.remove('hid'); b.classList.add('dimd'); return; }
      if (stp && (k === 'emo' || k === 'quote')) b.classList.toggle('dimd', wr.classList.contains('aiw2'));   // 176-3차: AI 글쓰기 중엔 흐리게
      b.classList.toggle('hid', !enabled(k));
      if (k === 'ratio') b.textContent = RATIOS.find(r => r[0] === (card.ratio || '45'))[1];
      const tab = { ink: 'fmt', tfx: 'fmt', tmo: 'fmt', hue: 'bg', filter: 'img' }[st.tab] || st.tab;   // 150차: 서식 아래 줄(글자색 · 효과 · 모션)에서도 T 켜짐
      if (stp) return b.classList.toggle('on', STABS.includes(k) ? st.tab === k : k === 'ai' ? wr.classList.contains('aiw2') : st.panel === k);
      b.classList.toggle('on', k === 'ai' ? aiOpen() : k === 'kb' ? typ && !st.panel : ['fmt', 'font', 'bg', 'img'].includes(k) ? tab === k && enabled(k) : st.panel === k);
    });
  }
  const shake = b => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };

  let shufRel = false;   // 183차 (앤드류): 셔플 = 늘 전체 — AI 꾸미기 값 · 고른 색 · 제목 색을 풀고 섞어요
  function doShuf(b) { shufRel = false; if (rich) { const B0 = ps().bg; if (B0.ap || B0.pal != null) { delete B0.ap; delete B0.pal; shufRel = true; } const o = ps().bg.seed || 1; let n = newSeed(); while ((ps().bg.id === 'slit' && n % 5 === o % 5) || (ps().bg.id === 'swirl' && ps().bg.pal == null && n % 20 === o % 20) || ((ps().bg.id === 'neon' || ps().bg.id === 'tunnel' || ps().bg.id === 'eclipse' || ps().bg.id === 'mesh' || ps().bg.id === 'pixel' || ps().bg.id === 'retro' || ps().bg.id === 'gband' || ps().bg.id === 'cube' || ps().bg.id === 'ccomp' || ps().bg.id === 'bmod' || ps().bg.id === 'wint' || ps().bg.id === 'spec' || ps().bg.id === 'city' || ps().bg.id === 'blob' || ps().bg.id === 'lens' || ps().bg.id === 'field' || ps().bg.id === 'liquid' || ps().bg.id === 'float' || ps().bg.id === 'cloud' || ps().bg.id === 'dotw' || ps().bg.id === 'swarm' || ps().bg.id === 'fold' || ps().bg.id === 'crain' || ps().bg.id === 'orb' || ps().bg.id === 'valley' || ps().bg.id === 'glyph' || ps().bg.id === 'gshape') && ps().bg.pal == null && n % 10 === o % 10) || (ps().bg.id === 'smear' && ps().bg.pal == null && n % 12 === o % 12) || (ps().bg.id === 'pwave' && ps().bg.pal == null && n % 20 === o % 20) || (ps().bg.id === 'seafield' && ps().bg.pal == null && n % 20 === o % 20) || (ps().bg.id === 'mist' && ps().bg.pal == null && n % 20 === o % 20) || (ps().bg.id === 'segflow' && ps().bg.pal == null && n % 20 === o % 20) || (ps().bg.id === 'rail' && ps().bg.pal == null && n % 20 === o % 20) || (ps().bg.id === 'plasma' && ps().bg.pal == null && n % 11 === o % 11) || (ps().bg.id === 'fractal' && n % 10 === o % 10)) n = newSeed(); ps().bg.seed = n; syncFirst(); if (artCap) { const rn = (L, v) => { let x; do x = L[Math.floor(Math.random() * L.length)]; while (x === v && L.length > 1); return x; }; if (!card.tfxP) card.tfx = rn(FX_SOFT, tfxOf(card)); if (!card.tmoP) card.tmo = rn(MO_SOFT, tmoOf(card)); } } else { if (card.tink != null) { delete card.tink; shufRel = true; } if (dsg) { if (card.ap) shufRel = true; delete card.pal; delete card.ap; } f.shuffle?.(card); card.seed = newSeed(); } push(); draw(); paintRow2(); if (dsg) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 260); pop(card.pal == null ? '표시 · 색 조합' : '표시 자리', null, '셔플'); } return; }   // 176차: 효과 › 셔플에서도 같은 셔플
  $$('.tb .t').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); st.toolAt = Date.now(); });   // 눌러도 키보드 · 커서가 그대로
    b.onclick = () => {
      const k = b.dataset.t; st.toolAt = Date.now();
      if (b.classList.contains('dimd')) { shake(b); return pop(!NOK.has(k) && wr.classList.contains('aiw2') ? 'AI 글쓰기 중에는 쓸 수 없어요 · AI를 다시 누르면 글쓰기로' : NOPE, null, TAB_L[k] || ''); }   // 175차
      if (b.classList.contains('off') || b.classList.contains('hid')) return shake(b);
      flush();
      if (stp && (k === 'emo' || k === 'quote') && wr.classList.contains('aiw2')) { shake(b); return pop('AI 글쓰기 중에는 쓸 수 없어요 · AI를 다시 누르면 글쓰기로', null, TAB_L[k]); }   // 176-3차 (12-09 앤드류)
      if (stp && k !== 'ai' && wr.classList.contains('aiw2')) aiClose(true);   // ↶ · ↷ · 지우기는 AI를 닫고 그대로
      if (stp && STABS.includes(k)) { covEnd(); st.tab = k; st.item = defItem(k); paintStp(); paintInfo(); return tools(); }   // 153차: 꾸미기 탭 → 2줄 항목 · 3줄 선택
      if (stp && k === 'ai') return wr.classList.contains('aiw2') ? aiClose() : aiOpenW('set');   // 239-1차 (앤드류): 넣은 뒤에도 늘 설정 폼 (설정하기 · 다시 생성만 있던 화면 빼요)
      if (k === 'ratio') {   // 4:5 → 9:16 → 1:1. 카드 자체가 그 비율로 (저장 이미지도 그대로)
        const i = RATIO3.indexOf(card.ratio || '45'), n = RATIO3[(i + 1) % RATIO3.length], t = RATIOS.find(r => r[0] === n)[1];   // 146차: 4:5 · 9:16 · 1:1 셋만
        card.ratio = n; push(); sizeCard(); draw(); tools(); return pop(t, null, '비율');
      }
      if (k === 'lay') {   // 142차 앤드류: 배치는 직접 골라요 (A → B → C). 셔플은 룩 · 제목 색만
        const o = f.layouts || ['A', 'B', 'C'], n = o[(o.indexOf(f.layoutOf(card)) + 1) % o.length]; card.layout = n; push(); draw(); return pop(f.layoutName[n], null, '배치');
      }
      if (k === 'kb') {   // 스타일 보기 → 글 끝에서 쓰기(키보드 올림) / 쓰기 → 키보드 내림 / 이모티콘 판 → 다시 키보드
        if (st.panel) return closePanel(true);
        if (typingNow() || st.hold) { st.hold = false; if (typingNow()) document.activeElement.blur(); return mode(); }   // 키보드 쓰기 → 쓰기메인
        caretEnd(st.pg); return mode();
      }
      if (k === 'undo' || k === 'redo') {
        if (k === 'undo' ? st.hi <= 0 : st.hi >= st.hist.length - 1) return;
        st.hi += k === 'undo' ? -1 : 1;
        { const keep = stp && st.step === 1 ? Object.fromEntries(['showDate', 'plOn', 'sgOn', 'place', 'signTxt', 'date', 'datePos', 'dh'].map(x => [x, card[x]])) : null; card = clone(st.hist[st.hi]); if (keep) Object.assign(card, keep); }
        persist();
        if (rich) st.pg = Math.min(st.pg, card.pages.length - 1);
        if ((typingNow() || st.hold) && el && shapeOf() === shape) { setBodies(card); if (!typingNow()) caretEnd(st.pg); paintRow2(); return; }   // 키보드 화면: 글만 바꾸고 키보드 그대로 (11-27)
        const was = typingNow() || st.hold; paintMeta(); draw(); if (was && !typingNow()) caretEnd(st.pg);
        paintRow2(); return;
      }
      if (k === 'shuf') return doShuf(b);   // 148차: 아트 제목글 효과 · 모션도 (고른 건 그대로)   // 글카드: 보고 있는 장만. 슬릿스캔는 셔플마다 색 묶음도 꼭 바뀌게
      if (k === 'page') {
        ps(); card.pages.splice(st.pg + 1, 0, ''); card.pst.splice(st.pg + 1, 0, clone(card.pst[st.pg])); st.pg += 1;   // 새 장은 앞 장 배경 · 위치를 이어받아요
        push(); draw(); scrollToPage(st.pg);
        if (st.panel) closePanel(false); caretEnd(st.pg); return;
      }
      if (k === 'fmt' || k === 'font' || k === 'bg') { st.tab = k; paintRow2(); return tools(); }
      if (k === 'img') { st.tab = 'img'; paintRow2(); return; }   // 11-04: 위 칸은 아래 줄만 열어요. 사진첩은 아래 줄 사진 칸에서만 (두 곳에서 열려 헷갈려서)
      if (k === 'photo') return pickPhoto();   // 쓰는 중에도 이 장의 사진을 고를 수 있어요 (포토 포맷)
      if (k === 'emo') return st.panel === k ? closePanel(true) : openPanel(k);
      if (k === 'ai') return aiOpen() ? closeAi() : aiTap();   // 146차: AI 시트
      if (k === 'clear') {   // 모두 지우기 (11-27): 모든 장의 글을 한 번에. 확인 창 없이, ↶로 되살려요
        if (!hasText()) return;
        flush();
        if (cap) { card.note = ''; delete card.quote; if (mag) { card.title = ''; card.html = ''; } else card.pages = card.pages.map(() => ''); }
        else if (rich) card.pages = card.pages.map(() => ''); else card.html = '';
        if (stp) card.ttl = '';
        st.lastQ = null; if (st.ai) st.ai = null;
        push();
        if ((typingNow() || st.hold) && el) { setBodies(card); if (!typingNow()) caretEnd(st.pg); }   // 키보드 쓰기: 글 칸은 그대로 두고 비워요 (11-27)
        else { draw(); count(); tools(); }
        return pop('↶ 로 되돌리기', null, '모두 지웠어요');
      }
      if (k === 'quote' && cap) {   // 146차: 좋은글 칸을 열고 커서 (비워 두고 나가면 칸이 사라져요)
        if (!card.quote) { card.quote = { t: '', src: '' }; push(); }
        paintCap(); st.capF = 'qt'; caretEnd(0); st.hold = true; return mode();
      }
      if (k === 'quote' && efS) {   // 178-1차 (12-09 앤드류): 이펙트 = 내용에 "문장 — 출처" (짧은 본문이라 인용 모양 없이)
        flush(); const q = quoteText(), html = `${esc(q.t)}${q.by ? ` — ${esc(q.by)}` : ''}`, cur = card.html || '';
        const plain = cur.replace(/<br\s*\/?>/g, '').replace(/<[^>]+>/g, '').trim();
        card.html = !plain || cur === st.lastQ ? html : `${cur}<br>${html}`; st.lastQ = card.html; capH?.();
        const kbUp = typingNow() || !!st.waitKb || !!st.hold;
        push(); draw(); count(); tools(); if (kbUp) { caretEnd(st.pg); requestAnimationFrame(() => { if (!typingNow()) caretEnd(st.pg); }); } return pop(q.by || '문장');
      }
      if (k === 'quote') {   // 문장 넣기 (11-04): 빈 장이거나 방금 넣은 문장이면 다른 문장으로 바꾸고, 쓴 글이 있으면 그 뒤에 붙여요
        flush(); ps();
        const q = quoteText(), html = `${esc(q.t)}${q.by ? `<br><br>— ${esc(q.by)}` : ''}`, cur = card.pages[st.pg] || '';
        const plain = cur.replace(/<br\s*\/?>/g, '').replace(/<[^>]+>/g, '').trim();
        card.pages[st.pg] = !plain || cur === st.lastQ ? html : `${cur}<br><br>${html}`;
        st.lastQ = card.pages[st.pg];
        const kbUp = typingNow() || !!st.waitKb || !!st.hold;   // 키보드 화면에서 눌렀으면 키보드 그대로 (계속 눌러 바꿔 볼 수 있게)
        push(); draw(); count(); tools(); if (kbUp) { caretEnd(st.pg); requestAnimationFrame(() => { if (!typingNow()) caretEnd(st.pg); }); } return pop(q.by || '문장');
      }
      pop('다음 단계에서 열려요');
    };
  });

  /* 2줄 (스타일 보기). 서식: 글꼴 · 크기 · 좌우 · 위아래, 누를 때마다 다음 값으로(카드 전체). 배경: 내 사진 · 밝게/어둡게 + 색 칸(옆으로 밀어요) */
  const row2 = $('.st2');
  // 서식: 크기 5단계 · 줄 간격 3단계 · 좌우 · 위아래 5자리 · 굵게 · 글자색. 누를 때마다 다음 값, 위 가운데에 값 (그림 문장은 앞 4칸만)
  const SZN = { xs: '가장 작게', s: '작게', m: '보통', l: '크게', xl: '가장 크게' }, LHN = { s: '좁게', m: '보통', l: '넓게' };
  const AH = { l: ['c', '가운데'], c: ['r', '오른쪽'], r: ['l', '왼쪽'] }, VN = { t: '위', tm: '위쪽', m: '가운데', bm: '아래쪽', b: '아래' };
  const next = (list, v) => list[(list.indexOf(v) + 1) % list.length];
  function paintRow2() {
    if (stp) { paintStp(); paintInfo(); return tools(); }
    if (st.tab === 'filter' && !photoPg()) st.tab = 'img';   // 사진 장 → 색 장으로 바뀌면 필터 줄 대신 이미지 줄
    paintRow(); tools();
  }
  function paintRow() {
    if (st.tab === 'ink') return paintHue('ink');
    if (st.tab === 'hue') return paintHue(f.tools.bg === 'combo' ? 'pal' : 'bg');
    if (st.tab === 'bg' && f.tools.bg === 'combo') return paintComboRow();
    if (st.tab === 'bg' && f.tools.bg === 'art') return paintArtRow();
    if (st.tab === 'img' && f.tools.filter) return paintPhotoRow();
    if (st.tab === 'img' && imgTab) return paintImgRow();
    if (st.tab === 'filter' && f.tools.filter) return paintFilterRow();
    if (st.tab === 'bg' && f.tools.bg) return paintBgRow();
    if (st.tab === 'font' && f.tools.font) return paintFontRow();
    if ((st.tab === 'tfx' || st.tab === 'tmo') && artCap) return paintTxRow(st.tab);
    const a = ps().align || { h: 'l', v: rich ? 'm' : 't' };
    row2.className = 'st2 g6';
    row2.innerHTML = `<button class="k" data-s="size" aria-label="크기">${ic('size')}</button><button class="k" data-s="lh" aria-label="줄 간격">${ic('lh')}</button>
      <button class="k" data-s="h" aria-label="좌우">${ic('a' + (a.h || 'l'))}</button><button class="k" data-s="v" aria-label="위아래">${ic('v' + (a.v || 'm'))}</button>
      ${rich ? `<button class="k ${card.bold ? 'on' : ''}" data-s="bold" aria-label="굵게">${ic('bold')}</button><button class="k" data-s="ink" aria-label="글자색" style="--ink:${card.ink || '#F4B860'}">${ic('col')}</button>` : '<span></span><span></span>'}${artCap ? `<button class="k" data-s="tfx" aria-label="글자 효과">${ic('tfx')}</button><button class="k" data-s="tmo" aria-label="글자 모션">${ic('tmo')}</button>` : '<span></span><span></span>'}`;
    $$('.k', row2).forEach(x => {
      x.addEventListener('pointerdown', e => e.preventDefault());
      x.onclick = () => {
        flush();
        const k = x.dataset.s;
        if (k === 'size') { card.size = next(SIZE5, card.size || 'm'); push(); draw(); pop(SZN[card.size], null, '글자 크기'); }
        if (k === 'lh') { card.lh = next(['s', 'm', 'l'], card.lh || 'm'); push(); draw(); pop(LHN[card.lh], null, '줄 간격'); }
        // 끌어 놓은 글이면 첫 번 누름은 지금 좌우 · 위아래 자리로 돌아가기만, 그다음부터 바뀌어요
        const free = a.x != null, fixed = () => { const { x: _x, y: _y, ...r } = a; return r; }, HN = { l: '왼쪽', c: '가운데', r: '오른쪽' };
        if (k === 'h') { const n = free ? a.h || 'l' : AH[a.h || 'l'][0]; ps().align = { ...fixed(), h: n }; syncFirst(); push(); draw(); pop(HN[n], null, pgLab()); }
        if (k === 'v') { const n = free ? a.v || (rich ? 'm' : 't') : next(V5, a.v || (rich ? 'm' : 't')); ps().align = { ...fixed(), v: n }; syncFirst(); push(); draw(); pop(VN[n], null, pgLab()); }
        if (k === 'bold') { card.bold = !card.bold; push(); draw(); pop(card.bold ? '굵게' : '보통 굵기'); }
        if (k === 'ink') { st.tab = 'ink'; return paintRow2(); }
        if (k === 'tfx' || k === 'tmo') { st.tab = k; return paintRow2(); }   // 148차: 이름 줄
        paintRow2();
      };
    });
  }
  // 색 막대: ‹ (돌아가기) · (글자색은 자동) · 막대. 밀면 바로 바뀌고, 손을 떼면 기록해요. 흰색 → 색들 → 검정
  function paintHue(what) {
    const pal = what === 'pal', pb = pal ? {} : ps().bg, ink = what === 'ink', pos = ink ? card.inkPos : pal ? (isHex(card.pal) ? card.palPos : null) : pb.id === 'hex' ? pb.pos : null;
    row2.className = 'st2 g6 hur';
    row2.innerHTML = `<button class="k" data-x="back" aria-label="돌아가기">${ic('ret')}</button>${ink ? `<button class="k rt ${card.ink ? '' : 'on'}" data-x="auto">자동</button>` : ''}<div class="hbar" style="grid-column:span ${ink ? 6 : 7}"><i ${pos == null ? 'hidden' : ''} style="left:${Math.max(0, Math.min(1, pos ?? .5)) * 100}%"></i></div>`;
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=back]', row2).onclick = () => { st.tab = ink ? 'fmt' : 'bg'; paintRow2(); };
    if (ink) $('[data-x=auto]', row2).onclick = () => { flush(); card.ink = null; delete card.inkPos; push(); draw(); paintRow2(); pop('자동', null, '글자색'); };
    const bar = $('.hbar', row2), knob = $('i', bar);
    let d = null;
    const at = e => { const r = bar.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
    const live = p => {
      const c = hueAt(p); knob.hidden = false; knob.style.left = Math.max(0, Math.min(1, p)) * 100 + '%';
      if (pal) { const P = comboOf({ pal: c }); paintCombo(el, P); el.style.color = P.ink; }   // 디자인 템플릿: 손을 떼면 표시 색까지 다시 그려요
      else if (ink) $$('.pg', el).forEach(pg => { pg.style.color = c; });
      else { const pg = $(`.pg[data-i="${st.pg}"]`, el); if (pg) { $$('.bgi, .dimL, canvas.bgc', pg).forEach((x, j) => { if (j) x.style.display = 'none'; else { x.className = 'bgi'; x.style.background = c; } }); if (!card.ink) pg.style.color = inkOn(c); } }
      return c;
    };
    bar.addEventListener('pointerdown', e => { e.preventDefault(); d = { id: e.pointerId }; bar.setPointerCapture?.(e.pointerId); d.c = live(d.p = at(e)); });
    bar.addEventListener('pointermove', e => { if (d && e.pointerId === d.id) d.c = live(d.p = at(e)); });
    const end = () => {
      if (!d) return; const { c, p } = d; d = null; flush();
      if (pal) { card.pal = c; card.palPos = Math.max(0, Math.min(1, p)); }   // 직접 색: 배경은 이 색, 나머지는 가장 가까운 조합 (91차)
      else if (ink) { card.ink = c; card.inkPos = Math.max(0, Math.min(1, p)); }   // 막대 끝 밖으로 밀어도 끝에
      else { clearPhoto(pb); pb.id = 'hex'; pb.hex = c; pb.pos = Math.max(0, Math.min(1, p)); S.setPref('hexes', [c, ...S.pref('hexes', []).filter(x => x !== c)].slice(0, 6)); syncFirst(); }
      push(); draw(); paintRow2(); pop(ink ? '글자색' : '직접 색', null, ink || pal ? null : pgLab());
    };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  }
  // 148차 (11-27 앤드류): 글자 효과 · 모션 이름 줄 = 글꼴 줄과 같은 모양 (‹ › 하나씩 · 이름을 눌러 바로). 고르면 셔플해도 그대로
  function paintTxRow(kind) {
    const L = kind === 'tfx' ? TFX : TMO, cur = kind === 'tfx' ? tfxOf(card) : tmoOf(card), lab = kind === 'tfx' ? '글자 효과' : '글자 모션';
    row2.className = 'st2 g6 fnr txr';   // 150차 (앤드류): ↩ 돌아가기 · ‹ 이전 · › 다음 · 이름 5칸 (밀어서도)
    row2.innerHTML = `<button class="k" data-x="back" aria-label="돌아가기">${ic('ret')}</button><button class="k" data-x="prev" aria-label="이전">${ic('prev')}</button><button class="k" data-x="next" aria-label="다음">${ic('next')}</button>
      <div class="fst">${kind === 'tmo' ? `<button class="fn mp" data-p="1"><span>${TMP.find(o => o[0] === (card.tmp || ''))[1]}</span></button>` : ''}${L.map(([id, nm]) => `<button class="fn ${id === cur ? 'sel' : ''}" data-v="${id}"><span>${nm}</span></button>`).join('')}<span class="end"></span></div>`;
    const fs = $('.fst', row2);
    const fitNames = () => $$('.fn', fs).forEach(x => { const sp = x.firstElementChild, room = x.clientWidth - 12; x.style.fontSize = ''; if (sp.offsetWidth > room) x.style.fontSize = Math.floor(15 * room / sp.offsetWidth) + 'px'; });
    fitNames();
    const toCur = smooth => { const s = $('.sel', fs); if (s) fs.scrollTo({ left: s.offsetLeft - fs.firstElementChild.offsetLeft, behavior: smooth ? 'smooth' : 'instant' }); };
    const pick = (id, smooth) => {
      flush(); card[kind] = id; card[kind + 'P'] = 1; push(); draw(); pop(L.find(o => o[0] === id)[1], null, lab);
      $$('.fn', fs).forEach(x => x.classList.toggle('sel', x.dataset.v === id)); toCur(smooth);
    };
    toCur(false);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=back]', row2).onclick = () => { st.tab = 'fmt'; paintRow2(); };
    const step = d => { const c = L.findIndex(o => o[0] === (kind === 'tfx' ? tfxOf(card) : tmoOf(card))), i = (c + d + L.length) % L.length; pick(L[i][0], Math.abs(i - c) === 1); };
    $('[data-x=prev]', row2).onclick = () => step(-1); $('[data-x=next]', row2).onclick = () => step(1);
    $$('[data-v]', fs).forEach(x => x.onclick = () => pick(x.dataset.v, true));
    const mp = $('[data-p]', fs);
    if (mp) mp.onclick = () => { flush(); const i = TMP.findIndex(o => o[0] === (card.tmp || '')), n = TMP[(i + 1) % TMP.length]; card.tmp = n[0]; if (!card.tmp) delete card.tmp; push(); draw(); mp.firstElementChild.textContent = n[1]; pop(n[1], null, '재생 방식'); };
  }
  // 글꼴 줄: 1 · 2칸 = 이전 · 다음 글꼴(끝에서는 처음으로), 3~7칸 = 이름 줄(이름 하나가 2칸, 그 글꼴로). 지금 글꼴이 맨 앞, 밀어 보고 이름을 눌러 바로 골라요
  function paintFontRow() {
    const cur = fontOf(card.font).id;
    row2.className = 'st2 g6 fnr';
    row2.innerHTML = `<button class="k" data-x="prev" aria-label="이전 글꼴">${ic('prev')}</button><button class="k" data-x="next" aria-label="다음 글꼴">${ic('next')}</button>
      <div class="fst">${FONTS.map(o => `<button class="fn ${o.id === cur ? 'sel' : ''}" data-f="${o.id}" style="font-family:${fontCssOf(o).replace(/"/g, '&quot;')};font-size:${Math.round(19 * o.k)}px" data-fz="${Math.round(19 * o.k)}"><span>${o.name}</span></button>`).join('')}<span class="end"></span></div>`;
    const fs = $('.fst', row2);
    // 긴 이름은 칸에 맞게 글자를 줄여요 (글꼴 파일이 늦게 와도 한 번 더)
    const fitNames = () => $$('.fn', fs).forEach(x => { const sp = x.firstElementChild, room = x.clientWidth - 12, base = +x.dataset.fz; x.style.fontSize = base + 'px'; if (sp.offsetWidth > room) x.style.fontSize = Math.floor(base * room / sp.offsetWidth) + 'px'; });
    fitNames(); document.fonts?.ready.then(fitNames);
    const toCur = smooth => { const s = $('.sel', fs); if (s) fs.scrollTo({ left: s.offsetLeft - fs.firstElementChild.offsetLeft, behavior: smooth ? 'smooth' : 'instant' }); };
    const pick = (o, smooth) => {
      flush(); card.font = o.id; push(); draw(); pop(o.name, o, o.grp);
      $$('.fn', fs).forEach(x => x.classList.toggle('sel', x.dataset.f === o.id)); toCur(smooth);
    };
    toCur(false);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    const step = d => { const c = FONTS.findIndex(o => o.id === fontOf(card.font).id), i = (c + d + FONTS.length) % FONTS.length; pick(FONTS[i], Math.abs(i - c) === 1); };   // 끝에서 처음으로(처음에서 끝으로) 돌아갈 땐 바로
    $('[data-x=prev]', row2).onclick = () => step(-1); $('[data-x=next]', row2).onclick = () => step(1);
    $$('[data-f]', row2).forEach(x => x.onclick = () => pick(fontOf(x.dataset.f), true));
  }
  // 포토 포맷 필터 줄: 글꼴 줄과 같은 모듈. ‹ › 로 하나씩, 나머지 칸은 이 장 사진에 필터를 건 미리보기 (필터는 카드 전체에)
  function paintFilterRow() {
    const cur = filterOf(card.filter).id, pb = ps().bg;
    row2.className = 'st2 g6 bgr flr';
    row2.innerHTML = `<button class="k" data-x="back" aria-label="돌아가기">${ic('ret')}</button>
      <div class="swp">${FILTERS.map(o => `<button class="k sw ft ${o.id === cur ? 'sel' : ''}" data-fl="${o.id}" aria-label="${o.name}"><span>${o.name}</span></button>`).join('')}<span class="end"></span></div>`;
    const sw = $('.swp', row2);
    const thumbs = () => $$('[data-fl]', row2).forEach(x => fthumb(pb, x.dataset.fl === 'leak' ? 'leak' + ((card.leak | 0) % 4) : x.dataset.fl).then(u => { if (u) x.style.backgroundImage = `url(${u})`; }));
    thumbs();
    const toCur = smooth => { const s = $('.sel', sw); if (s) sw.scrollTo({ left: s.offsetLeft - sw.firstElementChild.offsetLeft, behavior: smooth ? 'smooth' : 'instant' }); };
    const CORNER = ['왼쪽 위', '오른쪽 위', '오른쪽 아래', '왼쪽 아래'];
    const pick = (o, smooth) => {
      flush();
      if (o.id === 'leak') { card.leak = card.filter === 'leak' ? ((card.leak | 0) + 1) % 4 : Math.floor(Math.random() * 4); thumbs(); }   // 빛 샘: 처음엔 아무 모서리, 다시 누르면 다음 모서리로
      card.filter = o.id; push(); draw(); pop(o.name, null, o.id === 'leak' ? '필터 · ' + CORNER[card.leak] : '필터');
      $$('[data-fl]', row2).forEach(x => x.classList.toggle('sel', x.dataset.fl === o.id));   // 줄은 그 자리 그대로, 테두리만 옮겨요
    };
    toCur(false);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=back]', row2).onclick = () => { st.tab = 'img'; paintRow2(); };
    $$('[data-fl]', row2).forEach(x => x.onclick = () => pick(filterOf(x.dataset.fl), true));
  }
  // 이미지 줄: 이 장 사진 · 영상 고르기 · 딤 · 노이즈 · 필터(누르면 필터 줄). 영상인 장은 5칸부터: 재생/정지 · 구간(2칸) · 커버.
  // 사진이 없는 장은 사진 칸 · 딤 · 노이즈만 (필터는 사진이 생기면)
  const PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/></svg>';
  const PAUSE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z" fill="currentColor" stroke="none"/></svg>';
  // 이미지 줄 (사진을 받는 디자인 템플릿, 97차): 사진 고르기(넣은 뒤엔 그 사진 썸네일, 누르면 바꾸기) · 빼기. 딤 · 노이즈 · 필터는 틀이 알아서
  function paintImgRow() {
    if (f.tools.look) return paintLookRow();
    const u = card.bg?.id === 'photo' ? srcOf(card.bg) : '';
    row2.className = 'st2 g6';
    row2.innerHTML = `${u ? `<button class="k cv sel" data-x="photo" aria-label="사진 바꾸기" style="background-image:url(${u})"></button><button class="k" data-x="noph" aria-label="사진 빼기">${ic('trash')}</button>` : `<button class="k" data-x="photo" aria-label="사진 고르기">${ic('album')}</button><span></span>`}<span></span><span></span><span></span><span></span>`;
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=photo]', row2).onclick = pickPhoto;
    const np = $('[data-x=noph]', row2); if (np) np.onclick = () => { flush(); card.bg = { id: 'g1', dim: 'dark' }; push(); draw(); paintImgRow(); pop('사진 뺌', null, '이미지'); };
  }
  // 잡지 표지 (141차): 사진 · 영상 칸 + 영화 룩 줄 (내 사진으로 미리보기, 옆으로 밀면 12가지). 영상이면 재생/정지 칸
  function paintLookRow() {
    const pb = card.bg || {}, u = pb.id === 'photo' ? srcOf(pb) : '', vid = !!pb.vd, cur = f.lookOf(card).id;
    row2.className = 'st2 g6 bgr ' + (vid ? 'swr' : 'flr');   // 영상이면 재생 칸 하나 더 (룩은 6칸씩)
    row2.innerHTML = `<button class="k ${u ? 'cv sel' : ''}" data-x="photo" aria-label="사진 · 영상 고르기" ${u ? `style="background-image:url(${P.url(pb.ph) || u})"` : ''}>${u ? '' : ic('album')}</button>${vid ? `<button class="k" data-x="play" aria-label="재생 정지">${st.vpause ? PLAY : PAUSE}</button>` : ''}
      <div class="swp">${f.looks.map(o => `<button class="k sw ft ${o.id === cur ? 'sel' : ''}" data-lk="${o.id}" aria-label="${o.name}"><span>${o.name}</span></button>`).join('')}<span class="end"></span></div>`;
    const sw = $('.swp', row2);
    $$('[data-lk]', row2).forEach(x => f.lookThumb(card, x.dataset.lk).then(t => { if (t) x.style.backgroundImage = `url(${t})`; }));
    const s0 = $('.sel', sw); if (s0) sw.scrollLeft = Math.max(0, s0.offsetLeft - sw.firstElementChild.offsetLeft);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=photo]', row2).onclick = pickPhoto;
    const pl = $('[data-x=play]', row2); if (pl) pl.onclick = () => { st.vpause = !st.vpause; V.setPaused(st.vpause); pl.innerHTML = st.vpause ? PLAY : PAUSE; };
    $$('[data-lk]', row2).forEach(x => x.onclick = () => {
      const o = f.looks.find(l => l.id === x.dataset.lk); flush(); card.filter = f.lookFid ? f.lookFid(card, o.id) : 'mag-' + o.id; push(); draw(); pop(o.name, null, '룩');
      $$('[data-lk]', row2).forEach(y => y.classList.toggle('sel', y === x));
    });
  }
  function paintPhotoRow() {
    const pb = ps().bg, has = pb.id === 'photo' && !!srcOf(pb), vid = has && !!pb.vd;
    row2.className = 'st2 g6';
    row2.innerHTML = `<button class="k" data-x="photo" aria-label="사진 · 영상 고르기">${ic(vid ? 'video' : 'album')}</button>${dimBtn(pb)}${grainBtn(pb)}${has ? `<button class="k" data-x="filter" aria-label="필터">${ic('filter')}</button>` : '<span></span>'}${vid
      ? `<button class="k" data-x="play" aria-label="재생 정지">${st.vpause ? PLAY : PAUSE}</button><div class="tlc" aria-label="구간"><div class="trk"></div><div class="sh2 l"></div><div class="sh2 r"></div><div class="wn"><div class="fl"></div><b></b></div></div>${pb.cvt != null ? `<button class="k cv sel" data-x="cover" aria-label="커버" style="background-image:url(${P.url(pb.ph)})"></button>` : `<button class="k" data-x="cover" aria-label="커버">${ic('cover')}</button>`}`
      : '<span></span><span></span><span></span><span></span>'}`;
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=photo]', row2).onclick = pickPhoto;
    dimOn(pb, paintPhotoRow);
    grainOn(pb, paintPhotoRow);
    const fl = $('[data-x=filter]', row2); if (fl) fl.onclick = () => { st.tab = 'filter'; paintRow2(); };
    if (!vid) return;
    $('[data-x=play]', row2).onclick = () => { st.vpause = !st.vpause; V.setPaused(st.vpause); $('[data-x=play]', row2).innerHTML = st.vpause ? PLAY : PAUSE; };
    // 커버: 지금 보이는 장면이 커버로 (재생 중이면 멈추고 그 장면). 피드에서 멈춰 있을 때 · 사진 저장에 쓰여요
    $('[data-x=cover]', row2).onclick = async () => {
      st.vpause = true; V.setPaused(true);
      const t = V.playing()?.v.currentTime;
      try {
        const c = await V.capture(pb); flush(); Object.assign(pb, { ph: c.ph, tone: c.tone }); pb.cvt = t ?? pb.t0 ?? 0;
        syncFirst(); push(); draw(); paintPhotoRow(); pop('커버', null, pgLab());
      } catch (e) { console.error(e); }
    };
    timeline(pb);
  }
  // 타임라인 2칸: 가운데 고정 창(= 쓰는 10초) 아래로 영상 전체 띠가 휠처럼 지나가요. 창 안은 재생하며 채워지고 초 숫자만.
  // 띠를 미는 동안은 멈추고 카드에 그 장면, 손을 떼면 창 안 구간이 처음부터 다시 돌아요. 10초 이하 영상은 창에 꼭 맞고 움직이지 않아요
  function timeline(pb, host = row2) {
    const tl = $('.tlc', host), trk = $('.trk', tl), Wt = tl.clientWidth, H = tl.clientHeight;
    const len = V.lenOf(pb), dur = Math.max(len, pb.dur || len), ww = Wt * .44, wl = (Wt - ww) / 2, pps = ww / len, tw = dur * pps;
    const place = t => { trk.style.left = (wl - t * pps) + 'px'; };
    $('.wn', tl).style.cssText = `left:${wl}px;width:${ww}px`;
    $('.sh2.l', tl).style.width = wl + 'px'; $('.sh2.r', tl).style.width = wl + 'px';
    trk.style.width = tw + 'px'; place(pb.t0 || 0);
    const fw = Math.max(8, Math.round(H * .56)), n = Math.max(1, Math.min(48, Math.ceil(tw / fw))), k = Math.min(2, devicePixelRatio || 1);
    V.strip(pb, n, Math.round(fw * k), Math.round(H * k)).then(u => { if (u && trk.isConnected) { trk.style.backgroundImage = `url(${u})`; trk.style.backgroundSize = `${tw}px ${H}px`; } });
    tickTL(0, len);
    if (dur <= len + .05) return;
    let d = null;
    tl.addEventListener('pointerdown', e => { e.preventDefault(); d = { x: e.clientX, t: pb.t0 || 0, on: false, id: e.pointerId }; tl.setPointerCapture?.(e.pointerId); });
    tl.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x; if (!d.on && Math.abs(dx) < 4) return;
      if (!d.on) { d.on = true; tl.classList.add('drag'); }
      d.now = Math.max(0, Math.min(dur - len, d.t - dx / pps)); place(d.now); V.scrub(d.now);
    });
    const end = async () => {
      if (!d) return; const x = d; d = null; tl.classList.remove('drag');
      if (!x.on) return;
      flush(); pb.t0 = Math.round(x.now * 100) / 100; st.vpause = false;
      if (pb.cvt == null) { try { const c = await V.capture(pb, pb.t0); Object.assign(pb, { ph: c.ph, tone: c.tone }); } catch {} }   // 커버를 안 골랐으면 새 구간의 첫 장면 (멈춘 채 그 자리라 바로 돼요)
      V.scrubEnd(true); syncFirst(); push(); draw(); if (stp) paintStp(); else paintPhotoRow();
    };
    tl.addEventListener('pointerup', end); tl.addEventListener('pointercancel', end);
  }
  // 155차 (12-02 앤드류): 단계 쓰기 타임라인 = 영상 전체 띠는 고정, 창을 끌어 옮겨요. 타임라인 = 구간 창(맨 앞에서 시작) · 커버 = 1칸 창
  function covEnd() { if (st.covT != null) { st.covT = null; V.scrubEnd(!st.vpause); } }
  function timelineW(pb, host, one) {
    const tl = $('.tlc', host), trk = $('.trk', tl), wn = $('.wn', tl), W = tl.clientWidth, H = tl.clientHeight; if (!W) return;
    const len = V.lenOf(pb), dur = Math.max(len, pb.dur || len);
    const fw = Math.max(8, Math.round(H * .56)), n = Math.max(1, Math.min(48, Math.ceil(W / fw))), k = Math.min(2, devicePixelRatio || 1);
    const ww = one ? Math.max(14, W / n) : Math.max(44, W * len / dur), room = Math.max(0, W - ww), span = one ? dur : dur - len;
    const xOf = t => span > 0 ? t / span * room : 0, tOf = x => span > 0 ? Math.max(0, Math.min(span, x / room * span)) : 0;
    const place = t => { const x = xOf(t); wn.style.cssText = `left:${x}px;width:${ww}px`; $('.sh2.l', tl).style.width = x + 'px'; $('.sh2.r', tl).style.cssText = `left:${x + ww}px;right:0`; };
    trk.style.cssText = `left:0;width:${W}px`;
    V.strip(pb, n, Math.round(fw * k), Math.round(H * k)).then(u => { if (u && trk.isConnected) { trk.style.backgroundImage = `url(${u})`; trk.style.backgroundSize = `${W}px ${H}px`; } });
    let cur = one ? (st.covT ?? pb.cvt ?? pb.t0 ?? 0) : (pb.t0 || 0); place(cur);
    if (!one) tickTL(0, len);
    if (span <= .05) return;
    let d = null;
    tl.addEventListener('pointerdown', e => {
      e.preventDefault(); tl.setPointerCapture?.(e.pointerId);
      const r = tl.getBoundingClientRect(), px = e.clientX - r.left, x0 = xOf(cur);
      const inWin = px >= x0 - 8 && px <= x0 + ww + 8;
      d = { x: e.clientX, b: inWin ? x0 : Math.max(0, Math.min(room, px - ww / 2)), id: e.pointerId, on: !inWin };
      if (!inWin) { tl.classList.add('drag'); cur = tOf(d.b); place(cur); V.scrub(cur); }
    });
    tl.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x; if (!d.on && Math.abs(dx) < 3) return;
      if (!d.on) { d.on = true; tl.classList.add('drag'); }
      cur = tOf(d.b + dx); place(cur); V.scrub(cur);
    });
    const end = async () => {
      if (!d) return; const x = d; d = null; tl.classList.remove('drag');
      if (!x.on) return;
      if (one) { st.covT = cur; st.vpause = true; return; }   // 커버: 그 장면에 멈춰 있어요 (캡처를 눌러야 커버)
      flush(); pb.t0 = Math.round(cur * 100) / 100; st.vpause = false;
      if (pb.cvt == null) { try { const c = await V.capture(pb, pb.t0); Object.assign(pb, { ph: c.ph, tone: c.tone }); } catch {} }   // 커버를 안 골랐으면 새 구간의 첫 장면
      V.scrubEnd(true); syncFirst(); push(); draw(); paintStp(); paintInfo();
    };
    tl.addEventListener('pointerup', end); tl.addEventListener('pointercancel', end);
  }
  function tickTL(t, len) {
    const wn = $('.wr .tlc:not(.one) .wn'); if (!wn || !$('.fl', wn) || $('.wr .tlc.drag')) return;
    $('.fl', wn).style.width = (t / len * 100).toFixed(1) + '%'; const n = String(Math.floor(t)); if ($('b', wn).textContent !== n) $('b', wn).textContent = n;
  }
  // 아트 포맷 배경 줄: 그림은 셔플로 바꾸고, 여기서는 그림을 꾸미는 옵션만 (지금은 노이즈 하나, 옵션이 생기면 옆 칸에)
  function paintArtRow() {
    const pb = ps().bg, on = pb.grain !== false;
    if (pb.id === 'swirl' || pb.id === 'neon' || pb.id === 'tunnel' || pb.id === 'eclipse' || pb.id === 'mesh' || pb.id === 'pixel' || pb.id === 'retro' || pb.id === 'gband' || pb.id === 'cube' || pb.id === 'ccomp' || pb.id === 'bmod' || pb.id === 'wint' || pb.id === 'spec' || pb.id === 'city' || pb.id === 'blob' || pb.id === 'lens' || pb.id === 'field' || pb.id === 'liquid' || pb.id === 'float' || pb.id === 'cloud' || pb.id === 'dotw' || pb.id === 'swarm' || pb.id === 'fold' || pb.id === 'crain' || pb.id === 'orb' || pb.id === 'valley' || pb.id === 'glyph' || pb.id === 'gshape' || pb.id === 'plasma' || pb.id === 'smear' || pb.id === 'pwave' || pb.id === 'seafield' || pb.id === 'mist' || pb.id === 'segflow' || pb.id === 'rail') return paintSwirlRow();
    row2.className = 'st2 g6';
    row2.innerHTML = `${dimBtn(pb)}<button class="k" data-x="grain" aria-label="노이즈">${ic(on ? 'grain' : 'nograin')}</button><span></span><span></span><span></span><span></span><span></span><span></span>`;
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    dimOn(pb, paintArtRow);
    const b = $('[data-x=grain]', row2);
    b.onclick = () => { flush(); if (on) pb.grain = false; else delete pb.grain; syncFirst(); push(); draw(); paintArtRow(); pop(on ? '노이즈 끔' : '노이즈 켬', null, pgLab()); };
  }
  // 라이트 스월 · 네온 플로우 배경 줄 (99 · 100차): 딤 · 노이즈 · 색 칩 (소용돌이 20 · 네온 10). 칩을 고르면 색 고정 · 셔플은 모양만, 한 번 더 누르면 풀려서 셔플마다 색도
  function paintSwirlRow() {
    const id = ps().bg.id, PALS = () => PALS_OF(id);   // 101차: 라이트 터널도 같은 줄
    const chipBg = c => CHIP_BG(id, c);
    const pb = ps().bg, on = pb.grain !== false, keep = $('.swp', row2)?.scrollLeft;
    row2.className = 'st2 g6 bgr swr';
    row2.innerHTML = `${dimBtn(pb)}<button class="k" data-x="grain" aria-label="노이즈">${ic(on ? 'grain' : 'nograin')}</button>
      <div class="swp">${PALS().map((c, i) => `<button class="k sw ${pb.pal === i ? 'sel' : ''}" data-p="${i}" aria-label="${c[0]}" style="background:${chipBg(c)}"></button>`).join('')}<span class="end"></span></div>`;
    const sw = $('.swp', row2), sel = $('.sel', sw);
    if (keep != null) sw.scrollLeft = keep; else if (sel) sw.scrollLeft = Math.max(0, sel.offsetLeft - sw.offsetLeft);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    dimOn(pb, paintSwirlRow);
    $('[data-x=grain]', row2).onclick = () => { flush(); if (on) pb.grain = false; else delete pb.grain; syncFirst(); push(); draw(); paintSwirlRow(); pop(on ? '노이즈 끔' : '노이즈 켬', null, pgLab()); };
    $$('[data-p]', row2).forEach(t => t.onclick = () => {
      flush(); const i = +t.dataset.p, off = pb.pal === i;
      if (off) delete pb.pal; else pb.pal = i;
      syncFirst(); push(); draw(); paintSwirlRow(); pop(off ? '셔플마다 바뀌어요' : PALS()[i][0], null, '배경색');
    });
  }
  // 딤: 약 → 중 → 강 (아이콘 = 네모가 칠해지는 만큼). 글이 또렷해져요
  const DIMN = { 1: '약', 2: '중', 3: '강' };
  // 노이즈: 끔 → 약 → 중 → 강 (딤처럼). 사진은 사진에 구워 넣고, 색 배경은 고운 점을 한 겹 깔아요
  const grainBtn = pb => { const gl = grainLv(pb); return `<button class="k" data-x="grain" aria-label="노이즈">${ic(gl ? 'gr' + gl : 'nograin')}</button>`; };
  const grainOn = (pb, repaint) => { $('[data-x=grain]', row2).onclick = () => { flush(); const n = (grainLv(pb) + 1) % 4; if (n) pb.grain = n; else delete pb.grain; syncFirst(); push(); draw(); repaint(); pop(n ? DIMN[n] : '끔', null, ['노이즈', pgLab()].filter(Boolean).join(' · ')); }; };
  const dimBtn = pb => `<button class="k" data-x="dim" aria-label="딤">${ic('d' + dimLv(pb.dim))}</button>`;
  const dimOn = (pb, repaint) => { $('[data-x=dim]', row2).onclick = () => { flush(); const n = dimLv(pb.dim) % 3 + 1; pb.dim = n === 1 ? 'dark' : 'd' + n; syncFirst(); push(); draw(); repaint(); pop(DIMN[n], null, ['딤', pgLab()].filter(Boolean).join(' · ')); }; };
  // 배경 줄(디자인 템플릿, 91차): 컬러칩(직접 색) · 색 조합 14개. 칩을 고르면 색은 그대로 두고 셔플은 표시만 바꿔요.
  // 고른 칩을 한 번 더 누르면 풀려서 다시 셔플마다 색도 바뀌어요
  function paintComboRow() {
    const keep = $('.swp', row2)?.scrollLeft, own = isHex(card.pal);
    row2.className = 'st2 g6 bgr cbr';
    row2.innerHTML = `<button class="k hue ${own ? 'sel' : ''}" data-x="hue" aria-label="직접 색"><i></i></button>
      <div class="swp">${CMB.map((c, i) => `<button class="k sw ${card.pal === i ? 'sel' : ''}" data-p="${i}" aria-label="${c[0]}" style="background:${c[1]}"></button>`).join('')}<span class="end"></span></div>`;
    const sw = $('.swp', row2), sel = $('.sel', sw);
    if (keep != null) sw.scrollLeft = keep; else if (sel) sw.scrollLeft = Math.max(0, sel.offsetLeft - sw.offsetLeft);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $('[data-x=hue]', row2).onclick = () => { st.tab = 'hue'; paintRow2(); };
    $$('[data-p]', row2).forEach(t => t.onclick = () => {
      flush(); const i = +t.dataset.p, off = card.pal === i;
      card.pal = off ? undefined : i; card.palPos = undefined;
      push(); draw(); paintComboRow(); pop(off ? '셔플마다 바뀌어요' : CMB[i][0], null, '배경색');
    });
  }
  // 배경 줄(글): 내 사진 · 딤 · 컬러칩(색 막대) · 색 칸(최근 직접 고른 색이 맨 앞, 옆으로 밀어요)
  function paintBgRow() {
    const pb = ps().bg, keep = $('.swp', row2)?.scrollLeft;
    row2.className = 'st2 g6 bgr';
    const isPh = pb.id === 'photo' && P.url(pb.ph), hexes = S.pref('hexes', []);
    if (!st.bset) st.bset = pb.id === 'hex' || findBg(pb.id).kind === 's' ? 's' : 'g';   // 그라데이션 ↔ 솔리드: 처음엔 고른 배경이 있는 쪽
    const sol = st.bset === 's';
    row2.innerHTML = `${f.tools.filter ? '' : `<button class="k tl ${isPh ? 'phb sel' : ''}" data-x="photo" aria-label="내 사진" ${isPh ? `style="background-image:url(${P.url(pb.ph)})"` : ''}>${isPh ? '' : ic('scene')}</button>`}${dimBtn(pb)}${grainBtn(pb)}<button class="k hue" data-x="hue" aria-label="직접 색"><i></i></button><button class="k bset ${sol ? 's' : 'g'}" data-x="bset" aria-label="${sol ? '솔리드' : '그라데이션'}"><i></i></button>
      <div class="swp">${sol ? hexes.map(h => `<button class="k sw ${pb.id === 'hex' && pb.hex === h ? 'sel' : ''}" data-h="${h}" style="background:${h}"></button>`).join('') : ''}${FREE.filter(b => b.kind === st.bset).map(b => `<button class="k sw ${b.id === pb.id ? 'sel' : ''}" data-b="${b.id}" style="${b.css ? `background:${b.css}` : ''}">${b.code ? '<canvas width="88" height="88"></canvas>' : ''}</button>`).join('')}<span class="end"></span></div>`;
    $$('canvas', row2).forEach(cv => drawCode(cv, pb.seed || 1, .5));
    const sw = $('.swp', row2), sel = $('.sel', sw);
    if (keep != null) sw.scrollLeft = keep; else if (sel) sw.scrollLeft = Math.max(0, sel.offsetLeft - sw.offsetLeft);
    $$('button', row2).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    const phb = $('[data-x=photo]', row2); if (phb) phb.onclick = pickPhoto;   // 폰 사진첩(PC는 파일 찾기)이 열려요. 사진 칸을 다시 누르면 다른 사진으로
    dimOn(pb, paintBgRow); grainOn(pb, paintBgRow);
    $('[data-x=hue]', row2).onclick = () => { st.tab = 'hue'; paintRow2(); };
    $('[data-x=bset]', row2).onclick = () => { st.bset = sol ? 'g' : 's'; $('.swp', row2).scrollLeft = 0; paintBgRow(); $('.swp', row2).scrollLeft = 0; pop(KIND[st.bset]); };
    $$('[data-h]', row2).forEach(t => t.onclick = () => { flush(); clearPhoto(pb); pb.id = 'hex'; pb.hex = t.dataset.h; syncFirst(); push(); draw(); paintBgRow(); pop('직접 색', null, pgLab()); });
    $$('[data-b]', row2).forEach(t => t.onclick = () => { flush(); clearPhoto(pb); delete pb.hex; delete pb.pos; pb.id = t.dataset.b; if (!pb.seed) pb.seed = newSeed(); syncFirst(); push(); draw(); paintBgRow(); const b = findBg(pb.id); pop(b.name, null, [pgLab(), KIND[b.kind]].filter(Boolean).join(' · ')); });
  }

  /* 내 사진 배경: 고른 사진이 보고 있는 장의 배경으로. 색 칸을 누르면 사진이 빠져요 */
  const clearPhoto = b => { ['src', 'ph', 'x', 'y', 'z', 'w', 'h', 'tone', 'vd', 'dur', 't0', 'cvt', 'hex', 'pos'].forEach(k => delete b[k]); };
  const picker = document.createElement('input'); picker.type = 'file'; picker.accept = f.tools.filter || f.tools.video ? 'image/*,video/*' : 'image/*'; picker.hidden = true; wr.appendChild(picker);   // 포토 포맷은 영상도
  function pickPhoto() { picker.value = ''; picker.click(); }
  picker.onchange = () => usePhoto(picker.files?.[0]);
  // PC: 사진 파일을 카드 위에 끌어다 놓거나 붙여 넣어도 그 장의 사진으로 (사진을 쓰는 포맷만)
  if (f.tools.filter || f.tools.photo) {
    const fileOf = dt => [...(dt?.files || [])].find(x => /^image\//.test(x.type) || ((f.tools.filter || f.tools.video) && (/^video\//.test(x.type) || /\.(mov|mp4|m4v|webm)$/i.test(x.name))));
    const pgAt = e => { const pg = e.target.closest?.('.pg'); if (pg && el?.contains(pg)) st.pg = +pg.dataset.i || 0; };
    const hasFile = e => [...(e.dataTransfer?.types || [])].includes('Files');
    wr.addEventListener('dragover', e => { if (!hasFile(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; stage.classList.add('drop'); });
    wr.addEventListener('dragleave', e => { if (!wr.contains(e.relatedTarget)) stage.classList.remove('drop'); });
    wr.addEventListener('drop', e => { stage.classList.remove('drop'); if (!hasFile(e)) return; e.preventDefault(); const fl = fileOf(e.dataTransfer); if (!fl) return pop('사진을 열지 못했어요'); pgAt(e); usePhoto(fl); });
    const onPaste = e => { if (!wr.isConnected) return removeEventListener('paste', onPaste, true); if (e.target.closest?.('input, textarea')) return; const fl = fileOf(e.clipboardData); if (!fl) return; e.preventDefault(); e.stopImmediatePropagation(); usePhoto(fl); };
    addEventListener('paste', onPaste, true);
  }
  async function usePhoto(file) {
    if (!file) return;
    let vid = (/^video\//.test(file.type) || /\.(mov|mp4|m4v|webm|3gp|hevc)$/i.test(file.name)) && !!(f.tools.filter || f.tools.video);   // 아이폰은 종류(type)가 빈 채로 올 때가 있어요
    let busy = 0; const wait = () => { pop('영상 읽는 중…'); busy = setInterval(() => pop('영상 읽는 중…'), 1000); };   // 다 읽을 때까지 위에 계속
    try {
      if (vid) wait();
      let p;
      if (vid) p = await V.add(file);
      else try { p = await P.add(file); } catch (e) { if (!(f.tools.filter || f.tools.video) || /^image\//.test(file.type)) throw e; vid = true; wait(); p = await V.add(file); }   // 사진으로 안 열리면 영상으로 한 번 더
      clearInterval(busy);
      const pb = ps().bg || (ps().bg = {});   // 디자인 템플릿(타이프라이터)은 배경 칸이 없던 카드 (96차)
      flush(); clearPhoto(pb); Object.assign(pb, { id: 'photo', ...p, x: 50, y: 50 }); if (!pb.dim || stp) pb.dim = stp ? 'd0' : 'dark';   // 155차: 단계 쓰기는 딤 끔으로 시작
      if (f.tools.filter && st.tab !== 'filter') st.tab = 'img';
      if (stp) { st.tab = vid ? 'vid' : 'img'; st.item = vid ? 'tl' : 'filter'; }
      if (B4) { st.tab = 'bgx'; st.g = vid ? 'vpick' : st.g === 'pick' || efS ? 'pick' : 'flt'; st.item = vid ? 'tl' : st.g === 'pick' ? 'pick' : posS ? 'look' : 'filter'; st.mp = false; }   // 174-1차: 사진 칸에서 골랐으면 사진 칸에 그대로
      if (f.tools.look && !B4) { st.tab = posS && vid && !efS ? 'vid' : 'img'; if (stp) st.item = efS ? (vid ? 'mvd' : 'mph') : vid ? 'tl' : 'look'; }   // 잡지 표지: 사진 · 룩 줄 (166차 단계 쓰기: 영상이면 타임라인)   // 고른 뒤엔 이미지 줄 (필터 · 영상 칸)
      if (vid) st.vpause = false;
      syncFirst(); push(); draw(); paintRow2(); pop(vid ? '내 영상' : '내 사진', null, pgLab());
    } catch (e) { clearInterval(busy); console.error(e); pop(vid ? '영상을 열지 못했어요' : '사진을 열지 못했어요', null, vid ? String(e?.message || e).slice(0, 40) : null); }   // 원인을 작게 (고칠 때 보려고)
  }
  // 스타일 보기에서 카드를 끌면 사진이 따라 움직여요 (보일 부분 고르기). 남는 쪽(가로 · 세로)으로만 움직이고,
  // 가로로 남는 사진은 끝까지 간 뒤 더 밀면 옆 장으로 넘어가요
  let efT = 0; const efFit = () => { if (efT) return; efT = requestAnimationFrame(() => { efT = 0; if (el) fitCard(el, vc()); }); };   // 173-4차 이펙트: 사진을 옮기는 동안 빛 캔버스를 다시 그려요
  function photoPan() {
    let d = null;
    stage.addEventListener('pointerdown', e => {
      if (typingNow() || st.panel || !el || (stp && st.step !== 2)) return;
      const pg = e.target.closest?.('.pg'); if (!pg || !el.contains(pg)) return;
      const i = +pg.dataset.i, pb = ps(i).bg; if (pb.id !== 'photo' || !pb.w) return;
      const W = pg.offsetWidth, H = tileH(pg), k = Math.max(W / pb.w, H / pb.h) * zoomOf(pb);
      d = { i, pb, pg, x0: e.clientX, y0: e.clientY, x: pb.x ?? 50, y: pb.y ?? 50, sx: pb.w * k - W, sy: pb.h * k - H, on: false, over: 0, id: e.pointerId, mouse: e.pointerType === 'mouse' };
      if (d.mouse) e.preventDefault();   // PC: 누르자마자 글쓰기로 넘어가지 않게. 끌지 않고 떼면 그 자리에 커서를 놓아요
    });
    stage.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.on) {
        if (Math.hypot(dx, dy) < 8) return;
        const ax = zoomOf(d.pb) > 1 ? 'xy' : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';   // 키운 사진은 아래위 · 옆 함께
        if (ax !== 'xy' && (ax === 'x' ? d.sx : d.sy) < 2) { d = null; return; }   // 그쪽으로 남는 게 없으면 원래대로(옆 장 넘기기 · 스크롤)
        d.on = ax; stage.setPointerCapture?.(e.pointerId); pop('사진 위치');
      }
      e.preventDefault();
      const clamp = v => Math.max(0, Math.min(100, v));
      if (d.on !== 'y' && d.sx >= 2) { const v = d.x - dx / d.sx * 100; d.pb.x = clamp(v); d.over = v < 0 ? -v / 100 * d.sx : v > 100 ? -(v - 100) / 100 * d.sx : 0; }
      if (d.on !== 'x' && d.sy >= 2) d.pb.y = clamp(d.y - dy / d.sy * 100);
      $$('.bgi.ph', d.pg).forEach(bgi => { bgi.style.backgroundPosition = `${d.pb.x ?? 50}% ${d.pb.y ?? 50}%`; });
      if (efS) efFit();
    }, { passive: false });
    const end = e => {
      if (!d) return; const x = d; d = null;
      if (!x.on) {
        if (!rich) return;
        if (cap && e.type === 'pointerup') return caretEnd();   // 아트 · 포스터: 카드를 누르면 아래 칸으로
        if (x.mouse && e.type === 'pointerup') { const body = $('.body', x.pg), r = document.caretRangeFromPoint?.(e.clientX, e.clientY); body.focus(); if (r && body.contains(r.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
        return;
      }
      const t = x.over > 60 ? x.i - 1 : x.over < -60 ? x.i + 1 : -1;
      st.panJust = true; setTimeout(() => { st.panJust = false; }, 0);
      syncFirst(); push();
      if (t >= 0 && card.pages && t < card.pages.length) { st.pg = t; scrollToPage(t); }
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    // 끄는 동안 카드가 옆으로 넘어가거나 글이 눌리지 않게
    stage.addEventListener('click', e => { if (st.panJust) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  // 글 자유 배치 (11-04): 스타일 보기에서 글을 끌면 어디든 놓여요 (가장자리 6%는 비워요). 가운데 선 근처에선 자석처럼 붙고,
  // 9:16은 안전 영역 선(위 13% · 아래 78%)에도 살짝 붙어요. 붙을 때만 안내 선이 보여요. 서식의 좌우 · 위아래를 누르면 정해진 자리로 돌아가요
  function hintGrid() {   // 176-2차: 자유를 누르면 격자를 잠깐 보여 줘요
    const pg = el && $(`.pg[data-i="${st.pg || 0}"]`, el) || el && $('.pg', el); if (!pg) return;
    $('.gds.hint', pg)?.remove(); const g = document.createElement('div'); g.className = 'gds hint'; const GP = [33.333, 50, 66.667];
    g.innerHTML = GP.map(x => `<span class="gl v${x === 50 ? ' c' : ''}" style="left:${x}%"></span><span class="gl h${x === 50 ? ' c' : ''}" style="top:${x}%"></span>`).join('');
    pg.appendChild(g); setTimeout(() => g.classList.add('out'), 900); setTimeout(() => g.remove(), 1400);
  }
  function textDrag() {
    let d = null;
    const textRect = b => {   // 174-2차: 글자만 감싼 상자 (줄 div · 제목 블록 폭이 카드 폭이라 오른쪽으로 못 가던 것)
      let L = 1e9, T = 1e9, R = -1e9, B = -1e9; const r = document.createRange(), w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      const add = q => { if (!q.width && !q.height) return; L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom); };
      for (let n; (n = w.nextNode());) { if (!n.nodeValue.trim()) continue; r.selectNodeContents(n); for (const q of r.getClientRects()) add(q); }
      b.querySelectorAll('.stk,img').forEach(e => add(e.getBoundingClientRect()));
      if (R < L) { const q = b.getBoundingClientRect(); return q; }
      return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T };
    };
    stage.addEventListener('pointerdown', e => {
      if (typingNow() || st.panel || !el || (stp && st.step !== 2)) return;
      if (B4 && (ps().align?.x == null || mpgNow())) return;   // 176-2차: 자유를 고른 뒤에만 끌어요
      const b = e.target.closest?.('.body') || e.target.closest?.('.ttl')?.parentElement?.querySelector('.body'), pg = b?.closest('.pg'); if (!b || !pg || !el.contains(pg) || pg.classList.contains('long')) return;
      if (!b.textContent.trim() && !b.querySelector('.stk') && !pg.querySelector('.ttl')) return;
      e.stopPropagation();   // 사진 끌기보다 글이 먼저
      const tx = b.closest('.tx'), W = pg.offsetWidth, a = ps(+pg.dataset.i).align || {};
      d = { pg, tx, b, i: +pg.dataset.i, W, x0: e.clientX, y0: e.clientY, dx: +a.x || 0, dy: +a.y || 0, on: false, id: e.pointerId, mouse: e.pointerType === 'mouse' };
      if (d.mouse) e.preventDefault();
    }, true);
    stage.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const mx = e.clientX - d.x0, my = e.clientY - d.y0;
      if (!d.on) {
        if (Math.hypot(mx, my) < 8) return;
        d.on = true; stage.setPointerCapture?.(e.pointerId);
        d.tx.classList.add('fr');   // 174-1차: 날짜 줄을 먼저 빼고 재요 (옮기는 동안 글 자리가 날짜만큼 튀지 않게)
        const pr = d.pg.getBoundingClientRect(), t0 = textRect(d.b), tq = (q => q && textRect(q))($('.ttl', d.tx)), on1 = d.b.textContent.trim() && !el.classList.contains('non');   // 157차: 제목 + 내용 한 덩어리
        const tr = tq ? (on1 ? { left: Math.min(t0.left, tq.left), top: Math.min(t0.top, tq.top), width: Math.max(t0.right, tq.right) - Math.min(t0.left, tq.left), height: Math.max(t0.bottom, tq.bottom) - Math.min(t0.top, tq.top) } : tq) : t0;
        d.pr = pr; d.base = { l: tr.left - pr.left - d.dx * d.W / 100, t: tr.top - pr.top - d.dy * d.W / 100, w: tr.width, h: tr.height };   // 옮기기 전 자리 (px)
        d.g = document.createElement('div'); d.g.className = 'gds';   // 174차: 3등분 격자 + 가운데 십자 (끄는 동안만)
        const GP = [33.333, 50, 66.667];
        d.g.innerHTML = GP.map(x => `<span class="gl v${x === 50 ? ' c' : ''}" style="left:${x}%"></span><span class="gl h${x === 50 ? ' c' : ''}" style="top:${x}%"></span>`).join('') + GP.flatMap(x => GP.map(y => `<span class="gp" data-p="${x},${y}" style="left:${x}%;top:${y}%"></span>`)).join('');
        d.pg.appendChild(d.g);
        wr.classList.add('drag');
      }
      e.preventDefault();
      const W = d.W, H = d.pr.height, m = W * .06, bs = d.base, k = 100 / W;
      let l = bs.l + d.dx * W / 100 + mx, t = bs.t + d.dy * W / 100 + my;
      const dq = d.dq ??= (() => { const e = $('.dt', d.tx); if (!e) return { t: 0, b: 0 }; const r = e.getBoundingClientRect(), pr = d.pr, g = W * .03; return { t: e.classList.contains('dup') ? r.bottom - pr.top + g : 0, b: e.classList.contains('ddn') ? pr.bottom - r.top + g : 0 }; })();   // 174-1차: 날짜 줄과 겹치지 않게
      l = Math.max(m, Math.min(W - m - bs.w, l)); t = Math.max(Math.max(m, dq.t), Math.min(H - Math.max(m, dq.b) - bs.h, t));
      // 174차 (12-04 앤드류): 선이 아니라 만나는 점에만, 아주 가까울 때만 붙어요 (전엔 폭 3% 안이면 가운데 선에 끌려갔어요)
      const thr = Math.max(4, W * .015), cx = l + bs.w / 2, cy = t + bs.h / 2; let hit = '';
      for (const px of [1 / 3, .5, 2 / 3]) for (const py of [1 / 3, .5, 2 / 3]) if (Math.abs(cx - W * px) < thr && Math.abs(cy - H * py) < thr) { l = W * px - bs.w / 2; t = H * py - bs.h / 2; hit = [px, py].map(v => (v * 100).toFixed(3).replace(/\.?0+$/, '')).join(','); }
      $$('.gp', d.g).forEach(g => g.classList.toggle('on', !!hit && g.dataset.p.split(',').map(Number).every((v, i) => Math.abs(v - +hit.split(',')[i]) < .01)));
      d.nx = +((l - bs.l) * k).toFixed(2); d.ny = +((t - bs.t) * k).toFixed(2);
      d.tx.style.setProperty('--dx', d.nx); d.tx.style.setProperty('--dy', d.ny); d.tx.classList.add('fr');   // 174-1차: 날짜 줄은 제자리
    }, { passive: false });
    const end = e => {
      if (!d) return; const x = d; d = null;
      if (!x.on) {
        if (!rich) return;   // 173-3차 이펙트: 누르기만 하면 아무것도
        if (cap && e.type === 'pointerup') return caretEnd();
        if (x.mouse && e.type === 'pointerup') { const r = document.caretRangeFromPoint?.(e.clientX, e.clientY); x.b.focus(); if (r && x.b.contains(r.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
        return;
      }
      x.g.remove(); wr.classList.remove('drag');
      st.panJust = true; setTimeout(() => { st.panJust = false; }, 0);
      const a = ps(x.i).align || { h: 'l', v: 'm' };
      ps(x.i).align = { ...a, x: x.nx ?? x.dx, y: x.ny ?? x.dy }; syncFirst(); push(); pop(B4 ? '자유' : '글 위치', null, B4 ? '글 위치' : pgLab());
      if (B4 && st.tab === 'fmt' && st.item === 'tpos') paintStp();
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  }
  if (rich || efS) { textDrag(); photoPan(); photoPinch(); }   // 173-3 · 173-4차 이펙트: 글 끌어서 옮기기 · 사진 · 영상 옮기기 · 두 손가락 확대
  // 사진 칸 높이 (긴 장도 사진은 한 장 크기)
  function tileH(pg) { return $('.bgi.ph', pg)?.offsetHeight || pg.offsetHeight; }
  // 두 손가락으로 벌리면 사진 · 영상이 커져요 (꽉 채운 크기 ~ 2배). 줄이면 꽉 채운 크기까지. PC는 트랙패드 핀치(ctrl + 휠)
  function photoPinch() {
    let p = null;
    const at = t => { const pg = t.target.closest?.('.pg'); if (!pg || !el?.contains(pg) || typingNow() || st.panel || (stp && st.step !== 2)) return null; const i = +pg.dataset.i, pb = ps(i).bg; return pb.id === 'photo' && pb.w ? { i, pg, pb } : null; };
    const dist = ts => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    const set = (q, z) => {
      q.pb.z = Math.round(Math.max(1, Math.min(2, z)) * 100) / 100; if (q.pb.z === 1) delete q.pb.z;
      const css = zoomCss(q.pb, arOf(card)), bs = (/background-size:([^;]+)/.exec(css) || [])[1] || '';
      $$('.bgi.ph', q.pg).forEach(b => { b.style.backgroundSize = bs; });
      if (efS) efFit();
      pop(`${zoomOf(q.pb).toFixed(1)}배`, null, '사진 크기');
    };
    stage.addEventListener('touchstart', e => {
      if (e.touches.length !== 2) return;
      const q = at(e); if (!q) return;
      p = { ...q, d0: dist(e.touches), z0: zoomOf(q.pb) }; flush();
    }, { passive: true });
    stage.addEventListener('touchmove', e => { if (!p || e.touches.length !== 2) return; e.preventDefault(); set(p, p.z0 * dist(e.touches) / p.d0); }, { passive: false });
    const end = e => { if (!p || e.touches.length >= 2) return; p = null; st.panJust = true; setTimeout(() => { st.panJust = false; }, 0); syncFirst(); push(); draw(); };
    stage.addEventListener('touchend', end); stage.addEventListener('touchcancel', end);
    stage.addEventListener('gesturestart', e => { if (p) e.preventDefault(); });   // 아이폰: 화면 확대가 아니라 사진 확대로
    let wt = 0;
    stage.addEventListener('wheel', e => {
      if (!e.ctrlKey) return; const q = at(e); if (!q) return;
      e.preventDefault(); if (!wt) flush(); set(q, zoomOf(q.pb) * Math.exp(-e.deltaY / 100));
      clearTimeout(wt); wt = setTimeout(() => { wt = 0; syncFirst(); push(); draw(); }, 250);
    }, { passive: false });
  }
  // 손가락 끌기를 브라우저가 가져가지 않게: 사진이 세로로 남으면 세로 끌기는 우리 몫(가로는 장 넘기기), 가로로 남으면 그 반대
  function panAxes() {
    if (!(rich || efS) || !el) return;
    const style = !typingNow() && !st.panel;
    $$('.pg', el).forEach(pg => {
      const pb = ps(+pg.dataset.i).bg; let ta = '';
      if (style && pb.id === 'photo' && pb.w) {
        const W = pg.offsetWidth, H = tileH(pg), k = Math.max(W / pb.w, H / pb.h) * zoomOf(pb);
        ta = zoomOf(pb) > 1 ? 'none' : pb.h * k - H > 2 ? 'pan-x' : pb.w * k - W > 2 ? 'pan-y' : '';   // 키운 사진은 끌기 모두 우리 몫 (끝에서 더 밀면 옆 장)
      }
      pg.style.touchAction = ta;
    });
  }

  /* 이모티콘 판: 키보드 자리에 같은 높이로 열려요. 도구 줄은 제자리 */
  function openPanel(k) {
    const s = getSelection(), b = s.rangeCount && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement)?.closest?.('.wr .body');
    if (b) st.sel = { i: pageOf(b), ab: offsetsOf(b, s.getRangeAt(0)) };
    st.panel = k; st.insR = null; clearTimeout(st.waitT); st.waitKb = false;
    root.classList.add('pan'); wr.classList.toggle('dsel', k === 'date'); applySize();
    document.activeElement?.blur?.();
    paintPanel(); mode();
  }
  function closePanel(toKeyboard) {
    st.panel = null; panel.innerHTML = ''; wr.classList.remove('dsel');
    // 키보드가 다 올라올 때까지 빈 자리를 남겨 둬요 (도구 줄이 내려갔다 올라오지 않게)
    if (toKeyboard) { st.waitKb = true; st.waitT = setTimeout(endWait, 900); caretAtSel(); }
    else if (document.activeElement?.matches?.('.wr .body, .wr input')) { st.waitKb = true; st.waitT = setTimeout(endWait, 900); }
    else endWait();
    mode();
  }
  function endWait() { clearTimeout(st.waitT); st.waitKb = false; if (!st.panel) root.classList.remove('pan'); applySize(); mode(); }
  function caretAtSel() {
    const b = st.sel && bodies()[st.sel.i]; if (!b) return caretEnd(st.pg);
    if (st.insR && b.contains(st.insR.startContainer)) { b.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(st.insR); return; }   // 넣은 이모티콘 바로 뒤
    b.focus({ preventScroll: true }); setCaret(b, st.sel.ab);
  }
  const paintPanel = () => st.panel === 'date' ? panelDate() : panelEmo();

  // 날짜 판: 한 달 달력. 고른 날 = 흰 둥근 네모, 오늘 = 테두리, 앞으로 올 날은 흐리게(못 골라요)
  function panelDate() {
    const [y, m] = st.calM.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), today = S.today();
    const iso = d => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push('<span></span>');
    for (let d = 1; d <= n; d++) { const v = iso(d); cells.push(`<button class="d ${v === card.date ? 'sel' : ''} ${v === today ? 'today' : ''}" data-d="${v}" ${v > today ? 'disabled' : ''}>${d}</button>`); }
    const canNext = iso(1) < today.slice(0, 7) + '-01';
    panel.innerHTML = `<div class="cal"><div class="hd"><button class="mv" data-m="-1" aria-label="이전 달">${ic('back')}</button><b>${y}년 ${m}월</b><button class="mv nx" data-m="1" aria-label="다음 달" ${canNext ? '' : 'disabled'}>${ic('back')}</button></div>
      <div class="g7">${'일월화수목금토'.split('').map(x => `<i>${x}</i>`).join('')}${cells.join('')}</div></div>`;
    $$('button', panel).forEach(x => x.addEventListener('pointerdown', e => e.preventDefault()));
    $$('[data-m]', panel).forEach(x => x.onclick = () => { const t = new Date(y, m - 1 + +x.dataset.m, 1); st.calM = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; panelDate(); });
    $$('[data-d]', panel).forEach(x => x.onclick = () => { flush(); card.date = x.dataset.d; card.showDate = true; paintMeta(); push(); draw(); if (stp) { closePanel(true); return pop(dChk(), null, '날짜'); } closePanel(false); if (infOpen()) pi.focus({ preventScroll: true }); });
  }

  // 이모티콘: 우리 이모티콘 81개. 굵은(색) · 선(글자색). 고르면 커서 자리에 들어가고, 이어서 고르면 그 뒤에 차례로
  let emoV = S.pref('emoV', 'b');
  function panelEmo() {
    preloadAll(emoV === 'l' ? 'l' : undefined);
    const url = n => `../stickers/${emoV === 'l' ? 'line' : 'kept'}/${n}.svg`;
    panel.innerHTML = `<div class="pgrid"><button class="pb ${emoV === 'b' ? 'on' : ''}" data-v="b"><img class="ei" src="../stickers/kept/smile.svg" alt=""></button>
        <button class="pb ${emoV === 'l' ? 'on' : ''}" data-v="l"><span class="ei ln" style="-webkit-mask-image:url(../stickers/line/smile.svg);mask-image:url(../stickers/line/smile.svg)"></span></button></div>
      <div class="pgrid emo">${STK.map(n => `<button class="pb" data-st="${n}">${emoV === 'l' ? `<span class="ei ln" style="-webkit-mask-image:url(${url(n)});mask-image:url(${url(n)})"></span>` : `<img class="ei" src="${url(n)}" alt="" loading="lazy">`}</button>`).join('')}</div>`;
    $$('[data-v]', panel).forEach(x => { x.addEventListener('pointerdown', e => e.preventDefault()); x.onclick = () => { emoV = x.dataset.v; S.setPref('emoV', emoV); panelEmo(); }; });
    $$('[data-st]', panel).forEach(x => { x.addEventListener('pointerdown', e => e.preventDefault()); x.onclick = () => insertSticker(x.dataset.st); });
  }
  function insertSticker(name) {
    const i = st.sel ? st.sel.i : st.pg, b = cap ? cf('title') : bodies()[i]; if (!b) return;   // 아트: 이모티콘은 제목글(카드 글)에
    flush();
    let r = st.insR && b.contains(st.insR.startContainer) ? st.insR : st.sel && !cap ? rangeAt(b, ...st.sel.ab) : null;
    if (!r) { r = document.createRange(); r.selectNodeContents(b); }
    r.collapse(false);
    const s = document.createElement('span'); s.className = 'stk'; s.dataset.st = name; if (emoV === 'l') s.dataset.v = 'l';
    r.insertNode(s); hydrate(b);
    // 커서는 이모티콘 뒤 글자 칸 안에 둬요. 그림 바로 옆(글자 칸 밖)에서 한글을 조합하면 글자가 두 번 찍혀요
    let t = s.nextSibling;
    if (!t || t.nodeType !== 3 || !t.length) { t = document.createTextNode('\u200B'); s.after(t); }
    const after = document.createRange(); after.setStart(t, t.data[0] === '\u200B' ? 1 : 0); after.collapse(true); st.insR = after;
    if (!st.sel) st.sel = { i, ab: [0, 0] };
    if (cap) { capTyped(b); return push(); }
    if (rich) card.pages[i] = clean(b.innerHTML); else { card.html = clean(b.innerHTML); capH(); draw(); }   // 178-2차: 이펙트(한 장 글)에도 이모티콘
    el.classList.toggle('empty', !hasText()); fitCard(el, vc()); count(); push();
    requestAnimationFrame(() => { const rc = s.getBoundingClientRect(), box = stage.getBoundingClientRect(); if (rc.bottom > box.bottom - 16) stage.scrollTop += rc.bottom - box.bottom + 24; else if (rc.top < box.top) stage.scrollTop -= box.top - rc.top + 16; });
  }



  /* ===== 153차 (12-02 앤드류): 기본 글쓰기 3단계 — 1 글쓰기(키보드) · 2 꾸미기(키보드 없이) · 3 완료.
     위 바(✕ · 이전 · 다음), 정보창 2줄(1줄 흰색 = 정한 값, 2줄 회색 = 지금 하는 곳), 아래 칸은 키보드 높이 그대로 ===== */
  function goStep(n, first) {
    if (!stp) return;
    flush();
    if (wr.classList.contains('aiw2')) aiClose(true);
    if (st.panel) closePanel(false);
    chkDone(true);
    if (st.hi > 0) st.dirty = true;   // 앞 단계에서 바꾼 게 있으면 (✕ 때 물어봐요)
    const prev = st.step; st.step = n;
    st.hist = [clone(card)]; st.hi = 0;   // ↶ ↷ 는 단계마다 따로
    wr.classList.remove('s1', 's2', 's3'); wr.classList.add('s' + n);
    $('.wzt [data-a=ok]').textContent = n === 3 ? '완료' : '다음';
    st.hold = n === 1;
    if (n !== 1 && typingNow()) document.activeElement.blur();
    if (n !== 1) remeasure();   // 155-1: 키보드가 내려간 뒤 높이를 다시 재요 (아이폰이 늦게 알려 줘서 아래가 비던 것)
    if (n === 2 && !st.tab || !STABS.includes(st.tab)) { st.tab = 'fmt'; st.item = defItem('fmt'); }
    if (n === 2 && !st.item) st.item = defItem(st.tab);
    if (n === 3) f?.replay?.(card);   // 190차: 전개형 이펙트는 3/3에서 한 번 더 펼쳐요
    mode(); sizeCard(); draw(); paintStp(); paintChk(); paintInfo(); tools(); artLoop(n === 3);
    if (n === 1 && !first) caretEnd(st.pg);
    if (n !== 1) [80, 400, 800].forEach(ms => setTimeout(() => { if (!gone && st.step === n) sizeCard(); }, ms));
    if (prev !== n && !first) stage.scrollTop = 0;
  }
  // 178차 (12-09 앤드류): 3/3 완료는 홈에서 보일 모습 그대로 = 아트 배경도 움직여요 (홈 피드와 같은 초당 30번)
  let artA = 0; const artT0 = performance.now();
  function artLoop(on) {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (artA) cancelAnimationFrame(artA); artA = 0; return; }
    if (artA) return;
    let k = 0;
    const tick = now => {
      if (gone || st.step !== 3) { artA = 0; return; }
      artA = requestAnimationFrame(tick);
      if (k++ % 2 || document.hidden) return;
      $$('canvas.bgc', stage).forEach(cv => cv.width && drawCode(cv, +cv.dataset.seed, +cv.dataset.shift || 0, (now - artT0) / 1000 + .01));
    };
    artA = requestAnimationFrame(tick);
  }
  function stpInit() {
    wr.classList.add('s' + st.step);
    $('[data-a=prev]').onclick = () => { if (st.step > 1) goStep(st.step - 1); else $('[data-a=back]').click(); };
    $('[data-a=prev]').addEventListener('pointerdown', e => { if (st.step === 1) return; e.preventDefault(); });
    $('.wzs [data-a=save]').onclick = () => { flush(); saveCard(clone(card)); };
    $('.wzs [data-a=share]').onclick = () => { flush(); saveCard(clone(card)); };
    $('.wzs [data-a=fin]').onclick = () => $('.wzt [data-a=ok]').click();   // 155차: 아래 [완료] = 위 완료
    goStep(st.step, true);
    if (st.step === 1) requestAnimationFrame(() => caretEnd(st.pg));
  }
  const STABS = ['ratio', 'fmt', 'font', 'bg', 'img', 'vid', 'aid', 'plo', 'look', 'efx', 'bgx', 'fx', 'loc'];
  const ITEM_L = { aop: f.aopLabel || '옵션', bop: f.bopLabel || '배경', tink: '제목 색', plo: '배치', col: '컬러', pick: '사진', vpick: '영상', flt: '기본 필터', tpos: '글 위치', shuf: '셔플', aiD: 'AI 꾸미기', ...(B4 ? { tfx: '폰트 이펙트', tmo: '폰트 모션' } : {}), spd: '속도', pat: f.patLabel || '패턴', dot: f.dotLabel || '점', mph: '사진', mvd: '영상', look: f.lookLabel || '룩', mix: f.mixLabel || '섞는 방식', aX: f.mixLabel || '섞는 방식', noph: efS ? '효과만' : posS ? '사진 없이' : '지우기', delph: '지우기', aK: '제목 색', apal: '색', aC: posS ? f.lookLabel || '룩' : '색', aL: posS ? '배치' : dsg ? '모양' : '구도', aM: '모션', aF: '효과', cmb: '색 조합', al: '정렬', cover: '커버', ...(B4 ? {} : { tfx: '효과', tmo: '모션' }), size: '크기', lh: '줄간격', h: '좌우', v: '위아래', bold: '굵게', ink: '글자색', lay: '배치', sol: '단색', gra: '그라데이션', hue: '선택 컬러', dim: '딤', grain: '노이즈', filter: '필터', tl: '타임라인' };
  if (efS && f.bopts) ITEM_L.flt = f.bopLabel || '배경';   // 247차: 기본 필터 자리 = 템플릿 배경 옵션
  const bgKind = pb => pb?.id === 'photo' ? (pb.vd ? 'vid' : 'img') : pb?.id === 'hex' ? (pb.pos != null ? 'hue' : 'sol') : findBg(pb?.id || '').kind === 's' ? 'sol' : 'gra';
  const FGRP = ['고딕', '명조', '손글씨', '개성'];
  const hasPh = () => { const pb = ps().bg || {}; return pb.id === 'photo' && !!srcOf(pb); };
  const leafOf = g => g === 'col' && artS ? 'apal' : g === 'aiD' ? null : g === 'col' && dsg ? (isHex(card.pal) ? 'hue' : 'cmb') : g === 'col' ? (b => b === 'img' || b === 'vid' ? 'gra' : b)(bgKind(ps().bg)) : g === 'flt' ? (efS && f.bopts ? 'bop' : poS ? 'look' : hasPh() ? 'filter' : 'dim') : g === 'vpick' ? (ps().bg?.vd && hasPh() ? 'tl' : 'vpick') : g === 'pick' ? 'pick' : g === 'tfx' ? 'tfx' : g === 'tmo' ? 'tmo' : g === 'tink' ? 'tink' : g === 'look' || g === 'mix' || g === 'spd' || g === 'pat' || g === 'dot' || g === 'aop' ? g : null;
  function defItem(k) {
    if (B4) {   // 174차: 2줄 묶음(st.g) → 3줄 고르기(st.item) → 4줄
      st.mp = false;
      if (k === 'bgx' && efS) { st.g = ps().bg?.vd && hasPh() ? 'vpick' : 'pick'; return leafOf(st.g); }   // 178차 이펙트: 사진 · 영상
      if (k === 'bgx' && posS) { st.g = ps().bg?.vd && hasPh() ? 'vpick' : 'flt'; return leafOf(st.g); }   // 177차 포스터: 룩부터
      if (k === 'bgx') { const pb = ps().bg || {}; st.g = dsg || !hasPh() ? 'col' : hasPh() ? (pb.vd ? 'vpick' : 'flt') : 'col'; return leafOf(st.g); }
      if (k === 'fx' && el?.classList.contains('mpg') && !dsg) { st.g = null; return null; }   // 176-5차: 글이 2장 이상이면 아무것도 열지 않아요
      if (k === 'fx' && efS) { st.g = 'look'; return 'look'; }   // 178차 이펙트: 색 조합부터
      if (k === 'fx' && posS) { st.g = 'aiD'; return null; }   // 177차 포스터: AI 꾸미기부터
      if (k === 'fx') { if (dsg && NOK.has('tmo')) { st.g = null; st.mp = false; return null; } if (dsg) { st.g = 'tmo'; st.mp = true; return 'tmo'; } st.g = 'tfx'; return 'tfx'; }   // 175차 디자인: 재생 방식
      if (k === 'loc') { st.g = null; return 'lay'; }
      if (k === 'font') { st.g = fontOf(card.font).grp || '고딕'; return null; }
      st.g = null;
    }
    if (k === 'fmt') return 'size';
    if (k === 'bg' && dsg) return 'cmb';
    if (k === 'bg' && artS) return 'apal';
    if (k === 'aid') return null;
    if (k === 'bg') { const b = bgKind(ps().bg); return b === 'img' || b === 'vid' ? 'gra' : b; }
    if (k === 'efx') return 'look';
    if (k === 'img' && efS) return ps().bg?.vd ? 'mvd' : 'mph';   // 173-2차: 사진 · 영상 한 탭 (2줄 [사진][영상], 3줄 = 그 옵션)   // 173-1차: 이펙트 사진 탭 = 불러오기 · 지우기 칸만 (2줄 없이)
    if (k === 'img' && posS) return 'look';
    if (k === 'plo' || k === 'look') return null;
    if (k === 'img') return 'filter';
    if (k === 'vid') return 'tl';
    return null;
  }
  const dChk = () => { const [, m, d] = card.date.split('-').map(Number); return `${m}월 ${d}일`; };
  const SZ_L = { xs: '가장 작게', s: '작게', m: '보통', l: '크게', xl: '가장 크게' }, LH_L = { s: '좁게', m: '보통', l: '넓게' };
  const POSN = [['top', 'l', 'ptl', '위 왼쪽'], ['top', 'c', 'ptc', '위 가운데'], ['top', 'r', 'ptr', '위 오른쪽'], ['bottom', 'l', 'pbl', '아래 왼쪽'], ['bottom', 'c', 'pbc', '아래 가운데'], ['bottom', 'r', 'pbr', '아래 오른쪽']];
  // 정보창: 1줄 = 단계 · 정한 값(흰색), 2줄 = 지금 하는 곳(회색). 길면 끝이 흐려지고 옆으로 밀어 봐요
  function paintInfo() {
    if (!stp) return;
    const l1 = $('.wzi .l1'), l2 = $('.wzi .l2'); if (!l1) return;
    const pb = ps().bg || {}, n = st.step, P = [`${n}/3`];
    const chk = [dateOn(card) && '날짜', card.plOn && (card.place || '').trim() && '장소', card.sgOn && (card.signTxt || '').trim() && '서명'].filter(Boolean);
    let path = '글쓰기';
    if (n === 1) {
      if (wr.classList.contains('aiw2')) { P.push(aiSet.h && `제목 ${aiSet.h === 'kw' ? '키워드' : aiSet.h + '줄'}`, aiSet.b && `내용 ${aiSet.b}줄`, aiSet.m, aiSet.t, ...(tplW.length ? [`${tplM?.name || '템플릿'} 낱말 ${aiW().length}`] : [])); path = 'AI 글쓰기'; }
      else {
        const tt = card.tOn !== false && (card.ttl || '').trim(), nn = card.nOn !== false && cardText(card).trim();
        if (dsg) P.push(tplM?.name);
        P.push(tt && '제목', nn && '내용', `${(cardText(card) + (card.ttl || '')).replace(/\s/g, '').length}${MAXC ? '/' + MAXC : ''}자`, ...chk);
        if (st.panel === 'emo') path = '이모티콘'; else if (st.panel === 'date') path = '날짜'; else if (st.chk) path = st.chk === 'p' ? '장소' : '서명';
        else path = '글쓰기' + (document.activeElement === wti ? ' › 제목' : document.activeElement?.matches?.('.wr .body') ? ' › 내용' : '') + (card.nOn === false && card.tOn === false ? ' · 카드에 글 없음' : card.nOn === false && tt ? ' · 제목만 카드에' : card.tOn === false && cardText(card).trim() ? ' · 내용만 카드에' : '');
      }
    } else {
      const bk = bgKind(pb), BN = { sol: '단색', gra: '그라데이션', hue: '선택 컬러', img: '사진', vid: '영상' };
      if (efS) P.push(RATIOS.find(r => r[0] === (card.ratio || '45'))[1], tplM?.name, f.lookOf(card)?.name, f.mixOf(card)?.name, f.patOf?.(card)?.name, bk === 'vid' ? '영상' : !srcOf(pb) ? f.noPhotoTag || '빛만' : pb.ph || pb.src !== f.samplePh ? '내 사진' : '샘플');   // 173차 이펙트
      else if (posS) P.push('4:5', tplM?.name, f.lookOf(card)?.name, f.layoutName[f.layoutOf(card)], f.patOf?.(card)?.name, f.dots ? '점 ' + f.dotOf(card).name : null, bk === 'vid' ? '영상' : pb.src && !/tpl\/\w+\/sample\./.test(pb.src) || pb.ph ? '내 사진' : '예시 사진');   // 166차 포스터
      else if (dsg) P.push(RATIOS.find(r => r[0] === (card.ratio || '45'))[1], tplM?.name, SZ_L[card.size || 'm'], card.pal == null ? '색 자동' : isHex(card.pal) ? '직접 색' : CMB[card.pal]?.[0], card.tmp && TMP.find(o => o[0] === card.tmp)?.[1]);   // 158차 디자인
      else if (artS) P.push(RATIOS.find(r => r[0] === (card.ratio || '45'))[1], tplM?.name, fontOf(card.font).name, SZ_L[card.size || 'm'], pb.pal == null ? '색 자동' : LIQ()[pb.pal]?.[0]);   // 161차 아트
      else P.push(RATIOS.find(r => r[0] === (card.ratio || '45'))[1], fontOf(card.font).name, SZ_L[card.size || 'm'], BN[bk]);
      if (!dsg && !artS && !posS && (bk === 'img' || bk === 'vid') && card.filter && card.filter !== 'none') P.push(filterOf(card.filter).name);
      if (!dsg && !posS && pb.dim && (bk === 'img' || bk === 'vid' || pb.dim !== 'dark')) P.push(`딤 ${['끔', '약', '중', '강'][dimLv(pb.dim)]}`);
      if (!dsg && !posS && grainLv(pb)) P.push(`노이즈 ${['', '약', '중', '강'][grainLv(pb)]}`);
      P.push(...chk);
      path = n === 3 ? '완료' : B4 ? [TAB_L[st.tab], st.tab === 'font' ? st.g : st.g && st.g !== st.item ? ITEM_L[st.g] : '', st.tab === 'loc' ? '' : st.mp ? '재생 방식' : st.tab === 'bgx' || st.g ? ITEM_L[st.item] : st.tab === 'fmt' ? ITEM_L[st.item] : ''].filter((x, i, a) => x && a.indexOf(x) === i).join(' › ') : [TAB_L[st.tab], ITEM_L[st.item]].filter(Boolean).join(' › ');
    }
    l1.textContent = P.filter(Boolean).join(' · ');
    if (n === 1) paintTtl();
    if (!st.popT) { l2.textContent = path; l2.classList.remove('ntc'); }
  }
  // 1단계 체크 줄: [☐ 12월 2일][☐ 장소][☐ 서명]. 네모 = 켜고 끄기, 글자 = 날짜는 달력 · 장소 · 서명은 줄 전체 입력
  const wzc = $('.wzc'), wce = $('.wce'), wcin = $('.wce input');
  const chkOn = k => k === 'd' ? dateOn(card) : k === 'p' ? !!card.plOn : !!card.sgOn;
  const chkVal = k => k === 'd' ? dChk() : k === 'p' ? (card.place || '').trim() : (card.signTxt || '').trim();
  function paintChk() {
    if (!stp) return;
    $$('.wck', wzc).forEach(b => {
      const k = b.dataset.c, v = chkVal(k);
      b.classList.toggle('on', chkOn(k) && !!v);
      $('i', b).innerHTML = chkOn(k) && v ? ic('check') : '';
      $('span', b).textContent = v || (k === 'p' ? '장소' : '서명'); $('span', b).classList.toggle('mo', !v);
    });
  }
  function chkToggle(k) {
    flush();
    if (k !== 'd' && !chkVal(k)) return chkEdit(k);   // 적은 게 없으면 바로 입력
    if (k === 'd') card.showDate = !dateOn(card); else if (k === 'p') card.plOn = !card.plOn; else card.sgOn = !card.sgOn;
    if (k === 'd') card.datePos = infoPos(card);
    push(); draw(); paintChk(); paintInfo();
  }
  function chkEdit(k) {
    st.chk = k; wzc.classList.add('ed');
    $('i', wce).textContent = k === 'p' ? '장소' : '서명';
    wcin.maxLength = k === 'p' ? 20 : 12; wcin.placeholder = k === 'p' ? '어디에서' : '이름 · 별명';
    wcin.value = k === 'p' ? card.place || '' : card.signTxt || '';
    wcin.focus({ preventScroll: true }); const L = wcin.value.length; try { wcin.setSelectionRange(L, L); } catch {}
    paintInfo();
  }
  function chkDone(silent) {
    if (!st.chk) return;
    const k = st.chk; st.chk = null; wzc.classList.remove('ed');
    if (k === 's' && (card.signTxt || '').trim()) S.setPref('sign', card.signTxt.trim());
    flush();
    if (!silent) caretEnd(st.pg);
    paintChk(); paintInfo();
  }
  // 154차 (12-02 앤드류): 제목 박스 · 내용 박스 체크 = 카드에 들어갈 글 (제목만 · 내용만 · 둘 다). 173-5차: 포토 · 영상 · 아트 · 이펙트는 둘 다 꺼도 돼요 (글 없는 카드), 일반 글쓰기는 하나는 꼭
  const wtt = $('.wtt'), wti = $('.wzti'), wnh = $('.wnh');
  function paintTtl() {
    if (!stp) return;
    if (document.activeElement !== wti && wti.value !== (card.ttl || '')) wti.value = card.ttl || '';
    [[$('.whd', wtt), card.tOn !== false], [wnh, card.nOn !== false]].forEach(([b, on]) => { const i = $('i', b); i.innerHTML = on ? ic('check') : ''; b.classList.toggle('on', on); });
    wtt.classList.toggle('off', card.tOn === false); $('.area').classList.toggle('off', card.nOn === false);
  }
  function ttlChk(k) {
    if ((dsg && !f.title) || (posS && !efS)) return;   // 173-3차 이펙트: 제목 · 내용 켜고 끄기 있어요 / 158차: 디자인은 제목 칸이 없어요 (내용만). 166차 포스터: 제목 · 내용 둘 다 카드에 (끄기 없음)
    flush();
    const t = card.tOn !== false, n = card.nOn !== false;
    if (!artS && !efS && ps().bg?.id !== 'photo' && (k === 't' ? t && !n : n && !t)) { const b = k === 't' ? $('.whd', wtt) : wnh; b.classList.remove('shk'); void b.offsetWidth; b.classList.add('shk'); return pop('하나는 꼭 켜져 있어요'); }   // 173-5차 앤드류: 일반 글쓰기만 글이 꼭 있어야 해요 (포토 · 영상 · 아트 · 이펙트는 둘 다 꺼도 돼요)
    if (k === 't') card.tOn = !t; else card.nOn = !n;
    push(); draw(); paintInfo();
  }
  if (stp) {
    [$('.whd', wtt), wnh].forEach(b => {
      b.addEventListener('pointerdown', e => e.preventDefault());   // 눌러도 키보드 · 커서 그대로
      b.onclick = () => dsg && !f.title ? (shake(wtt), pop(NOPE, null, '제목')) : ttlChk(b.dataset.k);
    });
    wti.addEventListener('input', () => { card.ttl = wti.value; draw(); paintInfo(); pushLater(); });
    wti.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); caretEnd(st.pg); } });
    wti.addEventListener('focus', () => { if (st.panel) closePanel(false); chkDone(true); paintInfo(); });
    wti.addEventListener('blur', () => { flush(); setTimeout(paintInfo, 0); });
    wtt.addEventListener('click', e => { if (dsg && !f.title) { shake(wtt); return pop(NOPE, null, '제목'); } if (!e.target.closest('.whd') && e.target !== wti) wti.focus(); });   // 175차 디자인: 제목 칸 흐리게 + 안내
    $('.wzk').addEventListener('click', () => wr.classList.contains('aiw2') ? aiClose() : caretEnd(st.pg));   // 176-3차: AI 중이면 '눌러서 쓰기'도 글쓰기로   // "눌러서 쓰기" 자리
  }
  if (stp) {
    $$('.wck', wzc).forEach(b => {
      b.addEventListener('pointerdown', e => e.preventDefault());   // 눌러도 키보드 · 커서 그대로
      b.onclick = e => {
        const k = b.dataset.c;
        if (dsg || posS) { shake(b); return pop(NOPE, null, { d: '날짜', p: '장소', s: '서명' }[k]); }   // 175차 (12-09 앤드류): 디자인은 날짜 · 장소 · 서명 없음
        if (e.target.closest('i')) return chkToggle(k);
        if (k === 'd') { flush(); st.calM = card.date.slice(0, 7); return st.panel === 'date' ? closePanel(true) : (openPanel('date'), paintInfo()); }
        chkEdit(k);
      };
    });
    wcin.addEventListener('input', () => {
      const v = wcin.value;
      if (st.chk === 'p') { card.place = v; card.plOn = !!v.trim(); } else { card.signTxt = v; card.sgOn = !!v.trim(); }   // 적으면 켜져요
      draw(); paintChk(); paintInfo(); pushLater();
    });
    wcin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); chkDone(); } });
    $('.wcx', wce).addEventListener('pointerdown', e => e.preventDefault());
    $('.wcx', wce).onclick = () => chkDone();
    wcin.addEventListener('blur', () => setTimeout(() => { if (st.chk && document.activeElement !== wcin) chkDone(true); }, 0));
  }

  // 2단계 꾸미기: 1줄 탭 → 2줄 항목 → 3줄 선택(펼쳐서 아래로 밀어요)
  const wz3 = $('.wz3'), wzs = $('.wzsb');
  { const wzi = $('.wzi'); let lt = 0;   // 156차: 정보 박스를 길게 누르면 화면 높이 숫자 (아이폰 아래 빈 곳 원인 찾기용 · 출시 전 삭제)
    wzi?.addEventListener('pointerdown', () => { clearTimeout(lt); lt = setTimeout(() => {
      const l2 = $('.wzi .l2'), r = $('.wr').getBoundingClientRect(), sb = getComputedStyle(root).getPropertyValue('--safe-b'), pr = document.createElement('i'); pr.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px)'; document.body.appendChild(pr); const env = pr.offsetHeight; pr.remove();
      clearTimeout(st.popT); if (l2) { l2.textContent = `in ${innerHeight} · sc ${screen.height} · vv ${Math.round(vv?.height || 0)} · env ${env} · gap ${sgap} · wr ${Math.round(r.bottom)} · kb ${kbh} · ${STANDALONE ? 'app' : 'web'}${root.classList.contains('kb-open') ? ' · kbo' : ''}${PERF.code ? ` · ${PERF.code} ${PERF.ms.toFixed(1)}ms ${Math.round(PERF.fps)}fps ${PERF.w}×${PERF.h}` : ''}`; l2.classList.add('ntc'); st.popT = setTimeout(() => { l2.classList.remove('ntc'); paintInfo(); }, 8000); }
    }, 700); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => wzi?.addEventListener(ev, () => clearTimeout(lt))); }
  function paintStp() {
    if (!stp || !wz3) return;
    const pb = ps().bg || {}, has = pb.id === 'photo' && !!srcOf(pb), vid = has && !!pb.vd, it = st.item;
    const t = !B4 ? st.tab : st.tab === 'fx' && st.g === 'aiD' ? 'aid' : st.tab === 'fx' && st.g === 'plo' ? 'plo' : ({ fmt: 'fmt', font: 'font', ratio: 'ratio', fx: 'fmt', loc: 'fmt' })[st.tab] || (st.g === 'aiD' ? 'aid' : st.g === 'col' ? 'bg' : st.g === 'vpick' ? 'vid' : st.g === 'pick' ? 'img' : vid ? 'vid' : has ? 'img' : 'bg');   // 174차: 새 탭 → 예전 줄 그리기
    const K = (k, inner, o = {}) => `<button class="k${o.on ? ' on' : ''}${o.cls ? ' ' + o.cls : ''}" data-i="${k}" aria-label="${o.l || ITEM_L[k] || k}"${o.st ? ` style="${o.st}"` : ''}>${inner}</button>`;
    const items = {
      fmt: efS ? ['size', 'lh', 'al', 'bold', 'ink', 'tfx', 'tmo'] : dsg ? ['size', 'lh', ...(f.tools.al === false ? [] : ['al']), 'lay', 'tmo'] : ['size', 'lh', 'al', 'bold', 'ink', 'lay', 'tfx', 'tmo'],   // 157차: 서식 8칸 = 크기 · 줄간격 · 정렬 · 굵게 · 글자색 · 배치 · 효과 · 모션 / 158차 디자인: 크기 · 줄간격 · 정렬(쓰는 틀만) · 배치 · 모션(재생 방식)
      bg: dsg ? ['cmb', 'hue'] : artS ? ['apal', 'dim', 'grain'] : ['sol', 'gra', 'hue', 'dim', 'grain'],
      aid: efS ? ['aC', 'aX'] : dsg ? ['aC', 'aL'] : posS ? ['aC', ...(f.layouts?.length === 1 ? [] : ['aL']), ...(f.inks ? ['aK'] : [])] : ['aC', 'aM', 'aL', 'aF'],
      efx: efS ? ['look', 'mix', 'spd'] : ['look', 'mix'],   // 173-3차: 빛 도는 속도   // 173차 이펙트: 색 조합 · 섞는 방식   // 166차 포스터: 룩 · 배치 · 제목 색 / 161차: AI 꾸미기가 바꿀 것 (켜고 끄기)
      img: efS ? ['mph', 'mvd'] : posS ? ['pick', 'look'] : ['pick', 'filter', 'dim', 'grain'],
      vid: efS ? ['vpick', 'tl', 'cover', 'noph'] : posS ? ['vpick', 'tl', 'cover', 'look', ...(f.sampleBg ? ['delph'] : [])] : ['vpick', 'tl', 'cover', 'filter', 'dim', 'grain'],   // 166-1차 포스터: 룩은 사진 · 영상 탭 안
    }[t] || [];
    const a = ps().align || { h: 'l', v: 'm' };
    const iconOf = k => k === 'size' ? ic('size') : k === 'lh' ? ic('lh') : k === 'h' || k === 'al' ? ic('a' + (a.h || 'l')) : k === 'v' ? ic('v' + (a.v || 'm')) : k === 'bold' ? ic('bold')
      : k === 'ink' ? ic('col') : k === 'lay' ? ic(POSN.find(p => p[0] === infoPos(card) && p[1] === (card.dh || 'l'))?.[2] || 'pbl')
      : k === 'aC' ? ic('col') : k === 'aM' ? ic('tmo') : k === 'aL' ? ic('layers') : k === 'aF' ? ic('tfx')
      : k === 'sol' || k === 'cmb' || k === 'apal' ? '<i></i>' : k === 'gra' ? '<i></i>' : k === 'hue' ? '<i></i>' : k === 'dim' ? ic('d' + (pb.dim ? dimLv(pb.dim) : 1)) : k === 'grain' ? ic(grainLv(pb) ? 'gr' + grainLv(pb) : 'nograin')
      : k === 'tfx' ? ic('tfx') : k === 'tmo' ? ic('tmo') : k === 'spd' ? ic('spd') : k === 'pat' ? ic(f.patIcon || 'pat') : k === 'aop' ? ic(f.aopIcon || 'more') : k === 'dot' ? ic(f.dotIc || 'more') : k === 'pick' ? ic('album') : k === 'vpick' ? ic('video') : k === 'filter' || k === 'look' ? ic(efS && k === 'look' ? 'efx' : 'filter') : k === 'mix' || k === 'aX' ? ic('mix') : k === 'mph' ? ic('album') : k === 'mvd' ? ic('video') : k === 'noph' || k === 'delph' ? ic('trash') : k === 'tl' ? ic('clock') : k === 'cover' ? ic('cover') : '';
    const row2c = { sol: 'bset s', gra: 'bset g', hue: 'hue', cmb: 'bset s', apal: 'bset s' };
    const dis = k => (k === 'noph' && !has) || (k === 'delph' && poS && !vid) || (k === 'filter' || k === 'dim' || k === 'grain') && (t === 'img' || t === 'vid') && !(t === 'vid' ? vid : has && !pb.vd) || ((k === 'tl' || k === 'cover') && !vid);
    if (B4) paintB4(K, iconOf, vid);
    else if (t === 'ratio' || t === 'font' || t === 'plo') {
      row2.className = 'st2 g6 wzr none'; row2.innerHTML = '';
    } else if (t === 'aid') {   // 161-1차 (12-03 앤드류): 둘째 줄 = [색][모션][구도][효과] 글자 칩(켜고 끄기) + 만들기/다시 · 원래대로
      const keep2 = $('.wzg', row2)?.scrollLeft || 0;
      row2.className = 'st2 wzr aidr';
      row2.innerHTML = `<div class="wzg"><button class="c go${AD.busy ? ' wk' : ''}" data-i="Ago">${ic('ai')}${AD.busy ? '만드는 중' : AD.done ? '다시' : '만들기'}</button>${AD.snap ? '<button class="c" data-i="Aback">원래대로</button>' : ''}<span class="sep"></span>`
        + `${items.map(k => `<button class="c atg${aiP[k] ? ' on' : ''}" data-i="${k}" aria-pressed="${!!aiP[k]}">${ITEM_L[k]}</button>`).join('')}</div>`;   // 161-3차: 만들기 · 원래대로가 앞
      const g2 = $('.wzg', row2); if (g2) g2.scrollLeft = keep2;
    } else {
      row2.className = 'st2 g6 wzr';
      row2.innerHTML = items.map(k => K(k, iconOf(k), { on: t === 'aid' ? aiP[k] : k === it, cls: [row2c[k] || '', dis(k) ? 'off' : ''].join(' ').trim(), st: k === 'ink' ? `--ink:${card.ink || '#F4B860'}` : '' })).join('');
    }
    // 3줄
    const G = (cls, html) => `<div class="wzg ${cls}">${html}</div>`;
    const C = (v, l, on, o = {}) => `<button class="${o.cls || 'c'}${on ? ' on' : ''}" data-v="${esc(String(v))}"${o.st ? ` style="${o.st}"` : ''}${o.al ? ` aria-label="${esc(o.al)}"` : ''}>${l}</button>`;
    let h = '';
    if (t === 'plo' && f.ploText) h = G((f.layouts || []).length === 4 ? 'c4' : 'c3', (f.layouts || ['A', 'B', 'C']).map(k => C('L' + k, f.layoutName[k], f.layoutOf(card) === k)).join(''));   // 227-1차 네이처 진: 글자 크기는 글자 칩만
    else if (t === 'plo') h = G('c3 rto' + (B4 ? ' plo4' : ''), [['A', 'top:14%', 'top:34%;height:44%'], ['B', 'top:70%', 'top:14%;height:44%'], ['C', 'top:56%', 'top:14%;height:62%']].filter(([k]) => !f.layouts || f.layouts.includes(k)).map(([k, tp, ph]) => C('L' + k, `${f.ploIcon ? f.ploIcon(k) : `<i class="plo" style="aspect-ratio:4/5"><em style="left:18%;right:18%;${ph};opacity:.35"></em><em style="left:14%;right:14%;${tp};height:9%"></em></i>`}<span>${f.layoutName[k]}</span>`, f.layoutOf(card) === k)).join(''));   // 166-1차: 비율 탭처럼 작은 표지 그림
    if (it === 'tink') { const C5 = f.layoutOf(card) === 'C', cur = f.inkOf(card); h = G('sw', C('iA', '자동', !Number.isInteger(card.tink), { cls: 'c wzau' }) + (f.inks || []).map((x, i) => C('i' + i, '', Number.isInteger(card.tink) && x === cur, { cls: 'sw' + (i === f.inks.length - 1 && !C5 && !f.inkAny ? ' dimd' : ''), st: `background:${x}`, al: x })).join('')); }   // 177차 포스터: 제목 색 (흰색은 겹침에서만)
    if (it === 'look') h = G('sw ft', f.looks.map(o => C('k' + o.id, `<span>${o.name}</span>`, f.lookOf(card).id === o.id, { cls: 'sw ft', al: o.name })).join(''));
    if (it === 'spd') h = G('c4', f.speeds.map(o => C('g' + o.id, o.name, f.spdOf(card) === o.id)).join(''));   // 173-3차 정지 · 느리게 · 보통 · 빠르게
    if (it === 'bop' && f.bopts) h = G('c' + f.bopts.length, f.bopts.map(o => C('b' + o.id, o.name, String(card[f.bopKey] ?? f.bopDef) === o.id)).join(''));   // 247차 이펙트 배경 옵션 (기본 필터 자리, 레이니 윈도우 배경 흐림)
    if (it === 'aop' && f.aopts) h = G('c' + f.aopts.length, f.aopts.map(o => C('o' + o.id, o.name, (ps().bg[f.aopKey] || '') === o.id)).join(''));   // 242차 아트 옵션 칸 (컬러 레일 방향)
    if (it === 'pat' && f.pats) h = G('sw ft', f.pats.map(o => C('n' + o.id, `<span>${o.name}</span>`, f.patOf(card).id === o.id, { cls: 'sw ft', al: o.name })).join(''));   // 179차 패턴 아스키: 패턴 20
    if (it === 'dot' && f.dots) h = G('c8', f.dots.map(o => C('d' + o.id, f.dotIcon(o.id), f.dotOf(card).id === o.id, { cls: 'k', al: o.name })).join(''));   // 227-4차 네이처 진 점 모양
    if (it === 'mix') h = G('sw ft', f.mixes.map(o => C('x' + o.id, `<span>${o.name}</span>`, f.mixOf(card).id === o.id, { cls: 'sw ft', al: o.name })).join(''));   // 173차 섞는 방식 5
    if (efS && t === 'img' && it !== 'bop') {   // 173-1 · 173-2차 (12-04 앤드류): 사진 · 영상 한 탭. 3줄 = 사진: 불러오기 · 지우기 / 영상: 재생 · 타임라인 · 커버 · 지우기 (이펙트는 1뎁스 이펙트 탭에서)
      const isV = it === 'mvd', u = has && (isV ? vid : !vid) ? P.url(pb.ph) || srcOf(pb) : '';
      const del = `<button class="c${has ? '' : ' off'}" data-v="noph">${efS ? "효과만" : "지우기"}</button>`;   // 173-3차: 아이콘 없이 글자 한 줄
      if (isV && vid) h = `<div class="wztl"><button class="k" data-v="play" aria-label="재생 정지">${st.vpause ? PLAY : PAUSE}</button><div class="tlc" aria-label="구간"><div class="trk"></div><div class="sh2 l"></div><div class="sh2 r"></div><div class="wn"><div class="fl"></div><b></b></div></div>`
        + `${pb.cvt != null ? `<button class="k cv" data-v="vcov" aria-label="커버" style="background-image:url(${P.url(pb.ph)});background-size:cover"></button>` : `<button class="k" data-v="vcov" aria-label="커버">${ic('cover')}</button>`}<button class="k" data-v="noph" aria-label="지우기">${ic('trash')}</button></div>`;
      else h = G('c2', `<button class="c" data-v="${isV ? 'vpick' : 'pick'}">${u ? '바꾸기' : '불러오기'}</button>` + del);
    }
    if (t === 'ratio') h = G('c3 rto', RATIO3.map(r => `<button class="c${(card.ratio || '45') === r ? ' on' : ''}" data-r="${r}"><i style="aspect-ratio:${{ '45': '4/5', '916': '9/16', '11': '1/1' }[r] || '4/5'}"></i><span>${RATIOS.find(x => x[0] === r)[1]}</span></button>`).join(''));
    if (t === 'font') {
      const cur = fontOf(card.font).id;
      h = G('fnt', (B4 ? FONTS.filter(o => (o.grp || '고딕') === st.g) : FONTS).map(o => C(o.id, `<span style="font-family:${fontCssOf(o).replace(/"/g, '&quot;')};font-size:${Math.round(17 * o.k)}px">${o.name}</span>`, o.id === cur)).join(''));
    } else if (t === 'fmt') {
      if (it === 'size') h = G('c5', SIZE5.map(v => C(v, SZ_L[v], (card.size || 'm') === v)).join(''));
      if (it === 'lh') h = G('c3', ['s', 'm', 'l'].map(v => C(v, '줄간격 ' + LH_L[v], (card.lh || 'm') === v)).join(''));
      if (it === 'al') h = G('c3', ['l', 'c', 'r'].map(v => C('A' + v, { l: '왼쪽', c: '가운데', r: '오른쪽' }[v] + ' 정렬', (a.h || 'l') === v)).join(''));
      if (it === 'h') h = G('c8', ['l', 'c', 'r'].map(v => C(v, ic('a' + v), a.x == null && (a.h || 'l') === v, { cls: 'k', al: { l: '왼쪽', c: '가운데', r: '오른쪽' }[v] })).join(''));
      if (it === 'v') h = G('c8', V5.map(v => C(v, ic('v' + v), a.x == null && (a.v || 'm') === v, { cls: 'k' })).join(''));
      if (it === 'bold') h = G('c3', C(0, '보통', !card.bold) + C(1, '굵게', !!card.bold));
      if (it === 'tfx') h = G('lst nm', TFX.map(([id, nm]) => C('X' + id, nm, (card.tfx || '') === id)).join(''));
      if (it === 'tmo' && dsg) h = G(f.plays ? 'c2' : 'c3', TMP.filter(o => !f.plays || f.plays.includes(o[0])).map(([id, nm]) => C('Q' + id, nm, (card.tmp || '') === id)).join(''));   // 158차 디자인: 틀의 모션 재생 방식만
      else if (it === 'tmo' && B4) h = st.mp ? G('c3', TMP.map(([id, nm]) => C('Q' + id, nm, (card.tmp || '') === id)).join('')) : G('lst nm', TMO.map(([id, nm]) => C('M' + id, nm, (card.tmo || '') === id)).join(''));
      else if (it === 'tmo') h = G('lst nm', `<button class="c mp" data-v="P" aria-label="재생 방식">${TMP.find(o => o[0] === (card.tmp || ''))[1]}</button><span class="sep"></span>` + TMO.map(([id, nm]) => C('M' + id, nm, (card.tmo || '') === id)).join(''));
      if (it === 'ink') h = `<div class="wzhue"><button class="c wzau${card.ink ? '' : ' on'}" data-v="auto">자동</button><div class="hbar" data-w="ink"><i ${card.inkPos == null ? 'hidden' : ''} style="left:${(card.inkPos ?? .5) * 100}%"></i></div></div>`;
      if (it === 'tpos' && mpgNow()) h = G('c4', [['t', '위'], ['m', '가운데'], ['b', '아래'], ['F', '자유']].map(([v, l]) => C('P' + v, l, v === 't', { cls: v === 't' ? 'c' : 'c dimd' })).join(''));   // 176-6차 (12-09 앤드류): 글이 2장 이상이면 위만
      else if (it === 'tpos') h = G('c4', [['t', '위'], ['m', '가운데'], ['b', '아래']].map(([v, l]) => C('P' + v, l, a.x == null && (a.v || 'm')[0] === v && (a.v || 'm').length === 1)).join('') + C('PF', '자유', a.x != null));   // 174차: 글 위치 = 위 · 가운데 · 아래 · 자유(끌어서)
      if (it === 'lay' && B4) {
        const any = dateOn(card) || card.plOn || card.sgOn, cur = POSN.findIndex(p => p[0] === infoPos(card) && p[1] === (card.dh || 'l'));
        h = G('c8 lay', POSN.map((p, i) => C(i, ic(p[2]), any && i === cur, { cls: 'k pos' + (any ? '' : ' dimd'), al: p[3] })).join(''));
      } else if (it === 'lay') {
        const any = dateOn(card) || card.plOn || card.sgOn, cur = POSN.findIndex(p => p[0] === infoPos(card) && p[1] === (card.dh || 'l'));
        h = G('lst lay', [['d', dChk()], ['p', (card.place || '').trim() || '장소'], ['s', (card.signTxt || '').trim() || '서명']].map(([k, l]) => `<button class="c ck${chkOn(k) && chkVal(k) ? ' on' : ''}${chkVal(k) ? '' : ' mo'}" data-ck="${k}"><i>${chkOn(k) && chkVal(k) ? ic('check') : ''}</i><span>${esc(l)}</span></button>`).join('')
          + POSN.map((p, i) => C(i, ic(p[2]), any && i === cur, { cls: 'k pos' + (any ? '' : ' dimd'), al: p[3] })).join(''));
      }
    } else if (t === 'bg' && artS && it === 'apal') {   // 161차 아트: 템플릿 색 (자동 = 셔플마다 색도)
      h = G('sw', C('qA', '자동', pb.pal == null, { cls: 'c wzau' }) + LIQ().map((c, i) => C('q' + i, '', pb.pal === i, { cls: 'sw', st: `background:${pb.id === 'liquid' ? `radial-gradient(circle at 30% 30%, ${c[2][0]} 0 30%, transparent 31%), radial-gradient(circle at 72% 68%, ${c[2][1]} 0 34%, transparent 35%), ${c[1]}` : CHIP_BG(pb.id, c)}`, al: c[0] })).join(''));
    } else if (t === 'aid') {   // 161차 AI 꾸미기: 만들기 · 다시 · 원래대로 + 템플릿 낱말 · 감성
      h = G('lst nm aid', aiM.scenes ? aiM.scenes.map(([n]) => C('S' + n, esc(n), AD.scene === n)).join('') : tplW.map(w => C('W' + w, esc(w), aiW().includes(w))).join(''));   // 161-3차: 장면 칩 하나 고르기 (안 고르면 내 글에 맞춤)
    } else if (t === 'bg' && dsg) {   // 158차 디자인: 색 조합 칩 (자동 = 셔플마다 조합도 바뀌어요) · 직접 색
      if (it === 'cmb') h = G('sw', C('pA', '자동', card.pal == null, { cls: 'c wzau' }) + CMB.map((c, i) => C('p' + i, '', card.pal === i, { cls: 'sw cmb', st: `background:${c[1]};--a:${c[3]};--b:${c[5]?.[0] || c[2]}`, al: c[0] })).join(''));
      if (it === 'hue') h = `<div class="wzhue"><div class="hbar" data-w="pal"><i ${isHex(card.pal) && card.palPos != null ? '' : 'hidden'} style="left:${(card.palPos ?? .5) * 100}%"></i></div></div>`;
    } else if (t === 'bg') {
      if (it === 'sol') h = G('sw', [...S.pref('hexes', []).map(x => C('h' + x, '', pb.id === 'hex' && pb.hex === x, { cls: 'sw', st: `background:${x}` })), ...FREE.filter(b => b.kind === 's').map(b => C('b' + b.id, '', pb.id === b.id, { cls: 'sw', st: b.css ? `background:${b.css}` : '', al: b.name }))].join(''));
      if (it === 'gra') h = G('sw', FREE.filter(b => b.kind === 'g').map(b => C('b' + b.id, b.code ? '<canvas width="88" height="88"></canvas>' : '', pb.id === b.id, { cls: 'sw', st: b.css ? `background:${b.css}` : '', al: b.name })).join(''));
      if (it === 'hue') h = `<div class="wzhue"><div class="hbar" data-w="bg"><i ${pb.id === 'hex' && pb.pos != null ? '' : 'hidden'} style="left:${(pb.pos ?? .5) * 100}%"></i></div></div>`;
    } else if (t === 'img' || t === 'vid') {
      const pickB = `<div class="wzg c3"><button class="c wzpk" data-v="${t === 'vid' ? 'vpick' : 'pick'}">${ic(t === 'vid' ? 'video' : 'album')}${t === 'vid' ? '영상' : '사진'} 선택</button></div>`;
      if (it === 'filter') h = dis('filter') || (B4 && !has) ? pickB : G('sw ft', FILTERS.map(o => C('f' + o.id, `<span>${o.name}</span>`, filterOf(card.filter).id === o.id, { cls: 'sw ft', al: o.name })).join(''));
      if (it === 'tl') h = !vid ? pickB : `<div class="wztl"><button class="k" data-v="play" aria-label="재생 정지">${st.vpause ? PLAY : PAUSE}</button><div class="tlc" aria-label="구간"><div class="trk"></div><div class="sh2 l"></div><div class="sh2 r"></div><div class="wn"><div class="fl"></div><b></b></div></div></div>`;
      if (it === 'cover') h = !vid ? pickB : `<div class="wztl"><button class="k cap" data-v="cap" aria-label="캡처해서 커버로" style="background-image:url(${P.url(pb.ph)})"><span>${ic('cover')}</span></button><div class="tlc one" aria-label="커버 장면"><div class="trk"></div><div class="sh2 l"></div><div class="sh2 r"></div><div class="wn"></div></div></div>`;   // 155차: 1칸 창을 옮겨 보고 왼쪽 캡처로 커버
    }
    if (B4 && it === 'pick' && (efS || (poS && f.sampleBg))) { const smp = pb.id === 'photo' && !pb.vd && pb.src === f.samplePh && !pb.ph; h = `<div class="wzg ${efS ? 'c3' : 'c2'} efp"><button class="c" data-v="pick">${has && !vid && !smp ? '사진 바꾸기' : '사진 불러오기'}</button>${efS ? `<button class="c${has ? '' : ' off'}" data-v="noph">효과만</button>` : ''}<button class="c${smp ? ' off' : ''}" data-v="smp">샘플 사진</button></div>`; }   // 185차 (앤드류): 이펙트 = 사진 바꾸기 · 효과만 · 샘플 사진
    else if (B4 && it === 'pick') h = `<div class="wzg c3"><button class="c wzpk" data-v="pick">${ic('album')}${has && !vid && !(poS && /tpl\/\w+\/sample\./.test(pb.src || '')) ? '사진 바꾸기' : '사진 불러오기'}</button>${has && !vid && !poS ? '<button class="c" data-v="delph">지우기</button>' : ''}</div>`;   // 174-1차: 사진 탭 안에서 불러오기 · 바꾸기 · 지우기
    if (B4 && it === 'vpick') h = `<div class="wzg c3"><button class="c wzpk" data-v="vpick">${ic('video')}영상 불러오기</button></div>`;
    if (B4 && it === 'filter' && !has) h = `<div class="wzg c3"><button class="c wzpk" data-v="pick">${ic('album')}사진 선택</button></div>`;
    if (it === 'dim' && !dis('dim')) h = G('c4', [0, 1, 2, 3].map(n => C(n, ['끔', '약', '중', '강'][n], (pb.dim ? dimLv(pb.dim) : 1) === n)).join(''));   // 155차: 딤도 끔 · 약 · 중 · 강
    if (it === 'grain' && !dis('grain')) h = G('c4', [0, 1, 2, 3].map(n => C(n, ['끔', '약', '중', '강'][n], grainLv(pb) === n)).join(''));
    if ((it === 'dim' || it === 'grain') && dis(it)) h = `<div class="wzg c3"><button class="c wzpk" data-v="${t === 'vid' ? 'vpick' : 'pick'}">${ic(t === 'vid' ? 'video' : 'album')}${t === 'vid' ? '영상' : '사진'} 선택</button></div>`;
    const keep = wz3.dataset.k === t + it ? ($('.wzg', wz3)?.scrollLeft || 0) : 0;
    wz3.innerHTML = h; wz3.dataset.k = t + it; { const g = $('.wzg', wz3); if (g) g.scrollLeft = keep; }
    $$('canvas', wz3).forEach(cv => drawCode(cv, pb.seed || 1, .5));
    if (t === 'font') { const fit = () => $$('.fnt .c', wz3).forEach(b => { const sp = b.firstElementChild, base = Math.round(17 * fontOf(b.dataset.v).k); sp.style.fontSize = base + 'px'; const room = b.clientWidth - 12; if (sp.scrollWidth > room) sp.style.fontSize = Math.max(10, Math.floor(base * room / sp.scrollWidth)) + 'px'; }); fit(); document.fonts?.ready.then(fit); }
    if (it === 'mix') $$('[data-v^=x]', wz3).forEach(x => f.mixThumb(card, x.dataset.v.slice(1)).then(u => { if (u) x.style.backgroundImage = `url(${u})`; }));
    if (it === 'pat' && f.patThumb) $$('[data-v^=n]', wz3).forEach(x => f.patThumb(card, x.dataset.v.slice(1)).then(u => { if (u) x.style.backgroundImage = `url(${u})`; }));
    if (it === 'look') $$('[data-v^=k]', wz3).forEach(x => f.lookThumb(card, x.dataset.v.slice(1)).then(u => { if (u) x.style.backgroundImage = `url(${u})`; }));
    if (it === 'filter' && !dis('filter')) $$('[data-v^=f]', wz3).forEach(x => fthumb(pb, x.dataset.v.slice(1) === 'leak' ? 'leak' + ((card.leak | 0) % 4) : x.dataset.v.slice(1)).then(u => { if (u) x.style.backgroundImage = `url(${u})`; }));
    if ((it === 'tl' || it === 'cover' || it === 'mvd') && vid) requestAnimationFrame(() => { if ($('.tlc', wz3)) timelineW(pb, wz3, it === 'cover'); });
    const moreX = () => { const g = $('.wzg', wz3); wz3.classList.toggle('more', !!g && g.scrollWidth > g.clientWidth + 4 && g.scrollLeft + g.clientWidth < g.scrollWidth - 4); };
    requestAnimationFrame(moreX); $$('.wzg', wz3).forEach(g => g.addEventListener('scroll', moreX, { passive: true }));
    $$('.hbar', wz3).forEach(hueBar);
    requestAnimationFrame(() => $$('.wzg > .sw.ft span', wz3).forEach(sp => { if (sp.scrollWidth <= sp.clientWidth + 1) return; sp.innerHTML = `<em>${esc(sp.textContent)}</em>`; sp.classList.add('lg'); sp.style.setProperty('--mq', (sp.clientWidth - sp.firstChild.offsetWidth - 8) + 'px'); }));   // 178차 (12-09 앤드류): 긴 이름 = 끝 흐리게, 고른 칩만 옆으로 흘러요
    if (B4) { const r4 = !!wzs?.classList.contains('on'); if (wr.classList.contains('r4') !== r4) { wr.classList.toggle('r4', r4); requestAnimationFrame(sizeCard); } }
    tools();
  }
  // 174차 일반 · 포토 · 영상: 2줄(묶음) · 3줄(고르기 칩) 그리기. 4줄 = 예전 3줄(wz3)
  const SUBS = { col: artS ? null : dsg ? [['cmb', '색 조합'], ['hue', '선택 컬러']] : [['sol', '단색'], ['gra', '그라데이션'], ['hue', '선택 컬러']], flt: [['filter', '필터'], ['dim', '딤'], ['grain', '노이즈']], vpick: [['tl', '타임라인'], ['cover', '커버'], ['vpick', '바꾸기'], ['delph', '지우기']], tmo: [['mo', '모션'], ['mp', '재생 방식']] };
  const NOPE = '이 템플릿에서 쓸 수 없는 기능이에요';
  if (poS) ITEM_L.flt = f.lookLabel || '룩';
  const mpgNow = () => !!el && el.classList.contains('mpg');   // 176-3차: 일반 글 카드 2장 이상
  function paintB4(K, iconOf, vid) {
    if (st.tab === 'fx' && ((st.g === 'tfx' || st.g === 'tmo') && mpgNow() || NOK.has(st.g))) { st.g = null; st.item = null; st.mp = false; }   // 176-5차 (12-09 앤드류): 2장 이상이면 2줄에서 끝 (3 · 4줄 닫기)
    const tab = st.tab, it = st.item, g = st.g;
    const chips = h => { row2.className = 'st2 wzr aidr'; row2.innerHTML = `<div class="wzg">${h}</div>`; };
    if (tab === 'ratio') { row2.className = 'st2 g6 wzr none'; row2.innerHTML = ''; }
    else if (tab === 'font') chips(FGRP.map(n => `<button class="c${g === n ? ' on' : ''}" data-i="G${n}">${n}</button>`).join(''));
    else if (tab === 'loc') chips([['d', dChk()], ['p', (card.place || '').trim() || '장소'], ['s', (card.signTxt || '').trim() || '서명']].map(([k, l]) => `<button class="c ck${chkOn(k) && chkVal(k) ? ' on' : ''}${chkVal(k) ? '' : ' mo'}" data-ck="${k}"><i>${chkOn(k) && chkVal(k) ? ic('check') : ''}</i><span>${esc(l)}</span></button>`).join(''));
    else {
      const L = tab === 'fmt' ? ['size', 'lh', 'al', 'tpos', 'bold', 'ink'] : tab === 'bgx' ? ['col', 'pick', 'vpick', 'flt'] : ['shuf', 'aiD', 'tfx', 'tmo', ...(artS && f.aopts ? ['aop', '_', '_', '_'] : efS ? ['look', 'mix', 'spd', f.pats ? 'pat' : '_'] : posS ? (f.layouts?.length === 1 ? [f.pats ? 'pat' : f.inks ? 'tink' : '_', '_', '_', '_'] : ['plo', f.pats && !f.inks ? 'pat' : f.inks ? 'tink' : '_', f.dots ? 'dot' : f.pats && f.inks ? 'pat' : '_', '_']) : ['_', '_', '_', '_'])];   // 178차 이펙트: 점선 칸 = 색 조합 · 섞는 방식 · 속도   // 177차 포스터: 점선 칸 = 배치 · 제목 색
      const ICO = { plo: ic('lay'), tink: ic('col'), tpos: ic('lay'), col: ic('bg'), pick: ic('album'), vpick: ic('video'), flt: ic(efS && f.bopts ? f.bopIcon || 'filter' : 'filter'), shuf: ic('shuf'), aiD: '<b class="ait">AI</b>' };
      row2.className = 'st2 g6 wzr';
      row2.innerHTML = L.map(k => k === '_' ? '<span class="k bl" aria-hidden="true"></span>' : K(k, ICO[k] || iconOf(k), { on: tab === 'fmt' ? k === it : k === g, l: ITEM_L[k], cls: NOK.has(k) || ((k === 'tfx' || k === 'tmo') && mpgNow()) ? 'dimd' : '', st: k === 'ink' ? `--ink:${card.ink || '#F4B860'}` : k === 'tink' ? `--ink:${f.inkOf?.(card) || '#d0452f'}` : '' })).join('');
    }
    if (tab === 'fx' && g === 'aiD') {   // 176차 아트: 3줄 = 만들기 · 원래대로 + 색 · 모션 · 구도 · 효과, 4줄 = 장면
      const keep = $('.wzg', wzs)?.scrollLeft || 0;
      wzs.classList.add('on');
      wzs.innerHTML = `<div class="wzg"><button class="c go${AD.busy ? ' wk' : ''}" data-s="Ago">${ic('ai')}${AD.busy ? '만드는 중' : AD.done ? '다시' : '만들기'}</button>${AD.snap ? '<button class="c" data-s="Aback">원래대로</button>' : ''}<span class="sep"></span>${(efS ? ['aC', 'aX'] : dsg ? ['aC', 'aL'] : posS ? ['aC', ...(f.layouts?.length === 1 ? [] : ['aL']), ...(f.inks ? ['aK'] : [])] : ['aC', 'aM', 'aL', 'aF']).map(k => `<button class="c atg${aiP[k] ? ' on' : ''}" data-s="${k}" aria-pressed="${!!aiP[k]}">${ITEM_L[k]}</button>`).join('')}</div>`;
      const g2 = $('.wzg', wzs); if (g2) g2.scrollLeft = keep; return;
    }
    const sub = tab === 'bgx' && (g === 'col' || g === 'flt' && !poS && !(efS && f.bopts) || g === 'vpick' && vid) || tab === 'fx' && g === 'tmo' ? SUBS[g] : null;
    wzs.classList.toggle('on', !!sub);
    wzs.innerHTML = sub ? `<div class="wzg">${sub.map(([k, l]) => `<button class="c${(g === 'tmo' ? (k === 'mp') === !!st.mp : k === it) ? ' on' : ''}${k === 'filter' && !hasPh() || NOK.has(k) ? ' dimd' : ''}" data-s="${k}">${l}</button>`).join('')}</div>` : '';
  }
  const did2 = () => { push(); draw(); paintStp(); paintInfo(); };
  // 161차 AI 꾸미기: 바꿀 것(색 · 모션 · 구도 · 효과) · 템플릿 낱말 · 감성 → 서버가 조절값을 골라 주고, 그리기는 코드
  const LIQ = () => aiM ? PALS_OF(ps().bg?.id) : [];   // 162차: 지금 템플릿의 색 목록
  const aiP = Object.assign({ aC: true, aM: true, aL: true, aF: true, aK: true, aX: true }, S.pref('aiPart', {}));
  const AD = { busy: false, done: false, snap: null, scene: '', prev: [] };
  async function aiDesign() {
    if (AD.busy || !aiM) return;
    const C = window.APP_CONFIG || {};
    if (!C.SUPABASE_URL || !navigator.onLine) return pop(aiErr('net'));
    AD.busy = true; paintStp();
    const pb = ps().bg || {}, text = [card.ttl || '', cardText(card)].map(x => x.trim()).filter(Boolean).join('\n');
    const sc = (aiM.scenes || []).find(s => s[0] === AD.scene);
    const body = { v: 3, lang: aiLang(), text, scene: sc ? { name: sc[0], hint: sc[1] } : null, tpl: aiTpl() || { name: tplM?.name || '', kind: '아트', desc: '', tags: [], words: aiW() },
      parts: efS ? [...(aiP.aC ? ['color'] : []), ...(aiP.aX ? ['layout'] : [])] : dsg ? [...(aiP.aC ? ['color'] : []), ...(aiP.aL ? ['layout'] : [])] : posS ? [...(aiP.aC ? ['color'] : []), ...(aiP.aL || aiP.aK ? ['layout'] : [])] : Object.keys(aiP).filter(k => aiP[k] && k !== 'aK').map(k => ({ aC: 'color', aM: 'motion', aL: 'layout', aF: 'effect' })[k]),
      pal: aiM.pal, params: aiM.params.map(([k, n, a, b, d]) => ({ k, name: n, min: a, max: b, desc: d })),
      motions: TMO.filter(o => o[0]).map(([id, n]) => ({ id, name: n })), effects: TFX.map(([id, n]) => ({ id, name: n || '기본' })), prev: AD.prev.slice(-3),
      cur: dsg ? { pal: Number.isInteger(card.pal) ? card.pal : null, ap: card.ap || '', tmo: '', tfx: '' } : efS ? { pal: Math.max(0, f.looks.indexOf(f.lookOf(card))), ap: `mix:${f.mixes.indexOf(f.mixOf(card))}`, tmo: '', tfx: '' } : posS ? { pal: Math.max(0, f.looks.indexOf(f.lookOf(card))), ap: `lay:${(f.layouts || ['A', 'B', 'C']).indexOf(f.layoutOf(card))},ink:${card.tink ?? ''}`, tmo: '', tfx: '' } : { pal: pb.pal ?? null, ap: pb.ap || '', tmo: card.tmo || '', tfx: card.tfx || '' } };
    let j = null;
    try {
      const r = await fetch(`${C.SUPABASE_URL}/functions/v1/ai-write`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: C.SUPABASE_ANON_KEY, authorization: `Bearer ${C.SUPABASE_ANON_KEY}` }, body: JSON.stringify(body) });
      j = await r.json().catch(() => null); if (!r.ok) j = { error: j?.error || 'upstream' };
    } catch { j = { error: 'net' }; }
    AD.busy = false;
    if (!wr.isConnected) return;
    if (!j || j.error || !j.design) { paintStp(); return pop(aiErr(j?.error)); }
    const d = j.design; flush();
    if (!AD.snap) AD.snap = clone(card);
    if (dsg) {   // 239차 디자인: 색 조합(card.pal) · 모양(card.ap 'k:v')만, 글꼴 · 글은 그대로
      if (aiP.aC && Number.isInteger(d.pal) && aiM.pal[d.pal]) card.pal = d.pal;
      if (aiP.aL && d.params) card.ap = apFrom(aiM, d.params, card.ap || '');
      AD.done = true; AD.prev.push(JSON.stringify(d).slice(0, 160)); push(); draw(); paintStp(); paintInfo();
      return pop(d.why ? String(d.why).slice(0, 40) : '꾸몄어요', null, 'AI 꾸미기');
    }
    if (efS) {   // 173차 이펙트: 색 조합 · 섞는 방식만, 사진은 그대로
      const A = {}; apFrom(aiM, d.params, '').split(',').forEach(x => { const [k, v] = x.split(':'); A[k] = +v; });
      if (aiP.aC && Number.isInteger(d.pal) && f.looks[d.pal]) card.filter = f.lookFid(card, f.looks[d.pal].id);
      if (aiP.aX && d.params && Number.isFinite(A.mix)) card.filter = f.mixFid(card, f.mixes[Math.max(0, Math.min(f.mixes.length - 1, Math.round(A.mix)))].id);
      AD.done = true; AD.prev.push(JSON.stringify(d).slice(0, 160)); push(); draw(); paintStp(); paintInfo();
      return pop(d.why ? String(d.why).slice(0, 40) : '꾸몄어요', null, 'AI 꾸미기');
    }
    if (posS) {   // 166차 포스터: 룩(장르) · 배치 · 제목 색만, 사진은 그대로
      const A = {}; apFrom(aiM, d.params, '').split(',').forEach(x => { const [k, v] = x.split(':'); A[k] = +v; });
      if (aiP.aC && Number.isInteger(d.pal) && f.looks[d.pal]) card.filter = f.lookFid ? f.lookFid(card, f.looks[d.pal].id) : 'mag-' + f.looks[d.pal].id;
      if (aiP.aL && Number.isFinite(A.lay)) { const o = f.layouts || ['A', 'B', 'C']; card.layout = o[Math.max(0, Math.min(o.length - 1, Math.round(A.lay)))]; }
      if (aiP.aK && Number.isFinite(A.ink)) { const n = Math.round(A.ink); card.tink = n === 5 && card.layout !== 'C' && !f.inkAny ? 2 : Math.max(0, Math.min(5, n)); }
      AD.done = true; AD.prev.push(JSON.stringify(d).slice(0, 160)); push(); draw(); paintStp(); paintInfo();
      return pop(d.why ? String(d.why).slice(0, 40) : '꾸몄어요', null, 'AI 꾸미기');
    }
    const qb = ps().bg;
    if (aiP.aC && Number.isInteger(d.pal) && aiM.pal[d.pal]) qb.pal = d.pal;
    if (aiP.aL || aiP.aM) { const cur = (qb.ap || '').split(','), nx = apFrom(aiM, d.params, qb.ap).split(','); qb.ap = aiM.params.map(([k], i) => (k === 's' || k === 'v' ? aiP.aM : aiP.aL) || !cur[i] || cur[i].includes(':') !== nx[i].includes(':') ? nx[i] : cur[i]).join(','); }
    if (aiP.aL && d.align && ['l', 'c', 'r'].includes(d.align.h) && ['t', 'm', 'b'].includes(d.align.v)) { ps().align = { h: d.align.h, v: d.align.v }; }
    if (aiP.aM && TMO.some(o => o[0] === d.tmo)) { card.tmo = d.tmo; card.tmoP = 1; }
    if (aiP.aF && TFX.some(o => o[0] === d.tfx)) { card.tfx = d.tfx; card.tfxP = 1; }
    syncFirst(); AD.done = true; AD.prev.push(JSON.stringify(d).slice(0, 160));
    push(); draw(); paintStp(); paintInfo();
    pop(d.why ? String(d.why).slice(0, 40) : '꾸몄어요', null, 'AI 꾸미기');
  }
  function delMedia() {   // 174-1차: 사진 · 영상 지우기 → 그라데이션으로
    if (poS && f.sampleBg) { flush(); card.bg = f.sampleBg(); st.g = 'vpick'; st.item = leafOf('vpick'); return did2(), pop('샘플 사진으로 바꿨어요', null, '영상'); }   // 225차 포스터: 영상 지우기 → 샘플 사진
    if (f.noPhoto) { flush(); f.noPhoto(card); st.g = 'pick'; st.item = 'pick'; return did2(), pop(f.noPhotoMsg || '빛만 남겼어요', null, '효과만'); }   // 178차 이펙트: 지우면 빛만
    flush(); const pb = ps().bg || (ps().bg = {}); clearPhoto(pb); delete pb.hex; delete pb.pos;
    pb.id = FREE.find(b => b.kind === 'g').id; if (!pb.seed) pb.seed = newSeed(); syncFirst();
    st.item = leafOf(st.g); did2(); pop('지웠어요', null, ITEM_L[st.g] || '배경');
  }
  function chkTap(k) {
    flush();
    if (!chkVal(k)) return pop('1단계에서 적어 주세요', null, k === 'p' ? '장소' : '서명');
    if (k === 'd') { card.showDate = !dateOn(card); card.datePos = infoPos(card); } else if (k === 'p') card.plOn = !card.plOn; else card.sgOn = !card.sgOn;
    return did2();
  }
  if (stp && wzs) {   // 174차: 3줄 고르기 칩
    wzs.addEventListener('pointerdown', e => e.preventDefault());
    wzs.addEventListener('click', e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      const k = b.dataset.s; covEnd();
      if (b.classList.contains('dimd')) { shake(b); return NOK.has(k) ? pop(NOPE, null, k === 'mo' ? '모션' : '') : pop('사진이나 영상을 넣으면 쓸 수 있어요', null, '필터'); }
      if (st.g === 'aiD') {
        if (k === 'Ago') return aiDesign();
        if (k === 'Aback') { if (AD.snap) { card = clone(AD.snap); AD.snap = null; AD.done = false; push(); draw(); paintStp(); paintInfo(); pop('처음 모습으로', null, 'AI 꾸미기'); } return; }
        aiP[k] = !aiP[k]; if (!Object.values(aiP).some(Boolean)) aiP[k] = true; S.setPref('aiPart', aiP); paintStp(); return pop(`${ITEM_L[k]} ${aiP[k] ? '바꿔요' : '그대로'}`, null, 'AI 꾸미기');
      }
      if (k === 'vpick') { picker.accept = 'video/*'; return pickPhoto(); }
      if (k === 'delph') return delMedia();
      if (st.g === 'tmo') st.mp = k === 'mp'; else st.item = k;
      paintStp(); paintInfo();
    });
  }
  if (stp) {
    row2.addEventListener('pointerdown', e => e.preventDefault());
    row2.addEventListener('click', e => {
      if (!stp) return;
      const r = e.target.closest('[data-r]');
      if (r) { flush(); card.ratio = r.dataset.r; push(); sizeCard(); draw(); paintStp(); paintInfo(); return; }
      const ck2 = B4 && e.target.closest('[data-ck]'); if (ck2) return chkTap(ck2.dataset.ck);
      const b = e.target.closest('[data-i]'); if (!b) return;
      if (b.classList.contains('dimd')) { shake(b); return pop((b.dataset.i === 'tfx' || b.dataset.i === 'tmo') && !NOK.has(b.dataset.i) && mpgNow() ? '글이 카드 2장 이상이면 쓸 수 없어요' : NOPE, null, ITEM_L[b.dataset.i] || ''); }   // 174차: 못 쓰는 칸 = 흐리게 + 안내
      if (b.classList.contains('off')) return shake(b);
      const k = b.dataset.i, pb = ps().bg;
      if (B4) {
        covEnd();
        if (k[0] === 'G') { st.g = k.slice(1); paintStp(); return paintInfo(); }
        if (['col', 'flt', 'tfx', 'tmo', 'pick', 'vpick', 'aiD', 'plo', 'tink', ...(efS ? ['look', 'mix', 'spd', 'pat'] : posS && f.pats ? ['pat'] : []), ...(posS && f.dots ? ['dot'] : []), ...(artS && f.aopts ? ['aop'] : [])].includes(k)) { st.g = k; st.item = leafOf(k); st.mp = dsg && k === 'tmo'; paintStp(); return paintInfo(); }
        if (k === 'shuf' && (artS || posS)) { flush(); doShuf(b); paintStp(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 260); return pop(shufRel ? 'AI · 고른 색을 풀고 새로 섞었어요' : '셔플', null, '효과'); }
        if (k === 'shuf') { flush(); delete card.pal; f.shuffle?.(card); card.seed = newSeed(); push(); draw(); paintStp(); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 260); return pop('표시 · 색 조합', null, '셔플'); }   // 175차 디자인: 누를 때마다 바로
      }
      if (k === 'pick' || k === 'vpick') { picker.accept = k === 'vpick' ? 'video/*' : 'image/*'; return pickPhoto(); }
      if (k === 'noph' && f.noPhoto) { flush(); f.noPhoto(card); st.tab = 'img'; tools(); return did2(), pop(f.noPhotoMsg || '빛만 남겼어요', null, ITEM_L.noph); }   // 173차 이펙트: 사진 없이 빛만
      if (k !== 'cover') covEnd();
      if (k === 'Ago') return aiDesign();
      if (k === 'Aback') { if (AD.snap) { card = clone(AD.snap); AD.snap = null; AD.done = false; push(); draw(); paintStp(); paintInfo(); pop('처음 모습으로', null, 'AI 꾸미기'); } return; }
      if (st.tab === 'aid') { aiP[k] = !aiP[k]; if (!Object.values(aiP).some(Boolean)) aiP[k] = true; S.setPref('aiPart', aiP); paintStp(); return pop(`${ITEM_L[k]} ${aiP[k] ? '바꿔요' : '그대로'}`, null, 'AI 꾸미기'); }
      st.item = k; paintStp(); paintInfo();
    });
    wz3.addEventListener('click', e => {
      const rb = e.target.closest('[data-r]');
      if (rb) { flush(); card.ratio = rb.dataset.r; push(); sizeCard(); draw(); paintStp(); paintInfo(); return; }
      const ckb = e.target.closest('[data-ck]');
      if (ckb) return chkTap(ckb.dataset.ck);
      const x = e.target.closest('[data-v]'); if (!x) return;
      const v = x.dataset.v, t = B4 && st.g === 'aiD' ? 'aid' : B4 && st.g === 'plo' ? 'plo' : st.tab, it = st.item, pb = ps().bg || (ps().bg = {});
      if (v === 'pick' || v === 'vpick') { picker.accept = v === 'vpick' ? 'video/*' : 'image/*'; return pickPhoto(); }
      if (v === 'delph') return delMedia();
      if (v === 'noph') { if (x.classList.contains('off') || !f.noPhoto) { shake(x); return f.noPhoto ? undefined : pop('이 템플릿은 사진이 있어야 해요', null, ITEM_L.noph); } flush(); f.noPhoto(card); return did2(), pop(f.noPhotoMsg || '빛만 남겼어요', null, ITEM_L.noph); }
      if (v === 'smp' && f.sampleBg) { if (x.classList.contains('off')) return shake(x); flush(); card.bg = f.sampleBg(); return did2(), pop('샘플 사진으로 바꿨어요', null, '사진'); }   // 185차   // 173-1차
      flush();
      if (t === 'font') { const o = fontOf(v); card.font = o.id; did2(); return pop(o.name, null, '글꼴'); }
      if (it === 'tink') { if (x.classList.contains('dimd')) { shake(x); return pop('흰색은 제목 겹침 배치에서 써요', null, '제목 색'); } if (v === 'iA') delete card.tink; else card.tink = +v.slice(1); did2(); return pop(v === 'iA' ? '자동 · 셔플마다 바뀌어요' : ['빨강', '파랑', '검정', '주황', '초록', '흰색'][card.tink] || '', null, '제목 색'); }
      if (t === 'plo' && v[0] === 'L') { card.layout = v.slice(1); if (card.tink === 5 && card.layout !== 'C' && !f.inkAny) delete card.tink; did2(); return pop(f.layoutName[card.layout], null, '배치'); }   // 166차 포스터
      if (it === 'look' && v[0] === 'k') { const o = f.looks.find(l => l.id === v.slice(1)); card.filter = f.lookFid ? f.lookFid(card, o.id) : 'mag-' + o.id; did2(); return pop(o.name, null, ITEM_L.look); }
      if (it === 'spd' && v[0] === 'g') { card.gsp = +v.slice(1); did2(); return pop(f.speeds[card.gsp].name, null, '속도'); }
      if (it === 'bop' && v[0] === 'b' && f.bopts) { const o = f.bopts.find(q => q.id === v.slice(1)); card[f.bopKey] = o.id; did2(); return pop(o.name, null, f.bopLabel); }   // 247차: 셔플해도 그대로
      if (it === 'aop' && v[0] === 'o' && f.aopts) { const b = ps().bg, id = v.slice(1), o = f.aopts.find(q => q.id === id); if (id) b[f.aopKey] = id; else delete b[f.aopKey]; syncFirst(); did2(); return pop(o.name, null, f.aopLabel); }   // 242차: 아트 옵션 칸 (셔플해도 그대로, 자동 = 셔플마다)
      if (it === 'pat' && v[0] === 'n' && f.pats) { const o = f.pats.find(l => l.id === v.slice(1)); card.filter = f.patFid(card, o.id); did2(); return pop(o.name, null, f.patLabel || '패턴'); }   // 179차 · 188차 롱 셔터 = 움직임
      if (it === 'dot' && v[0] === 'd' && f.dots) { const id = v.slice(1); if (id === 'r') delete card.dot; else card.dot = +id; did2(); return pop(f.dotOf(card).name, null, f.dotLabel || '점'); }   // 227-4차
      if (it === 'mix' && v[0] === 'x') { const o = f.mixes.find(l => l.id === v.slice(1)); card.filter = f.mixFid(card, o.id); did2(); return pop(o.name, null, f.mixLabel || '섞는 방식'); }
      if (it === 'tpos' && mpgNow()) { if (x.classList.contains('dimd')) shake(x); return pop(x.classList.contains('dimd') ? '글이 카드 2장 이상이면 쓸 수 없어요' : '글이 2장 이상이면 위에서 시작해요', null, '글 위치'); }   // 176-6차: 고른 위치는 그대로 두고, 1장이 되면 돌아와요
      if (it === 'tpos') {
        const a = ps().align || { h: 'l', v: 'm' };
        if (v === 'PF') { if (a.x == null) { ps().align = { ...a, x: 0, y: 0 }; syncFirst(); did2(); } else paintStp(); hintGrid(); return pop('카드의 글을 끌어서 옮겨요', null, '글 위치 · 자유'); }   // 176-2차 (12-09 앤드류): 자유를 눌러야 끌기가 켜져요
        const { x: _x, y: _y, ...rest } = a; ps().align = { ...rest, v: v.slice(1) }; syncFirst(); did2(); return pop({ t: '위', m: '가운데', b: '아래' }[v.slice(1)], null, '글 위치');
      }
      if (it === 'size' && v[0] === 'L') { card.lh = v.slice(1); did2(); return pop(LH_L[card.lh], null, '줄간격'); }
      if (it === 'size') { card.size = v; did2(); return pop(SZ_L[v], null, '크기'); }
      if (it === 'lh') { card.lh = v; did2(); return pop(LH_L[v], null, '줄간격'); }
      if (it === 'al') { const hv = v.slice(1); ps().align = { ...(ps().align || { h: 'l', v: 'm' }), h: hv }; syncFirst(); did2(); return pop({ l: '왼쪽', c: '가운데', r: '오른쪽' }[hv] + ' 정렬', null, '정렬'); }
      if (it === 'cover' && v === 'cap') {   // 155차: 창이 멈춘 장면을 커버로
        const t = st.covT ?? pb.cvt ?? pb.t0 ?? 0;
        return V.capture(pb, t, true).then(c => { flush(); Object.assign(pb, { ph: c.ph, tone: c.tone }); pb.cvt = t; st.covT = t; syncFirst(); push(); paintStp(); paintInfo(); pop('커버로 담았어요 · 옮겨서 다시 담을 수 있어요', null, '영상'); }).catch(console.error);   // 174-1차: 재생 중인 영상 요소는 건드리지 않고 (아이폰에서 담은 뒤 멈추던 것)
      }
      if (it === 'h' || it === 'v') { const { x: _x, y: _y, ...rest } = ps().align || { h: 'l', v: 'm' }; ps().align = { ...rest, [it]: v }; syncFirst(); did2(); return; }
      if (it === 'bold') { card.bold = v === '1'; return did2(); }
      if (it === 'tfx') { card.tfx = v.slice(1); card.tfxP = 1; did2(); return pop(TFX.find(o => o[0] === card.tfx)[1], null, '효과'); }
      if (it === 'tmo' && v[0] === 'Q') { const n = TMP.find(o => o[0] === v.slice(1)) || TMP[0]; if (n[0]) card.tmp = n[0]; else delete card.tmp; did2(); return pop(n[1], null, '모션'); }
      if (it === 'apal' && v === 'qA') { delete pb.pal; syncFirst(); did2(); return pop('자동 · 셔플마다 바뀌어요', null, '색'); }
      if (it === 'apal' && v[0] === 'q') { pb.pal = +v.slice(1); syncFirst(); did2(); return pop(LIQ()[pb.pal][0], null, '색'); }
      if (t === 'aid') {
        if (v === 'Ago') return aiDesign();
        if (v === 'Aback') { if (AD.snap) { card = clone(AD.snap); AD.snap = null; AD.done = false; push(); draw(); paintStp(); paintInfo(); pop('처음 모습으로', null, 'AI 꾸미기'); } return; }
        if (v[0] === 'W') { aiWT(v.slice(1)); return paintStp(); }
        if (v[0] === 'S') { AD.scene = AD.scene === v.slice(1) ? '' : v.slice(1); paintStp(); return pop(AD.scene ? AD.scene + ' · 만들기를 눌러요' : '내 글에 맞춤', null, 'AI 꾸미기'); }
        return;
      }
      if (it === 'cmb' && v === 'pA') { delete card.pal; delete card.palPos; did2(); return pop('자동 · 셔플마다 바뀌어요', null, '색 조합'); }
      if (it === 'cmb' && v[0] === 'p') { card.pal = +v.slice(1); delete card.palPos; did2(); return pop(CMB[card.pal][0], null, '색 조합'); }
      if (it === 'tmo' && v === 'P') { const i = TMP.findIndex(o => o[0] === (card.tmp || '')), n = TMP[(i + 1) % TMP.length]; card.tmp = n[0]; if (!card.tmp) delete card.tmp; did2(); return pop(n[1], null, '재생'); }
      if (it === 'tmo') { card.tmo = v.slice(1); card.tmoP = 1; did2(); return pop(TMO.find(o => o[0] === card.tmo)[1], null, '모션'); }
      if (it === 'ink' && v === 'auto') { card.ink = null; delete card.inkPos; return did2(); }
      if (it === 'lay') { if (x.classList.contains('dimd')) { shake(x); return pop('날짜 · 장소 · 서명을 먼저 켜 주세요', null, '위치'); } const p = POSN[+v]; card.datePos = p[0]; card.dh = p[1]; did2(); return pop(p[3], null, '배치'); }
      if (v[0] === 'h' && (it === 'sol')) { clearPhoto(pb); pb.id = 'hex'; pb.hex = v.slice(1); syncFirst(); return did2(); }
      if (v[0] === 'b' && (it === 'sol' || it === 'gra')) { clearPhoto(pb); delete pb.hex; delete pb.pos; pb.id = v.slice(1); if (!pb.seed) pb.seed = newSeed(); syncFirst(); did2(); return pop(findBg(pb.id).name, null, ITEM_L[it]); }
      if (it === 'dim') { pb.dim = +v === 1 ? 'dark' : 'd' + v; syncFirst(); did2(); return pop(['끔', '약', '중', '강'][+v], null, '딤'); }
      if (it === 'grain') { if (+v) pb.grain = +v; else delete pb.grain; syncFirst(); return did2(); }
      if (it === 'filter') {
        const o = filterOf(v.slice(1));
        if (o.id === 'leak') card.leak = card.filter === 'leak' ? ((card.leak | 0) + 1) % 4 : Math.floor(Math.random() * 4);
        card.filter = o.id; did2(); return pop(o.name, null, '필터');
      }
      if (v === 'vcov' && efS) {   // 173-2차: 지금 보이는 장면을 커버로 (타임라인을 밀어 고른 뒤)
        st.vpause = true; V.setPaused(true); const tt = V.playing()?.v.currentTime;
        return V.capture(pb).then(c => { flush(); Object.assign(pb, { ph: c.ph, tone: c.tone }); pb.cvt = tt ?? pb.t0 ?? 0; syncFirst(); did2(); pop('커버', null, '영상'); }).catch(console.error);
      }
      if ((it === 'tl' || it === 'mvd') && v === 'play') { st.vpause = !st.vpause; V.setPaused(st.vpause); x.innerHTML = st.vpause ? PLAY : PAUSE; }
    });
    wz3.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  }
  // 색 막대 (글자색 · 선택 컬러): 밀면 바로 바뀌고 손을 떼면 기록해요
  function hueBar(bar) {
    const ink = bar.dataset.w === 'ink', pal = bar.dataset.w === 'pal', knob = $('i', bar);   // 158차: pal = 디자인 직접 색
    let d = null;
    const at = e => { const r = bar.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
    const live = p => {
      const c = hueAt(p); knob.hidden = false; knob.style.left = Math.max(0, Math.min(1, p)) * 100 + '%';
      if (ink) $$('.pg', el).forEach(pg => { pg.style.color = c; });
      else if (pal) { const P = comboOf({ pal: c }); paintCombo(el, P); el.style.color = P.ink; }
      else { const pg = $(`.pg[data-i="${st.pg}"]`, el); if (pg) { $$('.bgi, .dimL, canvas.bgc', pg).forEach((x, j) => { if (j) x.style.display = 'none'; else { x.className = 'bgi'; x.style.background = c; } }); if (!card.ink) pg.style.color = inkOn(c); } }
      return c;
    };
    bar.addEventListener('pointerdown', e => { e.preventDefault(); d = { id: e.pointerId }; bar.setPointerCapture?.(e.pointerId); d.c = live(d.p = at(e)); });
    bar.addEventListener('pointermove', e => { if (d && e.pointerId === d.id) d.c = live(d.p = at(e)); });
    const end = () => {
      if (!d) return; const { c, p } = d; d = null; flush();
      if (ink) { card.ink = c; card.inkPos = Math.max(0, Math.min(1, p)); }
      else if (pal) { card.pal = c; card.palPos = Math.max(0, Math.min(1, p)); }
      else { const pb = ps().bg; clearPhoto(pb); pb.id = 'hex'; pb.hex = c; pb.pos = Math.max(0, Math.min(1, p)); S.setPref('hexes', [c, ...S.pref('hexes', []).filter(x => x !== c)].slice(0, 6)); syncFirst(); }
      did2();
    };
    bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
  }

  // 1단계 AI 글쓰기: 위 칸에 바로 (키보드는 그대로 '추가 입력'에). 글 길이 · 감성 · 주제 줄 → 누르면 그 자리에 칩 줄(↩)
  const wza = $('.wza'), wzrows = $('.wzrows'), wzab = $('.wzab'), wzin = $('.wzin');
  const AW = { mode: 'set', row: null, res: null, busy: false };
  function aiOpenW(mode) {
    if (st.panel) closePanel(false);
    chkDone(true);
    flush(); AW.mode = mode; AW.row = null; AW.res = null;
    wzin.value = aiSet.x || '';
    wr.classList.add('aiw2');
    wzin.focus({ preventScroll: true });
    aiPaintW(); paintInfo(); tools();
  }
  function aiClose(silent) {
    wr.classList.remove('aiw2'); AW.row = null; AW.res = null;
    if (!silent) caretEnd(st.pg);
    paintInfo(); tools(); requestAnimationFrame(() => applySize(true));
  }
  function aiPaintW() {
    const row = (k, lab, val) => `<button class="wzrow" data-row="${k}"><span>${lab}</span><b class="${val ? '' : 'mo'}">${esc(val || '고르기')}</b></button>`;
    const strip = (k, opts) => `<div class="wzst"><button class="k" data-back="1" aria-label="돌아가기">${ic('ret')}</button><div class="wzsc">${opts.map(([v, l]) => `<button class="chp${String(aiSet[k]) === String(v) ? ' sel' : ''}" data-k="${k}" data-v="${esc(String(v))}">${esc(l)}</button>`).join('')}</div></div>`;
    const wRow = () => tplW.length ? `<div class="wzrow wzw"><span>${esc(tplM?.name || '템플릿')} 낱말</span><div class="wzwc">${tplW.map(w => `<button class="chp${aiW().includes(w) ? ' sel' : ''}" data-tw="${esc(w)}">${esc(w)}</button>`).join('')}</div></div>` : '';
    const go = $('.wzgo', wza); go.textContent = AW.busy ? '만드는 중' : '만들기'; go.classList.toggle('wk', AW.busy); go.classList.toggle('dis', !aiSet.b && !aiSet.h);
    wza.classList.toggle('hasab', AW.mode === 'act' || !!AW.res);
    if (AW.mode === 'act') {
      wzrows.innerHTML = `<p class="wzsum">${esc(aiSum())}</p>`;
      wzab.innerHTML = `<button class="okp sec" data-w="set">설정하기</button><button class="okp${st.aiBusy ? ' wk' : ''}" data-w="again">${st.aiBusy ? '만드는 중' : '다시 생성'}</button>`;
    } else if (AW.res) {
      wzrows.innerHTML = `<p class="wzsum">${esc(aiSum())}</p>${AW.res.head ? `<div class="wzar h" contenteditable="plaintext-only" spellcheck="false">${esc(AW.res.head.replace(/\n+/g, ' '))}</div>` : ''}${AW.res.body ? `<div class="wzar b" contenteditable="plaintext-only" spellcheck="false">${esc(AW.res.body)}</div>` : ''}`;
      wzab.innerHTML = `<button class="okp sec" data-w="set">설정 바꾸기</button><button class="okp sec${AW.busy ? ' wk' : ''}" data-w="go">${AW.busy ? '만드는 중' : '다시 생성'}</button><button class="okp" data-w="put">글에 넣기</button>`;
    } else {
      const B = [...(stp && !dsg ? [[0, '없음']] : []), ...[1, 2, 3, 4, 5].map(n => [n, `${n}줄`])], H = [['', '없음'], ['kw', '키워드'], ['1', '1줄'], ['2', '2줄']];
      wzrows.innerHTML = AW.row === 'h' ? strip('h', H) : AW.row === 'b' ? strip('b', B) : AW.row === 'm' ? strip('m', AI_MOOD.map(x => [x, x])) : AW.row === 't' ? strip('t', AI_TOPIC.map(x => [x, x]))
        : (dsg ? wRow() : row('h', '제목', aiSet.h ? (aiSet.h === 'kw' ? '키워드' : aiSet.h + '줄') : '없음')) + row('b', '내용', aiSet.b ? `${aiSet.b}줄` : '없음') + row('m', '감성', aiSet.m) + row('t', '주제', aiSet.t);
      wzab.innerHTML = '';
    }
  }
  async function aiMakeW() {
    if (AW.busy) return;
    if (!aiSet.b && !aiSet.h) return pop('제목이나 내용을 골라 주세요');
    AW.busy = true; aiPaintW();
    S.setPref(aiKey, { b: aiSet.b, h: aiSet.h, m: aiSet.m, t: aiSet.t, x: aiSet.x });
    const prev = [...(st.aiLast?.prev || []), ...(AW.res ? [aiPrev(AW.res)] : [])].slice(-3);
    const r = await aiCall(prev);
    AW.busy = false;
    if (!wr.isConnected || !wr.classList.contains('aiw2')) return;
    if (r.error) { aiPaintW(); return pop(aiErr(r.error)); }
    AW.res = r; st.aiLast = { ...(st.aiLast || {}), prev: [...prev, aiPrev(r)].slice(-3) }; aiPaintW();
  }
  if (stp) {
    wza.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });   // 눌러도 키보드 그대로
    wza.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.w === 'close') return aiClose();
      if (b.dataset.row) { AW.row = b.dataset.row; return aiPaintW(); }
      if (b.dataset.tw) { aiWT(b.dataset.tw); aiPaintW(); return paintInfo(); }   // 158차: 템플릿 낱말 켜고 끄기
      if (b.dataset.back) { AW.row = null; return aiPaintW(); }
      if (b.dataset.k) {
        const k = b.dataset.k, v = b.dataset.v;
        if (k === 'b') aiSet.b = +v; else if (k === 'h') aiSet.h = v; else aiSet[k] = aiSet[k] === v ? '' : v;
        AW.row = null; aiPaintW(); return paintInfo();
      }
      const w = b.dataset.w;
      if (w === 'set') { AW.mode = 'set'; AW.res = null; return aiPaintW(); }
      if (w === 'go') return aiMakeW();
      if (w === 'again') { aiClose(); return aiAgain(); }
      if (w === 'put') {
        const tx = q => ($(q, wza)?.innerText || '').replace(/​/g, '').trim();
        const b = tx('.wzar.b'), h = tx('.wzar.h').replace(/\s*\n+\s*/g, ' ').slice(0, 40); if (!b && !h) return;
        aiClose();
        if (h) { flush(); card.ttl = h; wti.value = h; }   // 173-5차: AI 글을 넣어도 제목 · 내용 체크는 그대로
        if (b) aiPut({ body: b, head: '' }); else { push(); draw(); }
        paintInfo(); pop('넣었어요', null, 'AI 글쓰기');
      }
    });
    wzin.addEventListener('input', () => { aiSet.x = wzin.value; });
    wzin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); aiMakeW(); } });
  }

  // 책장 · 달력에서 고치러 왔으면 끝나고 그 화면으로 (큰 화면도 그 카드로 다시)
  const from = !isNew && editFrom?.id === card.id ? editFrom.hash : null;
  const came = lastHash;   // 템플릿 소개에서 들어왔으면 뒤로 = 그 소개
  const backTo = () => { reopen = card.id; editFrom = null; if (lastHash === from) history.back(); else location.replace(from); };
  $('[data-a=back]').onclick = async () => {
    const changed = st.hi > 0 || !!st.timer || !!st.dirty;   // 고치기: 들어온 뒤 바꾼 게 있는지 (되돌리기로 처음 모습이면 없음)
    clearTimeout(st.timer);
    if (isNew) { if (hasText()) S.saveDraft(did, card); else S.clearDraft(did); }
    // 11-20 (앤드류): 고치기에서 뒤로는 저장하지 않아요. 바뀐 게 있으면 한 번 물어보고 버려요. 저장은 ✓완료만
    else if (changed && !(await ask('고친 내용을 버릴까요?', '버리기'))) return;
    if (from) return backTo();
    if (isNew && /^#\/ti\//.test(came || '')) return history.back();
    if (like && likeBack && came === likeBack.from) {   // 이 포맷으로 쓰기: 누른 화면으로 (홈 피드는 그 카드가 가운데, 다른 화면은 보던 자리)
      const lb = likeBack; likeBack = null;
      const feedish = /^(#\/?)?$/.test(came) ? homeView() !== 'cal' : /^#\/(feed|at|done)/.test(came);
      if (feedish) homeAt = lb.id; else keepY = lb.y;
      return history.back();
    }
    go(isNew ? '#/pick' : `#/at/${card.id}`);   // 바로 앞 화면으로: 새로 쓰기는 포맷 고르기, 고치기는 피드의 그 카드
  };
  $('[data-a=ok]').onclick = () => {   // 11-04: 글 없이 배경 · 날짜만 있는 카드도 올릴 수 있어요
    if (stp && st.step < 3) return goStep(st.step + 1);   // 153차: 다음 단계로 (3단계 완료 = 저장 · 피드)
    if (stp) { flush(); if (typingNow()) document.activeElement.blur(); }
    // 11-27 앤드류: 키보드 쓰기의 위 ✓ = 글 완료 → 쓰기메인. 쓰기메인의 위 ✓ = 카드 완료 → 저장 · 피드
    if (!stp && infOpen()) { flush(); closeInf(); return pop('완료', null, '날짜 · 장소 · 서명'); }   // 날짜 · 장소 · 서명 화면의 위 ✓ = 그 화면만 닫기 → 쓰기메인
    if (!stp && wr.classList.contains('typ')) {
      flush(); st.hold = false;
      if (aiOpen()) closeAi();
      if (st.panel) closePanel(false);
      if (typingNow()) document.activeElement.blur();
      mode(); return pop('글 완료');
    }
    if (isNew) { card.id = S.uid(); card.created = new Date().toISOString(); S.clearDraft(did); }
    delete card.sample; delete card.ex; S.saveCard(card);
    const pl = (card.place || '').trim();   // 최근 장소 (장소 칸에서 다시 고를 수 있게)
    if (stp && (card.signTxt || '').trim()) S.setPref('sign', card.signTxt.trim());
    if (pl) S.setPref('places', [pl, ...S.pref('places', []).filter(x => x !== pl)].slice(0, 20));
    if (card.fmt === 'text') { S.setPref('font', card.font); S.setPref('datePos', infoPos(card)); S.setPref('dh', card.dh || 'l'); }   // 다음 새 카드는 이 글꼴 · 날짜 줄 자리로 시작
    { const b0 = card.pst?.[0]?.bg || card.bg; if (card.fmt === 'text' && b0?.id && b0.id !== 'photo') S.setPref('lastBg', { id: b0.id, dim: b0.dim, ...(b0.hex ? { hex: b0.hex, pos: b0.pos } : {}) }); }   // 컬러로 쓰기는 이 색으로 시작
    shrinkLater(card.id);   // 영상은 뒤에서 10초 · 720으로 줄여 둬요
    S.setPref('ratio', card.ratio || '45'); S.setPref('sg', card.sg || ''); if (card.sg) S.setPref('sgLast', card.sg); S.setPref((card.tpl || card.fmt !== 'text' ? 'tdate:' : 'showDate:') + card.fmt, dateOn(card));
    // 다 됐다는 표시: 가운데 큰 체크가 잠깐 떴다가 피드로
    const ok = $('[data-a=ok]'); ok.disabled = true; document.activeElement?.blur?.();
    const mk = document.createElement('div'); mk.className = 'okmark'; mk.innerHTML = `<span>${ic('check')}</span>`; document.body.appendChild(mk);
    if (isNew) askLater = true;
    setTimeout(() => { mk.remove(); if (from) backTo(); else go(`#/feed/${card.id}`); }, 900);
  };

  paintMeta(); paintRow2(); mode(); sizeCard(); draw(); kb();
  if (stp) stpInit();
  if (intent?.photo) usePhoto(intent.photo);   // 쓰기 홈 '사진으로 쓰기'에서 고른 사진
  document.fonts?.ready.then(() => el && fitCard(el, vc()));
}

// 카드에 쓰인 내 사진을 먼저 읽어 두고 시작해요
/* ── 프로필 · 설정 ──────────────────────────────────── */
// 나: 이름 · 아이디 · 사진(256px)은 지금은 이 기기에만 (계정 연결 후 서버로)
const meOf = () => ({ name: '', id: '', photo: '', ...S.pref('me', {}) });
const setMe = o => S.setPref('me', { ...meOf(), ...o });
function avStyle() { const p = meOf().photo; return p ? ` style="background-image:url(${p})"` : ''; }

// 프로필 한 줄: 저작권이 끝난 작가의 짧은 문장 (종교 · 정치 인물은 빼요). 한 줄에 들어가는 길이만. 들어올 때마다 하나씩 차례로, 누르면 지은이
const LINES = [
  ['내일은 아직 새날이에요.', '몽고메리 · 빨간 머리 앤'],
  ['상상할 여지가 있잖아요.', '몽고메리 · 빨간 머리 앤'],
  ['폭풍은 두렵지 않아요.', '올컷 · 작은 아씨들'],
  ['단순하게, 단순하게.', '소로 · 월든'],
  ['꿈 쪽으로 당당히 걸어요.', '소로 · 월든'],
  ['지금 바로 살기 시작해요.', '세네카 · 루킬리우스에게 보낸 편지'],
  ['오늘이 가장 좋은 날이에요.', '에머슨 · 일과 날'],
];

// 통계: 쓴 날 · 카드 · 글자 · 자주 쓴 종류 · 곳 · 때 · 색 (쌓인 값만, 연속 기록은 안 세요)
const SLOT = h => h < 5 ? '새벽' : h < 11 ? '아침' : h < 17 ? '오후' : h < 21 ? '저녁' : '밤';
const slotOf = c => c.created ? SLOT(new Date(c.created).getHours()) : '';
const kindOf = c => (T.labelOf(c) || '').replace(' · ', ' ');
const placeOf = c => (c.place || '').trim();
function bgName(c) {
  const b = c.bg; if (!b) return '';
  if (b.id === 'hex') return '직접 색';
  const f = findBg(b.id); return f.photo ? '내 사진' : f.name || '';
}
// 카드 배경만 꺼내 써요 (사진 · 그라데이션 · 단색 · 작품). 코드 배경은 그 색으로
// 사진 · 작품은 원본(1440px)을 그대로 깔면 들어올 때 디코딩하느라 넘기기가 멈춰요 → 작은 사본(짧은 변 480px)을 한 번 만들어 써요
function bgCss(c) {
  const cb = c.bg; if (!cb) return '';
  if (cb.id === 'hex') return cb.hex || '';
  const b = findBg(cb.id);
  if (b.photo) { const u = P.url(cb.ph); return u ? `url(${u}) ${cb.x ?? 50}% ${cb.y ?? 50}%/cover` : ''; }
  if (b.img) return `url(${b.img}) center/cover`;
  return b.css || `linear-gradient(160deg, ${b.tone}, #141416)`;
}
const THUMB = new Map();
function thumb(src) {
  if (!THUMB.has(src)) THUMB.set(src, (async () => {
    const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode();
    const k = Math.min(1, 480 / Math.min(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
    cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    return URL.createObjectURL(await new Promise(r => cv.toBlob(r, 'image/jpeg', .82)));
  })().catch(() => src));
  return THUMB.get(src);
}
const fillThumbs = root => $$('[data-th]', root).forEach(el => thumb(el.dataset.th).then(u => { el.style.background = `url(${u}) ${el.dataset.pos}/cover`; }));
// 넘기는 줄 아래 점 · 대시: 쪽이 많아도 점은 5개까지, 지금 쪽 = 대시
const dotsHtml = (n, k) => { if (n < 2) return ''; const a = Math.max(0, Math.min(n - 5, k - 2)); return Array.from({ length: Math.min(n, 5) }, (_, i) => `<i class="${a + i === k ? 'on' : ''}"></i>`).join(''); };

const most = xs => { const m = new Map(); let top = '', n = 0; xs.forEach(x => { if (!x) return; const k = (m.get(x) || 0) + 1; m.set(x, k); if (k > n) { n = k; top = x; } }); return top; };
const chars = n => n < 1e4 ? `${n.toLocaleString('ko-KR')}자` : `${(n / 1e4).toFixed(1).replace(/\.0$/, '')}만 자`;
const statsOf = list => ({
  days: new Set(list.map(c => c.date).filter(Boolean)).size, n: list.length,
  chars: list.reduce((s, c) => s + cardText(c).replace(/\s/g, '').length, 0),
  kind: most(list.map(kindOf)), place: most(list.map(placeOf)), when: most(list.map(slotOf)), col: most(list.map(bgName)),
  long: Math.max(0, ...list.map(c => cardText(c).replace(/\s/g, '').length)),
  avg: list.length ? Math.round(list.reduce((s, c) => s + cardText(c).replace(/\s/g, '').length, 0) / list.length) : 0,
  wd: most(list.map(c => c.date ? WD[dayOf(c.date).getDay()] + '요일' : '')),
  ratio: most(list.map(c => ({ 45: '4:5', 916: '9:16', 11: '1:1', 32: '3:2', 169: '16:9' })[c.ratio || '45'])),
});

// 프로필 (10-29 v11): 위 판 = 홈 무드 + 고운 노이즈 (아래만 둥글게). 사진 · 이름 · @아이디 · 칩 / 한 줄 / 통계 카드 7장 (옆으로 밀어요)
// 통계 카드 바탕은 들어올 때마다 내 카드 배경에서 새로 골라요 (값 · 순서는 그대로). 아래는 달마다 돌아보기 (누르면 책장 달력 그달)
function viewMe() {
  const all = S.cards(), st = statsOf(all), me = meOf();
  const li = (S.pref('meLine', -1) + 1) % LINES.length, ln = LINES[li]; S.setPref('meLine', li);   // 들어올 때마다 다음 문장 (끝까지 보면 처음부터)
  const NONE = '없어요';
  // 8칸 2열 (10-31: 10 → 8, 아래 그래프가 첫 화면에 들어오게): 전체 | 월별. 칸 바탕은 들어올 때 한 번 고르고, 값만 바뀌어요
  // 10-31: 칸 바탕 = 쓰기 화면의 그라데이션 · 솔리드에서 겹치지 않게 8개를 랜덤으로 (사진 · 작품은 안 써요, 처음 쓰는 사람도 같아요)
  const tileBg = FREE.filter(b => b.name !== '먹색').sort(() => Math.random() - .5).slice(0, 8).map(b => ({ attr: ` style="background:${b.css}"`, lt: b.ink !== '#fff' }));
  const vals = s => [[`${s.days}일`, '쓴 날'], [`${s.n}장`, '카드'], [s.n ? `${s.avg}자` : NONE, '한 장 평균'],
    [s.kind ? TPL.stripKind(s.kind) : NONE, '자주 쓴 템플릿'], [s.col || NONE, '자주 쓴 배경'], [s.place || NONE, '자주 쓴 곳'], [s.when || NONE, '자주 쓴 때'], [s.wd || NONE, '자주 쓴 요일']];
  const by = new Map(); all.filter(c => c.date).forEach(c => { const m = c.date.slice(0, 7); by.has(m) ? by.get(m).push(c) : by.set(m, [c]); });
  const months = [...by.keys()].sort();   // 오래된 달 → 이번 달
  // 그래프: 7달씩, 처음엔 이번 달이 가운데 (지난 3달 · 이번 달 · 다음 3달). 옆으로 밀면 7달씩 지난 쪽으로, 처음 쓴 달이 든 쪽까지
  const T = S.today().slice(0, 7);
  const addM = (m, k) => { const [y, mo] = m.split('-').map(Number), t = y * 12 + mo - 1 + k; return `${Math.floor(t / 12)}-${p2(t % 12 + 1)}`; };
  const diffM = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y1 - y2) * 12 + m1 - m2; };
  const first = months[0] || T, pageOf = m => Math.ceil(diffM(m, T) / 7) || 0, pMin = pageOf(first);
  let pg = 0;
  const win = () => Array.from({ length: 7 }, (_, i) => addM(T, pg * 7 - 3 + i));
  const ms = m => statsOf(by.get(m) || []);
  // 막대 높이 기준 = 내 기록에서 가장 많이 쓴 달이 들어가는 단계 (쓴 날은 한 달 30일). 왼쪽 수치는 0 · 1/3 · 2/3 · 끝
  const STEP = { days: [30], n: [30, 60, 120, 300, 600, 1200], chars: [100, 200, 400, 800, 1600] };
  const MET = { days: ['쓴 날', s => s.days, v => `${v}일`], n: ['카드', s => s.n, v => `${v}장`], chars: ['한 장 평균', s => s.avg, v => `${v}자`] };
  // 10-31: 위 칸을 누르면 그래프 기준이 바뀌어요. 숫자 3칸 = 그 숫자, 나머지 = 그 값으로 쓴 카드 수 (예: 부산에서 쓴 카드)
  const KEYS = ['days', 'n', 'chars', 'kind', 'col', 'place', 'when', 'wd'];
  const CAT = { kind: kindOf, col: bgName, place: placeOf, when: slotOf, wd: c => c.date ? WD[dayOf(c.date).getDay()] + '요일' : '' };
  const raw = s => [s.days, s.n, s.avg, s.kind, s.col, s.place, s.when, s.wd];
  const valOf = (g, m) => CAT[g.k] ? (by.get(m) || []).filter(c => CAT[g.k](c) === g.v).length : MET[g.k][1](ms(m));
  const fmtOf = g => CAT[g.k] ? v => `${v}장` : MET[g.k][2];
  const titleOf = g => { const v = g.v, sh = v && v.replace(/^(디자인|아트) /, '');
    return ({ days: '쓴 날', n: '카드', chars: '한 장 평균 글자', kind: `${sh} 템플릿으로 쓴 카드`, col: `${v} 색으로 쓴 카드`, place: `${v}에서 쓴 카드`, when: `${v}에 쓴 카드`, wd: `${v}에 쓴 카드` })[g.k] + ' · 달마다'; };
  const topOf = g => { const st0 = STEP[CAT[g.k] ? 'n' : g.k], hi = Math.max(0, ...months.map(m => valOf(g, m))); let t = st0.find(x => x >= hi); if (!t) { t = st0.at(-1); while (t < hi) t *= 2; } return t; };
  const axis = v => v >= 1e4 ? `${+(v / 1e4).toFixed(1)}만` : v >= 1000 ? `${+(v / 1000).toFixed(1)}천` : `${v}`;
  let met = { k: MET[S.pref('meGraph', 'n')] ? S.pref('meGraph', 'n') : 'n' };
  let sel = T;
  // 11-12 74차 (시안): 8칸을 눌러 그래프 하나를 바꾸던 것 → 8개를 모두 펼쳐요. 덩어리 = 제목 · 큰 값 + 그래프, 아래로 스크롤
  const LBL = ['쓴 날', '카드', '한 장 평균 글자', '자주 쓴 템플릿', '자주 쓴 배경', '자주 쓴 곳', '자주 쓴 때', '자주 쓴 요일'];
  app.innerHTML = `<div class="shv setv mev mev2"><i class="grn"></i><i class="stb"></i>
    <header class="stop2"><button class="cb" data-a="set" aria-label="뒤로">${ic('back')}</button><h2>내 기록</h2><span class="sp0"></span></header>
    <header class="mpn mflat">
      <div class="mmd"><div class="msg2"><button data-v="all">전체</button><button data-v="m">월별</button></div><div class="mmn"><button data-a="pm" aria-label="지난달">${ic('back')}</button><b></b><button data-a="nm" aria-label="다음 달">${ic('next')}</button></div></div>
    </header>
    ${KEYS.map((k, i) => `<section class="mgc ms2" data-k="${k}"><div class="mh"><p class="mgt">${LBL[i]}</p><b class="mv"></b></div><div class="mbd"></div></section>`).join('')}
    <p class="t13 mend">${months.length ? `처음 쓴 달 ${first.slice(0, 4)}년 ${+first.slice(5)}월` : '첫 카드를 쓰면 여기가 채워져요'}</p>
    </div>`;
  fillThumbs(app);
  const stopMood = () => {};
  $('[data-a=set]').onclick = () => lastHash ? history.back() : location.replace('#/set');
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const heat = t => t < .5 ? mix('#6F7BF7', '#C86AD8', t * 2) : mix('#C86AD8', '#FF7A45', (t - .5) * 2);
  const H = 96, pgs = { days: 0, n: 0, chars: 0 };
  let mode = 'all';
  if (months.length && !by.has(T)) sel = months.at(-1);
  const scope = () => mode === 'm' ? (by.get(sel) || []) : all;
  // 달마다 막대 (쓴 날 · 카드 · 한 장 평균): 덩어리마다 옆으로 밀면 7달씩
  const winOf = p => diffM(first, T) < 6 ? Array.from({ length: 7 }, (_, i) => addM(first, i)) : Array.from({ length: 7 }, (_, i) => addM(T, p * 7 - 6 + i));   // 이번 달이 맨 오른쪽 (아직 안 온 달은 안 보여요)
  const drawBars = (sec, k) => {
    const g = { k }, top = topOf(g), fmt = fmtOf(g), p = pgs[k];
    sec.querySelector('.mbd').innerHTML = `<div class="mgw"><div class="may">${[3, 2, 1, 0].map(n => `<span>${axis(Math.round(top * n / 3))}</span>`).join('')}</div><div class="mgr">${winOf(p).map(m => { const off = m > T || m < first; return `<button data-m="${m}"${off ? ' disabled' : ''}${m === T ? ' class="now"' : ''}><em></em><i></i><span>${+m.slice(5)}월</span></button>`; }).join('')}</div></div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`;
    const gr = sec.querySelector('.mgr');
    $$('[data-m]', gr).forEach(b => { const m = b.dataset.m, v = valOf(g, m), on = mode === 'm' && m === sel, t = Math.min(1, v / top), bar = b.querySelector('i');
      bar.style.height = '0px';
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.height = v ? Math.max(6, Math.round(t * H)) + 'px' : '0px'; }));
      bar.style.background = !v ? '' : (on ? 'repeating-linear-gradient(135deg, rgba(255,255,255,.22) 0 2px, transparent 2px 7px), ' : '') + `linear-gradient(to top, #3A3F7A, ${heat(t)})`;
      b.classList.toggle('on', on); b.querySelector('em').textContent = on ? fmt(v) : '';
      if (!b.disabled) b.onclick = () => { sel = m; mode = 'm'; paint(); }; });
    let sx = null;
    gr.onpointerdown = e => { sx = e.clientX; };
    gr.onpointerup = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) < 40) return; const n = Math.min(0, Math.max(pMin, pgs[k] + (dx > 0 ? -1 : 1))); if (n !== pgs[k]) { pgs[k] = n; drawBars(sec, k); } };
  };
  // 자주 쓴 것 (템플릿 · 색 · 곳 · 때 · 요일): 많은 순 가로 막대 5줄 (전체 = 처음부터, 월별 = 고른 달)
  const drawTop = (sec, k) => {
    const cnt = new Map(); scope().forEach(c => { const v = CAT[k](c); if (v) cnt.set(v, (cnt.get(v) || 0) + 1); });
    const rows = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 5), mx = Math.max(1, ...rows.map(r => r[1]));
    sec.querySelector('.mbd').innerHTML = rows.length ? `<div class="hb2">${rows.map(([v, n], i) => `<div class="hbr${i ? '' : ' hk'}"><span>${esc(k === 'kind' ? v.replace(/^(디자인|아트) /, '') : v)}</span><i data-w="${Math.max(4, n / mx * 100)}"></i><b>${n}장</b></div>`).join('')}</div>` : '<p class="t13 mg0">아직 없어요</p>';
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.hbr i', sec).forEach((i, n) => { i.style.transitionDelay = n * 60 + 'ms'; i.style.width = i.dataset.w + '%'; })));
  };
  const body = (sec, html) => { sec.querySelector('.mbd').innerHTML = html; };
  const counts = (k, list = scope()) => { const cnt = new Map(); list.forEach(c => { const v = CAT[k](c); if (v) cnt.set(v, (cnt.get(v) || 0) + 1); }); return [...cnt].sort((a, b) => b[1] - a[1]); };
  const EMPTY = '<p class="t13 mg0">아직 없어요</p>';
  // 1 쓴 날 = 점 달력 (한 줄 = 한 달, 점 = 하루). 월별이면 그 달 줄만 또렷하게
  const drawDays = sec => {
    const y = (mode === 'm' ? sel : S.today()).slice(0, 4), today = S.today(), days = new Set(all.filter(c => c.date?.startsWith(y)).map(c => c.date));
    let n = 0;
    body(sec, `<div class="ydot">${Array.from({ length: 12 }, (_, m) => { const dim = new Date(+y, m + 1, 0).getDate(), mm = `${y}-${p2(m + 1)}`, off = mode === 'm' && mm !== sel ? ' style="opacity:.28"' : '';
      return `<span${off}>${m + 1}</span>${Array.from({ length: 31 }, (_, d) => { const ds = `${mm}-${p2(d + 1)}`;
        return d >= dim ? '<i class="x"></i>' : days.has(ds) ? `<i class="w"${off ? off.replace('"opacity', '"animation-delay:' + (n++) * 30 + 'ms;opacity') : ` style="animation-delay:${(n++) * 30}ms"`}></i>` : `<i${ds > today ? ' class="f"' : ds === today ? ' class="t"' : ''}${off}></i>`; }).join('')}`; }).join('')}</div>`);
  };
  // 3 한 장 평균 글자 = 꺾은선 (흐름). 7달, 옆으로 밀면 지난 7달
  const drawLine = (sec, k) => {
    const g = { k }, p = pgs[k], ms7 = winOf(p), W = 300, Hh = 110, pad = 12, top = Math.max(10, ...ms7.map(m => m > T || m < first ? 0 : valOf(g, m))) * 1.15;   // 선은 그 7달 안에서 크게 (흐름이 보이게)
    const pts = ms7.map((m, i) => { const off = m > T || m < first, v = off ? null : valOf(g, m); return { m, v, x: pad + i * (W - 2 * pad) / 6, y: v == null ? null : Hh - 18 - (Math.min(v, top) / top) * (Hh - 36) }; });
    const live = pts.filter(q => q.v != null && q.v > 0), path = live.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(''), area = live.length > 1 ? `${path}L${live.at(-1).x.toFixed(1)},${Hh - 18}L${live[0].x.toFixed(1)},${Hh - 18}Z` : '';
    const hiQ = live.reduce((b, q) => !b || q.v > b.v ? q : b, null), lab = (mode === 'm' && live.find(q => q.m === sel)) || hiQ;
    body(sec, `<svg class="mln" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none"><defs><linearGradient id="mlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C86AD8" stop-opacity=".35"/><stop offset="1" stop-color="#C86AD8" stop-opacity="0"/></linearGradient></defs>
      <line x1="0" x2="${W}" y1="${Hh - 18}" y2="${Hh - 18}" class="bl"/>${area ? `<path d="${area}" fill="url(#mlg)"/>` : ''}${path ? `<path d="${path}" class="ln"/>` : ''}</svg>
      <div class="mlp">${pts.map(q => `<button data-m="${q.m}" style="left:${(q.x / W * 100).toFixed(2)}%"${q.v == null ? ' disabled' : ''}>${q.v ? `<i style="top:${(q.y / Hh * 100).toFixed(2)}%" class="${q === lab ? 'on' : ''}"></i>${q === lab ? `<em style="top:${(q.y / Hh * 100).toFixed(2)}%">${q.v}자</em>` : ''}` : ''}<span>${+q.m.slice(5)}월</span></button>`).join('')}</div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    $$('.mlp button:not([disabled])', sec).forEach(b => b.onclick = () => { sel = b.dataset.m; mode = 'm'; paint(); });
    const pl = $('.mlp', sec); let sx = null;
    pl.onpointerdown = e => { sx = e.clientX; };
    pl.onpointerup = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) < 40) return; const n = Math.min(0, Math.max(pMin, pgs[k] + (dx > 0 ? -1 : 1))); if (n !== pgs[k]) { pgs[k] = n; drawLine(sec, k); } };
  };
  // 5 자주 쓴 색 = 그 색들로 나눈 띠 하나 + 아래 색 이름
  const cssOfName = {}; all.forEach(c => { const n = bgName(c); if (n && !cssOfName[n] && c.bg?.id && c.bg.id !== 'photo' && c.bg.id !== 'hex') { const f = findBg(c.bg.id); if (f?.css) cssOfName[n] = f.css; } });
  const drawColors = (sec, k) => {
    const rows = counts(k).slice(0, 6), sum = rows.reduce((t, r) => t + r[1], 0);
    if (!rows.length) return body(sec, EMPTY);
    const bgOf = n => cssOfName[n] || 'linear-gradient(135deg,#55555c,#2c2c30)';
    body(sec, `<div class="mcs">${rows.map(([n, v]) => `<i style="flex:${v} 1 0;background:${bgOf(n)}"></i>`).join('')}</div>
      <div class="mcl">${rows.map(([n, v]) => `<span><i style="background:${bgOf(n)}"></i>${esc(n)} <b>${Math.round(v / sum * 100)}%</b></span>`).join('')}</div>`);
  };
  // 6 자주 쓴 곳 = 큰 순위 숫자 리스트
  const drawRank = (sec, k) => {
    const rows = counts(k).slice(0, 5);
    body(sec, rows.length ? `<ol class="mrk">${rows.map(([v, n], i) => `<li${i ? '' : ' class="hk"'}><b>${i + 1}</b><span>${esc(v)}</span><em>${n}장</em></li>`).join('')}</ol>` : EMPTY);
  };
  // 7 자주 쓴 때 = 동그란 시계 (새벽 · 아침 · 오후 · 저녁 · 밤 조각). 가장 많은 때가 진하게, 가운데 이름
  const SLOTS = ['새벽', '아침', '오후', '저녁', '밤'];
  const drawClock = (sec, k) => {
    const cnt = new Map(counts(k)), vs = SLOTS.map(n => cnt.get(n) || 0), sum = vs.reduce((a, b) => a + b, 0);
    if (!sum) return body(sec, EMPTY);
    const mx = Math.max(...vs), R = 54, r = 34, C = 70; let a0 = -90;
    const arc = (a1, a2) => { const rad = d => d * Math.PI / 180, p = (rr, d) => `${(C + rr * Math.cos(rad(d))).toFixed(2)},${(C + rr * Math.sin(rad(d))).toFixed(2)}`, big = a2 - a1 > 180 ? 1 : 0;
      return `M${p(R, a1)}A${R},${R} 0 ${big} 1 ${p(R, a2)}L${p(r, a2)}A${r},${r} 0 ${big} 0 ${p(r, a1)}Z`; };
    const segs = vs.map((v, i) => { if (!v) return ''; const sw = v / sum * 360, gap = sum === v ? 0 : 1.2, d = arc(a0 + gap, a0 + sw - gap); a0 += sw; return `<path d="${d}" fill="${v === mx ? heat(1) : heat(.15 + .6 * v / mx)}" opacity="${v === mx ? 1 : .75}"><title>${SLOTS[i]} ${v}장</title></path>`; }).join('');
    const pick = (mode === 'm' ? ms(sel) : st).when, top = vs[SLOTS.indexOf(pick)] === mx ? pick : SLOTS[vs.indexOf(mx)];   // 위 큰 값과 같은 때 (같은 수면 그쪽)
    body(sec, `<div class="mck"><svg viewBox="0 0 140 140">${segs}<text x="70" y="68" class="c1">${top}</text><text x="70" y="88" class="c2">${Math.round(mx / sum * 100)}%</text></svg>
      <ul>${SLOTS.map((n, i) => `<li${vs[i] === mx ? ' class="hk"' : ''}><i style="background:${vs[i] === mx ? heat(1) : vs[i] ? heat(.15 + .6 * vs[i] / mx) : 'rgba(255,255,255,.12)'}"></i>${n}<b>${vs[i]}장</b></li>`).join('')}</ul></div>`);
  };
  // 8 자주 쓴 요일 = 일~토 동그라미 7개 (많을수록 크고 진하게)
  const drawWeek = (sec, k) => {
    const cnt = new Map(counts(k)), vs = [...WD].map(d => cnt.get(d + '요일') || 0), mx = Math.max(0, ...vs);
    if (!mx) return body(sec, EMPTY);
    body(sec, `<div class="mwk">${[...WD].map((d, i) => { const t = vs[i] / mx, sz = vs[i] ? Math.round(14 + 26 * t) : 6;
      return `<div${vs[i] === mx ? ' class="hk"' : ''}><em>${vs[i] === mx ? vs[i] + '장' : ''}</em><span><i style="width:${sz}px;height:${sz}px;background:${vs[i] ? heat(t) : 'rgba(255,255,255,.12)'}"></i></span><b>${d}</b></div>`; }).join('')}</div>`);
  };
  // ── 60차 시안 (11-12, 참고 UI): 가는 알약 · 강조 하나만 밝게(보라 → 산호), 나머지는 어두운 회색 ──
  const ACC = '#FF7A45', DIM = 'rgba(255,255,255,.16)';
  const swipe = (el, k, redraw) => { let sx = null; el.onpointerdown = e => { sx = e.clientX; }; el.onpointerup = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) < 40) return; const n = Math.min(0, Math.max(pMin, pgs[k] + (dx > 0 ? -1 : 1))); if (n !== pgs[k]) { pgs[k] = n; redraw(); } }; };
  const focusM = () => mode === 'm' ? sel : T;   // 밝게 할 달
  // 1 쓴 날 = 달마다 기둥, 쓴 날 수만큼 점이 아래부터 쌓여요 (한 줄 5점)
  const drawDays2 = (sec, k = 'days') => {
    if (mode === 'm') {   // 69차: 월별 = 주마다 점 기둥 (전체와 같은 모양), 쓴 날 하나 = 점 하나
      const [y, mo] = sel.split('-').map(Number), last = new Date(y, mo, 0).getDate(), off = (new Date(y, mo - 1, 1).getDay() + 6) % 7, nW = Math.ceil((last + off) / 7), wk = Array(nW).fill(0);
      new Set((by.get(sel) || []).map(c => c.date)).forEach(d => { wk[Math.floor((+d.slice(8) - 1 + off) / 7)]++; });
      return body(sec, `<div class="mds" style="grid-template-columns:repeat(${nW},1fr)">${wk.map((n, w) => { const st0 = `${sel}-${p2(Math.max(1, w * 7 - off + 1))}`, td = new Date(), fu = st0 > `${td.getFullYear()}-${p2(td.getMonth() + 1)}-${p2(td.getDate())}`; return `<button${fu ? ' disabled' : ''}><div class="pile">${Array.from({ length: n }, (_, i) => `<i style="animation-delay:${i * 18}ms;background:color-mix(in oklab, var(--h1), var(--h2) ${n > 1 ? Math.round(i / (n - 1) * 100) : 100}%)"></i>`).join('')}</div><b>${fu ? '' : n + '일'}</b><span>${w + 1}주</span></button>`; }).join('')}</div>`);
    }
    pgs.days ??= 0; const p = pgs.days, ms7 = winOf(p);
    body(sec, `<div class="mds">${ms7.map(m => { const off = m > T || m < first, n = off ? 0 : new Set((by.get(m) || []).map(c => c.date)).size, on = m === focusM();
      return `<button data-m="${m}"${off ? ' disabled' : ''} class="${on ? 'on' : ''}"><div class="pile">${Array.from({ length: n }, (_, i) => `<i style="animation-delay:${i * 18}ms;background:color-mix(in oklab, var(--h1), var(--h2) ${n > 1 ? Math.round(i / (n - 1) * 100) : 100}%)"></i>`).join('')}</div><b>${off ? '' : n + '일'}</b><span>${+m.slice(5)}월</span></button>`; }).join('')}</div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    swipe($('.mds', sec), 'days', () => drawDays2(sec));
  };
  // 주마다 묶기 (월요일 시작): 7달 창 안의 주 목록
  const weeksOf = ms7 => { const a = new Date(+ms7[0].slice(0, 4), +ms7[0].slice(5) - 1, 1), z = new Date(+ms7[6].slice(0, 4), +ms7[6].slice(5), 0), out = [];
    const d = new Date(a); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    for (; d <= z; d.setDate(d.getDate() + 7)) { const s0 = new Date(d), e0 = new Date(d); e0.setDate(e0.getDate() + 6); const iso = x => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; out.push({ a: iso(s0), z: iso(e0), m: iso(new Date(Math.min(Math.max(+s0 + 3 * 864e5, +a), +z))).slice(0, 7) }); }
    return out; };
  // 2 카드 = 주마다 가는 알약 막대. 고른(이번) 달 구간은 밝은 띠 + 산호 막대
  const drawCards2 = (sec, k = 'n') => {
    const p = pgs.n, ms7 = winOf(p), wk = weeksOf(ms7), vals2 = wk.map(w => all.filter(c => c.date >= w.a && c.date <= w.z).length), mx = Math.max(1, ...vals2), fm = focusM();
    const span = wk.reduce((r, w, i) => w.m === fm ? [r[0] < 0 ? i : r[0], i] : r, [-1, -1]);
    body(sec, `<div class="mpl">${span[0] >= 0 ? `<s style="left:${span[0] / wk.length * 100}%;width:${(span[1] - span[0] + 1) / wk.length * 100}%"></s>` : ''}${wk.map((w, i) => { const v = vals2[i], h = v ? Math.max(8, Math.round(v / mx * 100)) : 4, on = w.m === fm;
      return `<i style="height:${h}%;background:${on && v ? `linear-gradient(to top, #6F7BF7, ${ACC})` : v ? 'rgba(255,255,255,.34)' : DIM}"><title>${w.a.slice(5).replace('-', '.')} 주 ${v}장</title></i>`; }).join('')}</div>
      <div class="mpx">${ms7.map(m => `<span class="${m === fm ? 'on' : ''}${m > T || m < first ? ' off' : ''}" data-m="${m}">${+m.slice(5)}월</span>`).join('')}</div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    $$('.mpx span:not(.off)', sec).forEach(b => b.onclick = () => { sel = b.dataset.m; mode = 'm'; paint(); });
    swipe($('.mpl', sec), 'n', () => drawCards2(sec));
  };
  // 3 한 장 평균 글자 = 카드마다 가는 막대(흐리게) + 달 평균을 잇는 부드러운 곡선
  const drawLen2 = (sec, k = 'chars') => {
    const p = pgs.chars, ms7 = winOf(p), W = 300, Hh = 120, base = Hh - 22, fm = focusM();
    const len = c => cardText(c).replace(/\s/g, '').length;
    const avgs = ms7.map(m => { const l = (by.get(m) || []); return m > T || m < first || !l.length ? null : Math.round(l.reduce((t, c) => t + len(c), 0) / l.length); });
    const cards7 = all.filter(c => c.date && c.date.slice(0, 7) >= ms7[0] && c.date.slice(0, 7) <= ms7[6]).sort((a, b) => a.date < b.date ? -1 : 1);
    const mx = Math.max(10, ...cards7.map(len), ...avgs.filter(v => v != null)) * 1.1, yOf = v => base - v / mx * (base - 14), xOfM = i => 14 + i * (W - 28) / 6;
    const xOfC = c => { const i = ms7.indexOf(c.date.slice(0, 7)), dd = +c.date.slice(8) / 31; return 14 + (i - .5 + dd) * (W - 28) / 6; };
    const pts = avgs.map((v, i) => v == null ? null : [xOfM(i), yOf(v)]).filter(Boolean);
    const curve = pts.length < 2 ? '' : pts.reduce((d, q, i) => { if (!i) return `M${q[0]},${q[1]}`; const p0 = pts[i - 1], cx = (p0[0] + q[0]) / 2; return d + `C${cx},${p0[1]} ${cx},${q[1]} ${q[0]},${q[1]}`; }, '');
    const li = (mode === 'm' ? ms7.indexOf(sel) : avgs.reduce((b, v, i) => v != null && (b < 0 || v > avgs[b]) ? i : b, -1));
    body(sec, `<div class="mlw"><svg class="mln2" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none">
      ${cards7.map(c => { const x = xOfC(c), on = c.date.slice(0, 7) === fm; return `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${base}" y2="${yOf(len(c)).toFixed(1)}" class="${on ? 'on' : ''}"/>`; }).join('')}
      ${curve ? `<path d="${curve}" class="cv"/>` : ''}</svg>
      ${li >= 0 && avgs[li] != null ? `<b class="mlk" style="left:${(xOfM(li) / W * 100).toFixed(2)}%;top:${(yOf(avgs[li]) / Hh * 100).toFixed(2)}%"><em>${avgs[li]}자</em></b>` : ''}
      <div class="mpx abs">${ms7.map(m => `<span class="${m === fm ? 'on' : ''}${m > T || m < first ? ' off' : ''}" data-m="${m}">${+m.slice(5)}월</span>`).join('')}</div></div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    $$('.mpx span:not(.off)', sec).forEach(b => b.onclick = () => { sel = b.dataset.m; mode = 'm'; paint(); });
    swipe($('.mlw', sec), 'chars', () => drawLen2(sec));
  };
  // 4 색 = 내가 쓴 색들이 이어지는 둥근 띠 + 제일 많이 쓴 색 자리에 핀
  const toneOfName = {}; all.forEach(c => { const n = bgName(c); if (n && !toneOfName[n] && c.bg?.id && c.bg.id !== 'photo' && c.bg.id !== 'hex') { const f = findBg(c.bg.id); if (f?.tone) toneOfName[n] = f.tone; } });
  const drawColors2 = (sec, k) => {
    const rows = counts(k).slice(0, 6), sum = rows.reduce((t, r) => t + r[1], 0);
    if (!rows.length) return body(sec, EMPTY);
    const tone = n => toneOfName[n] || '#55555C'; let acc = 0; const stops = [], mids = [];
    rows.forEach(([n, v]) => { const a0 = acc / sum * 100, a1 = (acc + v) / sum * 100; stops.push(`${tone(n)} ${(a0 + 2).toFixed(1)}%`, `${tone(n)} ${(a1 - 2).toFixed(1)}%`); mids.push((a0 + a1) / 2); acc += v; });
    body(sec, `<div class="mcb"><div class="bar" style="background:linear-gradient(90deg, ${stops.join(', ')})"></div><b class="pin" style="left:${mids[0].toFixed(1)}%"><em>${Math.round(rows[0][1] / sum * 100)}%</em></b></div>
      <div class="mcl">${rows.map(([n, v]) => `<span><i style="background:${tone(n)}"></i>${esc(n)} <b>${Math.round(v / sum * 100)}%</b></span>`).join('')}</div>`);
  };
  // 5 곳 · 템플릿 = 리스트 + 줄마다 7달 작은 선
  const PAL = [['#2EC4B6', '#8EF5D0'], ['#3D6BFF', '#7FD3FF'], ['#7B5CF5', '#D58CF0'], ['#E0457F', '#FF9EC4'], ['#FF5A36', '#FFA866'], ['#F0A020', '#FFE27A'], ['#2FA866', '#C2F27C']], hv = i => `--h1:${PAL[i % 7][0]};--h2:${PAL[i % 7][1]}`;
  const drawList2 = (sec, k) => {
    const rows = counts(k).slice(0, 5), top1 = rows[0]?.[1] || 1;
    if (!rows.length) return body(sec, EMPTY);
    body(sec, `<ol class="mrk2">${rows.map(([v, n], i) => `<li class="hk" style="${hv(k === 'place' ? i + 4 : i + 3)}"><b>${i + 1}</b><span>${esc(k === 'kind' ? v.replace(/^(디자인|아트) /, '') : v)}</span><span class="mbr"><i style="width:${Math.max(4, n / top1 * 100).toFixed(1)}%;animation-delay:${i * 60}ms"><u></u></i></span><em>${n}장</em></li>`).join('')}</ol>`);
  };
  // 6 때 · 요일 = 굵은 알약 막대, 가장 많은 것만 밝게
  const drawPills = (sec, k) => {
    const names = k === 'when' ? ['새벽', '아침', '오후', '저녁', '밤'] : [...WD].map(d => d + '요일'), cnt = new Map(counts(k)), vs = names.map(n => cnt.get(n) || 0), mx = Math.max(0, ...vs);
    if (!mx) return body(sec, EMPTY);
    const hv = sec.querySelector('.mv').textContent, ti = names.includes(hv) && vs[names.indexOf(hv)] === mx ? names.indexOf(hv) : vs.indexOf(mx);
    body(sec, `<div class="mpb${k === 'wd' ? ' w7' : ''}">${names.map((n, i) => { const v = vs[i], top = i === ti;
      return `<div class="${top ? 'hk' : ''}"><em>${top ? v + '장' : ''}</em><span><i style="height:${v ? Math.max(10, Math.round(v / mx * 100)) : 6}%;background:${top ? `linear-gradient(to top, #6F7BF7, ${ACC})` : v ? 'rgba(255,255,255,.3)' : DIM}"></i></span><b>${k === 'wd' ? n[0] : n}</b></div>`; }).join('')}</div>`);
  };

  // ── 61차 (11-12): 카드 = 전체 달 막대 / 월별 주 막대 (굵게), 평균 글자 = 달 칸 안 카드 막대(많으면 묶음) + 곡선, 요일 = 동그라미 ──
  // 모션: 덩어리가 화면에 들어올 때 막대가 차례로 자라고, 다 자라면 하이라이트 칸만 보라→산호로 물들어요
  const pillCols = (items, wide) => { const mx = Math.max(1, ...items.map(t => t.v)), n = items.length, st = Math.min(40, 360 / n), end = n * st + 450;
    return `<div class="mpc" style="grid-template-columns:repeat(${n},1fr)">${items.map((t, i) => `<button${t.m ? ` data-m="${t.m}"` : ''}${t.off ? ' disabled' : ''} class="${t.on ? 'on' : ''}"><span style="width:${wide}px"><i class="${t.v ? '' : 'z'}" style="height:${t.v ? Math.max(8, Math.round(t.v / mx * 100)) : 4}%;animation-delay:${Math.round(i * st)}ms">${t.v ? `<u style="animation-delay:${Math.round(i * st)}ms"></u><em style="animation-delay:${end}ms">${t.lab2}</em>` : ''}</i></span><b>${t.label}</b></button>`).join('')}</div>`; };
  const drawCards3 = sec => {
    if (mode === 'm') { const [y, mo] = sel.split('-').map(Number), last = new Date(y, mo, 0).getDate(), v = Array(last).fill(0);   // 68차: 월별 = 그 달 날짜마다 막대
      (by.get(sel) || []).forEach(c => { v[+c.date.slice(8) - 1]++; });
      return body(sec, pillCols(v.map((x, i) => ({ label: [0, 7, 14, 21, 28].includes(i) ? `${i + 1}일` : '', v: x, lab2: x + '' })), 6).replace('class="mpc"', 'class="mpc mday"')); }
    const p = pgs.n, ms7 = winOf(p);
    body(sec, pillCols(ms7.map(m => { const off = m > T || m < first, x = off ? 0 : (by.get(m) || []).length; return { m, label: `${+m.slice(5)}월`, v: x, off, on: m === T, lab2: x + '장' }; }), 22) + `<div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    swipe($('.mpc', sec), 'n', () => drawCards3(sec));
  };
  const lenOf = c => cardText(c).replace(/\s/g, '').length;
  const ordC = l => [...l].sort((a, b) => (a.created || a.date) < (b.created || b.date) ? -1 : 1);
  const avgOf = l => l.length ? Math.round(l.reduce((t, c) => t + lenOf(c), 0) / l.length) : null;
  const chunks = (l, max) => { const k = Math.ceil(l.length / max) || 1, out = []; for (let i = 0; i < l.length; i += k) out.push(avgOf(l.slice(i, i + k))); return out; };
  const mdLab = c => `${+c.date.slice(5, 7)}월 ${+c.date.slice(8)}일`;
  // 71차: 최고 · 평균 · 최저 선 (평균 진하게, 최고 · 최저 흐리게), 말풍선이 겹치면 20px씩 비켜요
  const refLines = (l, mx, end) => { const ls = l.map(lenOf), hi = Math.max(...ls), lo = Math.min(...ls), av = avgOf(l), H = 120;
    const rows = (l.length > 1 && hi !== lo ? [['최고', hi, 'hi'], ['평균', av, ''], ['최저', lo, 'hi']] : [['평균', av, '']]).map(r => [...r, r[1] / mx * H]);
    for (let i = 1; i < rows.length; i++) if (rows[i - 1][3] - rows[i][3] < 20) rows[i][3] = rows[i - 1][3] - 20;
    const dn = Math.min(0, rows.at(-1)[3]); rows.forEach(r => { r[3] -= dn; });
    return rows.map(([t, v, c, py], i) => `<hr class="mav ${c}" style="bottom:${(v / mx * 100).toFixed(1)}%;animation-delay:${end + i * 80}ms"><b class="mlk2 ${c}" style="bottom:${py.toFixed(1)}px;animation-delay:${end + 150 + i * 80}ms">${t} ${v}자</b>`).join(''); };
  const drawLen3 = sec => {
    if (mode === 'm') { const l = by.get(sel) || []; if (!l.length) return body(sec, EMPTY);   // 68차: 월별 = 그 달 날짜마다 (그날 평균)
      const [y, mo] = sel.split('-').map(Number), last = new Date(y, mo, 0).getDate(), dv = Array.from({ length: last }, (_, d) => avgOf(l.filter(c => +c.date.slice(8) === d + 1)));
      const mx = Math.max(10, ...l.map(lenOf)) * 1.15, end = last * 14 + 450;
      return body(sec, `<div class="mlg"><div class="cols day" style="grid-template-columns:repeat(${last},minmax(0,1fr))">${dv.map((v, d) => `<div class="col">${v == null ? '' : `<i style="height:${Math.max(4, v / mx * 100).toFixed(1)}%;animation-delay:${d * 14}ms"><u></u></i>`}</div>`).join('')}</div>${refLines(l, mx, end)}</div><div class="mpx mdl" style="grid-template-columns:repeat(${last},minmax(0,1fr))">${dv.map((v, d) => `<span>${[0, 7, 14, 21, 28].includes(d) ? `${d + 1}일` : ''}</span>`).join('')}</div>`); }
    const p = pgs.chars, ms7 = winOf(p), H = 120;
    const per = ms7.map(m => m > T || m < first ? [] : ordC(by.get(m) || [])), bars = per.map(l => chunks(l, 12)), avgs = per.map(avgOf);
    const all7 = per.flat(), mx = Math.max(10, ...bars.flat(), ...all7.map(lenOf)) * 1.15, nb = Math.max(1, bars.flat().length), st = Math.min(20, 520 / nb), end = Math.round(nb * st + 450);
    const pts = avgs.map((v, i) => v == null ? null : [(i + .5) / 7 * 700, H - v / mx * H]).filter(Boolean);
    const curve = pts.length < 2 ? '' : pts.reduce((d, q, i) => { if (!i) return `M${q[0].toFixed(1)},${q[1].toFixed(1)}`; const p0 = pts[i - 1], cx = (p0[0] + q[0]) / 2; return d + `C${cx.toFixed(1)},${p0[1].toFixed(1)} ${cx.toFixed(1)},${q[1].toFixed(1)} ${q[0].toFixed(1)},${q[1].toFixed(1)}`; }, '');
    let li = ms7.indexOf(T); if (li < 0 || avgs[li] == null) li = avgs.reduce((b, v, i) => v != null ? i : b, -1);
    let n = 0;
    body(sec, `<div class="mlg"><div class="cols">${bars.map((b, i) => `<div class="col${i === li ? ' on' : ''}">${b.map(v => `<i style="height:${Math.max(4, v / mx * 100).toFixed(1)}%;animation-delay:${Math.round((n++) * st)}ms"><u></u></i>`).join('')}</div>`).join('')}</div>
      ${curve ? `<svg class="mcv" viewBox="0 0 700 ${H}" preserveAspectRatio="none" style="animation-delay:${end - 250}ms"><path d="${curve}"/></svg>` : ''}
      ${all7.length ? refLines(all7, mx, end + 300) : ''}</div>
      <div class="mpx mpv">${avgs.map(v => `<span style="animation-delay:${end}ms">${v == null ? '' : v + '자'}</span>`).join('')}</div><div class="mpx">${ms7.map(m => `<span class="${m === T ? 'on' : ''}${m > T || m < first ? ' off' : ''}" data-m="${m}">${+m.slice(5)}월</span>`).join('')}</div><div class="mdots">${dotsHtml(1 - pMin, p - pMin)}</div>`);
    swipe($('.mlg', sec), 'chars', () => drawLen3(sec));
  };
  // 하이라이트 하나만: 큰 값(머리말)과 같은 칸, 동률이면 그 칸
  const topIdx = (sec, names, vs) => { const hv = sec.querySelector('.mv').textContent, mx = Math.max(...vs); return names.includes(hv) && vs[names.indexOf(hv)] === mx ? names.indexOf(hv) : vs.indexOf(mx); };
  const drawPills3 = (sec, k) => {
    const names = ['새벽', '아침', '오후', '저녁', '밤'], cnt = new Map(counts(k)), vs = names.map(n => cnt.get(n) || 0), mx = Math.max(0, ...vs);
    if (!mx) return body(sec, EMPTY);
    const ti = topIdx(sec, names, vs), end = 5 * 40 + 450;
    body(sec, `<div class="mpb">${names.map((n, i) => { const v = vs[i], top = i === ti;
      return `<div class="${top ? 'hk' : ''}"><em style="animation-delay:${end}ms">${top ? v + '장' : ''}</em><span><i class="${v ? '' : 'z'}" style="height:${v ? Math.max(10, Math.round(v / mx * 100)) : 6}%;animation-delay:${i * 40}ms">${top ? `<u style="animation-delay:${end}ms"></u>` : ''}</i></span><b>${n}</b></div>`; }).join('')}</div>`);
  };
  const drawWeek3 = (sec, k) => {
    const names = [...WD].map(d => d + '요일'), cnt = new Map(counts(k)), vs = names.map(n => cnt.get(n) || 0), mx = Math.max(0, ...vs);
    if (!mx) return body(sec, EMPTY);
    const end = 7 * 40 + 400;
    body(sec, `<div class="mwk">${[...WD].map((d, i) => { const t = vs[i] / mx, sz = vs[i] ? Math.round(14 + 26 * t) : 6;
      return `<div class="hk" style="${hv(i)}"><em style="animation-delay:${end}ms">${vs[i] ? vs[i] + '장' : ''}</em><span><i class="${vs[i] ? '' : 'z'}" style="width:${sz}px;height:${sz}px;animation-delay:${i * 40}ms">${vs[i] ? `<u style="animation-delay:${i * 40}ms"></u>` : ''}</i></span><b>${d}</b></div>`; }).join('')}</div>`);
  };
  const drawDonut3 = (sec, k) => {
    const names = ['새벽', '아침', '오후', '저녁', '밤'], cnt = new Map(counts(k)), vs = names.map(n => cnt.get(n) || 0), sum = vs.reduce((a, b) => a + b, 0);
    if (!sum) return body(sec, EMPTY);
    const ti = topIdx(sec, names, vs), R = 54, r = 34, C = 70; let a0 = -90;
    const arc = (a1, a2) => { const rad = d => d * Math.PI / 180, p = (rr, d) => `${(C + rr * Math.cos(rad(d))).toFixed(2)},${(C + rr * Math.sin(rad(d))).toFixed(2)}`, big = a2 - a1 > 180 ? 1 : 0;
      return `M${p(R, a1)}A${R},${R} 0 ${big} 1 ${p(R, a2)}L${p(r, a2)}A${r},${r} 0 ${big} 0 ${p(r, a1)}Z`; };
    let hot = '';
    const segs = vs.map((v, i) => { if (!v) return ''; const sw = Math.min(359.9, v / sum * 360), gap = sum === v ? 0 : 1.2, d = arc(a0 + gap, a0 + sw - gap); a0 += sw; return `<path d="${d}" fill="url(#mgd-${k}-${i})"/>`; }).join('');
    body(sec, `<div class="mck"><svg viewBox="0 0 140 140"><defs>${names.map((n, i) => `<linearGradient id="mgd-${k}-${i}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${PAL[(i + 5) % 7][0]}"/><stop offset="1" stop-color="${PAL[(i + 5) % 7][1]}"/></linearGradient>`).join('')}</defs><g class="ring">${segs}</g><text x="70" y="68" class="c1">${names[ti]}</text><text x="70" y="88" class="c2">${Math.round(vs[ti] / sum * 100)}%</text></svg>
      <ul>${names.map((n, i) => `<li class="hk" style="${hv(i + 5)}"><i class="${vs[i] ? '' : 'z'}">${vs[i] ? '<u></u>' : ''}</i>${n}<b>${vs[i]}장</b></li>`).join('')}</ul></div>`);
  };
  const DRAW = { days: drawDays2, n: drawCards3, chars: drawLen3, kind: drawList2, col: drawColors2, place: drawList2, when: drawDonut3, wd: drawWeek3 };
  const paint = () => {
    $$('.msg2 button').forEach(b => b.classList.toggle('on', b.dataset.v === mode));
    $('.mmn').classList.toggle('off', mode !== 'm');
    $('.mmn b').textContent = `${+sel.slice(0, 4)}년 ${+sel.slice(5)}월`;
    const mi = months.indexOf(sel); $('[data-a=pm]').disabled = mi <= 0; $('[data-a=nm]').disabled = mi < 0 || mi >= months.length - 1;
    const v = vals(mode === 'm' ? ms(sel) : st);
    $$('.ms2').forEach((sec, i) => { const k = sec.dataset.k; sec.querySelector('.mv').textContent = v[i][0]; DRAW[k](sec, k); });
  };
  const stepM = d => { const i = months.indexOf(sel) + d; if (i < 0 || i >= months.length) return; sel = months[i]; for (const k in pgs) pgs[k] = pageOf(sel); paint(); };
  $$('.msg2 button').forEach(b => b.onclick = () => { mode = b.dataset.v; if (mode === 'm' && !by.has(sel) && months.length) sel = months.at(-1); paint(); });
  $('[data-a=pm]').onclick = () => stepM(-1); $('[data-a=nm]').onclick = () => stepM(1);
  for (const k in pgs) pgs[k] = pageOf(sel);
  { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .3 }); $$('.ms2').forEach(x => io.observe(x)); }
  paint();
  const onSc = () => $('.mev')?.classList.toggle('sc', scrollY > 8);
  addEventListener('scroll', onSc, { passive: true });
  cleanup = () => { stopMood(); removeEventListener('scroll', onSc); };
}

// 설정 줄 (목록 시트 줄과 같은 모양): › = 다음 화면, 스위치는 그 자리에서
const srow = (icon, label, val = '', o = {}) => `<button class="srw${o.red ? ' red' : ''}"${o.go ? ` data-go="${o.go}"` : ''}${o.a ? ` data-a="${o.a}"` : ''}>${icon ? ic(icon) : ''}<span class="l">${label}</span>${
  o.tg != null ? `<span class="tg${o.tg ? ' on' : ''}"></span>` : o.ck != null ? (o.ck ? `<span class="ck">${ic('check')}</span>` : '') : o.end != null ? o.end : `<span class="v"><span>${val}</span>${ic('next')}</span>`}</button>`;
const sgrp = (...r) => `<div class="sgp">${r.join('')}</div>`;
const LANGS = { ko: '한국어', en: 'English', ja: '日本語', es: 'Español', fr: 'Français' };
const TIMES = [['08:00', '아침 8:00'], ['12:00', '낮 12:00'], ['18:00', '저녁 6:00'], ['21:00', '밤 9:00'], ['23:00', '밤 11:00']];

// 설정 화면 틀: 뒤로 · 가운데 이름 (+ 오른쪽 버튼). 바탕 = 어두운 색 + 고운 노이즈 (책장과 같음)
function setShell(title, body, o = {}) {
  app.innerHTML = `<div class="shv setv${o.cls ? ' ' + o.cls : ''}${o.tab ? ' stab' : ''}"><i class="grn"></i><i class="stb"></i>
    <header class="stop2">${o.tab ? '<span class="sp0"></span>' : `<button class="cb" data-a="back" aria-label="뒤로">${ic('back')}</button>`}<h2>${title}</h2>${o.right || '<span class="sp0"></span>'}</header>${body}</div>${o.tab ? nav('me') : ''}`;
  if (o.tab) bindNav();
  else $('[data-a=back]').onclick = () => lastHash ? history.back() : location.replace(o.up || '#/set');
  $$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}
// 하나만 고르는 화면 (한 주의 시작 · 날짜 표시 · 언어 · 알림 시간): 누르면 바로 바뀌고 위에 1초 알림
function setPick(title, opts, cur, put) {
  setShell(title, sgrp(...opts.map(([v, label]) => srow('', label, '', { ck: String(v) === String(cur), a: 'v' }).replace('data-a="v"', `data-v="${v}"`))));
  $$('[data-v]').forEach(b => b.onclick = () => {
    const o = opts.find(x => String(x[0]) === b.dataset.v); put(o[0]);
    $$('[data-v]').forEach(x => { const ck = x.querySelector('.ck'); if (x === b && !ck) x.insertAdjacentHTML('beforeend', `<span class="ck">${ic('check')}</span>`); if (x !== b) ck?.remove(); });
    pill(o[1], 'check');
  });
}

// 설정 › 바탕 (11-04): 그라데이션 › · 솔리드 › (안에서 랜덤 또는 하나) · 다크 (누르면 바로). 쓰는 쪽에 체크, 오른쪽에 고른 것
const bgPickOf = m => (S.pref('bgPick', {}) || {})[m] || '';
function setBg() {
  const m = bgMode(), v = k => `<span>${esc(bgPickOf(k) || '랜덤')}</span>${m === k ? `<i class="vck">${ic('check')}</i>` : ''}`;   // 11-05: ✓ 는 값 뒤 오른쪽에 크게
  setShell('바탕', sgrp(srow('', '그라데이션', v('g'), { go: '#/set/bgg' }), srow('', '솔리드', v('s'), { go: '#/set/bgs' }), srow('', '다크', '', { ck: m === 'd', a: 'dk' }), srow('', '화이트', '', { ck: m === 'w', a: 'wh' }))
    + sgrp(srow('', '배경 움직임', '', { tg: S.pref('bgMotion', true) !== false, a: 'mot' })), { cls: 'sbg' });
  $('[data-a=mot]').onclick = e => { const on = S.pref('bgMotion', true) === false; S.setPref('bgMotion', on); stillBg(); e.currentTarget.querySelector('.tg').classList.toggle('on', on); };
  $('[data-a=dk]').onclick = () => { S.setPref('bgMode', 'd'); resetMood(); pill('다크', 'check'); setBg(); };
  $('[data-a=wh]').onclick = () => { S.setPref('bgMode', 'w'); resetMood(); pill('화이트', 'check'); setBg(); };
}
function setBgPick(k) {
  const list = k === 'g' ? PAGE_G : PAGE_S, on = bgMode() === k, cur = on ? bgPickOf(k) : null;
  const sw = x => k === 'g' ? x[4] : x[2];   // 쓰기 화면 컬러칩과 같은 모양
  const opts = [['', '랜덤'], ...list.map(x => [x[0], x[0]])];
  setShell(k === 'g' ? '그라데이션' : '솔리드', sgrp(...opts.map(([val, label], i) => srow('', esc(label), '', { end: (i ? `<i class="bsw lg" style="background:${sw(list[i - 1])}"></i>` : '') + (cur === val ? `<span class="ck">${ic('check')}</span>` : ''), a: 'v' }).replace('data-a="v"', `data-v="${esc(val)}"`))), { up: '#/set/bg', cls: 'sbg' });
  $$('[data-v]').forEach(b => b.onclick = () => {
    const val = b.dataset.v, pk = { ...(S.pref('bgPick', {}) || {}) }; pk[k] = val;
    S.setPref('bgPick', pk); S.setPref('bgMode', k); resetMood();
    $$('[data-v]').forEach(x => { const ck = x.querySelector('.ck'); if (x === b && !ck) x.insertAdjacentHTML('beforeend', `<span class="ck">${ic('check')}</span>`); if (x !== b) ck?.remove(); });
    pill(val || '랜덤', 'check');
  });
}
function viewSet(sub) {
  if (sub === 'account') return setAccount();
  if (sub === 'name' || sub === 'id') return setField(sub);
  if (sub === 'bio') return setBio();
  if (sub === 'sign') return setSign();
  if (sub === 'date') return setPick('날짜 표시', DATE_FMT.map(f => [f, dateLine(S.today(), f)]), S.pref('dateFmt', 'dot'), v => S.setPref('dateFmt', v));
  if (sub === 'bg') return setBg();
  if (sub === 'bgg' || sub === 'bgs') return setBgPick(sub.slice(2));
  if (sub === 'home') return setPick('홈 첫 화면', HOME_START, S.pref('homeStart', '1'), v => S.setPref('homeStart', v));
  if (sub === 'week') return setPick('한 주의 시작', [[0, '일요일'], [1, '월요일']], weekStart(), v => S.setPref('weekStart', v));
  if (sub === 'lang') return setPick('언어', Object.entries(LANGS), S.pref('lang', 'ko'), v => S.setPref('lang', v));
  if (sub === 'alarmtime') return setPick('알림 시간', TIMES, S.pref('remindAt', '21:00'), v => S.setPref('remindAt', v));
  if (sub === 'backup') return setBackup();
  if (sub === 'trash') return setTrash();
  if (sub === 'alarm') return viewNotes(true);
  if (sub === 'plan') return setPlan();
  if (sub === 'news') return setNews();
  if (sub === 'updates') return setUpdates();
  if (sub === 'about') return setAbout();
  const me = meOf(), n = S.trash().length;
  const u = A.user();   // 11-06: 로그인 전이면 계정 줄 오른쪽에 흰 '로그인' (누르면 로그인 시트)
  setShell('설정', `${sgrp(`<button class="srw acc" data-go="#/set/account"><span class="av"${avStyle()}></span><span class="t"><b>${esc(me.name || '나')}</b><small>${u ? esc(u.email || '') : '로그인 전'}</small></span>${u ? `<span class="v">${ic('next')}</span>` : '<span class="lbtn" data-a="login">로그인</span>'}</button>`)}
    ${sgrp(srow('chart', '내 기록', S.cards().length ? `카드 ${S.cards().length}` : '', { go: '#/me' }))}
    <div class="sgp plan">${srow('star', '구독', '체험 중', { go: '#/set/plan' })}${srow('ticket', '이용권 코드 넣기', '', { a: 'code' })}</div>
    ${sgrp(srow('img', '바탕', BG_MODES.find(x => x[0] === bgMode())[1] + (!'dw'.includes(bgMode()) ? ' · ' + esc(bgPickOf(bgMode()) || '랜덤') : ''), { go: '#/set/bg' }), srow('home', '홈 첫 화면', HOME_START.find(x => x[0] === S.pref('homeStart', '1'))[1], { go: '#/set/home' }))}
    ${sgrp(srow('pin', '장소 자동', '', { tg: S.pref('autoPlace', false), a: 'place' }), srow('sign', '서명', esc(S.pref('sign', '')) || '없음', { go: '#/set/sign' }), srow('date', '날짜 표시', dateLine(S.today()), { go: '#/set/date' }), srow('week', '한 주의 시작', weekStart() ? '월요일' : '일요일', { go: '#/set/week' }))}
    ${sgrp(srow('backup', '백업', '', { go: '#/set/backup' }), srow('trash', '휴지통', n || '', { go: '#/set/trash' }))}
    ${sgrp(srow('bell', '알림', S.pref('remind', false) ? '켜짐' : '', { go: '#/set/alarm' }), srow('globe', '언어', LANGS[S.pref('lang', 'ko')], { go: '#/set/lang' }))}
    ${sgrp(srow('spark', '서비스 소개', '', { go: '#/set/about' }), srow('help', '도움말', '', { a: 'help' }), srow('bell', '공지사항 · 이벤트', '', { go: '#/set/news' }), srow('clock', '업데이트 소식', UPDATES[0][0], { go: '#/set/updates' }))}
    ${sgrp(srow('doc', '이용약관', '', { a: 'terms' }), srow('shield', '개인정보 처리방침', '', { a: 'privacy' }), srow('lic', '라이선스', '', { a: 'lic' }))}
    ${u ? sgrp(srow('logout', '로그아웃', '', { end: '', a: 'out' })) : ''}<p class="sver">dayzine 1.0.0 · 테스트 · ${BUILD_TAG}${PERF.code ? `<br>아트 ${PERF.code} ${PERF.ms.toFixed(1)}ms · ${Math.round(PERF.fps)}fps · ${PERF.w}×${PERF.h}` : ''}</p>`, { up: '#/', tab: true });
  $('[data-a=place]').onclick = e => { const on = !S.pref('autoPlace', false); S.setPref('autoPlace', on); e.currentTarget.querySelector('.tg').classList.toggle('on', on); };
  $('[data-a=terms]').onclick = () => { location.href = '../legal/terms.ko.html'; };
  $('[data-a=privacy]').onclick = () => { location.href = '../legal/privacy.ko.html'; };
  $('[data-a=help]').onclick = $('[data-a=lic]').onclick = soon;
  if (u) $('[data-a=out]').onclick = doLogout;
  else $('[data-a=login]').onclick = e => { e.stopPropagation(); loginSheet('#/set'); };
  $('[data-a=code]').onclick = () => u ? toast('결제를 붙일 때 열려요') : loginSheet('#/set');
}
// 업데이트 소식: 새 버전마다 맨 위에 한 줄 (버전 · 날짜 · 바뀐 것)
// 업데이트 위키 (10-31 앤드류): 올릴 때마다 맨 위에 한 줄씩 쌓아요 (지우지 않아요). 로그인 단계에서 서버 · 관리자로 옮겨요
const UPDATES = [
  ['1.0.0', '2026-10-31', ['템플릿 탭과 소개 페이지가 생겼어요', '책장 · 달력 · 프로필도 홈과 같은 배경이에요', '프로필에서 전체와 달마다 숫자를 함께 봐요',
    '설정 › 바탕에서 그라데이션 · 솔리드 · 다크를 고를 수 있어요', '프로필에 한 줄 소개를 쓸 수 있어요 (20자)', '쓴 날을 올해 점 달력으로 봐요',
    '새 손글씨 로고', '설정에 서비스 소개가 생겼어요', '쓰기 첫 화면이 새로 바뀌었어요 (기본으로 쓰기 · 이어 쓰기 · 템플릿 줄)', '쓰다 만 글을 10개까지 모아 둬요', '템플릿 줄을 짧게 밀어도 한 장씩 넘어가요']],
];
// 서비스 소개 (10-31): 로고 · 한 줄 · 버전 / 운영자 정보 (유료 판매라 앱 안에 표시해야 해요). 실제 정보는 출시 전에 채워요
const COMPANY = [['상호', ''], ['대표자', ''], ['사업자등록번호', ''], ['통신판매업 신고번호', ''], ['주소', ''], ['문의', '']];
function setAbout() {
  setShell('서비스 소개', `<div class="abt">${LOGO}<p>오늘을 카드 한 장에 담아 두는 곳</p><small>버전 ${UPDATES[0][0]}</small></div>
    ${sgrp(...COMPANY.map(([k, v]) => srow('', k, '', { end: `<span class="v"><span>${v ? esc(v) : '준비 중'}</span></span>` })))}`, { up: '#/set' });
}
function setUpdates() {
  setShell('업데이트 소식', UPDATES.map(([v, d, xs]) => `<div class="sgp upd"><div class="uh"><b>${v}</b><span>${d.replace(/-/g, '.')}</span></div><ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join(''));
}
// 공지사항 · 이벤트: 관리자에서 올리는 글 (로그인 · 동기화 때 붙여요). 지금은 빈 화면
function setNews() {
  setShell('공지사항 · 이벤트', `<div class="empty"><span class="i">${ic('bell')}</span><b>아직 소식이 없어요</b><span>새 템플릿이나 이벤트가 생기면 여기에 알려 드릴게요</span></div>`);
}

/* ── 로그인 · 동기화 (11-06 시안 → 앤드류 진행) ───────────────────────── */
// 로그인 없이 바로 써요. 처음 '완료' 뒤에 한 번, 카드 3장째에 한 번 더 묻고, 그다음은 설정에서만
const GOOG = '<svg class="lg" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8C4 20.6 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.2C1.4 8.5 1 10.2 1 12s.4 3.5 1.2 5l3.6-2.8z"/><path fill="#EA4335" d="M12 5.3c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.4 2 14.9 1 12 1 7.7 1 4 3.4 2.2 7l3.6 2.8c.9-2.6 3.3-4.5 6.2-4.5z"/></svg>';
const APPL = '<svg class="lg" viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.3z"/></svg>';
let askLater = false;
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
function maybeAskLogin() {
  if (!A.configured() || A.user()) return;
  const n = +(ls.get('dz.ask') || 0), cnt = S.cards().length;
  if (n === 0 || (n === 1 && cnt >= 3)) { ls.set('dz.ask', String(n + 1)); setTimeout(() => { if (!A.user() && /^#\/?$/.test(location.hash || '#/')) loginSheet('#/'); }, 1300); }
}
// 로그인 시트: 네 버튼 모두 같은 모양 (흰 알약, 로고 24 + 글, 로고 자리 같은 줄). Apple은 앱 단계에서 켜요
function loginSheet(back) {
  if ($('.sheet-bg')) return;
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  const b = (k, icon, label) => `<button class="lgb" data-k="${k}"><span>${icon}<b>${label}</b></span></button>`;
  bg.innerHTML = `<div class="sheet lgs"><div class="grab"></div><p class="lt">카드를 잃지 않게 저장해 둘까요?<span>다른 기기에서도 그대로 이어서 써요</span></p>
    ${A.appleOn() ? b('apple', APPL, 'Apple로 계속하기') : ''}${b('google', GOOG, 'Google로 계속하기')}${A.mailOn() ? b('mail', ic('mail'), '메일로 계속하기') : ''}${b('skip', ic('fwd'), '로그인 없이 계속하기')}</div>`;
  let shut = false;
  const close = () => { if (shut) return; shut = true; bg.classList.add('out'); unlockBg(); setTimeout(() => bg.remove(), 300); };
  bg.addEventListener('click', async e => {
    const k = e.target.closest('.lgb')?.dataset.k;
    if (!k && e.target.closest('.sheet')) return;
    close();
    if (k === 'mail') { ls.set('dz.back', back || '#/'); go('#/login/mail'); }
    else if (k === 'google' || k === 'apple') {
      ls.set('dz.back', back || '#/');
      try { pill('연결하는 중', '', { keep: true }); await A.oauth(k); } catch (e) { pill(e?.message === 'off' ? `${k === 'apple' ? 'Apple' : 'Google'} 로그인은 준비 중이에요` : '지금은 연결하지 못했어요'); }
    }
  });
  lockBg(); document.body.appendChild(bg);
}
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const mailErr = e => /rate|429|seconds/i.test(`${e?.status} ${e?.message}`) ? '잠시 뒤에 다시 해 주세요' : '보내지 못했어요. 다시 해 주세요';
function viewLogin(step) {
  const back = ls.get('dz.back') || '#/';
  if (step === 'code') return viewCode(back);
  setShell('메일로 로그인', `<input class="sinp" type="email" inputmode="email" autocomplete="email" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="메일 주소" value="${esc(ls.get('dz.mail') || '')}">
    <p class="shint">이 메일로 6자리 코드를 보내요</p><button class="lgok" data-a="send">코드 받기</button>`, { up: back });
  const inp = $('.sinp'), btn = $('[data-a=send]');
  const ok = () => btn.classList.toggle('off', !MAIL_RE.test(inp.value.trim()));
  inp.oninput = ok; ok(); inp.focus();
  const send = async () => {
    const m = inp.value.trim().toLowerCase(); if (!MAIL_RE.test(m) || btn.disabled) return;
    btn.disabled = true; pill('보내는 중', 'mail', { keep: true });
    try { await A.sendCode(m); ls.set('dz.mail', m); ls.set('dz.sent', String(Date.now())); pillOff(); location.replace('#/login/code'); }
    catch (e) { pill(mailErr(e)); btn.disabled = false; }
  };
  btn.onclick = send;
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
}
function viewCode(back) {
  const m = ls.get('dz.mail'); if (!m) return location.replace('#/login/mail');
  setShell('코드 넣기', `<p class="lsub">${esc(m)} 으로 보냈어요</p>
    <label class="otp"><input inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" aria-label="6자리 코드">${'<i></i>'.repeat(6)}</label>
    <p class="ctr"><button data-a="re" disabled>다시 받기</button><b></b></p>`, { up: back });
  const inp = $('.otp input'), cells = $$('.otp i'), re = $('[data-a=re]'), tm = $('.ctr b');
  let busy = false, tick = 0;
  const paint = () => { const v = inp.value; cells.forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('on', document.activeElement === inp && i === Math.min(v.length, 5)); }); };
  const left = () => Math.max(0, 60 - Math.floor((Date.now() - +(ls.get('dz.sent') || 0)) / 1000));
  const count = () => { const s = left(); re.disabled = s > 0; tm.textContent = s ? `0:${String(s).padStart(2, '0')}` : ''; if (!s) clearInterval(tick); };
  tick = setInterval(count, 1000); count(); cleanup = () => clearInterval(tick);
  inp.addEventListener('focus', paint); inp.addEventListener('blur', paint);
  inp.oninput = async () => {
    inp.value = inp.value.replace(/\D/g, '').slice(0, 6); paint();
    if (inp.value.length < 6 || busy) return;
    busy = true; inp.blur(); pill('확인하는 중', '', { keep: true });
    try { await A.verifyCode(m, inp.value); pillOff(); afterLogin(); }
    catch { pill('코드가 맞지 않아요'); $('.otp').classList.add('bad'); setTimeout(() => $('.otp')?.classList.remove('bad'), 400); inp.value = ''; paint(); busy = false; inp.focus(); }
  };
  re.onclick = async () => {
    re.disabled = true;
    try { await A.sendCode(m); ls.set('dz.sent', String(Date.now())); pill('다시 보냈어요', 'check'); clearInterval(tick); tick = setInterval(count, 1000); count(); }
    catch (e) { pill(mailErr(e)); re.disabled = false; }
  };
  inp.focus(); paint();
}
// 로그인 끝: 탈퇴 대기였으면 되살리고, 원래 화면으로 돌아가서 이 기기 카드를 계정에 올려요 (위 가운데 '저장하는 중 2/5')
async function afterLogin() {
  const back = ls.get('dz.back') || '#/'; ls.del('dz.back'); ls.del('dz.mail'); ls.del('dz.sent');
  goNow(back);
  let came = false; try { came = await A.stay(); } catch {}
  try {
    await Y.run((d, n) => { if (n > 1) pill(`저장하는 중 ${d}/${n}`, 'send', { keep: true }); });
    pill(came ? '다시 오셨어요. 계정을 되살렸어요' : '저장했어요', 'check');
  } catch { pill('지금은 저장하지 못했어요. 인터넷이 되면 다시 해요'); }
}
function syncAgo() {
  const t = Y.lastAt(); if (!t) return '아직 안 함';
  const m = (Date.now() - Date.parse(t)) / 6e4;
  return m < 1 ? '방금 전' : m < 60 ? `${Math.floor(m)}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${new Date(t).getMonth() + 1}월 ${new Date(t).getDate()}일`;
}
// 로그아웃: 못 올린 게 있으면 먼저 올리고, 안 되면 나가지 않아요. 나가면 이 기기의 카드 · 책 · 설정만 비워요 (계정에는 그대로)
async function doLogout() {
  if (!await ask('로그아웃할까요?<small>카드는 계정에 그대로 있어요. 이 기기에서만 지워져요</small>', '로그아웃', { white: true })) return;
  if (Y.pending()) { pill('저장하는 중', 'send', { keep: true }); try { await Y.run(); } catch {} pillOff(); }
  if (Y.pending()) { await ask('아직 저장하지 못한 카드가 있어요<small>인터넷이 연결되면 다시 해 주세요</small>', '닫기', { white: true, one: true }); return; }
  await A.signOut(); S.wipe(); Y.forget();
  goNow('#/'); pill('로그아웃했어요', 'check');
}
// 탈퇴: 7일 뒤에 계정과 모든 기록이 지워져요. 그 안에 다시 로그인하면 그대로
async function doBye() {
  if (!await ask('탈퇴할까요?<small>카드 · 사진이 모두 지워져요. 7일 안에 다시 로그인하면 되살릴 수 있어요</small>', '탈퇴')) return;
  try { await A.leave(); } catch (e) { return pill(/cancel_subscription_first/.test(e?.message || '') ? '구독을 먼저 해지해 주세요' : '지금은 할 수 없어요. 다시 해 주세요'); }
  await A.signOut(); S.wipe(); Y.forget();
  goNow('#/'); pill('탈퇴했어요', 'check');
}
// 다른 기기에서 바뀐 게 오면: 쓰는 중이 아니면 보던 자리 그대로 다시 그려요
Y.whenPulled(() => { if (!/^#\/(write|edit|like|login)/.test(location.hash) && !focus && !lockN) refresh(); });

// 계정: 사진(카메라) · 이름 · 아이디 / 구독 · 이용권 / 탈퇴 (로그인 · 탈퇴 · 이용권은 로그인 단계에서)
function setAccount() {
  const me = meOf(), u = A.user();
  // 11-06: 로그인 후 = 로그인 방법(로고) · 메일, 동기화(마지막으로 맞춘 때, 누르면 지금 맞추기), 탈퇴. 로그인 전 = 로그인 줄만 (탈퇴 숨김)
  const how = { google: GOOG, apple: APPL, email: ic('mail') }[A.provider()] || '';
  setShell('계정', `<div class="ahd"><button class="avw" data-a="ph" aria-label="사진 바꾸기"><span class="av"${avStyle()}></span><span class="cam">${ic('cam')}</span></button><input type="file" accept="image/*" hidden>
    <b>${esc(me.name || '나')}</b><small>${me.id ? '@' + esc(me.id) : u ? '' : '로그인 전'}</small></div>
    ${sgrp(srow('user', '이름', esc(me.name) || '정하기', { go: '#/set/name' }), srow('sign', '아이디', me.id ? '@' + esc(me.id) : '정하기', { go: '#/set/id' }), srow('read', '한 줄 소개', me.bio ? '' : '쓰기', { go: '#/set/bio' }))}
    ${u ? sgrp(srow('key', '로그인', '', { end: `<span class="v lgv">${how}<span>${esc(u.email || '')}</span></span>` }), srow('restore', '동기화', '', { end: `<span class="v"><span class="syv">${syncAgo()}</span></span>`, a: 'sync' }))
      : sgrp(srow('key', '로그인', '로그인 전', { a: 'login' }))}
    ${u ? sgrp(srow('trash', '탈퇴', '', { end: '', red: 1, a: 'bye' })) : ''}`);
  const inp = $('.ahd input');
  $('[data-a=ph]').onclick = () => inp.click();
  inp.onchange = async () => {
    const f = inp.files?.[0]; if (!f) return;
    try { setMe({ photo: await avatarOf(f) }); route(); } catch { toast('사진을 못 읽었어요'); }
  };
  if (!u) $('[data-a=login]').onclick = () => loginSheet('#/set/account');
  else {
    $('[data-a=bye]').onclick = doBye;
    $('[data-a=sync]').onclick = async () => {
      pill('맞추는 중', 'restore', { keep: true });
      try { await Y.run(); pill('맞췄어요', 'check'); } catch { pill('지금은 맞추지 못했어요'); }
      const v = $('.syv'); if (v) v.textContent = syncAgo();
    };
  }
}
// 프로필 사진: 가운데를 정사각형으로 잘라 256px JPEG (사진 속 위치 정보는 다시 그리며 빠져요)
async function avatarOf(file) {
  let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const w = img.width, h = img.height, s = Math.min(w, h), cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 256, 256);
  img.close?.(); return cv.toDataURL('image/jpeg', .86);
}
// 이름 · 아이디: 적는 대로 바로 저장. 아이디는 영문 소문자 · 숫자 · . _ 만
function setField(k) {
  const me = meOf(), id = k === 'id';
  setShell(id ? '아이디' : '이름', `<input class="sinp" maxlength="20" value="${esc(me[k])}" placeholder="${id ? '영문 · 숫자' : '이름'}" ${id ? 'autocapitalize="off" autocorrect="off" spellcheck="false"' : ''}><p class="shint">${id ? '서명 · 프로필에 @아이디로 보여요' : '프로필에 보여요'}</p>`, { up: '#/set/account' });
  const inp = $('.sinp');
  inp.oninput = () => {
    if (id) { const v = inp.value.toLowerCase().replace(/[^a-z0-9._]/g, ''); if (v !== inp.value) inp.value = v; }
    setMe({ [k]: inp.value.trim() });
    if (id && S.pref('signMode') === 'id') S.setPref('sign', inp.value.trim() ? '@' + inp.value.trim() : '');
  };
  inp.focus();
}
// 한 줄 소개 (좌우명 등, 20자 = 어느 폰에서나 한 줄): 프로필 이름 아래 문장 자리에 나와요. 비우면 랜덤 문장
function setBio() {
  const me = meOf();
  setShell('한 줄 소개', `<textarea class="sinp sbio" maxlength="20" rows="1" placeholder="나의 소개 · 좌우명">${esc(me.bio || '')}</textarea><p class="shint"><span class="bcn"></span> · 비워 두면 오늘의 문장이 나와요</p>`, { up: '#/set/account' });
  const inp = $('.sbio'), bn = $('.bcn');
  const cnt = () => { bn.textContent = `${[...inp.value].length}/20`; };
  inp.oninput = () => { if (inp.value.includes('\n')) inp.value = inp.value.replace(/\n/g, ' '); setMe({ bio: inp.value.trim() }); cnt(); };
  cnt(); inp.focus();
}
// 서명: [@아이디 | 직접 쓰기] + 칸 + 작은 카드 미리 보기. 새 카드부터 이 서명으로 시작해요
function setSign() {
  const me = meOf(); let mode = me.id ? S.pref('signMode', 'own') : 'own';
  setShell('서명', `${me.id ? `<div class="sseg"><button data-m="id">@아이디</button><button data-m="own">직접 쓰기</button></div>` : ''}
    <input class="sinp" maxlength="24" placeholder="서명"><div class="smini"></div>`);
  const inp = $('.sinp'), mini = $('.smini');
  const draw = () => { mini.innerHTML = ''; mount(mini, { ...sampleCard('text', S.today()), sg: inp.value.trim() ? 'r' : '', signTxt: inp.value.trim() }); };
  const paint = () => {
    $$('.sseg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    inp.value = mode === 'id' ? '@' + me.id : S.pref('signOwn', S.pref('signMode') === 'id' ? '' : S.pref('sign', ''));
    inp.readOnly = mode === 'id'; draw();
  };
  $$('.sseg button').forEach(b => b.onclick = () => { mode = b.dataset.m; S.setPref('signMode', mode); paint(); S.setPref('sign', inp.value.trim()); });
  inp.oninput = () => { S.setPref('sign', inp.value.trim()); S.setPref('signOwn', inp.value.trim()); draw(); };
  paint();
}

// 백업: 백업 파일(되살리기용 · 무료) · 텍스트(무료) · PDF(유료) / 백업 파일로 되살리기. 휴지통 카드는 빼요
function setBackup() {
  setShell('백업', `${sgrp(srow('backup', '백업 파일 받기', '', { a: 'file' }), srow('txt', '텍스트로 받기', '', { a: 'txt' }), srow('doc', 'PDF로 받기', '', { a: 'pdf', end: `<span class="v">${ic('lock')}${ic('next')}</span>` }))}
    ${sgrp(srow('restore', '백업 파일로 되살리기', '', { a: 'in' }))}<input type="file" accept="application/json,.json" hidden><p class="shint">사진은 들어가고 영상은 빠져요</p>`);
  const give = async files => {
    const r = await saveImages(files);
    if (r === 'again') return pill('준비됐어요 · 눌러서 저장', 'save', { tap: () => give(files) });
    if (r !== 'cancel') pill('저장했어요', 'check');
  };
  $('[data-a=file]').onclick = async () => {
    pill('만드는 중', '', { keep: true });
    const d = S.dump(), photos = {};
    const ids = [...new Set(d.cards.flatMap(c => [c.bg, ...(c.pst || []).map(p => p?.bg)]).map(b => b?.ph).filter(Boolean))];
    for (const id of ids) { const b = await P.blob(id); if (b) photos[id] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
    give([new File([JSON.stringify({ app: 'dayzine', v: 1, at: new Date().toISOString(), ...d, photos })], `dayzine-${S.today()}.json`, { type: 'application/json' })]);
  };
  $('[data-a=txt]').onclick = () => {
    const t = byDate(S.cards()).map(c => `${c.date ? ymd(c.date) : ''}\n${cardText(c).trim()}`).join('\n\n');
    give([new File([t + '\n'], `dayzine-${S.today()}.txt`, { type: 'text/plain' })]);
  };
  $('[data-a=pdf]').onclick = soon;
  const inp = $('.setv input[type=file]');
  $('[data-a=in]').onclick = () => inp.click();
  inp.onchange = async () => {
    const f = inp.files?.[0]; inp.value = ''; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (d.app !== 'dayzine' || !Array.isArray(d.cards)) throw 0;
      for (const [id, u] of Object.entries(d.photos || {})) await P.put(id, await (await fetch(u)).blob());
      const n = S.merge(d); pill(n ? `카드 ${n}장을 되살렸어요` : '새로 더할 카드가 없어요', 'check');
    } catch { pill('백업 파일이 아니에요'); }
  };
}

// 휴지통: 2열, 흐리게 · 'N일 남음' · ⋯ (되살리기 / 지금 지우기). 오른쪽 위 '모두 비우기' (확인 창)
function setTrash() {
  const list = S.trash(), left = c => Math.max(1, 30 - Math.floor((Date.now() - Date.parse(c.deleted)) / 864e5));
  setShell('휴지통', list.length ? `<div class="trg">${[0, 1].map(k => `<div class="col">${list.filter((_, i) => i % 2 === k).map(c => `<div class="trk" data-id="${c.id}"><div class="th"></div><div class="tm"><span>${left(c)}일 남음</span><button data-a="more" aria-label="더 보기">${ic('more')}</button></div></div>`).join('')}</div>`).join('')}</div>`
    : `<div class="empty"><span class="i">${ic('trash')}</span><b>휴지통이 비어 있어요</b><span>지운 카드는 30일 동안 여기 있어요</span></div>`,
  { right: list.length ? '<button class="tbtn" data-a="all">모두 비우기</button>' : '' });
  $$('.trk').forEach(el => {
    const c = list.find(x => x.id === el.dataset.id); mount($('.th', el), c);
    $('[data-a=more]', el).onclick = () => sheet(null, [[{ icon: 'undo2', label: '되살리기', run: () => { S.restoreCard(c.id); toast('되살렸어요'); route(); } }],
      [{ icon: 'trash', label: '지금 지우기', red: true, run: async () => { if (!(await ask('이 카드를 지울까요?<small>되살릴 수 없어요</small>', '지우기'))) return; S.purge(c.id); route(); } }]]);
  });
  $('[data-a=all]')?.addEventListener('click', async () => {
    if (!(await ask(`카드 ${list.length}장을 모두 지울까요?<small>되살릴 수 없어요</small>`, '모두 비우기'))) return;
    S.emptyTrash(); route();
  });
}

// 알림: 쓰기 알림 + 시간, 새 포맷 소식 (지금은 고른 것만 기억해요. 보내기는 출시 전에)
function setAlarm() {
  const on = S.pref('remind', false), t = TIMES.find(x => x[0] === S.pref('remindAt', '21:00'))?.[1] || '밤 9:00';
  setShell('알림', `${sgrp(srow('pen', '쓰기 알림', '', { tg: on, a: 'remind' }), srow('clock', '시간', t, { go: '#/set/alarmtime' }))}${sgrp(srow('spark', '새 포맷 소식', '', { tg: S.pref('news', false), a: 'news' }))}`);
  [['remind', 'remind'], ['news', 'news']].forEach(([a, k]) => $(`[data-a=${a}]`).onclick = e => { const v = !S.pref(k, false); S.setPref(k, v); e.currentTarget.querySelector('.tg').classList.toggle('on', v); });
}

// 구독 (구독 전 · 체험 중): 열리는 것 4줄 · 월간 / 연간(추천). 아래 흰 '구독하기' → 결제 (금액 · 결제는 출시 전에)
function setPlan() {
  let sel = 'y';
  setShell('구독', `<div class="sbh"><span class="schip">체험 중</span><h3>하루를 더 예쁘게 담아요</h3></div>
    ${sgrp(srow('grid', '디자인 · 아트 포맷', '', { end: '' }), srow('photo', '내 사진 마음껏 · 영상 배경', '', { end: '' }), srow('doc', 'PDF로 받기', '', { end: '' }), srow('spark', '새 포맷 먼저 쓰기', '', { end: '' }))}
    <div class="plans"><button class="pl" data-p="m"><small>월간</small><b>$ —</b><i>매달</i></button><button class="pl" data-p="y"><span class="tag">추천</span><small>연간</small><b>$ —</b><i>한 달 $ —</i></button></div>
    <div class="scta"><button data-a="buy">구독하기</button><p>언제든 해지할 수 있어요</p></div>`, { cls: 'plan' });
  const paint = () => $$('.pl').forEach(b => b.classList.toggle('on', b.dataset.p === sel));
  $$('.pl').forEach(b => b.onclick = () => { sel = b.dataset.p; paint(); }); paint();
  $('[data-a=buy]').onclick = () => toast('결제는 출시 전에 열려요');
}

const usedPhotos = () => [...S.cards(), ...S.trash(), ...S.drafts().map(d => d.card)].filter(Boolean).flatMap(c => [c.bg, ...(c.pst || []).map(p => p.bg)]).flatMap(b => [b?.ph, b?.vd]).filter(Boolean);   // 영상 파일도
// 처음 열 때 (11-04): 바탕 위 로고만 보이다가, 글꼴 · 첫 화면이 다 그려지면 홈이 나타나요 (75차: 아래 인트로)
const boot = document.getElementById('boot');
// 75차 (11-13, 앤드류): 인트로 A~G 중 하나를 골라요 (바로 전과 같은 건 빼고)
if (boot) {
  let last = ''; try { last = localStorage.getItem('dz.intro') || ''; } catch {}
  const pool = 'ABCDEFG'.split('').filter(k => k !== last), k = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem('dz.intro', k); } catch {}
  boot.classList.add('i' + k);
  boot.innerHTML = `<div class="lgw">${LOGO}${k === 'D' ? '<i class="shine"></i>' : k === 'E' ? '<i class="dot"></i>' : ''}</div><small class="bver">${BUILD_TAG}</small>`;   // 78차: 테스트 동안 버전을 로고 아래에도
  if (k === 'B') boot.querySelectorAll('.lgo path').forEach(p => { const L = Math.ceil(p.getTotalLength()); p.style.strokeDasharray = L; p.style.setProperty('--len', L); p.style.strokeDashoffset = L; });
  if (k === 'D') { const svg = boot.querySelector('.lgo'), m = new XMLSerializer().serializeToString(svg).replace('currentColor', '#000'); boot.querySelector('.lgw').style.setProperty('--logomask', `url("data:image/svg+xml,${encodeURIComponent(m)}")`); }
}
// 75차 (11-13): 인트로 = 로고가 손글씨처럼 왼쪽부터 써지고(0.9초) 살짝 빛나요. 준비가 빨라도 1.5초는 보여 주고, 늦으면 로고가 숨 쉬며 기다려요 (늦어도 4초면 넘어가요)
const BOOT_MIN = 1500, bootT0 = performance.now();
let bootDone = false;
const bootEnd = () => {
  if (bootDone) return; bootDone = true;
  const wait = oauthBack ? 0 : Math.max(0, BOOT_MIN - (performance.now() - bootT0));
  setTimeout(() => { document.documentElement.classList.remove('booting'); if (!boot || boot.classList.contains('out')) return; boot.classList.add('out'); setTimeout(() => boot.remove(), 500); }, wait);
};
if (boot) setTimeout(() => boot.classList.add('wait'), 2000);   // 모션이 끝난 뒤에도 준비가 아직이면 숨 쉬기   // 준비가 아직이면 숨 쉬기
setTimeout(bootEnd, 4000);
const oauthBack = /[?&]code=/.test(location.search);
// 템플릿 목록: 서버에서 새로 받아 바뀌었으면 템플릿 화면만 다시 그려요
T.onUpdate(() => { if (/^#\/(tpl|pick|ti)\b/.test(location.hash)) route(); });
T.refresh();
PC.start();   // PC: 휠 · 끌기 · 단축키
Promise.all([P.boot(usedPhotos()), A.start()]).then(() => { if (oauthBack && A.user()) afterLogin(); else { if (!location.hash.replace(/^#\/?/, '') && !S.cards().length) history.replaceState(null, '', '#/pick'); route();   /* 152차 (앤드류): 카드가 없는 처음 사용자는 쓰기 홈부터 */ if (A.user()) Y.run().catch(() => {}); } }).then(() => document.fonts.ready).then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))).then(bootEnd, bootEnd);
