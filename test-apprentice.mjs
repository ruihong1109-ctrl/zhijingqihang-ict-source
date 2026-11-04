import test from 'node:test';
import assert from 'node:assert/strict';
import {STEPS,TASKS} from './dist/apprentice-data.js';
import {freshState,restoreState,advance,canAdvance,workspaceUnlocked,totals,runAssistant,fillCard,sendTask,colleagueReply,exportRecord} from './dist/apprentice-engine.js';
import {checkParts,checkLoop,calculateBudget} from './dist/apprentice-learning.js';
test('a novice cannot jump to the workspace before completing the first product',()=>{
 const s=freshState();assert.equal(workspaceUnlocked(s),false);
 s.index=STEPS.findIndex(t=>t.id==='need');assert.equal(advance(s),false);s.answers.need='plan';assert.equal(advance(s),true);
 s.unlocked=STEPS.findIndex(t=>t.id==='release');assert.equal(workspaceUnlocked(s),true);
});
test('missing constraints prompt a question and budget totals match the supplied input',()=>{
 assert.equal(runAssistant('帮我策划活动').ok,false);
 const r=runAssistant('策划活动，30人，预算850元，室内，3小时');assert.equal(r.ok,true);
 assert.ok(r.lines[0].includes('30人'));assert.ok(r.lines[0].includes('850元'));
 assert.ok(r.lines[2].includes('物料425元；茶点255元；机动170元'));
 assert.ok(r.lines.at(-1).includes('没有替你预约'));
});
test('unfamiliar text does not produce a fabricated announcement summary',()=>{
 assert.equal(runAssistant('帮我整理公告：社团活动报名结束').ok,false);
 const r=runAssistant(TASKS[2].prompt);assert.equal(r.ok,true);assert.ok(r.lines.at(-1).includes('公告未提供'));
});
test('baseline and bridge require their own product trial',()=>{
 const s=freshState();s.prototype.draft=TASKS[0].prompt;sendTask(s,'prototype','prototype');assert.equal(canAdvance(s,'prototype'),true);assert.equal(canAdvance(s,'bridge'),false);
 s.prototype.draft=TASKS[1].prompt;sendTask(s,'prototype','bridge');assert.equal(canAdvance(s,'bridge'),true);
});
test('task panel does not send or silently overwrite a user draft',()=>{
 const s=freshState();s.panel.draft='我想保留的预算';assert.deepEqual(fillCard(s,'panel','activity'),{ok:false,needsConfirm:true});assert.equal(s.panel.draft,'我想保留的预算');
 fillCard(s,'panel','activity',{confirm:true});assert.equal(s.panel.sent,0);assert.equal(canAdvance(s,'panel'),false);
 sendTask(s,'panel','panel');assert.equal(canAdvance(s,'panel'),true);
});
test('audit blocks release until the actual defect was reported, fixed and retested',()=>{
 const s=freshState();fillCard(s,'audit','summary');assert.equal(s.audit.actual,'study');assert.equal(canAdvance(s,'audit'),false);
 s.audit.reported=true;s.audit.fixed=true;assert.equal(canAdvance(s,'audit'),false);
 s.audit.draft='';fillCard(s,'audit','summary');assert.equal(s.audit.actual,'summary');assert.equal(s.audit.draft,TASKS[2].prompt);assert.equal(canAdvance(s,'audit'),true);
});
test('cohort totals and metric denominator are consistent',()=>{assert.deepEqual(totals(),{queries:150,tasks:48,rate:.32});});
test('discussion requires both colleagues and carries the learner brief',()=>{
 const s=freshState();s.answers.brief='帮助新同学做校园活动方案';assert.equal(colleagueReply(s,'review','design','好'),null);
 const answer=colleagueReply(s,'review','design','我需要继续讨论');assert.ok(answer.reply.includes(s.answers.brief));assert.equal(canAdvance(s,'review'),false);
 colleagueReply(s,'review','eng','缺少预算先补问');assert.equal(canAdvance(s,'review'),false);
 colleagueReply(s,'review','design','流程、分工和预算分开排列');assert.equal(canAdvance(s,'review'),false);
 colleagueReply(s,'review','eng','预约和付款由用户确认');assert.equal(canAdvance(s,'review'),true);
});
test('resume clamps future navigation and exported evidence distinguishes teaching data',()=>{
 const s=restoreState({...freshState(),index:99,unlocked:3,labels:['一','二','三']});assert.equal(s.index,3);assert.equal(workspaceUnlocked(s),false);
 assert.ok(exportRecord(s).source.includes('不作为真实实习'));
});
test('knowledge gates reject unchecked or wrong answers and permit an explained retry',()=>{
 const s=freshState();assert.equal(canAdvance(s,'ai-basics'),false);s.answers['ai-basics']='trust';assert.equal(canAdvance(s,'ai-basics'),false);s.answers['ai-basics']='verify';assert.equal(canAdvance(s,'ai-basics'),true);
 s.learning.parts={decision:'model',information:'tools',action:'context'};checkParts(s.learning);assert.equal(canAdvance(s,'agent-parts'),false);
 s.learning.parts={decision:'model',information:'context',action:'tools'};checkParts(s.learning);assert.equal(canAdvance(s,'agent-parts'),true);
 s.learning.parts.information='tools';assert.equal(canAdvance(s,'agent-parts'),false,'previous check cannot approve changed answers');
 assert.equal(s.learning.attempts.length,2);
});
test('execution order must use the result before deciding and stale success is invalidated',()=>{
 const s=freshState();s.learning.loop=['read','call','decide','observe'];checkLoop(s.learning);assert.equal(canAdvance(s,'agent-loop'),false);
 s.learning.loop=['read','call','observe','decide'];checkLoop(s.learning);assert.equal(canAdvance(s,'agent-loop'),true);
 s.learning.loop=['call'];assert.equal(canAdvance(s,'agent-loop'),false);
});
test('budget tool produces real feedback; blank, negative or non-finite inputs cannot pass',()=>{
 assert.deepEqual(calculateBudget({material:240,snack:270,reserve:150}),{ok:true,limit:600,total:660,remaining:-60,withinBudget:false,items:{material:240,snack:270,reserve:150}});
 assert.equal(calculateBudget({material:'',snack:270,reserve:0}).ok,false);
 assert.equal(calculateBudget({material:-1,snack:270,reserve:90}).ok,false);
 assert.equal(calculateBudget({material:NaN,snack:270,reserve:90}).ok,false);
 const s=freshState();s.learning.attempts.push({exercise:'budget',passed:false});s.learning.lab={material:240,snack:270,reserve:90};s.learning.labResult=calculateBudget(s.learning.lab);assert.equal(canAdvance(s,'agent-lab'),true);
 s.learning.labResult=null;assert.equal(canAdvance(s,'agent-lab'),false,'changed amounts need a new tool run');
});
test('adding a framework is not enough to bypass product acceptance standards',()=>{
 const s=freshState();s.answers['agent-framework']='done';assert.equal(canAdvance(s,'agent-framework'),false);s.answers['agent-framework']='criteria';assert.equal(canAdvance(s,'agent-framework'),true);
});
