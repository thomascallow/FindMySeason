import assert from 'node:assert/strict';
import {rgbToLab,aggregate,classify} from './engine.js';
import {SEASONS} from './palettes.js';
assert.equal(SEASONS.length,12);assert.equal(SEASONS.flatMap(s=>s.colors).length,288);
assert.equal(new Set(SEASONS.map(s=>s.id)).size,12);
assert.ok(Math.abs(rgbToLab([255,255,255])[0]-100)<.001);
assert.deepEqual(aggregate([[1,2,3],[3,4,5],[2,3,4]]),[2,3,4]);
for(const skin of [[70,10,35],[70,20,4],[55,5,18],[70,12,2]]){const r=classify(skin);assert.equal(r.scores.length,12);assert.ok(r.scores.every(s=>Number.isFinite(s.fit)&&s.fit>=0&&s.fit<=100));assert.ok(r.scores.every((s,i)=>i===0||s.fit<=r.scores[i-1].fit));}
const fit=r=>r.scores.find(s=>s.id==='true-summer').fit;
assert.ok(fit(classify([60,12,18],null,['True Summer']))>fit(classify([60,12,18])));
console.log('Passed synthetic engine checks; no accuracy validation.');
