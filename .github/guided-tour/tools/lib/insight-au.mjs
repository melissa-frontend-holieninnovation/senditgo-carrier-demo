// The AU prototype ships a pinned lazy Insight bundle. Keep its source of weekly
// figures (Mc), chart primitive (Tc), export and driver-search handlers.
export function driverHours(rows, zh) {
  const label = n => n == null ? (zh?'尚無資料':'No data') :
    Number((n / 60).toFixed(2)).toString();
  return rows.map(row => ({
    key: row.uid, label: row.name, text: label(row.actualMin),
    value: row.actualMin == null ? null : row.actualMin / 60,
    planned: row.expectedMin == null ? null : row.expectedMin / 60,
    tip: row.name + (zh ? ' · 實際時數 ' : ' · Hours worked: ') + label(row.actualMin) +
      (zh ? ' · 預定時數 ' : ' · Planned hours: ') + label(row.expectedMin)
  }));
}

export function patchInsight(source) {
  function change(before, after, count=1) {
    if (source.split(before).length !== count+1) throw new Error('Insight source drift: '+before);
    source=source.replaceAll(before,()=>after);
  }
  // Search, cards, deep links and detail selection share this registry.
  change('}],go=new Map(Zt.map', '}].filter(card=>card.id!=="routeEvidence"),go=new Map(Zt.map');
  change('function au({values:e,selected:t,onSelect:n,week:a}){',
    'function au({values:e,selected:t,onSelect:n,week:a}){const zh=A.useContext(Do);');
  change('children:nl(l,c)', 'children:i==="hoursWorked"&&c.state==="value"?(zh?"依司機":"By driver"):nl(l,c)');
  change('children:al(l,c)', 'children:i==="hoursWorked"&&c.state==="value"?(zh?"每日明細與每週比較":"Daily hours and weekly comparison"):al(l,c)');
  change('function Ns({card:e,value:t,week:n,children:a}){','function Ns({card:e,value:t,week:n,children:a}){const zh=A.useContext(Do);');
  change('content:o.jsx(Xd,{card:e,value:t,week:n})','content:e.id==="hoursWorked"&&t.state==="value"?o.jsx(Zd,{"data-testid":"insight-help-hoursWorked",children:o.jsx("p",{className:"ch-def",children:zh?"查看各司機每天的工作時數，並比較本週的實際時數與預定時數。":"Check daily hours by driver and compare actual hours with planned hours for the week."})}):o.jsx(Xd,{card:e,value:t,week:n})');
  change('const s=ks(e,t,n,a);', 'const zh=A.useContext(Do),s=ks(e,t,n,a);');
  change('children:s.meaning}),o.jsxs("p"', 'children:e==="hoursWorked"&&t?.state==="value"?(zh?"每根長條代表一位司機本週的工作時數，橫線標示預定時數。":"Each bar shows one driver’s hours this week. The line marks their planned hours."):s.meaning}),e==="routeTravelDwell"&&o.jsx("p",{children:zh?"行駛時間加上停留時間不一定等於總時間。GPS 訊號中斷或裝置離線時，部分時間可能無法歸類。":"Travel and dwell time may not add up to total time. GPS gaps or time offline can leave part of a trip unclassified."}),o.jsxs("p"');
  change('Total Time: travel plus dwell, from one stop to the next.', 'Total Time: elapsed time from one stop to the next. GPS gaps or time offline can leave some time unclassified.',2);
  change('總時間：從一站到下一站的行駛與停留時間。','總時間：從一站到下一站所花的時間。GPS 訊號中斷或裝置離線時，部分時間可能無法歸類。',2);
  change('rowKey:"uid",rows:w,columns:B', 'rowKey:"uid",rows:s==="hoursWorked"?w.filter(row=>row.uid!=="all"):w,columns:B');
  // The CSV should include the same driver records as the visible table.
  change('p=c.map(u=>[l(u.uid),...a.map(f=>Tl(', 'p=(n==="hours"?c.filter(row=>row.uid!=="all"):c).map(u=>[l(u.uid),...a.map(f=>Tl(');
  // Keep the distance trend unchanged; use the same driver rows and minutes
  // as Driver Weekly Records. The chart stays visible when filtering the table.
  change('function zc({fleetId:e,week:t,days:n,drivers:a,params:s,today:r,titleId:i,ctx:c}){',
    String(driverHours)+';function zc({fleetId:e,week:t,days:n,drivers:a,params:s,today:r,titleId:i,ctx:c}){const zh=A.useContext(Do),title=zh?"各司機工作時數":"Hours worked by driver";');
  change('at(w,ia(y,m.chart,Lt(t))', 'at(w,ia(y,d==="hours"?title:m.chart,Lt(t))');
  change('o.jsx(Tc,{bars:Hc(e,d,r),', 'd==="hours"?o.jsx("div",{"data-testid":"driver-hours-chart",style:{overflowX:"auto"},children:o.jsx("div",{style:{minWidth:72+a.length*180},children:o.jsx(Tc,{driverMode:!0,bars:driverHours(Mc(e,t,a,r),zh),selected:a.find(row=>row.name===g)?.uid,onSelect:uid=>{const name=a.find(row=>row.uid===uid)?.name;if(name)x(name===g?"":name)},unit:zh?"小時":"hr",title,desc:zh?"長條表示實際時數，橫線表示預定時數。":"Actual hours per driver. Lines mark planned hours."})})}):o.jsx(Tc,{bars:Hc(e,d,r),');
  change('function Tc({bars:e,selected:t,onSelect:n,unit:a,title:s,desc:r})', 'function Tc({bars:e,selected:t,onSelect:n,unit:a,title:s,desc:r,driverMode=false})');
  change('"data-chart":"week-bars",onMouseLeave', '"data-chart":driverMode?"driver-hours":"week-bars",onMouseLeave');
  change('"data-week":k.key,children:', '"data-week":driverMode?void 0:k.key,"data-driver":driverMode?k.key:void 0,children:');
  change('children:k.value===null?"No days":k.text','children:k.value===null&&!driverMode?"No days":k.text');
  change('children:p.rule})]}),o.jsx(oa,{fleetId:e', 'children:d==="hours"?(zh?"選擇司機的長條，即可在下方表格查看每日時數。再選一次可顯示所有司機。":"Select a driver’s bar to see daily hours in the table below. Select it again to show all drivers."):p.rule})]}),o.jsx(oa,{fleetId:e');
  return source;
}
