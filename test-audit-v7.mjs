import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,recordCheck,canRelease} from './dist/engine.js';
function fixedProject(){const s=freshState();s.meetingDone=s.developmentDone=true;s.checks=[19];s.issues=[{id:'test',bugId:'jump',fixed:true}];return s;}
test('unavailable data cannot create inspection or verification evidence',()=>{const s=fixedProject();assert.equal(recordCheck(s,15,{dataAvailable:false}),false);assert.deepEqual(s.checks,[19]);assert.deepEqual(s.verifiedBugIds,[]);assert.equal(canRelease(s),false);});
test('recovered data permits actual verification and release, failed data blocks release',()=>{const s=fixedProject();assert.equal(recordCheck(s,15,{dataAvailable:true}),true);assert.deepEqual(s.verifiedBugIds,['jump']);assert.equal(canRelease(s),true);assert.equal(canRelease(s,{dataAvailable:false}),false);});
test('invalid dates do not generate inspection evidence',()=>{const s=freshState();for(const d of [0,32,NaN,15.5,'15'])assert.equal(recordCheck(s,d),false);assert.deepEqual(s.checks,[]);});
