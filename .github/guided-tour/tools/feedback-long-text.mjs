// Long feedback and cut lines, in a real browser: nothing typed is cut, what is too long as a whole is said in plain words and kept,
// and every line that is cut shows all of it on hover, on keyboard focus and on a tap. Nothing is sent: the receiver is answered here.
// PLAYWRIGHT_FROM=<package.json of a project with playwright> node feedback-long-text.mjs <page address> [folder for pictures]   (WIDTH=390 for one size only)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const address = process.argv[2];
const shots = process.argv[3] || '';
if (!address) { console.error('usage: feedback-long-text.mjs <page address> [folder for pictures]'); process.exit(2); }
const load = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
let playwright;
try { playwright = load('playwright'); } catch { playwright = load('playwright-core'); }
if (shots) mkdirSync(shots, { recursive: true });
const LONG = {
  en: `${'The price is missing on the second line, so I cannot tell what the customer pays. '.repeat(248).trim()} END`,
  'zh-TW': `${'第二行沒有顯示價格，我看不出客戶要付多少錢。'.repeat(920)}結束`,
};
const options = process.env.CHROME ? { channel: process.env.CHROME } : {};
const browser = await playwright.chromium.launch({ headless: true, ...options });
const problems = [];
const check = (name, good, more = '') => { if (!good) problems.push(`${name}${more ? `: ${more}` : ''}`); console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${good || !more ? '' : ` · ${more}`}`); };

for (const [width, height, touch] of [[1920, 873, false], [390, 844, true]].filter(([w]) => !process.env.WIDTH || +process.env.WIDTH === w)) for (const lang of ['en', 'zh-TW']) {
  const where = `${width} x ${height} ${lang}`;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  const posts = [];
  await context.route(/review-feedback-receiver|\/feedback$/, async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const body = JSON.parse(route.request().postData());
    if (body.kind !== 'fault') posts.push({ body, size: route.request().postData().length });
    return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: JSON.stringify({ receipt: body.id.slice(0, 13) }) });
  });
  const page = await context.newPage();
  const shot = async (name) => { if (shots) await page.screenshot({ path: join(shots, `${width}-${lang}-${name}.png`) }); };
  try {
    await page.goto(address, { waitUntil: 'load' });
    await page.locator('.sgn-bar button').waitFor({ state: 'attached' });
    await page.evaluate((value) => { const set = () => { if (document.documentElement.lang !== value) document.documentElement.lang = value; }; set(); setInterval(set, 50); }, lang);
    await page.waitForFunction(value => document.querySelector('.sgn-root').lang === value, lang);
    await page.waitForTimeout(900);
    await shot('0-first-visit');
    const tab = page.locator('.sgn-bar button');
    const visible = await tab.isVisible();
    if (visible) await tab.click(); else {
      // A site may keep the tab off a phone's screen and offer Feedback in its own menu.
      await page.locator('[data-testid="account-button"]').click();
      await page.locator('[data-sgt-guides="feedback"]').click();
    }
    console.log(`     ${where}: the Feedback tab is ${visible ? 'on the page' : 'not on the page, opened from the account menu'}`);
    const note = page.locator('#sgn-note');
    const status = page.locator('.sgn-panel .sgn-status');
    await note.waitFor();
    const whoField = page.locator('#sgn-who');
    if (await whoField.count()) { await whoField.fill('Smoke'); await whoField.press('Tab'); }

    // One note of more than 20,000 characters, put in the way a paste does.
    const text = LONG[lang];
    assert.ok(text.length > 20_000);
    const paste = async (words) => { await note.click(); await note.press('ControlOrMeta+A'); await page.keyboard.insertText(words); };
    await paste(text);
    check(`${where}: a note of ${text.length} characters stays whole`, await note.inputValue() === text, `${(await note.inputValue()).length} left`);
    const key = await page.evaluate(() => Object.keys(localStorage).find(name => name.startsWith('sgn-feedback-2')));
    await page.locator('[data-sgn=submit]').click();
    await page.waitForFunction(() => /·|Not sent|尚未送出/.test(document.querySelector('.sgn-panel .sgn-status')?.textContent ?? ''));
    check(`${where}: it is sent whole`, posts.at(-1)?.body.text.endsWith(text) && posts.at(-1).size <= 60_000, posts.length ? `${posts.at(-1).body.text.length} characters` : await status.textContent());

    // Too long as a whole: said in words, kept, not sent.
    const before = posts.length;
    const huge = `${text}\n${text}`;
    await paste(huge);
    const early = await status.textContent();
    check(`${where}: said while typing`, /too long to send at once|內容太長，無法一次送出/i.test(early), early);
    await page.locator('[data-sgn=submit]').click();
    await page.waitForTimeout(400);
    const words = await status.textContent();
    check(`${where}: too long is said in plain words`, /[\d,]{4,}/.test(words) && /too long to send at once|內容太長，無法一次送出/i.test(words), words);
    check(`${where}: and the text is kept`, await note.inputValue() === huge && posts.length === before);
    await status.scrollIntoViewIfNeeded();
    await shot('1-too-long');
    await page.reload({ waitUntil: 'load' });
    await page.locator('.sgn-root').waitFor({ state: 'attached' });
    check(`${where}: also after a reload`, await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('sgn-feedback-2')).map(key => JSON.parse(localStorage.getItem(key)).draft.text)[0]) === huge);

    // A walk with one long flag and long names, as they are kept in the browser.
    await page.evaluate(({ key, screen, textOf }) => {
      const path = location.pathname.replace(/(.)\/$/, '$1');
      const time = new Date().toISOString();
      const name = 'A control with a very long name that does not fit on one line of the list of marks, so that its end is cut off';
      const mark = n => ({ n, kind: 'button', text: `${name.slice(0, 39)}…`, full: name, path, section: 'Page', at: 0, scroll: 0, tall: 1, x: 10, y: 20, w: 30, h: 40, selector: 'body', anchor: 'body', dx: 0, dy: 0, film: '', part: '' });
      localStorage.setItem(key, JSON.stringify({
        draft: { text: 'Draft', marks: [mark(1), mark(2)], between: false, reason: '', step: 's1' },
        flow: { report: crypto.randomUUID(), run: crypto.randomUUID(), id: 'free', name: 'Free walk', created: time, time, gone: [], goneFlags: {}, steps: [{ id: 's1', screen, path, visit: 0, result: 'problem', resultTime: time }], flags: [{ number: 1, id: 'f1', stepId: 's1', note: textOf, marks: [], size: '1 x 1', scroll: 0, theme: 'light', local: time, edited: time }] },
      }));
    }, { key, screen: posts[0].body.section, textOf: text });
    await page.reload({ waitUntil: 'load' });
    await page.locator('.sgn-walk').waitFor();
    await page.evaluate((value) => { const set = () => { if (document.documentElement.lang !== value) document.documentElement.lang = value; }; set(); setInterval(set, 50); }, lang);
    await page.waitForFunction(value => document.querySelector('.sgn-root').lang === value, lang);
    await page.waitForTimeout(700);

    /** Every line of the tool that is cut now, and whether all of it can be read. */
    const cutLines = async (place) => {
      const lines = await page.evaluate(() => (document.querySelectorAll('[data-check]').forEach((node) => { delete node.dataset.check; }), [...document.querySelectorAll('.sgn-root :not(style,textarea,.sgn-live,.sgn-tip)')].filter((node) => {
        const style = getComputedStyle(node);
        return node.getClientRects().length && node.textContent.trim() && style.overflowX === 'hidden' && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1);
      }).map((node, index) => { node.dataset.check = index; return node.textContent; })));
      check(`${where}: ${place} has a cut line to look at`, lines.length > 0);
      for (const [index, whole] of lines.entries()) {
        const line = page.locator(`[data-check="${index}"]`);
        const tip = page.locator('.sgn-tip');
        const good = async (how) => {
          const seen = await tip.isVisible().catch(() => false);
          const box = seen ? await tip.boundingBox() : null;
          check(`${where}: ${place}, "${whole.slice(0, 18)}…" is whole on ${how}`, seen && await tip.textContent() === whole && box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, seen ? JSON.stringify(box) : 'no full text');
        };
        await line.scrollIntoViewIfNeeded();
        if (touch) { await line.tap(); await page.waitForTimeout(200); await good('a tap'); if (!index) await shot(`2-${place}-tap`); } else {
          await line.hover();
          await page.waitForTimeout(150);
          await good('hover');
          if (!index) await shot(`2-${place}-hover`);
          await page.mouse.move(width / 2, 5);
          await page.waitForTimeout(350);
          check(`${where}: ${place}, it goes away again`, !await tip.isVisible().catch(() => false));
        }
        const reached = await line.evaluate((node) => { document.activeElement?.blur(); return node.tabIndex >= 0; });
        await page.keyboard.press('Shift');
        await line.focus().catch(() => {});
        await page.waitForTimeout(150);
        if (reached) await good('keyboard focus'); else check(`${where}: ${place}, "${whole.slice(0, 18)}…" can be reached with the keyboard`, false);
        await page.keyboard.press('Escape');
        check(`${where}: ${place}, Escape closes only the full text`, !await tip.isVisible().catch(() => false) && await page.locator('.sgn-panel,.sgn-walk').filter({ visible: true }).count() > 0);
      }
    };
    // The names of our screens are short: a narrow line stands for a long name.
    const narrow = await page.addStyleTag({ content: '.sgn-walk .sgn-top b{max-width:58px}' });
    await cutLines('strip');
    await narrow.evaluate(node => node.remove());
    await page.locator('.sgn-walk [data-sgn=flag]').click();
    await cutLines('panel');
    await page.locator('.sgn-panel .sgn-act .sgn-btn--solid').click(); // the second flag goes in
    await page.locator('.sgn-walk [data-sgn=finish]').click();
    await cutLines('report');
    check(`${where}: no field cuts and no list of the browser is left`, await page.evaluate(() => !document.querySelector('.sgn-root textarea[maxlength],.sgn-root select')));
    const rows = await page.evaluate(() => [...document.querySelectorAll('.sgn-panel .sgn-row')].map(row => [...row.children].map(node => Math.round(node.getBoundingClientRect().top))).filter(row => row.length === 3));
    check(`${where}: the three answers stand side by side`, rows.length > 0 && rows.every(row => new Set(row).size === 1), JSON.stringify(rows));
    await page.locator('.sgn-panel').evaluate((node) => { node.scrollTop = 0; });
    await page.locator('[data-result=works]').first().click();
    check(`${where}: an answer can be changed in the report`, await page.locator('[data-result=works]').first().getAttribute('aria-pressed') === 'true');
    await shot('3-report');
    await page.locator('[data-sgn=submit]').click();
    await page.waitForFunction(() => /·|Not sent|尚未送出/.test(document.querySelector('.sgn-panel .sgn-status')?.textContent ?? ''));
    check(`${where}: the report is sent whole`, posts.at(-1).body.kind === 'flow' && posts.at(-1).body.text.includes(text) && posts.at(-1).size <= 60_000);
  } catch (error) { check(`${where}: the walk ran to its end`, false, error.message.split('\n')[0]); await shot('FAIL'); }
  await context.close();
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problems` : '\nall good, nothing was sent');
process.exit(problems.length ? 1 : 0);
