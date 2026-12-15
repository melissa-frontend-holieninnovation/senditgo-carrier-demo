import test from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, restore, route, available, render } from '../src/on-road-practice.js';

const play=(...steps)=>steps.reduce((s,k)=>apply(s,k), start());
const setup=['edit','correct','save','S0170061','S0170062','place'];
test('Active snapshot protects the first two stops and only saves a valid recipient correction',()=>{
  assert.equal(play('edit','save').step,1);
  assert.deepEqual(play('edit','correct','cancel'), start());
  assert.equal(play('edit','correct','save').recipient,'Taylor Reed');
  assert.equal(play('edit','correct','save','place').step,2);
  assert.equal(play(...setup,'after1','review','assign').step,3);
  assert.equal(play(...setup,'after2','back').step,2);
  assert.deepEqual(route(play(...setup,'after2')),route(start()));
});
for(const gap of [2,3,4])test('Review and reload preserve exact pickup and delivery positions after original stop '+gap,()=>{
  const draft=play(...setup,'after'+gap,'review');
  assert.equal(draft.step,4);
  assert.deepEqual(available(draft),['S0170061','S0170062']);
  const expected=route(start());
  expected.splice(gap,0,'pickup','S0170061','S0170062');
  assert.deepEqual(route(draft),expected);
  const done=apply(draft,'assign');
  assert.equal(done.step,5);
  assert.deepEqual(available(done),[]);
  assert.deepEqual(apply(done,'assign'),done);
  assert.deepEqual(apply(done,'back'),done);
  const loaded=restore(JSON.stringify(done));
  assert.deepEqual(loaded,done);
  assert.deepEqual(route(loaded),expected);
  assert.equal(loaded.ack,false);
  assert.equal(loaded.collected,false);
  for(const zh of [true,false]){
    for(const view of ['list','map']){
      const html=render(loaded,zh,view);
      assert.deepEqual([...html.matchAll(/data-stop="([^"]+)"/g)].map(m=>m[1]),expected);
      assert.match(html,/Taylor Reed/);
      assert.match(html,zh?/尚未確認取貨/:/Collection unconfirmed/);
      assert.doesNotMatch(html,/data-action="assign"/);
    }
  }
});
test('One order leaves its neighbour unallocated. Restoring a tampered receipt cannot duplicate an order or imply pickup',()=>{
  const done=play(...setup.slice(0,4),'place','after2','review','assign');
  assert.deepEqual(available(done),['S0170062']);
  for(const invalid of [{gap:1},{selected:['S0170061','S0170061']},{selected:[]},{collected:true},{ack:true},{recipient:'<script>'}]){
    assert.deepEqual(restore(JSON.stringify({...done,...invalid})),start());
  }
  assert.deepEqual(restore('invalid'),start());
});
