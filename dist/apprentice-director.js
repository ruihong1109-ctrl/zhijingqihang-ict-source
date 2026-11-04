import {SCENES_V09,S04_FACT_CHECK,SCENE_CHARACTERS,NARRATIVE_ASSETS} from './apprentice-scene-data.js';
import {currentTest,passedTest} from './apprentice-documents.js';

const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const textValue=value=>typeof value==='string'?value:typeof value==='number'?String(value):'';
const short=(value,max=110)=>{const str=textValue(value).trim();return str.length>max?str.slice(0,max)+'…':str;};
const decision=value=>typeof value==='string'||typeof value==='boolean'?value:value?.value??value?.chosenValue??'';
const fields=(run,id)=>run.artifacts?.[id]?.fields??{};
const firstText=values=>values.map(textValue).find(value=>value.trim())??'';

// Read actual current-version evidence only; a fixed flag or a stale retest cannot grant a release line.
function retestStatus(run) {
  if(!run.prototype||!run.tests)return {ready:false,pending:'公告任务绑定、已有草稿保护',count:0};
  const binding=passedTest(run,'binding'),draft=passedTest(run,'draft-protection');
  const unresolved=Object.keys(run.tests).some(id=>!['deadline','binding','draft-protection'].includes(id)&&run.tests[id]?.report?.priority==='P0'&&!currentTest(run,id)?.passed);
  return {ready:binding&&draft&&!unresolved,pending:[!binding?'公告任务绑定':'',!draft?'已有草稿保护':'',unresolved?'未解决的阻塞项':''].filter(Boolean).join('、'),count:['deadline','binding','draft-protection'].filter(id=>passedTest(run,id)).length};
}

function context(profile,run) {
  const strategy=decision(run.decisions?.strategy)||run.prototype?.strategy||'';
  const development=run.decisions?.development;
  const draftProtection=development?.draftProtection||decision(run.decisions?.draftProtection)||'';
  const protectionText=firstText([fields(run,'D02').interaction,fields(run,'D02').draftProtection]);
  const learning=run.facts?.learning??{};
  const calculation=learning.labResult;
  const calculationCurrent=!!calculation?.ok&&learning.calculatedRevision===run.facts?.budgetRevision&&['material','snack','reserve'].every(k=>String(learning.lab?.[k]??'').trim()!==''&&Number(learning.lab[k])===calculation.items?.[k]);
  const total=calculationCurrent?calculation.total:undefined;
  const ready=calculationCurrent&&calculation.withinBudget;
  const retests=retestStatus(run);
  return {
    playerName:textValue(profile?.name).trim()||'新同学',
    strategy:strategy==='task-cards'||strategy==='persistent-examples'?strategy:'',
    strategyLabel:strategy==='task-cards'?'常驻任务卡片':strategy==='persistent-examples'?'常驻示例入口':'尚未确认的入口',
    draftProtection:draftProtection==='confirm-replace'||draftProtection==='new-draft'?draftProtection:'',
    draftProtectionLabel:draftProtection==='confirm-replace'?'替换前由用户确认':'保留原文，另开草稿',
    documentProtection:/草稿|原文|覆盖|替换/.test(protectionText),
    draft:short(run.prototype?.draft),
    previewTitle:short(run.prototype?.title??run.prototype?.panelTitle??fields(run,'D02').title??run.prototype?.entries?.[0]?.title)||'校园助手 · 入口方案',
    previewEntries:run.prototype?.entries??[],
    versionLabel:run.prototype?.version!==undefined?'候选版本 '+textValue(run.prototype.version):'候选版本',
    dynamicSort:development?.dynamicSort===true||decision(run.decisions?.dynamicSort)===true||decision(run.decisions?.dynamicSort)==='included',
    budgetReady:ready,
    budgetLine:ready?`这次合计${total}元，剩余${600-total}元。你调整后的费用已经对上预算了。`:Number.isFinite(total)&&total>600?`这次合计${total}元，超出${total-600}元。看看哪项可以调整，再核算一次。`:run.facts?.budgetRevision>0?'费用改了，请重新核算。用现在的三项数字计算，再检查是否在六百元以内。':'原方案三项是240、270、150元，合计660元，多了六十元。先看你的清单，修改后再核算。',
    v1Saved:run.artifacts?.notes?.saved===true,
    releaseReady:retests.ready,pendingTests:retests.pending||'当前版本的实际测试记录',retestedCount:retests.count,
    artifactExcerpt:short(firstText([fields(run,'D01').observations,fields(run,'D01').hypothesis,fields(run,'D02').goal,fields(run,'D03').reflection,run.answers?.reflection])),
  };
}

export function getScene(sceneId,{profile,run={},taskId}={}) {
  if(!Object.hasOwn(SCENES_V09,sceneId))return null;
  const raw=SCENES_V09[sceneId];
  if(!raw)return null;
  run=run??{};
  const effectiveTask=taskId??run.currentTaskId;
  const factCheck=sceneId==='S04'&&effectiveTask==='C00.fact-check';
  const c=context(profile,run??{});
  const templates=factCheck?S04_FACT_CHECK:raw.beats;
  return {...raw,
    segmentId:sceneId==='S04'?`S04:${factCheck?'C00.fact-check':'C00.components'}`:sceneId,
    title:factCheck?'这句有材料支持吗？':raw.title,
    exitAction:factCheck?'打开材料，标记待确认':raw.exitAction,
    summary:factCheck?'没有预约记录，将已预约改为待确认，保存检查便笺。':raw.summary,
    presentCharacters:[...raw.presentCharacters],
    beats:templates.map((b,index)=>({...b,id:`${sceneId}-${factCheck?'fact-':''}${index+1}`,text:(typeof b.text==='function'?b.text(c):b.text).replaceAll('{playerName}',c.playerName),presentCharacters:[...(b.presentCharacters??raw.presentCharacters)]})),
  };
}

function assetHTML(id,className,alt='') {
  const a=NARRATIVE_ASSETS[id];
  if(!a)return '';
  const person=id.startsWith('CH');
  return `<img class="${className}" src="assets/narrative/${escapeHTML(a.file)}" ${a.fallback?`data-scene-fallback="${escapeHTML(a.fallback)}"`:''} alt="${escapeHTML(alt)}" width="${person?1024:1672}" height="${person?1536:941}" decoding="async" ${person?'':'fetchpriority="high"'}>`;
}
function propHTML(prop,c,run) {
  if(!prop)return '';
  let title='',body='';
  switch(prop){
    case 'badge':title='AI 产品组';body=`<strong>${escapeHTML(c.playerName)}</strong><span>AI 产品实习生 · 带教林岚</span>`;break;
    case 'door':title='第一天';body='<span>走进 AI 产品组</span>';break;
    case 'budget':title='活动费用';body='<dl><div><dt>物料</dt><dd>240 元</dd></div><div><dt>茶点</dt><dd>270 元</dd></div><div><dt>机动</dt><dd>150 元</dd></div></dl><span>原方案 · 20人 / 600元 / 2小时</span>';break;
    case 'context':title='上下文';body='<span>20 人 · 600 元 · 2 小时</span>';break;
    case 'model':title='模型';body='<span>组织方案 · 判断下一步</span>';break;
    case 'loop':title='Agent 的检查过程';body='<ol><li>读目标</li><li>用工具</li><li>看结果</li><li>再调整</li></ol>';break;
    case 'reservation':title='原方案的一句话';body='<q>周六活动室已经订好</q><span>证据：未提供预约记录</span>';break;
    case 'projection':title=c.previewTitle;body=`<strong>${escapeHTML(c.strategyLabel)}</strong><ul class="v9-scene-preview-entries">${c.previewEntries.map(entry=>`<li><b>${escapeHTML(short(entry.title,70))}</b><span>${escapeHTML(short(entry.result,90))}</span></li>`).join('')}</ul><span>${escapeHTML(short(fields(run,'D01').observations)||'D01 依据：尚未写入本次问题分析')}</span><span>${escapeHTML(short(fields(run,'D02').goal)||'D02 目标：尚未写入本次需求说明')}</span>`;break;
    case 'schedule':title='本期研发容量 · 3 日';body='<dl><div><dt>入口与绑定</dt><dd>1.5 日</dd></div><div><dt>草稿保护</dt><dd>0.5 日</dd></div><div><dt>联调验收</dt><dd>1 日</dd></div></dl>'+ (c.dynamicSort?'<span>动态排序另需 1.5 日 · 合计 4.5 日</span>':'<span>基础范围合计 3 日</span>');break;
    case 'draft':title='当前草稿';body=`<q>${escapeHTML(c.draft||'先在原型中写下一段内容')}</q><span>${escapeHTML(c.draftProtection?c.draftProtectionLabel:'待确认保护方式')}</span>`;break;
    case 'capabilities':title='第一版之后';body='<span>活动方案 · 学习计划 · 公告整理</span><span>第一版便笺留在工位文件夹</span>';break;
    case 'user-message':title='用户来信';body='<q>原来它还能帮我做这个？</q>';break;
    case 'evidence':title='同一份使用记录';body='<span>50条中34条 · 100条中14条</span><strong>48 / 150 = 32%</strong><span>单位：提问条数</span>';break;
    case 'release-record':title='当前版发布核对';body=`<span>${escapeHTML(c.releaseReady?'已找到当前版两项复测记录':'待复测：'+c.pendingTests)}</span>`;break;
    case 'artifacts':title='本次工作记录';body=c.artifactExcerpt?`<q>${escapeHTML(c.artifactExcerpt)}</q>`:'<span>打开本次原文、修改与测试记录</span>';break;
    case 'candidate':title=c.versionLabel;body=`<span>${escapeHTML(c.strategy?c.strategyLabel:'按原材料检查输出')}</span>`;break;
    case 'test-note':title='走查便笺';body='<span>操作步骤 · 预期 · 实际 · 版本</span>';break;
    case 'folder':title='我的工位';body='<span>项目便笺 · 同事约定 · 测试记录</span>';break;
    case 'interview':title='受访同学 · 小宇';body='<span>社团活动安排要交给同学执行</span>';break;
    case 'scope':title='第一版边界';body='<span>缺输入先问 · 预约付款由人确认</span>';break;
    case 'v1-preview':title='校园助手 · 第一版';body='<span>流程 · 分工 · 费用</span>';break;
    default:title='项目便笺';body='<span>保留这次检查与确认的记录</span>';
  }
  return `<aside class="v9-scene-prop" data-scene-prop="${escapeHTML(prop)}" aria-label="${escapeHTML(title)}"><h2>${escapeHTML(title)}</h2>${body}</aside>`;
}

export function renderScene({sceneId,beat=0,profile,run={},taskId}={}) {
  const scene=getScene(sceneId,{profile,run,taskId});
  if(!scene)return '<section id="current-task" tabindex="-1" class="v9-scene v9-scene-unavailable"><h1>这段场景暂时没有找到</h1><p>回到当前工作，材料和输入仍在原处。</p><button type="button" data-scene-skip>回到当前工作</button></section>';
  const cursor=Number.isFinite(Number(beat))?Math.max(0,Math.min(scene.beats.length-1,Math.floor(Number(beat)))):0;
  const current=scene.beats[cursor],speaker=SCENE_CHARACTERS[current.speakerId]??SCENE_CHARACTERS.narrator;
  const characterAsset=speaker.expressions[current.expression]??speaker.expressions.neutral;
  const last=cursor===scene.beats.length-1,c=context(profile,run??{});
  return `<section id="current-task" tabindex="-1" class="v9-scene" data-scene-id="${escapeHTML(scene.id)}" data-scene-segment="${escapeHTML(scene.segmentId)}" data-scene-beat="${cursor}" data-scene-last="${last}" data-scene-speaker="${escapeHTML(current.speakerId)}" data-scene-expression="${escapeHTML(current.expression)}" data-scene-background="${escapeHTML(current.backgroundAsset??scene.backgroundAsset)}" data-scene-transition="${escapeHTML(current.transition)}" aria-labelledby="v9-scene-title">
    ${assetHTML(current.backgroundAsset??scene.backgroundAsset,'v9-scene-background')}
    <div class="v9-scene-shade" aria-hidden="true"></div>
    <header class="v9-scene-heading"><h1 id="v9-scene-title">${escapeHTML(scene.title)}</h1><p><time>${escapeHTML(scene.time)}</time><span>${escapeHTML(scene.place)}</span></p></header>
    <button type="button" class="v9-scene-skip" data-scene-skip>跳过这段过场</button>
    <div class="v9-scene-visual">${propHTML(current.prop,c,run??{})}${characterAsset?assetHTML(characterAsset,'v9-scene-person',`${speaker.name} · ${speaker.role}`):''}</div>
    <section class="v9-scene-dialogue" aria-label="当前对白" aria-live="polite" aria-atomic="true">
      <div class="v9-scene-speaker"><div><strong>${escapeHTML(speaker.name)}</strong><span>${escapeHTML(speaker.role)}</span></div><span aria-label="第${cursor+1}句，共${scene.beats.length}句">${cursor+1} / ${scene.beats.length}</span></div>
      <p class="v9-scene-line">${escapeHTML(current.text)}</p>
      <div class="v9-scene-actions"><button type="button" data-scene-back ${cursor===0?'disabled':''}>上一句</button><span class="v9-scene-key-hint">按自己的节奏阅读</span><button type="button" class="v9-scene-primary" data-scene-next>${escapeHTML(last?scene.exitAction:'下一句')}</button></div>
    </section>
    <p class="v9-scene-summary">当前目标：${escapeHTML(scene.summary)}</p>
  </section>`;
}

const motionHistory=new WeakMap();
export function installSceneMotion(container,{reducedMotion=false}={}) {
  if(!container?.querySelector)return ()=>{};
  const root=container.matches?.('.v9-scene')?container:container.querySelector('.v9-scene');
  if(!root)return ()=>{};
  const doc=root.ownerDocument,win=doc?.defaultView;
  const media=win?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const previous=motionHistory.get(container)??{};
  const now={scene:root.dataset.sceneSegment,background:root.dataset.sceneBackground,speaker:root.dataset.sceneSpeaker,expression:root.dataset.sceneExpression,prop:root.querySelector('[data-scene-prop]')?.dataset.sceneProp};
  motionHistory.set(container,now);
  const animations=[],listeners=[];let disposed=false;
  const listen=(target,event,fn,options)=>{target?.addEventListener?.(event,fn,options);listeners.push(()=>target?.removeEventListener?.(event,fn,options));};
  const finish=()=>animations.forEach(a=>{try{a.finish();}catch{a.cancel();}});
  const reduce=()=>{root.dataset.reducedMotion=String(reducedMotion||media?.matches||false);if(root.dataset.reducedMotion==='true')finish();};
  reduce();
  const animate=(selector,keyframes,duration)=>{
    const element=root.querySelector(selector);
    if(!element?.animate||root.dataset.reducedMotion==='true')return;
    const a=element.animate(keyframes,{duration,easing:'cubic-bezier(.16,1,.3,1)'});animations.push(a);
  };
  if(previous.background!==now.background)animate('.v9-scene-background',[{opacity:.5,transform:root.dataset.sceneTransition==='arrival'?'scale(1.025)':'scale(1)'},{opacity:1,transform:'scale(1)'}],root.dataset.sceneTransition==='arrival'?650:450);
  if(previous.speaker!==now.speaker)animate('.v9-scene-person',[{opacity:.35,transform:'translateX(16px)'},{opacity:1,transform:'translateX(0)'}],320);
  else if(previous.expression!==now.expression)animate('.v9-scene-person',[{opacity:.55},{opacity:1}],180);
  if(previous.prop!==now.prop||previous.scene!==now.scene)animate('.v9-scene-prop',[{opacity:.65,transform:root.dataset.sceneTransition==='handoff'?'translateX(22px) scale(.94)':'translateY(6px)'},{opacity:1,transform:'translate(0) scale(1)'}],root.dataset.sceneTransition==='handoff'?420:220);
  const visibility=()=>animations.forEach(a=>{if(a.playState==='finished'||a.playState==='idle')return;if(doc.hidden)a.pause();else a.play();});
  listen(doc,'visibilitychange',visibility);listen(media,'change',reduce);
  listen(root,'click',event=>{if(event.target.closest?.('[data-scene-next],[data-scene-back],[data-scene-skip]'))finish();},true);
  root.querySelectorAll('img').forEach(img=>{
    const fail=()=>{if(disposed)return;const fallback=img.dataset.sceneFallback;if(fallback&&!img.dataset.fallbackUsed){img.dataset.fallbackUsed='true';img.src=fallback;}else{img.hidden=true;root.dataset.imageUnavailable='true';}};
    listen(img,'error',fail);
    if(img.complete&&img.naturalWidth===0)fail();
  });
  if(doc?.hidden)visibility();
  return ()=>{if(disposed)return;disposed=true;animations.forEach(a=>a.cancel());listeners.forEach(remove=>remove());};
}
