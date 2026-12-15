// The upstream showcase owns placement, validation and history. Project the
// currently rendered placement into Changes, never into the saved-change queue.
// No dispatch calls, local storage, inferred receipts or duplicate Apply button.
const barSelector = '[data-testid="om-placement-bar"]';
const traySelector = '[data-testid="pending-tray"]';
const text = (root, selector) => root.querySelector(selector)?.textContent.trim() || '';

export function readAssignment(bar, zh) {
  const say = (en, tw) => zh ? tw : en;
  const context = text(bar, '.om-placement-context');
  if (!/ · (Unallocated Orders|未分配訂單)$/.test(context)) return null;
  const order = text(bar, '[data-testid="om-selected-orders"]') || context.split(' · ')[0];
  const driver = bar.querySelector('.om-placement-fields select');
  const selected = driver?.value ? driver.selectedOptions[0]?.textContent.trim() : '';
  const existing = text(bar, '.om-placement-receiver strong');
  const sheet = text(bar, '.om-placement-receiver span:not(.om-placement-dot)');
  const position = text(bar, '.om-placement-position').replace(/^(Selected position|已選位置) · /, '') ||
    text(bar, '[data-testid="om-position-by-address"] option:checked:not(:disabled)');
  const shift = text(bar, '[data-testid="target-shift"] .ant-select-selection-item');
  const apply = bar.querySelector('[data-testid="om-placement-apply"]');
  const busy = bar.querySelector('.om-placement-header button')?.disabled;
  const problem = bar.querySelector('.om-unavailable-orders, [role="alert"]');
  const heading = text(bar, '.om-placement-header h3');
  const target = [existing || selected, sheet || (selected && say('New run sheet', '新增運送計劃'))].filter(Boolean).join(' · ');
  let next;
  if (busy) next = say('Waiting for confirmation…', '等待確認中…');
  else if (problem || apply?.disabled) next = say('Check the placement details before continuing.', '請先核對站點和指派資料。');
  else if (apply) next = selected
    ? say('Review the shift, then select Create run sheet.', '確認班次後，選擇 Create run sheet（建立運送計劃）。')
    : /^(Assign now|立即指派)$/i.test(apply.textContent?.trim()) && bar.querySelector('[data-testid="om-stage"]')
      ? say('Review the stop, then choose Assign now or Add to draft.', '核對站點後，選擇立即指派或加入草稿。')
      : say('Review the stop, then select Assign.', '確認站點後，選擇指派。');
  else if (existing) next = say('Select a + on the map or choose the stop position by address.', '選擇地圖上的 ＋，或依地址選擇停靠順序。');
  else if (selected) next = say('Choose an eligible shift for this driver.', '選擇這位司機可用的班次。');
  else if (heading === 'No eligible routes') next = say('No eligible routes. Nothing has been assigned.', '沒有可用的路線，訂單尚未指派。');
  else if (heading === 'Choose a driver') next = say('Choose a driver for a new run sheet.', '選擇司機以建立運送計劃。');
  else next = say('Choose a receiving run or select a route on the map.', '選擇接手的配送趟次，或點選地圖上的路線。');
  return {
    order, target, detail: selected ? shift : position, next: next + (bar.querySelector('[data-testid="om-handover-notice"]') ? say(' Pickup is separate.', ' 另須確認取貨。') : ''),
    status: busy ? say('Assigning…', '指派中…') : say('Draft', '草稿'),
    label: say('Assign order', '指派訂單'),
  };
}

const failedMap = '[data-testid="om-map-col"] [data-map-state="failed"]';
const blockedSelector = '[data-testid="om-assignment-blocked"]';

export function mapBlock(failed, zh) {
  if (!failed) return null;
  const retry = failed.querySelector('[data-testid="map-retry"]');
  return {
    title: zh ? '指派需要地圖' : 'Assign needs the map',
    message: zh
      ? '地圖無法載入，訂單尚未指派。' + (retry ? '請在地圖上選擇 Retry，載入後再指派。' : '請在支援 WebGL 的瀏覽器中開啟展示頁面，再試一次。')
      : 'The map didn’t load. This order was not assigned. ' + (retry
        ? 'Select Retry on the map, then choose Assign once the routes appear.'
        : 'Open the demo in a browser with WebGL enabled, then try again.'),
    close: zh ? '關閉' : 'Close',
  };
}

// A legacy map-only build has no usable placement dock after a map
// failure. Only the native address picker can run independently of pins.
function guardPlacement(doc, isChinese) {
  let requested;
  function warn() {
    if (!requested || doc.querySelector('[data-testid="om-board"][data-native-placement="address"]')) return false;
    const zh = isChinese();
    const issue = mapBlock(doc.querySelector(failedMap), zh);
    if (!issue) return false;
    const order = requested;
    requested = null;
    if (doc.querySelector(blockedSelector)) return true;
    const dialog = doc.createElement('dialog');
    dialog.lang = zh ? 'zh-TW' : 'en';
    dialog.className = 'sgt-map-block';
    dialog.dataset.testid = 'om-assignment-blocked';
    dialog.setAttribute('aria-labelledby', 'sgt-block-title');
    dialog.setAttribute('aria-describedby', 'sgt-block-message');
    const title = doc.createElement('strong');
    title.id = 'sgt-block-title';
    title.textContent = issue.title;
    const detail = doc.createElement('p');
    detail.id = 'sgt-block-message';
    detail.textContent = order + ' · ' + issue.message;
    const close = doc.createElement('button');
    close.type = 'button';
    close.textContent = issue.close;
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.append(title, detail, close);
    doc.body.append(dialog);
    dialog.showModal();
    return true;
  }
  doc.addEventListener('click', event => {
    const button = event.target.closest?.('button.om-quick-assign[data-testid^="pending-order-add-"]:not(:disabled),[data-testid="om-bar-assign"]:not(:disabled)');
    if (!button) return;
    requested = button.dataset.testid === 'om-bar-assign' ? (isChinese() ? '已選訂單' : 'Selected orders') : button.dataset.testid.slice('pending-order-add-'.length);
    if (warn()) {
      event.preventDefault();
      event.stopPropagation();
    } else {
      // List switches into Map. Check for the explicit failure state on mount.
      doc.defaultView.requestAnimationFrame(() => { warn(); requested = null; });
    }
  }, true);
}


// Positions can share screen coordinates at the current zoom. Offer the
// map's existing eligible gaps by address, without moving or renumbering pins.
const gapSelector = '[data-testid="om-insertion-gap"]';
export function placementOptions(buttons) {
  const entries = [];
  const keys = new Set();
  for (const button of buttons) {
    if (button.disabled || button.getAttribute('aria-disabled') === 'true') continue;
    const label = button.getAttribute('aria-label') || '';
    const number = Number(/^Position (\d+)\./.exec(label)?.[1]);
    if (!number) continue;
    const key = JSON.stringify([button.dataset.afterStop, button.dataset.beforeStop]);
    if (keys.has(key)) return []; // transient duplicate markers during a route change
    keys.add(key);
    entries.push({button, key, number, label, selected:button.getAttribute('aria-pressed') === 'true'});
  }
  return entries.sort((a,b) => a.number-b.number);
}

function syncPositions(bar, zh, enabled) {
  if (!bar || bar.closest('[data-native-placement="address"]')) return;
  const doc = bar.ownerDocument;
  const map = bar.closest('[data-testid="om-map-col"]');
  const receiver = bar.querySelector('.om-placement-receiver');
  const wrapper = bar.querySelector('[data-testid="om-position-field"]');
  const live = () => placementOptions(map.querySelectorAll(gapSelector));
  const choices = map && receiver && enabled ? live() : [];
  if (!choices.length) { wrapper?.remove(); return; }
  const route = receiver.textContent;
  const signature = JSON.stringify([zh,route,choices.map(c=>[c.key,c.label])]);
  let select = wrapper?.querySelector('select');
  if (wrapper?.dataset.options !== signature) {
    wrapper?.remove();
    const field = doc.createElement('label');
    field.className = 'om-placement-field';
    field.dataset.testid = 'om-position-field';
    field.dataset.options = signature;
    select = doc.createElement('select');
    select.dataset.testid = 'om-position-by-address';
    select.style.minWidth = '0';
    select.style.maxWidth = '100%';
    select.setAttribute('aria-label',zh ? '依地址選擇停靠順序' : 'Choose stop position by address');
    const prompt = doc.createElement('option');
    prompt.textContent = zh ? '依地址選擇停靠順序' : 'Choose stop position by address';
    prompt.value = '';
    prompt.disabled = true;
    select.append(prompt);
    for (const choice of choices) {
      const item = doc.createElement('option');
      item.value = choice.key;
      item.textContent = zh ? choice.label.replace(/^Position (\d+)\. After (.*) · before (.*)$/, '位置 $1 · $2 之後、$3 之前') : choice.label;
      select.append(item);
    }
    select.addEventListener('change', () => {
      // Recheck identity and availability. Only the native map control
      // changes a draft. Apply, permissions and dispatch remain untouched.
      const choice = live().find(c => c.key === select.value);
      if (choice && !choice.selected && receiver.isConnected &&
          receiver.textContent === route && !receiver.querySelector('button:disabled') &&
          !bar.querySelector('.om-unavailable-orders') && !select.disabled) choice.button.click();
      queueMicrotask(() => { if (field.isConnected) select.value = live().find(c=>c.selected)?.key || ''; });
    });
    field.append(select);
    receiver.after(field);
  }
  const busy = Boolean(receiver.querySelector('button:disabled') || bar.querySelector('.om-placement-header button:disabled'));
  if (select.disabled !== busy) select.disabled = busy;
  select.value = choices.find(c=>c.selected)?.key || '';
}

export function showAssignments(doc, isChinese) {
  guardPlacement(doc, isChinese);
  let card, currentBar, last;
  function sync() {
    const bar = doc.querySelector(barSelector);
    const view = bar && readAssignment(bar, isChinese());
    syncPositions(bar, isChinese(), Boolean(view && !bar.querySelector('.om-unavailable-orders')));
    const tray = view && doc.querySelector(traySelector);
    if (!view || !tray) {
      card?.remove();
      card = last = undefined;
      if (!view) currentBar = undefined;
    }
    if (!view) return;
    if (bar !== currentBar) {
      currentBar = bar;
      // Reveal once on wide screens. Never cover the phone's map or reopen
      // a panel the dispatcher deliberately closes while editing this draft.
      if (!tray && doc.defaultView.matchMedia('(min-width: 1181px)').matches) {
        doc.querySelector('[data-testid="rail-right-open"]:not(:disabled)')?.click();
      }
    }
    if (!tray) return;
    if (!card || card.parentNode !== tray) {
      card = doc.createElement('section');
      card.dataset.testid = 'om-assignment-draft';
      card.className = 'sgt-assignment';
      card.setAttribute('role', 'status');
      card.setAttribute('aria-atomic', 'true');
      tray.prepend(card);
      tray.scrollTop = 0;
      last = undefined;
    }
    const signature = JSON.stringify(view);
    if (signature === last) return;
    last = signature;
    const line = (tag, value) => {
      const el = doc.createElement(tag);
      el.textContent = value;
      return el;
    };
    const title = line('div', '');
    title.append(line('strong', view.label), line('span', view.status));
    card.replaceChildren(title, line('b', view.order),
      ...[view.target, view.detail].filter(Boolean).map(value => line('div', value)),
      line('p', view.next));
  }

  // Watch the changing dock and rail, not marker transforms or map camera frames.
  const observer = new MutationObserver(records => {
    if (records.some(record => {
      if (card?.contains(record.target)) return false;
      if (record.type === 'attributes' && record.attributeName === 'lang') return true;
      const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (node?.closest(barSelector) || node?.matches(gapSelector)) return true;
      return [...record.addedNodes, ...record.removedNodes].some(el =>
        el.nodeType === 1 && (el.matches(barSelector + ',' + traySelector + ',' + gapSelector) ||
          el.querySelector(barSelector + ',' + traySelector + ',' + gapSelector)));
    })) sync();
  });
  observer.observe(doc.documentElement, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['lang', 'disabled', 'aria-pressed', 'aria-label'],
  });
  doc.addEventListener('change', event => {
    if (event.target.closest?.(barSelector)) queueMicrotask(sync);
  });
  sync();
}
