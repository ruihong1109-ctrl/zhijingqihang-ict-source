import test from 'node:test';
import assert from 'node:assert/strict';
import {openLocalDatabase} from '../platform/local-db.mjs';
import {Storage} from '../platform/storage.mjs';
import {handleTransfer} from '../platform/transfer.mjs';
const catalog={TRANSFER_TASK:{id:'transfer-qa',version:1,title:'新情境',criteria:[{id:'evidence',label:'证据',description:'区分事实与假设。'}]}};
const response='我会先核对目标用户和现有资料。将通知的适用对象、截止日期和变更记录列入核查范围，资料缺失时明确追问，不把猜测当事实。然后用两组条件相同的测试任务比较方案，记录有效来源与失败情况，依据观察结果决定下一轮修改范围。';
test('transfer records keep user ownership, reject stale writes and never fabricate a diagnostic score',async()=>{
 const db=await openLocalDatabase(':memory:');const store=new Storage(db);
 try{
  for(const uid of ['alice','bob']){await store.run("INSERT INTO users(id,auth_provider,email,name,password_hash,created_at,updated_at) VALUES(?,'local',?,?,?,'2026-10-11','2026-10-11')",uid,uid+'@example.test',uid,'not-used');await store.enroll(uid);}
  const call=(userId,method,input)=>handleTransfer({store,userId,request:{method},input,catalog});
  const initial=await call('alice','GET');assert.equal(initial.submission,null);
  const saved=await call('alice','POST',{response,revision:0});assert.equal(saved.revision,1);assert.equal(saved.submission.feedback.scored,false);assert.equal(saved.submission.score,undefined);
  assert.equal((await call('bob','GET')).submission,null);
  await assert.rejects(call('alice','POST',{response:response+'旧版本',revision:0}),e=>e.code==='REVISION_CONFLICT');
  assert.equal((await call('alice','GET')).submission.response,response);
  assert.equal((await store.state('alice')).state.transfer.response,response);
  assert.equal((await db.prepare('SELECT count(*) n FROM diagnostics').first()).n,0);
  await assert.rejects(call('alice','POST',{response:'太短',revision:1}),e=>e.code==='INVALID_TRANSFER_RESPONSE');
  await assert.rejects(call('alice','POST',{response,revision:1,userId:'bob'}),e=>e.code==='INVALID_FIELDS');
 }finally{db.close();}
});
