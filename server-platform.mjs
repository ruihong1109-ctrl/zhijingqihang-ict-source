import { pipeline } from 'node:stream/promises';
import { createServer } from 'node:http';
import { open, realpath, stat } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { handlePlatform } from './platform/api.mjs';
import { openLocalDatabase } from './platform/local-db.mjs';
import {startNewsScheduler} from './platform/news-scheduler.mjs';

const root=dirname(fileURLToPath(import.meta.url));
const pageAliases=new Map([['/','platform.html'],['/platform-news','platform-news.html'],['/platform-news/','platform-news.html']]);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.mp4':'video/mp4','.mp3':'audio/mpeg'};
const error=(status,message)=>new Response(message,{status,headers:{'content-type':'text/plain; charset=utf-8','x-content-type-options':'nosniff','cache-control':'no-store'}});

/** Environment is supplied by Node --env-file/process.env, never parsed from a file here. */
export async function createPlatformServer({ env = process.env, dbPath = resolve(root,'.tmp/platform.sqlite') } = {}) {
  const ownedDB=!env.DB;
  const db=env.DB??await openLocalDatabase(dbPath);
  // Local server never trusts a dispatch identity header, even with an accidental sites env.
  const runtime={...env,DB:db,AUTH_MODE:'local'};
  const dist=await realpath(resolve(root,'dist'));
  const server=createServer(async(req,res)=>{
    try {
      let pathname;
      try { pathname=decodeURIComponent((req.url??'/').split('?')[0]); }
      catch { throw error(400,'路径编码无效。'); }
      if (pathname.includes('\\')||pathname.includes('\u0000')||pathname.split('/').some(p=>p==='..')) throw error(400,'路径无效。');
      const host=req.headers.host;
      if (!host||! /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host)) throw error(400,'主机无效。');
      const url=new URL(req.url??'/',`http://${host}`);
      let response;
      if (url.pathname==='/api/platform'||url.pathname.startsWith('/api/platform/')) {
        const headers=new Headers();
        for (const [key,value] of Object.entries(req.headers)) if(value!==undefined&&!key.startsWith('oai-authenticated-')) headers.set(key,Array.isArray(value)?value.join(','):value);
        const init={method:req.method,headers};
        if(!['GET','HEAD'].includes(req.method)) {init.body=req;init.duplex='half';}
        response=await handlePlatform(new Request(url,init),runtime,{});
      } else {
        if(!['GET','HEAD'].includes(req.method)) throw error(405,'此资源只允许读取。');
        const relative=pageAliases.get(pathname)??pathname.slice(1);
        if(!relative||relative.split('/').some(p=>p.startsWith('.'))) throw error(404,'资源不存在。');
        const requested=resolve(dist,relative);
        if(!requested.startsWith(dist+sep)) throw error(400,'路径无效。');
        let target;
        try { target=await realpath(requested); } catch { throw error(404,'资源不存在。'); }
        if(!target.startsWith(dist+sep)) throw error(403,'资源不允许访问。');
        if(!(await stat(target)).isFile()) throw error(404,'资源不存在。');
        const mime=types[extname(target).toLowerCase()];
        if(!mime) throw error(404,'资源不存在。');
        const file=await open(target,'r');
        try {
          const {size}=await file.stat();
          res.writeHead(200,{'content-type':mime,'content-length':size,'x-content-type-options':'nosniff','cache-control':'no-cache','referrer-policy':'same-origin'});
          if(req.method==='HEAD'||size===0) res.end();
          else await pipeline(file.createReadStream({end:size-1,autoClose:false}),res);
        } finally {
          await file.close();
        }
        return;
      }
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (problem) {
      if(res.destroyed||res.headersSent){res.destroy();return;}
      const response=problem instanceof Response?problem:error(500,'服务暂时不可用。');
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
    }
  });
  server.requestTimeout=65000;
  server.headersTimeout=15000;
  const schedulerEnabled=String(env.NEWS_SCHEDULER_ENABLED??'false')==='true';
  const stopScheduler=schedulerEnabled?startNewsScheduler({env:runtime,intervalMs:Number(env.NEWS_SCHEDULER_INTERVAL_MS??15000),onError:error=>console.error(error.code)}):null;
  server.on('close',async()=>{if(stopScheduler)await stopScheduler();if(ownedDB)db.close();});
  return server;
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const port=Number(process.env.PORT??4319);
  if(!Number.isInteger(port)||port<1||port>65535) throw new Error('Invalid PORT');
  const server=await createPlatformServer();
  server.listen(port,'127.0.0.1',()=>console.log(`职场前传 v12：http://127.0.0.1:${port}/platform.html`));
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close());
}
