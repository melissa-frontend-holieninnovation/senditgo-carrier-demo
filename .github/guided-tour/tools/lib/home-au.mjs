import assert from 'node:assert/strict';

// ActionPage is a lazy chunk. Keep the source count, link, permission gate,
// nested-section preference and read-only/loading alternative in one place.
const changes = [
  ['to:"/run-management/order-management","data-testid":"stat-pending"',
   'to:"/run-management/order-management"+(lang=>lang==="zh-TW"||lang==="en"?"?lang="+lang:"")(new URLSearchParams(location.search).get("lang")),"data-testid":"stat-pending"'],
  ['const p=Ze($=>$.can),x=r.useRef(null)', 'const p=Ze($=>$.can),showRail=Ze($=>$.setRail),x=r.useRef(null)'],
  ['"data-testid":"stat-pending",onClick:()=>{try{localStorage.setItem(ls,"1")}catch{}}',
   '"data-testid":"stat-pending",onClick:()=>{showRail("left",!0);try{localStorage.setItem(ls,"1")}catch{}}'],
  ['& a.hs-link { display: inline-flex; align-items: baseline; gap: ${o.stackTight}px; height: 20px;',
   '& a.hs-link { display: inline-flex; align-items: center; gap: ${o.stackTight}px; min-height: 32px; margin-top: 4px; padding: 3px 8px; color: ${f("color-action-text")}; border: 1px solid currentColor;'],
  ['folded:Ge,onFold:tt,bare:s', 'folded:Ge&&new URLSearchParams(location.search).get("tour")!=="dispatcher-day",onFold:tt,bare:s'],
];

export function patchHome(source) {
  for (const guard of ['e&&p("ord_mgt_ls")?t.jsxs(Ft,{className:"hs-link",to:"/run-management/order-management"', 'className:"hs-l1","data-testid":"stat-pending"', 'P=e==null?void 0:e.pending']) {
    assert.ok(source.includes(guard), 'Unrecognised Home contract: ' + guard);
  }
  for (const [before, after] of changes) {
    const count = (x) => source.split(x).length - 1;
    assert.equal(count(before)+count(after), 1, 'Home: expected one ' + before);
    if (count(before)) source = source.replace(before, () => after);
  }
  return source.replaceAll('className:"hs-label",children:"Unallocated Orders"',
    'className:"hs-label",children:(new URLSearchParams(location.search).get("lang")||document.documentElement.lang).startsWith("zh")?"未分配訂單":"Unallocated Orders"');
}
