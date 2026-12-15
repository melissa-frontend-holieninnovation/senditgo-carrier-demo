// Tour: Insight, how the week went (Carrier Demo Insight V2, 11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js. Two additions, used here only:
//   locales  ['en', 'zh-TW']: every text has a Chinese twin (textZh, labelZh, pageZh, titleZh), shown while the
//            demo is in Traditional Chinese (Profile › Language). Changing the language keeps the step.
//   back     true: a Back button beside Next.
// This tour only explains: it opens Hours Worked, Distance Driven, Operational Exceptions and two tabs, and never saves, exports or
// filters anything. It teaches the page's own controls: the three tabs and their metrics, the hover help, Find a card
// (which searches visible metrics), Search driver name (which filters the Drivers table and records only), the existing
// Export Table and Export Chart, and the Operational Exceptions breakdown (one amber tone per category, not a ranking).

export const insight = {
  id: 'insight',
  title: 'Insight: how the week went',
  titleZh: '洞察分析：本週表現',
  locales: ['en', 'zh-TW'],
  back: true,
  minWidth: 1024,
  steps: [
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-tabs',
          label: 'Insight category',
          labelZh: '洞察分析類別',
          kind: 'callout',
          text: 'Three tabs: **Delivery Performance**, **Routing Plan** and **Operational Cost**. Each answers a different question about the week.',
          textZh: '三個頁籤：**配送表現**、**路線規劃**與**營運成本**，各自回答本週的不同問題。',
        },
        {
          target: 'insight-week',
          label: 'Week',
          labelZh: '週',
          kind: 'callout',
          side: 'left',
          text: 'Pick the week. Only closed days are counted.',
          textZh: '選擇週次。只計入已結束的日期。',
          optional: true,
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'delivery-topics',
          label: 'Delivery Performance metrics',
          labelZh: '配送表現指標',
          kind: 'callout',
          text: '**Delivery Performance** has four cards: delivery success, volume and exceptions, completion and proof, and driver time and distance.',
          textZh: '**配送表現**分成四張卡片：配送成功、配送量與異常、完成與簽收證明，以及司機時數與距離。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="insight-card-hoursWorked"][aria-pressed="true"]',
      prompts: [
        {
          target: 'insight-card-hoursWorked',
          label: 'Hours Worked',
          labelZh: '工作時數',
          kind: 'hotspot',
          side: 'right',
          text: 'Select **Hours Worked** to compare drivers, then see their daily hours below the chart.',
          textZh: '選擇**工作時數**，比較各司機的時數，再到圖表下方查看每日明細。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-card-hoursWorked',
          label: 'Hours Worked',
          labelZh: '工作時數',
          kind: 'callout',
          side: 'right',
          text: 'Hover over a metric or use Tab to read its definition. Each bar here compares one driver’s hours with the plan.',
          textZh: '將游標移到指標上，或按 Tab 鍵查看說明。每根長條都能用來比較一位司機的實際時數與預定時數。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-card-search',
          label: 'Find a card',
          labelZh: '尋找指標',
          kind: 'callout',
          side: 'left',
          text: 'In **Find a card**, a search for “fuel” finds **Fuel Estimate**. Selecting it opens Operational Cost and highlights the card.',
          textZh: '在**尋找指標**輸入「fuel」或「燃料」，即可找到**燃料費用估算**。選取後會切換到「營運成本」並標示該卡片。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-driver-search',
          label: 'Search driver name',
          labelZh: '搜尋司機姓名',
          kind: 'callout',
          // Left of the field, over the table head: above it the prompt would cover the chart's week labels.
          side: 'left',
          text: '**Search driver name** filters the daily table. Select a day’s figure to check the details.',
          textZh: '用**搜尋司機姓名**篩選每日明細，點選某天的數值即可查看明細。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="insight-card-distanceDriven"][aria-pressed="true"]',
      prompts: [
        {
          target: 'insight-card-distanceDriven',
          label: 'Distance Driven',
          labelZh: '行駛距離',
          kind: 'hotspot',
          side: 'right',
          text: 'Select **Distance Driven** to compare each driver’s actual and planned kilometres. The table below shows daily distances.',
          textZh: '選擇**行駛距離**，比較各司機實際與預定的公里數。下方表格會列出每天的行駛距離。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-weekly-view',
          label: 'Weekly records view',
          labelZh: '每週紀錄檢視',
          kind: 'callout',
          side: 'left',
          text: "**Driver Weekly Records** compares each driver's actual and expected hours and distance. Switch between **Chart** and **Table**.",
          textZh: '**司機每週紀錄**比較各司機的實際與預期時數及距離，可切換**圖表**與**表格**。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-exports',
          label: 'Export Table and Export Chart',
          labelZh: '匯出表格與匯出圖表',
          kind: 'callout',
          side: 'left',
          text: '**Export Table** downloads the Drivers table as a CSV file, and **Export Chart** saves the chart as an image. A driver search narrows the rows **Export Table** includes.',
          textZh: '**匯出表格**會將司機表格下載為 CSV 檔，**匯出圖表**則將圖表存成圖片。搜尋司機姓名後，**匯出表格**只包含符合的司機。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="insight-card-operationalExceptions"][aria-pressed="true"]',
      prompts: [
        {
          target: 'insight-card-operationalExceptions',
          label: 'Operational Exceptions',
          labelZh: '營運異常',
          kind: 'hotspot',
          // Left: the card's own hover help opens on its right when the card takes focus.
          side: 'left',
          text: "Select **Operational Exceptions** to see the week's exception events by category.",
          textZh: '選擇**營運異常**，查看本週各類異常事件。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-composition',
          label: 'Operational Exceptions breakdown',
          labelZh: '營運異常分類',
          kind: 'callout',
          text: 'The bar splits the events into five categories, each in its own amber tone with its count. The tones only tell them apart: they are not a severity ranking.',
          textZh: '長條將異常事件分成五類，各有自己的琥珀色調與件數。色調只用來區分類別，並不代表嚴重程度排序。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'click',
      prompts: [
        {
          target: 'insight-tab-routing',
          label: 'Routing Plan',
          labelZh: '路線規劃',
          kind: 'hotspot',
          text: 'Open **Routing Plan**.',
          textZh: '開啟**路線規劃**。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-card-row',
          label: 'Routing Plan metrics',
          labelZh: '路線規劃指標',
          kind: 'callout',
          text: '**Time Between Stops** can include time that is neither recorded travel nor dwell. GPS gaps or time offline can explain the difference.',
          textZh: '**站點間時間**不一定等於行駛時間與停留時間的總和。GPS 訊號中斷或裝置離線都可能造成差異。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'click',
      prompts: [
        {
          target: 'insight-tab-cost',
          label: 'Operational Cost',
          labelZh: '營運成本',
          kind: 'hotspot',
          text: 'Open **Operational Cost**.',
          textZh: '開啟**營運成本**。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-card-row',
          label: 'Operational Cost metrics',
          labelZh: '營運成本指標',
          kind: 'callout',
          text: '**Operational Cost** shows fuel and toll estimates. These are estimates, not invoices.',
          textZh: '**營運成本**顯示燃料費用與過路費的估算值，實際金額請以帳單為準。',
        },
      ],
    },
    {
      route: '/insight',
      page: 'Insight',
      pageZh: '洞察分析',
      advanceOn: 'next',
      prompts: [
        {
          target: 'insight-reading',
          label: 'Reading this figure',
          labelZh: '數值說明',
          kind: 'callout',
          side: 'bottom',
          text: "Read the selected metric’s weekly summary here. **Check next** suggests where to investigate.",
          textZh: "這裡顯示所選指標的每週摘要。**接著查看**會提示可以從哪裡查起。",
        },
      ],
    },
  ],
  end: {
    title: "That's Insight",
    titleZh: '洞察分析導覽完成',
    text: "You've seen the three tabs and their metrics, the hover help, Find a card, the drivers search, the exports and the Operational Exceptions breakdown. Explore freely: this demo changes no real data.",
    textZh: '已介紹三個頁籤及其指標、指標說明、尋找指標、司機搜尋、匯出功能與營運異常分類。歡迎自由瀏覽：此展示不會變更任何真實資料。',
  },
};
