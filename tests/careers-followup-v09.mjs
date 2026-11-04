import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.CAREERS_BASE_URL||'http://127.0.0.1:4318';
const output=fileURLToPath(new URL('../design-system/review/careers-v09/followup-20261009/',import.meta.url));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CAREERS_BROWSER_EXECUTABLE?{executablePath:process.env.CAREERS_BROWSER_EXECUTABLE}:{})});
const results=[],errors=[];
const hash=async path=>createHash('sha256').update(await readFile(new URL('../'+path,import.meta.url))).digest('hex');
const hashes=Object.fromEntries(await Promise.all(['dist/career.css','dist/career-app.js','dist/career-route-app.js','dist/cases/career-engine.js'].map(async p=>[p,await hash(p)])));
async function settle(page){await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});}
async function openRoute(page,kind){
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto(base+'/career-route.html?case=flowdesk-'+kind);
  await page.locator('#route-name').fill('D定向验收');
  await page.locator('#registration-form button[type=submit]').click();
  await settle(page);
}
const state=page=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('first-shift-careers-v3'));return s.runs[s.activeRunId];});
async function pmFirstClick({width=390,motion='reduce',screenshot=true}){
  const name=`pm-${width}-${motion}-${screenshot?'capture':'plain'}`;
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:motion});
  const page=await context.newPage();
  try{
    await openRoute(page,'pm');
    while(await page.locator('[data-scene-action="scene-next"]').count())await page.locator('[data-scene-action="scene-next"]').click();
    assert.equal(await page.locator('#decision-form').count(),0);
    assert.match(await page.locator('#career-gate').innerText(),/核算这份口径/);
    await page.locator('#metric-numerator').fill('101');
    await page.locator('#metric-denominator').fill('240');
    await page.locator('#metric-unit').selectOption('企业');
    // Keep E's full-page capture with the numeric field still focused: it exposed
    // a stale Chromium scroll anchor on blur, before the native submit event.
    if(screenshot)await page.screenshot({path:output+name+'-before.png',fullPage:true,animations:'disabled'});
    await page.evaluate(()=>{
      window.__D_click=[];
      for(const type of ['pointerdown','blur','pointerup','click','submit'])document.addEventListener(type,e=>{
        window.__D_click.push({type,tag:e.target.tagName,id:e.target.id,scrollY,buttonTop:document.querySelector('#operation-form button[type=submit]')?.getBoundingClientRect().top});
      },true);
    });
    await page.locator('#operation-form button[type=submit]').click();
    const observed=await page.evaluate(()=>window.__D_click);
    await writeFile(output+name+'-events.json',JSON.stringify(observed,null,2));
    assert.equal(observed.filter(e=>e.type==='submit').length,1,name+': a single real click must submit once');
    const down=observed.find(e=>e.type==='pointerdown'),up=observed.find(e=>e.type==='pointerup');
    assert.equal(up.tag,'BUTTON',name+': button moved before pointerup');
    assert.ok(Math.abs(down.scrollY-up.scrollY)<2,name+': blur moved the viewport');
    assert.equal(await page.locator('#decision-form').isVisible(),true);
    const run=await state(page),op=run.careerData.operations['FD.pm.01'];
    assert.equal(op.check.ok,true);assert.equal(op.checkedRevision,op.revision);
    assert.ok(Math.abs(op.check.result.rate-42.0833333333)<.001);
    assert.equal(run.careerData.events.filter(e=>e.type==='operation-run').length,1);
    await page.locator('input[name=career-choice][value="FD.pm.01.choice-0"]').check();
    await page.locator('input[name=decision-citation]').first().check();
    await page.locator('#decision-reason').fill('周报的240家试用企业中101家首次建单，按企业ID去重计算；118是重复事件次数，先核对口径再请负责人确认。');
    await page.locator('#decision-form button[type=submit]').click();
    await page.locator('#advance-career').click();
    await page.reload();await page.locator('#current-task').waitFor();
    assert.equal((await state(page)).currentTaskId,'FD.pm.02');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    results.push({name,ok:true,submits:1,operationRuns:1,restoredTaskId:'FD.pm.02',pointerScrollDelta:up.scrollY-down.scrollY});
  }finally{await context.close();}
}
try{
  await pmFirstClick({});
  await pmFirstClick({motion:'no-preference'});
  await pmFirstClick({screenshot:false});
  await pmFirstClick({width:1280});
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  try{
    const page=await context.newPage();await openRoute(page,'design');
    const scene=await page.locator('.career-scene').evaluate(el=>{
      const primary=el.querySelector('.scene-actions>.primary'),dialogue=el.querySelector('.scene-dialogue'),portrait=el.querySelector('.scene-portrait'),secondary=el.querySelector('.scene-secondary');
      return {opacity:getComputedStyle(el).opacity,primary:primary.getBoundingClientRect().toJSON(),actions:el.querySelector('.scene-actions').getBoundingClientRect().toJSON(),dialogue:dialogue.getBoundingClientRect().toJSON(),portrait:portrait.getBoundingClientRect().toJSON(),secondary:secondary.getBoundingClientRect().toJSON(),portraitLoaded:portrait.querySelector('img').naturalWidth>0};
    });
    assert.equal(scene.opacity,'1');assert.equal(scene.portraitLoaded,true);
    assert.ok(Math.abs(scene.primary.width-scene.actions.width)<2);
    assert.ok(scene.secondary.top>=scene.primary.bottom);
    assert.ok(scene.portrait.bottom<=scene.dialogue.top);
    await page.screenshot({path:output+'design-scene-normal-motion-mobile.png',fullPage:true});
    await page.locator('[data-scene-action=scene-skip]').click();
    const gate=await page.locator('#career-gate').innerText();
    assert.match(gate,/运行流程预览/);assert.doesNotMatch(gate,/选择.*做法|引用.*材料|四项内容/);
    assert.equal(await page.locator('#decision-form').count(),0);
    assert.equal(await page.locator('#document-form').count(),0);
    assert.equal(await page.locator('#advance-career').count(),0);
    assert.ok(!(await page.locator('.footer-note').innerText()).includes((await state(page)).runId));
    await page.screenshot({path:output+'design-first-operation-mobile.png',fullPage:true});
    await page.goto(base+'/career.html');await page.locator('.career-card').first().waitFor();
    const card=page.locator('.case-option').filter({has:page.locator('[data-start-case=flowdesk-pm]')});
    assert.doesNotMatch(await card.innerText(),/校园助手/);
    assert.equal(await page.locator('.career-card').count(),6);assert.equal(await page.locator('.case-option').count(),7);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    results.push({name:'design-visual-and-progressive-guidance',ok:true,scene,gate,catalogCases:7});
  }finally{await context.close();}
  const recoveryContext=await browser.newContext({viewport:{width:390,height:844}});
  try{
    const page=await recoveryContext.newPage();await openRoute(page,'ops');
    await page.locator('[data-scene-action=scene-skip]').click();
    const routeURL=page.url();
    // Leave the editor first: its normal pagehide save must not overwrite the
    // intentionally damaged fixture before the recovery boot can read it.
    await page.goto(base+'/career.html');await page.locator('.career-card').first().waitFor();
    // Recovery test only: deliberately damage a local fixture after normal entry.
    // No completed operation or progress is injected to satisfy a workflow test.
    await page.evaluate(()=>{
      const key='first-shift-careers-v3',s=JSON.parse(localStorage.getItem(key)),r=s.runs[s.activeRunId];
      r.currentTaskId='invalid-task';r.careerData.cursor=999;
      r.careerData.operations['FD.ops.01']={revision:2,checkedRevision:2,input:{groups:null,plans:{activation:{owner:'恢复前原文'},escalation:null}},check:{ok:true,result:null}};
      r.careerData.decisions['FD.ops.01']={reason:'保留待确认的说明',citationIds:{broken:true},accepted:true};
      localStorage.setItem(key,JSON.stringify(s));
    });
    await page.goto(routeURL);await page.locator('#operation-form').waitFor();
    await page.reload();await page.locator('#operation-form').waitFor();
    assert.equal(await page.locator('#owner-activation').inputValue(),'恢复前原文');
    assert.equal(await page.locator('#advance-career').count(),0);
    const restored=await state(page);assert.equal(restored.currentTaskId,'FD.ops.01');
    assert.equal(restored.careerData.operations['FD.ops.01'].check,null);
    assert.equal(restored.careerData.decisions['FD.ops.01'].accepted,false);
    assert.equal(restored.careerData.recovery['operation-FD.ops.01'].input.plans.activation.owner,'恢复前原文');
    await page.screenshot({path:output+'ops-recovered-input-mobile.png',fullPage:true});
    results.push({name:'partial-storage-recovery',ok:true,taskId:restored.currentTaskId,retainedOwner:'恢复前原文',accepted:false});
  }finally{await recoveryContext.close();}
  assert.deepEqual(errors,[]);
  await writeFile(output+'result.json',JSON.stringify({ok:true,at:new Date().toISOString(),base,hashes,results,errors},null,2));
  console.log(JSON.stringify({ok:true,results:results.length,output}));
}catch(e){
  await writeFile(output+'failure.json',JSON.stringify({ok:false,at:new Date().toISOString(),error:e.message,hashes,results,errors},null,2));
  throw e;
}finally{await browser.close();}
