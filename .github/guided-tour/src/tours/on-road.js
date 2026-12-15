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
  step(order,'order-edit-delivery-fields','Delivery details','配送資料',
    'Try changing the recipient or phone number. A new address needs a mapped stop, and items already collected stay unchanged.',
    '試著修改收件人或電話。新地址必須能在地圖上定位，已取貨的品項不能變更。'),
  step(order,'os-edit-cancel','Cancel','取消',
    'Select **Cancel** to leave the original details in place for this exercise.',
    '點選 **Cancel**（取消），保留原本的配送資料。',true),
  step(order,'tab-order-management','Order Management','訂單管理',
    'Two more orders are waiting for a driver. Open **Order Management** to add them to an active run.',
    '還有兩筆訂單尚未指派。開啟 **Order Management**（訂單管理），看看如何將訂單加入配送中的路線。',true),
  step(om,'rail-left-open','Orders & Run Sheets','訂單與運送計劃',
    'Open **Orders & Run Sheets** to find the waiting orders.',
    '開啟 **Orders & Run Sheets**（訂單與運送計劃），查看待指派的訂單。',true,{skipWhen:'om-left-rail'}),
  step(om,'pending-section-toggle','Unallocated Orders','未分配訂單',
    'Try **Assign** beside one order, or tick two and use **Assign** below. Choose Liam 48213 and a position after stop 3, then cancel to return.',
    '可在一筆訂單旁點 **Assign**，或勾選兩筆後按下方的 **Assign**。選擇 Liam 48213 和第 3 站後的位置，再按 Cancel 返回。'),
  step(om,'pending-section-toggle','Check the assignment','核對指派結果',
    'An assignment is not proof of pickup. For orders already on another run, try **Change Driver** in the handover example.',
    '指派成功不代表已取貨。如果訂單已在其他路線上，請用交接範例練習 **Change Driver**（更換司機）。',false,{practiceTask:'transfer'})
 ],
 end:{title:'Check the updated run',titleZh:'核對更新後的運送計劃',
   text:'After assigning, check the same order and stop in List and Map. Check separately whether the driver received the update and collected the goods.',
   textZh:'指派後，在清單和地圖核對同一筆訂單的站點。再分別確認司機是否收到更新，以及是否已經取貨。'}
};
