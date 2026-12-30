// Run Sheets are for following a run (design v3: monitor-only). The tour points at reading controls
// only; changes are made in Order Management.

const SHEET = '/run-management/run-sheets/48214';
const sheet = { route: SHEET, page: 'Run Sheet 48214', pageZh: '運送計劃 48214' };
const ROAD = '/run-management/run-sheets/48213';
const road = { route: ROAD, page: 'Run Sheet 48213', pageZh: '運送計劃 48213' };

export const runSheets = {
  id: 'run-sheets',
  title: 'Run Sheets: route, stops and progress',
  titleZh: '運送計劃：路線、站點與進度',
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
          text: "Start with Run Sheet 48214 and trace its route. Check its progress here before you open a stop.",
          textZh: "先查看運送計劃 48214 的路線和配送進度，再開啟站點。",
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
          text: 'Open stop 1 to see its orders.',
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
      backToRun: 1,
      advanceOn: 'next',
      prompts: [
        {
          target: 'css:[data-testid^="rs-order-items-panel-"]',
          label: 'Items',
          labelZh: '品項',
          kind: 'callout',
          side: 'left',
          text: "These are the items and quantities for this stop. **Open in Order Status** leads to “Edit Order” or “Report Exception” when available.",
          textZh: "這裡列出此站的品項和數量。**Open in Order Status** 會開啟訂單明細，依訂單狀態提供「Edit Order」（編輯訂單）或「Report Exception」（回報異常）等操作。",
        },
      ],
    },
    {
      ...sheet,
      advanceOn: 'click',
      skipWhen: 'rs-stops',
      prompts: [
        {
          target: 'rs-stop-back',
          label: 'Stops',
          labelZh: 'Stops（站點）',
          kind: 'hotspot',
          side: 'left',
          text: 'Go back to **Stops** to see the list again.',
          textZh: '回到**Stops**（站點）。',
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
          text: 'Now open Run Sheet **48213** to see the driver’s progress on the road.',
          textZh: '接著開啟正在運送中的運送計劃**48213**。',
        },
      ],
    },
    {
      ...road,
      backToRun: 1,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-read-first',
          label: 'Run Sheet status',
          labelZh: '運送計劃狀態',
          kind: 'callout',
          side: 'left',
          text: "This Run Sheet is in progress. Check how far the driver has travelled and when they are due back.",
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
          text: 'This later example shows a reported exception at stop 2. Open the stop.',
          textZh: '這是稍後的紀錄。請開啟第 2 站查看異常回報。',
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
          text: 'Order **S0170044** has a reported exception. Expand it to see its items.',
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
      backToRun: 7,
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-exceptions',
          label: 'Exception reports',
          labelZh: '異常回報紀錄',
          kind: 'callout',
          side: 'left',
          text: "**S0170044** shows the damage report. For proof of delivery, open S0170017 in Order Status.",
          textZh: "**S0170044** 顯示商品破損的回報。若要核對簽收證明，請到「訂單狀態」開啟 S0170017。",
        },
      ],
    },
  ],
  end: {
    title: "That's Run Sheets",
    titleZh: '運送計劃導覽結束',
    text: "Run Sheets shows progress and stops. To check proof of delivery, open a delivered order in Order Status.",
    textZh: "運送計劃顯示配送進度和站點。要查看簽收證明，請到「訂單狀態」開啟已送達的訂單。",
  },
};
