import http from 'node:http';
import {PERSONAS,buildMessages} from './prompts.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {APPRENTICE_PROMPT_VERSION,validateApprenticeContext,buildApprenticeMessages,validateApprenticeResponse,responseBinding} from './apprentice-prompts.mjs';
const base=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
export const MIME_TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.avif':'image/avif','.mp3':'audio/mpeg','.m4a':'audio/mp4','.aac':'audio/aac','.wav':'audio/wav','.ogg':'audio/ogg','.opus':'audio/ogg','.webm':'video/webm','.mp4':'video/mp4','.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2'};
function json(res,code,obj){res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(obj));}
function fail(res,status,code,message,context={}){
 if(res.destroyed||res.writableEnded)return;
 json(res,status,{ok:false,mode:'local-rules',...context,error:{code,message}});
}
async function readJSON(req,maxBytes=65536){
 const declared=Number(req.headers['content-length']);
 if(declared>maxBytes){req.resume();throw Object.assign(new Error('请求体过长'),{code:'INPUT_TOO_LARGE',status:413});}
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>maxBytes)throw Object.assign(new Error('请求体过长'),{code:'INPUT_TOO_LARGE',status:413});chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('JSON 格式无效'),{code:'INVALID_REQUEST',status:400});}
}
async function readUpstreamJSON(response,maxBytes=32768){
 if(Number(response.headers.get('content-length'))>maxBytes)throw new Error('upstream size');
 const reader=response.body?.getReader();if(!reader)throw new Error('upstream body');
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maxBytes)throw new Error('upstream size');chunks.push(Buffer.from(value));}}
 catch(e){await reader.cancel().catch(()=>{});throw e;}
 finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
// Importing the module never opens a port; each integration test owns its loopback server.
export function createAppServer({env=process.env,fetchImpl=fetch,modelTimeoutMs=22000,rateLimit=60,rateWindowMs=60000,maxConcurrent=4}={}){
 const configured=Boolean(env.SIM_API_KEY&&env.SIM_MODEL);
 const pending=new Map(),completed=new Map(),rates=new Map();let lastSuccessAt=0;
 const timeout=Number.isFinite(modelTimeoutMs)&&modelTimeoutMs>0?Math.min(modelTimeoutMs,60000):22000;
 async function apprentice(req,res,u){
  const action=u.pathname.slice('/api/apprentice/'.length);
  if(!['status','chat','review'].includes(action))return fail(res,404,'NOT_FOUND','接口不存在');
  if(req.method!==(action==='status'?'GET':'POST'))return fail(res,405,'METHOD_NOT_ALLOWED','请求方法无效');
  if(action==='status')return json(res,200,{ok:true,configured,live:configured&&lastSuccessAt>0,
    mode:configured?'live':'local-rules',contentReviewAvailable:configured&&lastSuccessAt>0,
    lastSuccessAt:lastSuccessAt||null,promptVersion:APPRENTICE_PROMPT_VERSION});
  const origin=req.headers.origin;
  if(origin&&origin!==`http://${req.headers.host}`)return fail(res,403,'ORIGIN_NOT_ALLOWED','请求来源无效');
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return fail(res,415,'INVALID_CONTENT_TYPE','请使用 JSON 请求');
  const now=Date.now(),peer=req.socket.remoteAddress||'local';
  for(const [key,value] of rates)if(value.until<now)rates.delete(key);
  const rate=rates.get(peer)||{count:0,until:now+rateWindowMs};rate.count++;rates.set(peer,rate);
  if(rate.count>rateLimit){res.setHeader('retry-after',String(Math.max(1,Math.ceil((rate.until-now)/1000))));return fail(res,429,'RATE_LIMITED','请求太频繁，请稍后重试');}
  let c;
  try{c=validateApprenticeContext(await readJSON(req),action);}catch(e){return fail(res,e.status||400,e.code||'INVALID_REQUEST',e.message);}
  const association=responseBinding(c);
  if(!configured)return fail(res,503,'MODEL_UNCONFIGURED','未配置模型。输入已保留，可继续本地规则练习；开放文字待进一步审阅。',association);
  const endpoint=(env.SIM_API_BASE||'https://api.openai.com/v1').replace(/\/$/,'')+'/chat/completions';
  try{const parsed=new URL(endpoint);if(!['https:','http:'].includes(parsed.protocol)||
    (parsed.protocol==='http:'&&!['127.0.0.1','localhost','[::1]'].includes(parsed.hostname))||parsed.username||parsed.password)throw new Error();}
  catch{return fail(res,503,'MODEL_CONFIGURATION_INVALID','模型地址配置无效',association);}
  const key=`${c.runId}:${c.requestId}`;
  const signature=createHash('sha256').update(JSON.stringify({action,c})).digest('hex');
  for(const [id,value] of completed)if(value.until<now)completed.delete(id);
  const cached=completed.get(key);
  if(cached){if(cached.signature!==signature)return fail(res,409,'REQUEST_ID_REUSED','requestId 已用于另一份输入',association);return json(res,200,cached.result);}
  if(pending.has(key))return fail(res,409,'REQUEST_IN_PROGRESS','此请求仍在处理',association);
  if(pending.size>=maxConcurrent)return fail(res,429,'TOO_MANY_REQUESTS','同时请求过多，请稍后重试',association);
  const controller=new AbortController();pending.set(key,signature);let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeout);
  const cancel=()=>{if(!res.writableEnded)controller.abort();};res.on('close',cancel);
  try{
   const response=await fetchImpl(endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${env.SIM_API_KEY}`},
    body:JSON.stringify({model:env.SIM_MODEL,messages:buildApprenticeMessages(c,action),response_format:{type:'json_object'},max_tokens:action==='review'?1600:900}),signal:controller.signal});
   if(!response.ok){await response.body?.cancel().catch(()=>{});return fail(res,502,'MODEL_UNAVAILABLE','模型服务暂不可用，请重试或继续规则练习',association);}
   const data=await readUpstreamJSON(response),content=data.choices?.[0]?.message?.content;
   if(typeof content!=='string')throw new Error('upstream shape');
   const result={ok:true,mode:'live',...validateApprenticeResponse(content,c,action)};
   lastSuccessAt=Date.now();
   if(!res.destroyed&&!controller.signal.aborted){
    if(completed.size>=128)completed.delete(completed.keys().next().value);
    completed.set(key,{signature,result,until:Date.now()+30000});json(res,200,result);
   }
  }catch(e){
   if(res.destroyed)return;
   if(timedOut)return fail(res,504,'MODEL_TIMEOUT','模型请求超时，输入已保留，可重试或继续规则练习',association);
   return fail(res,502,e.code==='INVALID_MODEL_RESPONSE'?e.code:'MODEL_UNAVAILABLE',
    e.code==='INVALID_MODEL_RESPONSE'?'模型回复的格式、引用或版本无效，请重试':'模型服务暂不可用，请重试或继续规则练习',association);
  }finally{clearTimeout(timer);res.off('close',cancel);pending.delete(key);}
 }
 return http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/apprentice/'))return await apprentice(req,res,u);
 if(u.pathname==='/api/status')return json(res,200,{live:Boolean(env.SIM_API_KEY&&env.SIM_MODEL),mode:'local-demo'});
 if(u.pathname==='/api/chat'&&req.method==='POST'){
  if(!env.SIM_API_KEY||!env.SIM_MODEL)return json(res,503,{error:'未配置模型，使用情景演示。'});
  let raw='';for await(const c of req){raw+=c;if(raw.length>24000)return json(res,413,{error:'消息过长'});}
  const body=JSON.parse(raw);if(!Object.hasOwn(PERSONAS,body.role)||typeof body.message!=='string'||body.message.length>1800)return json(res,400,{error:'请求无效'});
  const messages=buildMessages(body);
  const endpoint=(env.SIM_API_BASE||'https://api.openai.com/v1').replace(/\/$/,'')+'/chat/completions';
  const r=await fetchImpl(endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${env.SIM_API_KEY}`},body:JSON.stringify({model:env.SIM_MODEL,messages,max_tokens:400}),signal:AbortSignal.timeout(22000)});
  if(!r.ok)return json(res,502,{error:'模型服务暂不可用'});const d=await r.json();const content=d.choices?.[0]?.message?.content;if(!content)return json(res,502,{error:'模型没有返回有效内容'});return json(res,200,{text:content.slice(0,1800)});
 }
 if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'method not allowed'});
 const p=path.resolve(base,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(base+path.sep))return json(res,403,{error:'forbidden'});
 const data=await fs.readFile(p);res.writeHead(200,{'content-type':MIME_TYPES[path.extname(p).toLowerCase()]||'application/octet-stream','cache-control':'no-cache','x-content-type-options':'nosniff'});res.end(req.method==='HEAD'?undefined:data);
 }catch(e){json(res,e.code==='ENOENT'?404:500,{error:e.code==='ENOENT'?'not found':'服务暂不可用'});}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const rawPort=process.env.PORT??process.env.SIM_PORT??'4318';const port=Number(rawPort);
 if(!/^\d+$/.test(rawPort)||!Number.isInteger(port)||port<0||port>65535){console.error('Invalid PORT');process.exitCode=1;}
 else{const server=createAppServer();server.on('error',e=>{console.error(`First Shift server failed: ${e.code||'SERVER_ERROR'}`);process.exitCode=1;});
  server.listen(port,'127.0.0.1',()=>console.log(`First Shift ready: http://127.0.0.1:${server.address().port}`));}
}
