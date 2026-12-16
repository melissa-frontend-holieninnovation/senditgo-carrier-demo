// zh-TW prompts name each control exactly as the zh-TW page shows it (prototype 7073990). Where the page has a
// Chinese label, the Chinese prompt must not bold the English one (with or without a translation in brackets).
// Controls the zh-TW page still shows in English keep their English label. The browser side of this rule is the bold-label check in tools/smoke.mjs (a bold label must be visible on
// the page in the page's language).
import test from 'node:test';
import assert from 'node:assert/strict';
import { tours } from '../src/tours/index.js';

// Labels the zh-TW page translates on some pages only, by route prefix (prototype 7073990). Elsewhere the same English
// word is still on screen in zh-TW: Run Sheets' status chips (Scheduled, In Transit, Free), Route Planning's shift
// Cancel and Fri, the Roster's Discard Changes And Leave dialog, and Assign on an Unallocated Order.
const OM = '/run-management/order-management';
const OS = '/run-management/order-status';
export const ZH_UI_LABELS_ON = {
  [OM]: { Undo: '復原', Cancel: '取消', 'Preview route': '預覽路線', 'Use This Route': '使用此路線', Back: '返回',
    'Move Before Stop 2': '移到第 2 站之前', 'Move After': '移到第 2 站之後',
    // Replan Orders on the map (design v4, prototype 18ec321).
    Suggested: '建議', 'Split by nearest': '依最近分配', 'Free drivers': '空閒司機', Review: '檢視', Discard: '捨棄',
    'Save for later': '稍後處理', 'Keep editing': '繼續編輯', Takes: '接手', Gives: '轉出', 'Where to meet': '會合地點' },
  [OS]: { 'Awaiting Pickup': '等待取件', 'In Transit': '運送中', Delivered: '已送達', Exception: '異常', Unallocated: '未分配',
    'Edit Order': '編輯訂單', 'Report Exception': '回報異常', 'Save Changes': '儲存變更', Cancel: '取消', Remaining: '剩餘',
    Missing: '遺失', Damaged: '損毀', 'Wrong Delivery': '送錯貨', 'Add to List': '加入清單', Close: '關閉',
    'Clear Filters': '清除篩選', 'Set Delivery Date': '設定配送日期' },
  '/roster': { Free: '空閒', 'On duty': '值勤', Available: '可排班', 'By driver': '依司機', 'By shift': '依班別',
    Weekends: '週末', 'Shift Assignments': '班別指派', 'Assign Shifts': '指派班別', 'Assign All': '全部指派',
    'Clear All': '全部取消', Cancel: '取消', 'Driver Leave': '司機請假', 'Create Leave': '新增請假',
    'Weekly Allocation': '每週排班', 'Auto-Assign': '自動指派', 'Release Position': '釋出名額',
    'Review And Confirm': '檢視並確認', Confirm: '確認', Back: '返回', 'Discard Changes': '捨棄變更',
    // By driver Auto-Assign (design v4, prototype 18ec321).
    Adds: '加入', Skipped: '略過', 'Fills an open position': '補上空缺名額', 'Sample answer': '範例結果' },
};

// English label → the zh-TW page's label, on every page (read from the zh-TW pages of prototype 7073990).
export const ZH_UI_LABELS = {
  'Route Planning': '路線規劃',
  'Order Management': '訂單管理',
  'Order Status': '訂單狀態',
  'Run Sheets': '運送計劃',
  'Delay Delivery': '延後配送',
  'Unallocated Orders': '未分配訂單',
  'Orders & Run Sheets': '訂單與運送計劃',
  Map: '地圖',
  List: '清單',
  Changes: '變更',
  // Change Driver stays the Run Sheets word for swapping a whole run's driver; on Order Management it is Replan Orders.
  'Change Driver': '改派司機',
  'Replan Orders': '重新安排訂單',
  'Remove Order': '移除訂單',
  'Clear selection': '清除選取',
  'Reorder Stops': '調整站點順序',
  'Select remaining Orders': '選取剩餘訂單',
  'Keep existing scan': '沿用原掃描',
  'Rescan at handover': '交接時重新掃描',
  'Keep existing stop order': '保留原本的站點順序',
  'Edit region': '編輯區域',
  'Add shift': '新增班別',
  'Save changes': '儲存變更',
  'Update region': '更新區域',
};

/** Every zh-TW prompt (and notice) that bolds an English label the zh-TW page shows in Chinese. */
export function englishLabelsInZh(list) {
  const problems = [];
  for (const tour of list)
    tour.steps.forEach((step, index) =>
      step.prompts.forEach((prompt, position) => {
        const scoped = Object.entries(ZH_UI_LABELS_ON).filter(([prefix]) => step.route?.startsWith(prefix)).map(([, l]) => l);
        const labels = Object.assign({}, ZH_UI_LABELS, ...scoped);
        for (const [, label] of String(prompt.textZh || '').matchAll(/\*\*(.+?)\*\*/g))
          if (Object.hasOwn(labels, label))
            problems.push(`${tour.id} step ${index + 1} prompt ${position + 1}: **${label}** should be **${labels[label]}**`);
      })
    );
  return problems;
}

test('zh-TW prompts name controls with the zh-TW page’s own labels', () => {
  assert.deepEqual(englishLabelsInZh(tours), []);
});

test('the zh-TW label check catches an English label with a translation beside it (negative control)', () => {
  const bad = {
    id: 'sample',
    steps: [
      { route: '/', prompts: [{ text: '**Map** and **List**.', textZh: '**Map**（地圖）和 **清單**。' }] },
      { route: '/run-management/order-status/S0170024', prompts: [{ text: '**Cancel**', textZh: '**Cancel**（取消）' }] },
      { route: '/run-management/route-planning', prompts: [{ text: '**Cancel**', textZh: '**Cancel**（取消）' }] },
    ],
  };
  assert.deepEqual(englishLabelsInZh([bad]), [
    'sample step 1 prompt 1: **Map** should be **地圖**',
    'sample step 2 prompt 1: **Cancel** should be **取消**',
  ], 'Route Planning still shows its shift Cancel in English, so step 3 is fine');
});

test('zh-TW prompts use Taiwan wording: 你 not 您, 運送計劃 for a Run Sheet', () => {
  for (const tour of tours)
    for (const step of tour.steps)
      for (const prompt of step.prompts) {
        assert.doesNotMatch(prompt.textZh, /您/, `${tour.id}: ${prompt.textZh}`);
        assert.doesNotMatch(prompt.textZh, /運送計畫|配送計劃表/, `${tour.id}: ${prompt.textZh}`);
      }
});
