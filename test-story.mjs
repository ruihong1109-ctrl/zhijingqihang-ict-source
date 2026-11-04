import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,canRelease,recordCheck} from './dist/engine.js';
import {prepareScene} from './dist/presentation.js';
import {shouldShowIntro,nextAction} from './dist/story.js';

test('opening is for an untouched project; replay never overwrites returning work',()=>{
 const s=freshState();assert.equal(shouldShowIntro(s),true);
 s.introSeen=true;assert.equal(shouldShowIntro(s),false);
 s.introSeen=false;s.read=['feedback'];assert.equal(shouldShowIntro(s),false);
 assert.equal(shouldShowIntro(prepareScene('meeting')),false);
});
test('a newcomer has an executable next step from evidence to writing',()=>{
 const s=freshState();assert.equal(nextAction(s).target,'feedback');
 s.read=['feedback'];assert.equal(nextAction(s).target,'old');
 s.read.push('old');assert.equal(nextAction(s).target,'#insight');
 s.insight='客户约时间时无法看清空闲日期';assert.equal(nextAction(s).action,'to-definition');
 s.stage=1;s.brief.problem=s.insight;assert.equal(nextAction(s).target,'[data-field="goal"]');
});
test('meeting guidance points at the pending colleague question and then decisions',()=>{
 const s=prepareScene('meeting');assert.equal(nextAction(s).target,'#meeting-input');
 s.meeting.push({role:'user',text:'方案说明'},{role:'boss',text:'你会怎样验证？'});
 assert.match(nextAction(s).body,/你会怎样验证/);
 s.meeting.push({role:'user',text:'回答验证方案'});assert.equal(nextAction(s).target,'#meeting-notes');
 s.notes='本期明确范围并保留修复时间';assert.equal(nextAction(s).action,'to-development');
});
test('inspection has to recover a failed load before treating dates as checked',()=>{
 const s=prepareScene('audit');assert.equal(nextAction(s,{loadFailed:true}).action,'restore-data');
 assert.equal(nextAction(s).day,15);recordCheck(s,15);assert.equal(nextAction(s).day,19);
});
test('a fixed date defect must be inspected again at the affected date before release',()=>{
 const s=prepareScene('audit');recordCheck(s,15);recordCheck(s,19);
 s.issues=[{id:'i1',bugId:'jump',fixed:true,cost:.25}];
 assert.equal(canRelease(s),false);assert.equal(nextAction(s).day,15);
 recordCheck(s,19);assert.equal(canRelease(s),false);
 recordCheck(s,15);assert.equal(canRelease(s),true);
 assert.equal(nextAction(s).action,'release-dialog');
});
test('rechecks cover cross-day and canceled events; invalid dates add no evidence',()=>{
 const s=prepareScene('audit');s.issues=[{bugId:'span',fixed:true},{bugId:'cancel',fixed:true}];
 recordCheck(s,NaN);recordCheck(s,32);assert.equal(s.checks.length,0);
 recordCheck(s,18);assert.deepEqual(s.verifiedBugIds,[]);
 recordCheck(s,19);recordCheck(s,20);assert.deepEqual(s.verifiedBugIds,['span','cancel']);
 assert.equal(canRelease(s),true);
});
