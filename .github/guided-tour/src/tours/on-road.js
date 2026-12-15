// The native sample order belongs to an active run. The keyboard walkthrough
// cancels its edit. Optional assignments use the original, validated OM dock.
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
    'Press Tab from **Next** to try a different recipient name. This walkthrough discards the edit.',
    '從「**下一步**」按 Tab 鍵可試著修改收件人姓名。這次導覽會捨棄修改。'),
  step(order,'os-edit-cancel','Cancel','取消',
    'Select **Cancel** to leave the original details in place for this exercise.',
    '點選 **Cancel**（取消），保留原本的配送資料。',true),
  step(order,'tab-order-management','Order Management','訂單管理',
    'Open **Order Management** to find two orders that could join Liam’s run.',
    '開啟 **Order Management**（訂單管理），查看可加入 Liam 路線的兩筆訂單。',true),
  step(om,'rail-left-open','Orders & Run Sheets','訂單與運送計劃',
    'Open **Orders & Run Sheets** to find the waiting orders.',
    '開啟 **Orders & Run Sheets**（訂單與運送計劃），查看待指派的訂單。',true,{skipWhen:'om-left-rail'}),
  step(om,'pending-section-toggle','Unallocated Orders','未分配訂單',
    'Liam is heading to stop 3 on run 48213, so new deliveries go after that stop. **Next** continues without assigning.',
    'Liam 正前往運送計劃 48213 的第 3 站，新增的配送站點會排在這一站之後。按「**下一步**」繼續導覽，不會送出指派。'),
  step(om,'pending-section-toggle','Adding or transferring?','新增還是改派？',
    'Use **Assign** for an unallocated order and **Change Driver** for an order on another run. The handover example shows what happens to the original scan.',
    '未分配訂單使用 **Assign**（指派），其他趟次的訂單則使用 **Change Driver**（更換司機）。交接練習會說明原本的掃描紀錄如何保留。',false,{practiceTask:'transfer'})
 ],
 end:{title:'How to verify a change',titleZh:'如何核對變更',
   text:'After assignment, the order and stop must match in List and Map. Driver acknowledgement and collection each need separate confirmation.',
   textZh:'指派後，清單和地圖上的訂單與站點應一致。司機是否收到更新、是否已取貨，都要分別確認。'}
};

// Retain the section anchor if the list is collapsed or no orders remain.
onRoad.steps[5].prompts.push({
 target:{testid:'pending-order-add-',match:'prefix'}, kind:'callout', side:'right',
 label:'Assign',labelZh:'Assign（指派）',
 text:'**Assign** opens a draft for this order. **Cancel** returns here without saving.',
 textZh:'**Assign**（指派）會開啟草稿，這筆訂單尚未指派。按 **Cancel**（取消）即可返回，不會儲存。'
});
