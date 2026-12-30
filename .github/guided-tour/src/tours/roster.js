// Tour: the Roster, from the week board to booking leave.
//
// The format is described at the top of dispatcher-day.js; `locales` and the Chinese twins
// (textZh, labelZh, pageZh, titleZh, messageZh) at the top of insight.js. The Roster itself
// stays in English when the demo is in Traditional Chinese (Profile says only Insight is
// translated), so the Chinese prompts name each control by its English label on screen,
// in bold, with the Chinese meaning beside it.
//
// Save closes the editor. Next instead teaches Cancel and discard.
// The guide never submits leave or changes working days.
// Controls that come and go (the search field folds into an icon while a driver is open in
// a narrow window; leave buttons need the right role) are secondary notes, so the tour
// never waits for them. A step whose control can be absent for a good reason (a role that
// may not assign Shifts, a selection with no whole shift left) says why and offers Continue.

// The editor is open: the Assign All row is on screen.
const EDITOR = 'roster-shifts-bulk';
// The first shift whose every available day is selected (All Days checked). Read from aria-checked, which the app
// sets when it draws: the browser flips a checkbox's own checked state before the click reaches the tour, so a
// `:checked` selector would already point at the next shift when the tour checks what was clicked.
const WHOLE_SHIFT = 'css:[data-testid^="roster-shift-all-"]:has(input[aria-checked="true"])';
// A selected, selectable weekday in a shift that is selected as a whole and has more than one
// day, so unticking it leaves that shift partly selected.
const DAY_TO_UNTICK =
  'css:[data-testid^="roster-shift-block-"]:has([data-testid^="roster-shift-all-"] input[aria-checked="true"]):has([role="group"] > :nth-child(2)) [data-testid^="roster-shift-chip-"][aria-checked="true"]:not(:disabled)';

const page = { route: '/roster', page: 'Roster', pageZh: 'Roster（排班表）' };

// By driver Auto-Assign (design v4, 16 Dec 2026): tick two drivers on the week board, run Auto-Assign, read the review
// (Adds: "Fills an open position"; Skipped days with their reason), then Discard Changes and Clear selection. Auto-Assign
// is a sample answer worked out in the browser; Confirm (never clicked here) would save the roster. The sample data
// frees Liam Wilson (drv-03) on Wednesday and Friday and Noah Campbell (drv-05) on Thursday and Friday. A tick is
// driver-wide: the first day column that shows the driver is enough. A role that may not assign shifts has no
// Auto-Assign: the step says so and continues to Clear selection. A role with no tick boxes at all (neither Assign
// Shifts nor Change Working Days) skips the block: it continues to `after`, or the tour finishes when there is none.
const pick = (uid) => `css:[data-testid^="roster-select-"][data-testid$="-${uid}"]`;
const picked = (uid) => `${pick(uid)}:has(input[aria-checked="true"])`;
export function byDriverAutoAssign(at, { clearId = 'auto-driver-clear', after } = {}) {
  const noTicks = after
    ? { action: 'continue', nextStep: after,
        message: 'This role cannot select drivers on the weekly roster, so Auto-Assign is unavailable in By driver. Continue to the next step.',
        messageZh: '這個角色無法在週班表上選取司機，所以沒有依司機的自動指派。請繼續下一步。' }
    : { action: 'finish',
        message: 'This role cannot select drivers on the weekly roster, so Auto-Assign is unavailable in By driver. The roster has not changed.',
        messageZh: '這個角色無法在週班表上選取司機，所以沒有依司機的自動指派。班表沒有變更。' };
  return [
    {
      ...at,
      advanceOn: 'click',
      skipWhen: picked('drv-03'),
      unavailable: { when: 'css:[data-testid="roster-week-board"]:not(:has([data-testid^="roster-select-"]))', ...noTicks },
      prompts: [
        {
          target: pick('drv-03'),
          label: 'Liam Wilson',
          labelZh: 'Liam Wilson',
          kind: 'hotspot',
          side: 'top', // above the box, so the driver's name beside it stays readable
          text: 'Tick Liam Wilson to select him for the week. Auto-Assign in By driver works on the drivers you tick.',
          textZh: '勾選 Liam Wilson，選取他這一週的班表。依司機檢視的自動指派只處理你勾選的司機。',
        },
      ],
    },
    {
      ...at,
      advanceOn: 'click',
      skipWhen: picked('drv-05'),
      prompts: [
        {
          target: pick('drv-05'),
          label: 'Noah Campbell',
          labelZh: 'Noah Campbell',
          kind: 'hotspot',
          side: 'top', // above the box, so the driver's name beside it stays readable
          text: 'Tick Noah Campbell too. The bar above the week shows how many drivers are selected.',
          textZh: '再勾選 Noah Campbell。班表上方的工具列會顯示已選取幾位司機。',
        },
      ],
    },
    {
      ...at,
      advanceOn: 'click',
      skipWhen: 'roster-auto-driver-confirm-panel',
      unavailable: {
        when: 'css:[data-testid="roster-selection-bar"]:not(:has([data-testid="roster-auto-driver-run"]))',
        message: 'This role cannot assign shifts, so there is no Auto-Assign here. Continue to clear the selection.',
        messageZh: '這個角色不能指派班別，所以這裡沒有「自動指派」。請繼續清除選取。',
        action: 'continue',
        nextStep: clearId,
      },
      prompts: [
        {
          target: 'roster-auto-driver-run',
          label: 'Auto-Assign',
          labelZh: '自動指派',
          kind: 'hotspot',
          side: 'bottom',
          text: 'Select **Auto-Assign**. It drafts shifts for these drivers’ free days where a shift still needs people.',
          textZh: '點選**自動指派**，系統會把這兩位司機的空閒日排進仍缺人的班別，先產生草稿。',
        },
      ],
    },
    {
      ...at,
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-auto-driver-added-drv-03',
          label: 'Adds',
          labelZh: '加入',
          kind: 'callout',
          side: 'left',
          text: '**Adds** lists each free day it filled, marked **Fills an open position**. Nothing is saved yet.',
          textZh: '**加入** 列出排進的每個空閒日，並標示**補上空缺名額**。目前還沒有儲存。',
        },
        {
          target: 'roster-auto-driver-skipped-drv-03',
          label: 'Skipped',
          labelZh: '略過',
          kind: 'callout',
          side: 'left',
          text: '**Skipped** shows why each day was skipped. For example, the driver may already have a shift that day.',
          textZh: '**略過** 的日期會說明原因，例如司機當天已有班別。',
        },
        {
          target: 'roster-auto-driver-lead',
          label: 'Sample answer',
          labelZh: '範例結果',
          kind: 'callout',
          side: 'left',
          text: 'This is a sample answer worked out from the demo’s own data, not by a live planning service.',
          textZh: '這是示範站用自身資料算出的範例結果，不是即時排班服務的結果。',
        },
      ],
    },
    {
      ...at,
      advanceOn: 'click',
      prompts: [
        {
          target: 'roster-auto-driver-discard',
          label: 'Discard Changes',
          labelZh: '捨棄變更',
          kind: 'hotspot',
          side: 'left',
          text: 'Select **Discard Changes** to close the review without saving. **Confirm** would save the roster.',
          textZh: '點選**捨棄變更**，不儲存並關閉檢視。按**確認**才會儲存班表。',
        },
      ],
    },
    {
      ...at,
      id: clearId,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="roster-week-board"]:not(:has(input[aria-checked="true"]))',
      prompts: [
        {
          // `roster-selection-clear` is made from the bar's id at run time: found inside the bar instead.
          target: 'css:[data-testid="roster-selection-bar"] [data-testid$="-clear"]',
          label: 'Clear selection',
          labelZh: '清除選取',
          kind: 'hotspot',
          side: 'bottom',
          text: 'Select **Clear selection** to untick both drivers. The roster has not changed.',
          textZh: '點選**清除選取**，取消勾選兩位司機。班表沒有任何變更。',
        },
      ],
    },
  ];
}

export const roster = {
  id: 'roster',
  title: 'Who works when: the Roster',
  titleZh: '誰在何時上班：排班表',
  locales: ['en', 'zh-TW'],
  minWidth: 1024,
  steps: [
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-week-board',
          label: 'the week',
          labelZh: '本週',
          kind: 'callout',
          side: 'top',
          text: 'Today, **Free** means no Run Sheet and **On duty** means there is one. On other days, **Available** can include drivers who already have a Run Sheet.',
          textZh: '今天的 **空閒** 表示尚無運送計劃，**值勤** 表示已有運送計劃。其他日期列在 **可排班** 的司機，也可能已有運送計劃。',
        },
        {
          target: 'roster-week-nav',
          label: 'Week',
          labelZh: '週次',
          kind: 'callout',
          text: "The dates at the top show which week you are planning.",
          textZh: "上方日期顯示目前排班的週次。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      relatedTour: 'roster-auto-assign',
      prompts: [
        {
          target: 'roster-view',
          label: 'Roster view',
          labelZh: 'Roster view（排班檢視）',
          kind: 'callout',
          text: "Select Next for **By driver**. For **By shift**, open the Auto-Assign guide below.",
          textZh: "點選「下一步」練習 **依司機**排班，或開啟下方的 **依班別**自動指派導覽。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      // The tick boxes in front of each name only show on hover, so the tour does not point at them.
      prompts: [
        {
          target: 'roster-weekends',
          label: 'Weekends',
          labelZh: '週末',
          kind: 'callout',
          text: "**Weekends** controls whether Saturday and Sunday appear on the roster.",
          textZh: "**週末** 決定班表是否顯示週六和週日。",
        },
        {
          target: 'roster-search',
          label: 'Search drivers',
          labelZh: 'Search drivers（搜尋司機）',
          kind: 'callout',
          text: "This search filters drivers by name.",
          textZh: "這個欄位可依姓名篩選司機。",
        },
      ],
    },
    // By driver Auto-Assign for two ticked drivers, then the selection is cleared before a name is opened.
    ...byDriverAutoAssign(page, { after: 'open-driver' }),
    {
      ...page,
      id: 'open-driver',
      advanceOn: 'click',
      skipWhen: 'roster-panel',
      prompts: [
        {
          // The name button only: the tick box beside it selects the driver instead.
          target: 'css:[data-testid^="roster-chip-"] button',
          label: "a driver's name",
          labelZh: '司機姓名',
          kind: 'hotspot',
          side: 'right',
          text: "Click a driver's name to see their week.",
          textZh: '點選司機姓名，查看這位司機的一週。',
        },
      ],
    },
    {
      // Straight after the step that opens the panel, so closing the panel brings that step back.
      // Over once the shift editor is open, however it was opened: a visitor who opens Assign
      // Shifts here (it sits in the ringed Shift Assignments) and works in the editor moves on
      // to Assign All instead of waiting for This week, which the editor scrolls away.
      ...page,
      advanceOn: 'next',
      skipWhen: EDITOR,
      prompts: [
        {
          target: 'roster-panel-week',
          label: 'This week',
          labelZh: 'This week（本週）',
          kind: 'callout',
          side: 'left',
          text: "These are the days this driver works this week.",
          textZh: "這裡列出這位司機本週的出勤日。",
        },
        {
          target: 'roster-panel-shifts',
          label: 'Shift Assignments',
          labelZh: '班別指派',
          kind: 'callout',
          side: 'left',
          text: 'Their **Shift Assignments**: where and when they deliver. **Assign Shifts** changes them.',
          textZh: '**班別指派**：在哪裡、何時配送。**指派班別**可以修改。',
        },
      ],
    },
    {
      // Opens the editor in place. A role that may not assign Shifts has no button: the step
      // says so and continues to Driver Leave, instead of waiting for a control that never comes.
      ...page,
      advanceOn: 'click',
      skipWhen: EDITOR,
      unavailable: {
        when: 'css:[data-testid="roster-panel-shifts"]:not([data-editing]):not(:has([data-testid="roster-panel-assign-shifts"], [data-testid="roster-panel-shifts-retry"]))',
        message: 'This role cannot assign shifts, so there is no Assign Shifts here. Continue to Driver Leave.',
        messageZh: '這個角色不能指派班別，所以這裡沒有「指派班別」。請繼續前往「司機請假」。',
        action: 'continue',
        nextStep: 'driver-leave',
      },
      prompts: [
        {
          target: 'roster-panel-assign-shifts',
          label: 'Assign Shifts',
          labelZh: '指派班別',
          kind: 'hotspot',
          side: 'left',
          text: "Select **Assign Shifts** to see which days this driver can cover.",
          textZh: "點選 **指派班別**，查看這位司機可以排班的日期。",
        },
      ],
    },
    {
      // Skipped when every available day is on already: the button then reads Clear All.
      ...page,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="roster-shifts-select-all"][data-all="true"]',
      prompts: [
        {
          target: 'roster-shifts-select-all',
          label: 'Assign All',
          labelZh: '全部指派',
          kind: 'hotspot',
          side: 'left',
          text: "Select **Assign All** to include available shift days. Nothing is saved yet.",
          textZh: "點選 **全部指派**選取可用的班次日期。目前尚未儲存。",
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-count',
          label: 'shift days selected',
          labelZh: 'shift days selected（已選班次日期）',
          kind: 'callout',
          side: 'left',
          text: 'Only eligible days count. Check the reason shown for any unavailable day.',
          textZh: '只計算可排班的日期。若有日期無法選取，請查看畫面上顯示的原因。',
        },
        // Only for a driver with a day that can't be selected (most drivers in the demo have one).
        {
          target: { testid: 'roster-shift-why-', match: 'prefix' },
          label: 'the reason',
          labelZh: '原因',
          kind: 'callout',
          side: 'left',
          text: 'Each shift says why a day can’t be selected.',
          textZh: '每個班次都會說明哪些日期無法選取，以及原因。',
          optional: true,
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-select-all',
          label: 'Clear All',
          labelZh: '全部取消',
          kind: 'callout',
          side: 'left',
          text: "**Clear All** means all eligible days are selected. Shifts that overlap an existing assignment are left out.",
          textZh: "按鈕顯示 **全部取消**，表示已選取所有可排班的日期。與現有班次重疊的時段不會一併選取。",
        },
        // Shown when the last bulk selection left an overlapping shift out.
        {
          target: 'roster-shifts-skipped',
          label: 'left out',
          labelZh: '未選取',
          kind: 'callout',
          side: 'left',
          text: 'This note names the shift that was left out, and why.',
          textZh: '這則說明會列出未選取的班次及原因。',
          optional: true,
        },
      ],
    },
    {
      // A selection with no whole shift left (the visitor cleared them) continues to single days.
      ...page,
      id: 'whole-shift',
      advanceOn: 'click',
      unavailable: {
        when: EDITOR,
        message: 'No shift has every day selected right now. Continue to single days.',
        messageZh: '目前沒有全部日期都已選取的班次。請繼續調整個別日期。',
        action: 'continue',
        nextStep: 'single-day',
      },
      prompts: [
        {
          target: WHOLE_SHIFT,
          label: 'All Days',
          labelZh: '所有日期',
          kind: 'hotspot',
          side: 'left',
          text: "Clear this shift’s checkbox to remove all its days from the draft. Other shifts stay selected.",
          textZh: "取消勾選這個班次，從草稿移除該班次的所有日期。其他班次仍保留。",
        },
      ],
    },
    {
      ...page,
      id: 'single-day',
      advanceOn: 'click',
      unavailable: {
        when: EDITOR,
        message: 'No fully selected shift has a day you can untick. Continue to review the selection.',
        messageZh: '目前沒有可取消個別日期的完整班次。請繼續查看選取狀態。',
        action: 'continue',
        nextStep: 'partial',
      },
      prompts: [
        {
          // A day that can't be selected is a disabled chip; the step points at one that is on.
          target: DAY_TO_UNTICK,
          label: 'a weekday',
          labelZh: '某一天',
          kind: 'hotspot',
          side: 'left',
          text: "Untick this day for this shift only. Other shifts on the same day stay unchanged.",
          textZh: "取消勾選這個班次的這一天。同一天的其他班次不會變更。",
        },
      ],
    },
    {
      ...page,
      id: 'partial',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-select-all',
          label: 'Assign All',
          labelZh: '全部指派',
          kind: 'callout',
          side: 'left',
          text: 'Some days are selected now, so it reads **Assign All** again: it selects the rest. The count follows every change.',
          textZh: '目前只選取部分日期，按鈕又變回 **全部指派**，可選取其餘日期。已選數量會隨每次變更更新。',
        },
        // Shown while a shift is partly selected.
        {
          target: 'css:[data-testid^="roster-shift-all-"]:has(input[aria-checked="mixed"])',
          label: 'All Days',
          labelZh: '所有日期',
          kind: 'callout',
          side: 'left',
          text: 'A dash means only some of this shift’s days are selected.',
          textZh: '橫線表示這個班次只選取了部分日期。',
          optional: true,
        },
      ],
    },
    {
      ...page,
      advanceOn: 'next',
      skipWhen: 'roster-panel-assign-shifts',
      prompts: [
        {
          target: 'roster-shifts-save',
          label: 'Save',
          labelZh: 'Save（儲存）',
          kind: 'callout',
          side: 'top',
          text: 'Save applies the eligible days. To discard the draft instead, choose Next and then Cancel.',
          textZh: '按 Save 儲存可排班的日期。若要捨棄草稿，請按「下一步」，再按 Cancel。',
        },
      ],
    },
    {
      // Over once the editor is closed: by Cancel and its discard below, or by a save.
      ...page,
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="unsaved-discard"], [data-testid="roster-panel-assign-shifts"]',
      prompts: [
        {
          target: 'roster-shifts-cancel',
          label: 'Cancel',
          labelZh: '取消',
          kind: 'hotspot',
          side: 'top',
          text: 'Select **Cancel** to review whether to discard your changes.',
          textZh: '選擇 **取消**，再決定是否捨棄變更。',
        },
      ],
    },
    {
      ...page,
      advanceOn: 'click',
      skipWhen: 'roster-panel-assign-shifts',
      prompts: [
        {
          target: 'unsaved-discard',
          label: 'Discard Changes And Leave',
          labelZh: 'Discard Changes And Leave（捨棄變更並離開）',
          kind: 'hotspot',
          side: 'bottom',
          text: "Select **Discard Changes And Leave** to close the editor without saving.",
          textZh: "點選 **Discard Changes And Leave**（捨棄變更並離開），關閉編輯畫面，不儲存這次的變更。",
        },
      ],
    },
    {
      ...page,
      id: 'driver-leave',
      advanceOn: 'click',
      prompts: [
        {
          target: 'roster-driver-leave',
          label: 'Driver Leave',
          labelZh: '司機請假',
          kind: 'hotspot',
          text: "Open **Driver Leave** to see leave bookings for the selected fleet and month.",
          textZh: "開啟 **司機請假**，查看所選車隊和月份的請假紀錄。",
        },
        // Placed with the step that leaves the page rather than with the panel notes: in a short
        // window the panel's foot is too close to its Shifts for two prompts.
        {
          target: 'roster-panel-create-leave',
          label: 'Create Leave',
          labelZh: '新增請假',
          kind: 'callout',
          side: 'top',
          text: "**Create Leave** opens a leave request for this driver.",
          textZh: "**新增請假**可替這位司機申請請假。",
        },
      ],
    },
    {
      route: '/roster/driver-leave',
      page: 'Driver Leave',
      pageZh: 'Driver Leave（司機請假）',
      advanceOn: 'next',
      prompts: [
        {
          target: 'dl-status',
          label: 'Status',
          labelZh: 'Status（狀態）',
          kind: 'callout',
          text: "The status filter narrows the leave bookings for this fleet and month.",
          textZh: "這個篩選條件可依狀態列出所選車隊當月的請假紀錄。",
        },
        {
          target: 'dl-create',
          label: 'Create Leave',
          labelZh: '新增請假',
          kind: 'callout',
          side: 'left',
          text: '**Create Leave** opens a form for a driver’s leave. The booking appears after it’s saved.',
          textZh: '**新增請假**會開啟司機休假表單，儲存後才會出現這筆紀錄。',
        },
        {
          target: { testid: 'dl-driver-', match: 'prefix' },
          label: 'a booking',
          labelZh: '一筆請假紀錄',
          kind: 'callout',
          text: 'One row per booking: driver, dates, reason and status.',
          textZh: '每列一筆請假：司機、日期、原因與狀態。',
        },
      ],
    },
  ],
  end: {
    title: "That's the Roster",
    titleZh: '排班表介紹完畢',
    text: "You’ve reviewed Auto-Assign for two drivers, a driver’s week, shift assignments and leave. For the whole team’s week, use Auto-Assign in By shift.",
    textZh: '你已看過兩位司機的自動指派、個別司機的一週班表、班次和請假紀錄。要安排整個車隊的班表，請切換到依班別，使用自動指派。',
  },
};
