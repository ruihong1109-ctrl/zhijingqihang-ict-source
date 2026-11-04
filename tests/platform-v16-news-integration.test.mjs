import test from 'node:test';
import assert from 'node:assert/strict';
import {handlePlatform} from '../platform/api.mjs';
import {openLocalDatabase} from '../platform/local-db.mjs';
import {createPlatformServer} from '../server-platform.mjs';

const origin='http://localhost:4319';
async function fixture(overrides={}){
  const db=await openLocalDatabase(':memory:');
  const env={DB:db,AUTH_MODE:'local',...overrides};
  function client(){
    let cookie='',csrf='';
    return {async call(path,method='GET',input,extra={}){
      const response=await handlePlatform(new Request(origin+'/api/platform'+path,{method,
        headers:{...(cookie?{cookie}:{}),...(method==='GET'?{}:{origin,'content-type':'application/json','x-csrf-token':csrf}),...extra},
        body:input===undefined?undefined:JSON.stringify(input)}),env,{});
      if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
      const data=await response.json();if(Object.hasOwn(data,'csrfToken'))csrf=data.csrfToken;
      return {status:response.status,data};
    }};
  }
  async function register(email){const c=client();assert.equal((await c.call('/auth/register','POST',{email,name:'案例验收',password:'Training test password 2026!',consent:true})).status,200);return c;}
  return {db,env,client,register};
}

// Missing auth dispatch would expose personal tasks or report an unregistered API.
test('news APIs require the existing platform session and CSRF boundary',async()=>{
  const f=await fixture();try{
    assert.equal((await f.client().call('/news/tasks')).status,401);
    const a=await f.register('news-auth@example.test');
    const sources=await a.call('/news/sources');assert.equal(sources.status,200);assert.ok(sources.data.sources.length>0);
    assert.equal((await a.call('/news/previews','POST',{message:'每天早上8点整理AI新闻'},{'x-csrf-token':'wrong'})).status,403);
    assert.equal((await a.call('/news/previews','POST',{message:'每天早上8点整理AI新闻'},{origin:'https://external.invalid'})).status,403);
  }finally{f.db.close();}
});

// Sharing a course state or losing the optimistic revision would overwrite old work.
test('news training drafts persist separately and reject stale or forged ownership',async()=>{
  const f=await fixture();try{
    const a=await f.register('news-owner@example.test'),b=await f.register('news-other@example.test');
    await a.call('/enroll','POST',{courseId:'ai-pm'});
    await a.call('/courses/ai-pm/state','PUT',{revision:0,state:{notes:'校园助手旧成果保留'}});
    const initial=await a.call('/news/training-state');assert.equal(initial.status,200);assert.equal(initial.data.state.caseId,'ai-news-assistant');
    const saved=await a.call('/news/training-state','PUT',{revision:initial.data.revision,state:{...initial.data.state,docs:{...initial.data.state.docs,research:'本人的资讯教学研究草稿'}}});
    assert.equal(saved.status,200);assert.equal(saved.data.revision,1);
    assert.equal((await a.call('/news/training-state')).data.state.docs.research,'本人的资讯教学研究草稿');
    assert.equal((await b.call('/news/training-state')).data.state.docs.research,'');
    assert.equal((await a.call('/news/training-state','PUT',{revision:0,state:saved.data.state})).status,409);
    assert.equal((await a.call('/news/training-state','PUT',{revision:1,state:saved.data.state,userId:'other'})).status,422);
    assert.equal((await a.call('/courses/ai-pm/state')).data.state.notes,'校园助手旧成果保留');
  }finally{f.db.close();}
});

test('a missing model produces a recorded failed review and cannot be submitted as completed training',async()=>{
  const f=await fixture();try{
    const a=await f.register('news-review@example.test');
    const initial=await a.call('/news/training-state');assert.equal(initial.status,200);
    const review=await a.call('/news/training-review','POST',{role:'developer',message:'请核对我的一期方案',revision:0});
    assert.equal(review.status,503);assert.equal(review.data.error.code,'MODEL_NOT_CONFIGURED');
    const after=await a.call('/news/training-state');assert.equal(after.data.roleMessages.length,1);assert.equal(after.data.roleMessages[0].status,'failed');
    assert.equal((await a.call('/news/training-submit','POST',{revision:0})).status,422);
  }finally{f.db.close();}
});

test('the opted-in local server runs a due task from wall time and persists its real failure',async()=>{
  const f=await fixture();let server;
  try{
    const a=await f.register('news-ticker@example.test');
    const preview=await a.call('/news/previews','POST',{config:{topic:'AI',time:'08:00',windowHours:24}});assert.equal(preview.status,200);
    const confirmed=await a.call('/news/tasks/confirm','POST',{previewId:preview.data.preview.id,confirmationToken:preview.data.preview.confirmationToken});assert.equal(confirmed.status,200);
    await f.db.prepare('UPDATE news_tasks SET next_run_at=? WHERE id=?').bind(new Date(Date.now()-100).toISOString(),confirmed.data.task.id).run();
    server=await createPlatformServer({env:{...f.env,NEWS_SCHEDULER_ENABLED:'true',NEWS_SCHEDULER_INTERVAL_MS:'1000'}});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    let run;const deadline=Date.now()+3500;
    while(Date.now()<deadline){run=await f.db.prepare('SELECT trigger,status,error_json FROM news_runs WHERE task_id=?').bind(confirmed.data.task.id).first();if(run&&run.status!=='running')break;await new Promise(resolve=>setTimeout(resolve,50));}
    assert.ok(run,'a real server tick must persist an execution without browser interaction');
    assert.equal(run.trigger,'scheduled');assert.equal(run.status,'failed');assert.equal(JSON.parse(run.error_json).code,'MODEL_NOT_CONFIGURED');
  }finally{if(server)await new Promise(resolve=>server.close(resolve));f.db.close();}
});

test('complete evidence creates an immutable submission receipt and later drafts retain the prior version',async()=>{
 const f=await fixture({DEEPSEEK_API_KEY:'transport-only-test-key',NEWS_MODEL_FETCH:async()=>new Response(JSON.stringify({model:'deepseek-flash',usage:{prompt_tokens:20,completion_tokens:10,total_tokens:30},choices:[{finish_reason:'stop',message:{role:'assistant',content:'根据你的收藏方案，先验证收藏后的回访，并保持不愿通知用户的选择。'}}]}),{headers:{'content-type':'application/json'}})});
 try{
  const a=await f.register('news-receipt@example.test');
  await f.db.prepare('INSERT INTO news_items(id,source_id,url,title,excerpt,published_at,fetched_at) VALUES(?,?,?,?,?,?,?)').bind('verified-feed-item','huggingface','https://huggingface.co/blog/example','Source item','public fixture excerpt',new Date().toISOString(),new Date().toISOString()).run();
  const initial=await a.call('/news/training-state'),state=initial.data.state;
  Object.assign(state,{stage:'portfolio',introAcknowledged:true,choice:'bookmark',trial:{itemId:'verified-feed-item',observation:'我实际打开了一篇有来源的资讯，记录原文日期，并发现可以收藏后在晚上回看。'}});
  for(const key of Object.keys(state.docs))state.docs[key]='教学模拟访谈I03提供不愿通知的反例；我选择收藏回看，先验证回访，并保留用户控制和明确验收条件。';
  state.docs.prd+=' 用户范围是晚间阅读者，入口在资讯条目右侧，收藏后在列表回看；不默认启用定时任务。定义失败提示、重复收藏幂等、删除确认、埋点分母与回访率，同时比较晨间专栏和普通提醒。香港时区展示发布时间，资讯不足时说明来源范围。';
  state.tests=[{id:'case1',input:'打开资讯条目后收藏并回看',expected:'显示来源标题及原文链接',actual:'核对标题和原文链接一致',priority:'P1',status:'passed'}];
  const saved=await a.call('/news/training-state','PUT',{revision:0,state});assert.equal(saved.status,200);
  assert.equal((await a.call('/news/training-review','POST',{role:'mentor',message:'请核对我的收藏方案取舍',revision:1})).status,200);
  const receipt=await a.call('/news/training-submit','POST',{revision:1});assert.equal(receipt.status,200);assert.ok(receipt.data.submission.id);assert.equal(receipt.data.submission.revision,1);
  state.docs.retro+=' 下一版检验晚间回访率。';
  const revised=await a.call('/news/training-state','PUT',{revision:1,state});assert.equal(revised.status,200);assert.equal(revised.data.submissions.length,1);assert.equal(revised.data.submissions[0].stale,true);
  assert.equal((await a.call('/news/training-submit','POST',{revision:2})).status,422,'a review for the old draft cannot count for the revision');
 }finally{f.db.close();}
});

test('long prior role conversations remain bounded while preserving a real review of the current draft',async()=>{
 let payload;
 const f=await fixture({DEEPSEEK_API_KEY:'transport-only-test-key',NEWS_MODEL_FETCH:async(_url,options)=>{payload=JSON.parse(options.body);return new Response(JSON.stringify({model:'deepseek-flash',usage:{prompt_tokens:20,completion_tokens:10,total_tokens:30},choices:[{finish_reason:'stop',message:{role:'assistant',content:'我已核对当前作品，请先验证明确同意后的确认行为。'}}]}));}});
 try{
  const a=await f.register('news-history@example.test'),owner=(await a.call('/session')).data.user.id;
  await a.call('/news/training-state');
  for(let i=0;i<6;i++)await f.db.prepare('INSERT INTO news_training_reviews(id,user_id,role,message,reply,saved_revision,status,created_at) VALUES(?,?,?,?,?,?,?,?)').bind('history-'+i,owner,'mentor','旧讨论'.repeat(1000),'旧反馈'.repeat(3000),0,'succeeded',new Date(Date.now()+i).toISOString()).run();
  const result=await a.call('/news/training-review','POST',{role:'mentor',message:'请评审当前一期范围',revision:0});
  assert.equal(result.status,200);assert.ok(Buffer.byteLength(JSON.stringify(payload.messages),'utf8')<60000);
  assert.equal((await a.call('/news/training-state')).data.roleMessages.length,7,'original history must remain intact in storage');
 }finally{f.db.close();}
});
