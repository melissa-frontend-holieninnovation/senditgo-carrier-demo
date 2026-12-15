// Use the native editor and placement dock. Save is explicit.
// A guide-only replay can cancel without mutating operational data.
const order = '/run-management/order-status/S0170022';
const om = '/run-management/order-management';
function step(route,target,label,labelZh,text,textZh,click=false,extra={}){
  return {route,page:route===om?'Order Management':'Order Status',pageZh:route===om?'訂單管理':'訂單狀態',
    advanceOn:click?'click':'next',prompts:[{target,label,labelZh,text,textZh,kind:click?'hotspot':'callout'}],...extra};
}
export const onRoad={
 id:'on-road',title:'Update a run in progress',titleZh:'調整配送中的訂單與路線',
 minWidth:1024,locales:['en','zh-TW'],restartFresh:true,
 steps:[
  step(order,'os-edit-order','Edit Order','編輯訂單',
    'Liam is on the road with run 48213. Open **Edit Order** for S0170022, a delivery still ahead.',
    'Liam 已出車，正在執行運送計劃 48213。點選 **Edit Order**（編輯訂單），查看尚未送達的 S0170022。',true),
  step(order,'order-edit-name','Recipient name','收件人姓名',
    'Press Tab from **Next** and enter Taylor Reed. Choose **Next** to review the change.',
    '從「**下一步**」按 Tab 鍵，將收件人改為 Taylor Reed，再按「**下一步**」核對。'),
  step(order,'os-edit-cancel','Save or cancel','儲存或取消',
    'Choose **Save Changes** to update S0170022. Choose **Cancel** only to leave it unchanged.',
    '按 **Save Changes** 儲存 S0170022 的修改。若要保留原資料，請按 **Cancel**。',true),
  step(order,'tab-order-management','Order Management','訂單管理',
    'Open **Order Management** to find two orders that could join Liam’s run.',
    '開啟 **Order Management**（訂單管理），查看可加入 Liam 路線的兩筆訂單。',true),
  step(om,'rail-left-open','Orders & Run Sheets','訂單與運送計劃',
    'Open **Orders & Run Sheets** to find the waiting orders.',
    '開啟 **Orders & Run Sheets**（訂單與運送計劃），查看待指派的訂單。',true,{skipWhen:'om-left-rail'}),
  step(om,'pending-section-toggle','Unallocated Orders','未分配訂單',
    'Stop 1 is complete and Liam is approaching protected stop 2. Select S0170061 and S0170062, then **Assign** to review run 48213.',
    '第 1 站已完成，Liam 正前往第 2 站，該站不可變更。勾選 S0170061 和 S0170062，按 **Assign** 核對運送計劃 48213。'),
  step(om,'pending-section-toggle','Adding or transferring?','新增還是改派？',
    'Close the guide and use **Change Driver** on Sophie’s run. Check collection, stop order and the original scan before **Assign**.',
    '關閉導覽後，在 Sophie 的運送計劃按 **Change Driver**。核對取貨地點、站點順序與原始掃描紀錄後，再按 **Assign**。',false,{practiceTask:'transfer'})
 ],
 end:{title:'How to verify a change',titleZh:'如何核對變更',
   text:'After assignment, the order and stop must match in List and Map. Driver acknowledgement and collection each need separate confirmation.',
   textZh:'指派後，清單和地圖上的訂單與站點應一致。司機是否收到更新、是否已取貨，都要分別確認。'}
};

// Retain the section anchor if the list is collapsed or no orders remain.
onRoad.steps[5].prompts.push({
 target:'css:[data-testid="pending-check-S0170061"]:not(:disabled)', optional:true, kind:'callout', side:'right',
 label:'S0170061',labelZh:'訂單 S0170061',
 text:'Select S0170061 and check pickup and delivery in **Assign**. Choose **Assign now** or **Add to draft**.',
 textZh:'先勾選 S0170061，按 **Assign** 核對取貨和配送順序，再選擇**立即指派**或**加入草稿**。'
});
