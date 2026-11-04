import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePlatform } from '../platform/api.mjs';
import { openLocalDatabase } from '../platform/local-db.mjs';
const origin='http://localhost:4321';
function client(env){let cookie='',csrf='';return {async call(path,method='GET',body){const headers={cookie};if(method!=='GET')Object.assign(headers,{origin,'content-type':'application/json','x-csrf-token':csrf});const response=await handlePlatform(new Request(origin+'/api/platform'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const data=await response.json();if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];if(Object.hasOwn(data,'csrfToken'))csrf=data.csrfToken||'';return {status:response.status,data};}};}

test('optional course diagnosis records a skip, never a fabricated score, and survives later edits',async()=>{
 const db=await openLocalDatabase(':memory:'); const env={DB:db,AUTH_MODE:'local'}; const a=client(env);
 try{
  assert.equal((await a.call('/auth/register','POST',{email:'optional-test@example.test',name:'验收',password:'Safe-Testing-Only-2026!'})).status,200);
  assert.equal((await a.call('/courses/ai-pm/diagnostic/skip','POST',{})).status,404);
  await a.call('/enroll','POST',{courseId:'ai-pm'});
  const skipped=await a.call('/courses/ai-pm/diagnostic/skip','POST',{});
  assert.equal(skipped.status,200);
  const state=await a.call('/courses/ai-pm/state');
  assert.equal(state.data.state.diagnosticSkipped,true);
  assert.equal(state.data.state.pretest,undefined);
  assert.ok(state.data.requirements[0].checks.find(c=>c.code==='pretest').met);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM diagnostics').first()).n,0);
  const saved=await a.call('/courses/ai-pm/state','PUT',{revision:state.data.revision,state:{notes:'跳过前测后仍能正常记录项目笔记。'}});
  assert.equal(saved.status,200);
  assert.equal(saved.data.state.diagnosticSkipped,true);
  assert.equal((await a.call('/courses/ai-pm/diagnostic/skip','POST',{})).data.revision,saved.data.revision,'repeated skip is idempotent');
  assert.equal((await a.call('/courses/ai-pm/state','PUT',{revision:saved.data.revision,state:{diagnosticSkipped:false}})).status,422);
 }finally{db.close();}
});
