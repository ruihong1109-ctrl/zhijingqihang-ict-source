import test from 'node:test';
import assert from 'node:assert/strict';
import {createState, reduce, readiness, buildDocuments} from './dist/episode-engine.js';
import {PHASES, ENTRIES} from './dist/episode-data.js';
import {readEpisodes,saveEpisode,EPISODE_KEY} from './dist/episode-store.js';
const complete='帮我整理活动安排：周五18:00在学生活动中心举行迎新交流，场地已确认，小宇负责签到。';
const missing='帮我整理周五的社团活动安排，场地还没确认。';
function apply(s,type,args={}){const result=reduce(s,{type,...args});assert.equal(result.ok,true,`${type}: ${result.message}`);return result.state;}
function value(s,type,value){return apply(s,type,{value});}
function advance(s,id){assert.equal(readiness(s).ok,true,readiness(s).reason);s=apply(s,'advance');assert.equal(PHASES[s.phase].id,id);return s;}
function through(phase=8,mode='cards'){
 let s=apply(createState('若宁'),'start');
 s=apply(s,'overview-test',{text:ENTRIES[1].prompt}); if(phase===0)return s;
 s=advance(s,'investigation');
 for(const id of ['blank','search']){s=value(s,'replay',id);s=apply(s,'replay-step');s=apply(s,'replay-step');s=apply(s,'replay-end');}
 s=value(s,'hypothesis','discovery');if(phase===1)return s;
 s=advance(s,'interview');s=value(s,'probe','goal');s=value(s,'person','xiaoyu');s=value(s,'probe','failure');s=value(s,'focus',mode==='cards'?'discovery':'input');if(phase===2)return s;
 s=advance(s,'experiment');s=value(s,'variant',mode);s=apply(s,'experiment-run');s=value(s,'entry-try','1');s=value(s,'choose-variant',mode);if(phase===3)return s;
 s=advance(s,'review');s=apply(s,'pitch',{text:'新用户不清楚产品支持哪些任务。首页展示三类任务入口和可修改的材料示例，验收入口绑定与草稿保留。'});s=value(s,'scope',mode==='cards'?'core':'extended');if(phase===4)return s;
 s=advance(s,'development');s=value(s,'protection',mode==='cards'?'confirm':'newdraft');s=apply(s,'draft-edit',{text:'需要保留的原始课程公告'});s=value(s,'draft-switch','notice');if(mode==='cards')s=value(s,'draft-confirm','cancel');s=value(s,'sorting',mode==='cards'?'cut':'delay');if(phase===5)return s;
 s=advance(s,'lab');s=value(s,'policy',mode==='cards'?'draft':'ask');s=apply(s,'test',{text:missing});s=apply(s,'test',{text:complete});if(phase===6)return s;
 s=advance(s,'audit');s=value(s,'audit-click','notice');s=value(s,'report','binding');s=value(s,'report','overwrite');s=apply(s,'request-fix');s=apply(s,'audit-edit',{text:'需要保留的原始课程公告'});s=value(s,'audit-click','notice');if(mode==='cards')s=value(s,'audit-confirm','cancel');if(phase===7)return s;
 return advance(s,'release');
}
test('product familiarization precedes research and has no notification-operator actions',()=>{
 let s=apply(createState(''), 'start');assert.equal(s.schema,11);assert.equal(PHASES[s.phase].id,'overview');assert.equal(reduce(s,{type:'hold'}).ok,false);assert.equal(readiness(s).ok,false);
 assert.equal(reduce(s,{type:'overview-test',text:''}).ok,false);s=apply(s,'overview-test',{text:'天气好吗'});assert.equal(readiness(s).ok,false);s=apply(s,'overview-test',{text:ENTRIES[1].prompt});assert.equal(readiness(s).ok,true);assert.equal(s.lab.runs.length,0);assert.ok(s.overview.output.lines.length>=3);
});
test('stages follow a single existing-product iteration, not a generation feature launch',()=>{assert.deepEqual(PHASES.map(p=>p.id),['overview','investigation','interview','experiment','review','development','lab','audit','release']);});
test('research cannot be completed by skipping replay evidence',()=>{let s=advance(through(0),'investigation');s=value(s,'replay','blank');assert.equal(reduce(s,{type:'replay-end'}).ok,false);s=value(s,'hypothesis','quality');assert.equal(readiness(s).ok,false);});
test('interview needs multiple actual facts and keeps target users stable',()=>{let s=advance(through(1),'interview');s=value(s,'probe','failure');s=value(s,'focus','input');assert.equal(readiness(s).ok,false);s=value(s,'probe','goal');assert.equal(readiness(s).ok,true);assert.equal(reduce(s,{type:'focus',value:'organizer'}).ok,false);});
test('entry changes invalidate previous matching results',()=>{let s=through(3);s=apply(s,'labels',{label0:'任务一',label1:'任务二',label2:'任务三'});assert.equal(readiness(s).ok,false);s=apply(s,'experiment-run');assert.equal(s.experiment.output.successes,0);assert.doesNotMatch(s.experiment.output.summary,/位.*用户.*找到/);});
test('scope selection requires a submitted requirement summary',()=>{let s=advance(through(3),'review');s=value(s,'scope','core');assert.equal(readiness(s).ok,false);assert.equal(reduce(s,{type:'pitch',text:'做入口'}).ok,false);s=apply(s,'pitch',{text:'为首次使用的学生提供任务入口和材料示例，验收入口对应关系并保护输入原稿。'});assert.equal(readiness(s).ok,true);});
test('changing a model configuration requires new complete and incomplete-input evaluations',()=>{let s=through(6);s=value(s,'policy','ask');assert.equal(readiness(s).ok,false);s=apply(s,'test',{text:missing});assert.equal(readiness(s).ok,false);s=apply(s,'test',{text:complete});assert.equal(readiness(s).ok,true);});
test('a fixed candidate still needs reproduction-path verification',()=>{let s=advance(through(6),'audit');s=value(s,'audit-click','notice');s=value(s,'report','binding');s=value(s,'report','overwrite');s=apply(s,'request-fix');assert.equal(readiness(s).ok,false);assert.equal(s.audit.retested.length,0);});
test('both product directions and both draft protections reach a consistent release record',()=>{for(const mode of ['cards','examples']){let s=through(8,mode);s=value(s,'release','pilot');assert.equal(s.finished,true);assert.equal(s.release.details.days,mode==='cards'?3:6);const docs=buildDocuments(s).map(d=>d.body).join('\n');assert.match(docs,/120/);assert.match(docs,/首次|新用户/);assert.doesNotMatch(docs,/暂停待发|生成与人工确认3天|自动归类|参与者个人行动清单|组织者通知草稿/);}});
test('v11 storage preserves v10 bytes and refuses to overwrite malformed new records',()=>{const map=new Map([['first-shift-episode-v10','legacy bytes']]);const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};assert.equal(saveEpisode({state:through(0)},storage).ok,true);assert.equal(map.get('first-shift-episode-v10'),'legacy bytes');assert.equal(readEpisodes(storage).schema,11);map.set(EPISODE_KEY,'bad json');assert.equal(saveEpisode({state:through(0)},storage).ok,false);assert.equal(map.get(EPISODE_KEY),'bad json');});
test('editable product results preserve original output evidence and reset on a new run',()=>{let s=through(0);const original=s.overview.output.text;s=apply(s,'overview-edit',{text:'我的编辑结果：报名截止时间待确认，联系社团负责人。'});assert.equal(s.overview.output.text,original);assert.match(buildDocuments(s)[0].body,/我的编辑结果/);s=apply(s,'overview-test',{text:ENTRIES[0].prompt});assert.equal(s.overview.draft,s.overview.output.text);assert.doesNotMatch(s.overview.draft,/我的编辑结果/);});
