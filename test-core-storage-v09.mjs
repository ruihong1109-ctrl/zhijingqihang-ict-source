import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,startRun,loadStore,saveStore,STORE_KEY} from './dist/career-store.js';
import {applyEvent,exportWorkRecord} from './dist/apprentice-missions.js';
import {getDocument,editDocument,reviewDocument,submitDocument,exportDocumentsHTML} from './dist/apprentice-documents.js';

const emit=(run,type,fields={})=>applyEvent(run,{type,...fields});
const bytes=store=>Buffer.byteLength(JSON.stringify(store),'utf8');
const editText=i=>(`草稿修改${String(i).padStart(4,'0')}：`+'用户点击入口后先填写草稿并确认发送。'.repeat(30)).slice(0,400);
const memoryStorage=()=>{const entries=new Map();return {getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};};
function editingStore(count){
 const store=createStore(),run=startRun(store),sizes={},storage=memoryStorage();
 for(let i=1;i<=count;i++){
  const result=emit(run,'document.edit',{docId:'D02',field:'interaction',value:editText(i)});
  assert.equal(result.ok,true);assert.equal(result.document.fields.interaction,editText(i),'the immediate API retains the document for the UI');
  assert.equal(saveStore(store,storage).ok,true,'autosave runs after each input event');
  if(i%100===0)sizes[i]=bytes(store);
 }
 return {store,run,sizes};
}
function readyD02(run){
 emit(run,'strategy.select',{value:'task-cards',rationale:'让用户发现任务入口和结果'});
 for(const [field,value] of Object.entries({goal:'让用户发现入口并发起活动任务',strategy:'task-cards',scope:'本期只做三种入口和草稿保护，不做排序，共3日',acceptance:['点击公告入口填入公告草稿，发送得到公告要点','缺输入时补问，关闭结果后仍可找到入口']}))editDocument(run,'D02',field,value);
}

test('100–300 autosaved document edits grow linearly and keep current user input',()=>{
 const {store,run,sizes}=editingStore(300),doc=getDocument(run,'D02');
 assert.ok(sizes[300]<sizes[100]*3.5,JSON.stringify(sizes));
 assert.ok(sizes[300]<1_000_000,`one draft uses ${sizes[300]} UTF8 bytes`);
 assert.ok(doc.history.filter(h=>!h.submitted).length<=12,'draft checkpoints must have an explicit bounded policy');
 assert.equal(doc.fields.interaction,editText(300));
 for(const event of run.events){assert.equal(event.outcome.document,undefined,'events must not nest document/history snapshots');assert.equal(event.outcome.docId,'D02');assert.equal(typeof event.outcome.revision,'number');}
 assert.equal(run.events[0].input.value,editText(1),'the event log still preserves original edits linearly');
 const storage=memoryStorage();assert.equal(saveStore(store,storage).ok,true);const restored=loadStore(storage);
 assert.equal(restored.runs[run.runId].artifacts.D02.fields.interaction,editText(300));
 assert.equal(exportWorkRecord(store,run).artifacts.D02.fields.interaction,editText(300));
});

test('all submitted versions survive checkpoint bounds, repeated submission, reload and both exports',()=>{
 const store=createStore(),run=startRun(store);readyD02(run);const submitted=[];
 for(let i=1;i<=20;i++){
  const value=`已提交产物${i}：点击入口填入草稿，用户修改后确认发送；`+'保留输入与结果说明。'.repeat(35);
  emit(run,'document.edit',{docId:'D02',field:'interaction',value});
  assert.equal(emit(run,'document.review',{docId:'D02'}).canSubmit,true);
  const result=emit(run,'document.submit',{docId:'D02'});assert.equal(result.ok,true);
  submitted.push({revision:result.document.revision,value});
  assert.equal(emit(run,'document.submit',{docId:'D02'}).changed,false);
 }
 for(let i=1;i<=300;i++)emit(run,'document.edit',{docId:'D02',field:'interaction',value:editText(i)});
 const doc=getDocument(run,'D02'),archive=doc.history.filter(h=>h.submitted);
 assert.equal(archive.length,20,'submitted revisions must neither be capped nor duplicated');
 for(const expected of submitted)assert.equal(archive.find(h=>h.revision===expected.revision)?.fields.interaction,expected.value);
 const storage=memoryStorage();assert.equal(saveStore(store,storage).ok,true);const reloaded=loadStore(storage),restored=reloaded.runs[run.runId],record=exportWorkRecord(reloaded,restored),html=exportDocumentsHTML(reloaded,restored);
 assert.equal(record.artifacts.D02.history.filter(h=>h.submitted).length,20);
 for(const expected of submitted){assert.equal(record.artifacts.D02.history.find(h=>h.revision===expected.revision)?.fields.interaction,expected.value);assert.ok(html.includes(expected.value),`HTML omitted submitted revision ${expected.revision}`);}
 assert.ok(html.includes(editText(300)),'current draft must also remain exportable');
});

test('existing oversized v3 event snapshots compact safely on load and save',()=>{
 const source=createStore(),run=startRun(source);readyD02(run);editDocument(run,'D02','interaction','点击入口填入草稿，用户确认发送；首份已交产物');reviewDocument(run,'D02');submitDocument(run,'D02');
 const doc=getDocument(run,'D02'),submittedRevision=doc.revision,original=structuredClone(doc);
 for(let i=1;i<=100;i++){
  doc.history.push({revision:doc.revision,fields:structuredClone(doc.fields),citations:[],submitted:false,at:'2026-10-08T00:00:00Z'});doc.fields.interaction=editText(i);doc.revision++;
  run.events.push({eventId:`old-${i}`,type:'document.edit',input:{type:'document.edit',docId:'D02',field:'interaction',value:editText(i)},outcome:{ok:true,document:structuredClone(doc)}});
 }
 // A submitted historical outcome is also recovered if it is the only surviving copy.
 doc.history=doc.history.filter(h=>!h.submitted);run.events.push({eventId:'old-submission',type:'document.submit',input:{docId:'D02'},outcome:{ok:true,document:original}});
 const originalBytes=bytes(source),storage=memoryStorage();storage.setItem(STORE_KEY,JSON.stringify(source));
 const restored=loadStore(storage);assert.ok(bytes(restored)<originalBytes/5,'legacy snapshots must not stay quadratic');
 const recovered=restored.runs[run.runId].artifacts.D02;
 assert.equal(recovered.fields.interaction,editText(100));assert.equal(recovered.history.find(h=>h.submitted&&h.revision===submittedRevision)?.fields.interaction,original.fields.interaction);
 assert.equal(saveStore(restored,storage).ok,true);assert.ok(Buffer.byteLength(storage.getItem(STORE_KEY))<originalBytes/5);
 assert.ok(exportDocumentsHTML(restored,restored.runs[run.runId]).includes('首份已交产物'));
});

test('duplicate event IDs keep original outcome semantics without retaining full snapshots',()=>{
 const store=createStore(),run=startRun(store),event={eventId:'edit-once',type:'document.edit',docId:'D02',field:'interaction',value:editText(1)};
 const first=applyEvent(run,event),before=bytes(store),again=applyEvent(run,event);
 assert.equal(first.ok,true);assert.equal(again.ok,true);assert.equal(again.changed,false);assert.equal(again.revision,first.document.revision);assert.equal(bytes(store),before);
 const failed={eventId:'edit-failed',type:'document.edit',docId:'D02',field:'invalid',value:'保留输入'};
 assert.equal(applyEvent(run,failed).ok,false);assert.equal(applyEvent(run,failed).ok,false);
});

test('a later edit preserves the submitted snapshot timestamp and provenance',()=>{
 const store=createStore(),run=startRun(store);readyD02(run);
 editDocument(run,'D02','interaction','入口点击填草稿，用户确认发送；归档内容');
 reviewDocument(run,'D02');submitDocument(run,'D02');
 const doc=getDocument(run,'D02'),submitted=doc.history.find(h=>h.submitted);
 submitted.at='2026-10-08T10:00:00.000Z';
 const original=structuredClone(submitted);
 emit(run,'document.edit',{docId:'D02',field:'interaction',value:editText(1)});
 assert.deepEqual(doc.history.find(h=>h.submitted&&h.revision===original.revision),original);
});
