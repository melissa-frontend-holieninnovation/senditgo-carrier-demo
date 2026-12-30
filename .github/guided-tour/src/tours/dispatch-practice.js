// Guided practice is intentionally separate from the existing By driver tour. (The old Replan Orders
// practice on its own page is retired: the map-first Replan Orders tour in replan-orders.js replaces it
// and keeps its old links.) It ends with By driver Auto-Assign for two ticked drivers (design v4).
// All actions go through native demo controls. No automatic submission or writes.
import { byDriverAutoAssign } from './roster.js';
const common = {locales:['en','zh-TW'], minWidth:1024, restartFresh:true};
const roster = {route:'/roster', page:'Roster', pageZh:'班表'};
function cue(page, action, target, label, labelZh, text, textZh, extra = {}) {
  return {...page, advanceOn:action, ...extra, prompts:[{
    kind:action === 'click' ? 'hotspot' : 'callout', target, label, labelZh, text, textZh
  }]};
}
const explain = (...args) => cue(roster,'next',...args);
const use = (...args) => cue(roster,'click',...args);
const finish = (when,message,messageZh) => ({when,action:'finish',message,messageZh});
export const rosterAuto = {
  ...common, id:'roster-auto-assign',title:'Roster: Auto-Assign by shift and by driver',titleZh:'班表：依班別與依司機自動指派',
  steps:[
    use('roster-view-shift','By shift','依班別',
      'Choose **By shift** to plan the week across drivers. Assign All in By driver only selects days for one driver.',
      '切換到 **依班別**，查看整週的人力安排。依司機的「全部指派」只會選取單一司機可排班的日期。',{skipWhen:'alloc-summary'}),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'Check **Weekly Allocation** before you start. How many driver positions are filled, and how many still need cover?',
      '先看 **每週排班**。目前已排了多少人次，還有幾個空缺？'),
    use('alloc-auto','Auto-Assign','自動指派',
      'Select **Auto-Assign** to preview the week. The draft can add drivers or take them off shifts they can no longer cover.',
      '點選 **自動指派**試排這一週。系統會建議補上人手，也可能移出無法出勤的司機，班表還沒變更。',
      {unavailable:finish('alloc-toolbar','This role cannot run Auto-Assign. The roster has not changed.','這個角色沒有自動指派的權限。班表沒有變更。')}),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'Compare the new count with the starting count. A vacancy means a shift still needs a driver.',
      '和剛才的人數比一比。還有哪些班次缺人？'),
    use('css:[data-testid^="alloc-cell-"]:not(:has(.muted.small)) button[data-testid^="alloc-name-"]:not(.bad)','Assigned driver','已排班的司機',
      'Suppose a driver calls in sick. Select the highlighted name to adjust only this position.',
      '假設這位司機臨時無法出勤。點選標示的姓名，單獨調整這個班次的名額。',
      {skipWhen:'alloc-replacing',unavailable:finish('alloc-grid','There is no filled position to practise on. Check the vacancies in By shift.','目前沒有可供練習的已排名額。請在依班別檢視中查看空缺。')}),
    use('alloc-release','Release Position','釋出名額',
      'Choose **Release Position** to take this driver off the shift in the draft. The saved roster won’t change.',
      '點選 **釋出名額**，將這位司機從這個班次移出。這只會修改草稿，不影響已儲存的班表。'),
    explain('alloc-summary','Weekly Allocation','本週排班概況',
      'There is one more vacancy in the draft. Leave it open for this exercise.',
      '排班草稿現在多了一個空缺。這次練習先不補人。'),
    use('alloc-review','Review And Confirm','檢視並確認',
      'Select **Review And Confirm** to open the proposed changes. This first button does not save the roster.',
      '點選 **檢視並確認**，查看建議調整的班次。這一步還不會儲存班表。',
      {unavailable:finish('alloc-grid','There are no proposed changes to review. Check the open positions before planning the next shift.','這次試排沒有變更。安排下一個班次前，先確認還有哪些空缺。')}),
    explain('alloc-changes','Draft assignments','排班草稿',
      'Check the date and shift for each driver added or removed. **Confirm** would save the roster, not create Run Sheets.',
      '逐一核對班次、日期，以及加入或移出的司機。按下 **確認** 才會儲存班表，不會建立運送計劃。'),
    use('alloc-confirm-back','Back','返回',
      'Choose **Back** to leave the review without confirming. The draft is still there.',
      '點選 **返回**，先不確認。剛才試排的草稿還在。'),
    use('alloc-discard','Discard Changes','捨棄變更',
      'Choose **Discard Changes** to remove the practice draft and restore the original assignments.',
      '點選 **捨棄變更**，回到試排前的班表。'),
    explain('alloc-count','Driver positions','已安排的名額',
      'Check that the original count is back. Both the automatic and manual changes have been discarded.',
      '確認已排人次回到原本的數字。自動指派和手動調整的內容都已捨棄。'),
    use('roster-view-driver','By driver','依司機',
      'Select **By driver** to check who has a Run Sheet today.',
      '切換到 **依司機**，查看今天哪些司機已有運送計劃。',{skipWhen:'roster-week-board'}),
    explain('roster-week-board','Weekly roster','每週班表',
      'Today, **Free** means no Run Sheet and **On duty** means there is one. On other days, **Available** can include drivers who already have a Run Sheet.',
      '今天的 **空閒** 表示尚無運送計劃，**值勤** 表示已有運送計劃。其他日期列在 **可排班** 的司機，也可能已有運送計劃。'),
    ...byDriverAutoAssign(roster)
  ],
  end:{title:'The original roster is unchanged',titleZh:'原本的班表沒有變更',text:'Auto-Assign gives a sample answer: By shift for the whole week, By driver for the drivers you tick. Review the changes and any vacancies before you confirm.',textZh:'自動指派會產生範例結果：依班別安排整週，依司機只安排你勾選的司機。確認前，先核對人員異動和剩下的空缺。'}
};
