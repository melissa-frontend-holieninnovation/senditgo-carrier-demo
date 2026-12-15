// Guided practice is intentionally separate from the existing By driver tour.
// All actions go through native demo controls. No automatic submission or writes.
const common = {locales:['en','zh-TW'], minWidth:1024, restartFresh:true};
const roster = {route:'/roster', page:'Roster', pageZh:'班表'};
const ed = {route:'/run-management/express-dispatch', page:'Express Dispatch', pageZh:'訂單轉派'};
function cue(page, action, target, label, labelZh, text, textZh, extra = {}) {
  return {...page, advanceOn:action, ...extra, prompts:[{
    ...(extra.waitForChoice ? {side:'left'} : {}),
    kind:action === 'click' ? 'hotspot' : 'callout', target, label, labelZh, text, textZh
  }]};
}
const read = (...args) => cue(ed,'next',...args);
const act = (...args) => cue(ed,'click',...args);
const explain = (...args) => cue(roster,'next',...args);
const use = (...args) => cue(roster,'click',...args);
const finish = (when,message,messageZh) => ({when,action:'finish',message,messageZh});
const startOver = finish('ed-board','This example needs Sophie’s original run and Noah free. Use a fresh sample session if the orders have changed.','練習時，Sophie 的運送計劃必須維持原樣，Noah 也必須有空。若範例已變更，請用無痕視窗重新開啟導覽。');
const clear = (number, remaining) => act(
  'ed-order-check-S01700'+number, 'S01700'+number, 'S01700'+number,
  'Untick **S01700'+number+'** to keep it with Sophie. '+(remaining===1?'Only S0170024 should stay ticked.':remaining+' orders will remain ticked.'),
  '取消勾選 **S01700'+number+'**，這筆訂單仍由 Sophie 配送。'+(remaining===1?'取消勾選後，應該只剩 S0170024。':'取消勾選後，還剩 '+remaining+' 筆訂單勾選中。'),
  {unavailable:startOver,untick:true}
);
export const expressDispatch = {
  ...common, id:'express-dispatch', title:'Express Dispatch: original example', titleZh:'訂單轉派：原版操作範例',
  steps:[
    read('ed-from','From Drivers','原配送司機',
      'Only **S0170024** needs to go to Noah this afternoon. Choosing Sophie will tick all five eligible orders.',
      '今天下午只要把 **S0170024** 改派給 Noah。勾選 Sophie 後，系統會一併勾選 5 筆可轉派的訂單。',{practiceTask:'transfer'}),
    act('ed-from-check-drv-04','Sophie Taylor','Sophie Taylor',
      'Select **Sophie Taylor**, run sheet 48214. You’ll check the orders before making any changes.',
      '勾選 **Sophie Taylor**，查看運送計劃 48214 的訂單。這一步還不會改派。',{unavailable:startOver}),
    read('ed-order-check-S0170024','S0170024','S0170024',
      'Leave **S0170024** ticked. Next, untick the four orders that Sophie will keep.',
      '保留 **S0170024** 的勾選狀態。接下來，逐筆取消勾選仍由 Sophie 配送的 4 筆訂單。'),
    clear(26,4),clear(27,3),clear(28,2),clear(30,1),
    read('ed-kept-S0170025','Orders staying with Sophie','仍由 Sophie 配送的訂單',
      'In this example, keep scanned order **S0170025** with Sophie. S0170029 is on hold.',
      '這次練習將倉庫已掃描的 **S0170025** 留給 Sophie 配送。S0170029 仍暫停處理。'),
    act('ed-to-check-drv-05','Noah Campbell','Noah Campbell',
      'Select **Noah Campbell** under To Drivers. Check that only S0170024 is ticked.',
      '確認只勾選了 S0170024，再到 To Drivers 勾選 **Noah Campbell**。',{unavailable:startOver}),
    act('ed-map-drv-05','Assign selected Orders','Assign selected Orders',
      'Choose **Assign selected Orders** to put Noah on the draft. The order is still with Sophie.',
      '點選 **Assign selected Orders**，先指定由 Noah 接手。訂單還沒轉派，目前仍由 Sophie 負責。'),
    act('css:[data-testid="ed-shift-drv-05"] [data-state="ready"] [data-testid="target-shift-select"]','NSW PM','NSW PM（下午班）',
      'Open Pick a Shift and choose **NSW PM**. The morning shifts have already started.',
      '在 Pick a Shift 選擇 **NSW PM**（下午班）。早班已經開始，無法選取。',
      {waitForChoice:true,skipWhen:'css:[data-testid="ed-review"]:not(:disabled)',unavailable:finish('css:[data-testid="target-shift-none"],[data-testid="target-shift-timeout"]','No shift is available for this example. Nothing has moved.','目前沒有可選的班次。訂單尚未轉派。')}),
    act('ed-review','Review Moves','Review Moves',
      'Select **Review Moves** to check the proposed change. This does not transfer the order.',
      '點選 **Review Moves**，核對轉派內容。這一步還不會轉派訂單。'),
    read('ed-line-drv-05','Check the moves','核對轉派內容',
      'Check for one order: **S0170024** from Sophie’s run 48214 to Noah, NSW PM. Finish here without selecting Move Orders.',
      '確認只有 **S0170024** 要從 Sophie 的運送計劃 48214 改派給 Noah，班次是 NSW PM。練習到這裡就好，不要按 Move Orders。')
  ],
  end:{title:'No orders moved',titleZh:'訂單尚未轉派',text:'Which order would Noah take, and which orders would stay with Sophie? The preview has not changed either run.',
    textZh:'如果確認轉派，Noah 會接手哪一筆訂單？哪些訂單仍由 Sophie 配送？目前只是預覽，兩人的運送計劃都沒有變更。'}
};
export const rosterAuto = {
  ...common, id:'roster-auto-assign',title:'Roster: Auto-Assign by shift',titleZh:'班表：依班次自動排班',
  steps:[
    use('roster-view-shift','By shift','By shift（依班次）',
      'Choose **By shift** to plan the week across drivers. Assign All in By driver only selects days for one driver.',
      '切換到 **By shift**（依班次），查看整週的人力安排。By driver 的 Assign All 只會選取單一司機可排班的日期。',{skipWhen:'alloc-summary'}),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'Check **Weekly Allocation** before you start. How many driver positions are filled, and how many still need cover?',
      '先看 **Weekly Allocation**（本週排班概況）。目前已排了多少人次，還有幾個空缺？'),
    use('alloc-auto','Auto-Assign','Auto-Assign（自動排班）',
      'Select **Auto-Assign** to preview the week. The draft can add drivers or take them off shifts they can no longer cover.',
      '點選 **Auto-Assign**（自動排班）試排這一週。系統會建議補上人手，也可能移出無法出勤的司機，班表還沒變更。',
      {unavailable:finish('alloc-toolbar','This role cannot run Auto-Assign. The roster has not changed.','這個角色沒有自動排班的權限。班表沒有變更。')}),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'Compare the new count with the starting count. A vacancy means a shift still needs a driver.',
      '和剛才的人數比一比。還有哪些班次缺人？'),
    use('css:[data-testid^="alloc-cell-"]:not(:has(.muted.small)) button[data-testid^="alloc-name-"]:not(.bad)','Assigned driver','已排班的司機',
      'This driver can’t work this shift. Select the highlighted name to adjust just this position.',
      '假設這位司機臨時無法出勤。點選標示的姓名，單獨調整這個班次的名額。',
      {skipWhen:'alloc-replacing',unavailable:finish('alloc-grid','There is no filled position to practise on. Check the vacancies in By shift.','目前沒有可供練習的已排名額。請在 By shift（依班次）查看空缺。')}),
    use('alloc-release','Release Position','Release Position（空出名額）',
      'Choose **Release Position** to take this driver off the shift in the draft. The saved roster won’t change.',
      '點選 **Release Position**（空出名額），將這位司機從這個班次移出。這只會修改草稿，不影響已儲存的班表。'),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'There’s one more vacancy. To fill it, you’d select the vacancy and choose an available driver.',
      '現在多了一個空缺。要補人時，點選空缺，再選擇該時段能出勤的司機。'),
    use('alloc-review','Review And Confirm','Review And Confirm（檢視排班草稿）',
      'Select **Review And Confirm** to open the proposed changes. This first button does not save the roster.',
      '點選 **Review And Confirm**，查看建議調整的班次。這一步還不會儲存班表。',
      {unavailable:finish('alloc-grid','There are no proposed changes to review. Check the open positions before planning the next shift.','這次試排沒有變更。安排下一個班次前，先確認還有哪些空缺。')}),
    explain('alloc-changes','Draft assignments','排班草稿',
      'Check the date and shift for each driver added or removed. **Confirm** would save the roster, not create run sheets.',
      '逐一核對班次、日期，以及加入或移出的司機。按下 **Confirm** 才會儲存班表，不會建立運送計劃。'),
    use('alloc-confirm-back','Back','Back（返回）',
      'Choose **Back** to leave the review without confirming. The draft is still there.',
      '點選 **Back**（返回），先不確認。剛才試排的草稿還在。'),
    use('alloc-discard','Discard Changes','Discard Changes（捨棄變更）',
      'Choose **Discard Changes** to remove the practice draft and restore the original assignments.',
      '點選 **Discard Changes**（捨棄變更），回到試排前的班表。'),
    explain('alloc-count','Driver positions','已安排的名額',
      'Check that the original count is back. Both the automatic and manual changes have been discarded.',
      '確認已排人次回到原本的數字。自動排班和手動調整的內容都已捨棄。'),
    use('roster-view-driver','By driver','By driver（依司機）',
      'Select **By driver** to check who has a run today.',
      '切換到 **By driver**（依司機），查看今天哪些司機已有運送計劃。',{skipWhen:'roster-week-board'}),
    explain('roster-week-board','Weekly roster','每週班表',
      'Today, **Free** means no run sheet and **On duty** means there is one. On other days, **Available** can include drivers who already have a run.',
      '今天的 **Free** 表示尚無運送計劃，**On duty** 表示已有運送計劃。其他日期列在 **Available** 的司機，也可能已有運送計劃。')
  ],
  end:{title:'The original roster is unchanged',titleZh:'原本的班表沒有變更',text:'Auto-Assign suggests a weekly roster. Review the changes and any vacancies before deciding whether to confirm.',textZh:'自動排班會先產生一週的排班草稿。確認前，先核對人員異動和剩下的空缺。'}
};
