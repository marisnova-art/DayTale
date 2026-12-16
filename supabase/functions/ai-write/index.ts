// AI 글쓰기 (11-20, 11-27; v6 146차 = AI 시트 v:2): 키워드 · 주제 + 제목 문장 / 2줄 문장 / 5줄 문장 → 오늘 하루 일기처럼 쓴 글.
// 앱 → 이 함수 → Gemini API. 키는 서버 설정(Secrets)의 GEMINI_API_KEY 에만 있어요 (앱 · 코드 · 대화에 없음).
// 모델: GEMINI_MODELS 순서대로 (아래 run 참고). 한도가 차거나 늦으면 다음 모델로. 모두 같은 키. 다 막히면 Cloudflare Llama (CF_ACCOUNT_ID · CF_AI_TOKEN)
// 나중에 Claude 등으로 바꿀 때는 이 파일의 call() 한 곳만 바꿔요.
// ⚠️ 무료 키는 구글이 입력 글을 서비스 개선에 쓸 수 있어요 → 시험용. 출시 전에 유료 키 또는 Claude로 (런치 체크리스트)
// 하루 횟수 제한 · 유료 사용자만은 결제를 붙일 때 서버 표와 같이 넣어요 (지금은 시험 중이라 모두 열림)

type Deps = { fetch: typeof fetch; env: (k: string) => string | undefined };

const LANG: Record<string, string> = { ko: '한국어', en: 'English', ja: '日本語', es: 'Español', fr: 'Français' };
const ALLOW = /^https:\/\/([a-z0-9-]+\.)?(todaytale|daytale)\.pages\.dev$|^http:\/\/localhost(:\d+)?$/;

// 길이 (11-27 앤드류): t = 제목 문장(3단어 이하) · 2 = 2줄 문장 · 5 = 5줄 문장 (기본 글씨 크기 기준). 예전 앱의 s/l은 2/5로
export type Len = 't' | '2' | '5';
export const lenOf = (v: unknown): Len => v === 't' ? 't' : v === '5' || v === 'l' ? '5' : '2';
// 식상하지 않게 (11-27 앤드류: "글자들이 너무 식상하다"): 흔한 표현 금지 · 구체적 장면 + 예상 밖 디테일 · 정리/교훈 끝맺음 금지 · 말투를 부를 때마다 무작위
const BAN: Record<string, string> = {
  ko: '소소한, 따스한 햇살, 따뜻한 햇살, 하루를 마무리, 감사한 하루, 행복한 하루, 새삼, 문득 깨달았다, 오늘도 수고, 힐링, 여유를 즐기, 소중함, 작은 행복, 일상의 행복, 마음이 따뜻해',
  en: 'simple joys, little things, grateful, cozy, a reminder that, warm sunlight, wrapping up the day, cherish, blessed, self-care, peaceful moment',
  ja: 'ささやかな幸せ, 暖かい日差し, 一日を締めくくる, 感謝, 癒し, 小さな幸せ, 改めて',
  es: 'pequeñas cosas, agradecido, acogedor, cálido sol, terminar el día, valorar',
  fr: 'petits bonheurs, reconnaissant, cosy, doux soleil, finir la journée, savourer',
};
const STYLES = [
  '관찰: 눈앞의 사물 하나를 카메라로 아주 가까이 찍듯 묘사해요.',
  '혼잣말: 나에게 툭 던지는 혼잣말 말투로 써요.',
  '대화 한 줄: 누군가 한 말 한마디를 따옴표 없이 옮기고 그 순간의 장면을 써요.',
  '시처럼: 짧게 끊어지는 문장들로, 명사로 끝나는 문장도 괜찮아요.',
  '메모: 메모장에 적듯 건조하고 짧게, 감정 낱말 없이 사실만으로 기분이 느껴지게 써요.',
  '엉뚱하게: 사소한 일을 아주 진지하게, 살짝 유머 있게 써요.',
];
export function prompt(o: { topic: string; len: Len; lang: string; date?: string; design?: boolean; style?: number }) {
  const lang = LANG[o.lang] || LANG.ko, cjk = o.lang === 'ko' || o.lang === 'ja', st = STYLES[(o.style ?? Math.floor(Math.random() * STYLES.length)) % STYLES.length];
  const ban = BAN[o.lang] || BAN.en;
  if (o.len === 't') return [
    `아래 키워드 · 주제로 오늘 하루 카드에 크게 올릴 제목 한 줄을 ${lang}로 써 줘.`,
    `- ${cjk ? '3어절 이하, 12자 이하' : 'at most 3 words'}. 마침표 · 따옴표 · 이모지 · 해시태그 없이 제목만.`,
    '- 광고 카피나 책 제목처럼 짧고 낯설게. 키워드를 그대로 되풀이하지 말고 살짝 비틀어요. 뻔한 말("행복한 하루" 같은)은 쓰지 않아요.',
    `- 쓰지 않을 표현: ${ban}`,
    '- 종교 · 정치 · 술은 넣지 않아요.',
    `키워드 · 주제: ${o.topic}`,
  ].join('\n');
  const size = o.len === '5' ? (cjk ? '70~90자 (카드에서 5줄쯤), 3~5문장' : '22-34 words (about 5 lines on the card)') : (cjk ? '24~34자 (카드에서 2줄쯤), 1~2문장' : '8-14 words (about 2 lines on the card)');
  return [
    `너는 사용자를 대신해 오늘 하루 일기를 써 주는 도우미야. 아래 키워드 · 주제로 사용자 자신이 쓴 것처럼 ${lang}로 써 줘.`,
    `- 길이: ${size}. 넘기지 마.`,
    `- 말투: ${st}`,
    '- 1인칭(나). 키워드를 구체적인 장면 · 사물 · 소리 · 냄새 하나로 바꾸고, 남들이 잘 쓰지 않는 예상 밖의 디테일을 꼭 하나 넣어요.',
    '- 끝에 정리 · 교훈 · 감상 요약을 붙이지 말고 장면 안에서 툭 끝내요.',
    `- 쓰지 않을 상투적 표현: ${ban}`,
    '- 명언 · 이모지 · 해시태그 · 제목 · 따옴표 없이 본문만. 종교 · 정치 · 술 이야기는 넣지 않아요.',
    '- 줄바꿈 없이 한 덩어리로.',
    o.date ? `- 계절 참고용 날짜: ${o.date} (날짜 · 요일은 글에 쓰지 않아요, 카드에 따로 있어요)` : '',
    `키워드 · 주제: ${o.topic}`,
  ].filter(Boolean).join('\n');
}

// ── 146차 (11-27 앤드류): AI 시트. 내용글 [없음/1~5줄] · 제목글 [없음/키워드/1줄/2줄] · 감성 · 주제 칩 · 추가 입력.
// 둘 다 고르면 내용글을 먼저 쓰고 그 글에서 제목글을 뽑아요 (한 번 부르기). 내용글 없음 + 이미 쓴 내용글이 있으면 그 글에서 제목글 (줄이기 · 키워드).
// prev = 앞서 만든 결과들 → '다시 생성'은 늘 다르게.
export type Head = '' | 'kw' | '1' | '2';
// v8 158차 (12-03 앤드류): 디자인 · 아트 · 포스터 템플릿 = 템플릿 이름 · 설명 · 태그 · 관련 검색어(켠 것) 중심으로, 사용자가 고른 감성 · 주제 · 적은 말은 그 안에 녹여요
export type Tpl = { name: string; kind: string; desc: string; tags: string[]; words: string[] };
export type V2 = { body: number; head: Head; mood: string; topic: string; extra: string; src: string; prev: string[]; lang: string; date?: string; tpl?: Tpl };
export const headOf = (v: unknown): Head => v === 'kw' || v === '1' || v === '2' ? v : '';
export function prompt2(o: V2 & { style?: number }) {
  const lang = LANG[o.lang] || LANG.ko, cjk = o.lang === 'ko' || o.lang === 'ja', st = STYLES[(o.style ?? Math.floor(Math.random() * STYLES.length)) % STYLES.length];
  const ban = BAN[o.lang] || BAN.en;
  const about = [o.mood && `감성: ${o.mood}`, o.topic && `주제: ${o.topic}`, o.extra && `사용자가 적은 말(꼭 반영): ${o.extra}`].filter(Boolean).join(' / ') || (o.tpl?.name ? '정한 주제 없음 → 위 템플릿 중심 낱말에서 떠오르는 오늘 하루의 한 장면' : '정한 주제 없음 → 날짜의 계절감이 나는 평범한 하루의 한 장면');
  const n = o.body, perLine = cjk ? [12, 16] : [5, 7];   // 239-1차: 줄당 약 16자 (넘으면 서버가 문장 끝에서 잘라요)
  const headRule = o.head === 'kw' ? (cjk ? '키워드 1~2개, 8자 이하' : '1-2 keywords, at most 3 words')
    : o.head === '2' ? (cjk ? '짧은 두 줄 (줄마다 12자 이하, 줄바꿈 한 번)' : 'two short lines (each at most 5 words, one line break)')
    : (cjk ? '한 줄, 3어절 이하 12자 이하' : 'one line, at most 4 words');
  const L: string[] = [`너는 사용자를 대신해 오늘 하루 카드 글을 써 주는 도우미야. 사용자 자신이 쓴 것처럼 ${lang}로 써 줘.`];
  const t = o.tpl;
  if (t && t.name) L.push(`[템플릿] 이 글은 '${t.name}'(${t.kind || '템플릿'}) 카드에 들어가요. 글이 이 템플릿과 따로 놀지 않게 하는 게 가장 중요해요.`,
    t.desc ? `- 템플릿 느낌: ${t.desc}` : '',
    t.tags.length ? `- 템플릿 태그: ${t.tags.join(', ')}` : '',
    t.words.length ? `- 중심 낱말: ${t.words.join(', ')} → 글의 소재 · 장면 · 분위기를 이 낱말들 쪽에서 골라요. 낱말을 줄줄이 나열하지 말고 한두 개가 자연스럽게 장면에 녹아들게.` : '',
    '- 감성 · 주제 · 사용자가 적은 말이 있으면 그것을 이 템플릿 분위기 안에서 써요 (둘이 부딪히면 사용자가 적은 말이 먼저, 말투와 장면은 템플릿 쪽으로).',
    t.kind === '디자인' ? '- 디자인 카드는 글 자체가 그림이 돼요: 짧고 리듬 있는 문장, 숫자 · 시간 · 고유한 사물 같은 눈에 띄는 낱말을 하나쯤 넣어요.' : '');
  if (n > 0) L.push(`[내용글] 카드 아래에 붙는 글. 길이: ${n}줄 = ${cjk ? `${n * perLine[0]}~${n * perLine[1]}자 (공백 포함), 최대 ${n * perLine[1]}자` : `${n * perLine[0]}-${n * perLine[1]} words, at most ${n * perLine[1]} words`}. ${n === 1 ? '짧은 한 문장만.' : n === 2 ? '한두 문장.' : `${Math.max(2, n - 1)}~${n} 문장.`} 이 길이를 꼭 지켜요 (넘으면 잘려요).`,
    `- 말투: ${st}`,
    '- 1인칭(나). 구체적인 장면 · 사물 · 소리 · 냄새 하나로, 남들이 잘 쓰지 않는 예상 밖의 디테일을 꼭 하나 넣어요.',
    '- 끝에 정리 · 교훈 · 감상 요약을 붙이지 말고 장면 안에서 툭 끝내요. 줄바꿈 없이 한 덩어리로.');
  if (o.head) L.push(`[제목글] 카드 위에 크게 올라가는 글: ${headRule}.`,
    n > 0 ? '- 위 내용글의 핵심을 짧게, 광고 카피나 책 제목처럼 살짝 낯설게. 내용글 문장을 그대로 베끼지 않아요.'
      : o.src ? `- 아래 사용자가 쓴 글의 핵심을 짧게 줄여요 (${o.head === 'kw' ? '핵심 낱말' : '광고 카피나 책 제목처럼'}). 글: ${o.src}`
      : '- 광고 카피나 책 제목처럼 짧고 살짝 낯설게.',
    '- 마침표 · 따옴표 · 이모지 · 해시태그 없이.');
  L.push(`- 쓰지 않을 상투적 표현: ${ban}`, '- 명언 · 이모지 · 해시태그 · 따옴표 없이. 종교 · 정치 · 술 이야기는 넣지 않아요.');
  if (o.date) L.push(`- 계절 참고용 날짜: ${o.date} (날짜 · 요일은 글에 쓰지 않아요)`);
  if (o.prev.length) L.push(`- 앞서 만든 결과와 소재 · 첫 낱말 · 말투가 겹치지 않게 아주 다르게 써요. 앞선 결과: ${o.prev.map(x => `「${x}」`).join(' ')}`);
  L.push(`쓸 거리: ${about}`);
  L.push('답은 아래 모양 그대로, 다른 말 없이:', ...(n > 0 ? ['<<BODY>>', '(내용글)'] : []), ...(o.head ? ['<<HEAD>>', '(제목글)'] : []));
  return L.filter(Boolean).join('\n');
}
// 239-1차 (12-16 앤드류: 1줄 · 2줄인데 글이 아주 길어요): 내용글 길이를 서버에서 강제해요. 한도 안의 마지막 문장 끝에서 자르고, 첫 문장부터 넘으면 띄어쓰기에서 잘라요
export function fitLen(t: string, n: number, cjk: boolean) {
  if (!t || n <= 0) return t;
  const size = (x: string) => cjk ? [...x].length : x.split(/\s+/).filter(Boolean).length;
  const max = cjk ? n * 16 + 4 : n * 7 + 1;
  if (size(t) <= max) return t;
  const sents = t.match(/[^.!?。！？…]+[.!?。！？…]+["'”’)]*\s*|[^.!?。！？…]+$/g) || [t];
  let out = '';
  for (const x of sents) { if (size(out + x) > max) break; out += x; }
  out = out.trim();
  if (out) return out;
  // 첫 문장부터 너무 길면 한도 안의 마지막 띄어쓰기에서 잘라요
  const w = t.split(/\s+/); let cut = '';
  for (const x of w) { const nx = cut ? cut + ' ' + x : x; if (size(nx) > max) break; cut = nx; }
  return (cut || t).trim();
}
export function parse2(raw: string, o: { body: number; head: Head; lang?: string }) {
  const s = raw.replace(/\r/g, '');
  const pick = (tag: string) => { const m = s.match(new RegExp(`<<${tag}>>\\s*([\\s\\S]*?)(?=<<[A-Z]+>>|$)`)); return m ? m[1].trim() : ''; };
  let body = o.body > 0 ? pick('BODY') : '', head = o.head ? pick('HEAD') : '';
  if (o.body > 0 && !body && !o.head) body = s.trim();
  if (o.head && !head && !o.body) head = s.trim();
  body = body ? fitLen(tidy(body, false, '2'), o.body, o.lang === 'ko' || o.lang === 'ja' || !o.lang) : '';
  if (head) {
    head = head.replace(/\*\*|__|`/g, '').replace(/^["'“”‘’「」]+|["'“”‘’「」]+$/gm, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
    const lines = head.split(/\n+/).map(x => x.trim().replace(/[.。!！]+$/, '')).filter(Boolean);
    head = (o.head === '2' ? lines.slice(0, 2).join('\n') : lines.join(' ')).slice(0, 40);
  }
  return { body, head };
}

async function call(deps: Deps, model: string, key: string, text: string, len: Len, ms: number, asJson = false) {
  const r = await deps.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { temperature: asJson ? .9 : 1.05, maxOutputTokens: model.startsWith('gemma') ? 4096 : asJson ? 600 : len === 't' ? 256 : 1024,
      ...(asJson && model.startsWith('gemini') ? { responseMimeType: 'application/json' } : {}),
      ...(model.startsWith('gemini') ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } }),   // 일기 한 편엔 생각 단계가 필요 없어요 (빠르고 싸게)
    signal: AbortSignal.timeout(ms),   // 정해 둔 시간 안에 답이 없으면 다음 모델로
  });
  console.log('ai-write', model, r.status);   // 모델 · 상태만 (글 내용은 남기지 않아요)
  if (!r.ok) return { ok: false as const, status: r.status };
  const j = await r.json();
  const out = (j?.candidates?.[0]?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('').trim();
  return out ? { ok: true as const, text: out } : { ok: false as const, status: 502 };
}

// Cloudflare Workers AI (Llama). 글 내용은 남기지 않고 모델 · 상태만 기록
async function callCf(deps: Deps, acc: string, tok: string, model: string, text: string, len: Len, asJson: boolean) {
  const r = await deps.fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(acc)}/ai/run/${model}`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${tok}` },
    body: JSON.stringify({ messages: [{ role: 'user', content: text + (asJson ? '\n(JSON 하나만 출력)' : '') }], max_tokens: asJson ? 600 : len === 't' ? 256 : 1024, temperature: asJson ? .9 : 1 }),
    signal: AbortSignal.timeout(25000),
  });
  console.log('ai-write', model, r.status);
  if (!r.ok) return { ok: false as const, status: r.status };
  const j = await r.json().catch(() => null);
  const res = j?.result?.response, out = (typeof res === 'string' ? res : res != null ? JSON.stringify(res) : '').trim();
  return out ? { ok: true as const, text: out } : { ok: false as const, status: 502 };
}

// 글 다듬기: 제목 · 따옴표 · 마크다운 · 이모지 빼고, 줄은 최대 빈 줄 하나
export function tidy(s: string, design: boolean, len: Len = '2') {
  let t = s.replace(/\r/g, '').replace(/^#+\s.*\n+/, '').replace(/\*\*|__|`/g, '').replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
  t = t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  t = t.replace(/\s*\n+\s*/g, ' ');   // 11-27: 세 길이 모두 한 덩어리
  if (len === 't') t = t.replace(/[.。!！]+$/, '').slice(0, 40);
  return t.slice(0, 1200);
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  const origin = req.headers.get('origin') || '';
  const cors: Record<string, string> = { 'access-control-allow-origin': ALLOW.test(origin) ? origin : 'https://todaytale.pages.dev', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' };
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405, cors);
  let b: any; try { b = await req.json(); } catch { return json({ error: 'bad_json' }, 400, cors); }
  const one = (v: unknown, n: number) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  if (b?.v === 3) {   // 161차 AI 꾸미기: 템플릿 조절값 고르기 (그리기는 앱 코드)
    const key = deps.env('GEMINI_API_KEY'); if (!key) return json({ error: 'no_key' }, 503, cors);
    const D = designIn(b, one);
    return run(deps, key, designPrompt(D), 't', cors, t => { const d = designOut(t, D); return d ? { design: d } : null; }, true);
  }
  if (b?.v === 2) {   // 146차 AI 시트
    const list = (v: unknown, n: number) => (Array.isArray(v) ? v : []).slice(0, n).map((x: unknown) => one(x, 20)).filter(Boolean);
    const tp = b?.tpl && typeof b.tpl === 'object' ? { name: one(b.tpl.name, 30), kind: one(b.tpl.kind, 10), desc: one(b.tpl.desc, 200), tags: list(b.tpl.tags, 6), words: list(b.tpl.words, 8) } : undefined;
    const o: V2 = { body: Math.max(0, Math.min(5, Math.floor(+b.body || 0))), head: headOf(b.head), mood: one(b.mood, 20), topic: one(b.topic, 20), extra: one(b.extra, 80), src: one(b.src, 400),
      prev: (Array.isArray(b.prev) ? b.prev : []).slice(-3).map((x: unknown) => one(x, 200)).filter(Boolean), lang: LANG[b?.lang] ? b.lang : 'ko', date: /^\d{4}-\d{2}-\d{2}$/.test(b?.date || '') ? b.date : undefined, tpl: tp?.name ? tp : undefined };
    if (!o.body && !o.head) return json({ error: 'nothing' }, 400, cors);
    const key = deps.env('GEMINI_API_KEY'); if (!key) return json({ error: 'no_key' }, 503, cors);
    return run(deps, key, prompt2(o), o.body ? '5' : 't', cors, t => { const r = parse2(t, o); return (o.body && !r.body) || (o.head && !r.head) ? null : r; });
  }
  const topic = one(b?.topic, 80);
  if (!topic) return json({ error: 'no_topic' }, 400, cors);
  const len = lenOf(b?.len), lang = LANG[b?.lang] ? b.lang : 'ko', design = !!b?.design;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b?.date || '') ? b.date : undefined;
  const key = deps.env('GEMINI_API_KEY'); if (!key) return json({ error: 'no_key' }, 503, cors);
  const text = prompt({ topic, len, lang, date, design });
  return run(deps, key, text, len, cors, t => ({ text: len === 't' ? tidy(t, design, len) : fitLen(tidy(t, design, len), len === '5' ? 5 : 2, lang === 'ko' || lang === 'ja') }));   // 239-1차: 2줄 · 5줄도 길이 강제
}

async function run(deps: Deps, key: string, text: string, len: Len, cors: Record<string, string>, done: (t: string) => Record<string, unknown> | null, asJson = false) {
  // 11-20 시험: 무료 키에서 3.8 · 3.7 flash는 45초 넘게 답이 안 와요. 3.6 flash 2초 · 3 flash 1초 → 3.6이 1순위 (지금 되는 것 중 가장 좋은 것).
  // 순서: 3.6 flash → 3 flash → 3.1 flash lite → Gemma 4 31B (느려요, 생각 단계 때문에 15~40초). 서버 설정 GEMINI_MODELS로 바꿀 수 있어요 (쉼표로)
  // 149차 (11-27): 3.6 flash가 계속 10초 넘게 답이 없어서(매번 12초) 3 flash를 1순위로, 기다림 6초
  // 173-4차 (12-04 앤드류: "AI가 작동돼야 해요, 무료로"): 무료 한도는 모델마다 따로라서 줄을 늘려요.
  // flash(하루 20번, 빨라요) → flash lite 두 개(하루 500번씩) → Gemma 4(하루 1만 번대, 느려요) → 마지막 예비 = Cloudflare Workers AI Llama (구글 밖, 무료 하루 양 안에서만)
  // 3.8 flash는 무료 키에서 45초 넘게 걸려서 빼요 (11-20 시험). 서버 설정 GEMINI_MODELS가 있으면 그 순서를 따라요
  const list = (deps.env('GEMINI_MODELS') || 'gemini-3-flash-preview,gemini-3.6-flash,gemini-3.1-flash-lite,gemma-4-31b-it').split(',').map(x => x.trim()).filter(Boolean);
  const models = list.map(m => ({ m, ms: m.startsWith('gemma') ? 8000 : 6000 }));
  let last = 0;
  for (const { m, ms } of models) {
    try {
      const r = await call(deps, m, key, text, len, ms, asJson);
      if (r.ok) { const out = done(r.text); if (out) return json({ ...out, model: m }, 200, cors); last = 502; continue; }
      last = r.status;
      if (r.status === 401 || r.status === 403) break;   // 키 문제는 다음 모델도 같아요
    } catch (e) { console.log('ai-write', m, 'error', String((e as Error)?.name || e)); last = 502; }
  }
  // 마지막 예비: Cloudflare Workers AI (서버 설정 CF_ACCOUNT_ID · CF_AI_TOKEN 이 있을 때만). 무료 플랜은 하루 양을 넘으면 요금 대신 거절해요
  const acc = deps.env('CF_ACCOUNT_ID'), tok = deps.env('CF_AI_TOKEN');
  if (acc && tok) {
    const cm = deps.env('CF_AI_MODEL') || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
    try {
      const r = await callCf(deps, acc, tok, cm, text, len, asJson);
      if (r.ok) { const out = done(r.text); if (out) return json({ ...out, model: cm }, 200, cors); last = 502; }
      else last = r.status;
    } catch (e) { console.log('ai-write', cm, 'error', String((e as Error)?.name || e)); last = 502; }
  }
  return json({ error: last === 429 ? 'busy' : 'upstream', status: last }, last === 429 ? 429 : 502, cors);
}
// ── 161차 (12-03 앤드류): AI 꾸미기. 사용자 글 · 감성 · 템플릿 낱말 → 색 번호 · 조절값 · 모션 · 효과 · 정렬 (JSON). 범위는 앱이 보내고, 앱이 한 번 더 잘라요
type Dz = { lang: string; text: string; mood: string; scene: { name: string; hint: string } | null; tpl: { name: string; desc: string; words: string[] }; parts: string[]; pal: string[]; params: { k: string; name: string; min: number; max: number; desc: string }[]; motions: { id: string; name: string }[]; effects: { id: string; name: string }[]; prev: string[]; cur: Record<string, unknown> };
function designIn(b: any, one: (v: unknown, n: number) => string): Dz {
  const arr = (v: unknown, n: number) => (Array.isArray(v) ? v : []).slice(0, n);
  const num = (v: unknown) => Number.isFinite(+(v as number)) ? +(v as number) : 0;
  return {
    lang: LANG[b?.lang] ? b.lang : 'ko', text: one(b?.text, 600), mood: one(b?.mood, 20),
    scene: b?.scene && one(b.scene.name, 20) ? { name: one(b.scene.name, 20), hint: one(b.scene.hint, 120) } : null,
    tpl: { name: one(b?.tpl?.name, 30), desc: one(b?.tpl?.desc, 200), words: arr(b?.tpl?.words, 8).map((x: unknown) => one(x, 20)).filter(Boolean) },
    parts: arr(b?.parts, 4).map((x: unknown) => one(x, 10)).filter((x: string) => ['color', 'motion', 'layout', 'effect'].includes(x)),
    pal: arr(b?.pal, 24).map((x: unknown) => one(x, 20)),
    params: arr(b?.params, 8).map((x: any) => ({ k: one(x?.k, 4), name: one(x?.name, 20), min: num(x?.min), max: num(x?.max), desc: one(x?.desc, 60) })).filter((x: any) => x.k && x.max > x.min),
    motions: arr(b?.motions, 20).map((x: any) => ({ id: one(x?.id, 12), name: one(x?.name, 20) })).filter((x: any) => x.id),
    effects: arr(b?.effects, 20).map((x: any) => ({ id: one(x?.id, 12), name: one(x?.name, 20) })),
    prev: arr(b?.prev, 3).map((x: unknown) => one(x, 200)), cur: typeof b?.cur === 'object' && b.cur ? b.cur : {},
  };
}
export function designPrompt(D: Dz) {
  const want = D.parts.length ? D.parts : ['color', 'motion', 'layout', 'effect'];
  return [
    `너는 일기 카드 앱의 아트 디렉터야. 아래 글을 읽고, '${D.tpl.name}' 아트 카드가 그 글의 분위기를 가장 잘 담도록 값을 골라 줘.`,
    D.tpl.desc ? `템플릿 느낌: ${D.tpl.desc}` : '', D.tpl.words.length ? `템플릿 낱말: ${D.tpl.words.join(', ')}` : '',
    `사용자 글: ${D.text || '(비어 있음 → 템플릿 낱말과 감성으로)'}`, D.mood ? `사용자가 고른 감성(가장 먼저 반영): ${D.mood}` : '',
    D.scene ? `사용자가 고른 장면 (글보다 먼저, 이 장면이 한눈에 보이게): ${D.scene.name} — ${D.scene.hint}` : '장면을 고르지 않았어요 → 글의 분위기에서 장면 하나를 떠올려 그 장면으로',
    `바꿀 것: ${want.join(', ')} (나머지는 지금 값 그대로 두려면 null)`,
    want.includes('color') ? `색 팔레트 (번호: 이름): ${D.pal.map((n, i) => `${i}: ${n}`).join(' / ')}` : '',
    (want.includes('layout') || want.includes('motion')) ? `조절값 (범위 안의 숫자): ${D.params.map(p => `${p.k} = ${p.name} [${p.min}~${p.max}] ${p.desc}`).join(' / ')}. 속도 키(s 또는 v)는 모션(motion), 나머지는 구도(layout). 정수 칸은 정수로` : '',
    want.includes('motion') ? `글 모션 id: ${D.motions.map(m => `${m.id}(${m.name})`).join(', ')}` : '',
    want.includes('effect') ? `글 효과 id: ${D.effects.map(m => `${m.id || '""'}(${m.name})`).join(', ')}` : '',
    want.includes('layout') ? '글 정렬 align: h = l|c|r, v = t|m|b' : '',
    `지금 값: ${JSON.stringify(D.cur).slice(0, 200)}`,
    D.prev.length ? `앞서 고른 것과 확실히 다르게: ${D.prev.join(' | ')}` : '',
    '고요한 글은 느리고 잔잔하게, 설레거나 경쾌한 글은 밝고 빠르게. 글자가 잘 읽히게 (어두운 바탕엔 밝은 글, 너무 화려한 조합은 피하기).',
    '조절값은 범위 가운데에 몰지 말고 양 끝까지 과감하게 써요. 지금 값과 비교해 각 값이 범위의 30% 이상 달라지게 (장면이 그 끝을 원하면 끝까지).',
    `이번 변주: ${['흐름을 가장 크게', '방울 수를 가장 다르게', '속도를 가장 다르게', '무늬 크기감을 가장 다르게', '방울 크기를 가장 다르게'][Math.floor(Math.random() * 5)]}`,
    `JSON 하나만, 다른 말 없이: {"pal": 번호|null, "params": {"키": 숫자}|null, "tmo": "id"|null, "tfx": "id"|null, "align": {"h":"","v":""}|null, "why": "${LANG[D.lang]}로 12자 이내 한 줄 이유"}`,
  ].filter(Boolean).join('\n');
}
export function designOut(raw: string, D: Dz) {
  let j: any; try { j = JSON.parse(raw.replace(/^```(json)?|```$/g, '').trim()); } catch { const m = raw.match(/\{[\s\S]*\}/); if (!m) return null; try { j = JSON.parse(m[0]); } catch { return null; } }
  if (!j || typeof j !== 'object') return null;
  const out: Record<string, unknown> = {};
  if (Number.isInteger(j.pal) && j.pal >= 0 && j.pal < D.pal.length) out.pal = j.pal;
  if (j.params && typeof j.params === 'object') { const P: Record<string, number> = {}; for (const p of D.params) { const v = +j.params[p.k]; if (Number.isFinite(v)) P[p.k] = Math.min(p.max, Math.max(p.min, v)); } if (Object.keys(P).length) out.params = P; }
  if (typeof j.tmo === 'string' && D.motions.some(m => m.id === j.tmo)) out.tmo = j.tmo;
  if (typeof j.tfx === 'string' && D.effects.some(m => m.id === j.tfx)) out.tfx = j.tfx;
  if (j.align && ['l', 'c', 'r'].includes(j.align.h) && ['t', 'm', 'b'].includes(j.align.v)) out.align = { h: j.align.h, v: j.align.v };
  if (typeof j.why === 'string') out.why = j.why.slice(0, 30);
  return Object.keys(out).length ? out : null;
}
const json = (b: unknown, status: number, h: Record<string, string>) => new Response(JSON.stringify(b), { status, headers: { ...h, 'content-type': 'application/json', 'cache-control': 'no-store' } });

// @ts-ignore Deno 실행 때만
if (typeof Deno !== 'undefined') Deno.serve(req => handle(req, { fetch, env: k => Deno.env.get(k) }));
