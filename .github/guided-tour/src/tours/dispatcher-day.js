// Tour: a dispatcher's day, from the morning overview to checking a delivery.
//
// Tour format
//   minWidth   narrowest window, in px, the tour is written for; below it the tour
//              shows a notice instead of pointing at controls that are not there
//
// Step format
//   route      page the step belongs to, relative to the site base
//   page       that page's name, used when the tour has to send the user back to it
//   advanceOn  'next'  the prompt carries a Next button
//              'click' the user clicks the control of the FIRST prompt to move on
//   skipWhen   a target that this step asks the user to bring on screen (a menu, a panel).
//              While it is on screen the step is over: skipped if it was there already,
//              ended as soon as it appears. If it goes away during the next step,
//              this step comes back.
//   prompts    one to three; the first is the main one and carries the step counter
//     target   data-testid of the control (see src/anchors.js for the other forms)
//     label    the control's own label, used in "Can't find …" messages
//     kind     'hotspot' pulses (a control to click), 'callout' is a steady ring (an explanation)
//     side     preferred side for the prompt: bottom (default), top, right or left
//     text     one or two sentences for an end user; **bold** marks a label on the screen
//     optional true for a secondary prompt that some demo builds lack: the tour leaves it
//              out where it is missing, and the anchor check reports it without failing

export const dispatcherDay = {
  id: 'dispatcher-day',
  title: "A dispatcher's day",
  titleZh: '調度員的一天',
  locales: ['en', 'zh-TW'],
  // Walked down to this width. Narrower than that the demo starts folding the
  // Run Management tabs away, and steps 3, 5, 8 and 10 ask for a click on one.
  minWidth: 1024,
  steps: [
    {
      route: '/',
      page: 'Home',
      pageZh: '首頁',
      advanceOn: 'next',
      prompts: [
        {
          target: 'home-stats',
          label: "Today's numbers",
          labelZh: '今日數據',
          kind: 'callout',
          text: "Check how many drivers are on shift and how many stops they’ve finished today.",
          textZh: '先看今天有幾位司機當班，以及已完成幾個站點。',
        },
        {
          target: 'home-list-panel',
          label: 'Run Sheets and Orders',
          labelZh: '運送計劃與訂單',
          kind: 'callout',
          side: 'left',
          text: 'Check **Run Sheets** and **Orders** here. Items needing attention come first.',
          textZh: '這裡列出**運送計劃**和**訂單**，需要處理的項目排在前面。',
        },
      ],
    },
    {
      route: '/',
      page: 'Home',
      pageZh: '首頁',
      advanceOn: 'click',
      prompts: [
        {
          target: 'css:a[data-testid="stat-pending"]',
          label: 'Unallocated Orders',
          labelZh: '未分配訂單',
          kind: 'hotspot',
          side: 'bottom',
          text: 'Select **Unallocated Orders** to open them in Order Management. Home only shows them; it changes no Orders.',
          textZh: '點選 **Unallocated Orders**（未分配訂單），在訂單管理中開啟。首頁只顯示，不會變更任何訂單。',
        },
        {
          target: 'legend-unallocated',
          label: 'Unallocated Orders on the map',
          labelZh: '地圖上的未分配訂單',
          kind: 'callout',
          optional: true,
          side: 'left',
          text: 'Pins mark Unallocated Orders on the map. A pin’s card opens that Order in Order Management.',
          textZh: '地圖上的圖釘代表未分配訂單。開啟圖釘卡片，即可在訂單管理中查看該筆訂單。',
        },
      ],
    },
    {
      route: '/run-management/order-management',
      page: 'Order Management',
      pageZh: '訂單管理',
      advanceOn: 'click',
      prompts: [
        {
          target: 'tab-route-planning',
          label: 'Route Planning',
          labelZh: '路線規劃',
          kind: 'hotspot',
          side: 'bottom',
          text: "Your orders are on the left. Open **Route Planning** to see where and when deliveries run.",
          textZh: "未分配訂單列在左側。開啟 **Route Planning**（路線規劃），查看配送區域和時間。",
        },
      ],
    },
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      advanceOn: 'next',
      prompts: [
        {
          target: 'rp-status-line',
          label: 'Region status',
          labelZh: '區域狀態',
          kind: 'callout',
          side: 'left',
          text: "A region's status says whether new Run Sheets use it. Its area can be suburbs, postcodes or a shape drawn on the map.",
          textZh: "區域狀態說明新的運送計劃是否使用此區域。配送範圍可依地區、郵遞區號或地圖上畫出的形狀設定。",
        },
        {
          target: 'rp-regions',
          label: 'Regions',
          labelZh: '區域',
          kind: 'callout',
          side: 'right',
          text: "Each region can have several delivery shifts.",
          textZh: "每個配送區域都可以安排多個班別。",
        },
        {
          target: { testid: 'rp-shift-tl-', match: 'prefix' },
          label: 'Delivery times',
          labelZh: '配送時間',
          kind: 'callout',
          side: 'left',
          optional: true,
          text: "These are the shift's delivery times. Orders received after the order cut-off go to the next delivery day.",
          textZh: "這是班別的配送時間。超過截單時間才收到的訂單，會排到下一個配送日。",
        },
      ],
    },
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      advanceOn: 'click',
      prompts: [
        {
          target: 'tab-order-management',
          label: 'Order Management',
          labelZh: '訂單管理',
          kind: 'hotspot',
          text: "Open **Order Management** to see how orders are assigned to drivers.",
          textZh: "開啟 **Order Management**（訂單管理），看看如何將訂單指派給司機。",
        },
      ],
    },
    {
      route: '/run-management/order-management',
      page: 'Order Management',
      pageZh: '訂單管理',
      advanceOn: 'click',
      skipWhen: 'om-left-rail',
      prompts: [
        {
          target: 'rail-left-open',
          label: 'Orders & Run Sheets',
          labelZh: '訂單與運送計劃',
          kind: 'hotspot',
          text: 'Open **Orders & Run Sheets** to see what is waiting.',
          textZh: '開啟 **Orders & Run Sheets**（訂單與運送計劃）查看待處理的訂單。',
        },
        {
          target: 'om-view-toggle',
          label: 'Map / List',
          labelZh: '地圖和清單',
          kind: 'callout',
          text: '**Map** and **List** show the same Orders in two ways.',
          textZh: '**Map**（地圖）和 **List**（清單）顯示的是同一批訂單。',
        },
      ],
    },
    {
      route: '/run-management/order-management',
      page: 'Order Management',
      pageZh: '訂單管理',
      advanceOn: 'next',
      prompts: [
        {
          target: 'pending-section-toggle',
          label: 'Unallocated Orders',
          labelZh: '未分配訂單',
          kind: 'callout',
          side: 'right',
          text: "**Unallocated Orders** shows how many orders still need a run. Select Next to continue without assigning any.",
          textZh: "**Unallocated Orders**（未分配訂單）顯示尚未排入運送計劃的訂單筆數。點選「下一步」繼續，不會指派訂單。",
        },
        {
          target: { testid: 'pending-order-add-', match: 'prefix' },
          label: 'Assign',
          labelZh: '指派',
          kind: 'callout',
          side: 'right',
          text: "**Assign** places an Order on a driver's route from the map. Nothing changes until you apply it.",
          textZh: "**Assign**（指派）會在地圖上把訂單排入司機的路線。套用之前不會有任何變更。",
        },
        {
          target: 'rail-right-open',
          label: 'Changes',
          labelZh: '變更',
          kind: 'callout',
          text: "**Changes** keeps saved drafts until they are assigned or discarded.",
          textZh: "**Changes**（變更）會保留已儲存的草稿，直到指派或捨棄。",
        },
      ],
    },
    {
      route: '/run-management/order-management',
      page: 'Order Management',
      pageZh: '訂單管理',
      advanceOn: 'click',
      prompts: [
        {
          target: 'tab-run-sheets',
          label: 'Run Sheets',
          labelZh: '運送計劃',
          kind: 'hotspot',
          text: 'Open **Run Sheets** to look up a driver and their run, if they have one.',
          textZh: '開啟 **Run Sheets**（運送計劃），查詢司機與目前的計劃。',
        },
      ],
    },
    {
      route: '/run-management/run-sheets',
      page: 'Run Sheets',
      pageZh: '運送計劃',
      advanceOn: 'next',
      prompts: [
        {
          target: 'rs-show',
          label: 'Show',
          labelZh: '顯示',
          kind: 'callout',
          text: "**Scheduled** and **Completed** describe runs. **Free** describes a driver, not a delivery stage.",
          textZh: "**Scheduled**（已排程）和 **Completed**（已完成）是運送計劃的狀態。**Free**（空檔）指的是司機，不是配送進度。",
        },
        {
          target: { testid: 'rs-tr-', match: 'prefix' },
          label: 'a driver row',
          labelZh: '司機列',
          kind: 'callout',
          text: "Each row shows one driver and their current, upcoming or most recent run, if any.",
          textZh: "每列代表一位司機，並列出目前、即將開始或最近完成的運送計劃。",
        },
      ],
    },
    {
      route: '/run-management/run-sheets',
      page: 'Run Sheets',
      pageZh: '運送計劃',
      advanceOn: 'click',
      prompts: [
        {
          target: 'tab-order-status',
          label: 'Order Status',
          labelZh: '訂單狀態',
          kind: 'hotspot',
          text: "Open **Order Status** to check individual deliveries.",
          textZh: "開啟 **Order Status**（訂單狀態），查看每筆訂單的配送進度。",
        },
      ],
    },
    {
      route: '/run-management/order-status',
      page: 'Order Status',
      pageZh: '訂單狀態',
      advanceOn: 'next',
      prompts: [
        {
          target: 'os-stage-transit',
          label: 'In Transit',
          labelZh: '配送中',
          kind: 'callout',
          text: "**In Transit** filters the list to orders on the road. After the tour, select it once to filter and again to clear.",
          textZh: "**In Transit**（配送中）只會列出正在配送的訂單。導覽結束後，點選一次即可篩選，再點一次即可清除。",
        },
        {
          target: 'os-search',
          label: 'Search Order or invoice',
          labelZh: '搜尋訂單或發票',
          kind: 'callout',
          text: "This search accepts an order or invoice number.",
          textZh: "這裡可以用訂單編號或發票號碼查詢。",
        },
        {
          target: { testid: 'os-status-', match: 'prefix' },
          label: 'Status',
          labelZh: '狀態',
          kind: 'callout',
          side: 'left',
          text: 'This is the individual order’s status. Two orders delivered at the same stop can have different outcomes.',
          textZh: '這是個別訂單的狀態。同一站的兩筆訂單也可能有不同的配送結果。',
        },
      ],
    },
  ],
  end: {
    title: "That's a dispatcher's day",
    titleZh: '調度員的一天導覽完成',
    textZh: '你已看過路線規劃、訂單指派、運送計劃與配送查詢。練習只會改變這個瀏覽器中的展示資料。',
    text: 'You have seen where regions are planned, Orders are assigned, runs are followed and deliveries are checked. Explore freely: this demo changes no real data.',
  },
};
