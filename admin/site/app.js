/* Daytale 관리자 페이지 — 빌드 없이 동작하는 단일 모듈
   모든 데이터는 Edge Function admin-api를 거칩니다. 이 파일은 관리자 권한을 판단하지 않습니다(서버가 판단). */
const CFG = window.ADMIN_CONFIG || {};
const BRAND = CFG.BRAND || 'Daytale';
const app = document.getElementById('app');
let sb = null, me = null;

/* ---------- helpers ---------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n || 0).toLocaleString('ko-KR');
const day = d => d ? new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const when = d => d ? new Date(d).toLocaleString('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const ago = d => {
  if (!d) return '—';
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}분 전`;
  if (s < 86400) return `${Math.round(s / 3600)}시간 전`;
  if (s < 86400 * 45) return `${Math.round(s / 86400)}일 전`;
  return day(d);
};
const STATUS = { active: '이용 중', trialing: '체험 중', past_due: '결제 실패', paused: '일시정지', canceled: '해지됨' };
const PLAN = { monthly: '월간', yearly: '연간' };
const ACTION = { ban: '이용 정지', unban: '정지 해제', delete_user: '계정 삭제', cancel_subscription: '구독 해지', extend_trial: '체험 연장', notice_create: '공지 올림', notice_delete: '공지 내림', ops_daily: '매일 운영 실행', phrase_save: '문장 저장', phrase_delete: '문장 삭제', phrase_batch: '주간 묶음 올림', phrase_batch_active: '묶음 켜기·끄기', phrase_batch_delete: '묶음 지움', voucher_create: '이용권 발급', voucher_revoke: '이용권 취소', tpl_save: '템플릿 고침', tpl_public: '템플릿 공개', tpl_hide: '템플릿 비공개', kind_add: '종류 넣음', kind_remove: '종류 뺌', kinds_order: '종류 순서', tag_add: '태그 넣음', tag_remove: '태그 뺌', tag_cond: '태그 때 바꿈', tags_order: '태그 순서' };
const FLAG = c => !c || c === '—' ? '🌐' : String.fromCodePoint(...[...c.toUpperCase()].map(x => 0x1F1E6 + x.charCodeAt(0) - 65));
const bytes = n => { n = Number(n || 0); return n >= 1024 ** 3 ? (n / 1024 ** 3).toFixed(2) + 'GB' : n >= 1024 ** 2 ? (n / 1024 ** 2).toFixed(1) + 'MB' : Math.round(n / 1024) + 'KB'; };
const trialLeft = d => { if (!d) return ''; const n = Math.ceil((new Date(d) - Date.now()) / 864e5); return n > 0 ? `체험 ${n}일` : '체험 끝'; };
const ERR = {
  'login required': '다시 로그인해 주세요.', 'not an admin': '이 계정은 관리자 명단에 없습니다.', 'owner only': '최고 관리자(owner)만 할 수 있습니다.',
  'cannot change your own account': '내 계정은 여기서 바꿀 수 없습니다.', 'cannot delete your own account': '내 계정은 여기서 삭제할 수 없습니다.',
  'duration must be 1 day - 1 year': '기간은 1일부터 1년까지예요.', 'count must be 1-50': '한 번에 1~50개까지 만들 수 있어요.', 'uses must be 1-1000': '쓸 수 있는 사람 수는 1~1000이에요.',
  'one code per email': '메일을 정하면 코드는 한 개만 만들어요.', 'bad email': '메일 주소를 확인해 주세요.', 'bad date': '사용 기한 날짜를 확인해 주세요 (오늘 이후).',
  'remove admin role first': '관리자 계정입니다. 먼저 관리자 명단에서 빼 주세요.', 'email does not match': '확인용 이메일이 일치하지 않습니다.',
  'cancel the subscription first': '이용 중인 구독이 있습니다. 먼저 구독을 해지해 주세요.', 'PADDLE_API_KEY not set': '서버에 Paddle API 키가 없어 여기서 해지할 수 없습니다. Paddle 대시보드에서 해지해 주세요.', 'days must be 1-90': '연장은 1~90일까지입니다.', 'title required': '제목을 적어 주세요.', 'text required': '문장을 적어 주세요.', 'bad condition': '조건이 맞지 않습니다. 날짜는 2026-09-24 또는 12-24 모양으로 적어 주세요.', 'bad phrase': '언어·자리·가중치(1~10)·나라·여는 날을 확인해 주세요.', 'bad batch': '묶음 이름과 줄(최대 300)을 확인해 주세요.',
  'incomplete': '빈칸이 있어요. 정지 그림 · 예시 3개 · 설명 3줄 · 태그 2~3개 · 검색어 10개 이상을 채워 주세요.', 'bad name': '이름을 확인해 주세요 (1~40자).', 'bad kind': '종류를 골라 주세요.', 'bad tags': '태그는 목록에서 3개까지 골라요.',
  'bad words': '검색어는 20개까지, 한 개에 30자까지예요.', 'bad ex': '예시를 확인해 주세요.', 'bad descr': '설명은 3줄, 한 줄에 120자까지예요.', 'bad sort': '순서는 0 이상 숫자예요.', 'bad tools': '도구 설정을 확인해 주세요.',
  'already exists': '이미 있는 이름이에요.', 'too many kinds': '종류는 6개까지예요. 스타일은 태그로 넣어 주세요.', 'in use': '쓰는 템플릿이 있어서 뺄 수 없어요.', 'bad cond': '이때 앞으로 값을 확인해 주세요.', 'bad order': '목록이 바뀌었어요. 새로고침해 주세요.', 'not found': '찾을 수 없어요.'
};
const badge = (s, cls = '') => `<span class="badge ${esc(cls || s)}">${esc(STATUS[s] || s)}</span>`;
/* 초록 알약(↗ +21) — 참고 이미지의 변화량 표시 */
const pill = (text, tone = 'up') => `<span class="pill ${tone}">${tone === 'up' ? I.up : tone === 'down' ? I.down : ''}${esc(text)}</span>`;
/* 큰 숫자: 소수점 아래는 흐리게 ($59.85 → $59 + .85) */
const big = (v, prefix = '') => {
  const [a, b] = String(v).split('.');
  return `${esc(prefix)}${esc(a)}${b !== undefined ? `<span class="dim">.${esc(b)}</span>` : ''}`;
};
const TONES = ['violet', 'mustard', 'coral', 'sage'];
const tone = s => TONES[[...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TONES.length];
const avatar = email => `<span class="ava ${tone(email)}">${esc(String(email || '?')[0].toUpperCase())}</span>`;

/* 선 아이콘 (stroke = currentColor) */
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  dash: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'),
  users: svg('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>'),
  card: svg('<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="M3.5 10.5h17M7 15h3"/>'),
  log: svg('<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'),
  search: svg('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2"/>'),
  refresh: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>'),
  out: svg('<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14"/><path d="M10 16l4-4-4-4M14 12H4.5"/>'),
  up: svg('<path d="M7 17 17 7M9 7h8v8"/>'),
  down: svg('<path d="M7 7l10 10M17 9v8H9"/>'),
  check: svg('<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>'),
  clock: svg('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
  alert: svg('<path d="M12 4 3 19.5h18z"/><path d="M12 10v4M12 17h.01"/>'),
  note: svg('<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 16h4"/>'),
  folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2H10l2 2h6.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>'),
  ban: svg('<circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/>'),
  trash: svg('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  bell: svg('<path d="M10.3 21a2 2 0 0 0 3.4 0"/><path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3"/>'),
  globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"/>'),
  gauge: svg('<path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 4-5"/>'),
  chart: svg('<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6.5" rx="1"/><rect x="10.5" y="6.5" width="3" height="11" rx="1"/><rect x="15.5" y="13.5" width="3" height="4" rx="1"/>'),
  quote: svg('<path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 16V8A1.5 1.5 0 0 1 5 6.5z"/><path d="M8 11h8M8 14h5"/>'),
  ticket: svg('<path d="M3.5 8.5V7A1.5 1.5 0 0 1 5 5.5h14A1.5 1.5 0 0 1 20.5 7v1.5a2.5 2.5 0 0 0 0 5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-1.5a2.5 2.5 0 0 0 0-5z"/><path d="M14 6v2M14 11v2M14 16v2"/>'),
  tpl: svg('<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="5" rx="2"/><rect x="13" y="11" width="7" height="9" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/>'),
  grip: svg('<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>'),
  eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'),
  eyeoff: svg('<path d="M4 4l16 16M10 6c.6-.1 1.3-.2 2-.2 6 0 9.5 6.2 9.5 6.2a17 17 0 0 1-3 3.6M6.5 7.6A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.6 0 3-.4 4.2-1"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  gift: svg('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M12 8v12.5M5.5 12v8.5h13V12M12 8S10.5 3.5 8 4.5 9 8 12 8zm0 0s1.5-4.5 4-3.5S15 8 12 8z"/>')
};

async function api(action, args = {}) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { renderLogin(); throw new Error('login required'); }
  const r = await fetch(`${CFG.SUPABASE_URL}/functions/v1/admin-api`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, apikey: CFG.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...args })
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = body.error || `HTTP ${r.status}`;
    if (r.status === 404 && !body.error) throw new Error('admin-api 함수가 아직 배포되지 않았습니다.');
    throw new Error(ERR[msg] || msg);
  }
  return body;
}

function toast(msg, bad = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* 확인 창: fields = [{ name, label, placeholder }] → 입력값 객체 또는 null */
function confirmBox({ title, body, ok = '확인', danger = false, fields = [] }) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.className = 'confirm';
    d.innerHTML = `<form method="dialog">
      <h3>${esc(title)}</h3><p>${body}</p>
      ${fields.map(f => f.options ? `<label>${esc(f.label)}<select name="${esc(f.name)}">${f.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`
        : `<label>${esc(f.label)}<input name="${esc(f.name)}" placeholder="${esc(f.placeholder || '')}" autocomplete="off" ${f.required ? 'required' : ''}></label>`).join('')}
      <div class="row end"><button value="cancel" formnovalidate class="btn ghost">취소</button><button value="ok" class="btn ${danger ? 'danger' : 'primary'}">${esc(ok)}</button></div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => {
      const out = d.returnValue === 'ok' ? Object.fromEntries(new FormData(d.querySelector('form'))) : null;
      d.remove(); res(out);
    });
    d.showModal();
  });
}

/* ---------- charts ---------- */
function fillDays(rows, n) {
  const m = new Map((rows || []).map(r => [String(r.day).slice(0, 10), Number(r.n)]));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { day: d, n: m.get(d) || 0 };
  });
}
/* 점들을 부드러운 곡선으로 (Catmull-Rom → cubic Bézier) */
function smooth(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
const pts = (series, w, h, pad = 4) => {
  const max = Math.max(1, ...series.map(x => x.n));
  return series.map((x, i) => [i / Math.max(1, series.length - 1) * w, h - pad - x.n / max * (h - pad * 2)]);
};
function spark(series, label) {
  const total = series.reduce((a, x) => a + x.n, 0);
  return `<svg class="spark" viewBox="0 0 120 44" preserveAspectRatio="none" role="img" aria-label="${esc(label)}: 최근 30일 ${total}">
    <title>${esc(label)} · 최근 30일 합계 ${total}</title>
    <path d="${smooth(pts(series, 120, 44))}" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
}
/* 큰 추이 차트: 십자선 + 툴팁 */
function lineChart(el, series) {
  const W = 600, H = 190;
  const P = pts(series, W, H, 14);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" x2="${W}" y1="${H - 14}" y2="${H - 14}" class="axis" vector-effect="non-scaling-stroke"/>
      <path d="${smooth(P)}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
    <i class="cross" hidden></i><i class="dot" hidden></i><span class="tip" hidden></span>`;
  const cross = el.querySelector('.cross'), dot = el.querySelector('.dot'), tip = el.querySelector('.tip');
  const show = i => {
    const [x, y] = P[i], r = el.getBoundingClientRect(), px = x / W * r.width, py = y / H * r.height;
    cross.hidden = dot.hidden = tip.hidden = false;
    cross.style.left = dot.style.left = tip.style.left = px + 'px';
    dot.style.top = py + 'px'; tip.style.top = py + 'px';
    tip.classList.toggle('l', px < 70); tip.classList.toggle('r', px > r.width - 70); // 가장자리에서 툴팁이 밖으로 나가지 않게
    const d = new Date(series[i].day);
    tip.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 · ${series[i].n}명`;
  };
  el.onpointermove = e => { const r = el.getBoundingClientRect(); show(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (P.length - 1))); };
  el.onpointerleave = () => show(P.length - 1);
  show(P.length - 1);
}

/* ---------- login ---------- */
function renderLogin(msg = '') {
  app.innerHTML = `<main class="login">
    <form id="lf" class="login-card">
      <span class="mark" aria-hidden="true"></span>
      <p class="label">${esc(BRAND.toUpperCase())} ADMIN</p>
      <h1 class="display">관리자 로그인</h1>
      <label>이메일<input name="email" type="email" autocomplete="username" required></label>
      <label>비밀번호<input name="pw" type="password" autocomplete="current-password" required></label>
      <button class="btn primary wide">로그인</button>
      <p class="err" id="lerr">${esc(msg)}</p>
      <p class="hint">관리자 명단에 등록된 계정만 들어올 수 있습니다.</p>
    </form></main>`;
  document.getElementById('lf').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target), err = document.getElementById('lerr');
    err.textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('pw') });
    if (error) { err.textContent = '이메일 또는 비밀번호가 맞지 않습니다.'; return; }
    start();
  });
}

async function start() {
  try { me = await api('me'); }
  catch (e) {
    if (e.message !== 'login required') { await sb.auth.signOut(); renderLogin(e.message); }
    return;
  }
  route();
}

/* ---------- shell: 검은 프레임 + 아이콘 레일 + 상단바 + 둥근 패널 ---------- */
const NAV = [['#/', '대시보드', I.dash], ['#/users', '회원', I.users], ['#/subs', '구독·결제', I.card], ['#/usage', '이용 현황', I.chart], ['#/ops', '운영', I.gauge], ['#/notices', '공지', I.bell], ['#/phrases', '이야기 문장', I.quote], ['#/templates', '템플릿', I.tpl], ['#/vouchers', '이용권', I.ticket], ['#/audit', '관리 기록', I.log]];
function greet() { const h = new Date().getHours(); return h < 6 ? '늦은 밤이에요' : h < 12 ? '좋은 아침이에요' : h < 18 ? '좋은 오후예요' : '좋은 저녁이에요'; }
function shell(active, inner) {
  const q = active === '#/users' ? new URLSearchParams((location.hash.split('?')[1]) || '').get('q') || '' : '';
  app.innerHTML = `<div class="frame">
    <aside class="rail">
      <a href="#/" class="mark" aria-label="${esc(BRAND)} 관리자"></a>
      <nav>${NAV.map(([h, l, ic]) => `<a href="${h}" class="${h === active ? 'on' : ''}">${ic}<span>${l}</span></a>`).join('')}</nav>
      <button id="reload" class="fab" title="새로고침" aria-label="새로고침">${I.refresh}</button>
    </aside>
    <header class="topbar">
      <form id="ts" class="tsearch" role="search">${I.search}<input name="q" type="search" placeholder="회원 이메일 또는 ID 검색" value="${esc(q)}" aria-label="회원 검색"></form>
      <div class="me">
        <span class="hello">${greet()}, <b>${esc(me.email.split('@')[0])}</b></span>
        <span class="ava big ${tone(me.email)}" title="${esc(me.email)} · ${me.role === 'owner' ? '최고 관리자' : '운영자'}">${esc(me.email[0].toUpperCase())}</span>
        <button id="out" class="iconbtn" title="로그아웃" aria-label="로그아웃">${I.out}</button>
      </div>
    </header>
    <main id="main" class="panel">${inner}</main></div>`;
  document.getElementById('out').onclick = async () => { await sb.auth.signOut(); me = null; renderLogin(); };
  document.getElementById('reload').onclick = () => route();
  document.getElementById('ts').onsubmit = e => { e.preventDefault(); location.hash = link('#/users', { q: new FormData(e.target).get('q') }); };
}
const loading = active => shell(active, '<p class="muted pad">불러오는 중…</p>');
const failed = (active, e) => shell(active, `<div class="box pad"><p class="err">${esc(e.message)}</p></div>`);
const head = (label, value, extra = '') => `<header class="hero"><p class="label">${esc(label)}</p><h1 class="display">${value}</h1>${extra}</header>`;
const sectionHead = (title, href, text) => `<div class="shead"><p class="label">${esc(title)}</p>${href ? `<a href="${href}">${esc(text)}</a>` : ''}</div>`;

/* ---------- dashboard ---------- */
async function viewDash() {
  loading('#/');
  let s, recent = [];
  let usage = [];
  try { [s, recent, usage] = await Promise.all([api('stats'), api('audit').then(r => r.rows.slice(0, 3)).catch(() => []), api('usage').catch(() => [])]); } catch (e) { return failed('#/', e); }
  const warn = usage.filter(u => u.warn);
  const p = s.paying || {}, P = CFG.PRICES || { monthly: 3.99, yearly: 39.9, currency: 'USD' };
  const mrr = (p.monthly || 0) * P.monthly + (p.yearly || 0) * P.yearly / 12;
  const paying = (p.monthly || 0) + (p.yearly || 0);
  const st = s.subs_by_status || {};
  const signups = fillDays(s.signups_30d, 30), entries = fillDays(s.entries_series, 30), subs = fillDays(s.subs_series, 30);
  const sum = a => a.reduce((x, y) => x + y.n, 0);
  const activePct = s.users ? Math.round(s.active_7d / s.users * 100) : 0;

  shell('#/', `<div class="dash">
    <div class="dash-main">
      ${warn.length ? `<a class="alertbar" href="#/ops">${I.alert}<span><b>무료 한도 70%를 넘었어요:</b> ${warn.map(u => esc(u.label) + ' ' + u.pct + '%').join(', ')}. 운영 화면에서 확인하고 업그레이드를 정해 주세요.</span></a>` : ''}
      ${head('전체 회원', big(num(s.users)), pill(`+${num(s.new_7d)} 이번 주`))}
      ${sectionHead('주요 지표', '#/users', '회원 전체 보기')}
      <section class="cards">
        <a class="card violet" href="#/users">
          <div class="ctop"><span class="cicon">${I.users}</span><div><b>신규 가입</b><small>최근 30일</small></div></div>
          ${spark(signups, '신규 가입')}
          <p class="cnum">${num(s.new_30d)}</p>${pill(`+${num(s.new_7d)} 7일`)}
        </a>
        <a class="card mustard" href="#/subs?status=active">
          <div class="ctop"><span class="cicon">${I.card}</span><div><b>유료 구독</b><small>월간 ${num(p.monthly)} · 연간 ${num(p.yearly)}</small></div></div>
          ${spark(subs, '새 구독')}
          <p class="cnum">${num(paying)}</p>${pill(`+${num(sum(subs))} 30일`)}
        </a>
        <a class="card coral" href="#/users">
          <div class="ctop"><span class="cicon">${I.note}</span><div><b>기록</b><small>삭제 제외</small></div></div>
          ${spark(entries, '새 기록')}
          <p class="cnum">${num(s.entries)}</p>${pill(`+${num(s.entries_7d)} 7일`)}
        </a>
        <a class="card black" href="#/users">
          <div class="ctop"><span class="cicon">${I.clock}</span><div><b>7일 내 접속</b><small>30일 ${num(s.active_30d)}명</small></div></div>
          <div class="meter" role="img" aria-label="회원의 ${activePct}%"><i data-w="${activePct}"></i></div>
          <p class="cnum">${num(s.active_7d)}</p>${pill(`${activePct}%`, 'flat')}
        </a>
      </section>
      ${sectionHead('나라별', '#/ops', '운영 보기')}
      <div class="box tablebox"><table><thead><tr><th>나라</th><th class="r">회원</th><th class="r">유료</th><th class="r">전환</th><th class="r">7일 접속</th></tr></thead><tbody>
        ${(s.countries || []).slice(0, 8).map(c => `<tr><td>${FLAG(c.country)} ${esc(c.country)}</td><td class="r num">${num(c.users)}</td><td class="r num">${num(c.paying)}</td><td class="r num">${c.users ? Math.round(c.paying / c.users * 100) : 0}%</td><td class="r num">${num(c.active_7d)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted pad">아직 없음</td></tr>'}
      </tbody></table></div>
      ${sectionHead('인사이트')}
      <section class="insights">
        <div class="box chartbox">
          <div class="row between"><div class="ctop"><span class="cicon mustard">${I.users}</span><div><b>가입 추이</b><small id="ctot"></small></div></div>
            <span id="cpill"></span></div>
          <div class="chart" id="chart"></div>
          <div class="ranges" role="tablist">${[[7, '7일'], [14, '14일'], [30, '30일']].map(([n, l]) => `<button role="tab" data-n="${n}" class="${n === 30 ? 'on' : ''}">${l}</button>`).join('')}</div>
        </div>
        <div class="box news">
          ${sectionHead('최근 관리 기록', '#/audit', '전체 보기')}
          ${recent.length ? `<ul>${recent.map(a => `<li><span class="ava ${a.action === 'unban' ? 'sage' : a.action === 'ban' ? 'mustard' : 'coral'}">${a.action === 'delete_user' ? I.trash : a.action === 'cancel_subscription' ? I.card : I.ban}</span>
            <div><b>${esc(ACTION[a.action] || a.action)}${a.target_email ? ` · ${esc(a.target_email)}` : ''}</b>
            <small>${I.clock}${ago(a.at)} · ${esc(a.admin_email || '')}</small></div></li>`).join('')}</ul>` : '<p class="muted">아직 조치한 기록이 없습니다.</p>'}
        </div>
      </section>
    </div>
    <aside class="dash-side">
      <a class="stack s1" href="#/subs?status=active"><span class="sicon">${I.check}</span><b>이용 중</b>${pill(num(st.active), 'flat')}</a>
      <a class="stack s2" href="#/subs?status=canceling"><span class="sicon">${I.clock}</span><b>해지 예정</b>${pill(num(s.canceling), 'flat')}</a>
      <a class="stack s3 coral" href="#/subs?status=past_due"><div class="row between"><span class="row gap"><span class="sicon">${I.alert}</span><b>결제 실패</b></span>${st.past_due ? pill('재시도 중', 'down') : ''}</div>
        <p class="cnum">${num(st.past_due)}<span class="dim">건</span></p></a>
      <div class="sage-panel">
        <div class="tabs2"><b>구독</b><span>요약</span></div>
        <div class="well">
          <p class="label">예상 월 매출</p>
          <p class="cnum">${big(mrr.toFixed(2), '$')}</p>
          <small>월간 ${num(p.monthly)} × $${P.monthly} + 연간 ${num(p.yearly)} × $${P.yearly} ÷ 12</small>
        </div>
        <div class="well soft">
          ${Object.keys(STATUS).map(k => `<a class="srow" href="#/subs?status=${k}"><span>${esc(STATUS[k])}</span><b>${num(st[k])}</b></a>`).join('')}
          <a class="srow" href="#/users?filter=banned"><span>이용 정지 회원</span><b>${num(s.banned)}</b></a>
          <a class="srow" href="#/users?filter=trial"><span>무료 체험 중</span><b>${num(s.in_trial)}</b></a>
          <a class="srow" href="#/users?filter=ended"><span>무료 체험 끝 · 미구독</span><b>${num(s.trial_ended)}</b></a>
        </div>
        <a class="btn blackpill wide" href="#/subs">구독 목록 보기</a>
      </div>
    </aside></div>`);

  document.querySelectorAll('.meter i').forEach(i => i.style.setProperty('--w', Math.max(2, Number(i.dataset.w)) + '%'));
  const draw = n => {
    const series = signups.slice(-n), t = sum(series), prev = sum(signups.slice(-2 * n, -n));
    lineChart(document.getElementById('chart'), series);
    document.getElementById('ctot').textContent = `최근 ${n}일 ${num(t)}명`;
    document.getElementById('cpill').innerHTML = n < 30 && prev ? pill(`${t >= prev ? '+' : ''}${Math.round((t - prev) / prev * 100)}% 직전 대비`, t >= prev ? 'up' : 'down') : pill(`${num(t)}명`, 'flat');
  };
  document.querySelectorAll('.ranges button').forEach(b => b.onclick = () => {
    document.querySelectorAll('.ranges button').forEach(x => x.classList.toggle('on', x === b)); draw(Number(b.dataset.n));
  });
  draw(30);
}

/* ---------- users ---------- */
const UFILTER = [['all', '전체'], ['trial', '체험 중'], ['ended', '체험 끝'], ['paying', '유료'], ['past_due', '결제 실패'], ['inactive', '11개월 미접속'], ['banned', '이용 정지'], ['admins', '관리자']];
async function viewUsers(q) {
  const filter = q.get('filter') || 'all', search = q.get('q') || '', pg = Number(q.get('page') || 0);
  loading('#/users');
  let r; try { r = await api('users', { q: search, filter, page: pg }); } catch (e) { return failed('#/users', e); }
  const pages = Math.max(1, Math.ceil(r.total / r.pageSize));
  shell('#/users', `${head(search ? `“${search}” 검색 결과` : '회원', big(num(r.total)) + '<span class="unit">명</span>')}
    <div class="ranges left">${UFILTER.map(([k, l]) => `<a href="${link('#/users', { filter: k, q: search })}" class="${k === filter ? 'on' : ''}">${l}</a>`).join('')}</div>
    <div class="box tablebox"><table><thead><tr><th>회원</th><th>나라</th><th>기기 · 처음 온 곳</th><th>가입</th><th>최근 접속</th><th class="r">기록</th><th>구독</th></tr></thead><tbody>
      ${r.rows.map(u => `<tr data-id="${esc(u.id)}" tabindex="0">
        <td><div class="who">${avatar(u.email)}<div><b>${esc(u.email)}</b>${u.admin_role ? ' <span class="badge admin">관리자</span>' : ''}${u.banned_until && new Date(u.banned_until) > new Date() ? ' <span class="badge banned">정지</span>' : ''}</div></div></td>
        <td>${FLAG(u.country)} <span class="muted xs">${esc(u.lang || '')}</span></td><td class="xs nowrap">${u.platform ? `${esc(PLATFORM[u.platform] || u.platform)} <span class="muted">${esc(KIND[u.device_kind] || '')}${u.installed ? ' · 앱' : ''}</span>` : '<span class="muted">—</span>'}<br><span class="muted">${esc(u.first_source ? lbl(SOURCE, u.first_source) : '')}</span></td><td>${day(u.created_at)}</td><td>${ago(u.last_seen_at)}</td><td class="r num">${num(u.entries)}</td>
        <td>${u.sub_status ? `${badge(u.sub_status)} <span class="muted">${esc(PLAN[u.sub_plan] || '')}</span>` : `<span class="muted">${esc(trialLeft(u.trial_ends_at))}</span>`}</td></tr>`).join('') || '<tr><td colspan="7" class="muted pad">해당하는 회원이 없습니다.</td></tr>'}
    </tbody></table></div>
    ${pager('#/users', { filter, q: search }, pg, pages)}`);
  document.querySelectorAll('tr[data-id]').forEach(tr => {
    const go = () => { location.hash = '#/users/' + tr.dataset.id; };
    tr.onclick = go; tr.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function link(base, params) { const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'all' && v !== '0')).toString(); return s ? `${base}?${s}` : base; }
function pager(base, params, pg, pages) {
  if (pages <= 1) return '';
  return `<div class="row center gap pager">
    ${pg > 0 ? `<a class="btn ghost sm" href="${link(base, { ...params, page: pg - 1 })}">이전</a>` : ''}
    <span class="muted">${pg + 1} / ${pages}</span>
    ${pg + 1 < pages ? `<a class="btn ghost sm" href="${link(base, { ...params, page: pg + 1 })}">다음</a>` : ''}</div>`;
}

async function viewUser(id) {
  loading('#/users');
  let u; try { u = await api('user', { id }); } catch (e) { return failed('#/users', e); }
  const banned = u.banned_until && new Date(u.banned_until) > new Date();
  const sub = (u.subscriptions || [])[0];
  const live = sub && ['active', 'trialing', 'past_due', 'paused'].includes(sub.status);
  shell('#/users', `<a href="#/users" class="back">${I.back}회원 목록</a>
    <header class="hero person">${avatar(u.email).replace('class="ava', 'class="ava xl')}
      <div><p class="label">${u.admin_role ? '관리자 계정' : '회원'}</p><h1 class="display sm">${esc(u.email)}</h1>
      <div class="row gap wrap">${banned ? pill('이용 정지', 'down') : pill(`가입 ${ago(u.created_at)}`, 'flat')}${u.email_confirmed_at ? '' : pill('이메일 미인증', 'down')}</div></div></header>
    <section class="cards">
      <div class="card violet"><div class="ctop"><span class="cicon">${I.note}</span><div><b>기록</b><small>휴지통 ${num(u.entries_trash)}</small></div></div><p class="cnum">${num(u.entries)}</p><small>최근 ${ago(u.last_entry_at)}</small></div>
      <div class="card mustard"><div class="ctop"><span class="cicon">${I.folder}</span><div><b>사진 · 폴더</b><small>${bytes(u.photo_bytes)}</small></div></div><p class="cnum">${num(u.photos)}<span class="dim"> · ${num(u.folders)}</span></p><small>초대한 친구 ${num(u.invited)}명</small></div>
      <div class="card ${live ? 'sage' : 'coral'}"><div class="ctop"><span class="cicon">${I.card}</span><div><b>구독</b><small>${sub ? esc(PLAN[sub.plan] || sub.plan || '') : '미구독'}</small></div></div><p class="cnum sm">${sub ? esc(STATUS[sub.status] || sub.status) : esc(trialLeft(u.trial_ends_at))}</p><small>${sub ? (sub.cancel_at ? `${day(sub.cancel_at)} 해지 예정` : `다음 ${day(sub.current_period_end)}`) : `체험 끝 ${day(u.trial_ends_at)}${u.bonus_days ? ` (보너스 ${u.bonus_days}일)` : ''}`}</small></div>
      <div class="card black"><div class="ctop"><span class="cicon">${I.clock}</span><div><b>최근 접속</b><small>${when(u.last_seen_at)}</small></div></div><p class="cnum sm">${ago(u.last_seen_at)}</p><small>첫 기록 ${day(u.first_entry_at)}</small></div>
    </section>
    <p class="muted xs">개인 기록이라 내용은 관리자에게도 보이지 않습니다.</p>
    <section class="grid2">
      <div class="box pad"><h2>계정</h2><dl>
        <dt>회원 ID</dt><dd class="mono">${esc(u.id)}</dd>
        <dt>가입</dt><dd>${when(u.created_at)}</dd>
        <dt>이메일 인증</dt><dd>${u.email_confirmed_at ? when(u.email_confirmed_at) : '<span class="warn-t">미인증</span>'}</dd>
        <dt>최근 접속</dt><dd>${when(u.last_seen_at)}</dd>
        <dt>나라 · 언어</dt><dd>${FLAG(u.country)} ${esc(u.country || '—')} · ${esc(u.lang || '—')} <span class="muted xs">${esc(u.timezone || '')}</span></dd>
        <dt>기기</dt><dd>${u.platform ? `${esc(PLATFORM[u.platform] || u.platform)} · ${esc(KIND[u.device_kind] || u.device_kind || '')} · ${esc(BROWSER[u.browser] || u.browser || '')} · ${u.installed ? '홈 화면 앱' : '브라우저'} <span class="muted xs">${day(u.device_at)} 확인</span>` : '<span class="muted">아직 모름</span>'}</dd>
        <dt>처음 온 곳</dt><dd>${u.first_source ? `${esc(lbl(SOURCE, u.first_source))}${u.first_medium ? ` · ${esc(lbl(MEDIUM, u.first_medium))}` : ''}${u.first_campaign ? ` · <span class="mono xs">${esc(u.first_campaign)}</span>` : ''} <span class="muted xs">${esc(lbl(LANDING, u.first_landing || 'app'))}</span>` : '<span class="muted">모름</span>'}</dd>
        <dt>무료 이용 끝</dt><dd>${when(u.trial_ends_at)}${u.pass_until && new Date(u.pass_until) > new Date() ? ' <span class="muted xs">이용권</span>' : ''}</dd>
        ${(u.vouchers || []).length ? `<dt>받은 이용권</dt><dd>${u.vouchers.map(v => `<span class="mono">${esc(fmtCode(v.code))}</span> <span class="muted xs">${day(v.at)} 넣음 · ${day(v.until)}까지</span>`).join('<br>')}</dd>` : ''}
      </dl></div>
      <div class="box pad"><h2>조치</h2>
        <div class="row gap wrap">
          ${u.admin_role || u.id === me.id ? '<span class="muted">관리자 계정은 여기서 정지·삭제할 수 없습니다.</span>' : `
            ${banned ? `<button class="btn primary" id="unban">${I.check}정지 해제</button>` : `<button class="btn" id="ban">${I.ban}이용 정지</button>`}
            ${me.role === 'owner' ? `<button class="btn" id="ext">${I.gift}체험 연장</button><a class="btn" href="${link('#/vouchers', { email: u.email })}">${I.ticket}이용권 코드</a><button class="btn danger" id="del">${I.trash}계정 삭제</button>` : ''}`}
        </div>
        <p class="muted xs">이용 정지: 새로 로그인할 수 없고, 이미 열린 앱도 로그인 갱신 시점(최대 1시간)에 끊깁니다. 기록은 그대로 남습니다.</p>
      </div>
    </section>
    <section class="box pad"><h2>구독 내역</h2>
      ${(u.subscriptions || []).length ? `<div class="tablebox flat"><table><thead><tr><th>상태</th><th>요금제</th><th>다음 결제/종료</th><th>해지 예정</th><th>Paddle ID</th><th></th></tr></thead><tbody>
        ${u.subscriptions.map(s => `<tr><td>${badge(s.status)}</td><td>${esc(PLAN[s.plan] || s.plan || '')}</td><td>${day(s.current_period_end)}</td><td>${s.cancel_at ? day(s.cancel_at) : '—'}</td>
          <td class="mono xs">${esc(s.subscription_id)}<br>${esc(s.customer_id || '')}</td>
          <td>${me.role === 'owner' && s.status !== 'canceled' && !s.cancel_at ? `<button class="btn ghost sm" data-cancel="${esc(s.subscription_id)}">해지</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">구독한 적 없음 (무료)</p>'}
      <p class="muted xs">환불·영수증·결제 수단은 Paddle 대시보드에서 처리합니다. Paddle에서 위 ID로 검색하세요.</p>
    </section>
    <section class="box pad"><h2>이 회원에 대한 관리 기록</h2>${auditList(u.audit || [])}</section>`);

  const reload = () => viewUser(id);
  const on = (sel, fn) => { const el = document.getElementById(sel); if (el) el.onclick = fn; };
  on('ban', async () => {
    const v = await confirmBox({ title: '이용 정지', body: `<b>${esc(u.email)}</b> 계정의 로그인을 막습니다. 기록은 지워지지 않고, 언제든 해제할 수 있습니다.`, ok: '정지', danger: true, fields: [{ name: 'reason', label: '사유 (관리 기록에 남음)', placeholder: '예: 스팸 가입' }] });
    if (!v) return;
    try { await api('ban', { id, reason: v.reason }); toast('이용을 정지했습니다.'); reload(); } catch (e) { toast(e.message, true); }
  });
  on('unban', async () => {
    if (!await confirmBox({ title: '정지 해제', body: `<b>${esc(u.email)}</b> 계정이 다시 로그인할 수 있게 됩니다.`, ok: '해제' })) return;
    try { await api('unban', { id }); toast('정지를 해제했습니다.'); reload(); } catch (e) { toast(e.message, true); }
  });
  on('del', async () => {
    const v = await confirmBox({
      title: '계정 삭제', danger: true, ok: '영구 삭제',
      body: `<b>${esc(u.email)}</b> 계정과 기록 ${num(u.entries)}개, 사진 ${num(u.photos)}장이 <b>영구히 삭제</b>됩니다. 되돌릴 수 없습니다.${live && !sub.cancel_at ? '<br><br>이용 중인 구독이 있어 먼저 해지해야 합니다.' : ''}`,
      fields: [{ name: 'confirm_email', label: '확인을 위해 이메일을 그대로 입력', placeholder: u.email, required: true }, { name: 'reason', label: '사유', placeholder: '예: 본인 요청 (메일 2026-10-07)' }]
    });
    if (!v) return;
    try { await api('delete_user', { id, ...v }); toast('계정을 삭제했습니다.'); location.hash = '#/users'; } catch (e) { toast(e.message, true); }
  });
  on('ext', async () => {
    const v = await confirmBox({ title: '체험 연장', body: `<b>${esc(u.email)}</b>의 무료 체험에 날짜를 더합니다. 지금 체험 끝: ${day(u.trial_ends_at)}`, ok: '연장', fields: [{ name: 'days', label: '며칠 (1~90)', placeholder: '14', required: true }, { name: 'reason', label: '사유', placeholder: '예: 오류 보상' }] });
    if (!v) return;
    try { await api('extend_trial', { id, days: Number(v.days), reason: v.reason }); toast('체험을 연장했습니다.'); reload(); } catch (e) { toast(e.message, true); }
  });
  document.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => cancelSub(b.dataset.cancel, u.email, reload));
}

async function cancelSub(sid, email, after) {
  if (!me.paddle) { toast(ERR['PADDLE_API_KEY not set'], true); return; }
  const v = await confirmBox({
    title: '구독 해지', ok: '해지', danger: true,
    body: `<b>${esc(email || sid)}</b>의 구독을 <b>이번 결제 기간이 끝날 때</b> 해지합니다. 이미 결제한 기간은 계속 쓸 수 있습니다. 환불이 필요하면 Paddle 대시보드에서 따로 처리하세요.`,
    fields: [{ name: 'reason', label: '사유', placeholder: '예: 본인 요청' }]
  });
  if (!v) return;
  try { await api('cancel_subscription', { subscription_id: sid, when: 'next_billing_period', reason: v.reason }); toast('해지를 요청했습니다. 몇 초 뒤 반영됩니다.'); setTimeout(after, 2500); }
  catch (e) { toast(e.message, true); }
}

/* ---------- subscriptions ---------- */
const SFILTER = [['all', '전체'], ['active', '이용 중'], ['canceling', '해지 예정'], ['past_due', '결제 실패'], ['paused', '일시정지'], ['canceled', '해지됨']];
async function viewSubs(q) {
  const status = q.get('status') || 'all', pg = Number(q.get('page') || 0);
  loading('#/subs');
  let r; try { r = await api('subscriptions', { status, page: pg }); } catch (e) { return failed('#/subs', e); }
  const pages = Math.max(1, Math.ceil(r.total / r.pageSize));
  shell('#/subs', `${head('구독·결제 · ' + (SFILTER.find(f => f[0] === status) || SFILTER[0])[1], big(num(r.total)) + '<span class="unit">건</span>')}
    <div class="ranges left">${SFILTER.map(([k, l]) => `<a href="${link('#/subs', { status: k })}" class="${k === status ? 'on' : ''}">${l}</a>`).join('')}</div>
    <div class="box tablebox"><table><thead><tr><th>회원</th><th>상태</th><th>요금제</th><th>다음 결제/종료</th><th>해지 예정</th><th>최근 변경</th></tr></thead><tbody>
      ${r.rows.map(s => `<tr ${s.user_id ? `data-id="${esc(s.user_id)}" tabindex="0"` : ''}>
        <td><div class="who">${avatar(s.email || '?')}<div>${s.email ? `<b>${esc(s.email)}</b>` : '<span class="muted">연결 안 됨</span>'}<br><span class="mono xs muted">${esc(s.subscription_id)}</span></div></div></td>
        <td>${badge(s.status)}</td><td>${esc(PLAN[s.plan] || s.plan || '')} <span class="muted xs">${s.amount != null ? esc(s.amount + ' ') : ''}${esc(s.currency || '')} ${s.country ? FLAG(s.country) : ''}</span></td>
        <td>${day(s.current_period_end)}</td><td>${s.cancel_at ? day(s.cancel_at) : '—'}</td><td>${ago(s.updated_at)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted pad">해당하는 구독이 없습니다.</td></tr>'}
    </tbody></table></div>
    ${pager('#/subs', { status }, pg, pages)}
    <p class="muted xs">여기 목록은 Paddle 웹훅이 기록한 것입니다. 금액·환불·세금·정산은 Paddle 대시보드가 기준입니다.</p>`);
  document.querySelectorAll('tr[data-id]').forEach(tr => {
    const go = () => { location.hash = '#/users/' + tr.dataset.id; };
    tr.onclick = go; tr.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}

/* ---------- audit ---------- */
function auditList(rows) {
  if (!rows.length) return '<p class="muted">기록 없음</p>';
  return `<ul class="audit">${rows.map(a => `<li><span class="ava ${a.action === 'unban' ? 'sage' : a.action === 'ban' ? 'mustard' : 'coral'}">${a.action === 'delete_user' ? I.trash : a.action === 'cancel_subscription' ? I.card : I.ban}</span>
    <div><b>${esc(ACTION[a.action] || a.action)}</b>${a.target_email ? ` · ${esc(a.target_email)}` : ''}
    <small>${when(a.at)} · ${esc(a.by || a.admin_email || '')}</small>
    ${a.detail?.reason ? `<small>사유: ${esc(a.detail.reason)}</small>` : ''}</div></li>`).join('')}</ul>`;
}
async function viewAudit(q) {
  const pg = Number(q.get('page') || 0);
  loading('#/audit');
  let r; try { r = await api('audit', { page: pg }); } catch (e) { return failed('#/audit', e); }
  shell('#/audit', `${head('관리 기록', '누가, 언제, 왜', '<p class="muted">정지·삭제·해지는 모두 여기에 남습니다.</p>')}
    <section class="box pad">${auditList(r.rows)}</section>
    <div class="row center gap pager">${pg > 0 ? `<a class="btn ghost sm" href="${link('#/audit', { page: pg - 1 })}">이전</a>` : ''}
      ${r.rows.length === r.pageSize ? `<a class="btn ghost sm" href="${link('#/audit', { page: pg + 1 })}">다음</a>` : ''}</div>`);
}

/* ---------- 운영: 무료 한도 사용량 · 정리 예정 · 언어 ---------- */
async function viewOps() {
  loading('#/ops');
  let u, s, pu; try { [u, s, pu] = await Promise.all([api('usage'), api('stats'), api('push').catch(() => null)]); } catch (e) { return failed('#/ops', e); }
  const r = s.retention || {};
  shell('#/ops', `${head('운영', '무료 한도와 정리', '<p class="muted">70%가 넘으면 빨갛게 표시돼요. 업그레이드 비용은 대표가 정합니다.</p>')}
    <section class="gauges">${u.map(g => `<div class="box pad gauge${g.warn ? ' warn' : ''}"><div class="row between"><b>${esc(g.label)}</b>${g.warn ? pill('70% 넘음', 'down') : pill(g.pct + '%', 'flat')}</div>
      <div class="meter big"><i style="--w:${Math.min(100, Math.max(1, g.pct))}%"></i></div>
      <p class="muted">${g.unit === 'bytes' ? `${bytes(g.used)} / ${bytes(g.limit)}` : `${num(g.used)} / ${num(g.limit)}`}</p></div>`).join('')}</section>
    <section class="grid2">
      <div class="box pad"><h2>1년 미접속 정리 (구독자 제외)</h2><dl>
        <dt>30일 전 안내 대상</dt><dd>${num(r.notice_30d)}명</dd><dt>7일 전 안내 대상</dt><dd>${num(r.notice_7d)}명</dd><dt>정리 대상 (1년 지남)</dt><dd>${num(r.due)}명</dd></dl>
        <p class="muted xs">안내 메일은 메일 서비스를 연결한 뒤 보냅니다. 실제 삭제는 대표 확인 후에만 합니다.</p>
        <a class="btn ghost sm" href="#/users?filter=inactive">대상 회원 보기</a></div>
      <div class="box pad"><h2>언어</h2><dl>${Object.entries(s.langs || {}).sort((a, b) => b[1] - a[1]).map(([l, n]) => `<dt>${esc(l)}</dt><dd>${num(n)}명</dd>`).join('')}</dl>
        ${me.role === 'owner' ? `<button class="btn ghost sm" id="daily" style="margin-top:14px">${I.refresh}매일 운영 지금 실행 (체험 안내 알림)</button>` : ''}
        <p class="muted xs">체험 7일·3일 전 안내는 매시간 자동으로 만들어요. 버튼은 바로 확인하고 싶을 때만 눌러요.</p></div>
    </section>
    ${pu ? pushBox(pu) : ''}`);
  const d = document.getElementById('daily');
  if (d) d.onclick = async () => { try { const x = await api('ops_daily'); toast(`체험 안내: 7일 전 ${x.trial_7d}건 · 3일 전 ${x.trial_3d}건`); } catch (e) { toast(e.message, true); } };
}

/* 알림(푸시): 켠 기기 · 오늘 보낸 수 · 최근 14일 */
function pushBox(p) {
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return (p.series_14d || []).find(x => String(x.day).slice(0, 10) === d) || { day: d, sent: 0, failed: 0, gone: 0 }; });
  const max = Math.max(1, ...days.map(d => d.sent + d.failed));
  const t = p.today || {};
  return `${sectionHead('알림 (앱을 닫아도 오는 알림)')}
    <section class="grid2">
      <div class="box pad"><h2>지금</h2><dl>
        <dt>알림을 켠 기기</dt><dd>${num(p.devices)}대 <span class="muted xs">(${num(p.users)}명)</span></dd>
        <dt>7일 안에 받은 기기</dt><dd>${num(p.ok_7d)}대</dd>
        <dt>오늘 보냄</dt><dd>${num(t.sent)}건</dd>
        <dt>오늘 실패</dt><dd>${t.failed ? `<span class="warn-t">${num(t.failed)}건</span>` : '0건'}</dd>
        <dt>오늘 정리된 기기</dt><dd>${num(t.gone)}대 <span class="muted xs">앱을 지웠거나 알림을 끈 기기</span></dd>
        <dt>언어</dt><dd>${Object.entries(p.langs || {}).map(([l, n]) => `${esc(l)} ${num(n)}`).join(' · ') || '—'}</dd></dl></div>
      <div class="box pad"><h2>최근 14일 보낸 알림</h2>
        <div class="bars" role="img" aria-label="최근 14일 보낸 알림">${days.map(d => `<span title="${esc(d.day.slice(5))} · 보냄 ${d.sent} · 실패 ${d.failed}"><i style="--h:${Math.round(d.sent / max * 100)}%"></i>${d.failed ? `<i class="bad" style="--h:${Math.max(4, Math.round(d.failed / max * 100))}%"></i>` : ''}</span>`).join('')}</div>
        <p class="muted xs">실패가 계속 늘면 알려 주세요. 보통은 0에 가까워요.</p></div>
    </section>`;
}

/* ---------- 이용 현황: 어떤 기능을 쓰는지 (숫자만) ---------- */
const TYPE = { note: '메모', todo: '할 일', event: '일정', idea: '아이디어', item: '물건 둔 곳', personal: '개인 기록', scrap: '스크랩' };
const MODE = { story: '감성형 (이야기 홈)', tidy: '정리형 (실용 모드)' };
const FONT = { base: '기본', serif: '명조', hand: '손글씨' };
const SIZE = { s: '작게', m: '보통', l: '크게' };
function barList(obj, labels = {}) {
  const rows = Object.entries(obj || {}).sort((a, b) => b[1] - a[1]), total = rows.reduce((a, [, n]) => a + Number(n), 0) || 1;
  if (!rows.length) return '<p class="muted">아직 없음</p>';
  return `<ul class="blist">${rows.map(([k, n]) => { const pct = Math.round(n / total * 100); return `<li><div class="row between"><span>${esc(labels[k] || k)}</span><b>${num(n)} <span class="muted xs">${pct}%</span></b></div><div class="meter thin"><i style="--w:${Math.max(2, pct)}%"></i></div></li>`; }).join('')}</ul>`;
}
/* 회원 구성: 나라 · 언어 · 기기 · 처음 온 곳 (합계만) */
const LANGN = { ko: '한국어', en: 'English', ja: '日本語', es: 'Español', fr: 'Français' };
const UNKNOWN = '아직 모름';
const PLATFORM = { ios: 'iPhone·iPad', android: 'Android', mac: 'Mac', windows: 'Windows', linux: 'Linux', chromeos: 'ChromeOS', other: '기타' };
const KIND = { phone: '휴대폰', tablet: '태블릿', desktop: '컴퓨터' };
const BROWSER = { safari: 'Safari', chrome: 'Chrome', edge: 'Edge', firefox: 'Firefox', samsung: '삼성 인터넷', opera: 'Opera', inapp: '앱 안 브라우저 (카톡·인스타 등)', other: '기타' };
const INSTALLED = { yes: '홈 화면 앱으로', no: '브라우저로' };
const SOURCE = { direct: '직접 (주소·북마크)', invite: '친구 초대', '—': '모름 (기능 생기기 전 가입)' };
const MEDIUM = { organic: '검색', social: 'SNS', referral: '다른 사이트 링크', cpc: '검색 광고' };
const LANDING = { app: '앱으로 바로', '/en': '소개 · English', '/ko': '소개 · 한국어', '/ja': '소개 · 日本語', '/es': '소개 · Español', '/fr': '소개 · Français' };
const APERIOD = [['30', '최근 30일 가입'], ['90', '최근 90일 가입'], ['all', '전체']];
const lbl = (map, k) => k === '—' ? (map['—'] || UNKNOWN) : (map[k] || k);
const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
/* 그룹 표: 회원 · 유료 · 체험 중 · 전환 · 7일 접속 */
function groupTable(rows, head, name, limit = 15) {
  rows = (rows || []).slice(0, limit);
  return `<div class="box tablebox"><table><thead><tr><th>${esc(head)}</th><th class="r">회원</th><th class="r">유료</th><th class="r">체험 중</th><th class="r">전환</th><th class="r">7일 접속</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${name(r.k)}</td><td class="r num">${num(r.users)}</td><td class="r num">${num(r.paying)}</td><td class="r num">${num(r.trial)}</td><td class="r num">${esc(r.conv ?? 0)}%</td><td class="r num">${num(r.active_7d)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted pad">아직 없음</td></tr>'}
  </tbody></table></div>`;
}
const toObj = rows => Object.fromEntries((rows || []).map(r => [r.k, r.users]));
const relabel = (rows, map) => Object.fromEntries((rows || []).map(r => [lbl(map, r.k), r.users]));
/* 주별 가입 × 처음 온 곳 (많은 5곳 + 그 밖) */
function weeklyTable(weekly) {
  const tot = {}; (weekly || []).forEach(w => { tot[w.source] = (tot[w.source] || 0) + w.n; });
  const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k), other = Object.keys(tot).length > top.length;
  const weeks = [...new Set((weekly || []).map(w => String(w.week).slice(0, 10)))].sort().reverse();
  if (!weeks.length) return '<div class="box pad"><p class="muted">아직 없음</p></div>';
  const cell = (wk, f) => (weekly || []).filter(w => String(w.week).slice(0, 10) === wk && f(w.source)).reduce((a, w) => a + w.n, 0);
  const max = Math.max(1, ...weeks.map(wk => cell(wk, () => true)));
  return `<div class="box tablebox"><table><thead><tr><th>주 (월요일 시작)</th>${top.map(k => `<th class="r">${esc(lbl(SOURCE, k))}</th>`).join('')}${other ? '<th class="r">그 밖</th>' : ''}<th class="r">합계</th><th></th></tr></thead><tbody>
    ${weeks.map(wk => { const all = cell(wk, () => true), d = new Date(wk + 'T00:00:00'); return `<tr><td class="nowrap">${d.getMonth() + 1}월 ${d.getDate()}일</td>${top.map(k => `<td class="r num">${num(cell(wk, s => s === k))}</td>`).join('')}${other ? `<td class="r num">${num(cell(wk, s => !top.includes(s)))}</td>` : ''}<td class="r num"><b>${num(all)}</b></td><td style="min-width:90px"><div class="meter thin"><i style="--w:${Math.max(2, Math.round(all / max * 100))}%"></i></div></td></tr>`; }).join('')}
  </tbody></table></div>`;
}
/* 나라 × 운영체제 */
function crossTable(cross) {
  const plats = [...new Set((cross || []).map(c => c.platform))].sort((a, b) => (a === '—') - (b === '—') || a.localeCompare(b));
  const ctry = [...new Set((cross || []).map(c => c.country))];
  const n = (c, p) => (cross || []).find(x => x.country === c && x.platform === p)?.n || 0;
  ctry.sort((a, b) => plats.reduce((t, p) => t + n(b, p), 0) - plats.reduce((t, p) => t + n(a, p), 0));
  if (!ctry.length) return '<div class="box pad"><p class="muted">아직 없음</p></div>';
  return `<div class="box tablebox"><table class="cross"><thead><tr><th>나라</th>${plats.map(p => `<th class="r">${esc(lbl(PLATFORM, p))}</th>`).join('')}<th class="r">합계</th></tr></thead><tbody>
    ${ctry.map(c => `<tr><td>${FLAG(c)} ${esc(c)}</td>${plats.map(p => `<td class="r num${n(c, p) ? '' : ' muted'}">${num(n(c, p))}</td>`).join('')}<td class="r num"><b>${num(plats.reduce((t, p) => t + n(c, p), 0))}</b></td></tr>`).join('')}
  </tbody></table></div>`;
}
async function viewUsage(q = new URLSearchParams()) {
  const period = ['30', '90'].includes(q.get('days')) ? q.get('days') : 'all';
  loading('#/usage');
  let f, au; try { [f, au] = await Promise.all([api('features'), api('audience', period === 'all' ? {} : { days: Number(period) })]); } catch (e) { return failed('#/usage', e); }
  const G = au.groups || {}, T = au.total || {};
  shell('#/usage', `${head('이용 현황', '어떻게 쓰고 있나요', '<p class="muted">개수만 봐요. 기록 내용은 관리자에게도 보이지 않아요.</p>')}
    <section class="cards">
      <div class="card violet"><div class="ctop"><span class="cicon">${I.note}</span><div><b>7일 안에 쓴 사람</b><small>새 기록을 남긴 회원</small></div></div><p class="cnum">${num(f.writers_7d)}</p></div>
      <div class="card mustard"><div class="ctop"><span class="cicon">${I.chart}</span><div><b>한 사람 평균</b><small>30일 동안 쓴 기록 (지운 것 포함)</small></div></div><p class="cnum">${esc(f.avg_per_writer_30d ?? 0)}</p></div>
      <div class="card coral"><div class="ctop"><span class="cicon">${I.folder}</span><div><b>폴더를 쓰는 사람</b><small>폴더를 하나 이상 만든 회원</small></div></div><p class="cnum">${num(f.with_folders)}</p></div>
      <div class="card black"><div class="ctop"><span class="cicon">${I.bell}</span><div><b>알림을 켠 사람</b><small>앱을 닫아도 오는 알림</small></div></div><p class="cnum">${num(f.push_users)}</p></div>
    </section>
    <section class="grid2">
      <div class="box pad"><h2>홈 화면</h2>${barList(f.modes, MODE)}</div>
      <div class="box pad"><h2>기록 종류 · 전체</h2>${barList(f.types, TYPE)}</div>
      <div class="box pad"><h2>기록 종류 · 최근 30일</h2>${barList(f.types_30d, TYPE)}</div>
      <div class="box pad"><h2>글꼴 (기록마다)</h2>${barList(f.fonts, FONT)}</div>
      <div class="box pad"><h2>글자 크기</h2>${barList(f.text_size, SIZE)}</div>
    </section>
    <div id="aud" class="stack-v">${sectionHead('회원 구성 · 나라 · 언어 · 기기 · 유입 경로')}
    <div class="ranges left">${APERIOD.map(([k, l]) => `<a href="${link('#/usage', { days: k })}" class="${k === period ? 'on' : ''}">${l}</a>`).join('')}</div>
    <section class="cards">
      <div class="card violet"><div class="ctop"><span class="cicon">${I.users}</span><div><b>회원</b><small>${period === 'all' ? '전체' : `최근 ${period}일 가입`}</small></div></div><p class="cnum">${num(T.users)}</p><small>7일 접속 ${num(T.active_7d)}명</small></div>
      <div class="card mustard"><div class="ctop"><span class="cicon">${I.card}</span><div><b>유료 전환</b><small>유료 ${num(T.paying)} · 체험 중 ${num(T.trial)}</small></div></div><p class="cnum">${esc(pct(T.paying, T.users))}<span class="dim">%</span></p></div>
      <div class="card coral"><div class="ctop"><span class="cicon">${I.globe}</span><div><b>유입 경로를 아는 회원</b><small>이 기능이 생긴 뒤 가입한 회원부터</small></div></div><p class="cnum">${num(T.known_source)}</p><small>${esc(pct(T.known_source, T.users))}%</small></div>
      <div class="card black"><div class="ctop"><span class="cicon">${I.gauge}</span><div><b>기기를 아는 회원</b><small>앱을 열면 하루 한 번 갱신</small></div></div><p class="cnum">${num(T.known_device)}</p><small>${esc(pct(T.known_device, T.users))}%</small></div>
    </section>
    ${sectionHead('나라별')}
    ${groupTable(G.country, '나라', k => `${FLAG(k)} ${esc(k)}`, 30)}
    ${sectionHead('언어별')}
    ${groupTable(G.lang, '언어', k => `${esc(LANGN[k] || (k === '—' ? UNKNOWN : k))} <span class="muted xs">${esc(k === '—' ? '' : k)}</span>`)}
    ${sectionHead('기기')}
    <section class="grid2">
      <div class="box pad"><h2>운영체제</h2>${barList(relabel(G.platform, PLATFORM))}</div>
      <div class="box pad"><h2>휴대폰 · 태블릿 · 컴퓨터</h2>${barList(relabel(G.device_kind, KIND))}</div>
      <div class="box pad"><h2>브라우저</h2>${barList(relabel(G.browser, BROWSER))}</div>
      <div class="box pad"><h2>홈 화면에 설치</h2>${barList(relabel(G.installed, INSTALLED))}</div>
    </section>
    ${sectionHead('처음 온 곳 (유입 경로)')}
    ${groupTable(G.source, '처음 온 곳', k => esc(lbl(SOURCE, k)), 20)}
    <section class="grid2">
      <div>${groupTable(G.medium, '종류 (utm_medium)', k => esc(lbl(MEDIUM, k)), 10)}</div>
      <div>${groupTable(G.landing, '처음 연 페이지', k => esc(lbl(LANDING, k)), 10)}</div>
    </section>
    ${groupTable(G.campaign, '캠페인 (utm_campaign)', k => esc(lbl({}, k)), 15)}
    ${sectionHead('주별 가입 · 처음 온 곳 (최근 26주)')}
    ${weeklyTable(au.weekly)}
    ${sectionHead('나라 × 운영체제')}
    ${crossTable(au.cross)}
    <p class="muted xs">처음 온 곳은 첫 방문 때 한 번만 적혀요(utm 표시 또는 거쳐 온 사이트). 소개 페이지 링크에 ?utm_source=instagram&amp;utm_campaign=fall 처럼 붙이면 여기서 나뉘어 보여요. IP나 기기 고유값은 저장하지 않아요.</p></div>`);
}

/* ---------- 이야기 문장: 앱을 다시 배포하지 않고 계절·명절 문장 더하기 ---------- */
const PLANG = [['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['es', 'Español'], ['fr', 'Français']];
const PSLOT = { greet: '인사 (첫 문장)', air: '오늘의 공기 (인사 뒤)', close: '맺음 (마지막 문장)', lit: '문학 한 구절 (저작권 끝난 글)', word: '힘이 되는 한 마디 (명언)' };
const PCOND = {
  tod: ['시간대', { morning: '아침 5–11시', day: '낮 11–17시', evening: '저녁 17–21시', night: '밤 21–5시' }],
  season: ['계절', { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }],
  wx: ['날씨', { sun: '맑음', suncloud: '구름 조금', cloud: '흐림', fog: '안개', rain: '비', snow: '눈', thunder: '천둥' }],
  dow: ['요일', { 0: '일', 1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토' }]
};
const condText = c => Object.entries(c || {}).map(([k, v]) => k === 'between' ? `${v[0]} ~ ${v[1]}` : k === 'light' ? '해가 떠 있을 때' : k === 'a' ? `작가 ${v}` : k === 'o' ? `원문 ${v}` : k === 'id' ? `앱 안 줄 #${v} 고침` : k === 'by' ? `${v}` : k === 'src' ? `「${v}」` : k === 'say' ? '들려주는 말 있음' : k === 'cold' ? '추운 날 (5° 이하)' : k === 'hot' ? '더운 날 (28° 이상)' : PCOND[k] ? `${PCOND[k][0]} ${PCOND[k][1][v] ?? v}` : `${k} ${v}`).join(' · ') || '언제나';
/* 주간 묶음: Claude가 만든 JSON 파일(줄 목록)을 한 번에 올려요. 하루 N개씩 나눠 열 수 있어요 (docs/content-packs.md) */
const nextMonday = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return d.toISOString().slice(0, 10); };
const plusDays = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
function checkRow(x, i) {
  const why = [];
  if (!PSLOT[x.slot]) why.push('자리');
  if (!String(x.text || '').trim()) why.push('문장 없음'); else if (x.text.length > 300) why.push('300자 넘음');
  if (x.slot === 'lit' && (x.text.match(/\*\*/g) || []).length !== 2) why.push('** 한 쌍 필요');
  if (x.slot === 'word' && !x.cond?.by) why.push('누가(by) 없음');
  return why.length ? `${i + 1}번 줄: ${why.join(', ')}` : '';
}
function batchBox(batches) {
  const own = me.role === 'owner';
  return `<section class="box pad"><h2>주간 묶음</h2>
    <p class="muted">구절·문장을 한 주 치씩 묶어 올려요. 세계 공통이나 한 나라만 고를 수 있고, 하루에 몇 개씩 열지도 정해요. 올리기 전에 나라마다 한 번씩 읽어 봐요.</p>
    ${own ? `<form id="bf" class="nform">
      <div class="grid3">
        <label>묶음 이름<input name="batch" required maxlength="60" placeholder="예: 2026-W45 en 공통"></label>
        <label>언어<select name="lang">${PLANG.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label>나라 (비우면 세계 공통)<input name="country" pattern="[A-Za-z]{2}" placeholder="예: JP"></label>
        <label>여는 날 (시작)<input name="start" type="date" value="${nextMonday()}" required></label>
        <label>하루에 몇 개씩 (0 = 한 번에)<input name="per" type="number" min="0" max="50" value="5"></label>
        <label>파일 (JSON)<input name="file" type="file" accept=".json,application/json"></label>
      </div>
      <label>또는 붙여 넣기<textarea name="json" rows="3" placeholder='[{"slot":"word","text":"…","cond":{"by":"…","src":"…","say":"…"}}, {"slot":"lit","text":"…**…**…","cond":{"a":"…"}}]'></textarea></label>
      <div id="bprev" class="muted xs"></div>
      <div class="row end gap"><button type="button" class="btn ghost" id="bcheck">미리 보기</button><button class="btn primary" id="bsend" disabled>올리기</button></div>
    </form>` : ''}
    <table class="mt"><thead><tr><th>묶음</th><th>언어 · 나라</th><th>여는 날</th><th class="r">줄</th><th></th></tr></thead><tbody>
      ${batches.map(b => `<tr class="${b.on ? '' : 'off'}"><td><a href="${link('#/phrases', { batch: b.batch })}">${esc(b.batch)}</a></td><td>${esc(b.lang)} · ${b.country ? esc(b.country) : '공통'}</td><td class="muted">${b.from ? esc(b.from) + (b.to && b.to !== b.from ? ' ~ ' + esc(b.to) : '') : '바로'}</td><td class="r num">${num(b.n)}${b.on < b.n ? ` <span class="muted xs">(켜짐 ${num(b.on)})</span>` : ''}</td>
        <td class="r nowrap">${own ? `<button class="btn ghost sm" data-bon="${esc(b.batch)}" data-on="${b.on ? 0 : 1}">${b.on ? '끄기' : '켜기'}</button><button class="btn ghost sm" data-bdel="${esc(b.batch)}">지우기</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="muted pad">아직 올린 묶음이 없어요.</td></tr>'}
    </tbody></table></section>`;
}
function batchWire(again) {
  const f = document.getElementById('bf'); let ready = null;
  if (f) {
    const prev = document.getElementById('bprev'), send = document.getElementById('bsend');
    const build = async () => {
      const v = Object.fromEntries(new FormData(f)); let raw = v.json.trim();
      if (v.file?.size) raw = await v.file.text();
      let list; try { list = JSON.parse(raw || '[]'); if (!Array.isArray(list)) list = list.rows; } catch { throw new Error('JSON 모양이 맞지 않아요.'); }
      if (!Array.isArray(list) || !list.length) throw new Error('올릴 줄이 없어요.');
      if (list.length > 300) throw new Error('한 번에 300줄까지 올릴 수 있어요.');
      const bad = list.map(checkRow).filter(Boolean); if (bad.length) throw new Error(bad.slice(0, 5).join(' / '));
      const per = Number(v.per) || 0, cc = v.country.trim().toUpperCase() || null;
      const rows = list.map((x, i) => ({ lang: x.lang || v.lang, slot: x.slot, text: x.text.trim(), weight: x.weight || 3, cond: x.cond || {}, country: x.country ?? cc, starts_on: x.starts_on || plusDays(v.start, per ? Math.floor(i / per) : 0), active: true }));
      return { batch: v.batch.trim(), rows };
    };
    const show = b => { const by = {}; b.rows.forEach(x => by[x.slot] = (by[x.slot] || 0) + 1);
      prev.innerHTML = `${num(b.rows.length)}줄 · ${Object.entries(by).map(([k, n]) => `${esc(PSLOT[k] || k)} ${n}`).join(', ')} · ${esc(b.rows[0].starts_on)} ~ ${esc(b.rows[b.rows.length - 1].starts_on)} · ${b.rows[0].country ? esc(b.rows[0].country) + '만' : '세계 공통'}<ol class="bl">${b.rows.slice(0, 8).map(x => `<li>${esc(x.starts_on)} · ${esc(x.text.slice(0, 90))}</li>`).join('')}${b.rows.length > 8 ? '<li>…</li>' : ''}</ol>`; };
    document.getElementById('bcheck').onclick = async () => { try { ready = await build(); show(ready); send.disabled = false; } catch (e) { ready = null; send.disabled = true; prev.textContent = e.message; } };
    f.oninput = () => { ready = null; send.disabled = true; };
    f.onsubmit = async e => { e.preventDefault(); if (!ready) return;
      try { const r = await api('phrase_batch', ready); toast(`${r.n}줄 올렸어요.`); again(); } catch (er) { toast(er.message, true); } };
  }
  document.querySelectorAll('[data-bon]').forEach(b => b.onclick = async () => { try { await api('phrase_batch_set', { batch: b.dataset.bon, active: b.dataset.on === '1' }); again(); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll('[data-bdel]').forEach(b => b.onclick = async () => { if (!await confirmBox({ title: '묶음 지우기', body: `「${b.dataset.bdel}」 묶음의 줄이 모두 앱에서 사라져요. 잠깐 멈추려면 끄기를 쓰세요.`, ok: '지우기', danger: true })) return; try { await api('phrase_batch_set', { batch: b.dataset.bdel, remove: true }); again(); } catch (e) { toast(e.message, true); } });
}
async function viewPhrases(q) {
  const lang = q.get('lang') || 'all', editId = Number(q.get('edit') || 0);
  loading('#/phrases');
  let r; try { r = await api('phrases', { ...(lang === 'all' ? {} : { lang }), ...(q.get('batch') ? { batch: q.get('batch') } : {}) }); } catch (e) { return failed('#/phrases', e); }
  const ed = r.rows.find(x => x.id === editId) || null, c = ed?.cond || {};
  const sel = (name, opts, v, empty = '상관없음') => `<select name="${name}"><option value="">${empty}</option>${Object.entries(opts).map(([k, l]) => `<option value="${esc(k)}"${String(v ?? '') === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  shell('#/phrases', `${head('이야기 문장', big(num(r.rows.length)) + '<span class="unit">개</span>', '<p class="muted">홈 이야기에 섞여 나오는 문장이에요. 앱을 다시 올리지 않아도 하루 안에 반영돼요.</p>')}
    <div class="ranges left">${[['all', '전체'], ...PLANG].map(([k, l]) => `<a href="${link('#/phrases', { lang: k })}" class="${k === lang ? 'on' : ''}">${l}</a>`).join('')}</div>
    ${batchBox(r.batches || [])}
    ${me.role === 'owner' ? `<form id="pf" class="box pad nform"><h2>${ed ? '문장 고치기' : '새 문장'}</h2>
      <div class="grid3">
        <label>언어<select name="lang">${PLANG.map(([k, l]) => `<option value="${k}"${(ed?.lang || (lang !== 'all' ? lang : 'ko')) === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>자리<select name="slot">${Object.entries(PSLOT).map(([k, l]) => `<option value="${k}"${(ed?.slot || 'air') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>자주 나오게 (1~10)<input name="weight" type="number" min="1" max="10" value="${esc(ed?.weight ?? 3)}"></label>
      </div>
      <label>문장<textarea name="text" maxlength="300" rows="2" required placeholder="예: 추석 연휴예요. 맛있는 것 많이 먹어요.">${esc(ed?.text || '')}</textarea></label>
      <p class="muted xs">인사 문장에 {name}을 넣으면 회원 이름으로 바뀌어요. 예: 메리 크리스마스, {name} 님.</p>
      <h3 class="label">언제 나올까요 (비워 두면 언제나)</h3>
      <div class="grid3">
        <label>날짜 시작<input name="from" placeholder="2026-09-24 또는 12-24" value="${esc(c.between?.[0] || '')}"></label>
        <label>날짜 끝<input name="to" placeholder="2026-09-27 또는 12-25" value="${esc(c.between?.[1] || '')}"></label>
        ${Object.entries(PCOND).map(([k, [l, opts]]) => `<label>${l}${sel(k, opts, c[k])}</label>`).join('')}
        <label>기온${sel('temp', { cold: '추운 날 (5° 이하)', hot: '더운 날 (28° 이상)' }, c.cold ? 'cold' : c.hot ? 'hot' : '')}</label>
      </div>
      <p class="muted xs">명절처럼 해마다 날짜가 바뀌면 연도까지 적어요 (2026-09-24). 크리스마스처럼 같은 날이면 월-일만 적어요 (12-24).</p>
      <h3 class="label">문학 한 구절일 때만 (날짜·요일·기온 조건은 쓰지 않아요)</h3>
      <div class="grid3">
        <label>작가 (영문 소문자, 예: basho)<input name="a" pattern="[a-z0-9_]{1,40}" value="${esc(c.a || '')}"></label>
        <label>원문 언어 (ko·ja·en·es·fr… 또는 world)<input name="o" pattern="[a-z]{2,3}|world" value="${esc(c.o || '')}"></label>
        <label>앱 안 줄 번호 (그 줄을 고칠 때만)<input name="lid" type="number" min="0" value="${esc(c.id ?? '')}"></label>
        <label>햇빛이 나오는 줄${sel('light', { 1: '해가 떠 있을 때만' }, c.light ? 1 : '')}</label>
      </div>
      <p class="muted xs">**굵게** 할 부분을 별표 두 개로 감싸요. 작가 이름은 같은 작가가 며칠 내리 나오지 않게 하는 데 써요. docs/content-packs.md 참고.</p>
      <h3 class="label">힘이 되는 한 마디일 때만 (문장 칸 = 명언 원문)</h3>
      <div class="grid3">
        <label>누가 (보이는 이름)<input name="by" maxlength="60" value="${esc(c.by || '')}"></label>
        <label>출처 (책·편지 이름)<input name="src" maxlength="80" value="${esc(c.src || '')}"></label>
        <label>앱 안 명언 번호 (고칠 때만, 예: c3)<input name="wid" pattern="c[0-9]{1,4}" value="${esc(typeof c.id === 'string' ? c.id : '')}"></label>
      </div>
      <label>들려주는 말 (명언 앞에 오는 한 문장)<textarea name="say" maxlength="240" rows="2" placeholder="예: 앤은 실수투성이 하루를 보낸 저녁, 마릴라에게 이렇게 말했어요.">${esc(c.say || '')}</textarea></label>
      <h3 class="label">누구에게, 언제부터</h3>
      <div class="grid3">
        <label>나라 (비우면 세계 공통)<input name="country" pattern="[A-Za-z]{2}" placeholder="예: JP" value="${esc(ed?.country || '')}"></label>
        <label>여는 날 (비우면 바로)<input name="starts_on" type="date" value="${esc(ed?.starts_on || '')}"></label>
      </div>
      <div class="row end gap">${ed ? `<a class="btn ghost" href="${link('#/phrases', { lang })}">취소</a>` : ''}<button class="btn primary">${ed ? '저장' : '더하기'}</button></div></form>` : ''}
    <section class="box tablebox"><table><thead><tr><th>문장</th><th>언어 · 자리</th><th>언제</th><th class="r">빈도</th><th></th></tr></thead><tbody>
      ${r.rows.map(x => `<tr class="${x.active ? '' : 'off'}"><td>${esc(x.text)}</td><td>${esc(x.lang)} · ${esc({ greet: '인사', air: '오늘의 공기', close: '맺음', lit: '문학', word: '한 마디' }[x.slot] || x.slot)}<br><span class="muted xs">${x.country ? esc(x.country) : '공통'}${x.starts_on ? ' · ' + esc(x.starts_on) + '부터' : ''}</span></td><td class="muted">${esc(condText(x.cond))}</td><td class="r num">${num(x.weight)}</td>
        <td class="r nowrap">${me.role === 'owner' ? `<button class="btn ghost sm" data-act="${x.id}" data-on="${x.active ? 0 : 1}">${x.active ? '끄기' : '켜기'}</button>
          <a class="btn ghost sm" href="${link('#/phrases', { lang, edit: x.id })}">고치기</a><button class="btn ghost sm" data-pdel="${x.id}">지우기</button>` : (x.active ? '' : '<span class="muted xs">꺼짐</span>')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted pad">아직 더한 문장이 없어요. 앱 안의 기본 문장은 그대로 나와요.</td></tr>'}
    </tbody></table></section>`);
  const f = document.getElementById('pf');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)), cond = {};
    for (const k of Object.keys(PCOND)) if (v[k] !== '') cond[k] = k === 'dow' ? Number(v[k]) : v[k];
    if (v.temp) cond[v.temp] = true;
    if (v.from || v.to) cond.between = [v.from.trim(), (v.to || v.from).trim()];
    if (v.slot === 'lit') { if (v.a) cond.a = v.a.trim(); if (v.o) cond.o = v.o.trim(); if (v.lid !== '' && v.lid != null) cond.id = Number(v.lid); if (v.light) cond.light = true; }
    if (v.slot === 'word') { for (const k of ['tod', 'wx', 'dow', 'between', 'cold', 'hot']) delete cond[k]; for (const k of ['a', 'o', 'by', 'src', 'say']) if (v[k]?.trim()) cond[k] = v[k].trim(); if (v.wid) cond.id = v.wid.trim(); }
    try { await api('phrase_save', { id: ed?.id, lang: v.lang, slot: v.slot, text: v.text, weight: Number(v.weight), cond, country: v.country.trim() || null, starts_on: v.starts_on || null, batch: ed?.batch || null, active: ed ? ed.active : true }); toast(ed ? '고쳤어요.' : '더했어요.'); location.hash = link('#/phrases', { lang }); if (!ed) viewPhrases(q); }
    catch (er) { toast(er.message, true); }
  };
  batchWire(() => viewPhrases(q));
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => { try { await api('phrase_active', { id: Number(b.dataset.act), active: b.dataset.on === '1' }); viewPhrases(q); } catch (e) { toast(e.message, true); } });
  document.querySelectorAll('[data-pdel]').forEach(b => b.onclick = async () => { if (!await confirmBox({ title: '문장 지우기', body: '이 문장이 앱에서 더 나오지 않아요. 잠깐 멈추려면 끄기를 쓰세요.', ok: '지우기', danger: true })) return; try { await api('phrase_delete', { id: Number(b.dataset.pdel) }); viewPhrases(q); } catch (e) { toast(e.message, true); } });
}

/* ---------- 이용권 코드: 만들어서 전하면, 회원이 앱 설정에서 넣어요 ---------- */
const fmtCode = c => String(c || '').match(/.{1,4}/g)?.join('-') || '';
const VSTATE = { open: ['쓸 수 있음', 'active'], used: ['다 씀', 'paused'], expired: ['기한 지남', 'past_due'], revoked: ['취소됨', 'canceled'] };
const VLEN = [['7d', '7일'], ['1m', '1개월'], ['3m', '3개월'], ['6m', '6개월'], ['12m', '1년'], ['custom', '직접 (일)']];
async function viewVouchers(q) {
  const status = q.get('status') || 'all', pg = Number(q.get('page') || 0), email = q.get('email') || '';
  loading('#/vouchers');
  let r; try { r = await api('vouchers', { status, page: pg }); } catch (e) { return failed('#/vouchers', e); }
  const c = r.counts || {}, pages = Math.ceil(r.total / r.pageSize);
  const uses = v => `${num(v.used_count)} / ${num(v.max_uses)}`;
  const len = v => { const m = /^(\d+) (mon|year)/.exec(v.duration || ''); return m ? (m[2] === 'year' ? '1년' : `${m[1]}개월`) : `${num(v.days)}일`; };
  shell('#/vouchers', `${head('이용권', big(num(c.on_pass)) + '<span class="unit">명 이용 중</span>', '<p class="muted">코드를 만들어 전하면, 회원이 앱 <b>설정 › 계정 › 이용권 코드 넣기</b>에서 넣어요. 남은 무료 체험 끝에 이어 붙어서, 체험 15일 + 3개월 코드 = 3개월 15일 동안 모든 기능을 써요.</p>')}
    <div class="ranges left">${[['all', '전체'], ...Object.entries(VSTATE).map(([k, [l]]) => [k, l])].map(([k, l]) => `<a href="${link('#/vouchers', { status: k })}" class="${k === status ? 'on' : ''}">${l}${k !== 'all' ? ` ${num(c[k])}` : ''}</a>`).join('')}</div>
    ${me.role === 'owner' ? `<form id="vf" class="box pad nform"><h2>새 코드</h2>
      <div class="grid3">
        <label>기간<select name="len">${VLEN.map(([k, l]) => `<option value="${k}"${k === '3m' ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>직접 입력 (일, 최대 366)<input name="days" type="number" min="1" max="366" placeholder="예: 45"></label>
        <label>코드 개수<input name="count" type="number" min="1" max="50" value="1"></label>
        <label>코드 하나를 몇 명이 쓸 수 있나<input name="uses" type="number" min="1" max="1000" value="1"></label>
        <label>이 메일 계정만 (선택)<input name="email" type="email" maxlength="254" placeholder="member@example.com" value="${esc(email)}"></label>
        <label>넣을 수 있는 기한 (선택)<input name="expires" type="date"></label>
      </div>
      <label>메모 (누구에게, 왜)<input name="note" maxlength="200" placeholder="예: 베타 테스터 감사"></label>
      <p class="muted xs">보통은 1명이 1번 쓰는 코드예요. 행사처럼 여러 명에게 같은 코드를 줄 때만 사람 수를 늘려요. 자동 결제 중인 구독자는 넣을 수 없고, 해지 예약을 하면 구독이 끝난 다음부터 이어 붙어요.</p>
      <div id="vout"></div>
      <div class="row end"><button class="btn primary">${I.ticket}만들기</button></div></form>` : ''}
    <section class="box tablebox"><table><thead><tr><th>코드</th><th>기간</th><th>상태</th><th class="r">사용</th><th>대상 · 메모</th><th>쓴 사람</th><th>만든 날</th><th></th></tr></thead><tbody>
      ${r.rows.map(v => `<tr class="${v.state === 'open' ? '' : 'off'}"><td class="mono nowrap">${esc(fmtCode(v.code))}</td><td class="nowrap">${len(v)}</td><td>${badge(VSTATE[v.state][0], VSTATE[v.state][1])}</td><td class="r num">${uses(v)}</td>
        <td>${v.for_email ? `${esc(v.for_email)}<br>` : ''}<span class="muted xs">${esc(v.note || '')}${v.expires_at ? ` · ${day(v.expires_at)}까지 넣기` : ''}</span></td>
        <td>${v.users.map(x => `<a href="#/users/${esc(x.id)}">${esc(x.email || '(삭제된 회원)')}</a> <span class="muted xs">${day(x.until)}까지</span>`).join('<br>') || '<span class="muted">—</span>'}</td>
        <td class="muted xs nowrap">${day(v.created_at)}<br>${esc((v.created_by || '').split('@')[0])}</td>
        <td class="r nowrap"><button class="btn ghost sm" data-copy="${esc(v.code)}">복사</button>${me.role === 'owner' && v.state === 'open' ? `<button class="btn ghost sm" data-revoke="${esc(v.code)}">취소</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="muted pad">아직 만든 코드가 없어요.</td></tr>'}
    </tbody></table></section>
    ${pager('#/vouchers', { status }, pg, pages)}`);
  const copy = t => navigator.clipboard?.writeText(t).then(() => toast('복사했어요.'), () => toast(t));
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(fmtCode(b.dataset.copy)));
  document.querySelectorAll('[data-revoke]').forEach(b => b.onclick = async () => {
    if (!await confirmBox({ title: '이용권 취소', body: `<b>${esc(fmtCode(b.dataset.revoke))}</b> 코드를 더 넣을 수 없게 해요. 이미 넣은 회원의 기간은 그대로예요.`, ok: '취소하기', danger: true })) return;
    try { await api('voucher_revoke', { code: b.dataset.revoke }); toast('취소했어요.'); viewVouchers(q); } catch (e) { toast(e.message, true); }
  });
  const f = document.getElementById('vf');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    const [amount, unit] = v.len === 'custom' ? [Number(v.days), 'days'] : v.len === '7d' ? [7, 'days'] : [parseInt(v.len, 10), 'months'];
    try {
      const { codes } = await api('voucher_create', { amount, unit, count: Number(v.count || 1), uses: Number(v.uses || 1), email: v.email, expires: v.expires, note: v.note });
      const text = codes.map(fmtCode).join('\n');
      await viewVouchers(q);
      document.getElementById('vout').innerHTML = `<div class="vcodes"><p class="label">만든 코드 ${num(codes.length)}개</p><pre class="mono">${esc(text)}</pre><button type="button" class="btn ghost sm" id="vcopy">모두 복사</button></div>`;
      document.getElementById('vcopy').onclick = () => copy(text);
      toast('코드를 만들었어요.');
    } catch (er) { toast(er.message, true); }
  };
}

/* ---------- 공지 (앱 알림함에 모두에게) ---------- */
/* 팝업 이미지: 가로 1200px 까지 줄여 webp(안 되면 jpeg)로 */
function shrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const w = Math.min(1200, im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = Math.round(im.naturalHeight * w / im.naturalWidth); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let d = c.toDataURL('image/webp', .82); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .82); ok(d); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('bad image')); }; im.src = u;
  });
}
const SHOW = { '': '알림함에만', strip: '상단 띠배너 (글자)', popup: '하단 팝업 (이미지)' };
const AUD = { all: '모든 회원', trial: '무료 체험 중', subscriber: '구독 중', ended: '체험 끝 · 미구독' };
const ymd = v => { if (!v) return ''; const d = new Date(v), z = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const period = n => `${ymd(n.starts_at) || '지금'} ~ ${n.ends_at ? ymd(new Date(Date.parse(n.ends_at) - 864e5)) : '내릴 때까지'}`;
async function viewNotices() {
  loading('#/notices');
  let r; try { r = await api('notices'); } catch (e) { return failed('#/notices', e); }
  shell('#/notices', `${head('공지', big(num(r.rows.length)) + '<span class="unit">개</span>', '<p class="muted">앱의 알림함에 보여요. 언어·대상을 고르면 그 사용자에게만 보여요. 홈 배너를 켜면 기간 동안 홈 위에도 떠요. 휴대폰 알림은 중요한 공지에만 켜 주세요.</p>')}
    ${me.role === 'owner' ? `<form id="nf" class="box pad nform"><h2>새 공지</h2>
      <label>종류<select name="kind"><option value="announce">공지 (서비스 안내)</option><option value="news">새 소식 (이벤트·홍보, 광고성)</option></select></label>
      <label class="check"><input type="checkbox" name="push"> 휴대폰 알림도 보내기 <span class="muted xs">공지: 공지 알림을 켠 사람에게 시작 후 6시간 안에 한 번. 새 소식: 설정에서 따로 동의한 사람에게만, 그 사람 시간으로 밤 9시~아침 8시는 피해 하루 안에 한 번 (한국어는 앞에 '(광고)'가 붙어요)</span></label>
      <label>제목<input name="title" maxlength="120" required placeholder="예: 사진을 넣을 수 있어요"></label>
      <label>짧은 소개 <span class="muted xs">팝업·띠배너·알림함에 보여요. 한두 문장</span><textarea name="body" maxlength="300" rows="2" placeholder="예: 이제 기록마다 사진을 4장까지 넣을 수 있어요."></textarea></label>
      <label>자세한 내용 <span class="muted xs">'자세히 보기'를 누르면 나오는 상세 화면 글. 비우면 짧은 소개만 보여요</span><textarea name="detail" maxlength="5000" rows="7" placeholder="줄바꿈 그대로 보여요"></textarea></label>
      <label>언어<select name="lang"><option value="">모든 언어</option><option value="ko">한국어</option><option value="en">English</option><option value="ja">日本語</option><option value="es">Español</option><option value="fr">Français</option></select></label>
      <label>대상<select name="audience">${Object.entries(AUD).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label>홈에 띄우기<select name="banner">${Object.entries(SHOW).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <div class="npopf" hidden>
        <label>이미지 <span class="muted xs">가로로 긴 사진 (16:10). 1200px로 줄여 올려요</span><input type="file" name="img" accept="image/*"></label>
        <img class="nprev" alt="" hidden>
      </div>
      <div class="row gap nper"><label>버튼 글자<input name="cta_label" maxlength="20" placeholder="비우면: 자세히 보기"></label><label>버튼 누르면<input name="cta_url" maxlength="300" placeholder="비우면: 공지 상세 화면 · #/plans · https://…"></label></div>
      <div class="row gap nper"><label>시작일<input type="date" name="starts"></label><label>종료일<input type="date" name="ends"></label></div>
      <p class="muted xs">기간을 비우면 바로 시작해서 내릴 때까지 보여요. 시작일 전에는 앱에 보이지 않아요. 띠배너는 닫거나 보면 다시 뜨지 않아요. 팝업은 기간 동안 하루 한 번 뜨고, '자세히 보기'로 읽으면 그만 떠요. 버튼을 비우면 '자세히 보기'로 공지 상세 화면이 열려요.</p>
      <div class="row end"><button class="btn primary">올리기</button></div></form>` : ''}
    <section class="box pad">${r.rows.length ? `<ul class="audit">${r.rows.map(n => `<li>${n.image_url ? `<img class="nthumb" src="${esc(n.image_url)}" alt="">` : `<span class="ava violet">${I.bell}</span>`}<div><b>${esc(n.title)}</b> <span class="muted xs">${n.kind === 'news' ? '새 소식 · ' : ''}${n.push ? '휴대폰 알림 · ' : ''}${esc(n.lang || '모든 언어')} · ${AUD[n.audience] || AUD.all}${n.banner ? ' · ' + SHOW[n.banner] : ''}${n.starts_at || n.ends_at ? ' · ' + period(n) : ''}</span><small>${esc(n.body)}</small>${n.detail ? `<small class="muted">+ 자세한 내용 ${num(n.detail.length)}자</small>` : ''}<small>${when(n.created_at)}</small></div>
      ${me.role === 'owner' ? `<button class="btn ghost sm" data-del="${n.id}">내리기</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted">올린 공지가 없습니다.</p>'}</section>`);
  const f = document.getElementById('nf');
  const local = (v, add = 0) => { if (!v) return null; const d = new Date(v + 'T00:00:00'); d.setDate(d.getDate() + add); return d.toISOString(); };   // 내 시간대 0시 (종료일은 그다음 날 0시까지)
  let img = null;   // 줄인 이미지 (data URL)
  if (f) {
    const box = f.querySelector('.npopf'), prev = f.querySelector('.nprev');
    f.banner.onchange = () => { box.hidden = f.banner.value !== 'popup'; };
    f.img.onchange = async () => { img = null; prev.hidden = true; const file = f.img.files[0]; if (!file) return; try { img = await shrink(file); prev.src = img; prev.hidden = false; } catch { toast('이미지를 읽지 못했어요.', true); } };
  }
  if (f) f.onsubmit = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); delete v.img; if (v.starts && v.ends && v.ends < v.starts) return toast('종료일이 시작일보다 빨라요.', true); try {
    if (v.banner === 'popup' && img) v.image_url = (await api('notice_image', { data: img })).url;
    // 시작일이 오늘이면 지금부터 (자정으로 두면 '10시간 전'에 올린 글처럼 보여요)
    const st = local(v.starts); await api('notice_create', { ...v, starts_at: st && st < new Date().toISOString() ? new Date().toISOString() : st, ends_at: local(v.ends, 1) }); toast('공지를 올렸습니다.'); viewNotices(); } catch (er) { toast(er.message, true); } };
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!await confirmBox({ title: '공지 내리기', body: '앱 알림함에서 사라집니다.', ok: '내리기', danger: true })) return; try { await api('notice_delete', { id: Number(b.dataset.del) }); viewNotices(); } catch (e) { toast(e.message, true); } });
}

/* ---------- 템플릿 (11-06): 피터가 숨김으로 올리고, 앤드류(owner)가 공개. 지우기 없음 (숨김만) ---------- */
// 정지 그림은 앱 주소에 있어요 (assets.thumb = 'tpl/<틀>/thumbs/<id>.webp')
const APP_URL = (CFG.APP_URL || 'https://todaytale.pages.dev/new/').replace(/\/?$/, '/');
const thumbSrc = p => p ? (/^https:\/\//.test(p) ? p : APP_URL + String(p).replace(/^\//, '')) : '';
const thumbImg = (p, cls = '') => p ? `<img class="th ${cls}" src="${esc(thumbSrc(p))}" alt="">` : `<span class="th none ${cls}"></span>`;
// 그림이 없으면 빗금 칸 (CSP 때문에 onerror 속성 대신)
const fixThumbs = () => document.querySelectorAll('img.th').forEach(i => { const bad = () => { i.removeAttribute('src'); i.classList.add('none'); }; if (i.complete && !i.naturalWidth) bad(); else i.addEventListener('error', bad); });
const MISS = { thumb: '정지 그림', ex: '예시 3개', descr: '설명 3줄', tags: '태그 3~5개', words: '관련 검색어 10개 이상' };
const tplBadge = t => t.state === 'public' ? '<span class="badge active">공개</span>' : '<span class="badge">비공개</span>';
const sw = (on, attrs = '') => `<button type="button" class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" ${attrs}><i></i></button>`;
// 태그 '이때 앞으로' (앱 templates.js fit과 같은 값)
const WHEN = [['', '없음'], ['time:morning', '시간 · 아침'], ['time:day', '시간 · 낮'], ['time:evening,night', '시간 · 저녁·밤'], ['wx:sun,suncloud', '날씨 · 맑음'], ['wx:cloud,fog', '날씨 · 흐림·안개'],
  ['wx:rain,thunder', '날씨 · 비·천둥'], ['wx:snow', '날씨 · 눈'], ['season:spring', '계절 · 봄'], ['season:summer', '계절 · 여름'], ['season:autumn', '계절 · 가을'], ['season:winter', '계절 · 겨울']];
const condKey = c => { const k = Object.keys(c || {})[0]; return k ? k + ':' + [...c[k]].join(',') : ''; };
const keyCond = v => { if (!v) return {}; const [k, l] = v.split(':'); return { [k]: l.split(',') }; };
const whenLabel = c => { const k = condKey(c); return (WHEN.find(w => w[0] === k) || [k, k])[1]; };

// 11-26: 목록 = 3/2/1열 카드 · 개수 칩 · 정렬(이름 · 올린 날 · 태그) · 50개씩 · 고르기(거른 결과 전체 · Shift 범위 · 고르는 중엔 카드 눌러 체크)
//        → 한꺼번에 공개/비공개 · 종류 · 태그(칩으로 더하기/빼기) · 유료/무료
const tplSel = new Set();
let tplLast = null;
// 열 수 (admin.css .tgrid와 같은 경계) → 한 페이지 = 열 수 × 5줄
const tplCols = () => { const w = innerWidth; return w <= 760 ? 1 : w <= 1300 ? 2 : w < 1700 ? 3 : w < 2400 ? 4 : 5; };
let tplColsNow = 0;
addEventListener('resize', () => { if (tplColsNow && location.hash.split('?')[0] === '#/templates' && tplCols() !== tplColsNow) { tplColsNow = tplCols(); route(); } });
const SORTS = [['name', '이름'], ['added', '올린 날'], ['tag', '태그']];
const WHY = { incomplete: '빈칸', tags_full: '태그 3개 넘음' };
// 태그 창: 칩을 누를 때마다 그대로 → ＋더하기 → －빼기 (모두 가졌으면 더하기 건너뜀, 아무도 없으면 빼기 건너뜀)
function tagSheet(tags, picked) {
  return new Promise(res => {
    const n = picked.length, cnt = Object.fromEntries(tags.map(g => [g, picked.filter(t => (t.tags || []).includes(g)).length])), st = {};
    const d = document.createElement('dialog'); d.className = 'confirm tagsheet';
    const chip = g => { const c = cnt[g], s = st[g] || 0, have = c === n ? 'all' : c ? 'some' : 'none';
      return `<button type="button" class="tchip ${have} ${s === 1 ? 'add' : s === 2 ? 'rm' : ''}" data-g="${esc(g)}"><i>${s === 1 ? '＋' : s === 2 ? '－' : ''}</i>${esc(g)}<small>${c}/${n}</small></button>`; };
    const paint = () => { d.querySelector('.tchips').innerHTML = tags.map(chip).join('');
      const ad = tags.filter(g => st[g] === 1).length, rm = tags.filter(g => st[g] === 2).length;
      d.querySelector('.tsum').textContent = ad || rm ? `＋${ad} · －${rm}` : '칩을 눌러 더하거나 빼요'; d.querySelector('[value=ok]').disabled = !(ad || rm); };
    d.innerHTML = `<form method="dialog"><h3>${n}개 태그</h3><p>채운 칩 = 모두 가짐 · 반쯤 = 일부 · 빈 칩 = 없음. 누를 때마다 그대로 → ＋더하기 → －빼기</p>
      <div class="tchips"></div><div class="row between"><span class="muted xs tsum"></span><div class="row gap"><button value="cancel" class="btn ghost">취소</button><button value="ok" class="btn primary">저장</button></div></div></form>`;
    document.body.appendChild(d); paint();
    d.querySelector('.tchips').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = b.dataset.g, c = cnt[g];
      let s = ((st[g] || 0) + 1) % 3; if (s === 1 && c === n) s = 2; if (s === 2 && c === 0) s = 0; st[g] = s; paint(); };
    d.addEventListener('close', () => { const ok = d.returnValue === 'ok'; d.remove();
      res(ok ? { add: tags.filter(g => st[g] === 1), remove: tags.filter(g => st[g] === 2) } : null); });
    d.showModal();
  });
}
async function viewTemplates(q) {
  const state = q.get('state') || 'all', kind = q.get('kind') || '', s = q.get('q') || '', pg = Number(q.get('page') || 0);
  const sort = SORTS.some(x => x[0] === q.get('sort')) ? q.get('sort') : '', dir = q.get('dir') === 'desc' ? 'desc' : '';
  loading('#/templates');
  const own = me.role === 'owner';
  let r, tx; try { [r, tx] = await Promise.all([api('tpl_list', { state, kind, q: s, page: pg, sort, dir, per: (tplColsNow = tplCols()) * 5 }), own ? api('tax') : null]); } catch (e) { return failed('#/templates', e); }
  const pages = Math.ceil(r.total / r.pageSize) || 1;
  const P = { state, kind, q: s, sort, dir };
  const order = r.sel.map(t => t.id), byId = Object.fromEntries(r.sel.map(t => [t.id, t]));
  for (const id of [...tplSel]) if (!byId[id]) tplSel.delete(id);
  const sortLink = k => { const next = sort !== k ? (k === 'added' ? 'desc' : '') : dir ? '' : 'desc'; return link('#/templates', { ...P, sort: k, dir: next, page: 0 }); };
  const arrow = k => sort === k ? (dir ? ' ▼' : ' ▲') : '';
  const card = t => `<div class="tcard" data-id="${esc(t.id)}">
      ${own ? `<button type="button" class="tck" data-ck="${esc(t.id)}" aria-pressed="false" aria-label="고르기">${I.check}</button>` : ''}
      ${thumbImg(t.thumb, 'cardth')}
      <div class="tinfo"><a class="tname" href="#/templates/${esc(t.id)}">${esc(t.name)}</a>
        <span class="muted xs">${esc(t.kind)} · ${t.paid ? '유료' : '무료'} · ${esc(String(t.added || '').slice(2).replace(/-/g, '.'))} · ${esc(t.author || '')}</span>
        <span class="ttags">${(t.tags || []).map(g => `<span class="tag">${esc(g)}</span>`).join(' ') || '<span class="muted xs">태그 없음</span>'}</span>
        ${t.state === 'hidden' ? `<small class="xs ${t.missing.length ? 'warn-t' : 'muted'}">${t.missing.length ? `빈칸 ${t.missing.length}개` : '다 채움'}</small>` : ''}</div>
      <div class="tside">${tplBadge(t)}${sw(t.state === 'public', `data-st="${esc(t.id)}" ${!own || (t.state === 'hidden' && t.missing.length) ? 'disabled' : ''} title="${!own ? '공개는 최고 관리자만' : t.missing.length && t.state === 'hidden' ? '빈칸을 먼저 채워 주세요' : ''}"`)}</div></div>`;
  shell('#/templates', `${head('템플릿', big(num(r.n.all)) + '<span class="unit">개</span>')}
    <div class="trow">
      <div class="ranges left">${[['all', '전체', r.n.all], ['public', '공개', r.n.public], ['hidden', '비공개', r.n.hidden]].map(([k, l, n]) => `<a href="${link('#/templates', { ...P, state: k, page: 0 })}" class="${k === state ? 'on' : ''}">${l} ${num(n)}</a>`).join('')}
      <span class="vbar"></span>${Object.entries(r.kinds).map(([k, n]) => `<a href="${link('#/templates', { ...P, kind: k === kind ? '' : k, page: 0 })}" class="${k === kind ? 'on' : ''}">${esc(k)} ${num(n)}</a>`).join('')}
      <span class="vbar"></span><span class="sorts"><a href="${link('#/templates', { ...P, sort: '', dir: '', page: 0 })}" class="${!sort ? 'on' : ''}">기본</a>${SORTS.map(([k, l]) => `<a href="${sortLink(k)}" class="${sort === k ? 'on' : ''}">${l}${arrow(k)}</a>`).join('')}</span>
      ${own && order.length ? `<button type="button" id="ckall" class="btn ghost sm">${I.check}전체 선택 ${num(order.length)}</button>` : ''}</div>
      <span class="grow"></span><form id="tq" class="fsearch" role="search">${I.search}<input name="q" type="search" value="${esc(s)}" placeholder="이름 · 태그 · 검색어" aria-label="템플릿 검색"></form>
      <a class="btn ghost sm" href="#/templates/tax">${I.folder}종류 · 태그</a></div>
    <div class="tgrid">${r.rows.map(card).join('') || `<p class="muted pad">${s ? '찾는 템플릿이 없어요.' : '아직 템플릿이 없어요.'}</p>`}</div>
    ${pages > 1 ? pager('#/templates', P, pg, pages) : `<div class="row center pager"><span class="muted xs">${num(r.total)}개 · ${num(r.pageSize)}개씩 보여요${sort ? '' : ' · 비공개가 먼저 와요'}</span></div>`}
    ${own ? `<div class="selbar" id="selbar" hidden><b id="seln"></b>
      <button type="button" class="btn sm" data-bulk="public">공개</button><button type="button" class="btn sm" data-bulk="hidden">비공개</button>
      <button type="button" class="btn sm" data-bulk="kind">종류 바꾸기</button><button type="button" class="btn sm" data-bulk="tags">태그</button>
      <button type="button" class="btn sm" data-bulk="paid1">유료</button><button type="button" class="btn sm" data-bulk="paid0">무료</button>
      <button type="button" class="btn ghost sm" data-bulk="clear">선택 해제</button></div>` : ''}`);
  fixThumbs();
  const bar = document.getElementById('selbar'), grid = document.querySelector('.tgrid');
  const paint = () => {
    document.querySelectorAll('.tcard').forEach(c => { const on = tplSel.has(c.dataset.id); c.classList.toggle('sel', on); c.querySelector('.tck')?.setAttribute('aria-pressed', on); });
    grid.classList.toggle('picking', tplSel.size > 0);
    if (!bar) return; bar.hidden = !tplSel.size; document.getElementById('seln').textContent = `${num(tplSel.size)}개 선택`;
    const all = document.getElementById('ckall'); if (all) all.classList.toggle('on', order.length > 0 && order.every(id => tplSel.has(id)));
  };
  paint();
  // 고르기: Shift를 누르면 마지막으로 누른 카드부터 여기까지 (거른 결과 순서 그대로, 페이지를 넘어도)
  const pick = (id, shift) => {
    if (shift && tplLast && byId[tplLast] && tplLast !== id) {
      const [a, b] = [order.indexOf(tplLast), order.indexOf(id)].sort((x, y) => x - y), on = !tplSel.has(id) || tplSel.has(tplLast);
      order.slice(a, b + 1).forEach(x => on ? tplSel.add(x) : tplSel.delete(x));
    } else tplSel.has(id) ? tplSel.delete(id) : tplSel.add(id);
    tplLast = id; paint();
  };
  document.getElementById('tq').onsubmit = e => { e.preventDefault(); location.hash = link('#/templates', { ...P, q: new FormData(e.target).get('q'), page: 0 }); };
  document.querySelectorAll('.tcard').forEach(c => c.onclick = e => {
    if (e.target.closest('.sw, .tname')) return;
    if (own && (e.target.closest('.tck') || tplSel.size || e.shiftKey)) { e.preventDefault(); return pick(c.dataset.id, e.shiftKey); }
    location.hash = '#/templates/' + c.dataset.id;
  });
  if (own) document.querySelectorAll('.tcard').forEach(c => c.addEventListener('mousedown', e => { if (e.shiftKey) e.preventDefault(); }));
  const ca = document.getElementById('ckall'); if (ca) ca.onclick = () => { const all = order.every(id => tplSel.has(id)); order.forEach(id => all ? tplSel.delete(id) : tplSel.add(id)); paint(); };
  document.querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { const pub = b.getAttribute('aria-checked') !== 'true';
    if (pub && !await confirmBox({ title: '공개하기', body: '앱에 바로 보여요. 사용자 폰에는 다음에 앱을 열 때 들어가요.', ok: '공개하기' })) return;
    try { await api('tpl_state', { id: b.dataset.st, state: pub ? 'public' : 'hidden' }); toast(pub ? '공개했어요.' : '비공개로 바꿨어요. 앱에서 빠져요.'); viewTemplates(q); } catch (e) { toast(e.message, true); } });
  // 한꺼번에: 결과를 알려 주고, 건너뛴 것만 골라 둔 채로 다시 그려요
  const report = (res, what) => {
    const sk = res.skipped || [];
    toast(sk.length ? `${num(res.done.length)}개 ${what}. ${num(sk.length)}개는 빼고 했어요: ${sk.slice(0, 4).map(x => `${x.name}(${WHY[x.why] || x.why})`).join(', ')}${sk.length > 4 ? ' …' : ''}` : `${num(res.done.length)}개 ${what}.`, sk.length > 0);
    tplSel.clear(); sk.forEach(x => tplSel.add(x.id)); viewTemplates(q);
  };
  document.querySelectorAll('[data-bulk]').forEach(b => b.onclick = async () => {
    const k = b.dataset.bulk, list = [...tplSel], n = list.length;
    if (k === 'clear') { tplSel.clear(); return paint(); }
    try {
      if (k === 'public' || k === 'hidden') {
        if (!await confirmBox({ title: k === 'public' ? `${n}개 공개하기` : `${n}개 비공개로`, body: k === 'public' ? '앱에 바로 보여요. 빈칸이 있는 템플릿은 빼고 공개해요.' : '앱에서 빠져요. 지우지는 않아요.', ok: k === 'public' ? '공개하기' : '비공개로' })) return;
        return report(await api('tpl_state_many', { ids: list, state: k }), k === 'public' ? '공개했어요' : '비공개로 바꿨어요');
      }
      if (k === 'paid1' || k === 'paid0') {
        if (!await confirmBox({ title: `${n}개 ${k === 'paid1' ? '유료로' : '무료로'}`, body: '앱에는 다음에 앱을 열 때 바뀌어요.', ok: '바꾸기' })) return;
        return report(await api('tpl_bulk', { ids: list, op: 'paid', value: k === 'paid1' }), '바꿨어요');
      }
      if (k === 'tags') {
        const v = await tagSheet(tx.tags.map(x => x.id), list.map(id => byId[id]).filter(Boolean)); if (!v) return;
        return report(await api('tpl_bulk', { ids: list, op: 'tags', value: v }), '바꿨어요');
      }
      const f = await confirmBox({ title: `${n}개 종류 바꾸기`, body: '고른 종류로 모두 바꿔요.', ok: '바꾸기', fields: [{ name: 'v', label: '종류', options: tx.kinds.map(x => [x.name, x.name]) }] });
      if (!f) return;
      report(await api('tpl_bulk', { ids: list, op: 'kind', value: f.v }), '바꿨어요');
    } catch (e) { toast(e.message, true); }
  });
}

async function viewTemplate(id) {
  loading('#/templates');
  let t, tx; try { [t, tx] = await Promise.all([api('tpl_get', { id }), api('tax')]); } catch (e) { return failed('#/templates', e); }
  const own = me.role === 'owner', dis = own ? '' : 'disabled';
  const exText = e => typeof e === 'string' ? e : e[0];
  const ex = [0, 1, 2].map(i => t.ex[i]);
  const tags = new Set(t.tags || []);
  shell('#/templates', `<a href="#/templates" class="back">${I.back}템플릿 목록</a>
    <header class="hero person">${thumbImg(t.assets?.thumb, 'xl')}<div><p class="label">${esc(t.kind)} · 틀 ${esc(t.fmt)} · ${esc(t.author)}가 ${esc(String(t.added).slice(5))}에 올림</p><h1 class="display sm">${esc(t.name)}</h1>
      <div class="row gap">${tplBadge(t)}${t.paid ? '<span class="badge">유료</span>' : ''}${t.motion ? '<span class="badge">모션</span>' : ''}</div></div></header>
    <div class="dgrid">
      <div class="stack-v">
        <div class="box pad"><p class="label">정지 그림</p><div class="bigthumb">${thumbImg(t.assets?.thumb, 'full')}</div><p class="muted xs">목록에 보이는 그림이에요. 피터가 틀에서 만들어 올려요.</p></div>
        <div class="box pad"><p class="label">공개 전 점검</p><ul class="chk">${Object.entries(MISS).map(([k, l]) => `<li class="${t.missing.includes(k) ? 'no' : 'ok'}">${t.missing.includes(k) ? I.alert : I.check}${l}</li>`).join('')}</ul>
          <p class="muted xs">${t.missing.length ? '다 채워야 공개 버튼이 눌려요.' : '다 채웠어요. 공개할 수 있어요.'}</p></div>
      </div>
      <form id="tf" class="box pad form">
        <div class="f2"><label>이름<input name="name" maxlength="40" required value="${esc(t.name)}" ${dis}></label>
          <label>종류<select name="kind" ${dis}>${tx.kinds.map(k => `<option${k.name === t.kind ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}${tx.kinds.some(k => k.name === t.kind) ? '' : `<option selected>${esc(t.kind)}</option>`}</select></label></div>
        <label>설명 3줄 <span class="muted xs">( | = 넘칠 때 줄 바꿀 자리)</span>${[0, 1, 2].map(i => `<input name="d${i}" maxlength="120" value="${esc(t.descr?.[i] || '')}" ${dis}>`).join('')}</label>
        <label>예시 3개 <span class="muted xs">(상세 화면 1·2·3 · 글만 고쳐요${typeof ex[0] === 'string' ? ' · &lt;b&gt; &lt;mark&gt; 그대로' : ''})</span>${ex.map((e, i) => `<textarea name="e${i}" rows="2" maxlength="${typeof e === 'string' || e == null && typeof ex[0] === 'string' ? 600 : 300}" placeholder="예시 ${i + 1} 비어 있어요" ${dis}>${esc(e == null ? '' : exText(e))}</textarea>`).join('')}</label>
        <label>태그 <span class="muted xs">(2~3개 · 종류·태그 화면과 같은 목록)</span></label>
        <div class="cks">${tx.tags.map(g => `<label class="ck ${tags.has(g.id) ? 'on' : ''}"><input type="checkbox" name="tag" value="${esc(g.id)}" ${tags.has(g.id) ? 'checked' : ''} ${dis}><i>${I.check}</i>${esc(g.id)}</label>`).join('')}</div>
        <label>관련 검색어 <span class="muted xs">(앱에 안 보여요 · 10~20개)</span> <b class="cnt" id="wc"></b></label>
        <div class="chips" id="chips"></div>
        <div class="f4"><label>올린 날<input name="added" type="date" value="${esc(t.added)}" ${dis}></label><label>순서<input name="sort" type="number" min="0" value="${esc(t.sort ?? 0)}" ${dis}></label>
          <div class="tg"><span>유료</span>${sw(t.paid, `data-b="paid" ${dis}`)}</div><div class="tg"><span>모션</span>${sw(t.motion, `data-b="motion" ${dis}`)}</div></div>
        <details><summary>도구 설정 (틀 기본값에서 바꿀 것만)</summary><textarea name="tools" rows="4" class="mono" ${dis}>${esc(JSON.stringify(t.tools || {}, null, 1))}</textarea></details>
        ${own ? `<div class="row end"><button class="btn ghost" value="save">저장</button>${t.state === 'public' ? `<button type="button" class="btn" id="hide">${I.eyeoff}비공개로</button>` : `<button type="button" class="btn primary" id="pub" ${t.missing.length ? 'disabled' : ''}>${I.eye}공개하기</button>`}</div>` : '<p class="muted xs">고치기와 공개는 최고 관리자만 할 수 있어요.</p>'}
      </form>
    </div>`);
  fixThumbs();
  // 검색어 칩
  let words = [...(t.words || [])];
  const chips = document.getElementById('chips'), wc = document.getElementById('wc');
  const drawW = () => {
    chips.innerHTML = words.map((w, i) => `<span class="chip">${esc(w)}${own ? `<button type="button" data-w="${i}" aria-label="${esc(w)} 빼기">${I.x}</button>` : ''}</span>`).join('') + (own ? '<input class="chipin" placeholder="쉼표로 여러 개, Enter">' : '');
    wc.textContent = words.length; wc.className = 'cnt ' + (words.length >= 10 && words.length <= 20 ? 'good' : 'bad');
    chips.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { words.splice(Number(b.dataset.w), 1); drawW(); });
    const inp = chips.querySelector('.chipin');
    if (inp) { const add = () => { inp.value.split(',').map(x => x.trim()).filter(Boolean).forEach(x => { if (!words.includes(x) && words.length < 20) words.push(x.slice(0, 30)); }); inp.value = ''; drawW(); chips.querySelector('.chipin')?.focus(); };
      inp.onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }; inp.onblur = () => { if (inp.value.trim()) add(); }; }
  };
  drawW();
  const f = document.getElementById('tf');
  f.querySelectorAll('.ck input').forEach(c => c.onchange = () => { const n = f.querySelectorAll('.ck input:checked').length; if (n > 3) { c.checked = false; return toast('태그는 3개까지예요.', true); } c.closest('.ck').classList.toggle('on', c.checked); });
  f.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (b.disabled) return; const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); b.classList.toggle('on', on); });
  const values = () => {
    const v = new FormData(f);
    let tools; try { tools = JSON.parse(v.get('tools') || '{}'); } catch { throw new Error('도구 설정이 JSON 모양이 아니에요.'); }
    const exs = [0, 1, 2].map(i => String(v.get('e' + i) || '').trim()).map((txt, i) => { if (!txt) return null; const o = t.ex[i] ?? t.ex[0]; return Array.isArray(o) ? [txt, ...(t.ex[i] ? o.slice(1) : [7 + i * 14, ...o.slice(2)])] : txt; }).filter(x => x != null);
    return { id: t.id, name: v.get('name'), kind: v.get('kind'), descr: [0, 1, 2].map(i => v.get('d' + i)), ex: exs, tags: v.getAll('tag'), words, added: v.get('added'), sort: Number(v.get('sort') || 0),
      paid: f.querySelector('[data-b="paid"]').getAttribute('aria-checked') === 'true', motion: f.querySelector('[data-b="motion"]').getAttribute('aria-checked') === 'true', tools };
  };
  const save = async () => { await api('tpl_save', values()); };
  f.onsubmit = async e => { e.preventDefault(); try { await save(); toast('저장했어요.'); viewTemplate(id); } catch (er) { toast(er.message, true); } };
  const pub = document.getElementById('pub'), hide = document.getElementById('hide');
  if (pub) pub.onclick = async () => { if (!await confirmBox({ title: '공개하기', body: `「${esc(t.name)}」이 앱에 바로 보여요. 고친 내용이 있으면 먼저 저장해요.`, ok: '저장하고 공개' })) return;
    try { await save(); await api('tpl_state', { id: t.id, state: 'public' }); toast('공개했어요.'); viewTemplate(id); } catch (er) { toast(er.message, true); } };
  if (hide) hide.onclick = async () => { if (!await confirmBox({ title: '비공개로 바꾸기', body: '앱에서 빠져요. 이 템플릿으로 이미 쓴 카드는 그대로 남아요.', ok: '비공개로' })) return;
    try { await api('tpl_state', { id: t.id, state: 'hidden' }); toast('비공개로 바꿨어요.'); viewTemplate(id); } catch (er) { toast(er.message, true); } };
}

async function viewTax() {
  loading('#/templates');
  let x; try { x = await api('tax'); } catch (e) { return failed('#/templates', e); }
  const own = me.role === 'owner';
  const row = (kind, name, n, extra = '') => `<li ${own ? 'draggable="true"' : ''} data-name="${esc(name)}"><span class="gr">${own ? I.grip : ''}</span><b>${esc(name)}</b>${extra}<span class="muted xs cnt2">템플릿 ${num(n)}</span>${own && !n ? `<button class="iconbtn sm" data-rm="${kind}" title="빼기" aria-label="${esc(name)} 빼기">${I.trash}</button>` : '<span class="rmgap"></span>'}</li>`;
  const sel = (v, attrs = '') => `<select ${attrs}>${WHEN.map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>이때 앞으로: ${l}</option>`).join('')}</select>`;
  shell('#/templates', `<a href="#/templates" class="back">${I.back}템플릿 목록</a>
    ${head('템플릿', '종류 · 태그', `<p class="muted">여기서 고치면 앱 칩 · 홈 줄 · 템플릿 화면이 같이 바뀌어요.${own ? ' 끌어서 순서를 바꿔요.' : ''}</p>`).replace('class="display"', 'class="display sm"')}
    <div class="grid2">
      <div class="box pad"><div class="row between"><p class="label">종류 · 최대 ${x.maxKinds}개</p><span class="muted xs">${x.kinds.length} / ${x.maxKinds}</span></div>
        <ul class="ord" id="ok">${x.kinds.map(k => row('kind', k.name, k.n)).join('')}</ul>
        ${own && x.kinds.length < x.maxKinds ? `<form class="addrow" id="ak"><input name="name" maxlength="20" required placeholder="새 종류 (큰 갈래만: 디자인 · 아트 · 포토 · 영상)"><button class="btn sm">${I.plus}넣기</button></form>` : ''}
        <p class="muted xs">패턴 · 옵아트 · 명화 같은 스타일은 종류가 아니라 태그로 넣어요.</p></div>
      <div class="box pad"><div class="row between"><p class="label">태그</p><span class="muted xs">${num(x.tags.length)}개</span></div>
        <ul class="ord" id="ot">${x.tags.map(g => row('tag', g.id, g.n, own ? `<span class="when">${sel(condKey(g.cond), `data-cond="${esc(g.id)}"`)}</span>` : `<span class="when">이때 앞으로: ${esc(whenLabel(g.cond))}</span>`)).join('')}</ul>
        ${own ? `<form class="addrow" id="at"><input name="name" maxlength="20" required placeholder="새 태그 (예: 레트로)">${sel('', 'name="cond"')}<button class="btn sm">${I.plus}넣기</button></form>` : ''}
        <p class="muted xs">맨 위 5개 = 앱 칩 앞자리에 늘 있는 고정 칩이에요. 나머지는 이 순서대로 뒤에 와요 (출시 후엔 많이 쓰는 순서로 매일 바뀌어요). 쓰는 템플릿이 0개일 때만 뺄 수 있어요.</p></div>
    </div>`);
  if (!own) return;
  const run = async (action, args, msg) => { try { await api(action, args); if (msg) toast(msg); viewTax(); } catch (e) { toast(e.message, true); viewTax(); } };
  document.getElementById('ak')?.addEventListener('submit', e => { e.preventDefault(); run('kind_add', { name: new FormData(e.target).get('name').trim() }, '종류를 넣었어요.'); });
  document.getElementById('at').onsubmit = e => { e.preventDefault(); const v = new FormData(e.target); run('tag_add', { name: v.get('name').trim(), cond: keyCond(v.get('cond')) }, '태그를 넣었어요.'); };
  document.querySelectorAll('[data-cond]').forEach(s => s.onchange = () => run('tag_cond', { name: s.dataset.cond, cond: keyCond(s.value) }, '바꿨어요.'));
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const name = b.closest('li').dataset.name, k = b.dataset.rm;
    if (!await confirmBox({ title: k === 'kind' ? '종류 빼기' : '태그 빼기', body: `「${esc(name)}」을 목록에서 빼요.`, ok: '빼기', danger: true })) return;
    run(k === 'kind' ? 'kind_remove' : 'tag_remove', { name }, '뺐어요.'); });
  // 끌어서 순서 바꾸기
  for (const [ul, action] of [['ok', 'kinds_order'], ['ot', 'tags_order']]) {
    const list = document.getElementById(ul); let drag = null;
    list.addEventListener('dragstart', e => { drag = e.target.closest('li'); drag?.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
    list.addEventListener('dragover', e => { e.preventDefault(); const li = e.target.closest('li'); if (!drag || !li || li === drag) return; const r = li.getBoundingClientRect(); li.parentNode.insertBefore(drag, e.clientY > r.top + r.height / 2 ? li.nextSibling : li); });
    list.addEventListener('dragend', () => { if (!drag) return; drag.classList.remove('drag'); drag = null; run(action, { names: [...list.children].map(li => li.dataset.name) }, '순서를 바꿨어요.'); });
  }
}

/* ---------- router ---------- */
function route() {
  if (!me) return;
  const [path, qs] = (location.hash || '#/').split('?');
  const q = new URLSearchParams(qs || '');
  const m = path.match(/^#\/users\/([0-9a-f-]{36})$/i);
  if (m) return viewUser(m[1]);
  if (path === '#/users') return viewUsers(q);
  if (path === '#/subs') return viewSubs(q);
  if (path === '#/audit') return viewAudit(q);
  if (path === '#/ops') return viewOps();
  if (path === '#/notices') return viewNotices();
  if (path === '#/usage') return viewUsage(q);
  if (path === '#/phrases') return viewPhrases(q);
  if (path === '#/vouchers') return viewVouchers(q);
  if (path === '#/templates') return viewTemplates(q);
  if (path === '#/templates/tax') return viewTax();
  const tm = path.match(/^#\/templates\/([a-z0-9-]{2,40})$/);
  if (tm) return viewTemplate(tm[1]);
  return viewDash();
}
window.addEventListener('hashchange', route);

/* ---------- boot ---------- */
(async () => {
  if (!/^https:\/\//.test(CFG.SUPABASE_URL || '') || !CFG.SUPABASE_ANON_KEY || !window.supabase) {
    app.innerHTML = '<p class="boot">config.js에 Supabase 주소와 anon 키를 넣어 주세요.</p>'; return;
  }
  sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'daytale.admin.auth' } });
  const { data: { session } } = await sb.auth.getSession();
  if (session) start(); else renderLogin();
})();
