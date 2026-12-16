// 전체 템플릿 점검 (254차, 12-16): 모든 템플릿을 자동으로 열어 상세 · 쓰기 2/3 · 셔플 · 9:16 화면을 찍고, 페이지 오류를 모아요.
// 사용: (app 폴더에서 python3 -m http.server 8830 을 띄운 뒤) node tools/qa/allcheck.cjs [출력 폴더] [템플릿 id ...]
// 결과: <출력>/shots/<id>-{d,w,s,r}.jpg, <출력>/report.json (오류 · 시간). 모아보기는 tools/qa/sheet.py 로.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || '/tmp/allcheck', ONLY = process.argv.slice(3), BASE = process.env.QA_BASE || 'http://localhost:8830/new/';
const PAR = +(process.env.QA_PAR || 3);
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p0 = await b.newPage(); await p0.goto(BASE + 'version.txt');
  let ids = await p0.evaluate(async () => (await import('/new/js/templates.js')).TEMPLATES.map(t => [t.id, t.kind, t.name]));
  await p0.close(); if (ONLY.length) ids = ids.filter(t => ONLY.includes(t[0]));
  const rep = []; let k = 0;
  const one = async (pg, [id, kind, name]) => {
    const errs = [], t0 = Date.now(); const on = e => errs.push(String(e.message || e).slice(0, 200));
    pg.on('pageerror', on);
    const shot = async s => pg.screenshot({ path: path.join(OUT, 'shots', `${id}-${s}.jpg`), type: 'jpeg', quality: 70, clip: { x: 0, y: 90, width: 390, height: 440 } });
    const tap = async txt => pg.evaluate(x => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === x)?.click(), txt);
    try {
      await pg.evaluate(i => { location.hash = '#/ti/' + i; }, id); await pg.waitForTimeout(2500); await shot('d');
      await pg.evaluate(i => { location.hash = '#/write/t-' + i; }, id); await pg.waitForTimeout(2200);
      await pg.mouse.click(195, 190); await pg.keyboard.type('오늘의 숫자는 조용했다'); await pg.mouse.click(195, 300); await pg.keyboard.type('천천히 걸었다. 바람이 좋았다.');
      await tap('다음'); await pg.waitForTimeout(2200); await shot('w');
      await pg.evaluate(() => document.querySelector('[data-t=fx]')?.click()); await pg.waitForTimeout(400);
      await pg.evaluate(() => document.querySelector('[data-i=shuf]')?.click()); await pg.waitForTimeout(1500); await shot('s');
      await pg.evaluate(() => document.querySelector('[data-t=ratio]')?.click()); await pg.waitForTimeout(400);
      await pg.evaluate(() => [...document.querySelectorAll('button')].find(b => /9:16/.test(b.textContent))?.click()); await pg.waitForTimeout(1500); await shot('r');
      await pg.evaluate(() => document.querySelector('.wtop .x, [aria-label=닫기]')?.click()); await pg.waitForTimeout(300);
    } catch (e) { errs.push('RUN ' + e.message.slice(0, 200)); }
    pg.off('pageerror', on);
    rep.push({ id, kind, name, errs, ms: Date.now() - t0 }); console.log(++k + '/' + ids.length, id, errs.length ? 'ERR ' + errs[0] : 'ok');
  };
  const q = ids.slice();
  await Promise.all([...Array(PAR)].map(async () => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul' }), pg = await ctx.newPage();
    pg.on('dialog', d => d.dismiss()); await pg.goto(BASE + '#/'); await pg.waitForTimeout(2500);
    while (q.length) await one(pg, q.shift());
    await ctx.close();
  }));
  rep.sort((a, b) => a.id < b.id ? -1 : 1);
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1));
  console.log('errors:', rep.filter(r => r.errs.length).map(r => r.id).join(' ') || 'none');
  await b.close();
})();
