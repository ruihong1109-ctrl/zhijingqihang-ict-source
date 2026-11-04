import {NewsError,fail,iso,text,fingerprint} from './news-core.mjs';
export const NEWS_SOURCES=Object.freeze([
 {id:'arxiv-ai',name:'arXiv Artificial Intelligence',kind:'research',url:'https://rss.arxiv.org/rss/cs.AI',homepage:'https://arxiv.org/list/cs.AI/recent'},
 {id:'huggingface',name:'Hugging Face 官方博客',kind:'product-and-engineering',url:'https://huggingface.co/blog/feed.xml',homepage:'https://huggingface.co/blog'},
]);
const getSource=id=>NEWS_SOURCES.find(s=>s.id===id)??fail('INVALID_SOURCE',422,'资讯源不在许可范围。');
export function safeSourceURL(value,sourceId,{feed=false}={}) {
 const source=getSource(sourceId);let url;try{url=new URL(value);}catch{fail('SOURCE_URL_BLOCKED',422,'来源链接格式无效。');}
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash||url.search)fail('SOURCE_URL_BLOCKED',422,'只允许许可资讯源的HTTPS链接。');
 const valid=feed?url.href===source.url:sourceId==='huggingface'?url.hostname==='huggingface.co'&&/^\/blog\/[A-Za-z0-9_/-]+$/.test(url.pathname):url.hostname==='arxiv.org'&&/^\/(?:abs|html)\/\d{4}\.\d{4,5}(?:v\d+)?$/.test(url.pathname);
 if(!valid)fail('SOURCE_URL_BLOCKED',422,'链接超出许可资讯源的阅读范围。');
 return url.href;
}
const decode=value=>value.replace(/&(?:amp|lt|gt|quot|apos|#39|#\d+|#x[a-f0-9]+);/gi,entity=>{
 const names={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"};if(names[entity])return names[entity];
 const num=entity.startsWith('&#x')?parseInt(entity.slice(3,-1),16):parseInt(entity.slice(2,-1),10);return Number.isFinite(num)&&num>0&&num<0x110000?String.fromCodePoint(num):'';
});
export function plainText(value,max=8000) {return decode(String(value??'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<(script|style|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim().slice(0,max);}
function tag(block,name){const pattern=name.replace(':','\\:');return block.match(new RegExp(`<${pattern}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${pattern}>`,'i'))?.[1]??'';}
export function parseFeed(xml,sourceId) {
 getSource(sourceId);if(typeof xml!=='string'||xml.length>1500000||/<!ENTITY|<!DOCTYPE/i.test(xml))fail('SOURCE_FORMAT_INVALID',502,'资讯源返回了不支持的XML。');
 const blocks=xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>|<entry(?:\s[^>]*)?>[\s\S]*?<\/entry>/gi)??[];
 const seen=new Set(),items=[];
 for(const block of blocks.slice(0,150)) {
  let link=plainText(tag(block,'link'),2000)||block.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1]||plainText(tag(block,'guid'),2000);
  // RSS arXiv occasionally publishes HTTP canonical links; normalize only the known publisher.
  if(sourceId==='arxiv-ai'&&/^http:\/\/arxiv\.org\//.test(link))link=link.replace('http:','https:');
  let url;try{url=safeSourceURL(link,sourceId);}catch{continue;}
  const date=plainText(tag(block,'pubDate')||tag(block,'dc:date')||tag(block,'published')||tag(block,'updated'),100);
  if(!date||!Number.isFinite(new Date(date).getTime())||seen.has(url))continue;
  const title=plainText(tag(block,'title'),500);if(!title)continue;seen.add(url);
  const excerpt=plainText(tag(block,'description')||tag(block,'summary')||tag(block,'content'),2500);
  items.push({id:`${sourceId}:${new URL(url).pathname.replace(/^\/(?:blog|abs|html)\//,'')}`,sourceId,title,url,publishedAt:iso(date),excerpt});
 }
 return items;
}
export async function boundedFetch(url,{env={},sourceId,feed=false,fetchImpl,limit=1500000}={}) {
 safeSourceURL(url,sourceId,{feed});const fetcher=fetchImpl??env.NEWS_FETCH??globalThis.fetch;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try {
  const response=await fetcher(url,{redirect:'manual',signal:controller.signal,headers:{accept:feed?'application/rss+xml,application/atom+xml,application/xml':'text/html', 'user-agent':'FirstShiftNewsTraining/1.0 (public educational source reader)'}});
  if(response.status>=300&&response.status<400)fail('SOURCE_REDIRECT_BLOCKED',502,'资讯源重定向未被执行。');
  if(!response.ok)fail('SOURCE_UNAVAILABLE',502,`资讯源暂时无法读取（HTTP ${response.status}）。`);
  if(Number(response.headers.get('content-length'))>limit)fail('SOURCE_TOO_LARGE',502,'资讯源内容超过读取上限。');
  const reader=response.body?.getReader();if(!reader)fail('SOURCE_FORMAT_INVALID',502,'资讯源没有可读取正文。');
  const chunks=[];let count=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>limit){await reader.cancel();fail('SOURCE_TOO_LARGE',502,'资讯源内容超过读取上限。');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(count);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return new TextDecoder().decode(bytes);
 } catch(e){if(e instanceof NewsError)throw e;throw new NewsError(controller.signal.aborted?'SOURCE_TIMEOUT':'SOURCE_UNAVAILABLE',502,'公开资讯源读取失败，请稍后重试。');}finally{clearTimeout(timer);}
}
export async function searchNews({env={},topic='AI',windowHours=24,sourceIds=NEWS_SOURCES.map(s=>s.id),now=new Date(),trace=[],fetchImpl}={}) {
 text(topic,100);if(!Number.isInteger(windowHours)||windowHours<1||windowHours>168)fail('INVALID_WINDOW',422,'资讯窗口须为1至168小时。');
 if(!Array.isArray(sourceIds)||!sourceIds.length||sourceIds.length>2||sourceIds.some(id=>!NEWS_SOURCES.some(s=>s.id===id)))fail('INVALID_SOURCE',422,'资讯源不在许可范围。');
 const to=iso(now),from=iso(new Date(to).getTime()-windowHours*3600000);let items=[],successful=0;
 for(const sourceId of [...new Set(sourceIds)]) {
  const source=getSource(sourceId),at=new Date().toISOString();
  try {
   const xml=await boundedFetch(source.url,{env,sourceId,feed:true,fetchImpl});
   const rows=parseFeed(xml,sourceId);successful++;
   trace.push({type:'tool',tool:'search_news',status:'success',sourceId,url:source.url,startedAt:at,finishedAt:new Date().toISOString(),count:rows.length,window:{from,to},contentHash:await fingerprint({xml})});items.push(...rows);
  }catch(e){trace.push({type:'tool',tool:'search_news',status:'failed',sourceId,url:source.url,startedAt:at,finishedAt:new Date().toISOString(),error:{code:e.code??'SOURCE_UNAVAILABLE',message:e.message}});}
 }
 if(!successful)throw new NewsError('SOURCES_UNAVAILABLE',502,'当前许可资讯源均读取失败。',trace);
 const broad=/^(?:AI|人工智能|AI新闻|AI资讯|AI产品|AI产品新闻)$/i.test(topic.trim());
 const terms=topic.toLowerCase().split(/[\s，,、]+/).filter(Boolean);
 items=items.filter(item=>item.publishedAt>=from&&item.publishedAt<=to&&(broad||terms.some(term=>(item.title+' '+item.excerpt).toLowerCase().includes(term))));
 items=[...new Map(items.map(i=>[i.url,i])).values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,20);
 if(env.DB)await env.DB.batch(items.map(i=>env.DB.prepare('INSERT INTO news_items(id,source_id,url,title,excerpt,published_at,fetched_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET title=excluded.title,excerpt=excluded.excerpt,published_at=excluded.published_at,fetched_at=excluded.fetched_at').bind(i.id,i.sourceId,i.url,i.title,i.excerpt,i.publishedAt,to)));
 return {items,trace,window:{from,to,hours:windowHours,timezone:'Asia/Hong_Kong'},insufficient:items.length<3};
}
export async function readNews({env={},item,trace=[],fetchImpl}={}) {
 const url=safeSourceURL(item.url,item.sourceId),at=new Date().toISOString();
 try {
  const html=await boundedFetch(url,{env,sourceId:item.sourceId,fetchImpl,limit:2000000});
  const content=plainText(html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]??html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1]??html,8000);
  if(!content)fail('SOURCE_EMPTY',502,'原文没有可读取正文。');
  trace.push({type:'tool',tool:'read_news',status:'success',sourceId:item.sourceId,itemId:item.id,url,startedAt:at,finishedAt:new Date().toISOString(),chars:content.length,contentHash:await fingerprint({content})});return {...item,content};
 }catch(e){trace.push({type:'tool',tool:'read_news',status:'failed',sourceId:item.sourceId,itemId:item.id,url,startedAt:at,finishedAt:new Date().toISOString(),error:{code:e.code??'SOURCE_UNAVAILABLE',message:e.message}});return {...item,content:item.excerpt,readingStatus:'feed_excerpt_only'};}
}
