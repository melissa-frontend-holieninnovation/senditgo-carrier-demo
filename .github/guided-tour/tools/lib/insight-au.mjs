// Wait for a cross-tab selection to mount, including the original loading state.
function focusMetric(key){
  const card=document.querySelector('[data-testid="insight-card-'+CSS.escape(key)+'"]');
  if(!card||!card.getClientRects().length)return false;
  if(card.tabIndex<0)card.tabIndex=0;
  card.focus({preventScroll:true});
  card.scrollIntoView({block:'nearest',inline:'center'});
  card.dataset.searchHit='true';
  const previous=card.style.outline;
  card.style.outline='3px solid var(--color-text-primary, currentColor)';
  const done=()=>{delete card.dataset.searchHit;card.style.outline=previous};
  card.addEventListener('blur',done,{once:true});
  return true;
}

// The AU prototype ships a pinned lazy Insight bundle. Keep its source of weekly
// figures (Mc), chart primitive (Tc), export and driver-search handlers.
export function weeklyFigure(value, measure) {
  return String(Number(value.toFixed(measure === 'km' ? 1 : 2)));
}

export function driverBars(rows, measure, zh) {
  if (measure !== 'hours' && measure !== 'km') throw new Error('Unknown driver measure');
  const km = measure === 'km';
  const unit = km ? (zh ? ' 公里' : ' km') : (zh ? ' 小時' : ' hr');
  const display = n => n == null ? (zh ? '尚無資料' : 'No data') : weeklyFigure(n, measure);
  const withUnit = n => display(n) + (n == null ? '' : unit);
  const hours = n => n == null ? null : n / 60;
  return rows.filter(row => row.uid !== 'all').map(row => {
    const value = km ? row.actualKm ?? null : hours(row.actualMin);
    const planned = km ? row.expectedKm ?? null : hours(row.expectedMin);
    return {
      key:row.uid, label:row.name, value, planned, text:display(value),
      tip:row.name + (zh ? ' · 實際 ' : ' · Actual: ') + withUnit(value) +
        (zh ? ' · 預定 ' : ' · Planned: ') + withUnit(planned)
    };
  });
}

export function driverHours(rows, zh) { return driverBars(rows, 'hours', zh); }

function isDriverMeasure(id) { return id === 'hoursWorked' || id === 'distanceDriven'; }

export function patchInsight(source) {
  function change(before, after, count=1) {
    if (source.split(before).length !== count+1) throw new Error('Insight source drift: '+before);
    source=source.replaceAll(before,()=>after);
  }
  change('function Ns({card:e,value:t,week:n,children:a}){',
    String(isDriverMeasure)+';function Ns({card:e,value:t,week:n,children:a}){const zh=A.useContext(Do);');
  change('function Tu(){const e=Wt(',String(focusMetric)+';function Tu(){const e=Wt(');
  // Direct metric clicks already have focus. Only Find a card should move it
  // after a tab change, or the pending highlight can steal the tour's Next.
  change('O=R=>{R!==r.metric&&r.set(Ra(R))},U=(R,_)=>r.set(rs(R,_));return',
    'searchHit=A.useRef(null),O=R=>{searchHit.current=null;if(R!==r.metric)r.set(Ra(R))},'+
    'highlight=R=>{if(searchHit.current===R&&focusMetric(R))searchHit.current=null},'+
    'searchMetric=R=>{searchHit.current=R;if(R!==r.metric)r.set(Ra(R));else setTimeout(()=>highlight(R),150)},'+
    'U=(R,_)=>r.set(rs(R,_));A.useEffect(()=>{const key=searchHit.current;if($||!key||key!==r.metric)return;const timer=setTimeout(()=>highlight(key),150);return()=>clearTimeout(timer)},[$,r.metric,r.tab]);return');
  change('onChange:O,notFoundContent:"No matching metrics"', 'onChange:searchMetric,notFoundContent:"No matching metrics"');
  // Search, cards, deep links and detail selection share this registry.
  change('}],go=new Map(Zt.map',
    '}].filter(card=>!card.unavailable).map(card=>card.parts?.some(part=>part.unavailable)?'+
    '{...card,parts:card.parts.filter(part=>!part.unavailable),searchWords:[]}:card),go=new Map(Zt.map');
  change(' Failed Attempts are not available yet: this figure counts Incomplete Deliveries only.', '');
  change('目前尚無失敗嘗試資料：此數值僅計算未完成配送。', '');
  change('s.part?r.set("part",s.part):r.delete("part")','_r(s.metric,s.part)?r.set("part",s.part):r.delete("part")');
  change('if(n&&!xo(n)){const s=$o(n)', 'if(n&&xo(n)&&e.has("part")&&!_r(n,e.get("part"))){const clean=new URLSearchParams(e);clean.delete("part");return clean}if(n&&!xo(n)){const s=$o(n)');
  change('function au({values:e,selected:t,onSelect:n,week:a}){',
    'function au({values:e,selected:t,onSelect:n,week:a}){const zh=A.useContext(Do);');
  change('children:nl(l,c)', 'children:isDriverMeasure(i)&&c.state==="value"?(zh?"依司機":"By driver"):nl(l,c)');
  change('children:al(l,c)', 'children:isDriverMeasure(i)&&c.state==="value"?(zh?"每日明細與每週比較":"Daily figures and weekly comparison"):al(l,c)');
  change('content:o.jsx(Xd,{card:e,value:t,week:n})',
    'content:isDriverMeasure(e.id)&&t.state==="value"?o.jsx(Zd,{"data-testid":"insight-help-"+e.id,children:o.jsx("p",{className:"ch-def",children:e.id==="distanceDriven"?(zh?"查看各司機每天的行駛距離，並比較本週實際與預定的公里數。":"Check daily kilometres by driver and compare actual distance with planned distance for the week."):(zh?"查看各司機每天的工作時數，並比較本週的實際時數與預定時數。":"Check daily hours by driver and compare actual hours with planned hours for the week.")})}):o.jsx(Xd,{card:e,value:t,week:n})');
  change('const s=ks(e,t,n,a);', 'const zh=A.useContext(Do),s=ks(e,t,n,a);');
  change('children:s.meaning}),o.jsxs("p"', 'children:isDriverMeasure(e)&&t?.state==="value"?e==="distanceDriven"?(zh?"每根長條代表一位司機本週的行駛距離，橫線標示預定距離。":"Each bar shows one driver’s distance this week. The line marks their planned distance."):(zh?"每根長條代表一位司機本週的工作時數，橫線標示預定時數。":"Each bar shows one driver’s hours this week. The line marks their planned hours."):s.meaning}),e==="routeTravelDwell"&&o.jsx("p",{children:zh?"行駛時間加上停留時間不一定等於總時間。GPS 訊號中斷或裝置離線時，部分時間可能無法歸類。":"Travel and dwell time may not add up to total time. GPS gaps or time offline can leave part of a trip unclassified."}),o.jsxs("p"');
  change('Total Time: travel plus dwell, from one stop to the next.', 'Total Time: elapsed time from one stop to the next. GPS gaps or time offline can leave some time unclassified.',2);
  change('總時間：從一站到下一站的行駛與停留時間。','總時間：從一站到下一站所花的時間。GPS 訊號中斷或裝置離線時，部分時間可能無法歸類。',2);
  change('rowKey:"uid",rows:w,columns:B', 'rowKey:"uid",rows:isDriverMeasure(s)?w.filter(row=>row.uid!=="all"):w,columns:B');
  // Weekly actual and planned figures feed the table and its CSV.
  change('n>=100?Math.round(n).toLocaleString("en-AU"):n.toFixed(1)', 'weeklyFigure(n,t)', 2);
  // The separate Driver Weekly Records table and its chart titles use Nn and An.
  change('const Nn=e=>e===null?null:`${Math.round(e/60).toLocaleString("en-AU")} hr`,An=e=>e===null?null:`${Math.round(e).toLocaleString("en-AU")} km`',
    'const Nn=e=>e===null?null:`${weeklyFigure(e/60,"hours")} hr`,An=e=>e===null?null:`${weeklyFigure(e,"km")} km`');
  change(String.raw`([\\d,]+) hr"`,String.raw`([\\d,.]+) hr"`,2);
  // The CSV should include the same driver records as the visible table.
  change('p=c.map(u=>[l(u.uid),...a.map(f=>Tl(', 'p=(n==="hours"||n==="km"?c.filter(row=>row.uid!=="all"):c).map(u=>[l(u.uid),...a.map(f=>Tl(');
  // Both driver measures share the weekly records, selection and export path.
  change('function zc({fleetId:e,week:t,days:n,drivers:a,params:s,today:r,titleId:i,ctx:c}){',
    String(weeklyFigure)+';'+String(driverBars)+';function zc({fleetId:e,week:t,days:n,drivers:a,params:s,today:r,titleId:i,ctx:c}){const zh=A.useContext(Do),km=s.metric==="distanceDriven",title=km?(zh?"各司機行駛距離":"Distance driven by driver"):(zh?"各司機工作時數":"Hours worked by driver");');
  change('at(w,ia(y,m.chart,Lt(t))','at(w,ia(y,title,Lt(t))');
  change('o.jsx(Tc,{bars:Hc(e,d,r),selected:t,onSelect:y=>s.set(ls(y)),unit:m.unit,title:m.chart,desc:"One bar a week from zero; the line across each bar is the plan. The picked week is the blue bar."})',
    'o.jsx("div",{"data-testid":km?"driver-distance-chart":"driver-hours-chart",style:{overflowX:"auto"},children:o.jsx("div",{style:{minWidth:72+a.length*164},children:o.jsx(Tc,{driverMode:!0,bars:driverBars(Mc(e,t,a,r),d,zh),selected:a.find(row=>row.name===g)?.uid,onSelect:uid=>{const name=a.find(row=>row.uid===uid)?.name;if(name)x(name===g?"":name)},unit:km?(zh?"公里":"km"):(zh?"小時":"hr"),title,desc:zh?"長條代表實際值，橫線代表預定值。":"Bars show actual figures for each driver. Lines show the plan."})})})');
  change('function Tc({bars:e,selected:t,onSelect:n,unit:a,title:s,desc:r})', 'function Tc({bars:e,selected:t,onSelect:n,unit:a,title:s,desc:r,driverMode=false})');
  change('"data-chart":"week-bars",onMouseLeave', '"data-chart":driverMode?(a==="km"||a==="公里"?"driver-distance":"driver-hours"):"week-bars",onMouseLeave');
  change('"data-week":k.key,children:', '"data-week":driverMode?void 0:k.key,"data-driver":driverMode?k.key:void 0,children:');
  change('children:k.value===null?"No days":k.text','children:k.value===null&&!driverMode?"No days":k.text');
  change('children:p.rule})]}),o.jsx(oa,{fleetId:e',
    'children:zh?"點選司機的長條，查看下方表格的每日明細。再點一次即可顯示所有司機。":"Select a driver’s bar to see their daily figures below. Select it again to show all drivers."})]}),o.jsx(oa,{fleetId:e');
  return source;
}
