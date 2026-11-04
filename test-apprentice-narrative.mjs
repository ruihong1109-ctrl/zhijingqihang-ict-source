import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,restoreState,colleagueReply,exportRecord} from './dist/apprentice-engine.js';
import {validateName,updateProfile,hasProfile,sceneFor,finishScene,stepScene,storyLine} from './dist/apprentice-narrative.js';
import {STEPS} from './dist/apprentice-data.js';

test('registration accepts a normalised nickname and rejects empty, overly long or markup names',()=>{
 assert.equal(validateName('  阿宁  ').name,'阿宁');
 for(const name of ['   ','甲'.repeat(17),'<img src=x>','名字\u0000'])assert.equal(validateName(name).ok,false);
 const s=freshState();assert.equal(hasProfile(s),false);
 assert.equal(updateProfile(s,{name:'阿宁',avatar:'compass'}).ok,true);assert.equal(hasProfile(s),true);
 assert.equal(updateProfile(s,{name:'',avatar:'leaf'}).ok,false);assert.equal(s.profile.name,'阿宁');
});
test('legacy progress survives profile registration; invalid saved identities cannot render as registered',()=>{
 const old={...freshState(),index:12,unlocked:12,answers:{brief:'我写过的需求'}};delete old.profile;delete old.story;
 const s=restoreState(old);assert.equal(s.index,12);assert.equal(s.answers.brief,old.answers.brief);assert.equal(hasProfile(s),false);
 updateProfile(s,{name:'阿宁',avatar:'leaf'});assert.equal(restoreState(s).profile.name,'阿宁');assert.equal(restoreState(s).index,12);
 assert.equal(hasProfile(restoreState({...s,profile:{name:'<script>',registered:true}})),false);
});
test('scene state persists mid dialogue and skipping an intro leaves work answers untouched',()=>{
 const s=freshState();updateProfile(s,{name:'阿宁',avatar:'leaf'});
 stepScene(s,'welcome');assert.equal(restoreState(s).story.cursor.welcome,1);
 s.index=STEPS.findIndex(t=>t.id==='review');s.unlocked=s.index;
 assert.equal(sceneFor(s).id,'review');finishScene(s,'review');assert.equal(sceneFor(s),null);
 assert.deepEqual(s.answers,{});assert.equal(s.index,STEPS.findIndex(t=>t.id==='review'));
 assert.equal(s.chats.review.design.length,0);
});
test('opening cannot advance work until its closing scene action; finishing and replaying do not erase progress',()=>{
 const s=freshState();updateProfile(s,{name:'阿宁',avatar:'leaf'});
 const start=s.index;stepScene(s,'welcome');assert.equal(s.index,start);
 finishScene(s,'welcome');assert.equal(STEPS[s.index].id,'role');
 const cursor=s.index;finishScene(s,'welcome',{replay:true});assert.equal(s.index,cursor);
});
test('saved scene positions are bounded even when the stored input is malformed',()=>{
 const s=restoreState({...freshState(),story:{seen:['welcome','unknown'],cursor:{welcome:999,review:-2}}});
 assert.ok(s.story.cursor.welcome<20);assert.equal(s.story.cursor.review,0);assert.deepEqual(s.story.seen,['welcome']);
});
test('the chosen name appears in dialogue and exported work records',()=>{
 const s=freshState();updateProfile(s,{name:'阿宁',avatar:'compass'});
 assert.ok(storyLine(s,'welcome',1).text.includes('阿宁'));
 assert.ok(colleagueReply(s,'review','design','把流程和预算分开').reply.startsWith('阿宁，'));
 assert.deepEqual(exportRecord(s).participant,{name:'阿宁',avatar:'compass'});
});
