import { patchProof } from './proof-media.mjs';
import { patchExpressDispatch, patchDriverName } from './express-dispatch.mjs';
import {patchRosterConfirm} from './roster-confirm.mjs';
import { patchInsight } from './insight-au.mjs';
import { patchRS } from './rs-au.mjs';
import { patchHome } from './home-au.mjs';
import { patchOM } from './om-au.mjs';
// The public mirror ships a built app. Adapt only this verified release in
// the disposable Pages directory, never in the upstream checkout. Retire
// this adapter when the upstream app ships a single optional-date action.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readOnlyRunSheets } from '../../src/tours/run-sheets.js';

const digest = text => createHash('sha256').update(text).digest('hex');
const expected = 'df1dbc5241f244d2eec06f1ee09e23770789eef3305fc734f58079110eceacef';
export function consolidate(source) {
  if (!source.includes('Return to Unallocated')) {
    if (readOnlyRunSheets) assert(source.includes('View stops and orders. Open an order in Order Status to see proof of delivery or make changes.') || source.includes('View stops and proof of delivery. Open an order in Order Status to make changes.'), 'Recheck Run Sheets for the new upstream release');
    return source;
  }
  assert.equal(digest(source), expected, 'Recheck the upstream delay actions before publishing a different build');
  function once(from, to) {
    assert.equal(source.split(from).length, 2, 'Expected one match for ' + from.slice(0, 45));
    source = source.replace(from, () => to);
  }
  // Keep the original permission, lock and eligibility checks. When a date
  // is not supported, keep only the previously permitted no-date review.
  once('Bh="Return to Unallocated"', 'Bh=L0');
  once('disabled:T||!!z,title:O??z??void 0,testId:"om-bar-reschedule",onClick:()=>{var U;return(U=e.scheduleOrders)==null?void 0:U.call(e,k)}}]:[],...e.can("ord_resch")?[{key:"return",label:Bh,disabled:T,title:O,testId:"om-bar-return",onClick:()=>j?',
       'disabled:T,title:O,testId:"om-bar-reschedule",onClick:()=>!z&&e.scheduleOrders?e.scheduleOrders(k):j?');
  once('disabledReason:r??i,onClick:()=>{var p;return(p=n.scheduleOrders)==null?void 0:p.call(n,e)}},{key:"return",label:Bh,permitted:n.can("ord_resch"),disabledReason:r,onClick:()=>l?',
       'disabledReason:r,onClick:()=>!i&&n.scheduleOrders?n.scheduleOrders(e):l?');
  once('n.can("ord_resch")&&n.scheduleOrders){const a=kt.getState().world.orders[e];o.push({key:"reschedule",label:L0,onClick:()=>{var l;return(l=n.scheduleOrders)==null?void 0:l.call(n,[e])},disabledReason:r??(a?BS(kt.getState().world,a):null)??void 0})}return n.can("ord_resch")&&o.push({key:"return",label:Bh,onClick:()=>n.rescheduleOrder(e),disabledReason:r??void 0}),!n.direct',
       'n.can("ord_resch")){const a=kt.getState().world.orders[e];o.push({key:"reschedule",label:L0,onClick:()=>a&&n.scheduleOrders&&!BS(kt.getState().world,a)?n.scheduleOrders([e]):n.rescheduleOrder(e),disabledReason:r??void 0})}return !n.direct');
  // Retain the native date checks and confirmation. Blank must omit the
  // property entirely, not supply an empty string or invent a target date.
  // Only this field accepts clearing. Do not mistake a malformed or past
  // date for a deliberate blank when the user blurs the text input.
  once('function F_({value:e,onChange:t,label:n,','function F_({value:e,onChange:t,onDateError:invalid,label:n,');
  once('if(!C.trim()){k(null),T(void 0);return}if(!V)return', 'if(!C.trim()){k(null),T(void 0);if(invalid)t(null);return}if(invalid)invalid(!V||!!B(V));if(!V)return');
  once('onClick:()=>{t(V.day),_(!1)}','onClick:()=>{if(invalid){k(null);T(void 0)}t(V.day),_(!1)}');
  once('[Q,ne]=m.useState(null),se=nt=>{if(!nt.length', '[Q,ne]=m.useState(null),[invalidDate,markDate]=m.useState(false),se=nt=>{if(!nt.length');
  once('basis:j1(t,Mt),fleet:n}),ne(null)', 'basis:j1(t,Mt),fleet:n}),ne(null),markDate(false)');
  once('value:Q,onChange:ne,today:Pc(On),testId:"om-requested-date"', 'value:Q,onChange:day=>{markDate(false);ne(day)},onDateError:markDate,today:Pc(On),testId:"om-requested-date"');
  once('testId:"om-reschedule-date-next",disabled:!Q||!!ge,onClick:()=>{!Z||!Q||ge||(H({...Z.change,targetDate:Q.format("YYYY-MM-DD")}),oe(null))}',
       'testId:"om-reschedule-date-next",disabled:invalidDate||!!ge,onClick:()=>{!Z||invalidDate||ge||(H(Q?{...Z.change,targetDate:Q.format("YYYY-MM-DD")}:Z.change),oe(null))}');
  once('label:"Requested delivery date",value:Q','label:"Requested delivery date (optional)",value:Q');
  once('Choose the later delivery day. The Order leaves its Run Sheet and waits in Unallocated Orders for that day.',
       'The order will return to Unallocated Orders. Choose a delivery date now or leave it blank to decide later.');
  once('Return ${l} to Unallocated?', 'Delay delivery of ${l}?');
  once('Return ${JR(t)} to Unallocated?', 'Delay delivery of ${JR(t)}?');
  once('Return ${t} to Unallocated', 'Delay delivery of ${t}');
  once('Delay Delivery, Return to Unallocated and Remove Order', 'Delay Delivery and Remove Order');
  once('Delay Delivery, Return to Unallocated, Remove Order', 'Delay Delivery, Remove Order');
  once('Return to Unallocated ${r.join(", ")}', 'Delay Delivery (no date) ${r.join(", ")}');
  once('className:"sect",children:"Return to Unallocated"', 'className:"sect",children:"Delay Delivery (no date)"');
  if (readOnlyRunSheets) {
    // Remove the React render paths, not just their paint. The app still
    // owns Order Status eligibility, inspection, proof and route history.
    once('description:"See who drives what today, and change it.",action:i("drv_sched_chg")?',
         'description:"View stops and proof of delivery. Open an order in Order Status to make changes.",action:false?');
    once('!ee&&C("drv_sched_reorder")&&Ge&&', 'false&&C("drv_sched_reorder")&&Ge&&');
    once('In=Ze?T.planFor(Ze,', 'In=false?T.planFor(Ze,');
    once('footer:a&&c?c.footer:v.actions.length>0?u.jsx(YY,{narrow:t,plan:v}):null', 'footer:null');
    once('Give them one that hasn’t started, or give them Unallocated Orders in Order Management.', 'Use Order Management for assignments.');
    once('return fe.status==="free"&&i("ord_mgt_ls")?', 'return false?');
    once('Mt=U&&C.includes(fe);return u.jsxs(Jze', 'Mt=false;return u.jsxs(Jze');
    once('!V&&C.length>0&&u.jsx(V5e,{actions:ce,testId:"rs-stop-actions"}),ze&&',
         'false&&u.jsx(V5e,{actions:ce,testId:"rs-stop-actions"}),false&&');
    once('Edit Order and Report Exception are there.', 'Available actions depend on the order status.');
    once('next:u.jsx(rn,{size:"small",onClick:()=>tr.retryAppSync(n.id)', 'next:false&&u.jsx(rn,{size:"small",onClick:()=>tr.retryAppSync(n.id)');
  }
  assert(!source.includes('Return to Unallocated'));
  assert(!source.includes('key:"return",label:Bh'));
  return source;
}

export async function applyCarrierDelay(directory) {
  const inventoryPath = join(directory, 'pages-files.json');
  const inventory = JSON.parse(await readFile(inventoryPath, 'utf8'));
  const html = await readFile(join(directory, 'index.html'), 'utf8');
  const entry = html.match(/assets\/index-[\w-]+\.js/)[0];
  const path = join(directory, entry);
  const before = await readFile(path, 'utf8');
  assert.equal(inventory[entry], digest(before), 'Carrier app integrity');
  const changes = [[entry, patchDriverName(patchRosterConfirm(patchOM(patchProof(patchRS(consolidate(before))))))]];
  for (const [chunk, patch] of [['InsightPage', patchInsight], ['ActionPage', patchHome], ['ExpressDispatchPage', patchExpressDispatch]]) {
    const matches = Object.keys(inventory).filter(k => k.startsWith('assets/' + chunk + '-') && k.endsWith('.js'));
    assert.equal(matches.length, 1, 'Recheck ' + chunk + ' chunk');
    const name = matches[0];
    const input = await readFile(join(directory, name), 'utf8');
    assert.equal(inventory[name], digest(input), chunk + ' integrity');
    changes.push([name, patch(input)]);
  }
  for (const [name, code] of changes) {
    if (inventory[name] === digest(code)) continue;
    await writeFile(join(directory, name), code);
    inventory[name] = digest(code);
    console.log('Carrier:', name, inventory[name]);
  }
  await writeFile(inventoryPath, JSON.stringify(inventory, null, 2) + '\n');
}
