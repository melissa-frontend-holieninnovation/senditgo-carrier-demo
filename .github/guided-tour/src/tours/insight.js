// Tour: Insight, how the week went (Carrier Demo Insight V2, 11 Dec 2026).
//
// The format is described at the top of dispatcher-day.js. Two additions, used here only:
//   locales  ['en', 'zh-TW']: every text has a Chinese twin (textZh, labelZh, pageZh, titleZh), shown while the
//            demo is in Traditional Chinese (Profile › Language). Changing the language keeps the step.
//   back     true: a Back button beside Next.
// This tour only explains: it opens Hours Worked, Operational Exceptions and two tabs, and never saves, exports or
// filters anything. It teaches the page's own controls: the three tabs and their metrics, the hover help, Find a card
// (which searches all 20 metrics), Search driver name (which filters the Drivers table and records only), the existing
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
          text: 'Select **Hours Worked** to open its chart, its drivers and Driver Weekly Records.',
          textZh: '選擇**工作時數**，開啟其圖表、司機明細與司機每週紀錄。',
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
          text: 'Hover over a metric, or move to it with the Tab key, to read what it measures and how the week compares.',
          textZh: '將游標移到指標上，或用 Tab 鍵移到指標，即可查看計算方式及本週的比較結果。',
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
          text: '**Find a card** searches all 20 metrics by name, meaning or question, in English or Chinese. Choose one to open its tab.',
          textZh: '**尋找指標**可依名稱、意義或問題搜尋全部 20 項指標，中英文皆可。選擇結果即可開啟對應頁籤。',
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
          text: '**Search driver name** narrows the Drivers table and its records. The Fleet figures and the comparison with the Fleet average stay the same.',
          textZh: '**搜尋司機姓名**只會篩選司機表格及其紀錄，車隊數值與「相較車隊平均」不會改變。',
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
          text: '**Routing Plan** shows how the routes ran: GPS Route Coverage, Time Between Stops, On-Time Delivery Rate, Delivery Statistics and Speed Compliance.',
          textZh: '**路線規劃**呈現路線執行情況：GPS 路線涵蓋率、站點間時間、準時配送率、配送統計與車速合規。',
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
          text: '**Operational Cost** shows estimates for fuel and tolls. Route Evidence, Cost per Delivery and Total Cost stay unavailable until the data arrives.',
          textZh: '**營運成本**呈現燃料與過路費的估算。路線證據、每筆配送成本與總成本在收到資料前維持無法提供。',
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
          text: 'Under the cards: what the figure says and **Check next**, then its chart, drivers and records.',
          textZh: '卡片下方：數值說明與**接著查看**，接著是圖表、司機與紀錄。',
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
