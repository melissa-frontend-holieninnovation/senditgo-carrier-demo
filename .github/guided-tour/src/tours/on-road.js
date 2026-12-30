// Tour: a run in progress (design v3, 16 Dec 2026).
//
// Liam Wilson's Run Sheet 48213 is on the road. The tour reads one of his Orders in Order Status,
// then opens his run in Order Management to show what can still change: a stop due in 10 minutes
// or less is locked and Select remaining Orders ticks only what can move. It only explains:
// nothing is edited, ticked, saved or assigned.
const order = '/run-management/order-status/S0170022';
const om = '/run-management/order-management';
function step(route, target, label, labelZh, text, textZh, click = false, { side = 'left', ...extra } = {}) {
  return {
    route,
    page: route === om ? 'Order Management' : 'Order Status',
    pageZh: route === om ? '訂單管理' : '訂單狀態',
    advanceOn: click ? 'click' : 'next',
    prompts: [{ target, label, labelZh, text, textZh, kind: click ? 'hotspot' : 'callout', side }],
    ...extra,
  };
}
export const onRoad = {
  id: 'on-road',
  title: 'Follow a Run Sheet in progress',
  titleZh: '查看配送中的運送計劃',
  minWidth: 1024,
  locales: ['en', 'zh-TW'],
  restartFresh: true,
  steps: [
    step(order, 'os-open-runsheet', 'Run Sheet 48213', '運送計劃 48213',
      'S0170022 is for an upcoming stop on Liam’s Run Sheet 48213. Liam is already on the road.',
      'S0170022 在 Liam 的運送計劃 48213 上，是尚未抵達的站點。Liam 已經出車。'),
    step(order, 'os-quick-actions', 'Order actions', '訂單操作',
      'Fewer actions are available for an order on the road. Replan Orders in Order Management moves it to another driver.',
      '配送中的訂單可用的操作較少。要改給其他司機，請到訂單管理使用「重新安排訂單」。'),
    step(order, 'tab-order-management', 'Order Management', '訂單管理',
      'Open **Order Management** to see what can still change on Liam’s Run Sheet.',
      '開啟 **訂單管理**，查看 Liam 的運送計劃還能調整哪些部分。', true, { side: 'bottom' }),
    step(om, 'css:[data-testid="om-view-toggle"] button[data-value="list"]', 'List', '清單',
      "Switch to **List** to see today's Run Sheets.",
      '切換到 **清單**，查看今天的運送計劃。', true,
      { side: 'bottom', skipWhen: 'css:[data-testid="om-runsheet-overview"], [data-testid="stop-list-plan-48213"]' }),
    step(om, 'om-overview-plan-48213', 'Run Sheet 48213', '運送計劃 48213',
      'Open Liam Wilson’s Run Sheet 48213 to see his stops.',
      '開啟 Liam Wilson 的運送計劃 48213。', true, { skipWhen: 'stop-list-plan-48213' }),
    step(om, { testid: 'stop-lock-', match: 'prefix' }, 'Locked stop', '已鎖定的站點',
      'A stop Liam is due at in 10 minutes or less is locked. Its Orders stay with him.',
      'Liam 10 分鐘內會抵達的站點已鎖定，該站訂單仍由他配送。', false, { side: 'right' }),
    step(om, 'om-select-remaining', 'Select remaining Orders', '選取剩餘訂單',
      '**Select remaining Orders** ticks only the Orders that can still change. Nothing is ticked for you.',
      '**選取剩餘訂單** 只會勾選仍可變更的訂單，系統不會預先勾選。', false, { side: 'bottom' }),
    step(om, 'departed-note', 'The driver has left', '司機已出發',
      'Changes to a Run Sheet reach the driver on the road when the Driver App updates.',
      '已出車的運送計劃有變更時，會在司機的應用程式更新後送達。', false, { side: 'bottom' }),
  ],
  end: {
    title: 'Run Sheet in progress',
    titleZh: '配送中的運送計劃',
    text: 'Nothing changed. To move Liam’s remaining orders, select them on the map and use Replan Orders.',
    textZh: '沒有任何變更。若要移動 Liam 剩餘的訂單，請在地圖上選取後使用「重新安排訂單」。',
  },
};
