// Carrier-only build switch. Rebuilding with false restores both the
// original Run Sheets controls and their non-saving practice steps.
// Read-only is a demonstration choice, not a change to account grants.
export const readOnlyRunSheets = true;

const SHEET = '/run-management/run-sheets/48214';
const sheet = { route: SHEET, page: 'Run Sheet 48214', pageZh: '運送計劃 48214' };
const ROAD = '/run-management/run-sheets/48213';
const road = { route: ROAD, page: 'Run Sheet 48213', pageZh: '運送計劃 48213' };

const original = {
  id: 'run-sheets',
  title: 'Run Sheets: progress, stops and stop order',
  titleZh: '運送計劃：進度、站點與站點順序',
  locales: ['en', 'zh-TW'],
  back: true,
  minWidth: 1024,
  steps: [
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-read-first',
          label: 'Run Sheet status',
          labelZh: '運送計劃狀態',
          kind: 'callout',
          side: 'left',
          text: "Run Sheets is read-only. **Order Status** is where you can view proof of delivery or make permitted changes.",
          textZh: "運送計劃僅供查看。簽收證明和可用的訂單操作都在 **Order Status**（訂單狀態）。",
        },
        {
          target: 'rs-stops',
          label: 'Stops',
          labelZh: '站點',
          kind: 'callout',
          side: 'left',
          text: "The stops are listed in the order the driver follows them. Each stop contains its own orders.",
          textZh: "站點依照配送順序排列。每個站點都有對應的訂單。",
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
          text: "These are the items and quantities for this stop. **Open in Order Status** leads to **Edit Order** or **Report Exception** when available.",
          textZh: "這裡列出此站的品項和數量。**Open in Order Status** 會開啟訂單明細，依訂單狀態提供**編輯訂單**或**回報異常**等操作。",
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
          text: 'Click **Reorder Stops**. It starts a draft; nothing is saved until you simulate and confirm it.',
          textZh: '點選**Reorder Stops**（調整站點順序），會開始一份草稿；模擬並確認前不會變更。',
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
          text: 'Drag a stop by its handle or use its arrows. Stops keep their numbers and a moved stop is tinted; the Warehouse and stops reached stay.',
          textZh: '拖曳站點的把手或使用箭頭移動。每個站點保留原本的編號，移動過的站點會以底色標示；倉庫與已抵達的站點維持不動，並說明原因。',
        },
        {
          target: 'rs-map',
          label: 'Map',
          labelZh: '地圖',
          kind: 'callout',
          side: 'left',
          text: "The map shows the current route. After a move, dashed lines preview the sequence, not the driving directions.",
          textZh: "地圖顯示目前路線。移動站點後，虛線僅預覽順序，不代表實際行車路線。",
          optional: true,
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-reorder-simulate',
          label: 'Simulate',
          labelZh: 'Simulate（模擬）',
          kind: 'callout',
          side: 'top',
          text: "**Simulate** is disabled until a stop moves. Choose Next to leave this practice draft unchanged.",
          textZh: "移動站點前無法使用 **Simulate**（模擬）。選擇「下一步」，這次練習不必移動站點。",
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      prompts: [
        {
          target: 'rs-reorder-cancel',
          label: 'Cancel',
          labelZh: 'Cancel（取消）',
          kind: 'hotspot',
          side: 'top',
          text: 'Click **Cancel** to leave the draft. The saved order stays as it was.',
          textZh: '點選**Cancel**（取消）離開草稿，已儲存的順序維持不變。',
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      prompts: [
        {
          target: 'rs-tr-drv-03',
          label: 'Run Sheet 48213',
          labelZh: '運送計劃 48213',
          kind: 'hotspot',
          side: 'right',
          text: 'Now open run sheet **48213**, which is on the road.',
          textZh: '接著開啟正在運送中的運送計劃**48213**。',
        },
      ],
    },
    {
      ...road,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-read-first',
          label: 'Run Sheet status',
          labelZh: '運送計劃狀態',
          kind: 'callout',
          side: 'left',
          text: "This run is in progress. Check how far the driver has travelled and when they are due back.",
          textZh: "這趟運送計劃正在進行中。這裡顯示配送進度和預計返回的時間。",
        },
      ],
    },
    {
      ...road,
      advanceOn: 'click',
      skipWhen: 'rs-stop-level',
      prompts: [
        {
          target: 'rs-stop-2',
          label: 'Stop 2',
          labelZh: '第 2 站',
          kind: 'hotspot',
          side: 'left',
          text: 'Open stop 2, already reached.',
          textZh: '開啟已抵達的第 2 站。',
        },
      ],
    },
    {
      ...road,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="rs-order-items-panel-S0170044"]',
      prompts: [
        {
          target: 'rs-order-items-S0170044',
          label: 'S0170044 items',
          labelZh: 'S0170044 品項',
          kind: 'hotspot',
          side: 'left',
          text: 'Expand order **S0170044**, which has a reported exception.',
          textZh: '展開有回報異常的訂單**S0170044**。',
        },
      ],
    },
    {
      ...road,
      advanceOn: 'click',
      prompts: [
        {
          target: 'rs-open-order-S0170044',
          label: 'Open in Order Status',
          labelZh: 'Open in Order Status（在訂單狀態開啟）',
          kind: 'hotspot',
          side: 'left',
          text: 'Select **Open in Order Status** to check the exception on this order.',
          textZh: '點選 **Open in Order Status**（在訂單狀態開啟），查看這筆訂單的異常紀錄。',
        },
      ],
    },
    {
      route: '/run-management/order-status/S0170044',
      page: 'Order S0170044',
      pageZh: '訂單 S0170044',
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-exceptions',
          label: 'Exception reports',
          labelZh: '異常回報紀錄',
          kind: 'callout',
          side: 'left',
          text: "The report for **S0170044** shows the affected items and quantities. This is the same record you saw in Run Sheets.",
          textZh: "**S0170044** 的異常紀錄列出受影響的品項和數量。這就是剛才在運送計劃看到的那筆紀錄。",
        },
      ],
    },
  ],
  end: {
    title: "That's Run Sheets",
    titleZh: '運送計劃導覽結束',
    text: 'Follow a run, open its stops and exceptions, go to an order in Order Status, or reorder the stops with a draft you simulate and confirm before saving.',
    textZh: '可追蹤運送進度、查看站點與異常，前往訂單狀態處理訂單，或用草稿調整站點順序，並在儲存前模擬與確認。',
  },
};

const draftOnly = new Set(['rs-reorder', 'rs-stops', 'rs-reorder-simulate', 'rs-reorder-cancel']);
export const runSheets = !readOnlyRunSheets ? original : {
  ...original,
  title: 'Run Sheets: stops and order details',
  titleZh: '運送計劃：站點與訂單明細',
  steps: original.steps.filter(step => !draftOnly.has(step.prompts[0].target))
    .map(step => step.skipWhen === 'rs-reorder' ? {...step, skipWhen: 'rs-stops'} : step),
  end: {
    ...original.end,
    text: "Run Sheets shows progress and stops. To check proof of delivery, open a delivered order in Order Status.",
    textZh: "運送計劃顯示配送進度和站點。要查看簽收證明，請到「訂單狀態」開啟已送達的訂單。",
  },
};
