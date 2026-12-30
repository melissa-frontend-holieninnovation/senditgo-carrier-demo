// Which browser, device and page a report came from. One part for every page with a Feedback button, for the receiver and for the lists.
// It reads only what stands in FIELDS below. What a browser does not say is "unknown", never a guess.
export const UNKNOWN = 'unknown';
export const PARTS = {
  website: 'Website', shipper: 'Shipper', consignee: 'Consignee', guest: 'Guest tracking', customer: 'Customer pages', carrier: 'Carrier demo', fleet: 'Fleet Web',
  senditsell: 'SenditSell', driver: 'Driver App', review: 'Review page',
};
/** browser: a normal window or tab. installed: opened from its own icon. in-app: a page shown inside another app. our-app: inside the driver app. */
export const KINDS = ['browser', 'installed', 'in-app', 'our-app', UNKNOWN];
export const DEVICES = ['phone', 'tablet', 'computer', UNKNOWN];
const SYSTEMS = ['iOS', 'iPadOS', 'Android', 'macOS', 'Windows', 'ChromeOS', 'Linux', UNKNOWN];
const WEBVIEW = 'Android web view';
const APPLE_VIEW = 'Apple web view';
export const BROWSERS = ['Safari', 'Chrome', 'Edge', 'Firefox', 'Samsung Internet', 'Opera', 'Brave', 'Chromium', 'Electron', WEBVIEW, APPLE_VIEW, UNKNOWN];
/** Said at every form, in one sentence. */
export const NOTICE = {
  en: 'We add your browser, device, screen, language, time zone, page and its version, but no location or order details.',
  'zh-TW': '送出時會附上瀏覽器、裝置、螢幕、語言、時區、頁面與版本，不含位置或訂單內容。',
};

// ---------------------------------------------------------------- the browser's own words

/** Our apps name themselves at the end of the user agent, for example "SenditGo-Driver/3.6.79 (iOS)". */
const OURS = /\bSenditGo-Driver\/(\d+(?:\.\d+){0,3}) \((?:iOS|Android)\)/;
/** Messenger comes before Facebook: it uses Facebook's own words as well. */
const APPS = [
  ['LINE', /\bLine\/(\d+)/], ['Messenger', /\bFBAN\/Messenger|\bFB_IAB\/(?:Orca|MESSENGER)/], ['Instagram', /\bInstagram (\d+)/],
  ['Facebook', /\bFBA[NV]\/|\bFB_IAB\//], ['Teams', /\bTeams(?:Mobile)?(?:-(?:iOS|Android))?\/(\d+)/i],
  ['Outlook', /\bOutlook-(?:iOS|Android)\/(\d+)|\bMicrosoft Outlook (\d+)/], ['WeChat', /\bMicroMessenger\/(\d+)/], ['Google app', /\bGSA\/(\d+)/],
];
export const APP_NAMES = [...APPS.map(([name]) => name), PARTS.driver];
const BRANDS = [
  ['Edge', 'Microsoft Edge'], ['Samsung Internet', 'Samsung Internet'], ['Opera', 'Opera'], ['Brave', 'Brave'], ['Chrome', 'Google Chrome'],
  [WEBVIEW, 'Android WebView'], ['Chrome', 'HeadlessChrome'], ['Chromium', 'Chromium'],
];
const AGENTS = [
  ['Edge', /\bEdg(?:e|A|iOS)?\/(\d+)/], ['Samsung Internet', /\bSamsungBrowser\/(\d+)/], ['Opera', /\b(?:OPR|OPT|OPiOS)\/(\d+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/], ['Electron', /\bElectron\/(\d+)/],
];
const APPLE_TOUCH = /\((?:iPhone|iPod|iPad)\b/;
/** Browsers now always say these, whatever the real version is. */
const FROZEN = { iOS: /^18[._][67](?!\d)/, macOS: /^10[._]15(?!\d)/, Android: /^10$/ };
const major = value => /^\d{1,4}/.exec(String(value ?? ''))?.[0] ?? UNKNOWN;

function browserOf(ua, hints) {
  // A name of its own in the user agent is worth more than the engine's name in the hints.
  for (const [name, pattern] of AGENTS) {
    const found = pattern.exec(ua);
    if (found) return { name, version: found[1] };
  }
  const view = /; wv\).*Chrome\/(\d+)/.exec(ua);
  if (view) return { name: WEBVIEW, version: view[1] };
  const brands = Array.isArray(hints?.brands) ? hints.brands : [];
  for (const [name, brand] of BRANDS) {
    const found = brands.find(item => item?.brand === brand);
    if (found) return { name, version: major(found.version) };
  }
  const chrome = /(?:Chrome|CriOS)\/(\d+)/.exec(ua);
  if (chrome) return { name: 'Chrome', version: chrome[1] };
  const safari = /\bVersion\/(\d+)[\d.]* .*\bSafari\//.exec(ua);
  if (safari && !/Android/.test(ua)) return { name: 'Safari', version: safari[1] };
  if (/\((?:iPhone|iPod|iPad|Macintosh)\b.*AppleWebKit\//.test(ua)) return { name: APPLE_VIEW, version: UNKNOWN };
  return { name: UNKNOWN, version: UNKNOWN };
}

function systemOf(ua, hints, touch, short, browser) {
  const said = hints?.platform;
  // An iPad, and an iPhone asked for the desktop page, call themselves a Mac. No Mac has more than one touch point.
  const hidden = /\(Macintosh\b/.test(ua) && touch > 1 && said !== 'macOS';
  if (APPLE_TOUCH.test(ua) || hidden) {
    const name = /\(iPad\b/.test(ua) || (hidden && !(short > 0 && short < 600)) ? 'iPadOS' : 'iOS';
    const token = /\bOS (\d+[_\d]*) like Mac/.exec(ua)?.[1];
    if (token && !FROZEN.iOS.test(token)) return { name, version: major(token) };
    // Safari comes with the system and has the same number, so it still tells which one this is.
    return { name, version: browser.name === 'Safari' && +browser.version >= 13 ? browser.version : UNKNOWN };
  }
  // Without the number of touch points a Mac and an iPad say the same.
  if (touch === null && !said && /\(Macintosh\b/.test(ua) && browser.name === 'Safari') return { name: UNKNOWN, version: UNKNOWN };
  const full = hints?.platformVersion;
  if (said === 'Windows' || (!said && /\bWindows NT\b/.test(ua))) {
    const n = Number(major(full));
    if (full) return { name: 'Windows', version: n >= 13 ? '11' : n >= 1 && n <= 10 ? '10' : UNKNOWN };
    return { name: 'Windows', version: UNKNOWN }; // 10 and 11 say the same
  }
  if (said === 'Android' || (!said && /\bAndroid\b/.test(ua))) {
    const token = /\bAndroid (\d+(?:\.\d+)*)/.exec(ua)?.[1];
    return { name: 'Android', version: full ? major(full) : token && !(FROZEN.Android.test(token) && /Android 10; K\b/.test(ua)) ? major(token) : UNKNOWN };
  }
  if (said === 'macOS' || (!said && /\(Macintosh\b/.test(ua))) {
    const token = /\bMac OS X (\d+[._\d]*)/.exec(ua)?.[1];
    return { name: 'macOS', version: full ? major(full) : token && !FROZEN.macOS.test(token) ? major(token) : UNKNOWN };
  }
  if (/^Chrom(?:e|ium) OS$/.test(said ?? '') || (!said && /\bCrOS\b/.test(ua))) return { name: 'ChromeOS', version: UNKNOWN };
  // An Android phone or tablet asked for the desktop page says Linux as well.
  if (said === 'Linux' || (!said && /\bLinux\b/.test(ua))) return { name: touch === 0 ? 'Linux' : UNKNOWN, version: UNKNOWN };
  return { name: UNKNOWN, version: UNKNOWN };
}

function deviceOf(ua, hints, system) {
  if (system === 'iOS') return 'phone';
  if (system === 'iPadOS') return 'tablet';
  if (system === 'Android') {
    const forms = Array.isArray(hints?.formFactors) ? hints.formFactors : [];
    if (forms.includes('Tablet')) return 'tablet';
    return hints?.mobile || /\bMobile\b/.test(ua) ? 'phone' : 'tablet';
  }
  return system === UNKNOWN ? UNKNOWN : 'computer';
}

/** Pure, so every known browser can be tested. `short` is the shorter side of the screen, `touch` the number of touch points, null when nobody could ask. */
export function detect({ ua = '', hints = null, touch = 0, short = 0, installed = false }) {
  const browser = browserOf(ua, hints);
  const system = systemOf(ua, hints, touch, short, browser);
  const own = OURS.exec(ua);
  const found = own ? null : APPS.map(([name, pattern]) => [name, pattern.exec(ua)]).find(([, match]) => match);
  const view = browser.name === WEBVIEW || browser.name === APPLE_VIEW;
  const kind = own ? 'our-app' : found || view ? 'in-app' : installed ? 'installed' : browser.name === UNKNOWN ? UNKNOWN : 'browser';
  return {
    kind, app: own ? PARTS.driver : found?.[0] ?? (view ? UNKNOWN : ''), appVersion: own ? own[1] : found?.[1].slice(1).find(Boolean) ?? '',
    browser: browser.name, browserVersion: browser.version, system: system.name, systemVersion: system.version, device: deviceOf(ua, hints, system.name),
  };
}

// ---------------------------------------------------------------- what leaves the browser

const PLATFORM = /(?:^|\()(Macintosh; Intel Mac OS X [\d._]{2,12}|Windows NT [\d.]{2,5}(?:; Win64; x64|; WOW64)?|iPhone; CPU iPhone OS [\d_]{1,9} like Mac OS X|iPad; CPU OS [\d_]{1,9} like Mac OS X|(?:Linux; )?Android [\d.]{1,8}|X11; Linux x86_64|X11; CrOS)/;
const TOKENS = /\b(AppleWebKit|Version|HeadlessChrome|Chrome|CriOS|EdgA|EdgiOS|Edge?|SamsungBrowser|OPR|OPT|OPiOS|Firefox|FxiOS|Safari|Electron|Line|FBAN|FBAV|FB_IAB|Instagram|TeamsMobile-(?:iOS|Android)|Teams|Outlook-(?:iOS|Android)|Microsoft Outlook|MicroMessenger|GSA|SenditGo-Driver)[/ ](\d{1,6}(?:\.\d{1,12}){0,4}|(?:FBIOS|MessengerForiOS|FB4A|Orca|MESSENGER)\b)/g;
/** The browser's own words for checking, put together again from known words only: no phone model, network, person or anything unknown. Reading its own answer again changes nothing. */
export function shortAgent(ua) {
  const text = String(ua ?? '').slice(0, 900);
  const words = [PLATFORM.exec(text)?.[1], /Android 10;? K\b/.test(text) && 'K', /;? wv\b/.test(text) && 'wv', /\bMobile\b/.test(text) && 'Mobile', ...[...text.matchAll(TOKENS)].map(found => `${found[1]}/${found[2]}`)];
  return words.filter(Boolean).join(' ').slice(0, 220);
}
const ENGINE = 'Chromium';
export const shortHints = (hints) => {
  if (!hints) return '';
  const known = [...BRANDS.map(([, brand]) => brand), ENGINE];
  const brands = (hints.brands ?? []).filter(item => known.includes(item?.brand)).map(item => `${item.brand} ${major(item.version)}`);
  return [[...new Set(brands)].join(', '), /^(?:Windows|macOS|Android|Linux|Chrom(?:e|ium) OS|iOS)$/.test(hints.platform ?? '') ? hints.platform : '', number(hints.platformVersion) === UNKNOWN ? '' : number(hints.platformVersion), hints.mobile === true ? 'mobile' : '',
    ...(hints.formFactors ?? []).filter(form => ['Desktop', 'Automotive', 'Mobile', 'Tablet', 'XR', 'EInk', 'Watch', 'Foldable'].includes(form))].filter(Boolean).join(' · ').slice(0, 160);
};
const HINTS = /^[A-Za-z0-9 ,.·]{0,160}$/;

/** The words our own pages use in their addresses. Everything else could be an order, a tracking code or a person, so it becomes ":id". */
const PAGE_WORDS = new Set(('api v1 v2 graphql assets static public feedback tms-official-web-preview front-page contact privacy-policy design-review company about install account-deletion data-safety walkthrough '
  + 'customer-pages screens orders orders-attention orders-search orders-import new-day new-day-calendar new-day-sent new-order new-order-size new-order-warehouse new-order-warehouse-other billing billing-states receiver receiver-proof guest track portal '
  + 'senditgo-carrier-demo senditgo-fleet-demo demo run-management route-planning order-management run-sheets order-status roster driver-leave insight action fleets notification permissions profile settings geo sam-review '
  + 'login auth setup units-of-measure vehicle-age governance vendors add edit customers categories contacts products scn product-taxonomy sales-orders claims purchase-orders demand-pool occ shipments shipping-notices goods-receipts stock-ledger finance accounting-integration reorder policy receipt-match invoices ap ar gl pricing simulator engines costing dev address-autocomplete reports workstreams senditsell '
  + 'fleet inject delivery review-item __fleet_review list schedule drivers driver vehicles vehicle depots warehouses company-setup roles users unallocated-orders route-import register '
  + 'sam sam-day sam-people website-guide areas shifts start address-problems correct-address routes plan tell-sam change-run driver-out van-late evening').split(' '));
/** A page address that can be kept: no query, no hash, and only words from the list above. */
export function safeAddress(path) {
  const pieces = String(path ?? '').split(/[?#]/)[0].replace(/\/index\.html$/, '/').split('/').filter(Boolean).slice(0, 12);
  return `/${pieces.map(piece => (PAGE_WORDS.has(piece) ? piece : ':id')).join('/')}`;
}

const STEPS = [25, 33, 50, 67, 75, 80, 85, 90, 100, 110, 115, 125, 150, 175, 200, 250, 300, 400, 500];
/** The browser's zoom in percent. A side bar changes the same numbers, so only a real zoom step counts. */
export function zoomOf({ device, outer, inner, pinch, density }) {
  if (pinch > 1.01) return Math.round(pinch * 100);
  if (device !== 'computer' || !(outer > 0) || !(inner > 0)) return device === 'phone' || device === 'tablet' ? 100 : UNKNOWN;
  const percent = (outer / inner) * 100;
  const step = STEPS.find(one => Math.abs(one - percent) / one < 0.02);
  if (!step || step === 100) return step ?? UNKNOWN;
  // Real zoom changes the pixel density as well, a side bar does not.
  const plain = (density / step) * 100;
  return [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3].some(one => Math.abs(one - plain) < 0.03) ? step : UNKNOWN;
}

/** Everything about this moment. The page gives part, version, language and theme; nobody is asked for anything. */
export async function readFacts(win, { part, version, language, theme, path }) {
  const nav = win.navigator;
  const data = nav.userAgentData;
  let hints = null;
  if (data) {
    let more = {};
    // Two of the seven details that a page may ask for. Never the model.
    try { more = await Promise.race([data.getHighEntropyValues(['platformVersion', 'formFactors']), new Promise(done => win.setTimeout(done, 700, {}))]); } catch { /* the short answer is enough */ }
    hints = { brands: data.brands, mobile: data.mobile, platform: data.platform, platformVersion: more.platformVersion, formFactors: more.formFactors };
  }
  const media = query => Boolean(win.matchMedia?.(query).matches);
  const touch = nav.maxTouchPoints ?? 0;
  const { width = 0, height = 0 } = win.screen ?? {};
  const installed = nav.standalone === true || ['standalone', 'minimal-ui', 'window-controls-overlay'].some(mode => media(`(display-mode: ${mode})`));
  const found = detect({ ua: nav.userAgent, hints, touch, short: Math.min(width, height), installed });
  let zone = '';
  try { zone = win.Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* unknown */ }
  return clean({
    part, ...found, window: [win.innerWidth, win.innerHeight], screen: [width, height], density: Math.round((win.devicePixelRatio || 0) * 100) / 100,
    orientation: media('(orientation: portrait)') ? 'portrait' : 'landscape', zoom: zoomOf({ device: found.device, outer: win.outerWidth, inner: win.innerWidth, pinch: win.visualViewport?.scale, density: win.devicePixelRatio }),
    touch: nav.maxTouchPoints === undefined ? undefined : touch > 0, language, theme, page: path ?? win.location.pathname, version, online: nav.onLine, time: new Date().toISOString(), zone,
    agent: shortAgent(nav.userAgent), hints: shortHints(hints),
  });
}

// ---------------------------------------------------------------- the same checks in the page and in the receiver

const among = (list, value) => (list.includes(value) ? value : UNKNOWN);
const number = value => (/^\d{1,4}(?:\.\d{1,6}){0,3}$/.test(String(value ?? '')) ? String(value) : UNKNOWN);
const pair = (value) => {
  const ok = Array.isArray(value) && value.length === 2 && value.every(side => Number.isFinite(side) && side > 0 && side < 20000);
  return ok ? value.map(Math.round) : null;
};
const yesNo = value => (value === true || value === false ? value : UNKNOWN);
/** The first figures of a commit, a build's file name, a plain number or a release number. */
const VERSION = /^(?:[0-9a-f]{7,40}|index-[\w-]{6,12}(?:\.js)?|\d{1,4}|v?\d{1,3}\.\d{1,3}\.\d{1,3}(?:-beta\.\d{1,3})?)$/;
const realZone = (zone) => {
  if (typeof zone !== 'string' || zone.length > 40 || !/^[A-Z][\w+-]*(?:\/[\w+-]+){0,2}$/.test(zone)) return UNKNOWN;
  try { return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone; } catch { return UNKNOWN; }
};
const knownHints = text => text.split(/ · |, /).every(piece => !piece || /^(?:Windows|macOS|Android|Linux|Chrom(?:e|ium) OS|iOS|mobile|Desktop|Automotive|Mobile|Tablet|XR|EInk|Watch|Foldable|\d{1,4}(?:\.\d{1,6}){0,3})$/.test(piece) || BRANDS.some(([, brand]) => piece.startsWith(`${brand} `) && /^\d{1,4}$|^unknown$/.test(piece.slice(brand.length + 1))));
/** Keeps only what is listed here, each in its own narrow form. Whatever else a sender adds is gone. */
export function clean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const when = new Date(typeof raw.time === 'string' ? raw.time : NaN);
  const kind = among(KINDS, raw.kind);
  return {
    part: Object.hasOwn(PARTS, String(raw.part)) ? raw.part : UNKNOWN, kind, app: kind === 'in-app' || kind === 'our-app' ? among(APP_NAMES, raw.app) : '',
    appVersion: number(raw.appVersion) === UNKNOWN ? '' : number(raw.appVersion),
    browser: among(BROWSERS, raw.browser), browserVersion: number(raw.browserVersion), system: among(SYSTEMS, raw.system), systemVersion: number(raw.systemVersion),
    device: among(DEVICES, raw.device), window: pair(raw.window), screen: pair(raw.screen), density: raw.density > 0 && raw.density < 10 ? Math.round(raw.density * 100) / 100 : UNKNOWN,
    orientation: among(['portrait', 'landscape'], raw.orientation), zoom: raw.zoom >= 25 && raw.zoom <= 1000 ? Math.round(raw.zoom) : UNKNOWN,
    touch: yesNo(raw.touch), language: among(['en', 'zh-TW'], raw.language), theme: among(['light', 'dark'], raw.theme),
    page: safeAddress(typeof raw.page === 'string' ? raw.page : ''), version: VERSION.test(String(raw.version ?? '')) ? String(raw.version) : UNKNOWN,
    online: yesNo(raw.online), time: Number.isNaN(+when) ? UNKNOWN : `${when.toISOString().slice(0, 16)}Z`,
    zone: realZone(raw.zone),
    agent: shortAgent(typeof raw.agent === 'string' ? raw.agent : ''), hints: typeof raw.hints === 'string' && HINTS.test(raw.hints) && knownHints(raw.hints) ? raw.hints : '',
  };
}

// ---------------------------------------------------------------- one readable line

const DEVICE_WORDS = { iOS: 'iPhone', iPadOS: 'iPad', macOS: 'Mac', Windows: 'Windows computer', ChromeOS: 'Chromebook', Linux: 'Linux computer' };
const withVersion = (name, version) => (version === UNKNOWN ? `${name} (version unknown)` : `${name} ${version}`);
export const deviceWord = f => (f.system === 'Android' ? (f.device === UNKNOWN ? 'Android device' : `Android ${f.device}`) : f.system === 'Linux' && f.device === UNKNOWN ? 'device unknown' : DEVICE_WORDS[f.system] ?? 'device unknown');
export const systemWord = f => (f.system === UNKNOWN ? 'system unknown' : withVersion(f.system, f.systemVersion));
export const browserWord = f => (f.browser === UNKNOWN ? 'browser unknown' : withVersion(f.browser, f.browserVersion));
export const openedWord = f => ({
  browser: '', installed: 'installed web app', 'in-app': f.app === UNKNOWN ? 'opened inside an app that gives no name' : `opened in ${f.app}`,
  'our-app': `inside the Driver App${f.appVersion ? ` ${f.appVersion}` : ''}`, [UNKNOWN]: '',
}[f.kind]);
/** For example: Consignee · iPhone, iOS 27 · Safari 27 · opened in LINE · 390 × 844 · 中文 · version a98d29d9d */
export function lineOf(f) {
  if (!f) return 'Browser and device: not sent';
  return [
    PARTS[f.part] ?? 'Page unknown', `${deviceWord(f)}, ${systemWord(f)}`, browserWord(f), openedWord(f), f.window ? `${f.window[0]} × ${f.window[1]}` : '',
    { en: 'English', 'zh-TW': '中文' }[f.language] ?? '', f.version === UNKNOWN ? 'version unknown' : `version ${f.version}`,
  ].filter(Boolean).join(' · ');
}
/** The rest, for the details of one report. */
export const detailOf = f => (f ? [
  `Screen: ${f.screen ? `${f.screen[0]} × ${f.screen[1]}` : UNKNOWN} · density ${f.density} · ${f.orientation} · zoom ${f.zoom === UNKNOWN ? UNKNOWN : `${f.zoom}%`} · ${f.touch === UNKNOWN ? 'touch unknown' : f.touch ? 'touch' : 'no touch'} · ${f.theme}`,
  `Page: ${f.page} · ${f.online === UNKNOWN ? 'connection unknown' : f.online ? 'online' : 'offline'} when written · ${f.time} · ${f.zone}`,
  `Browser's own words: ${[f.agent, f.hints].filter(Boolean).join(' | ') || UNKNOWN}`,
] : []);
