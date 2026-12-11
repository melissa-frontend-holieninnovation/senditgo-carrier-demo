// Tour: Run Sheets, view first: a run's progress, its stops, an Order's details and proof, the way to the Order, and
// Reorder Stops (11 Dec 2026, current direction).
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins at the top of insight.js.
// Run Sheets stays in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// It opens Run Sheet 48214 (Scheduled), expands stop 1 and its order (details and items as they are, read only; Edit
// Order and Report Exception are in Order Status, Change Driver in Order Management), then walks the original Reorder
// Stops workflow (Reorder Stops → drag → Simulate) and leaves through Cancel before simulating. It then opens Run Sheet 48213 (on the road), stop 2: the proof of delivery and
// a recorded exception, read only, and follows the order's link to Order Status. It never saves or reports anything.

const SHEET = '/run-management/run-sheets/48214';
const sheet = { route: SHEET, page: 'Run Sheet 48214', pageZh: '運送計劃 48214' };
const ROAD = '/run-management/run-sheets/48213';
const road = { route: ROAD, page: 'Run Sheet 48213', pageZh: '運送計劃 48213' };

export const runSheets = {
  id: 'run-sheets',
  title: 'Run Sheets: progress, stops, proof and stop order',
  titleZh: '運送計劃：進度、站點、簽收證明與站點順序',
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
          text: 'Where this run stands: its status and what comes next.',
          textZh: '這個運送計劃目前的狀況：狀態與下一步。',
        },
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
          text: 'The order’s delivery details and items, as they are. A run sheet is for watching the run: nothing on the order is edited here.',
          textZh: '這筆訂單的配送資料與品項，照實顯示。運送計劃用來查看運送進度，這裡不編輯訂單。',
        },
        {
          target: { testid: 'rs-open-order-', match: 'prefix' },
          label: 'Open in Order Status',
          labelZh: 'Open in Order Status（在訂單狀態開啟）',
          kind: 'callout',
          side: 'left',
          text: '**Open in Order Status** goes to this order, where **Edit Order** (details and items) and **Report Exception** are.',
          textZh: '**Open in Order Status**（在訂單狀態開啟）會前往這筆訂單，**Edit Order**（編輯訂單，含配送資料與品項）與**Report Exception**（回報異常）都在那裡。',
        },
        {
          target: 'rs-stop-actions',
          label: 'Order actions',
          labelZh: '訂單操作',
          kind: 'callout',
          side: 'top',
          text: '**Delay Delivery**, **Return to Unallocated** and **Remove Order** stay here. **Change Driver** opens in Order Management.',
          textZh: '**Delay Delivery**（延後配送）、**Return to Unallocated**（退回未分配）與**Remove Order**（移除訂單）仍在這裡；**Change Driver**（更換司機）則在訂單管理開啟。',
          optional: true,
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
          text: 'On the map the current route stays; dashed lines show the new order as a sketch, not road routing. Addresses never move.',
          textZh: '地圖上保留目前路線；虛線以示意方式呈現新順序，並非實際道路路線。地址不會移動。',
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
          text: 'After a move, **Simulate** works out the route for the new order with its distance and drive time. You confirm it before it is saved.',
          textZh: '移動站點後，**Simulate**（模擬）會為新順序計算路線，並顯示距離與行駛時間；確認之後才會儲存。',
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
          text: 'On the road: the progress so far and when the driver is due back.',
          textZh: '運送中：目前的進度，以及司機預計返回的時間。',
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
      skipWhen: 'css:[data-testid^="rs-proof-S"]',
      prompts: [
        {
          target: 'rs-proof-toggle',
          label: 'Proof of delivery',
          labelZh: 'Proof of delivery（簽收證明）',
          kind: 'hotspot',
          side: 'left',
          text: 'Open **Proof of delivery**.',
          textZh: '展開**Proof of delivery**（簽收證明）。',
        },
      ],
    },
    {
      ...road,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-proof',
          label: 'Proof of delivery',
          labelZh: '簽收證明',
          kind: 'callout',
          side: 'left',
          text: 'The proof as recorded for each order at this stop: who signed, when and how.',
          textZh: '依紀錄顯示這一站每筆訂單的簽收證明：簽收人、時間與方式。',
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
          text: 'The recorded exception stays here, read only. Click **Open in Order Status** to go to the order.',
          textZh: '已記錄的異常會留在這裡，唯讀。點選**Open in Order Status**（在訂單狀態開啟）前往這筆訂單。',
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
          text: 'The same record in Order Status, which owns the order’s work: Edit Order, Report Exception, Delay Delivery.',
          textZh: '訂單狀態顯示同一筆紀錄，訂單相關的操作都在這裡：Edit Order（編輯訂單）、Report Exception（回報異常）、Delay Delivery（延後配送）。',
        },
      ],
    },
  ],
  end: {
    title: "That's Run Sheets",
    titleZh: '運送計劃導覽結束',
    text: 'Follow a run, open its stops, proof and exceptions, go to an order in Order Status, or reorder the stops with a draft you simulate and confirm before saving.',
    textZh: '可追蹤運送進度、查看站點、簽收證明與異常，前往訂單狀態處理訂單，或用草稿調整站點順序，並在儲存前模擬與確認。',
  },
};
