const DOCS=['brief','research','prd','review','retro'];
export function runEvidence(run) {
  const records=[{id:run.id,type:'agent-run',status:run.status,mode:run.mode,input:run.input,content:run.input,output:run.output,trace:run.trace,model:run.model,configVersion:run.configVersion,createdAt:run.createdAt,revision:run.revision}];
  if(run.mode==='candidate') {
    const trace=run.trace.filter(e=>e.type==='tool');
    if(trace.length) records.push({id:`${run.id}:tools`,type:'tool-trace',content:JSON.stringify(trace),trace,configVersion:run.configVersion});
    for(const sourceId of new Set(trace.filter(e=>e.status==='succeeded').flatMap(e=>e.sourceIds??[]))) records.push({id:`${run.id}:${sourceId}`,type:'source-reference',content:`教学资料 ${sourceId} 由运行 ${run.id} 的工具返回，读取状态见 trace。`,trace:trace.filter(e=>e.sourceIds?.includes(sourceId)),configVersion:run.configVersion});
  }
  return records;
}
function recentMessages(messages,perRole=2) {
  const groups=new Map();
  for(const m of [...messages].reverse()) {
    if(m.status==='failed') continue;
    const count=groups.get(m.role)??0; if(count>=perRole) continue; groups.set(m.role,count+1);
    groups.set(`id:${m.id}`,{id:m.id,type:'role-message',role:m.role,content:m.content,reply:m.reply,createdAt:m.createdAt});
  }
  return [...groups.entries()].filter(([k])=>k.startsWith('id:')).map(([,v])=>v);
}
export function currentRuns(runs,max=12,referencedIds=[],preferredIds=[]) {
  const valid=runs.filter(r=>!r.stale&&r.status==='succeeded'),selected=[];
  const add=r=>{if(r&&selected.length<max&&!selected.some(v=>v.id===r.id)) selected.push(r);};
  for(const runId of preferredIds) add(valid.find(r=>r.id===runId));
  // Keep a real same-input pair even when the latest baseline has another input.
  const candidate=[...valid].reverse().find(c=>c.mode==='candidate'&&valid.some(b=>b.mode==='baseline'&&b.input===c.input));
  add(candidate); add([...valid].reverse().find(b=>b.mode==='baseline'&&b.input===candidate?.input));
  add([...valid].reverse().find(c=>c.mode==='candidate'&&c.trace.some(e=>e.type==='tool'&&e.status==='succeeded')));
  add([...valid].reverse().find(r=>r.mode==='baseline'));
  for(const runId of referencedIds) add(valid.find(r=>r.id===runId));
  for(const r of [...valid].reverse()) {if(selected.length>=max) break;add(r);}
  return selected;
}
function delta(before,after) {
  let start=0;while(start<before.length&&start<after.length&&before[start]===after[start]) start++;
  let end=0;while(end<before.length-start&&end<after.length-start&&before[before.length-end-1]===after[after.length-end-1]) end++;
  const removed=before.slice(start,before.length-end),added=after.slice(start,after.length-end);
  const limit=before.length?180:40;
  return {offset:start,beforeChars:before.length,afterChars:after.length,removedChars:removed.length,addedChars:added.length,removed:removed.slice(0,limit),added:added.slice(0,limit),...(removed.length>limit||added.length>limit?{excerpted:true}:{})};
}
function revisionEvidence(revision,documents) {
  const changes=[];
  for(const key of Object.keys(revision.after)) {
    const before=revision.before[key],after=revision.after[key];
    if(key==='docs') {
      for(const docKey of DOCS) if(before?.[docKey]!==after?.[docKey]) changes.push({field:`docs.${docKey}`,currentDocumentId:documents.find(e=>e.docKey===docKey)?.id,...(!before?.[docKey]?{change:'initial-save',beforeChars:0,afterChars:after?.[docKey]?.length??0}:delta(before?.[docKey]??'',after?.[docKey]??''))});
    } else changes.push({field:key,...delta(JSON.stringify(before??null),JSON.stringify(after??null))});
  }
  return {id:revision.id,type:'revision-record',content:JSON.stringify({changes,fullRecord:'saved revision_records before_json/after_json'}),revision:revision.revision,createdAt:revision.createdAt};
}
const matches=(e,r)=>e.type===r.type&&['key','mode','role'].every(k=>r[k]===undefined||(k==='key'?e.docKey??e.key:e[k])===r[k]);

/** Select by required dimension groups before applying a count ceiling. History stays in storage/export. */
export function portfolioEvidence(snapshot,rubric) {
  const saved=snapshot.submissions.filter(s=>!s.stale).flatMap(s=>s.evidence);
  // Rebuild mutable process evidence from this user's current records, not frozen old copies.
  const fixed=[...new Map(saved.filter(e=>!['agent-run','tool-trace','source-reference','role-message','revision-record'].includes(e.type)).map(e=>[['agent-config','decision-record'].includes(e.type)?`${e.type}:${e.id.endsWith(':board')?'board':'current'}`:e.id,e])).values()];
  const documents=DOCS.map(key=>fixed.findLast(e=>e.type==='document'&&e.docKey===key)).filter(Boolean);
  const caseRun=(item,mode)=>snapshot.runs.find(run=>run.id===item[`${mode}RunId`]&&run.mode===mode&&run.input===item.input.trim()&&!run.stale);
  const referencedIds=[...new Set((snapshot.state.evaluationCases??[]).flatMap(item=>['baseline','candidate'].map(mode=>caseRun(item,mode)).filter(run=>run?.status==='succeeded').map(run=>run.id)))];
  // Keep the actual successful trial bound to the submitted PRD, then a matching
  // baseline. Later optional runs must not erase that document/run association.
  const day3=snapshot.submissions.findLast(s=>s.day===3&&!s.stale);
  const designRun=day3?.evidence.find(e=>e.type==='agent-run'&&e.mode==='candidate'&&snapshot.runs.some(r=>r.id===e.id&&!r.stale&&r.status==='succeeded'&&r.trace.some(t=>t.type==='tool'&&t.status==='succeeded')));
  const designBaseline=snapshot.runs.findLast(r=>r.mode==='baseline'&&!r.stale&&r.status==='succeeded'&&r.input===designRun?.input);
  // Reserve all five current evaluation pairs before optional representative
  // trials. Each run ID appears once; full history remains in state/export.
  const priorities=[...new Set([...referencedIds,designRun?.id,designBaseline?.id].filter(Boolean))];
  const runs=currentRuns(snapshot.runs,Math.max(4,Math.min(12,priorities.length)),[],priorities),seenSources=new Set();
  let toolSelected=false;
  const process=runs.flatMap(runEvidence).filter(e=>{
    if(e.type==='tool-trace') {if(toolSelected)return false;toolSelected=true;}
    if(e.type==='source-reference') {const source=e.id.split(':').at(-1);if(seenSources.has(source))return false;seenSources.add(source);}
    return true;
  }).concat(recentMessages(snapshot.messages));
  const revisions=snapshot.revisions.slice(0,6).map(r=>revisionEvidence(r,documents));
  const assessments=['pretest','posttest'].flatMap(k=>snapshot.state[k]?[{id:snapshot.state[k].id,type:'assessment-response',content:JSON.stringify(snapshot.state[k])}]:[]);
  const candidates=[...documents,...process,...fixed.filter(e=>e.type!=='document'),...revisions,...assessments];
  const selected=new Map(),add=e=>{if(e&&selected.size<80) selected.set(e.id,e);};
  for(const dimension of rubric) for(const rule of dimension.evidenceRequirements??[]) if(rule.required!==false) add(candidates.find(e=>matches(e,rule)));
  documents.forEach(add);
  for(const e of candidates) add(e);
  const evidence=[...selected.values()];
  for(const document of evidence.filter(e=>e.type==='document')) {
    const supplement={};
    if(document.docKey==='prd'&&snapshot.state.entryPrototype) supplement.entryPrototype=snapshot.state.entryPrototype;
    if(document.docKey==='retro'&&snapshot.state.journey?.portfolio) supplement.portfolio=snapshot.state.journey.portfolio;
    const feedback=(snapshot.state.feedbackItems??[]).filter(f=>f.docKey===document.docKey&&snapshot.messages.some(m=>m.id===f.messageId));
    if(feedback.length) supplement.feedbackItems=feedback;
    if(Object.keys(supplement).length) document.supplement=JSON.stringify(supplement);
  }
  for(const e of evidence.filter(e=>e.type==='evaluation-table')) {
    const doc=documents.find(d=>d.docKey==='review'&&d.content===e.content);
    if(doc) e.contentRef=doc.id;
  }
  // New student fields describe work; actual runs above remain the execution authority.
  const review=evidence.find(e=>e.type==='evaluation-table');
  if(review&&snapshot.state.evaluationCases?.length) review.caseNotes=snapshot.state.evaluationCases.map(c=>({id:c.id,input:c.input,expected:c.expected,baselineRunId:c.baselineRunId,candidateRunId:c.candidateRunId,verdict:c.verdict,notes:c.notes,runs:['baseline','candidate'].map(mode=>{
    const run=caseRun(c,mode);
    return run?{id:run.id,input:run.input,mode:run.mode,status:run.status,stale:run.stale,configVersion:run.configVersion,output:run.output.slice(0,600),outputChars:run.output.length,...(run.output.length>600?{truncated:true}:{})}:{mode,status:'not-run'};
  })}));
  return evidence;
}
