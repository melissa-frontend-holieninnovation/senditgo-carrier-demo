import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dispatcherDay } from '../src/tours/dispatcher-day.js';
import { patchHome } from '../tools/lib/home-au.mjs';
import { validateTours } from '../tools/lib/tour-rules.mjs';

const contract = [
  'const p=Ze($=>$.can),x=r.useRef(null)',
  'P=e==null?void 0:e.pending',
  'e&&p("ord_mgt_ls")?t.jsxs(Ft,{className:"hs-link",to:"/run-management/order-management","data-testid":"stat-pending",onClick:()=>{try{localStorage.setItem(ls,"1")}catch{}}',
  'className:"hs-l1","data-testid":"stat-pending"',
  '& a.hs-link { display: inline-flex; align-items: baseline; gap: ${o.stackTight}px; height: 20px;',
  'folded:Ge,onFold:tt,bare:s',
].join('\n');

test('Home opens both the rail and the waiting list from the original permitted link', () => {
  const out = patchHome(contract);
  assert.ok(out.includes('showRail=Ze($=>$.setRail)'));
  assert.ok(out.includes('showRail("left",!0);try{localStorage.setItem(ls,"1")}'));
  assert.ok(out.includes('e&&p("ord_mgt_ls")'));
  assert.ok(out.includes('className:"hs-l1","data-testid":"stat-pending"'));
  assert.ok(out.includes('min-height: 32px;'));
  assert.ok(out.includes('folded:Ge&&new URLSearchParams'));
  assert.equal(out,patchHome(out));
  assert.throws(()=>patchHome(contract.replace('ord_mgt_ls','changed')));
  assert.throws(()=>patchHome(contract+contract));
});

test('Dispatcher’s Day teaches the actionable count, not its read-only fallback', () => {
  assert.deepEqual(validateTours([dispatcherDay]), []);
  const [overview, click, landing] = dispatcherDay.steps;
  assert.doesNotMatch(overview.prompts[0].text, /Unallocated/);
  assert.equal(click.advanceOn,'click');
  assert.equal(click.prompts[0].target,'css:a[data-testid="stat-pending"]');
  assert.match(click.prompts[0].text,/Unallocated Orders/);
  assert.match(click.prompts[0].textZh,/未分配訂單/);
  assert.equal(landing.route,'/run-management/order-management');
  assert.equal(landing.prompts[0].target,'tab-route-planning');
});

test('Home preserves only a supported explicit language when opening the waiting list',()=>{
  const source=patchHome(contract);
  const expr=source.split('className:"hs-link",to:')[1].split(',"data-testid"')[0];
  const dest=Function('location','return '+expr);
  const root='/run-management/order-management';
  for(const lang of ['en','zh-TW'])assert.equal(dest({search:'?tour=x&lang='+lang}),root+'?lang='+lang);
  assert.equal(dest({search:'?lang=other&view=list'}),root);
  assert.equal(dest({search:''}),root);
});
