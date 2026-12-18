// Route Planning opens on a region's read view (design v3, 16 Dec 2026): status, area and shifts,
// with Edit region as the way in. The editor (19 Dec 2026) keeps every shift change in the region until
// one Update region; its footer is one row, Cancel and Update region. The tour opens Metro West's edit
// view, practises on a new, unsaved shift, cancels it and leaves the edit view with Cancel, so nothing
// is saved. The day control is
// scoped to the new shift's editor so a missing draft can never redirect the exercise to an
// existing shift.
const editorClosed = {
  when: 'css:[data-testid="rp-shifts"]:not(:has([data-testid="rp-shift-editor"][data-shift="new"]))',
  action: 'continue',
  nextStep: 'finish-region',
  message: 'The new shift is closed. Continue to see how changes are put in use.',
  messageZh: '新班別已關閉。繼續查看變更如何生效。',
};
function step(target, label, labelZh, text, textZh, {click = false, side = 'left', ...options} = {}) {
  return {
    route: '/run-management/route-planning',
    page: 'Route Planning',
    pageZh: '路線規劃',
    advanceOn: click ? 'click' : 'next',
    prompts: [{target, label, labelZh, kind: click ? 'hotspot' : 'callout', side, text, textZh}],
    ...options,
  };
}
export const routePlanning = {
  id: 'route-planning',
  title: 'Route Planning: add a shift to a delivery area',
  titleZh: '路線規劃：為配送區域新增班別',
  locales: ['en', 'zh-TW'],
  restartFresh: true,
  minWidth: 1024,
  steps: [
    step('rp-edit-region', 'Edit region', '編輯區域',
      'Metro West opens in its read view. Select **Edit region** to change its area or shifts.',
      'Metro West 先以檢視模式開啟。點選 **編輯區域**，即可修改配送範圍或班別。',
      {click: true, side: 'top', skipWhen: 'rp-editor-head'}),
    step('rp-area-box', 'Delivery area', '配送範圍',
      'Check which suburbs and postcodes the region covers. Several shifts can use the same area.',
      '確認這個區域涵蓋的地區和郵遞區號。同一個配送範圍可以安排多個班別。',
      {guide: 'delivery-area'}),
    step('rp-map-colour', 'Map colour', '地圖顏色',
      'The six colours help tell areas apart on the map. A colour here is a preview only.',
      '地圖提供六種顏色，方便區分配送區域。這裡的顏色只是預覽。'),
    step('rp-shift-new', 'Add shift', '新增班別',
      '**Add shift** sits at the top of the shift list. Select it to start a new shift without changing the existing ones.',
      '**新增班別** 位於班別清單上方。點選後即可開始一個新班別，不會更動原有班別。',
      {click: true, unavailable: {
        when: 'css:[data-testid="rp-shifts"]:not(:has([data-testid="rp-shift-new"]))',
        action: 'continue',
        nextStep: 'finish-region',
        message: 'Add shift is not offered here right now. Continue to see how changes are put in use.',
        messageZh: '目前這裡無法新增班別。繼續查看變更如何生效。',
      }}),
    step('rp-shift-name', 'Shift name', '班別名稱',
      'A name like “Metro West AM” tells drivers where and when they work. Leave the name blank for this exercise.',
      '班別名稱可包含區域和時段，例如「Metro West 早班」。這次練習先留白。',
      {unavailable: editorClosed}),
    step('css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-day-5"]', 'Fri', '週五',
      'Turn off **Fri** so this shift runs Monday to Thursday.',
      '點選 **週五** 取消週五，這個班別就只安排在週一到週四。',
      {click: true, unavailable: editorClosed}),
    step('css:[data-testid="rp-shift-editor"][data-shift="new"] [data-testid="rp-times"]', 'Delivery times', '配送時間',
      'Deliveries run from 07:00 to 13:00 Sydney time. Orders received after **05:30** move to the next delivery day.',
      '配送時間為雪梨時間 07:00 至 13:00。超過 **05:30** 才收到的訂單，會排到下一個配送日。',
      {unavailable: editorClosed}),
    step('rp-shift-staged-note', 'New shift note', '新班別說明',
      'A new shift joins the Roster only when the region is updated. Until then it is staged here.',
      '區域更新後，新班別才會加入班表。在那之前只會暫存在這裡。',
      {unavailable: editorClosed}),
    step('rp-shift-cancel', 'Cancel', '取消',
      'Select **Cancel** to discard the practice shift. Your existing shifts stay the same.',
      '點選 **取消** 捨棄練習用的班別。原有班別不會變更。',
      {click: true, unavailable: editorClosed}),
    step('rp-footer', 'Update region', '更新區域',
      'Every shift change waits in this region until you select **Update region** once; it applies from the next cut-off. To finish later, use **Save for later** at the top.',
      '所有班別的變更都會先保留在此區域，按一次 **更新區域** 才會自下次截單起生效。若要稍後繼續，可使用上方的 **儲存草稿**。',
      {id: 'finish-region', side: 'top'}),
    step('rp-cancel', 'Cancel', '取消',
      'Select **Cancel** to leave the edit view without saving.',
      '點選 **取消** 離開編輯畫面，不儲存任何變更。',
      {click: true, side: 'top', skipWhen: 'rp-edit-region'}),
  ],
  end: {
    title: 'Route Planning complete',
    titleZh: '路線規劃導覽完成',
    text: 'Nothing was saved. Once your delivery shifts are ready, use Allocate drivers to assign drivers in Roster.',
    textZh: '沒有儲存任何變更。設定好配送班別後，可使用「指派司機」到班表安排司機。',
  },
};
