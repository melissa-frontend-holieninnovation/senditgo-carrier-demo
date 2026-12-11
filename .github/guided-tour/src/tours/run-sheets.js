// Tour: Run Sheets, a run's stops, an Order's items and Reorder Stops (11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins at the top of insight.js.
// Run Sheets stays in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// It opens Sophie Taylor's Run Sheet 48214 (Scheduled, so its items and stops can still change), expands stop 1, opens
// Edit items in place and leaves through Cancel, then starts Reorder Stops and leaves through Discard Stop Order. It
// never saves an item, a report or a stop order.

const SHEET = '/run-management/run-sheets/48214';
const sheet = { route: SHEET, page: 'Run Sheet 48214', pageZh: '運送計劃 48214' };

export const runSheets = {
  id: 'run-sheets',
  title: 'Run Sheets: stops, items and stop order',
  titleZh: '運送計劃：站點、品項與站點順序',
  locales: ['en', 'zh-TW'],
  back: true,
  minWidth: 1024,
  steps: [
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-stops',
          label: 'Stops',
          labelZh: '站點',
          kind: 'callout',
          side: 'left',
          text: 'The stops of this run, in the order the driver follows them. Open one to see its orders.',
          textZh: '這個運送計劃的站點，依司機前往的順序排列。開啟站點即可查看訂單。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'rs-stop-level',
      prompts: [
        {
          target: 'rs-stop-1',
          label: 'Stop 1',
          labelZh: '第 1 站',
          kind: 'hotspot',
          side: 'left',
          text: 'Open stop 1.',
          textZh: '開啟第 1 站。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid^="rs-order-items-panel-"]',
      prompts: [
        {
          target: { testid: 'rs-order-items-', match: 'prefix' },
          label: 'items',
          labelZh: '品項',
          kind: 'hotspot',
          side: 'left',
          text: 'Expand the order to see its delivery details and items.',
          textZh: '展開訂單，查看配送資料與品項。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'css:[data-testid^="rs-order-items-panel-"]',
          label: 'Items',
          labelZh: '品項',
          kind: 'callout',
          side: 'left',
          text: 'Each order edits its own items here, in place, with **Edit items**. There is no separate edit window.',
          textZh: '每筆訂單都在這裡用**Edit items**（編輯品項）直接編輯自己的品項，不會另開編輯視窗。',
        },
        {
          target: { testid: 'rs-report-', match: 'prefix' },
          label: 'Report Exception',
          labelZh: 'Report Exception（回報異常）',
          kind: 'callout',
          side: 'left',
          text: '**Report Exception** belongs to this order, never to the whole run.',
          textZh: '**Report Exception**（回報異常）屬於這筆訂單，而不是整個運送計劃。',
          optional: true,
        },
        {
          target: 'rs-stop-actions',
          label: 'Order actions',
          labelZh: '訂單操作',
          kind: 'callout',
          side: 'top',
          text: '**Change Driver** and **Delay Delivery** sit here; Return to Unallocated and Remove Order are in the menu beside them.',
          textZh: '**Change Driver**（更換司機）與**Delay Delivery**（延後配送）在這裡；Return to Unallocated 與 Remove Order 在旁邊的選單中。',
          optional: true,
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid^="order-edit-items-"]',
      prompts: [
        {
          target: { testid: 'rs-edit-items-', match: 'prefix' },
          label: 'Edit items',
          labelZh: 'Edit items（編輯品項）',
          kind: 'hotspot',
          side: 'left',
          text: 'Click **Edit items**.',
          textZh: '點選**Edit items**（編輯品項）。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'css:[data-testid^="order-edit-items-"]',
          label: 'Item quantities',
          labelZh: '品項數量',
          kind: 'callout',
          side: 'left',
          text: 'Change a quantity or take an item off before pickup. Existing items only; the order keeps at least one.',
          textZh: '取件前可修改數量或移除品項。僅限既有品項，訂單至少保留一項。',
        },
        {
          target: 'css:[data-testid^="rs-edit-"][data-testid$="-actions"]',
          label: 'Save Changes',
          labelZh: 'Save Changes（儲存變更）',
          kind: 'callout',
          side: 'top',
          text: '**Save Changes** checks and saves; **Cancel** keeps the items as they were.',
          textZh: '**Save Changes**（儲存變更）會檢查並儲存；**Cancel**（取消）則維持原本的品項。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      prompts: [
        {
          target: 'css:[data-testid^="rs-edit-"][data-testid$="-cancel"]',
          label: 'Cancel',
          labelZh: 'Cancel（取消）',
          kind: 'hotspot',
          side: 'top',
          text: 'Click **Cancel**: nothing is saved in this tour.',
          textZh: '點選**Cancel**（取消）：本導覽不會儲存任何內容。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'rs-reorder',
      prompts: [
        {
          target: 'rs-stop-back',
          label: 'Stops',
          labelZh: 'Stops（站點）',
          kind: 'hotspot',
          side: 'left',
          text: 'Go back to **Stops**.',
          textZh: '回到**Stops**（站點）。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="rs-stops"][data-reorder="true"]',
      prompts: [
        {
          target: 'rs-reorder',
          label: 'Reorder Stops',
          labelZh: 'Reorder Stops（調整站點順序）',
          kind: 'hotspot',
          side: 'left',
          text: 'Click **Reorder Stops**. It starts a draft; nothing is saved until you save it.',
          textZh: '點選**Reorder Stops**（調整站點順序），會開始一份草稿；儲存前不會變更。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-stops',
          label: 'Stops',
          labelZh: '站點',
          kind: 'callout',
          side: 'left',
          text: 'Drag a stop by its handle or use its arrows; the numbers change at once. The Warehouse and stops already reached stay, with the reason.',
          textZh: '拖曳站點的把手或使用箭頭，編號會立即更新。倉庫與已抵達的站點維持不動，並說明原因。',
        },
        {
          target: 'rs-map',
          label: 'Map',
          labelZh: '地圖',
          kind: 'callout',
          side: 'left',
          text: 'On the map, a numbered marker picks its stop and highlights its row; the route preview follows the draft. Addresses never move.',
          textZh: '在地圖上點選編號標記，會選取並標示該站的列，路線預覽也跟著草稿更新。地址不會移動。',
          optional: true,
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      prompts: [
        {
          target: 'rs-reorder-cancel',
          label: 'Discard Stop Order',
          labelZh: 'Discard Stop Order（捨棄站點順序）',
          kind: 'hotspot',
          side: 'top',
          text: 'Click **Discard Stop Order** to leave the draft. **Save Stop Order** would check and save it.',
          textZh: '點選**Discard Stop Order**（捨棄站點順序）離開草稿。**Save Stop Order**（儲存站點順序）則會檢查並儲存。',
        },
      ],
    },
  ],
  end: {
    title: "That's Run Sheets",
    titleZh: '運送計劃導覽結束',
    text: 'Open any stop to edit its items in place, or reorder the stops with a draft you review before saving.',
    textZh: '可開啟任何站點直接編輯品項，或用草稿調整站點順序並在儲存前檢視。',
  },
};
