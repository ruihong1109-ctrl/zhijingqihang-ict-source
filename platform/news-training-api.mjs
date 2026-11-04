import {Storage,PlatformError,fail,id,now} from './storage.mjs';
import {createNewsTrainingState,validateNewsTrainingState,newsTrainingRequirements,evaluateNewsWork,buildNewsReviewContext} from './news-training.mjs';
import {callNewsModel} from './news-agent.mjs';
import {readNewsEvidence} from './news-store.mjs';

export const NEWS_TRAINING_ROUTES={
 '/news/training-state':['GET','PUT'],
 '/news/training-review':['POST'],
 '/news/training-submit':['POST'],
};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
function fields(input,allowed){if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!allowed.includes(k)))fail(422,'INVALID_FIELDS','请求含有不允许的字段。');}
function revision(value){if(!Number.isSafeInteger(value)||value<0)fail(422,'INVALID_REVISION','请提供有效的存档版本。');}
const parsed=value=>value?JSON.parse(value):null;
async function trainingRow(store,userId){
 const stamp=now();
 await store.run('INSERT INTO news_training(user_id,state_json,created_at,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO NOTHING',userId,JSON.stringify(createNewsTrainingState()),stamp,stamp);
 return store.one('SELECT * FROM news_training WHERE user_id=?',userId);
}
export async function newsRuntimeEvidence(store,userId){
 return readNewsEvidence({env:{DB:store.db},userId,limit:40});
}
async function snapshot(store,userId){
 const row=await trainingRow(store,userId),state=parsed(row.state_json);
 const [runtimeEvidence,reviews,submissions]=await Promise.all([
  newsRuntimeEvidence(store,userId),
  store.all('SELECT id,role,message,reply,status,saved_revision AS revision,model_json,trace_json,error_json,created_at AS createdAt FROM news_training_reviews WHERE user_id=? ORDER BY created_at,id LIMIT 100',userId),
  store.all('SELECT id,saved_revision AS revision,feedback_json,created_at AS createdAt FROM news_training_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 20',userId),
 ]);
 // A reader may observe a source item without generating a model brief.
 if(state.trial.itemId&&!runtimeEvidence.items.some(item=>item.id===state.trial.itemId)){
  const item=await store.one('SELECT id,source_id AS sourceId,url,title,excerpt,published_at AS publishedAt FROM news_items WHERE id=?',state.trial.itemId);
  if(item)runtimeEvidence.items.push(item);
 }
 return {caseId:'ai-news-assistant',schemaVersion:1,state,revision:row.revision,updatedAt:row.updated_at,
  roleMessages:reviews.map(({model_json,trace_json,error_json,...r})=>({...r,runId:r.id,model:parsed(model_json),trace:parsed(trace_json),error:parsed(error_json)})),
  submissions:submissions.map(({feedback_json,...s})=>({...s,feedback:parsed(feedback_json),stale:s.revision!==row.revision})),
  runtimeEvidence,requirements:newsTrainingRequirements(state,runtimeEvidence),feedback:evaluateNewsWork(state,runtimeEvidence)};
}
/** Parent dispatch supplies the authenticated user and enforces origin/CSRF/body limits. */
export async function handleNewsTraining({request,path,env,user,input}){
 const store=new Storage(env.DB),userId=user.id;
 try{
  if(request.method==='GET')return json(await snapshot(store,userId));
  if(path==='/news/training-state'){
   fields(input,['state','revision']);revision(input.revision);
   const state=validateNewsTrainingState(input.state),row=await trainingRow(store,userId);
   if(row.revision!==input.revision)fail(409,'REVISION_CONFLICT','草稿已在另一页面更新，请先读取新版本再合并。');
   const result=await store.run('UPDATE news_training SET state_json=?,revision=revision+1,updated_at=? WHERE user_id=? AND revision=?',JSON.stringify(state),now(),userId,input.revision);
   if(result.meta.changes!==1)fail(409,'REVISION_CONFLICT','草稿已在另一页面更新，请先读取新版本再合并。');
   return json(await snapshot(store,userId));
  }
  fields(input,path==='/news/training-review'?['role','message','revision']:['revision']);revision(input.revision);
  const current=await snapshot(store,userId);
  if(current.revision!==input.revision)fail(409,'REVISION_CONFLICT','请先保存并刷新当前草稿，再进行评审或提交。');
  if(path==='/news/training-review'){
   if(typeof input.message!=='string'||!input.message.trim())fail(422,'INVALID_INPUT','请写下要与同事讨论的问题。');
   const context=buildNewsReviewContext({state:current.state,role:input.role,message:input.message,runtimeEvidence:current.runtimeEvidence});
   await store.reserveAI(userId,env);
   const reviewId=id(),createdAt=now();
   await store.run('INSERT INTO news_training_reviews(id,user_id,role,message,saved_revision,status,created_at) VALUES(?,?,?,?,?,?,?)',reviewId,userId,input.role,input.message,input.revision,'running',createdAt);
   try{
    const excerpt=(value,max)=>value.length>max?value.slice(0,max)+'\n[历史节选；完整内容保留在账户记录中]':value;
    const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
    const history=[],base=[{role:'system',content:context.system},{role:'user',content:context.user}];
    for(const old of current.roleMessages.filter(m=>m.role===input.role&&m.status==='succeeded').slice(-6).reverse()){
     const pair=[{role:'user',content:excerpt(old.message,700)},{role:'assistant',content:excerpt(old.reply,1200)}];
     if(bytes([...base,...pair,...history])>56000)break;
     history.unshift(...pair);
    }
    const output=await callNewsModel({env,json:false,messages:[{role:'system',content:context.system},...history,{role:'user',content:context.user}]});
    const reply=output.content?.trim();if(!reply||reply.length>10000)fail(502,'MODEL_OUTPUT_INVALID','同事评审没有返回有效内容，请重试。');
    await store.run('UPDATE news_training_reviews SET reply=?,status=?,model_json=?,trace_json=? WHERE id=? AND user_id=?',reply,'succeeded',JSON.stringify({provider:'deepseek',model:output.model,usage:output.usage}),JSON.stringify(output.trace),reviewId,userId);
    const after=await snapshot(store,userId);
    return json({reply,run:{id:reviewId,status:'succeeded',provider:'deepseek',model:output.model,createdAt,revision:input.revision,stale:after.revision!==input.revision},roleMessages:after.roleMessages});
   }catch(error){
    const safe=error?.code&&error?.status?{code:error.code,message:error.message}:{code:'MODEL_REVIEW_FAILED',message:'同事评审暂时不可用，请保留草稿并重试。'};
    await store.run('UPDATE news_training_reviews SET status=?,error_json=?,trace_json=? WHERE id=? AND user_id=?','failed',JSON.stringify(safe),JSON.stringify(error?.trace??[]),reviewId,userId);
    return json({error:safe,run:{id:reviewId,status:'failed',createdAt}},error?.status??502);
   }
  }
  const missing=current.requirements.flatMap(r=>r.missing);
  if(!current.runtimeEvidence.items.some(item=>item.id===current.state.trial.itemId))missing.push('试用记录须指向本次真实读取的资讯');
  if(!current.roleMessages.some(m=>m.status==='succeeded'&&m.revision===current.revision))missing.push('至少完成一次针对当前作品的真实同事评审');
  if(current.feedback.blockingTests.length)missing.push('P0问题尚未通过复测');
  if(current.state.choice==='scheduled'&&!current.feedback.execution.manual)missing.push('定时方案需要成功的立即试运行记录');
  if(missing.length)fail(422,'NEWS_EVIDENCE_INCOMPLETE','作品还缺少必要的过程依据。',{missing:[...new Set(missing)]});
  await store.run('INSERT INTO news_training_submissions(id,user_id,saved_revision,snapshot_json,feedback_json,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,saved_revision) DO NOTHING',id(),userId,current.revision,JSON.stringify(current),JSON.stringify(current.feedback),now());
  const submitted=await snapshot(store,userId);
  return json({...submitted,submission:submitted.submissions.find(s=>s.revision===current.revision)});
 }catch(error){
  if(error instanceof PlatformError||error?.code&&error?.status)return json({error:{code:error.code,message:error.message,...(error.details?{details:error.details}:{})}},error.status);
  return json({error:{code:'NEWS_TRAINING_UNAVAILABLE',message:'实训记录暂时不可用，请保留输入后重试。'}},503);
 }
}
