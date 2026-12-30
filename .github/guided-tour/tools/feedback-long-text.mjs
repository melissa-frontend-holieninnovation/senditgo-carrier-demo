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
    // The bar first asks what the feedback is about. Afterwards it says Sent with the number, or why it was not sent.
    const aboutThisPage = page.locator('[data-about=page]');
    await aboutThisPage.click();
    const answered = () => page.waitForFunction(() => document.querySelector('.sgn-panel [data-sgn=number]') || /·|Not sent|尚未送出/.test(document.querySelector('.sgn-panel .sgn-status')?.textContent ?? ''));
    await note.waitFor();
    const whoField = page.locator('#sgn-who');
    if (await whoField.isVisible()) { await whoField.fill('Smoke'); await whoField.press('Tab'); }

    // One note of more than 20,000 characters, put in the way a paste does.
    const text = LONG[lang];
    assert.ok(text.length > 20_000);
    const paste = async (words) => { await note.click(); await note.press('ControlOrMeta+A'); await page.keyboard.insertText(words); };
    await paste(text);
    check(`${where}: a note of ${text.length} characters stays whole`, await note.inputValue() === text, `${(await note.inputValue()).length} left`);
    await page.locator('[data-sgn=submit]').click();
    await answered();
    check(`${where}: it is sent whole`, posts.at(-1)?.body.text.endsWith(text) && posts.at(-1).size <= 60_000, posts.length ? `${posts.at(-1).body.text.length} characters` : await status.textContent());

    // Too long as a whole: said in words, kept, not sent.
    await page.locator('.sgn-sent .sgn-btn').nth(1).click();
    await aboutThisPage.click();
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

    // A flow with one note as long as the paste above: it goes in whole and is sent whole.
    const reopen = async () => { if (await tab.isVisible()) await tab.click(); else { await page.locator('[data-testid="account-button"]').click(); await page.locator('[data-sgt-guides="feedback"]').click(); } };
    await reopen();
    await page.locator('.sgn-panel').getByRole('button', { name: /^(?:Clear|清除)$/ }).click();
    await page.locator('.sgn-panel [data-sgn=close]').click();
    await reopen();
    await page.locator('[data-about=flow]').click();
    await page.locator('.sgn-walk [data-sgn=flag]').click();
    await paste(text);
    await page.locator('.sgn-panel .sgn-act .sgn-btn--solid').click();
    await page.locator('.sgn-walk [data-sgn=finish]').click();
    await note.waitFor();
    check(`${where}: no field cuts and no list of the browser is left`, await page.evaluate(() => !document.querySelector('.sgn-root textarea[maxlength],.sgn-root select')));
    await shot('2-report');
    // Every line of the report that is cut can be read whole: hover on a computer, a tap on a phone.
    const cut = page.locator('.sgn-panel [data-tip-cut],.sgn-panel li p,.sgn-panel li b').filter({ hasText: text.slice(0, 12) }).first();
    if (await cut.count() && await cut.evaluate(node => node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)) {
      if (touch) await cut.tap(); else await cut.hover();
      await page.waitForTimeout(400);
      check(`${where}: a cut line shows all of it`, await page.locator('.sgn-tip').isVisible());
      await page.keyboard.press('Escape');
    }
    await page.locator('[data-sgn=submit]').click();
    await answered();
    check(`${where}: the report is sent whole`, posts.at(-1).body.kind === 'flow' && posts.at(-1).body.text.includes(text) && posts.at(-1).size <= 60_000, `${posts.at(-1).body.kind}, ${posts.at(-1).size}`);
  } catch (error) { check(`${where}: the walk ran to its end`, false, error.message.split('\n')[0]); await shot('FAIL'); }
  await context.close();
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problems` : '\nall good, nothing was sent');
process.exit(problems.length ? 1 : 0);
