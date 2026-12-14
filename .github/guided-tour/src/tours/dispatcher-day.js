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
  // Run Management tabs away, and steps 5, 8 and 10 ask for a click on one.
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
          text: "**Today's numbers**: drivers on shift, Run Sheets, stops done and Unallocated Orders.",
          textZh: '**今日數據**：當班司機、運送計劃、已完成站點及未分配訂單。',
        },
        {
          target: 'home-list-panel',
          label: 'Run Sheets and Orders',
          labelZh: '運送計劃與訂單',
          kind: 'callout',
          side: 'left',
          text: "Today's **Run Sheets** and **Orders**. The ones that need attention are listed first.",
          textZh: '今天的**運送計劃**和**訂單**，需要處理的項目排在前面。',
        },
      ],
    },
    {
      route: '/',
      page: 'Home',
      pageZh: '首頁',
      advanceOn: 'click',
      skipWhen: 'nav-child-route-planning',
      prompts: [
        {
          target: 'nav-run-management',
          label: 'Run Management',
          labelZh: '配送管理',
          kind: 'hotspot',
          side: 'right',
          text: 'Open **Run Management**. Planning, assigning and tracking all live here.',
          textZh: '開啟 **Run Management**（配送管理），查看路線規劃、指派與配送進度。',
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
          target: 'nav-child-route-planning',
          label: 'Route Planning',
          labelZh: '路線規劃',
          kind: 'hotspot',
          side: 'right',
          text: 'Start with **Route Planning**: where each region delivers, and when.',
          textZh: '先到 **Route Planning**（路線規劃），查看各區域的配送範圍與時間。',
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
          target: 'rp-area-box',
          label: 'Delivery area',
          labelZh: '配送範圍',
          kind: 'callout',
          side: 'left',
          text: 'Set the delivery area by postcode or suburb, or draw it on the map.',
          textZh: '輸入郵遞區號或郊區名稱，或直接在地圖上畫出配送範圍。',
        },
        {
          target: 'rp-regions',
          label: 'Regions',
          labelZh: '區域',
          kind: 'callout',
          side: 'right',
          text: 'Each **region** is an area your fleet delivers to. Pick one to see or change it.',
          textZh: '每個**區域**代表車隊負責的一個配送範圍。選擇區域即可查看或修改。',
        },
        {
          target: 'rp-times',
          label: 'Delivery times',
          labelZh: '配送時間',
          kind: 'callout',
          side: 'left',
          text: 'Delivery times of the open delivery shift. Orders that come in after the **cut-off** go to the next delivery day.',
          textZh: '這是展開班次的配送時間。超過**截單時間**的訂單會排到下一個配送日。',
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
          text: 'Next, **Order Management**: where Orders get a driver.',
          textZh: '接著開啟 **Order Management**（訂單管理），將訂單指派給司機。',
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
          text: 'Unallocated orders are waiting for a run. The order number opens its delivery details.',
          textZh: '未分配訂單還沒排入運送計劃。點選訂單編號可查看配送明細。',
        },
        {
          target: { testid: 'pending-order-add-', match: 'prefix' },
          label: 'Assign',
          labelZh: '指派',
          kind: 'callout',
          side: 'right',
          text: '**Assign** starts a draft in **Changes**. Use + or an address on an existing route, or choose a driver and shift for a new run.',
          textZh: '選擇 **Assign**（指派）後，**Changes**（變更）會顯示草稿。選好路線後，按 ＋ 或依地址選擇停靠順序；新計劃則選擇司機和班次。',
        },
        {
          target: 'rail-right-open',
          label: 'Changes',
          labelZh: '變更',
          kind: 'callout',
          text: '**Changes** shows your draft above **Recent actions**. Cancel to leave the order unallocated.',
          textZh: '**Changes**（變更）將草稿顯示在 **Recent actions**（近期操作）上方。取消後訂單仍未分配。',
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
          text: 'Filter by a run status such as **Scheduled** or **Completed**. **Free** describes a driver’s availability.',
          textZh: '依**已排程**或**已完成**等狀態篩選。**空檔**表示司機目前可接受指派。',
        },
        {
          target: { testid: 'rs-tr-', match: 'prefix' },
          label: 'a driver row',
          labelZh: '司機列',
          kind: 'callout',
          text: 'A driver row can show an active, upcoming or last closed run. A free driver can have no run sheet.',
          textZh: '每列顯示司機進行中、即將開始或最近結束的運送計劃。空檔司機可能沒有計劃。',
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
          text: 'Last, **Order Status**: find any Order and see where it is.',
          textZh: '最後開啟 **Order Status**（訂單狀態），查詢每筆訂單的進度。',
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
          text: 'Click a stage, such as **In Transit**, to list only those Orders. Click it again to clear that stage.',
          textZh: '選擇**配送中**等階段來篩選訂單。再選一次即可取消這個篩選條件。',
        },
        {
          target: 'os-search',
          label: 'Search Order or invoice',
          labelZh: '搜尋訂單或發票',
          kind: 'callout',
          text: 'Search by order or invoice number. In the sample fleet, S0170044 from run 48213 has a recorded item exception.',
          textZh: '輸入訂單或發票編號。範例車隊的運送計劃 48213 中，訂單 S0170044 有品項異常紀錄。',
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
