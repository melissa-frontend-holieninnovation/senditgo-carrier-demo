import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assertPlacement} from '../tools/active-check.mjs';
const file=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('Native placement protects the exact ordered prefix and both sides of the selected gap',()=>{
 const good=['depot','s1','s2','s3','n1','n2','s4','s5'];
 const check=list=>assertPlacement(list,['s1','s2','s3'],['s3','s4'],['n1','n2']);
 check(good);
 for(const wrong of [['s1','s5','s2','s3','n1','n2','s4'],['s1','s2','s3','s4','n1','n2'],[...good,'n1'],['s1','s2','s3','n1','s4']])assert.throws(()=>check(wrong));
});
test('Native preview links to the earlier isolated exercise in the current language',()=>{
 const engine=file('../src/engine.js');
 assert(engine.includes("new URL('on-road-practice.html', import.meta.url)"));
 assert(engine.includes("practiceURL.searchParams.set('lang',state.locale)"));
 const smoke=file('../tools/smoke.mjs');
 assert(smoke.includes('await checkOnRoad(browser,base,options)'));
 assert(smoke.includes('await checkEdits(browser,base,options)'));
 assert(file('../tools/lib/delay-delivery.mjs').includes('patchRosterConfirm(patchOM('));
});
