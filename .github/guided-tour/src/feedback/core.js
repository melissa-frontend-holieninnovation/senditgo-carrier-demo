// The words and the texts of the feedback tool. Nothing here touches the page, so all of it is tested on its own.
/** What a person types has no limit of its own. Only the whole report has one, the receiver's: see `tooMany` in send.js. */
export const TEXT_MAX = 60_000;
export const MARKS_MAX = 8;
export const STEPS_MAX = 60;
/** The refusals of the Carrier demo: no email address, credential or link in a feedback. */
export const REFUSED = /(?:bearer\s+|password\s*=|[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/|www\.|[\x00-\x08\x0b-\x1f])/i;
/** Nine or more figures that belong together are a phone number. A date is not. */
export const hasPhone = text => /(?:^|[^\w.])\+?\d(?:[ ()-]{0,2}\d){8,}(?!\w)/.test(String(text).replace(/\d{4}-\d\d-\d\d/g, ' · '));
export const RESULTS = ['works', 'problem', 'not-tested'];
/** Reasons between two steps. The app's starter knows four codes; the web's own go in `webReason`. */
export const REASONS = { 'tap-did-nothing': {}, 'wrong-screen': {}, 'too-many-steps': {}, 'lost-place': { code: 'other' }, slow: { code: 'other' }, other: {} };

export const WORDS = {
  en: {
    tab: 'Feedback', tabStep: n => `Step ${n}`, title: 'Submit feedback', modes: 'What to mark',
    spot: 'Mark a spot', area: 'Drag an area', whole: 'Whole screen',
    note: 'Your feedback', placeholder: 'What should change? With several marks you can write 1, 2, 3.',
    submit: 'Submit feedback', clear: 'Clear', close: 'Close',
    privacy: "Apart from your own name, please leave out names, phone numbers and other personal details.",
    quiet: 'Submit feedback sends it straight to the team.',
    retry: 'Retry', failed: 'Not sent. Your feedback is still here: check the connection and press Retry.', sent: id => `Thanks, feedback sent. · ${id}`, saving: 'Sending…',
    saved: id => `Not sent yet. It is saved in this browser and goes by itself once you are online with this page open. · ${id}`,
    lateSent: ids => `Your saved feedback has now been sent. · ${ids}`, unsent: n => `${n} saved ${n === 1 ? 'feedback is' : 'feedback are'} not sent yet.`, sendNow: 'Send now', dropUnsent: 'Delete unsent',
    stillWaiting: 'Still not sent. It stays saved in this browser.', notTaken: 'Not sent. The receiver does not accept this text. Change it and press Submit again.',
    empty: 'Type your feedback first.', refused: 'Use a short description without email, phone number, credentials or links.', tooLong: n => `Too long to send at once, by about ${n.toLocaleString('en')} ${n === 1 ? 'character' : 'characters'}. Nothing was cut and your text is still here: shorten it, or send the rest as a second feedback.`,
    layer: 'Marking', hintSpot: 'Click what you mean. Scroll to find more.', hintSpotTouch: 'Tap what you mean. Swipe to scroll.',
    hintArea: 'Drag, or click two corners.', hintAreaTouch: 'Tap two opposite corners.', hintCorner: 'Now the opposite corner.',
    keys: 'Arrow keys go from part to part, Shift and arrow moves 10 pixels, Enter marks, Page Up and Page Down scroll, Escape goes back.',
    undo: 'Undo', done: 'Done', count: n => `${n} marked`, limit: `${MARKS_MAX} marks is the most. Remove one or submit.`,
    markedWhole: 'Marked: whole screen', goTo: n => `Go to mark ${n}`, remove: n => `Remove mark ${n}`, removed: n => `Mark ${n} removed`, added: (n, what) => `Mark ${n}: ${what}`,
    kept: 'Kept in this browser until you clear it.', noStore: 'This browser keeps nothing. Send it before you close the page.',
    kinds: { heading: 'Heading', button: 'Button', link: 'Link', text: 'Text', picture: 'Picture', film: 'Film', field: 'Field', part: 'Part', spot: 'Spot', area: 'Area', screen: 'Whole screen' },
    guides: 'Guides and flows', guide: 'Show me how', isNew: 'New', guideAbout: 'A guide only explains. Start it again whenever you like.', flow: 'Test a flow', flowAbout: 'One report for a whole task. Pick a goal, go from screen to screen and flag each problem.', free: 'Free walk', freeGoal: 'Go where you like.', back: 'Back',
    resume: n => `Continue: step ${n}`, discard: 'Discard', walk: (n, name) => `Step ${n} · ${name}`, result: 'How did this step go?', results: { works: 'Works', problem: 'Problem', 'not-tested': 'Not tested' },
    about: 'What is it about?', here: 'This step', between: (a, b) => `Between ${a} and ${b}`, reason: 'What happened?',
    reasons: { 'tap-did-nothing': 'Click did nothing', 'wrong-screen': 'Wrong place', 'too-many-steps': 'Too many steps', 'lost-place': 'Lost my place', slow: 'Slow or jumpy', other: 'Other' },
    add: 'Add to report', step: 'New step on this screen', keep: 'Back to the page', finish: 'Finish',
    flagHere: 'Flag this screen', goOnFlag: 'Back to the flag', hide: 'Hide', already: 'Flags on this screen', begin: 'Flag each screen. One report at the end.', goOn: n => `F${n} is in your report. Go on to the next screen.`, waiting: n => `Your flag on step ${n} is not in the report yet.`,
    report: 'Your report', steps: (s, f) => `${s} ${s === 1 ? 'step' : 'steps'} · ${f} ${f === 1 ? 'flag' : 'flags'}`, missed: names => `Not reached: ${names}`, file: 'Save report file', drop: 'Delete report', sure: 'Delete for good?', removeStep: n => `Remove step ${n}`, removeFlag: n => `Remove F${n}`,
    full: `${STEPS_MAX} steps is the most. Finish this report first.`, savedFile: 'Report file saved.', pick: 'Choose what happened first.',
  },
  'zh-TW': {
    tab: '意見回饋', tabStep: n => `第 ${n} 步`, title: '提交意見回饋', modes: '要標示的範圍',
    spot: '標出位置', area: '框選範圍', whole: '整個畫面',
    note: '你的意見', placeholder: '哪裡需要調整？有多個標記時，可以寫 1、2、3。',
    submit: '提交意見回饋', clear: '清除', close: '關閉',
    privacy: '除了您自己的姓名，請勿填寫他人姓名、電話或其他個人資料。',
    quiet: '按「提交意見回饋」即可直接送給團隊。',
    retry: '重試', failed: '尚未送出，內容仍保留在這裡。請確認網路後按「重試」。', sent: id => `已送出，謝謝你的回饋。· ${id}`, saving: '傳送中…',
    saved: id => `尚未送出，已保存在這個瀏覽器。恢復連線並開啟此頁面後會自動送出。· ${id}`,
    lateSent: ids => `先前保存的意見已送出。· ${ids}`, unsent: n => `有 ${n} 則意見尚未送出。`, sendNow: '立即送出', dropUnsent: '刪除未送出的意見',
    stillWaiting: '仍未送出，內容會繼續保存在這個瀏覽器。', notTaken: '尚未送出，系統無法接受這段文字。請修改後再送出一次。',
    empty: '請先輸入你的意見。', refused: '請簡短描述，不要包含電子郵件、電話、帳號密碼或連結。', tooLong: n => `內容太長，無法一次送出，大約多了 ${n.toLocaleString('en')} 個字元。文字沒有被刪減，仍保留在這裡：請縮短內容，或將其餘部分另外送出一則。`,
    layer: '標示中', hintSpot: '點選你要說明的地方，捲動可以找更多。', hintSpotTouch: '點一下你要說明的地方，滑動可以捲動。',
    hintArea: '拖曳，或點選兩個對角。', hintAreaTouch: '點選兩個對角。', hintCorner: '再點選對角。',
    keys: '方向鍵切換到下一個元件，按住 Shift 一次移動 10 像素，Enter 標示，Page Up 和 Page Down 捲動，Esc 返回。',
    undo: '復原', done: '完成', count: n => `已標示 ${n} 個`, limit: `最多 ${MARKS_MAX} 個標記。請移除一個或直接提交。`,
    markedWhole: '已標示：整個畫面', goTo: n => `前往標記 ${n}`, remove: n => `移除標記 ${n}`, removed: n => `已移除標記 ${n}`, added: (n, what) => `標記 ${n}：${what}`,
    kept: '內容會保留在這個瀏覽器，直到你清除。', noStore: '這個瀏覽器不會保留內容，關閉頁面前請先送出。',
    kinds: { heading: '標題', button: '按鈕', link: '連結', text: '文字', picture: '圖片', film: '影片', field: '欄位', part: '元件', spot: '位置', area: '範圍', screen: '整個畫面' },
    guides: '導覽與流程', guide: '操作導覽', isNew: '新', guideAbout: '導覽只做說明，隨時都能重新開始。', flow: '測試流程', flowAbout: '整項任務寫成一份報告。選擇目標，逐一走過畫面，標出每個問題。', free: '自由瀏覽', freeGoal: '想看哪裡都可以。', back: '返回',
    resume: n => `繼續：第 ${n} 步`, discard: '捨棄', walk: (n, name) => `第 ${n} 步 · ${name}`, result: '這一步順利嗎？', results: { works: '正常', problem: '有問題', 'not-tested': '未測試' },
    about: '這是關於什麼？', here: '這一步', between: (a, b) => `第 ${a} 步到第 ${b} 步之間`, reason: '發生了什麼？',
    reasons: { 'tap-did-nothing': '點了沒反應', 'wrong-screen': '到了錯的地方', 'too-many-steps': '步驟太多', 'lost-place': '找不到原來的位置', slow: '太慢或會跳動', other: '其他' },
    add: '加入報告', step: '在這個畫面新增一步', keep: '回到頁面', finish: '完成',
    flagHere: '標出這個畫面的問題', goOnFlag: '回到這個標記', hide: '隱藏', already: '這個畫面的標記', begin: '在每個畫面標出問題，最後送出一份報告。', goOn: n => `F${n} 已加入報告，請繼續到下一個畫面。`, waiting: n => `第 ${n} 步的標記尚未加入報告。`,
    report: '你的報告', steps: (s, f) => `${s} 步 · ${f} 個標記`, missed: names => `沒有走到：${names}`, file: '儲存報告檔案', drop: '刪除報告', sure: '確定刪除？', removeStep: n => `移除第 ${n} 步`, removeFlag: n => `移除 F${n}`,
    full: `最多 ${STEPS_MAX} 步，請先完成這份報告。`, savedFile: '報告檔案已儲存。', pick: '請先選擇發生了什麼。',
  },
};

export const localeOf = (lang) => (/^zh/i.test(lang || '') ? 'zh-TW' : 'en');
export const clip = (text, max) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};
/** Text split for its animation is in the page twice, once to see and once to hear: keep one. */
export const once = (text) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  for (const half of [Math.floor(flat.length / 2), Math.ceil(flat.length / 2)]) {
    if (half > 3 && flat.slice(0, half).trim() === flat.slice(half).trim()) return flat.slice(0, half).trim();
  }
  return flat;
};
/** A name read from the page, or '' when it holds anything a feedback must not carry. */
export const safeName = (text, max = 40) => {
  const name = clip(once(text), max).replace(/["“”]/g, '');
  return REFUSED.test(name) || /\d{6,}/.test(name.replace(/[\s()+-]/g, '')) ? '' : name;
};
const WITHHELD = '/(path withheld)/';
/**
 * The page's path only: no query, no hash, and nothing when the path itself holds an address or a long number.
 * A menu link may lack the final slash that a reload adds: both are the same page, and so is its index.html.
 */
export const safePath = (pathname) => {
  let plain = pathname;
  try { plain = decodeURIComponent(pathname); } catch { return WITHHELD; }
  if (plain === WITHHELD || /[%@]/.test(plain) || REFUSED.test(plain) || /\d{5,}|[0-9a-f]{8}-[0-9a-f]{4}/i.test(plain)) return WITHHELD;
  return pathname.replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1');
};

export function refusal(typed, whole = typed, max = TEXT_MAX) {
  if (!String(typed || '').trim()) return 'empty';
  if (REFUSED.test(typed) || hasPhone(typed)) return 'refused';
  return whole.length > max ? 'tooLong' : '';
}

/** The number for a new mark. Numbers never move up: the text may already say "2". */
export const nextNumber = (marks) => marks.reduce((most, mark) => Math.max(most, mark.n), 0) + 1;

export const nameOfMark = (mark, W) => `${W.kinds[mark.kind]}${mark.text ? ` “${mark.text}”` : ''}`;

export function markLine(mark, page) {
  const box = mark.kind === 'screen' ? '' : mark.w ? ` · x ${mark.x}, y ${mark.y}, ${mark.w} × ${mark.h}` : ` · x ${mark.x}, y ${mark.y}`;
  return [
    `${mark.n} ${nameOfMark(mark, WORDS.en)}`, mark.path === page ? '' : mark.path, mark.section, `${mark.at}% down the page${box}`,
    mark.film ? `film ${mark.film}` : '', mark.part ? `part ${mark.part}` : '', mark.selector ? clip(mark.selector, 60) : '',
  ].filter(Boolean).join(' · ');
}

/** The text that is sent. Field names stay English, as in the Carrier demo; the feedback is exactly as typed. */
export function composeNote(c, marks, text) {
  return [
    `Page: ${c.page}`, ...(c.lines ?? []), `Section: ${c.section}`, `Language: ${c.language}`, `Theme: ${c.theme}`, `Window: ${c.width} × ${c.height}`,
    ...(marks.length ? [`Marked: ${marks.length}`, ...marks.map(mark => markLine(mark, c.page))] : ['Marked: whole screen']),
    `Demo release: ${c.release}`, `Time: ${c.time}`, 'Feedback:', text,
  ].join('\n');
}

// ---------------------------------------------------------------- a flow

export const missedSteps = (flow, flows) => {
  const plan = flows.find(item => item.id === flow.id)?.steps ?? [];
  return plan.filter(name => !flow.steps.some(step => step.screen === name));
};

/**
 * Where the reader now is, as a step. Reading back up picks the step that is already there; a new page is always a new step.
 * Returns the flow's new current index and whether a step was added, or null when the report is full.
 */
export function visit(flow, place, plan, id, now, force = false) {
  const known = force ? -1 : flow.steps.findLastIndex(step => step.screen === place.screen && step.path === place.path && step.visit === place.visit);
  if (known >= 0) return { index: known, added: false };
  if (flow.steps.length >= STEPS_MAX) return null;
  const order = plan?.indexOf(place.screen) ?? -1;
  const planned = `${flow.id}.${order + 1}`;
  const free = order >= 0 && !flow.steps.some(step => step.id === planned) && !(flow.gone ?? []).includes(planned);
  flow.steps.push({ id: free ? planned : id, screen: place.screen, path: place.path, visit: place.visit, result: 'not-tested', resultTime: now });
  flow.time = now;
  return { index: flow.steps.length - 1, added: true };
}

export function composeReport(flow, c, flows) {
  const problems = flow.steps.filter(step => step.result === 'problem').length;
  const lines = [`Flow: ${flow.name} | ${flow.steps.length} steps | ${problems} ${problems === 1 ? 'problem' : 'problems'}`];
  flow.steps.forEach((step, index) => {
    lines.push(`${index + 1} ${step.screen}: ${step.result.replace('-', ' ')}`);
    for (const flag of flow.flags.filter(item => item.stepId === step.id)) {
      if (flag.toStepId) lines.push(`${index + 1} > ${flow.steps.findIndex(item => item.id === flag.toStepId) + 1} F${flag.number} ${WORDS.en.reasons[flag.reason]}: ${flag.note}`);
      else lines.push(`  F${flag.number}: ${flag.note}`);
      for (const mark of flag.marks) lines.push(`    ${markLine(mark, step.path)}`);
    }
  });
  const missed = missedSteps(flow, flows);
  if (missed.length) lines.push(WORDS.en.missed(missed.join(', ')));
  lines.push(...(c.lines ?? []), `Language: ${c.language}`, `Theme: ${c.theme}`, `Window: ${c.width} × ${c.height}`, `Browser: ${c.system}, ${c.device}`, `Demo release: ${c.release}`, `Time: ${c.time}`);
  return lines.join('\n');
}

/** The report in the app's format, version 1, with the web's own fields added. */
export function reportFile(flow, c, flows, uuid) {
  const plan = flows.find(item => item.id === flow.id)?.steps ?? [];
  const steps = flow.steps.map(({ id, screen, path }) => ({ id, screen, path }));
  plan.forEach((screen, index) => {
    const id = `${flow.id}.${index + 1}`;
    if (!steps.some(step => step.id === id) && !(flow.gone ?? []).includes(id)) steps.push({ id, screen, path: '' });
  });
  const at = id => steps.findIndex(step => step.id === id);
  return {
    format: 'app-flow-feedback', formatVersion: 1, id: flow.report, created: flow.created, updated: flow.time,
    flow: { id: flow.id, name: flow.name, time: flow.time, steps },
    runs: [{
      id: flow.run, date: flow.created.slice(0, 10), time: flow.created, reviewer: 'Web review', platform: 'web', device: c.device, system: c.system,
      lang: c.language, theme: c.theme, build: c.release,
      steps: Object.fromEntries(flow.steps.map(step => [step.id, { result: step.result, resultTime: step.resultTime }])),
    }],
    flags: flow.flags.map((flag) => {
      const from = at(flag.stepId);
      const first = flag.marks[0];
      const mark = !first || first.kind === 'screen' ? null
        : first.w ? { kind: 'area', x: first.x, y: first.y, w: first.w, h: first.h } : { kind: 'spot', x: first.x, y: first.y };
      return {
        number: flag.number, id: flag.id, time: flag.local, page: `${flow.name} / ${from + 1} ${steps[from].screen}`, mark, size: flag.size, scroll: first?.scroll ?? flag.scroll,
        lang: c.language, theme: flag.theme, build: c.release, note: flag.note, flow: flow.name, step: from + 1, screen: steps[from].screen,
        result: flow.steps.find(step => step.id === flag.stepId).result,
        ...(flag.toStepId ? { toStep: at(flag.toStepId) + 1, toScreen: steps[at(flag.toStepId)].screen, reason: REASONS[flag.reason].code ?? flag.reason, ...(REASONS[flag.reason].code ? { webReason: flag.reason } : {}) } : {}),
        platform: 'web', device: c.device, system: c.system, reviewer: 'Web review', runId: flow.run, stepId: flag.stepId, ...(flag.toStepId ? { toStepId: flag.toStepId } : {}),
        edited: flag.edited, past: [], otherNotes: [], marks: flag.marks,
      };
    }),
    removedSteps: flow.gone ?? [], removedFlags: flow.goneFlags ?? {}, covers: {}, pictures: {},
  };
}
