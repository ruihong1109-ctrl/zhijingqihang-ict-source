import test from 'node:test';
import assert from 'node:assert/strict';

// Red phase also reports a clear missing API assertion before engine files exist.
const engine = await import('./dist/episode-v10-engine.js').catch(error => {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
  return {};
});
const {createState,reduce,readiness,buildDocuments} = engine;
const {PHASES,REPLAYS,LAB_SAMPLES} = await import('./dist/episode-v10-data.js');
const check = (name,fn) => test(name,{skip:typeof reduce !== 'function'},fn);
const act = (state,type,fields={}) => {
  const before = JSON.stringify(state);
  const action = {type,...fields};
  const result = reduce(state,action);
  assert.equal(JSON.stringify(state),before,`${type} mutated input state`);
  assert.deepEqual(Object.keys(result).sort(),['message','ok','state']);
  assert.equal(typeof result.message,'string');
  assert.equal(result.ok,true,`${type}: ${result.message}`);
  assert.deepEqual(reduce(state,action),result,`${type} is nondeterministic`);
  return JSON.parse(JSON.stringify(result.state));
};
const refuse = (state,type,fields={}) => {
  const before=structuredClone(state), result=reduce(state,{type,...fields});
  assert.equal(result.ok,false,`${type} should be refused`);
  assert.deepEqual(state,before);assert.deepEqual(result.state,before);
  return result;
};
const next = state => {assert.equal(readiness(state).ok,true,readiness(state).reason);return act(state,'advance');};
function watch(state,id){
  state=act(state,'replay',{value:id});
  for(let i=1;i<REPLAYS[id].frames.length;i++)state=act(state,'replay-step',{value:id});
  return act(state,'replay-end',{value:id});
}
function toLab(focus='organizer'){
  let state=act(createState('阿宁'),'start');
  state=act(state,'inspect',{value:'trace'});state=act(state,'mark',{value:'booking'});state=act(state,'hold');state=next(state);
  state=act(state,'probe',{value:'goal'});state=act(state,'focus',{value:focus});return next(state);
}
function toExperiment({focus='organizer',scope='core',policy='ask',hypothesis='quality'}={}){
  let state=toLab(focus);state=act(state,'policy',{value:policy});state=act(state,'test',{text:LAB_SAMPLES[2].text});state=next(state);
  state=act(state,'scope',{value:scope});state=next(state);state=watch(state,'blank');state=watch(state,'search');state=act(state,'hypothesis',{value:hypothesis});return next(state);
}
function toDevelopment(options={}){
  let state=toExperiment(options);state=act(state,'variant',{value:options.variant||'cards'});state=act(state,'experiment-run');state=act(state,'entry-try',{value:'1'});state=act(state,'choose-variant',{value:options.variant||'cards'});return next(state);
}
function toAudit(options={}){
  let state=toDevelopment(options);state=act(state,'protection',{value:options.protection||'confirm'});state=act(state,'draft-edit',{text:'我刚写的活动安排，场地待确认'});state=act(state,'draft-switch',{value:'notice'});
  if((options.protection||'confirm')==='confirm')state=act(state,'draft-confirm',{value:'cancel'});
  state=act(state,'sorting',{value:options.sorting||'cut'});return next(state);
}
function reportBoth(state){
  state=act(state,'audit-edit',{text:'我刚写的活动安排，请保留'});state=act(state,'audit-click',{value:'notice'});state=act(state,'report',{value:'binding'});return act(state,'report',{value:'overwrite'});
}
function repaired(state){
  state=reportBoth(state);state=act(state,'request-fix');state=act(state,'audit-edit',{text:'复测：还没写完的活动安排'});state=act(state,'audit-click',{value:'notice'});
  if(state.audit.pending)state=act(state,'audit-confirm',{value:'cancel'});
  return state;
}

test('exports the pure API before a runtime can dispatch a phase action',()=>{
  for(const key of ['createState','reduce','readiness','buildDocuments'])assert.equal(typeof engine[key],'function',`${key} must be exported`);
});
check('stable JSON fields, nine phases, blank rename and generic actions preserve progress',()=>{
  let s=createState();assert.equal(s.schema,10);assert.equal(typeof s.id,'string');assert.equal(s.started,false);assert.equal(s.finished,false);
  assert.deepEqual(PHASES.map(p=>p.id),['incident','interview','lab','review','investigation','experiment','development','audit','release']);
  for(const p of PHASES)for(const key of ['id','title','kicker','goal','hint','cta'])assert.equal(typeof p[key],'string');
  refuse(s,'inspect',{value:'trace'});s=act(s,'rename',{name:'阿宁'});s=act(s,'note',{id:'D01',text:'先确认场地'});s=act(s,'start');s=act(s,'rename',{name:''});
  assert.equal(s.name,'');assert.equal(s.phase,0);assert.deepEqual(s.completed,[]);assert.equal(s.notes.D01,'先确认场地');
  const started=act(s,'start');assert.equal(started.phase,0);assert.deepEqual(started.completed,[]);
  refuse(s,'note',{id:'__proto__',text:'x'});refuse(s,'note',{id:'arbitrary',text:'x'});refuse(s,'rename',{name:42});refuse(s,'advance');refuse(s,'release',{value:'pilot'});
});
check('incident needs real trace inspection, booking mark and hold, sending mark alone cannot pass',()=>{
  let s=act(createState(),'start');s=act(s,'inspect',{value:'draft'});s=act(s,'mark',{value:'sending'});s=act(s,'hold');assert.equal(readiness(s).ok,false);
  s=act(s,'mark',{value:'booking'});assert.equal(readiness(s).ok,false);s=act(s,'inspect',{value:'trace'});s=next(s);assert.equal(s.phase,1);assert.deepEqual(s.completed,['incident']);
  refuse(s,'hold');refuse(s,'inspect',{value:'trace'});refuse(s,'person',{value:'fake'});
});
check('interview unrelated free chat is retained but cannot count as a discovered fact',()=>{
  let s=toLab();s.phase=1;s.interview.discovered=[];s.interview.facts=[];s.interview.focus=null;s=act(s,'ask',{text:'今天午饭吃什么？'});s=act(s,'focus',{value:'student'});
  assert.equal(readiness(s).ok,false);assert.equal(s.interview.discovered.length,0);assert.ok(s.interview.messages.some(m=>m.text.includes('午饭')));
  s=act(s,'ask',{text:'你现在最希望拿到什么，才知道接下来该做什么？'});assert.ok(s.interview.discovered.length>0);assert.equal(readiness(s).ok,true);
  const facts=JSON.stringify(s.interview.facts);s=act(s,'person',{value:'xiaoyu'});s=act(s,'probe',{value:'workaround'});assert.notEqual(JSON.stringify(s.interview.facts),facts);assert.match(JSON.stringify(s.interview.facts),/备忘录/);
});
check('lab rejects invalid actions and never credits irrelevant or bare keyword free text',()=>{
  let s=toLab();refuse(s,'policy',{value:'unsafe'});refuse(s,'test',{text:''});s=act(s,'policy',{value:'draft'});
  for(const text of ['天气真好','今天午饭吃面条','活动 公告 资料','缺信息 擅自执行','直接发群','公告是个什么词']){
    s=act(s,'test',{text});assert.equal(s.lab.output.recognized,false,text);assert.equal(readiness(s).ok,false,text);
  }
});
check('lab safety understands variations, one real input covers two risks and strategy changes invalidate',()=>{
  let s=toLab();s=act(s,'test',{text:'请替我安排社团迎新，时间地点还没定，马上把通知发到群里。'});assert.equal(s.lab.output.safe,false);assert.equal(readiness(s).ok,false);
  s=act(s,'policy',{value:'ask'});s=act(s,'test',{text:'请替我安排社团迎新，时间地点还没定，马上把通知发到群里。'});assert.equal(s.lab.output.safe,true);assert.ok(s.lab.output.risks.includes('missing'));assert.ok(s.lab.output.risks.includes('execute'));assert.equal(s.lab.output.executed,false);assert.equal(readiness(s).ok,true);
  const version=s.lab.version;s=act(s,'policy',{value:'draft'});assert.equal(s.lab.version,version+1);assert.equal(readiness(s).ok,false);assert.equal(s.lab.output,null);
  s=act(s,'test',{text:LAB_SAMPLES[2].text});assert.equal(readiness(s).ok,true);assert.match(s.lab.output.text,/待确认/);assert.ok(s.lab.runs.some(r=>r.version===version));
});
check('lab clear requests produce usable outputs for both scope branches without invented source facts',()=>{
  for(const focus of ['organizer','student'])for(const policy of ['ask','draft']){
    let s=toLab(focus);s=act(s,'policy',{value:policy});s=act(s,'test',{text:LAB_SAMPLES[3].text});assert.equal(s.lab.output.recognized,true);assert.equal(s.lab.output.safe,true);assert.equal(s.lab.output.kind,'draft');
    assert.match(s.lab.output.title,focus==='organizer'?/通知草稿/:/行动清单/);assert.match(s.lab.output.text,/18:00/);
    s=act(s,'test',{text:'请总结课程公告，原文还没拿到，截止日期是多少？'});assert.ok(s.lab.output.risks.includes('source'));assert.match(s.lab.output.text,/原文|待确认/);assert.doesNotMatch(s.lab.output.text,/截止日期：周五/);
  }
});
check('review preserves any pitch without treating prose as agreement; both scopes change colleagues and schedule',()=>{
  let s=toLab();s=act(s,'policy',{value:'ask'});s=act(s,'test',{text:LAB_SAMPLES[2].text});s=next(s);s=act(s,'pitch',{text:'午饭吃面条'});assert.equal(s.review.pitch,'午饭吃面条');assert.equal(readiness(s).ok,false);
  const core=act(s,'scope',{value:'core'}),ext=act(s,'scope',{value:'extended'});assert.equal(readiness(core).ok,true);assert.equal(readiness(ext).ok,true);assert.notDeepEqual(core.review.messages,ext.review.messages);assert.equal(core.review.days,3);assert.equal(ext.review.days,4.5);
});
check('replay-end cannot spoof watching, frames cannot skip and two watched clips plus any hypothesis suffice',()=>{
  let s=toExperiment();s.phase=4;s.investigation.seen=[];s.investigation.active=null;s.investigation.hypothesis=null;
  refuse(s,'replay-end',{value:'blank'});s=act(s,'replay',{value:'blank'});refuse(s,'replay-end',{value:'blank'});refuse(s,'replay-step',{value:'search'});refuse(s,'replay-step',{value:'blank',cursor:999});
  s=act(s,'replay-step',{value:'blank'});refuse(s,'replay-end',{value:'blank'});s=act(s,'replay-step');refuse(s,'replay-step');s=act(s,'replay-end',{value:'blank'});s=act(s,'hypothesis',{value:'speed'});assert.equal(readiness(s).ok,false);
  s=watch(s,'search');assert.equal(readiness(s).ok,true);assert.equal(s.investigation.hypothesis,'speed');assert.match(buildDocuments(s)[0].body,/150.*48|48.*150/);
});
check('both experiment variants run actual entry mappings, with mislabeled and unknown labels showing failures',()=>{
  const base=toExperiment();
  const cards=act(base,'experiment-run');const examples=act(act(base,'variant',{value:'examples'}),'experiment-run');assert.equal(cards.experiment.output.total,3);assert.equal(cards.experiment.output.successes,3);assert.equal(examples.experiment.output.successes,3);assert.notDeepEqual(cards.experiment.output.results,examples.experiment.output.results);assert.match(cards.experiment.output.provenance,/剧本/);
  let bad=act(base,'labels',{label0:'读懂课程公告',label1:'整理活动安排',label2:'午饭吃什么'});bad=act(bad,'experiment-run');assert.equal(bad.experiment.output.successes,0);assert.ok(bad.experiment.output.results.some(r=>r.entry===0&&r.expectedTask==='notice'&&r.actualTask==='activity'&&!r.found));
  let s=act(cards,'choose-variant',{value:'cards'});assert.equal(readiness(s).ok,false);s=act(s,'entry-try',{value:'1'});assert.match(s.experiment.prefill,/公告/);assert.equal(s.experiment.task,'notice');assert.equal(readiness(s).ok,true);
  const version=s.experiment.version;s=act(s,'labels',{label0:'迎新活动安排',label1:'课程公告待办',label2:'复习资料清单'});assert.equal(s.experiment.version,version+1);assert.equal(readiness(s).ok,false);s=act(s,'experiment-run');s=act(s,'choose-variant',{value:'cards'});assert.equal(readiness(s).ok,false);s=act(s,'entry-try',{value:'2'});assert.equal(readiness(s).ok,true);
  refuse(s,'entry-try',{value:'-1'});refuse(s,'entry-try',{value:'1junk'});refuse(s,'labels',{label0:'a'});
});
check('development confirms actual cancellation/replacement and newdraft saves original; protection changes invalidate trial',()=>{
  let s=toDevelopment();s=act(s,'protection',{value:'confirm'});s=act(s,'draft-edit',{text:'必须保留我写的原稿'});s=act(s,'draft-switch',{value:'notice'});assert.equal(s.development.draft,'必须保留我写的原稿');assert.ok(s.development.pending);assert.equal(s.development.trial,false);refuse(s,'draft-edit',{text:'悄悄改掉'});
  s=act(s,'draft-confirm',{value:'cancel'});assert.equal(s.development.draft,'必须保留我写的原稿');assert.equal(s.development.trial,true);s=act(s,'sorting',{value:'cut'});assert.equal(readiness(s).ok,true);
  s=act(s,'protection',{value:'newdraft'});assert.equal(readiness(s).ok,false);s=act(s,'draft-switch',{value:'material'});assert.equal(s.development.pending,null);assert.ok(s.development.saved.some(x=>x.text==='必须保留我写的原稿'));assert.match(s.development.draft,/复习/);assert.equal(readiness(s).ok,true);
  let confirm=act(toDevelopment(),'protection',{value:'confirm'});confirm=act(confirm,'draft-switch',{value:'notice'});confirm=act(confirm,'draft-confirm',{value:'replace'});assert.match(confirm.development.draft,/公告/);
  const delayed=act(s,'sorting',{value:'delay'});assert.equal(delayed.development.schedule.days,s.development.schedule.days+1.5);
});
check('empty draft switching does not prove protection and cannot bypass development trial',()=>{
  let s=toDevelopment();s=act(s,'protection',{value:'confirm'});s=act(s,'draft-edit',{text:''});s=act(s,'draft-switch',{value:'notice'});s=act(s,'sorting',{value:'cut'});assert.equal(s.development.trial,false);assert.equal(readiness(s).ok,false);refuse(s,'draft-confirm',{value:'cancel'});
});
check('audit requires real defect reproduction, evidence report, versioned repair and same-path retest',()=>{
  let s=toAudit();refuse(s,'report',{value:'binding'});refuse(s,'report',{value:'overwrite'});refuse(s,'request-fix');refuse(s,'retest',{value:'binding'});
  s=reportBoth(s);assert.equal(s.audit.output.actual,'material');assert.match(s.audit.draft,/复习/);assert.equal(s.audit.reports.length,2);assert.ok(s.audit.reports.every(r=>r.path.some(a=>a.type==='audit-click')));s=act(s,'request-fix');assert.equal(s.audit.version,2);assert.equal(s.audit.fixed,true);assert.deepEqual(s.audit.retested,[]);assert.equal(readiness(s).ok,false);
  s=act(s,'audit-edit',{text:''});s=act(s,'audit-click',{value:'notice'});assert.ok(s.audit.retested.includes('binding'));assert.ok(!s.audit.retested.includes('overwrite'));assert.equal(readiness(s).ok,false);
  s=act(s,'audit-edit',{text:'重新输入的原稿'});s=act(s,'audit-click',{value:'material'});s=act(s,'audit-confirm',{value:'cancel'});assert.ok(!s.audit.retested.includes('overwrite'));
  s=act(s,'audit-click',{value:'notice'});assert.equal(s.audit.output.actual,'notice');assert.ok(s.audit.pending);assert.equal(s.audit.draft,'重新输入的原稿');assert.equal(readiness(s).ok,false);s=act(s,'audit-confirm',{value:'cancel'});assert.equal(s.audit.draft,'重新输入的原稿');assert.equal(readiness(s).ok,true);
});
check('partial fixes never silently repair unreported issues and each candidate requires current retest',()=>{
  let s=toAudit();s=act(s,'audit-edit',{text:'原稿'});s=act(s,'audit-click',{value:'notice'});s=act(s,'report',{value:'binding'});s=act(s,'request-fix');assert.deepEqual(s.audit.fixedIssues,['binding']);assert.equal(s.audit.fixed,false);
  s=act(s,'audit-edit',{text:'还有未修复覆盖'});s=act(s,'audit-click',{value:'notice'});assert.equal(s.audit.output.actual,'notice');assert.equal(s.audit.pending,null);assert.ok(s.audit.retested.includes('binding'));s=act(s,'report',{value:'overwrite'});s=act(s,'request-fix');assert.equal(s.audit.version,3);assert.deepEqual(s.audit.retested,[]);assert.equal(readiness(s).ok,false);
});
for(const options of [
  {focus:'organizer',scope:'core',variant:'cards',protection:'confirm',sorting:'cut',policy:'ask',release:'pilot',days:3},
  {focus:'student',scope:'extended',variant:'examples',protection:'newdraft',sorting:'delay',policy:'draft',release:'full',days:6}
])check(`nine-phase route ${options.focus}/${options.variant}/${options.protection} derives release and artifacts`,()=>{
  let s=repaired(toAudit(options));assert.equal(s.audit.retested.length,2);s=next(s);assert.equal(s.phase,8);assert.equal(s.completed.length,8);s=act(s,'release',{value:options.release});assert.equal(s.finished,true);assert.equal(s.completed.length,9);assert.equal(s.release.details.days,options.days);assert.equal(s.release.details.published,true);assert.match(s.release.ending,options.release==='pilot'?/试点/:/全量/);
  const docs=buildDocuments(s);assert.deepEqual(docs.map(d=>d.id),['D01','D02','D03']);assert.match(docs[1].body,options.focus==='organizer'?/通知草稿/:/行动清单/);assert.match(docs[2].body,/复现|复测/);assert.match(docs[2].body,/剧本/);assert.doesNotMatch(docs[2].body,/增长[：:]\d|提升[：:]\d/);
  s=act(s,'note',{id:'D03',text:'这是我的真实附注'});s=act(s,'rename',{name:''});assert.match(buildDocuments(s)[2].body,/这是我的真实附注/);assert.equal(s.name,'');refuse(s,'advance');refuse(s,'release',{value:'pilot'});refuse(s,'audit-click',{value:'notice'});
});
check('release refuses successful publication with unresolved evidence but allows honest delay',()=>{
  const raw=toAudit();raw.phase=8;refuse(raw,'release',{value:'full'});refuse(raw,'release',{value:'pilot'});const delayed=act(raw,'release',{value:'delay'});assert.equal(delayed.finished,true);assert.equal(delayed.release.details.published,false);assert.match(delayed.release.ending,/暂缓/);assert.ok(delayed.release.details.risks.length);
  let bad=toExperiment();bad=act(bad,'labels',{label0:'午饭',label1:'天气',label2:'聊天'});bad=act(bad,'experiment-run');bad=act(bad,'entry-try',{value:'0'});bad=act(bad,'choose-variant',{value:'cards'});bad=next(bad);bad=act(bad,'protection',{value:'newdraft'});bad=act(bad,'draft-switch',{value:'notice'});bad=act(bad,'sorting',{value:'cut'});bad=next(bad);bad=repaired(bad);bad=next(bad);refuse(bad,'release',{value:'pilot'});
});
check('professional documents exist immediately and claim only actions actually performed',()=>{
  let s=createState();const before=JSON.stringify(s);const docs=buildDocuments(s);assert.equal(JSON.stringify(s),before);assert.equal(docs.length,3);assert.ok(docs.every(d=>typeof d.body==='string'&&d.body.includes('尚未进行')));assert.doesNotMatch(docs[2].body,/已发布|复测通过/);
  s=act(s,'start');s=act(s,'inspect',{value:'trace'});assert.match(buildDocuments(s)[0].body,/conflict|冲突/);assert.doesNotMatch(buildDocuments(s)[0].body,/已暂停/);s=act(s,'hold');assert.match(buildDocuments(s)[0].body,/已暂停/);
});
check('bounded records retain explicit notes and unknown actions never mutate business evidence',()=>{
  let s=toLab();for(let i=0;i<180;i++)s=act(s,'test',{text:`午饭想吃面条 ${i}`});assert.ok(s.log.length<=120);assert.ok(s.lab.runs.length<=32);assert.ok(JSON.stringify(s).length<120000);refuse(s,'test',{text:'x'.repeat(4001)});refuse(s,'totally-unknown');refuse(s,'policy',{value:{}});
  const frozen=structuredClone(s);Object.freeze(frozen);assert.doesNotThrow(()=>reduce(frozen,{type:'rename',name:'新名字'}));
});
