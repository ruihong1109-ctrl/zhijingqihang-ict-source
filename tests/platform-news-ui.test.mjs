import test from 'node:test';
import assert from 'node:assert/strict';
import {createNewsClient,renderNewsApp} from '../dist/platform-news.js';
const draft=()=>({caseId:'ai-news-assistant',version:1,stage:'intro',introAcknowledged:false,trial:{itemId:'',observation:''},choice:'',docs:{research:'',competition:'',decision:'',prd:'',review:'',acceptance:'',iteration:'',retro:''},tests:[]});

test('preview never creates a task and confirmation submits only server-issued token',async()=>{
 const calls=[];const request=async(path,options={})=>{calls.push({path,...options});if(path==='/news/previews')return{preview:{id:'p1',confirmationToken:'server-token',config:{topic:'AI',time:'08:00',timezone:'Asia/Hong_Kong',destination:'in_app'}}};if(path==='/news/tasks/confirm')return{task:{id:'t1',status:'active',config:{topic:'AI'}}};return{tasks:[]};};
 const client=createNewsClient({request});await client.preview({message:'每天八点整理AI新闻'});
 assert.equal(calls.length,1);assert.equal(client.model.tasks.length,0);await client.confirm();
 assert.deepEqual(calls[1].body,{previewId:'p1',confirmationToken:'server-token'});assert.equal(client.model.preview,null);
});
test('ambiguous time yields clarification with no fabricated activated task',async()=>{
 const client=createNewsClient({request:async()=>({clarification:'请确认早上还是晚上八点。'})});
 await client.preview({message:'八点新闻'});assert.equal(client.model.preview,null);assert.match(client.model.clarification,/早上/);
 await assert.rejects(client.confirm(),/预览/);assert.equal(client.model.tasks.length,0);
});
test('failed model and revision conflict preserve learner text and do not show generated success',async()=>{
 const request=async()=>{throw Object.assign(new Error('服务不可用'),{status:503});};const client=createNewsClient({request});client.model.state=draft();client.model.state.docs.prd='我的真实草稿';client.model.forms.question='我关心的主题';
 await assert.rejects(client.ask(),/服务不可用/);assert.equal(client.model.forms.question,'我关心的主题');assert.equal(client.model.brief,null);
 await assert.rejects(client.save(),/服务不可用/);assert.equal(client.model.state.docs.prd,'我的真实草稿');assert.equal(client.model.saved,false);
});
test('manual run uses backend execution status and leaves scheduled evidence distinct',async()=>{
 const client=createNewsClient({request:async()=>({brief:{id:'b1',status:'succeeded',summary:'有来源的摘要',items:[],trigger:'manual'},run:{id:'r1',trigger:'manual',status:'succeeded'}})});
 await client.runTask('t1');assert.equal(client.model.runs[0].trigger,'manual');assert.equal(client.model.brief.trigger,'manual');
 const html=renderNewsApp({...client.model,user:{name:'测试'},state:draft(),tasks:[]});assert.match(html,/立即试运行|手动试运行/);assert.doesNotMatch(html,/已完成真实定时执行/);
});
test('unsafe source links and model markup render inert; account failures retain explicit recovery',()=>{
 const client=createNewsClient({request:async()=>({})});client.model.user={name:'<img src=x onerror=1>'};client.model.state=draft();client.model.state.stage='trial';client.model.items=[{id:'x',title:'<script>bad</script>',url:'javascript:alert(1)',excerpt:'test',sourceId:'source',publishedAt:'2026-10-14T01:00:00Z'}];
 const html=renderNewsApp(client.model);assert.doesNotMatch(html,/href="javascript:|<script>bad|<img src=x/);assert.match(html,/&lt;script&gt;/);
 assert.match(renderNewsApp({...client.model,loadError:'读取失败',state:null}),/读取失败/);
});
test('GUI edit previews existing task and does not silently mutate the active configuration',async()=>{
 let observed;const client=createNewsClient({request:async(path,options)=>{observed={path,...options};return{preview:{id:'p2',confirmationToken:'token',taskId:'t1',config:options.body.config,kind:'edit'}};}});
 client.model.tasks=[{id:'t1',status:'active',config:{topic:'AI',time:'08:00'}}];
 await client.preview({taskId:'t1',config:{topic:'AI工具',time:'09:00',timezone:'Asia/Hong_Kong',frequency:'daily',destination:'in_app',windowHours:24,sourceIds:['arxiv-ai'],missedPolicy:'skip'}});
 assert.equal(observed.path,'/news/previews');assert.equal(observed.body.taskId,'t1');assert.equal(client.model.tasks[0].config.time,'08:00');
});

test('source catalog failures offer an explicit retry and recover the task form',async()=>{
 const calls=[];let sourceAttempts=0;const client=createNewsClient({request:async(path)=>{calls.push(path);if(path==='/news/sources'){sourceAttempts++;if(sourceAttempts===1)throw new Error('来源暂不可用');return{sources:[{id:'arxiv-ai',name:'AI论文'}],scheduler:{configured:true}};}return{};}});
 client.model.user={id:'u1',name:'测试'};client.model.state=draft();client.model.productTab='gui';
 await client.load();let html=renderNewsApp(client.model);
 assert.match(html,/来源暂不可用/);assert.match(html,/data-action="refresh-sources"/);assert.match(html,/data-action="gui-preview"[^>]*disabled/);
 await client.refreshSources();html=renderNewsApp(client.model);
 assert.equal(calls.at(-1),'/news/sources');assert.equal(client.model.serviceErrors.sources,undefined);assert.equal(client.model.scheduler.configured,true);
 assert.match(html,/AI论文/);assert.match(html,/data-action="gui-preview"(?![^>]*disabled)/);
});

test('an empty source catalog is identified and cannot submit hidden default sources',()=>{
 const client=createNewsClient({request:async()=>({})});client.model.user={id:'u1',name:'测试'};client.model.state=draft();client.model.productTab='gui';client.model.sources=[];
 const html=renderNewsApp(client.model);
 assert.match(html,/当前没有可用的资讯来源/);assert.match(html,/data-action="gui-preview"[^>]*disabled/);
 assert.doesNotMatch(html,/<input[^>]*data-source=/);
});

test('canceling task edit clears clarification and restores the create form without changing the task',()=>{
 const client=createNewsClient({request:async()=>({})});client.model.user={id:'u1',name:'测试'};client.model.state=draft();client.model.productTab='gui';
 client.model.tasks=[{id:'t1',status:'active',config:{topic:'AI',time:'08:00'}}];client.model.forms.editingTaskId='t1';client.model.forms.gui.topic='AI工具';client.model.preview={id:'p1'};client.model.clarification='请确认任务时间';
 client.cancelEdit();const html=renderNewsApp(client.model);
 assert.equal(client.model.forms.editingTaskId,'');assert.equal(client.model.forms.gui.topic,'AI产品');assert.equal(client.model.preview,null);assert.equal(client.model.clarification,'');
 assert.equal(client.model.tasks[0].config.time,'08:00');assert.doesNotMatch(html,/还需要确认|请确认任务时间/);assert.match(html,/生成创建预览/);
});

test('submission records a server receipt and leaves failed submission drafts recoverable',async()=>{
 const client=createNewsClient({request:async(path,options)=>{assert.equal(path,'/news/training-submit');assert.deepEqual(options.body,{revision:7});return{submission:{id:'s1',revision:7,createdAt:'2026-10-14T00:00:00Z'},submissions:[{id:'s1',revision:7}]};}});client.model.state=draft();client.model.revision=7;
 await client.submit();assert.equal(client.model.submissions[0].id,'s1');assert.match(client.model.notice,/已提交/);
 const failed=createNewsClient({request:async()=>{throw Object.assign(new Error('缺少评审'),{status:422,details:{missing:['真实评审']}});}});failed.model.state=draft();failed.model.state.docs.retro='未提交的修订';await assert.rejects(failed.submit(),/缺少评审/);assert.equal(failed.model.state.docs.retro,'未提交的修订');assert.equal(failed.model.submissions.length,0);
});
test('an unchanged model review preserves revision instead of invalidating its own evidence',async()=>{
 const calls=[];const client=createNewsClient({request:async(path,options)=>{calls.push(path);return{reply:'按你的收藏方案评审',run:{id:'r1',status:'succeeded'}};}});client.model.state=draft();client.model.revision=4;client.model.dirty=false;
 await client.review();assert.deepEqual(calls,['/news/training-review']);assert.equal(client.model.revision,4);
});

test('submission accepts the integrated API snapshot receipt for the current revision',async()=>{
 const client=createNewsClient({request:async()=>({state:draft(),revision:3,submissions:[{id:'receipt-3',revision:3,createdAt:'2026-10-14T00:00:00Z'}]})});client.model.state=draft();client.model.revision=3;
 await client.submit();assert.equal(client.model.submissions[0].id,'receipt-3');assert.match(client.model.notice,/回执/);
});

test('direct news entry sends new accounts through platform onboarding while retaining the destination',async()=>{
 const {newsTrainingEntry}=await import('../dist/platform-news.js');
 assert.equal(newsTrainingEntry({user:{id:'u1',profile:{}}}),'/platform.html#/onboarding?next=news-training');
 assert.equal(newsTrainingEntry({user:{id:'u1',profile:{onboardingVersion:1}}}),null);
 assert.equal(newsTrainingEntry({user:null}),null);
});

test('task mutations carry the displayed revision so stale pages cannot overwrite edited tasks',async()=>{
 const calls=[];const client=createNewsClient({request:async(path,options)=>{calls.push({path,...options});return{task:{id:'t1',revision:4,status:'paused',config:{topic:'AI'}}};}});client.model.tasks=[{id:'t1',revision:3,status:'active',config:{topic:'AI'}}];
 await client.taskAction('t1','pause');assert.deepEqual(calls[0].body,{action:'pause',revision:3});await client.taskAction('t1','delete');assert.deepEqual(calls[1].body,{revision:4});
});
test('failed manual runs retain the server run evidence without inventing a brief',async()=>{
 const client=createNewsClient({request:async()=>{throw Object.assign(new Error('模型未配置'),{run:{id:'failed-run',trigger:'manual',status:'failed'}});}});
 await assert.rejects(client.runTask('t1'),/模型未配置/);assert.equal(client.model.runs[0].status,'failed');assert.equal(client.model.brief,null);
});
test('pending account lookup shows loading rather than an incorrect logged-out invitation',()=>{
 const client=createNewsClient({request:async()=>({})});assert.match(renderNewsApp({...client.model,sessionPending:true}),/读取账户/);assert.doesNotMatch(renderNewsApp({...client.model,sessionPending:true}),/前往平台登录/);
});

test('a failed reload cannot clear a dirty draft or pretend the conflict was recovered',async()=>{
 const client=createNewsClient({request:async(path)=>{if(path==='/news/training-state')throw new Error('存档不可用');return{};}});client.model.state=draft();client.model.state.docs.prd='仍需保留的冲突草稿';client.model.dirty=true;
 await assert.rejects(client.load({preserveDraft:false}),/存档不可用/);assert.equal(client.model.dirty,true);assert.equal(client.model.state.docs.prd,'仍需保留的冲突草稿');
});
