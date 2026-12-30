// The new start window: hello, the three newest guides, three ways on, and where to find the guides again.
// It opens by itself once for each browser on Home, and at any time with ?guide-start=new (in Chinese with &guide-lang=zh-TW). ?guide-start=no keeps it away, for checks.
import { localeOf, stepsOf } from './engine.js';
import { registerGuideNode } from './guard.js';
import { answerWelcome, welcomeAnswered } from './progress.js';
import { tours } from './tours/index.js';

/** The newest guides, the first one is what "Show me what's new" opens. */
export const NEW_GUIDES = [
  { id: 'replan-orders', icon: '<path d="M4 7h11l-3-3M20 17H9l3 3"/><circle cx="19" cy="7" r="1.6"/><circle cx="5" cy="17" r="1.6"/>', en: ['Move orders to another driver', 'Pick the orders on the map and choose who takes over. You see the change before you assign.'], 'zh-TW': ['把訂單改給其他司機', '在地圖上點選訂單、選擇接手的司機，指派前先看到變更。'] },
  { id: 'roster-auto-assign', icon: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>', en: ['Fill the roster', 'Auto-Assign suggests who can work each shift. You check it first.'], 'zh-TW': ['更快排好班表', '自動指派會建議每個班別的合適人選，由您先確認。'] },
  { id: 'route-planning', icon: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>', en: ['Add a shift to a delivery area', 'Set the area and its shift in one place. You can save them for later.'], 'zh-TW': ['為配送區域新增班別', '在同一個地方設定區域和班別，也可以先儲存，稍後再完成。'] },
];
export const START_WORDS = {
  en: { hi: 'Hello! Here’s what’s new', sub: 'Three new guides for dispatchers.', go: 'Show Me What’s New', all: 'All Chapters', no: 'Not Now', steps: (n) => `${n} steps`, where: 'Find this guide again any time', how: 'Select your initials at the top right, then **Guides and tours**.', menu: ['Guides and tours', 'Profile', 'Sign Out'], narrow: 'The guides need a wider window: open this demo on a computer.' },
  'zh-TW': { hi: '您好！來看看有什麼新功能', sub: '三項讓調度更輕鬆的功能。', go: '看看新功能', all: '所有章節', no: '稍後再看', steps: (n) => `${n} 個步驟`, where: '隨時都能再打開導覽', how: '按右上角的姓名縮寫，再選擇**導覽與教學**。', menu: ['導覽與教學', '個人資料', '登出'], narrow: '導覽需要較寬的視窗，請在電腦上開啟這個展示。' },
};
const VAN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 256" aria-hidden="true"><g stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path fill="none" stroke="#B8DBFF" d="M27 174Q156 -79 289 174M31 176H288M82 91V176M112 64V176M144 49V176M176 49V176M208 65V176M239 96V176"/><path fill="#B8DBFF" d="M28 180L33 111H52L57 180ZM261 180L266 111H284L289 180Z"/><path fill="none" stroke="#B8DBFF" d="M18 224H302M52 237H81M97 237H188"/><g transform="translate(8 11)"><path fill="#007FFF" d="M35 171L48 117Q50 107 60 107H168Q178 107 178 117V187H35Z"/><path fill="#003DF2" d="M38 159L91 107H160L76 191H35Z"/><path fill="#003DF2" d="M35 169H178V191H35Z"/><path fill="#007FFF" d="M178 123H210Q217 123 222 130L241 155 264 164Q270 166 270 175V191H178Z"/><path fill="#0D1F3C" d="M190 134H211L228 157H190Z"/><path fill="#D5EBFF" d="M210 134H212L229 157H200Z"/><path fill="#D5EBFF" d="M189 166H202V172H189ZM252 170H264V177H252Z"/><path fill="#00FFE1" d="M39 156H49V170H36Z"/><rect x="30" y="185" width="245" height="10" rx="4" fill="#0D1F3C"/><circle cx="79" cy="188" r="22" fill="#D5EBFF"/><circle cx="79" cy="188" r="18" fill="#0D1F3C"/><circle cx="79" cy="188" r="8" fill="#7DB9FF"/><circle cx="229" cy="188" r="22" fill="#D5EBFF"/><circle cx="229" cy="188" r="18" fill="#0D1F3C"/><circle cx="229" cy="188" r="8" fill="#7DB9FF"/><rect x="90" y="117" width="78" height="60" rx="4" fill="#D5EBFF"/><path fill="#0D1F3C" d="M98 125H160V169H98Z"/><path fill="#7DB9FF" d="M98 169L111 153H149L160 169Z"/><path fill="#007FFF" d="M98 125L111 136V153L98 169Z"/><g transform="translate(51 124) scale(.86)"><g transform="translate(0 0)"><path fill="#FFFFFF" d="M9 0H34V25L25 34V9H0Z"/></g></g></g></g></svg>`;
const STYLE = `
.sgs{position:fixed;inset:0;z-index:2147482800;display:grid;place-items:center;overflow:auto;padding:12px;background:rgba(7,17,32,.45);font:15px/1.5 var(--font-ui,'Inter Variable',Inter,system-ui,sans-serif),'PingFang TC','Microsoft JhengHei';color:#0b1b36}
.sgs *{box-sizing:border-box;margin:0}
.sgs-card{width:min(880px,100%);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 24px 64px rgba(7,17,32,.35)}
.sgs-top{position:relative;min-height:156px;padding:32px 260px 30px 32px;background:#033be9;color:#fff}
.sgs-top h2{font:italic 800 34px/1.2 var(--font-display,Saira),Inter,sans-serif;font-stretch:125%;color:#fff;letter-spacing:0}.sgs-top p{margin-top:8px;font-size:16px}
.sgs:lang(zh) h2{font:700 32px/1.3 Inter,'PingFang TC','Microsoft JhengHei',sans-serif;font-style:normal!important}.sgs-top h2{text-wrap:balance}
.sgs-top svg{position:absolute;right:28px;bottom:0;width:190px;height:auto}
.sgs-body{padding:24px 32px}.sgs-new{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.sgs-one{display:flex;flex-direction:column;align-items:flex-start;border:1px solid #c9d6ea;border-radius:12px;padding:16px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer}.sgs-one:hover{border-color:#033be9}
.sgs-one svg{width:32px;height:32px;padding:5px;border-radius:8px;background:#dcebff;stroke:#033be9;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sgs-one b{display:block;margin-top:10px;font-size:16px;line-height:1.35}.sgs-one span{display:block;margin-top:4px;color:#3f4f6b;font-size:14px;line-height:1.45}.sgs-one small{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:auto;padding-top:12px;color:#033be9;font-weight:600;font-size:13px}.sgs-one small::after{content:"›";font-size:20px;line-height:1}
.sgs-act{display:flex;align-items:center;gap:12px;margin-top:22px}
.sgs-act button{min-height:44px;padding:0 20px;border:1px solid #033be9;border-radius:8px;background:#fff;color:#033be9;font:italic 700 15px/1.3 var(--font-display,Saira),Inter,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:.6px;white-space:nowrap;cursor:pointer}
.sgs:lang(zh) .sgs-act button{font:600 15px/1.3 Inter,'PingFang TC','Microsoft JhengHei',sans-serif;letter-spacing:0}
.sgs-act .sgs-main{background:#033be9;color:#fff}.sgs .sgs-act .sgs-no{margin-left:auto;border-color:transparent;color:#3f4f6b;font:600 15px/1.3 Inter,'PingFang TC','Microsoft JhengHei',sans-serif;text-transform:none;letter-spacing:0}
.sgs-narrow{margin-top:12px;color:#3f4f6b;font-size:14px}
.sgs-where{display:flex;align-items:center;gap:20px;padding:16px 32px;border-top:1px solid #c9d6ea;background:#eef4ff}.sgs-where strong{display:block}.sgs-where p{color:#3f4f6b;font-size:14px}
.sgs-mini{position:relative;flex:none;width:190px;height:86px;border:1px solid #c9d6ea;border-radius:8px;background:#fff;overflow:hidden}
.sgs-mini i{position:absolute;right:8px;top:6px;width:26px;height:22px;border:2px solid #033be9;border-radius:6px;background:#dcebff;font:700 10px/18px Inter,sans-serif;text-align:center;box-shadow:0 0 0 3px rgba(3,59,233,.18)}
.sgs-mini u{position:absolute;right:8px;top:34px;width:120px;border:1px solid #c9d6ea;border-radius:6px;background:#fff;text-decoration:none;font:500 9px/14px Inter,'PingFang TC',sans-serif;overflow:hidden}.sgs-mini u span{display:block;padding:0 6px;color:#5f6e87;white-space:nowrap}.sgs-mini u span:first-child{background:#033be9;color:#fff;font-weight:700}
.sgs button:focus-visible{outline:3px solid #7db9ff;outline-offset:2px}
@media (max-width:760px){.sgs-top{min-height:0;padding:20px 116px 18px 16px}.sgs-top h2{font-size:24px}.sgs:lang(zh) h2{font-size:20px}.sgs-top p{font-size:14px}.sgs-top svg{right:4px;width:104px}
.sgs-body{padding:14px 16px 16px}.sgs-new{grid-template-columns:1fr;gap:8px}.sgs-one{display:grid;grid-template-columns:32px 1fr;column-gap:12px;padding:10px 12px}.sgs-one svg{grid-row:1/3}.sgs-one b{margin:0;font-size:15px}.sgs-one small{display:none}
.sgs-act{display:grid;grid-template-columns:auto auto;gap:8px;margin-top:14px}.sgs-act button{padding:0 10px;font-size:13px}.sgs .sgs-act .sgs-no{grid-column:1/-1;margin:0;font-size:14px}.sgs-where{gap:12px;padding:12px 16px}.sgs-mini{width:112px;height:84px}.sgs-mini u{width:94px}}
`;
const escape = (text) => String(text).replace(/[&<>]/g, (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[sign]);

export const wantsStartWindow = (search, win) => {
  const asked = new URLSearchParams(search).get('guide-start');
  return asked === 'new' || (asked !== 'no' && Boolean(win) && !welcomeAnswered(win));
};

export function showStartWindow(win, { start, openAll }) {
  const doc = win.document;
  const lang = new URLSearchParams(win.location.search).get('guide-lang') || doc.documentElement.lang;
  const locale = localeOf(lang);
  const W = START_WORDS[locale];
  const root = doc.createElement('div');
  root.className = 'sgs';
  root.lang = locale;
  root.setAttribute('translate', 'no');
  root.setAttribute('data-sgt-guides', 'start');
  const initials = doc.querySelector('[data-testid="account-button"]')?.textContent.trim().slice(0, 3) || 'CM';
  root.innerHTML = `<style>${STYLE}</style><div class="sgs-card" role="dialog" aria-modal="true" aria-labelledby="sgs-title">` +
    `<div class="sgs-top"><h2 id="sgs-title">${W.hi}</h2><p>${W.sub}</p>${VAN}</div><div class="sgs-body"><div class="sgs-new">${NEW_GUIDES.map((item) => {
      const [name, text] = item[locale];
      return `<button type="button" class="sgs-one" data-guide="${item.id}"><svg viewBox="0 0 24 24" aria-hidden="true">${item.icon}</svg><b>${name}</b><span>${text}</span><small>${W.steps(stepsOf(tours.find((tour) => tour.id === item.id)))}</small></button>`;
    }).join('')}</div><div class="sgs-act"><button type="button" class="sgs-main" data-sgg="whatsnew">${W.go}</button><button type="button" data-sgg="all">${W.all}</button><button type="button" class="sgs-no" data-sgg="notnow">${W.no}</button></div>` +
    `${win.innerWidth < 1024 ? `<p class="sgs-narrow">${W.narrow}</p>` : ''}</div>` +
    `<div class="sgs-where"><div class="sgs-mini" aria-hidden="true"><i>${escape(initials)}</i><u>${W.menu.map((item) => `<span>${item}</span>`).join('')}</u></div><div><strong>${W.where}</strong><p>${W.how.replace(/\*\*(.+?)\*\*/, '<b>$1</b>')}</p></div></div></div>`;
  let unregister = () => {};
  const close = () => {
    answerWelcome(win);
    root.remove();
    unregister();
    doc.removeEventListener('keydown', onKey, true);
  };
  const account = () => doc.querySelector('[data-testid="account-button"]');
  function onKey(event) {
    // Feedback can be given about this window too: its own keys stay its own.
    if (event.target?.closest?.('.sgn-root')) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); account()?.focus({ preventScroll: true }); }
    if (event.key !== 'Tab') return;
    const stops = [...root.querySelectorAll('button')];
    const at = stops.indexOf(doc.activeElement);
    event.preventDefault();
    stops[(at + (event.shiftKey ? stops.length - 1 : 1) + (at < 0 && event.shiftKey ? 1 : 0)) % stops.length].focus();
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    close();
    if (button.dataset.guide) start(button.dataset.guide, 1);
    else if (button.dataset.sgg === 'whatsnew') start(NEW_GUIDES[0].id, 1);
    else if (button.dataset.sgg === 'all') openAll();
    else account()?.focus({ preventScroll: true });
  });
  doc.addEventListener('keydown', onKey, true);
  doc.body.append(root);
  unregister = registerGuideNode(root);
  root.querySelector('.sgs-main').focus({ preventScroll: true });
  return root;
}
