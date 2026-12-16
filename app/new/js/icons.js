// 임시 아이콘 (24×24, 선 두께 2). 앤드류 아이콘 세트가 오면 이 파일만 바꿔요
const P = {
  back: '<path d="m15 18-6-6 6-6"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  ret: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',   // 150차: 돌아가기 (‹ 이전과 다른 모양)
  next: '<path d="m9 18 6-6-6-6"/>',
  note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/><path d="M8.5 9h7M8.5 12.5h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chart: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  fwd: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  fmt: '<path d="M4 7V5h16v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  photo: '<rect x="3" y="5" width="15" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m18 15-4-4-8 8"/><path d="M21 3v6M18 6h6"/>',
  quote: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-4.5 3.5V17H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 14v-2.2c0-1.6.8-2.7 2.4-3.1l.4.9c-.8.3-1.3.9-1.4 1.6H10.6V14zM13 14v-2.2c0-1.6.8-2.7 2.4-3.1l.4.9c-.8.3-1.3.9-1.4 1.6h1.2V14z" fill="currentColor" stroke-width=".8"/>',   // 문장 넣기: 말풍선 안 큰따옴표 (11-04 바꿈)
  ai: '<path d="M11 3.5l1.7 4.6 4.6 1.7-4.6 1.7L11 16.1l-1.7-4.6L4.7 9.8l4.6-1.7z"/><path d="M18 14l.8 2.2 2.2.8-2.2.8L18 20l-.8-2.2-2.2-.8 2.2-.8z"/>',   // AI 글쓰기 (11-20): 반짝임 둘
  emo: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  bg: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.4-1.1.3-2.4 1.6-2.4H17a4 4 0 0 0 4-4c0-5.3-4-9.5-9-9.5z"/><path d="M7.5 11h.01M10 7h.01M15 7.5h.01"/>',   // 팔레트: 배경 · 꾸미기 옵션
  filter: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',   // 반쪽 렌즈
  cover: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12.00 6.60L13.47 10.38L17.52 10.61L14.38 13.17L15.41 17.09L12.00 14.90L8.59 17.09L9.62 13.17L6.48 10.61L10.53 10.38z" fill="currentColor" stroke-width="1"/>',   // 커버: 이 장면을 대표로
  grain: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 8h.01M12 7h.01M16.5 8.5h.01M9 12h.01M14 11.5h.01M7 16h.01M11.5 16.5h.01M16 15.5h.01"/>',
  gr1: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 9h.01M15.5 10h.01M11 15.5h.01"/>',   // 노이즈 약 · 중 · 강 = 점 수
  gr2: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 8h.01M12.5 7.5h.01M16.5 9h.01M8.5 13h.01M14 12.5h.01M11 16.5h.01"/>',
  gr3: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 7.5h.01M12 7h.01M17 7.5h.01M9.5 10.5h.01M14.5 11h.01M7 14h.01M12 13.5h.01M17 14.5h.01M9.5 17h.01M14.5 17h.01"/>',
  nograin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 8h.01M16.5 8.5h.01M9 12h.01M11.5 16.5h.01"/><path d="M4 20 20 4"/>',
  page: '<rect x="6" y="3" width="13" height="17" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h9"/><path d="M12.5 8.5v6M9.5 11.5h6"/>',
  shuf: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/>',
  lay: '<rect x="4.5" y="3" width="15" height="18" rx="1.5"/><path d="M8 6.5h8M8 9.5h8v8H8z"/>',   // 배치 (잡지 표지 142차)
  clear: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  tfx: '<path d="M4 5h10v2"/><path d="M7.5 5v14"/><path d="M7.5 12h5"/><path d="M12.5 10.5v3"/><path d="M5 19h5"/><path d="M19 3.5v4M17 5.5h4"/>',   // 174차 폰트 이펙트 (F)
  tmo: '<path d="M10 5h10v2"/><path d="M13.5 5v14"/><path d="M13.5 12h5"/><path d="M18.5 10.5v3"/><path d="M11 19h5"/><path d="M2.5 8.5h5M3.5 12.5h5M4.5 16.5h4"/>',   // 174차 폰트 모션 (F)
  loc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h2.5M13.5 7H16M8 17h2.5M13.5 17H16" stroke-width="2.4"/>',   // 174차 위치 탭 (날짜 · 장소 · 서명)
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z"/><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  mark: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  head: '<path d="M5 5v14M15 5v14M5 12h10"/><path d="M19 10l2-1v10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  al: '<path d="M4 6h16M4 12h10M4 18h13"/>',
  ac: '<path d="M4 6h16M7 12h10M5.5 18h13"/>',
  ar: '<path d="M4 6h16M10 12h10M7 18h13"/>',
  vt: '<path d="M4 3h16"/><rect x="8" y="7" width="8" height="6" rx="1"/>',
  vm: '<path d="M4 12h3M17 12h3"/><rect x="8" y="9" width="8" height="6" rx="1"/>',
  vb: '<path d="M4 21h16"/><rect x="8" y="11" width="8" height="6" rx="1"/>',
  grad: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  spark2: '<path d="M10 5l1.6 4.4L16 11l-4.4 1.6L10 17l-1.6-4.4L4 11l4.4-1.6z"/><path d="M18 3l.8 2.2L21 6l-2.2.8L18 9l-.8-2.2L15 6l2.2-.8z"/>',   // 움직이는 카드 (63)
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17v4M17 19h4"/>',
  scene: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 17 6-6 5 5 3-3 4 4"/><path d="M15 8h.01"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m3 17 6-6 5 5 3-3 4 4"/><path d="M15 8h.01"/>',   // 이미지 탭 (= scene)
  album: '<rect x="7" y="3" width="14" height="14" rx="2"/><path d="M17 21H5a2 2 0 0 1-2-2V7"/><path d="m7 14 4-4 3 3 2-2 5 5"/>',   // 사진첩 (이미지 줄 사진 칸)
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="m15.5 10.5 6-3.5v10l-6-3.5"/>',   // 비디오 카메라 (영상인 장)
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  shelf: '<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16 5 3.8-1 3 15.5-3.8 1z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  page: '<rect x="5" y="3" width="14" height="18" rx="2"/>',   // 책 표지 한 쪽
  read: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 10h7M9 14h7M9 18h4"/>',   // 글만보기: 글 줄이 있는 종이 (켜지면 종이만 채워요)
  blur: '<path d="M3 18.5l5-6 4 4 3-3 6 5" stroke-dasharray="1.6 2.2"/><circle cx="16.5" cy="7.5" r="2.4" stroke-dasharray="1.3 1.7"/><path d="M3 21h18"/>',   // 247차 레이니 윈도우 배경 흐림 (흐릿한 풍경, 배경 탭 아이콘들과 다르게)
  rain: '<path d="M10 7.5c-2.7 3.4-4.4 5.7-4.4 8a4.4 4.4 0 0 0 8.8 0c0-2.3-1.7-4.6-4.4-8z"/><path d="M17 3.5c-1.2 1.6-2 2.6-2 3.7a2 2 0 0 0 4 0c0-1.1-.8-2.1-2-3.7z"/>',   // 243차 레이니 윈도우 빗방울 칸 (큰 방울 + 작은 방울)
  dirs: '<path d="M3 12h18M18 9l3 3-3 3M12 3v18M9 18l3 3 3-3"/>',   // 242차 컬러 레일 방향 칸 (가로 · 세로 화살표)
  frame: '<path d="m8.5 6.5 3.5-3.5 3.5 3.5"/><rect x="4" y="6.5" width="16" height="14.5" rx="1.5"/><rect x="8" y="10.2" width="8" height="7" rx=".6"/>',   // 241-1차 싱글 커버 액자 칸 (벽에 건 액자, 배경 탭 사진 · 배치 아이콘과 다르게)
  dot2: '<circle cx="7.5" cy="12" r="2.6"/><path d="m16.5 9.2 2.8 2.8-2.8 2.8-2.8-2.8z"/>',   // 227-4차 네이처 진 점 칸
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  save: '<rect x="3" y="7" width="18" height="14" rx="2.5"/><path d="M12 2v10M8.5 8.5 12 12l3.5-3.5"/><path d="m5.5 18 4-3.5 3 2.5 2.5-2 3.5 3"/>',   // 사진 저장: 액자 + 화살표
  lh: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M5 4v16M3 6.5 5 4l2 2.5M3 17.5 5 20l2-2.5"/>',
  col: '<path d="M6 16 11 4h2l5 12M8 12h8"/><rect x="4" y="19" width="16" height="2.5" rx="1" fill="var(--ink, #F4B860)" stroke="none"/>',
  sl: '<path d="M20 12H4M4 12l5-5M4 12l5 5"/>',
  sc: '<path d="M3 12h18M3 12l4-4M3 12l4 4M21 12l-4-4M21 12l-4 4"/>',
  sr: '<path d="M4 12h16M20 12l-5-5M20 12l-5 5"/>',
  dT: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M7.5 8h9" stroke-width="3"/><path d="M7.5 13h9M7.5 16.5h6" opacity=".45"/>',
  dB: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M7.5 7.5h9M7.5 11h6" opacity=".45"/><path d="M7.5 16h9" stroke-width="3"/>',
  // 날짜 줄 자리: 카드 안 막대 (위 · 아래 × 좌 · 중 · 우), 꺼짐은 빗금
  ptl: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h5" stroke-width="3"/>',
  ptc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9.5 7h5.0" stroke-width="3"/>',
  ptr: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M11 7h5" stroke-width="3"/>',
  pbl: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 17h5" stroke-width="3"/>',
  pbc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9.5 17h5.0" stroke-width="3"/>',
  pbr: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M11 17h5" stroke-width="3"/>',
  poff: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M3 3l18 18"/>',
  soff: '<path d="M4 12h16" opacity=".45"/><path d="M4 4l16 16"/>',
  vtm: '<path d="M4 3h16"/><rect x="8" y="7.5" width="8" height="6" rx="1" transform="translate(0 -1)"/><path d="M4 21h16" opacity=".35"/>',
  vbm: '<path d="M4 3h16" opacity=".35"/><rect x="8" y="11.5" width="8" height="6" rx="1" transform="translate(0 -1)"/><path d="M4 21h16"/>',
  d0: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 20 20 4"/>',   // 155차: 딤 끔
  d1: '<rect x="4" y="14.67" width="16" height="5.33" rx="0" fill="currentColor" stroke="none" opacity=".85"/><rect x="4" y="4" width="16" height="16" rx="3"/>',
  d2: '<rect x="4" y="9.33" width="16" height="10.67" rx="0" fill="currentColor" stroke="none" opacity=".85"/><rect x="4" y="4" width="16" height="16" rx="3"/>',
  d3: '<rect x="4" y="4.00" width="16" height="16.00" rx="3" fill="currentColor" stroke="none" opacity=".85"/><rect x="4" y="4" width="16" height="16" rx="3"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  col1: '<rect x="6" y="3.5" width="12" height="17" rx="2.5"/>',
  col2: '<rect x="3" y="4.5" width="8" height="15" rx="2"/><rect x="13" y="4.5" width="8" height="15" rx="2"/>',
  one: '<rect x="5" y="4" width="14" height="12" rx="1.5"/><path d="M5 20h14"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  fold: '<path d="m7 15 5-5 5 5"/>',
  dtop: '<path d="M4 4h16"/><path d="M12 20V9M8 13l4-4 4 4"/>',
  dbot: '<path d="M4 20h16"/><path d="M12 4v11M8 11l4 4 4-4"/>',
  doff: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16"/><path d="M3 3l18 18"/>',
  kb: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  font: '<path d="M5 5h14v2"/><path d="M9.5 5v14"/><path d="M9.5 12h6.5"/><path d="M16 10.5v3"/><path d="M6.5 19h6"/>',   // F (서식 T처럼 끝이 꺾인 명조 느낌)
  size: '<path d="M3 6h11M8.5 6v13"/><path d="M14 12h7M17.5 12v7"/>',
  drawer: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path class="hd" d="M3 12h18M10 8h4M10 16h4"/>',   // 메뉴 책장: 모아 두는 서랍 (켜지면 칸 · 손잡이만 비어요)
  spines: '<rect x="3.5" y="3.5" width="17" height="5" rx="1"/><rect x="3.5" y="9.5" width="17" height="5" rx="1"/><rect x="3.5" y="15.5" width="17" height="5" rx="1"/>',   // 가로로 쌓은 책 (책장 보기)
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M9 3v4M15 3v4"/><path class="hd" d="M4 10h16"/>',   // 켜지면 윗줄만 비워요
  plus: '<path d="M12 5v14M5 12h14"/>',
  out: '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 12h6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  slide: '<path d="M4 8h9M18 8h2M4 16h2M11 16h9"/><circle cx="15.5" cy="8" r="2.5"/><circle cx="8.5" cy="16" r="2.5"/>',   // 설정 (프로필 오른쪽 위)
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>',
  lic: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  sign: '<path d="M3 17c3-1 4-9 6-9s-1 9 2 9 3-5 5-5 1 4 3 4 2-1 2-1"/><path d="M3 21h18"/>',
  week: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10v4M11 10v4M15 10v4"/>',
  backup: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8a4 4 0 0 1 .5 8"/><path d="M12 12v9M9 18l3 3 3-3"/>',
  restore: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8a4 4 0 0 1 .5 8"/><path d="M12 21v-9M9 15l3-3 3 3"/>',
  txt: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3"/>',
  star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 0 4 2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 0 0-4V6H3z"/><path d="M14 6v12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  logout: '<path d="M15 4h4v16h-4M10 16l-4-4 4-4M6 12h10"/>',
  layers: '<path class="top" d="M12 3 21 8l-9 5-9-5 9-5z"/><path class="lo" d="m3 12 9 5 9-5"/><path class="lo" d="m3 16 9 5 9-5"/>',
  efx: '<circle cx="12" cy="12" r="4.2"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5M3.5 12A8.5 8.5 0 0 1 12 3.5M12 20.5A8.5 8.5 0 0 1 3.5 12" opacity=".55"/>',   // 173차 이펙트 (번진 빛)
  mix: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/><path d="M12 7.4a5.5 5.5 0 0 1 0 9.2 5.5 5.5 0 0 1 0-9.2z" fill="currentColor" stroke="none"/>',   // 173차 섞는 방식
  loop: '<path d="M5 12a7 7 0 0 1 12-4.9"/><path d="M17.5 3.8v3.6h-3.6"/><path d="M19 12a7 7 0 0 1-12 4.9"/><path d="M6.5 20.2v-3.6h3.6"/>',   // 188차 움직임 (돌아오는 화살표)
  fxplus: '<rect x="3" y="8" width="13" height="13" rx="3"/><path d="M8 8V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-2"/><path d="M9.5 11.5v6M6.5 14.5h6"/>',   // 219차 추가 효과 (겹친 두 장 + 더하기 = 효과를 한 겹 더, '효과' 탭 반짝임과 다르게)
  pat: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9.5l5.5-5.5M4 15l11-11M9 20l11-11M14.5 20l5.5-5.5" opacity=".7"/>',   // 179차 패턴 (빗금 칸)
  spd: '<path d="M4.5 16.5a8 8 0 1 1 15 0"/><path d="M12 13.2l4-4.4"/><circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none"/>',   // 173-3차 속도 (계기판)
  undo2: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
};

export const ic = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ''}</svg>`;
