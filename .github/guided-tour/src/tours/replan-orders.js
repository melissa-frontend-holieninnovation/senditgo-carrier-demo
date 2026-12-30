// Tour: Replan Orders on the Order Management map (design v4, approved 16 Dec 2026).
//
// Replaces the Change Driver panel tour. Old links still work: `aliases` keeps ?tour=change-driver and
// ?tour=express-dispatch, and the demo sends /run-management/express-dispatch to Order Management with the link's
// lang and tour kept.
//
// Liam Wilson (Run Sheet 48213) is on the road and running late. The visitor Cmd or Ctrl-clicks his van to select
// every Order that can still move, opens his Run Sheet card on the map and unticks S0170023 (stop 6), then starts
// Replan Orders from the bar. Sophie Taylor's route is the Suggested target; Olivia Parker is added with Cmd or
// Ctrl-click; Split by nearest shares the Orders out; Liam's stop 5 is sent to Olivia from its ring. Review opens with
// the Handovers (17 Dec: first in the card, a heading per pair, Where to meet, one shared scan choice with Keep existing
// scan as the default), then one summary per Run Sheet. The visitor then leaves through Cancel and Discard and
// clears the selection: Assign is only pointed at, never clicked, and nothing is sent or saved.
//
// A step that needs Cmd or Ctrl held (select-route, add-target) moves on by itself once the result is on screen
// (`skipWhen`), and `allow` lets that marker take the click. If the visitor skips the Cmd or Ctrl-click with Next,
// Select remaining Orders in the card ticks the same Orders, and Split by nearest says there is nothing to split.
//
// The tour works on the map itself: map markers are its targets. When the map cannot load, every map step finishes
// with that explanation instead of a "Can't find".

const om = '/run-management/order-management';
const page = { route: om, page: 'Order Management', pageZh: '訂單管理' };

const RUN = 'plan-48213';
const VAN = 'css:[data-testid="map-driver"][data-driver-uid="drv-03"]';
const CARD = '[data-testid="om-replan-run-card"]';
const KEEP = 'S0170023';
const tick = `${CARD} [data-testid="om-pick-${KEEP}"]`;
// The bar's own buttons get their ids from the bar's (`<bar id>-clear`), so the build has no literal to check: they
// are found inside the bar, whose id the build does write.
const REPLAN_CANCEL = 'css:[data-testid="om-replan-bar"] [data-testid$="-clear"]';
const CLEAR = '[data-testid="om-selection-bar"] [data-testid$="-clear"]';

const mapUnavailable = {
  when: 'css:[data-testid="om-map-col"] [data-map-state="failed"]',
  message: 'The map did not load, and Replan Orders works on the map. Leave the tour and try again with a working map.',
  messageZh: '地圖未載入，而重新安排訂單要在地圖上操作。請離開導覽，待地圖恢復後再試。',
  action: 'finish',
};

export const replanOrders = {
  id: 'replan-orders',
  aliases: ['change-driver', 'express-dispatch'],
  title: 'Replan Orders: move Orders to other drivers on the map',
  titleZh: '重新安排訂單：在地圖上把訂單改給其他司機',
  locales: ['en', 'zh-TW'],
  restartFresh: true,
  minWidth: 1024,
  steps: [
    {
      ...page,
      way: true, // Order Management opens on its map: this step is only the way there
      advanceOn: 'click',
      skipWhen: 'om-map-col',
      prompts: [
        {
          target: 'css:[data-testid="om-view-toggle"] button[data-value="map"]',
          label: 'Map',
          labelZh: '地圖',
          kind: 'hotspot',
          text: 'Switch to **Map**. Replan Orders works on the map itself.',
          textZh: '切換到**地圖**。重新安排訂單直接在地圖上操作。',
        },
      ],
    },
    {
      ...page,
      id: 'select-route',
      advanceOn: 'next',
      unavailable: mapUnavailable,
      skipWhen: `css:[data-testid="map-route-chip"][data-route-key="${RUN}"]`,
      allow: `[data-testid="map-driver"][data-driver-uid="drv-03"], [data-testid="map-stop"][data-route-key="${RUN}"]`,
      prompts: [
        {
          target: VAN,
          label: 'Liam Wilson’s van',
          labelZh: 'Liam Wilson 的車輛',
          kind: 'callout',
          side: 'left',
          text: 'Hold Cmd or Ctrl and click Liam Wilson’s van. This selects every order on his route that can still move.',
          textZh: '按住 Cmd 或 Ctrl 點選 Liam Wilson 的車輛，選取他路線上所有仍可變更的訂單。',
        },
        {
          target: 'css:[data-testid="map-stop"][data-stop-id="48213-s4"]',
          label: 'Stop 4',
          labelZh: '第 4 站',
          kind: 'callout',
          side: 'right',
          text: 'Hold Cmd or Ctrl while clicking a single stop to add only its orders.',
          textZh: '按住 Cmd 或 Ctrl 點選單一站點，只會加入該站的訂單。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      unavailable: mapUnavailable,
      skipWhen: 'om-replan-run-card',
      prompts: [
        {
          target: VAN,
          label: 'Liam Wilson’s van',
          labelZh: 'Liam Wilson 的車輛',
          kind: 'hotspot',
          side: 'left',
          text: 'Now click the van with no key held. His Run Sheet card opens on the map, with a tick beside each Order.',
          textZh: '這次不按任何鍵，直接點選車輛。他的運送計劃卡會在地圖上開啟，每筆訂單旁都有勾選框。',
        },
      ],
    },
    {
      // Only when the visitor skipped the Cmd or Ctrl-click: nothing is selected, so the bar has no Clear selection.
      // (Not stop 6's tick itself: the card can scroll it out of view, and a skipWhen must be on screen.)
      ...page,
      id: 'select-remaining',
      advanceOn: 'click',
      skipWhen: `css:${CLEAR}`,
      prompts: [
        {
          target: `css:${CARD} [data-testid="om-select-remaining"]`,
          label: 'Select remaining Orders',
          labelZh: '選取剩餘訂單',
          kind: 'hotspot',
          side: 'left',
          text: '**Select remaining Orders** ticks every order on Liam’s Run Sheet that can still move.',
          textZh: '**選取剩餘訂單** 會勾選 Liam 運送計劃上所有仍可變更的訂單。',
        },
      ],
    },
    {
      ...page,
      id: 'untick-order',
      advanceOn: 'click',
      untick: true,
      skipWhen: `css:${tick}:not(:checked)`,
      prompts: [
        {
          target: `css:${tick}`,
          label: KEEP,
          labelZh: KEEP,
          kind: 'hotspot',
          side: 'bottom',
          text: `Untick ${KEEP} at stop 6 so it stays with Liam. The route label and the bar update at once.`,
          textZh: `取消勾選第 6 站的 ${KEEP}，讓它仍由 Liam 配送。路線標籤和下方的選取列會立即更新。`,
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-replan-bar',
      // The demo clock runs between visits: once Liam is due at stop 5 in 10 minutes or less, stops 5 and 6 are locked
      // too and nothing on his run can move, so the bar has no Replan Orders. The tour then says why and finishes.
      unavailable: {
        when: `css:${CARD} [data-testid="stop-lock-48213-s5"]`,
        message: 'Liam is due at stop 5 in 10 minutes or less, so it is locked and none of his ticked Orders can move.',
        messageZh: 'Liam 將在 10 分鐘內抵達第 5 站，該站已鎖定，他已勾選的訂單都無法重新安排。',
        action: 'finish',
      },
      prompts: [
        {
          target: 'om-bar-reassign',
          label: 'Replan Orders',
          labelZh: '重新安排訂單',
          kind: 'hotspot',
          side: 'top',
          text: 'Select **Replan Orders** in the bar. The map then asks which Run Sheet takes the ticked Orders.',
          textZh: '點選下方選取列中的**重新安排訂單**。接著地圖會詢問由哪一份運送計劃接手已勾選的訂單。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      unavailable: mapUnavailable,
      skipWhen: 'om-replan-undo',
      prompts: [
        {
          target: 'css:[data-testid="map-stop"][data-stop-id="48214-s3"]',
          label: 'Sophie Taylor’s stop 3',
          labelZh: 'Sophie Taylor 的第 3 站',
          kind: 'hotspot',
          side: 'right',
          text: 'Sophie Taylor’s route is marked **Suggested**. Click her stop 3 to give all ticked orders to the first Run Sheet you pick.',
          textZh: 'Sophie Taylor 的路線標示為**建議**。點選她的第 3 站，第一個選擇的運送計劃會接手所有已勾選的訂單。',
        },
        {
          target: 'map-pick-banner',
          label: 'Map prompt',
          labelZh: '地圖提示',
          kind: 'callout',
          text: 'The prompt at the top of the map says what to click next.',
          textZh: '地圖上方的提示會說明下一步要點選什麼。',
        },
      ],
    },
    {
      ...page,
      id: 'add-target',
      advanceOn: 'next',
      unavailable: mapUnavailable,
      skipWhen: 'om-replan-split',
      allow: '[data-testid="map-stop"][data-stop-id="48212-s6"]',
      prompts: [
        {
          target: 'css:[data-testid="map-stop"][data-stop-id="48212-s6"]',
          label: 'Olivia Parker’s next stop',
          labelZh: 'Olivia Parker 的下一站',
          kind: 'callout',
          side: 'right',
          text: 'Hold Cmd or Ctrl and click Olivia Parker’s next stop to add her Run Sheet. It takes nothing until you share the Orders out.',
          textZh: '按住 Cmd 或 Ctrl 點選 Olivia Parker 的下一站，加入她的運送計劃。分配訂單之前，她不會接手任何訂單。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      unavailable: {
        when: 'css:[data-testid="om-replan-bar"]:not(:has([data-testid="om-replan-split"]))',
        message: 'Only one Run Sheet is taking these Orders, so there is nothing to split. Continue to Review.',
        messageZh: '目前只有一份運送計劃接手這些訂單，沒有可分配的內容。請繼續前往檢視。',
        action: 'continue',
        nextStep: 'review',
      },
      prompts: [
        {
          target: 'om-replan-split',
          label: 'Split by nearest',
          labelZh: '依最近分配',
          kind: 'hotspot',
          side: 'top',
          text: '**Split by nearest** gives each order to the closest Run Sheet, and **Undo** reverses the split. The bar shows how many orders each one takes.',
          textZh: '**依最近分配**會把每筆訂單分給最近的運送計劃，按**復原**可以還原。下方的選取列會顯示每份運送計劃接手幾筆。',
        },
      ],
    },
    {
      ...page,
      id: 'retarget',
      advanceOn: 'click',
      unavailable: mapUnavailable,
      skipWhen: 'map-overlap-chooser',
      prompts: [
        {
          target: 'css:[data-testid="map-stop"][data-stop-id="48213-s5"]',
          label: 'Liam’s stop 5',
          labelZh: 'Liam 的第 5 站',
          kind: 'hotspot',
          side: 'left',
          text: 'To send one order somewhere else, click Liam’s stop 5, marked with a ring.',
          textZh: '要把單筆訂單改送他處，請點選有圈的站點：Liam 的第 5 站。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      // Olivia is only offered when she was added as a second Run Sheet.
      unavailable: {
        when: 'css:[data-testid="map-overlap-chooser"]:not(:has([data-target-id="plan-48212"]))',
        message: 'Olivia Parker was not added, so this Order has nowhere else to go. Continue to Review.',
        messageZh: '沒有加入 Olivia Parker，這筆訂單沒有其他去處。請繼續前往檢視。',
        action: 'continue',
        nextStep: 'review',
      },
      prompts: [
        {
          target: 'css:[data-testid="map-overlap-option"][data-target-id="plan-48212"]',
          label: 'Olivia Parker',
          labelZh: 'Olivia Parker',
          kind: 'hotspot',
          side: 'right',
          text: 'Choose **Olivia Parker**. That Order now goes to her, and its ring takes her colour.',
          textZh: '選擇 **Olivia Parker**。這筆訂單改由她接手，圓圈也會換成她的顏色。',
        },
      ],
    },
    {
      ...page,
      id: 'review',
      advanceOn: 'click',
      skipWhen: 'om-replan-review-card',
      prompts: [
        {
          target: 'om-replan-review',
          label: 'Review',
          labelZh: '檢視',
          kind: 'hotspot',
          side: 'top',
          text: 'Select **Review** to check the change. Nothing is sent yet.',
          textZh: '點選**檢視**確認這次變更。目前還不會送出任何內容。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      guide: 'replan',
      prompts: [
        {
          target: 'om-replan-handovers',
          label: 'Handovers',
          labelZh: '交接',
          kind: 'callout',
          side: 'left',
          text: 'Liam already has these packages, so Review starts with **Handovers**. It shows one row per receiving driver and how many handovers need a meeting place.',
          textZh: '這些包裹已在 Liam 手上，所以檢視會先列出**交接**：每位接手訂單的司機一行，並顯示還有幾筆尚未選擇會合地點。',
        },
        {
          target: { testid: 'om-replan-where-', match: 'prefix' },
          label: 'Where to meet',
          labelZh: '會合地點',
          kind: 'callout',
          side: 'left',
          text: 'Choose **Where to meet** for each handover: the warehouse, or one of Liam\'s stops still ahead with its time.',
          textZh: '為每筆交接選擇**會合地點**：倉庫，或 Liam 尚未抵達的站點（附預計時間）。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: { testid: 'om-replan-scan-', match: 'prefix' },
          label: 'Scanning',
          labelZh: '掃描',
          kind: 'callout',
          side: 'left',
          text: 'One scan choice covers all handovers. **Keep existing scan** is the default, while **Rescan at handover** asks the receiving driver to scan the packages again.',
          textZh: '所有交接共用一個掃描選項。預設為**沿用原掃描**；選**交接時重新掃描**，接手的司機就要重新掃描。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'om-replan-review-title',
          label: 'Review',
          labelZh: '檢視',
          kind: 'callout',
          side: 'left',
          text: 'Below the handovers, one summary per Run Sheet: distance and time before and after, the finish time and when the shift ends.',
          textZh: '交接下方是每份運送計劃的摘要：變更前後的距離和時間、預計完成時間，以及班別結束時間。',
        },
        {
          target: { testid: 'om-replan-takes-', match: 'prefix' },
          label: 'Takes',
          labelZh: '接手',
          kind: 'callout',
          side: 'top',
          text: '**Takes** and **Gives** count the Orders each Run Sheet gains or hands over.',
          textZh: '**接手**和**轉出**是每份運送計劃增加或交出的訂單筆數。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-replan-confirm-close',
      prompts: [
        {
          target: REPLAN_CANCEL,
          label: 'Cancel',
          labelZh: '取消',
          kind: 'hotspot',
          side: 'top',
          text: '**Assign** would send the change to the drivers. Select **Cancel** instead to see the options for leaving without assigning.',
          textZh: '按**指派**會把變更送給司機，所以這次請改按**取消**。',
        },
        {
          target: 'om-replan-assign',
          label: 'Assign',
          labelZh: '指派',
          kind: 'callout',
          side: 'top',
          text: 'Assign stays off until each handover has a place to meet; the bar names the one still missing.',
          textZh: '每筆交接都選好會合地點後，才能按指派；下方列會指出還缺哪一筆。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: `css:${CLEAR}`,
      prompts: [
        {
          target: 'om-replan-confirm-discard',
          label: 'Discard',
          labelZh: '捨棄',
          kind: 'hotspot',
          side: 'bottom',
          text: 'Select **Discard** to drop the proposed changes. **Save for later** would keep them in Changes.',
          textZh: '點選**捨棄**，放棄這次重新安排。按**稍後處理**則會把它留在「變更」中。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: `css:[data-testid="page-order-management"]:not(:has(${CLEAR}))`,
      prompts: [
        {
          target: `css:${CLEAR}`,
          label: 'Clear selection',
          labelZh: '清除選取',
          kind: 'hotspot',
          side: 'top',
          text: 'Select **Clear selection** to untick Liam’s Orders. His Run Sheet is as it was.',
          textZh: '點選**清除選取**，取消勾選 Liam 的訂單。他的運送計劃維持原樣。',
        },
      ],
    },
  ],
  end: {
    title: 'Replan Orders tour complete',
    titleZh: '重新安排訂單導覽完成',
    text: 'Nothing was sent. Assign sends the revised plan to the drivers, and Undo appears right after it.',
    textZh: '沒有送出任何變更。按「指派」才會把重新安排送給司機，送出後會立即出現「復原」。',
  },
};
