// Apply after the read-only Run Sheets consolidation. Only the verified
// Run Sheet stop panel changes. Leave the Order Status POD renderer intact.
import assert from 'node:assert/strict';

const panel = "ge.length>0&&u.jsxs(tl,{\"data-testid\":\"rs-proof\",children:[u.jsx(PT,{expanded:j,onToggle:()=>B(!j),\"data-testid\":\"rs-proof-toggle\",children:\"Proof of delivery\"}),!j&&u.jsx(bo,{children:_.length>1?`Proof on file for ${we} of ${_.length} orders`:ge[0].pod.missing?\"Signed, no proof on file\":`Signed ${oNe(ge[0].pod.capturedAt)} · ${ge[0].pod.signatureType}`}),j&&ge.map(fe=>u.jsxs(\"div\",{style:{display:\"grid\",gap:8},\"data-testid\":`rs-proof-${fe.id}`,children:[_.length>1&&u.jsx(\"strong\",{children:fe.id}),u.jsx(dY,{proof:fe.pod,runSheet:e,stop:t,onShowOnMap:l})]},fe.id))]}),";
const missing = '!fe.pod&&u.jsx(cY,{statusId:fe.statusId}),';
const description = 'View stops and proof of delivery. Open an order in Order Status to make changes.';
const updated = 'View stops and orders. Open an order in Order Status to see proof of delivery or make changes.';
const handoff = 'u.jsx(bo,{children:fe.pod?"View proof of delivery in Order Status.":"Available actions depend on the order status."})';

export function patchRS(source) {
  for (const anchor of ['"data-testid":"os-pod"', 'rs-open-order-', 'Open in Order Status']) {
    assert.ok(source.includes(anchor), 'Run Sheets: missing Order Status handoff ' + anchor);
  }
  function once(before, after) {
    assert.equal(source.split(before).length, 2, 'Run Sheets: expected exactly one ' + before.slice(0,48));
    source = source.replace(before, () => after);
  }
  if (!source.includes(updated)) {
    once(description, updated);
    once(panel, '');
    once(missing, '');
    once('u.jsx(bo,{children:"Available actions depend on the order status."})', handoff);
    once('alt:"Proof, enlarged"', 'alt:"Exception photo, enlarged"');
  }
  assert.ok(!source.includes('rs-proof') && !source.includes(missing) && !source.includes(description)
    && source.includes(handoff) && source.includes('alt:"Exception photo, enlarged"'),
    'Run Sheets: incomplete proof handoff');
  return source;
}
