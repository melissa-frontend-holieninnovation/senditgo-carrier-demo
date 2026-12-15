// Tour: Order Management, from the Orders waiting for a driver to a Run Sheet's stops.
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins
// (textZh, labelZh, pageZh, titleZh, messageZh) at the top of insight.js. Order Management stays
// in English when the demo is in Traditional Chinese, so the Chinese prompts name each control by
// its English label on screen, in bold, with the Chinese meaning beside it.
//
// This tour starts on the Order Management page and only explains: it never assigns an Order or
// applies a change. It points at panels and cards, not at labels the map draws, so it also works
// where the map cannot load. Each main prompt is a control that stays on screen whatever the
// visitor does on that step (a section heading, not the list under it), and a control that only
// exists in one view or build is a secondary note.
//
// 11 Dec 2026: the order-action words (Change Driver, Delay Delivery,
// Remove Order, Set Delivery Date, Assign Unallocated Orders, Reorder Stops). Evening: Reorder Stops
// map-first. The tour opens Run Sheet 48214 (Scheduled, so its stops can move), switches to the
// Map, starts Reorder Stops, selects Stop 5, selects Stop 2, moves it before, explains why the
// markers keep their numbers, simulates and shows Original, Proposed and Compare, points at the
// final review without opening it, then goes Back and leaves through Cancel: nothing is saved.

// Both targets are visible markers of a legitimate queue state.
const mapUnavailable = {
  when: 'css:[data-testid="om-map-col"] [data-map-state="failed"]',
  message: 'The map did not load, so stop reordering cannot be demonstrated. Leave the tour and try again with a working map.',
  messageZh: '地圖未載入，無法示範調整站點順序。請離開導覽，待地圖恢復後再試。',
  action: 'finish',
};

const unavailableInspection = {
  when: 'css:[data-testid="pending-empty"], [data-testid="pending-section-toggle"][aria-expanded="false"]',
  message:
    'No unallocated order is visible in this list. Continue to the map tools.',
  messageZh: '這個清單目前看不到未分配訂單。請繼續查看地圖工具。',
  action: 'continue',
  nextStep: 'map-tools',
};

const inspectedSummary =
  'css:[data-testid="om-left-rail"] [data-testid^="om-order-summary-"]';

// The Run Sheet the reorder part uses: Scheduled, so its stops can move.
const SHEET = 'plan-48214';
const RUN = '48214';
const page = {
  route: '/run-management/order-management',
  page: 'Order Management',
  pageZh: 'Order Management（訂單管理）',
};

export const orderManagement = {
  id: 'order-management',
  title: 'Order Management: inspect and plan deliveries',
  titleZh: '訂單管理：查看並規劃配送',
  locales: ['en', 'zh-TW'],
  minWidth: 1024,
  steps: [
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-left-rail',
      prompts: [
        {
          target: 'rail-left-open',
          label: 'Orders & Run Sheets',
          labelZh: 'Orders & Run Sheets（訂單與運送計劃）',
          kind: 'hotspot',
          text: "Open **Orders & Run Sheets**: the Orders still waiting for a driver, and today's Run Sheets.",
          textZh: '開啟**Orders & Run Sheets**（訂單與運送計劃）：尚待指派司機的訂單，以及今天的運送計劃。',
        },
        {
          target: 'om-search',
          label: 'Search',
          labelZh: '搜尋',
          kind: 'callout',
          text: "This search accepts an order number, driver name or run sheet number.",
          textZh: "這裡可以用訂單編號、司機姓名或運送計劃編號查詢。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      practiceTask: 'place',
      // Both sections of the rail in one step, straight after the step that opens the rail:
      // closing the rail now brings that step back.
      prompts: [
        {
          target: 'pending-section-toggle',
          label: 'Unallocated Orders',
          labelZh: 'Unallocated Orders（未分配訂單）',
          kind: 'callout',
          side: 'right',
          text: "**Unallocated Orders** are waiting for a run. After the tour, use **Assign** for one or more eligible orders, even if the driver is already on the road.",
          textZh: "**Unallocated Orders**（未分配訂單）尚未排入運送計劃。導覽結束後，可用 **Assign**（指派）將一筆或多筆符合條件的訂單交給已出車的司機。",
        },
        {
          target: { testid: 'pending-order-add-', match: 'prefix' },
          label: 'Assign',
          labelZh: 'Assign（指派）',
          kind: 'callout',
          side: 'right',
          text: "**Assign** opens a draft in **Changes**. The order is not assigned until you confirm.",
          textZh: "點選 **Assign**（指派）後，草稿會顯示在 **Changes**（變更）中。確認前，訂單尚未指派。",
        },
        {
          target: 'runsheet-section-toggle',
          label: 'Run Sheets',
          labelZh: 'Run Sheets（運送計劃）',
          kind: 'callout',
          side: 'right',
          text: "Completed and protected stops stay in place. A new run for a free driver needs an eligible shift.",
          textZh: "已完成和受保護的站點會保留原位。替空檔司機建立運送計劃時，必須選擇可用的班次。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: inspectedSummary,
      unavailable: unavailableInspection,
      prompts: [
        {
          target: { testid: 'pending-select-', match: 'prefix' },
          label: 'the order number',
          labelZh: '訂單編號',
          kind: 'hotspot',
          side: 'right',
          text: 'Open this order number to inspect its delivery and items. The checkbox beside it picks the order for an action.',
          textZh: '點選訂單編號，查看配送與品項。旁邊的勾選框則是選取這筆訂單以執行操作。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      unavailable: unavailableInspection,
      relatedTour: 'on-road',
      prompts: [
        {
          target: inspectedSummary,
          label: 'Order details',
          labelZh: '訂單明細',
          kind: 'callout',
          side: 'right',
          text: 'Read the requested delivery, SKUs and remaining quantities here. Item exceptions appear beside the affected SKU when recorded.',
          textZh: '這裡可查看要求的配送、SKU 與剩餘數量。若有回報品項異常，會顯示在該 SKU 旁。',
        },
      ],
    },
    {
      id: 'map-tools',
      guide: 'markers',
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          // The switch is there in both views; the two map notes only show in Map view.
          target: 'om-view-toggle',
          label: 'Map / List',
          labelZh: 'Map / List（地圖／清單）',
          kind: 'callout',
          side: 'right',
          text: "**Map** shows routes and stops. **List** shows the same work as run sheets.",
          textZh: "**Map**（地圖）顯示路線與站點。**List**（清單）以運送計劃顯示同一批工作。",
        },
        {
          target: 'om-map-select-toggle',
          label: 'Select Orders',
          labelZh: 'Select Orders（選取訂單）',
          kind: 'callout',
          text: '**Select Orders** picks scheduled orders from numbered stops. Unallocated orders have their own checkboxes in the left panel.',
          textZh: '**Select Orders**（選取訂單）可從編號站點選取已排程的訂單。未分配訂單請用左側面板的勾選框。',
        },
        {
          target: 'om-next-stop-legend',
          label: 'Next stops under 10 min are locked',
          labelZh: 'Next stops under 10 min are locked（10 分鐘內的下一站已鎖定）',
          kind: 'callout',
          side: 'top',
          text: "This symbol marks a protected next stop when the driver is less than ten minutes away.",
          textZh: "這個符號表示司機距離下一站不到十分鐘，該站已鎖定。",
          // Not in the demo build of 19 Nov; the tour leaves the note out there.
          optional: true,
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'changes-rail',
      prompts: [
        {
          target: 'rail-right-open',
          label: 'Changes',
          labelZh: 'Changes（變更）',
          kind: 'hotspot',
          text: "Open **Changes** to check drafts and earlier results.",
          textZh: "開啟 **Changes**（變更），查看草稿與先前的結果。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      practice: 'stale-selection',
      prompts: [
        {
          target: 'changes-rail',
          label: 'Changes',
          labelZh: 'Changes（變更）',
          kind: 'callout',
          side: 'left',
          text: "**Recent actions** may show an earlier assignment. In this example, removing the unavailable order leaves the other one selected.",
          textZh: "**Recent actions**（近期操作）可能顯示先前的指派結果。這個練習只移出無法指派的訂單，另一筆仍保留勾選。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-runsheet-overview',
      prompts: [
        {
          target:
            'css:[data-testid="om-view-toggle"] button[data-value="list"]',
          label: 'List',
          labelZh: 'List（清單）',
          kind: 'hotspot',
          text: "Switch to **List** to see today's Run Sheets as cards.",
          textZh: '切換到**List**（清單），以卡片查看今天的運送計劃。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-detail-title',
      unavailable: {
        when: 'css:[data-testid="om-runsheet-overview"] [data-brand-part="empty-state"]',
        message:
          'There are no run sheets to inspect in this view. You can finish the tour here.',
        messageZh: '這個檢視沒有可查看的運送計劃。可以在這裡結束導覽。',
        action: 'finish',
      },
      prompts: [
        {
          // Sophie Taylor's Run Sheet 48214 is Scheduled, so the stops can move later in the tour.
          target: `om-overview-${SHEET}`,
          label: 'Run Sheet 48214',
          labelZh: '運送計劃 48214',
          kind: 'hotspot',
          text: "Open Sophie Taylor's run sheet to inspect its stops and orders. Available actions depend on your role and the stop and run status.",
          textZh: '開啟 Sophie Taylor 的運送計劃，查看站點與訂單。可用的操作取決於角色，以及站點與運送計劃的狀態。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      unavailable: {
        when: 'om-detail-idle',
        message:
          'This driver has no run sheet to inspect. You can finish the tour here.',
        messageZh: '這位司機沒有可查看的運送計劃。可以在這裡結束導覽。',
        action: 'finish',
      },
      prompts: [
        {
          target:
            'css:[data-testid="om-detail-panel"]:not(:has([data-testid="om-detail-idle"])) [data-testid="om-detail-figures"]',
          label: 'Run Sheet summary',
          labelZh: '運送計劃摘要',
          kind: 'callout',
          text: "The summary shows the shift and route totals. Each order number below links to its delivery details.",
          textZh: "這裡列出班次和整趟路線的摘要。下方每筆訂單的編號都連到該筆配送明細。",
        },
        {
          target: { testid: 'stop-time-', match: 'prefix' },
          label: 'Stop time',
          labelZh: '站點時間',
          kind: 'callout',
          text: 'Plan is the scheduled time, ETA is the estimate and Arrived is shown once an arrival is recorded.',
          textZh: 'Plan 是排定時間，ETA 是預估時間，記錄抵達後會顯示 Arrived。',
        },
        {
          target: 'om-select-all',
          label: 'Pick every Order on this Run Sheet',
          labelZh: 'Pick every Order on this Run Sheet（選取此運送計劃所有訂單）',
          kind: 'callout',
          text: 'Selection skips warehouse stops and orders at the protected next stop. Each action has its own eligibility checks.',
          textZh: '選取時會略過倉庫站點與受保護的下一站訂單。每個操作都有各自的資格檢查。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      practiceTask: 'transfer',
      prompts: [
        {
          target: { testid: 'stop-actions-', match: 'prefix' },
          label: 'Order actions',
          labelZh: '訂單操作',
          kind: 'callout',
          text: "**Change Driver** moves an order to another driver. **Delay Delivery** sends it back to Unallocated Orders; **Remove Order** ends delivery.",
          textZh: "**Change Driver**（更換司機）可將訂單改派給另一位司機。**Delay Delivery**（延後配送）會將訂單退回未分配訂單；**Remove Order**（移除訂單）則是不再配送。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-map-reorder',
      prompts: [
        {
          target:
            'css:[data-testid="om-view-toggle"] button[data-value="map"]',
          label: 'Map',
          labelZh: 'Map（地圖）',
          kind: 'hotspot',
          text: 'Switch to **Map**. Reorder Stops works on the map itself.',
          textZh: '切換到**Map**（地圖），在地圖上直接調整站點順序。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      unavailable: mapUnavailable,
      skipWhen: 'reorder-dock',
      prompts: [
        {
          target: 'om-map-reorder',
          label: 'Reorder Stops',
          labelZh: 'Reorder Stops（調整站點順序）',
          kind: 'hotspot',
          text: 'Click **Reorder Stops**. It starts a draft on the map; nothing is saved until you confirm it.',
          textZh: '點選**Reorder Stops**（調整站點順序），會在地圖上開始一份草稿；確認前不會儲存。',
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="reorder-pin"][data-state="picked"]',
      prompts: [
        {
          target: `css:[data-testid="reorder-pin"][data-stop-id="${RUN}-s5"]`,
          label: 'Stop 5',
          labelZh: 'Stop 5（第 5 站）',
          kind: 'hotspot',
          side: 'left',
          text: 'Select the numbered stop to move: **Stop 5**.',
          textZh: '點選要移動的編號站點：**Stop 5**（第 5 站）。',
        },
        {
          target: 'om-reorder-sequence',
          label: 'Stop sequence',
          labelZh: '站點順序',
          kind: 'callout',
          side: 'right',
          text: "The list shows the same stops as the map. This exercise uses the numbered pins.",
          textZh: "清單與地圖顯示相同的站點。這次練習使用地圖上的編號標記。",
          optional: true,
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      skipWhen: 'reorder-choice',
      prompts: [
        {
          target: `css:[data-testid="reorder-pin"][data-stop-id="${RUN}-s2"]`,
          label: 'Stop 2',
          labelZh: 'Stop 2（第 2 站）',
          kind: 'hotspot',
          side: 'right',
          text: 'Now select the target: **Stop 2**.',
          textZh: '接著點選目標站點：**Stop 2**（第 2 站）。',
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      skipWhen: 'reorder-sequence-line',
      prompts: [
        {
          target: 'reorder-move-before',
          label: 'Move Before Stop 2',
          labelZh: 'Move Before Stop 2（移到第 2 站之前）',
          kind: 'hotspot',
          side: 'top',
          text: 'Choose **Move Before Stop 2**. **Move After** would put it right after the target instead.',
          textZh: '選擇**Move Before Stop 2**（移到第 2 站之前）。若選 **Move After**（移到之後），則會排在目標站之後。',
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'next',
      prompts: [
        {
          target: 'reorder-sequence-line',
          label: 'Proposed order',
          labelZh: '建議順序',
          kind: 'callout',
          side: 'top',
          text: "Check that **5** now comes before **2**. Pins keep their numbers so you can follow the same stops.",
          textZh: "確認 **5** 排在 **2** 前面。地圖標記保留原本的編號，方便比對同一站。",
        },
        {
          target: 'reorder-schematic-note',
          label: 'Schematic lines',
          labelZh: '示意線',
          kind: 'callout',
          side: 'bottom',
          text: 'The solid line is the current route. Dashed lines only sketch the new order; they are not road routing.',
          textZh: '實線是目前的路線。虛線只是示意新的順序，並非實際道路路線。',
          optional: true,
        },
        {
          target: 'reorder-undo',
          label: 'Undo',
          labelZh: 'Undo（復原）',
          kind: 'callout',
          side: 'top',
          text: '**Undo** takes back the last move. **Cancel** leaves the draft and keeps the saved order.',
          textZh: '**Undo**（復原）會撤回上一步移動。**Cancel**（取消）會離開草稿，保留已儲存的順序。',
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      skipWhen: 'route-change-card',
      prompts: [
        {
          target: 'reorder-simulate',
          label: 'Preview route',
          labelZh: 'Preview route（預覽路線）',
          kind: 'hotspot',
          side: 'top',
          text: 'Select **Preview route** to check the new stop order. This does not assign it.',
          textZh: '點選 **Preview route**（預覽路線），確認調整後的站點順序。此時還不會指派。',
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'next',
      prompts: [
        {
          target: 'route-change-card',
          label: 'Route comparison',
          labelZh: '路線比較',
          kind: 'callout',
          side: 'right',
          text: 'Compare distance and drive time with the saved route. If you move another stop, check the route again.',
          textZh: '比較新舊路線的距離與行車時間。若再調整站點順序，請重新預覽路線。',
        },
        {
          target: 'route-change-views',
          label: 'Original · Proposed · Compare',
          labelZh: 'Original · Proposed · Compare（原路線・新路線・比較）',
          kind: 'callout',
          side: 'right',
          text: "**Original** shows the saved route, **Proposed** shows the draft and **Compare** shows both.",
          textZh: "**Original** 顯示原路線，**Proposed** 顯示草稿，**Compare** 可同時查看兩條路線。",
          optional: true,
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'next',
      prompts: [
        {
          target: 'route-change-apply',
          label: 'Use This Route',
          labelZh: 'Use This Route（使用此路線）',
          kind: 'callout',
          side: 'top',
          text: "**Use This Route** opens a final review. This practice stops before you confirm any changes.",
          textZh: "**Use This Route**（使用此路線）會開啟最後的確認畫面。這次練習不會送出變更。",
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      skipWhen: 'reorder-dock',
      prompts: [
        {
          target: 'route-change-back',
          label: 'Back',
          labelZh: 'Back（返回）',
          kind: 'hotspot',
          side: 'top',
          text: "Select **Back** to return to the draft without saving the new stop order.",
          textZh: "點選 **Back**（返回），回到草稿，不儲存新的站點順序。",
        },
      ],
    },
    {
      ...page,
      unavailable: mapUnavailable,
      advanceOn: 'click',
      prompts: [
        {
          target: 'reorder-discard',
          label: 'Cancel',
          labelZh: 'Cancel（取消）',
          kind: 'hotspot',
          side: 'top',
          text: "Select **Cancel** to discard the draft and keep the original stop order.",
          textZh: "點選 **Cancel**（取消），捨棄草稿並保留原本的站點順序。",
        },
      ],
    },
  ],
  end: {
    title: "That's Order Management",
    titleZh: '訂單管理導覽結束',
    text: 'You can review unallocated orders, check a draft assignment or inspect a run sheet in the demo.',
    textZh: '可以回到未分配訂單、檢視指派草稿，或在展示站查看運送計劃。',
  },
};
