// Tour: Change Driver on Order Management (design v3, 16 Dec 2026).
//
// Replaces the Replan Orders (express-dispatch) practice. Old links still work: `aliases` keeps
// ?tour=express-dispatch, and the demo sends /run-management/express-dispatch to Order Management
// with the link's lang and tour kept.
//
// Liam Wilson (Run Sheet 48213) is on the road. The visitor moves one Order of his, S0170020 at
// stop 4, to Noah Campbell, a free driver, and stops at the summary. The tour only explains: the
// visitor ticks, opens the panel and chooses; a step that needs a choice (the Shift, where they
// meet) asks for it and moves on by itself once it is made. Nothing is assigned or saved.
//
// It runs in List, where the same panel opens as from a stop card on the map, so it also works
// when the map cannot load. A stop due in 10 minutes or less is locked; on a later clock stop 4
// can lock too, and the tour then finishes with that explanation instead of asking for a tick.

const om = '/run-management/order-management';
const RUN = 'plan-48213';
const ORDER = 'S0170020';

const page = { route: om, page: 'Order Management', pageZh: '訂單管理' };

const locked = {
  when: `css:[data-testid="om-pick-${ORDER}"]:disabled`,
  action: 'finish',
  message: 'Stop 4 is locked now: Liam is due there in 10 minutes or less, so its Orders stay with him.',
  messageZh: '第 4 站已鎖定：Liam 將在 10 分鐘內抵達，該站訂單仍由他配送。',
};

export const changeDriver = {
  id: 'change-driver',
  aliases: ['express-dispatch'],
  title: 'Change Driver for an Order on the road',
  titleZh: '為配送中的訂單改派司機',
  locales: ['en', 'zh-TW'],
  restartFresh: true,
  minWidth: 1024,
  steps: [
    {
      ...page,
      advanceOn: 'click',
      skipWhen: `css:[data-testid="om-runsheet-overview"], [data-testid="stop-list-${RUN}"]`,
      prompts: [
        {
          target: 'css:[data-testid="om-view-toggle"] button[data-value="list"]',
          label: 'List',
          labelZh: '清單',
          kind: 'hotspot',
          text: "Switch to **List** to see today's Run Sheets. The same Change Driver panel opens from a stop on the map.",
          textZh: '切換到 **List**（清單）查看今天的運送計劃。在地圖上開啟站點，也會打開同一個改派司機面板。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: `stop-list-${RUN}`,
      prompts: [
        {
          target: `om-overview-${RUN}`,
          label: 'Run Sheet 48213',
          labelZh: '運送計劃 48213',
          kind: 'hotspot',
          side: 'left',
          text: 'Open Liam Wilson’s Run Sheet 48213. Liam is already on the road.',
          textZh: '開啟 Liam Wilson 的運送計劃 48213。Liam 已經出車。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: { testid: 'stop-lock-', match: 'prefix' },
          label: 'Locked stop',
          labelZh: '已鎖定的站點',
          kind: 'callout',
          side: 'right',
          text: 'A stop Liam is due at in 10 minutes or less is locked. Its Orders stay with him, and so do the stops before it.',
          textZh: 'Liam 10 分鐘內會抵達的站點已鎖定。該站和之前站點的訂單都仍由他配送。',
        },
        {
          target: 'departed-note',
          label: 'The driver has left',
          labelZh: '司機已出發',
          kind: 'callout',
          optional: true,
          side: 'bottom',
          text: 'Changes to a run on the road reach the driver when the Driver App updates.',
          textZh: '已出車的運送計劃有變更時，會在司機的應用程式更新後送達。',
        },
      ],
    },
    {
      ...page,
      id: 'tick-order',
      advanceOn: 'click',
      skipWhen: `css:[data-testid="om-pick-${ORDER}"]:checked`,
      unavailable: locked,
      prompts: [
        {
          target: `css:[data-testid="om-pick-${ORDER}"]:not(:disabled)`,
          label: ORDER,
          labelZh: ORDER,
          kind: 'hotspot',
          side: 'right',
          text: `Tick ${ORDER} at stop 4. Nothing is ticked for you, and actions use only the ticked Orders.`,
          textZh: `勾選第 4 站的 ${ORDER}。系統不會預先勾選，操作只處理已勾選的訂單。`,
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'om-change-driver-panel',
      prompts: [
        {
          target: 'om-bar-reassign',
          label: 'Change Driver',
          labelZh: '改派司機',
          kind: 'hotspot',
          side: 'top',
          text: '**Change Driver** opens a panel for the ticked Order. S0170021, at the same stop, stays with Liam.',
          textZh: '**Change Driver**（改派司機）會為已勾選的訂單開啟面板。同一站的 S0170021 仍由 Liam 配送。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: `cd-row-${ORDER}`,
          label: ORDER,
          labelZh: ORDER,
          kind: 'callout',
          side: 'right',
          text: 'Each Order has a row under its current driver. Its driver list says where it goes; nothing moves until you assign.',
          textZh: '每筆訂單都列在目前的司機下方。用旁邊的司機清單決定轉給誰，指派前不會有任何變更。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'cd-receiver-idle-drv-05',
      prompts: [
        {
          target: 'cd-add-idle-drv-05',
          label: 'Noah Campbell',
          labelZh: 'Noah Campbell',
          kind: 'hotspot',
          side: 'right',
          text: 'Use Noah Campbell under **Receiving drivers**. He is free, so he gets a new Run Sheet.',
          textZh: '在 **接手司機** 中選擇 Noah Campbell。他目前空閒，會建立新的運送計劃。',
        },
      ],
    },
    {
      ...page,
      id: 'choose-shift',
      advanceOn: 'next',
      skipWhen: 'css:[data-testid="cd-shift-idle-drv-05"]:has(option:checked:not([value=""]))',
      allow: '[data-testid="cd-shift-idle-drv-05"]',
      prompts: [
        {
          target: 'cd-shift-idle-drv-05',
          label: 'Choose a Shift',
          labelZh: '選擇班別',
          kind: 'callout',
          side: 'right',
          text: 'Choose a Shift for Noah’s new Run Sheet. Shifts that have already started can’t be chosen.',
          textZh: '為 Noah 的新運送計劃選擇班別。已經開始的班別無法選擇。',
        },
      ],
    },
    {
      ...page,
      id: 'choose-where',
      advanceOn: 'next',
      skipWhen: 'css:[data-testid^="cd-where-"]:has(option:checked:not([value=""]))',
      allow: '[data-testid^="cd-where-"]',
      prompts: [
        {
          target: { testid: 'cd-where-', match: 'prefix' },
          label: 'Where',
          labelZh: '交接地點',
          kind: 'callout',
          side: 'right',
          text: 'The parcel is on Liam’s van, so choose where they meet: the depot or one of Liam’s stops still ahead.',
          textZh: '包裹在 Liam 的車上，請選擇交接地點：倉庫，或 Liam 尚未抵達的站點。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: `cd-scan-${ORDER}`,
          label: 'Scans',
          labelZh: '掃描紀錄',
          kind: 'callout',
          side: 'right',
          text: '**Keep existing scan** is the default: Liam’s scan still counts. **Rescan at handover** asks Noah to scan it.',
          textZh: '預設為 **沿用原掃描**：Liam 的掃描紀錄仍有效。選 **交接時重新掃描** 則由 Noah 再掃描一次。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'cd-stop-order-idle-drv-05',
          label: 'Stop order',
          labelZh: '站點順序',
          kind: 'callout',
          side: 'right',
          text: '**Keep existing stop order** is recommended. Replanning waits while a handover pickup is pending.',
          textZh: '建議 **保留原本的站點順序**。尚有待交接的取件時，無法重新規劃。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'cd-dock',
          label: 'Assign Orders',
          labelZh: '指派訂單',
          kind: 'callout',
          side: 'right',
          text: 'The summary counts what moves and what stays. **Assign Orders** would send it, so finish without selecting it.',
          textZh: '摘要列出改派和維持原司機的筆數。**指派訂單** 會送出變更，請直接完成導覽，不要點選。',
        },
      ],
    },
  ],
  end: {
    title: 'Change Driver tour complete',
    titleZh: '改派司機導覽完成',
    text: 'Nothing was sent. Select Cancel in the panel to keep Liam’s Run Sheet as it is.',
    textZh: '沒有送出任何變更。在面板中點選「取消」，Liam 的運送計劃就維持原樣。',
  },
};
