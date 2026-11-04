import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,restoreState,startDevelopment,nextDevelopmentQuestion,canFinishDevelopment,canRelease,roleReply} from './dist/engine.js';
import {chapterBeats,nextAction,chapters} from './dist/story.js';
import {prepareScene} from './dist/presentation.js';
import {projectContext,buildMessages} from './prompts.mjs';
test('old audit and result progress migrate once without inventing user participation',()=>{
 for(const oldStage of [3,4]){const old={...freshState(),version:3,stage:oldStage,unlocked:oldStage,seenChapters:[1,2,3],insight:'保留我的判断',issues:[{id:'own',description:'我的发现'}]};
 const s=restoreState(old);assert.equal(s.stage,oldStage+1);assert.equal(s.unlocked,oldStage+1);assert.equal(s.insight,old.insight);assert.deepEqual(s.issues,old.issues);assert.equal(s.developmentDone,true);assert.equal(s.development.length,0);assert.equal(s.developmentOrigin,'previous-version');assert.deepEqual(s.seenChapters,[1,2,4]);assert.deepEqual(restoreState(s),s);}
 const s=restoreState({...freshState(),version:3,stage:2,unlocked:2});assert.equal(s.stage,2);assert.equal(s.developmentDone,false);
});
test('development initiates a scoped discussion and requires actual responses and agreement',()=>{
 const s=prepareScene('development');assert.equal(s.stage,3);assert.equal(s.meetingDone,true);assert.equal(s.developmentDone,false);assert.equal(canFinishDevelopment(s),false);
 startDevelopment(s);const n=s.development.length;startDevelopment(s);assert.equal(s.development.length,n);assert.equal(s.development[0].role,'eng');assert.equal(s.development.filter(m=>m.role==='user').length,0);
 assert.match(s.development[0].text,/加载失败/);s.developmentQuestions.push('loading');assert.match(nextDevelopmentQuestion(s).text,/两天/);
 s.development.push({role:'user',text:'失败单独提示；空闲显示没有安排'},{role:'user',text:'两天都标记占用，点开显示同一活动'});assert.equal(canFinishDevelopment(s),false);s.developmentNotes='沿用需求范围，跨天两天标记，取消后过滤';assert.equal(canFinishDevelopment(s),true);
});
test('new development gate guides users before inspection; prepared scenes never fake their actions',()=>{
 const s=prepareScene('development');startDevelopment(s);assert.equal(nextAction(s).target,'#development-input');
 s.development.push({role:'user',text:'回答一'},{role:'user',text:'回答二'});assert.equal(nextAction(s).target,'#development-notes');s.developmentNotes='已确认本期边界与验收行为';assert.equal(nextAction(s).action,'to-audit');
 const a=prepareScene('audit');assert.equal(a.stage,4);assert.equal(a.developmentDone,true);assert.equal(a.development.filter(x=>x.role==='user').length,0);a.checks=[15,19];a.issues=[{fixed:false}];assert.equal(canRelease(a),true);a.developmentDone=false;assert.equal(canRelease(a),false);
});
test('all six chapters contain manually advancing narrative and a specific destination',()=>{
 assert.equal(chapters.length,6);const s=freshState();for(let i=1;i<6;i++){const beats=chapterBeats(s,i);assert.ok(beats.length>=2);assert.ok(beats.every(b=>b.text&&b.scene&&b.title));assert.ok(beats.at(-1).finishLabel);}
});
test('implementation context is bounded shared data; private chat stays private and cannot change scope',()=>{
 const ctx=projectContext('eng',{channel:'development',stage:'研发同步',developmentDecisions:'跨天两日展示',publicTranscript:[{speaker:'产品经理',text:'同意保留日期定位'}],chats:{boss:'PRIVATE_SECRET'}});assert.equal(ctx.channel,'development');assert.equal(ctx.stage,'研发同步');assert.equal(ctx.developmentDecisions,'跨天两日展示');
 const m=buildMessages({role:'eng',message:'确认实现',history:[{role:'assistant',content:'OTHER_ROLE_SECRET'}],context:ctx});assert.equal(m.length,3);assert.ok(!JSON.stringify(m).includes('OTHER_ROLE_SECRET'));assert.ok(!JSON.stringify(m).includes('PRIVATE_SECRET'));assert.match(m[0].content,/研发同步/);
});

test('implementation discussion confirms expected behavior without pretending to diagnose a delivered build',()=>{const s=prepareScene('development');assert.ok(!/新版标记却没过滤/.test(roleReply('eng','取消20日沟通后不再占用',s)));assert.ok(!/修复预算/.test(roleReply('eng','点击15日应该对应15日',s)));});
