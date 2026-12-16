// zh-TW prompts name each control exactly as the zh-TW page shows it (prototype 91cb018). Where the page has a
// Chinese label, the Chinese prompt must not bold the English one (with or without a translation in brackets).
// Controls the zh-TW page still shows in English (Route Planning tabs, Assign, Order Status, Roster) keep their English
// label. The browser side of this rule is the bold-label check in tools/smoke.mjs (a bold label must be visible on
// the page in the page's language).
import test from 'node:test';
import assert from 'node:assert/strict';
import { tours } from '../src/tours/index.js';

// Labels the zh-TW page translates on Order Management only (Order Status still shows them in English).
const OM = '/run-management/order-management';
export const ZH_UI_LABELS_ON = { [OM]: { 'Delay Delivery': '延後配送' } };

// English label → the zh-TW page's label (read from the zh-TW page on 91cb018).
export const ZH_UI_LABELS = {
  'Unallocated Orders': '未分配訂單',
  'Orders & Run Sheets': '訂單與運送計劃',
  Map: '地圖',
  List: '清單',
  Changes: '變更',
  'Change Driver': '改派司機',
  'Remove Order': '移除訂單',
  'Clear selection': '清除選取',
  'Reorder Stops': '調整站點順序',
  'Select remaining Orders': '選取剩餘訂單',
  'Receiving drivers': '接手司機',
  'Keep existing scan': '沿用原掃描',
  'Rescan at handover': '交接時重新掃描',
  'Keep existing stop order': '保留原本的站點順序',
  'Assign Orders': '指派訂單',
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
        const labels = { ...ZH_UI_LABELS, ...(ZH_UI_LABELS_ON[step.route] || {}) };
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
      { route: '/run-management/order-management', prompts: [{ text: '**Delay Delivery**', textZh: '**Delay Delivery**（延後配送）' }] },
      { route: '/run-management/order-status/S0170024', prompts: [{ text: '**Delay Delivery**', textZh: '**Delay Delivery**（延後配送）' }] },
    ],
  };
  assert.deepEqual(englishLabelsInZh([bad]), [
    'sample step 1 prompt 1: **Map** should be **地圖**',
    'sample step 2 prompt 1: **Delay Delivery** should be **延後配送**',
  ], 'Order Status still shows Delay Delivery in English, so step 3 is fine');
});

test('zh-TW prompts use Taiwan wording: 你 not 您, 運送計劃 for a Run Sheet', () => {
  for (const tour of tours)
    for (const step of tour.steps)
      for (const prompt of step.prompts) {
        assert.doesNotMatch(prompt.textZh, /您/, `${tour.id}: ${prompt.textZh}`);
        assert.doesNotMatch(prompt.textZh, /運送計畫|配送計劃表/, `${tour.id}: ${prompt.textZh}`);
      }
});
