import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../public/model.mjs';
test('same coordinates and revision produce identical worlds',()=>assert.deepEqual(generate('titan-42',3),generate('titan-42',3)));
test('evolution changes world attributes while preserving coordinates',()=>{const a=generate('titan-42'),b=generate('titan-42',1);assert.equal(a.seed,b.seed);assert.equal(b.revision,1);assert.notDeepEqual([a.temperature,a.water,a.gravity],[b.temperature,b.water,b.gravity]);});
test('planet attributes stay within model bounds',()=>{for(let i=0;i<1000;i++){const w=generate('world-'+i);assert.ok(w.habitability>=0&&w.habitability<=100);assert.ok(w.temperature>=180&&w.temperature<=360);assert.ok(w.water>=0&&w.water<=100);assert.ok(w.gravity>=0.3&&w.gravity<=2.5);}});
