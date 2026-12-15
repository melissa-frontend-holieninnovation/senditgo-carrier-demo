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
test('Save and review use the existing order and run, with no external exercise',()=>{
 const engine=file('../src/engine.js');
 assert(!engine.includes('practiceURL'));
 assert(file('../src/guard.js').includes('os-edit-save'));
 assert(file('../src/tours/on-road.js').includes('Taylor Reed'));
 const smoke=file('../tools/smoke.mjs');
 assert(smoke.includes('await checkEdits(browser,base,options)'));
 assert(file('../tools/lib/delay-delivery.mjs').includes('patchRosterConfirm(patchOM('));
});
import * as replay from '../tools/active-check.mjs';
test('Map acceptance requires the loaded native canvas, visible marker and matching run and stop',()=>{
 const good={gl:true,loaded:true,visible:true,run:'plan-48213',stop:'48213-s4',x:40,y:80,w:800,h:600};
 replay.assertMapPoint(good,'48213-s4');
 for(const bad of [{gl:false},{loaded:false},{visible:false},{run:'plan-48214'},{stop:'48213-s3'},{x:-1},{x:801},{y:602},{h:0},{x:NaN}])
   assert.throws(()=>replay.assertMapPoint({...good,...bad},'48213-s4'));
});
test('Map replay uses a real eligible insertion marker in both languages',()=>{
 const code=file('../tools/active-check.mjs');
 assert.match(code,/om-insertion-gap/);
 assert.match(code,/getContext\(['"]webgl2/);
 assert.match(code,/\['en',\s*'zh-TW'\]/);
 assert.doesNotMatch(code,/addInitScript|\.route\(|dispatchEvent|force:\s*true/);
});
