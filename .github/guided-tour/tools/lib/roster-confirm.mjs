// Carrier demo only. A dated By shift confirmation is a practice result in
// this tab. Never write to By driver's recurring pool, operations or an API.
export function rosterWeek({scope,seed,capacity,eligible,canEdit,storage}) {
  const key='sg-public-au-v1:roster-week:v1:'+scope;
  const keys=Object.keys(seed);
  const baseline=JSON.stringify(seed);
  function valid(plan) {
    return canEdit && plan && typeof plan==='object' && !Array.isArray(plan)
      && Object.keys(plan).length===keys.length && keys.every(slot=>{
        const ids=plan[slot];
        return Array.isArray(ids) && new Set(ids).size===ids.length
          && ids.length<=Math.max(seed[slot].length,capacity(slot))
          && ids.every(uid=>typeof uid==='string' && (seed[slot].includes(uid) || eligible(uid,slot,plan)));
      });
  }
  return {
    read() {
      if (canEdit) try {
        const saved=JSON.parse((storage??sessionStorage).getItem(key));
        if (saved?.baseline===baseline && valid(saved.plan)) return saved.plan;
      } catch {}
      return seed;
    },
    confirm(plan) {
      try {
        if (!valid(plan)) return false;
        const store=storage??sessionStorage;
        const data=JSON.stringify({baseline,plan});
        store.setItem(key,data);
        return store.getItem(key)===data;
      } catch { return false; }
    }
  };
}

export function patchRosterConfirm(source) {
  function once(part,replacement) {
    if(source.split(part).length!==2) throw Error('Carrier roster source drift: '+part.slice(0,50));
    if(replacement!==undefined)source=source.replace(part,()=>replacement);
  }
  const entry='function RAe(){';
  const install=String(rosterWeek)+'\n'+entry;
  const init='X=`${o}:${i}:${(T==null?void 0:T.id)??"all"}`,[A,z]=m.useState({}),V=A[X]??(()=>{const Xe=CPe(H);return{base:Xe,draft:Xe,manual:new Set}})()';
  // Use the full week's keys even when weekends are hidden. The source pool
  // stays the baseline and overrides previous practice if By driver changes.
  const load=`coverageSeed=CPe(j),coverageSlots=lj(j),coverageScope=JSON.stringify([a,o,i,T?.id??"all"]),
    X=JSON.stringify([coverageScope,coverageSeed]),
    coverage=rosterWeek({scope:coverageScope,seed:coverageSeed,canEdit:c,
      capacity:key=>coverageSlots.get(key).occ.needed,
      eligible:(uid,key,plan)=>{
        const d=k.find(driver=>driver.uid===uid);
        return !!d && Tk(d,coverageSlots.get(key).occ,plan,R,coverageSlots).selectable
      }}),coverageRef=m.useRef(null),coverageEffect=m.useLayoutEffect(()=>{
        coverageRef.current=X;return ()=>{coverageRef.current=null}
      },[X]),[A,z]=m.useState({}),V=A[X]??(()=>{const Xe=coverage.read();return{base:Xe,draft:Xe,manual:new Set}})()`;
  const confirm='he(!1),we(!1);const Xe=uM(H,G,k,R);U({base:G}),Ee({kind:"confirmed",filled:Xe.filled,positions:Xe.positions,vacancies:Xe.vacancies})';
  const commit=`he(!1),we(!1);const latest=kt.getState();
    if(coverageRef.current!==X || latest.world!==r || latest.role!==a || latest.fleetId!==o ||
       r_.getState().weekStart!==i || !Dg(latest.role).assignShifts || !coverage.confirm(G)){
      Ee(null);t.danger("Roster not confirmed. Check the week, driver availability and browser storage before trying again.");return
    }
    const Xe=uM(H,G,k,R);U({base:G}),Ee({kind:"confirmed",filled:Xe.filled,positions:Xe.positions,vacancies:Xe.vacancies})`;
  const reset='setScenario(n){tr.reset(n),';
  const clear='setScenario(n){try{for(const key of Object.keys(sessionStorage))if(key.startsWith("sg-public-au-v1:roster-week:v1:"))sessionStorage.removeItem(key)}catch{}tr.reset(n),';
  const oldCopy='Confirmed in this demo. Read back: ';
  const copy='Confirmed in this demo tab for the selected week. Read back: ';
  for(const marker of [entry,'function CPe(e){','function Tk(e,t,n,r,o){','function SPe(e,t,n,r){','tK="sg-public-au-v1:shifts:v1"','"data-testid":"alloc-confirm"']) once(marker);
  if(source.includes('function rosterWeek(')){
    for(const marker of [install,load,commit,clear,copy])once(marker);
    return source;
  }
  once(entry,install);
  once(init,load);
  once(confirm,commit);
  once(reset,clear);
  once(oldCopy,copy);
  return source;
}
