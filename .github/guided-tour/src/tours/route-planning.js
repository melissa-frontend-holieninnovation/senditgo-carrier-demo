// Tour: Route Planning, where a region delivers and the Shifts that deliver it.
//
// The format is described at the top of dispatcher-day.js; `locales` and `back` at the top of insight.js. This tour
// starts on the Route Planning page and only explains: it never saves, submits or applies anything. Below 1280px the
// demo hides the region list, so the list is only ever a secondary note. Delivery shifts (11 Dec 2026): the region's
// Shifts in one section, one editor open at a time, with the original delivery-time timeline and the Shift rules.
// The page itself stays in English (only Insight is translated), so the Chinese text names its controls as written.

// Cancel and Apply both close the editor. A closed editor is not a missing control.
const editorClosed = {
  when: 'css:[data-testid="rp-shifts"]:not(:has([data-testid="rp-shift-editor"]))',
  action: 'continue',
  nextStep: 'map-colour',
  message: 'The shift editor is closed. Open a shift to resume, or continue to Map colour.',
  messageZh: '班別編輯區已關閉。展開班別即可繼續，或直接前往地圖顏色。',
};

export const routePlanning = {
  id: 'route-planning',
  title: 'Route Planning: where and when you deliver',
  titleZh: '路線規劃：配送範圍與配送時間',
  locales: ['en', 'zh-TW'],
  back: true,
  minWidth: 1024,
  steps: [
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      advanceOn: 'next',
      guide: 'delivery-area',
      prompts: [
        {
          target: 'rp-area-box',
          label: 'Delivery area',
          labelZh: '配送範圍',
          kind: 'callout',
          side: 'left',
          text: 'Type a postcode or suburb, or use **Circle** or **Draw a shape** on the map, to set where this region delivers.',
          textZh: '輸入郵遞區號或區域名稱，或在地圖上使用 **Circle** 或 **Draw a shape**，設定此區域的配送範圍。',
        },
        {
          target: 'rp-regions',
          label: 'Regions',
          labelZh: '區域',
          kind: 'callout',
          side: 'right',
          text: 'Each **region** is an area your fleet delivers to. Pick one to see or change it.',
          textZh: '每個 **region** 都是車隊的一個配送區域。點選即可查看或修改。',
        },
        {
          target: 'planning-legend',
          label: 'Map key',
          labelZh: '地圖圖例',
          kind: 'callout',
          side: 'top',
          text: 'On the map: this region, the areas left out and the other regions.',
          textZh: '地圖上分別標示此區域、排除的範圍，以及其他區域。',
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
          target: 'rp-shifts',
          label: 'Delivery shifts',
          labelZh: '配送班別',
          kind: 'callout',
          side: 'left',
          text: '**Delivery shifts** lists every Shift that delivers this region, each with its own days, times and rules. One opens at a time.',
          textZh: '**Delivery shifts** 列出負責此區域的所有班別，每個班別各有自己的日期、時間與規則。一次只會展開一個班別。',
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
          // The row of Add shift and Select Existing Shift: always there, whatever the role may create.
          target: 'rp-shift-actions',
          label: 'Add shift',
          labelZh: '新增班別',
          kind: 'callout',
          side: 'left',
          text: '**Add shift** opens an empty editor for one more delivery shift. Add several, one after another.',
          textZh: '**Add shift** 會開啟空白編輯區，再新增一個配送班別。可以依序新增多個班別。',
        },
        {
          target: 'rp-shift-add',
          label: 'Select Existing Shift',
          labelZh: '選擇既有班別',
          kind: 'callout',
          side: 'left',
          text: '**Select Existing Shift** adds a Shift you already have, with its own settings.',
          textZh: '**Select Existing Shift** 會加入既有的班別，並沿用該班別的設定。',
          optional: true,
        },
        {
          target: 'rp-allocate',
          label: 'Allocate Drivers',
          labelZh: '配置司機',
          kind: 'callout',
          side: 'left',
          text: '**Allocate Drivers** opens Roster by shift for this region, with a way back here.',
          textZh: '**Allocate Drivers** 會開啟此區域的依班別班表，並可返回此頁。',
          optional: true,
        },
      ],
    },
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      unavailable: editorClosed,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rp-times',
          label: 'Delivery times',
          labelZh: '配送時間',
          kind: 'callout',
          side: 'left',
          text: 'The open Shift’s timeline: drag a handle, or click a time and type it. Orders that come in after the **cut-off** go to the next delivery day.',
          textZh: '展開班別的時間軸：拖曳控點，或點選時間後直接輸入。**cut-off** 之後進來的訂單會排到下一個配送日。',
        },
        {
          target: 'rp-days',
          label: 'Delivery days',
          labelZh: '配送日',
          kind: 'callout',
          side: 'left',
          text: 'The days this Shift delivers.',
          textZh: '此班別配送的日期。',
        },
      ],
    },
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      unavailable: editorClosed,
      advanceOn: 'next',
      prompts: [
        {
          target: 'rp-shift-rules',
          label: 'Shift rules',
          labelZh: '班別規則',
          kind: 'callout',
          side: 'left',
          text: '**Shift rules** shows this Shift’s three outcomes on one line. **Edit rules** opens the three settings for this Shift only.',
          textZh: '**Shift rules** 用一行列出此班別的三項結果。**Edit rules** 會展開這三項設定，只影響此班別。',
        },
        {
          target: 'rp-shift-apply',
          label: 'Apply changes',
          labelZh: '套用變更',
          kind: 'callout',
          side: 'left',
          text: '**Apply changes** keeps the change in this region’s draft. **Cancel** discards this edit and closes the editor.',
          textZh: '**Apply changes** 會把變更保留在此區域的草稿中。**Cancel** 會捨棄此次修改並關閉編輯區。',
        },
      ],
    },
    {
      route: '/run-management/route-planning',
      page: 'Route Planning',
      pageZh: '路線規劃',
      id: 'map-colour',
      advanceOn: 'next',
      prompts: [
        {
          target: 'rp-map-colour',
          label: 'Map colour',
          labelZh: '地圖顏色',
          kind: 'callout',
          side: 'left',
          text: '**Map colour** offers the six Fleet Web colours, to tell this region apart while you draw. It is a preview and is not saved.',
          textZh: '**Map colour** 提供 Fleet Web 的六種顏色，方便繪製時辨識此區域。這只是預覽，不會儲存。',
        },
        {
          target: 'rp-tool-draw',
          label: 'Draw a shape',
          labelZh: '繪製範圍',
          kind: 'callout',
          side: 'left',
          text: '**Draw a shape** draws in the colour you picked.',
          textZh: '**Draw a shape** 會以選定的顏色繪製。',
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
          // The whole footer: its second button is Submit for review or Activate, depending on
          // the region the visitor has picked.
          target: 'rp-footer',
          label: 'Save draft',
          labelZh: '儲存草稿',
          kind: 'callout',
          side: 'top',
          text: '**Save draft** stores the region with its Shift changes. Submitting for review or activating is a separate action.',
          textZh: '**Save draft** 會儲存區域及其班別變更。送出審核或啟用是另一個動作。',
        },
        {
          target: 'rp-undo',
          label: 'Undo',
          labelZh: '復原',
          kind: 'callout',
          side: 'bottom',
          text: '**Undo** and **Redo** step through your last changes, including each applied Shift.',
          textZh: '**Undo** 與 **Redo** 可逐步復原或重做最近的變更，包括每次套用的班別。',
        },
      ],
    },
  ],
  end: {
    title: "That's Route Planning",
    titleZh: '路線規劃導覽完成',
    text: 'You have seen the area, each delivery shift with its times and rules, the map colour, and where changes are saved. This demo changes no real data.',
    textZh: '已看過配送範圍、各配送班別的時間與規則、地圖顏色，以及變更儲存的位置。此展示不會變更真實資料。',
  },
};
