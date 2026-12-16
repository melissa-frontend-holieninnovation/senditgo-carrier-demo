import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {patchProof} from '../tools/lib/proof-media.mjs';

test('Order Detail exposes actual signature and each available photo, never inferred proof', {skip:!process.env.CARRIER_BUNDLE},()=>{
  const input=readFileSync(process.env.CARRIER_BUNDLE,'utf8');
  const out=patchProof(input);
  assert.equal(patchProof(out),out);
  for (const marker of ['os-proof-signature','os-proof-photos','e.missing?','e.signatureUrl&&','v.length>0&&','e.photoCount>v.length','e.videoUrl&&','e.sourceStopId!==n.id','onEnlarge:a','簽名','配送照片','沒有簽收證明']) assert(out.includes(marker),marker);
  assert.throws(()=>patchProof(input.replace('function dY(', 'function changed(')),/proof/i);
});

test('the guide and slide 12 must demonstrate the same delivered order',async()=>{
  const {tours}=await import('../src/tours/index.js');
  const proof=tours.find(t=>t.id==='order-status').steps[14];
  const order=proof.route.split('/').at(-1);
  assert.equal(proof.prompts[0].target,'os-pod');
  assert.equal(order,'S0170017');
  for (const [file,needle] of [
    ['check-deck.py',"12: '"+order+" order-status step 15 '"],
    ['edit-check.mjs',"await evidence('"+order+"')"],
    ['practice.mjs',"const order = '"+order+"'"]
  ]) assert.ok(readFileSync(new URL('../tools/'+file,import.meta.url),'utf8').includes(needle),file);
});
