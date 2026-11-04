import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {getCase} from '../dist/careers.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.CAREERS_BASE_URL||'http://127.0.0.1:4339';
const output=fileURLToPath(new URL('../design-system/review/careers-v09/',import.meta.url));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CAREERS_BROWSER_EXECUTABLE?{executablePath:process.env.CAREERS_BROWSER_EXECUTABLE}:{})});
const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true});
const page=await context.newPage(),errors=[],results=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('first-shift-careers-v3')));
async function snapshot(name){
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  await page.screenshot({path:output+name+'.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'页面存在横向溢出');
}
async function skipScene(){const btn=page.locator('[data-scene-action="scene-skip"]');if(await btn.count())await btn.click();}
async function decision(task,wrong=false){
  const choice=task.choices.find(c=>wrong?!c.viable:c.viable);
  await page.locator(`input[name="career-choice"][value="${choice.id}"]`).check();
  await page.locator('input[name="decision-citation"]').first().check();
  await page.locator('#decision-reason').fill(task.materials[0].text+'。我会先核对材料，再按本次范围验证，交给负责人确认。');
  await page.locator('#decision-form button[type="submit"]').click();
  if(wrong)assert.equal(await page.locator('#advance-career').count(),0,'错误决定不应解锁交接');
}
async function document(task){
  const choice=task.choices.find(c=>c.viable),material=task.materials[0].text;
  const fields={goal:'本次目标：'+task.context+'。'+material,evidence:'事实依据：'+task.materials.map(m=>m.text).join(' '),action:'本次动作：'+choice.title+'。'+material+'。按已确认范围推进。',verification:'复核计划：'+material+'。对照已保存的操作结果复测，由负责人确认，未验证结论后续观察。'};
  for(const [id,value] of Object.entries(fields))await page.locator('#doc-'+id).fill(value);
  await page.locator('input[name="document-citation"]').first().check();
  await page.locator('#document-form button[type="submit"]').click();
  assert.equal(await page.locator('#advance-career').count(),1,'文档未达到交接条件：'+await page.locator('#career-gate').innerText());
}
async function operation(kind){
  assert.ok(!/先选择.*做法|引用当前任务/.test(await page.locator('#career-gate').innerText()),'操作阶段提前显示了隐藏决定字段');
  if(['pm','design','dev'].includes(kind)){
    await page.locator('#operation-form button[type="submit"]').click();
    assert.equal(await page.locator('#operation-form').isVisible(),true,'初始错误操作不应通过');
  }
  if(kind==='pm')await page.locator('#metric-numerator').fill('101');
  if(kind==='design')for(let i=0;i<3;i++)await page.locator(`[data-move="${i}"][data-direction="1"]`).click();
  if(kind==='dev')await page.locator('#dev-condition').fill("user?.permissions?.includes('create') && user.active === true");
  if(kind==='ops'){
    for(const [k,v] of Object.entries({a:'activation',b:'escalation',c:'renewal'}))await page.locator('#group-'+k).selectOption(v);
    for(const [k,v] of Object.entries({activation:['客户成功','培训建单'],escalation:['研发','故障升级'],renewal:['商务','价值复盘']})){
      await page.locator('#owner-'+k).fill(v[0]);await page.locator('#action-'+k).fill(v[1]);
    }
  }
  if(kind==='hr'){
    await page.locator('input[name="candidate"][value="A"]').check();await page.locator('#hr-slot').selectOption('thu-14');
    await page.locator('#hr-reason').fill('A有客户问题记录和表格分析实例，按岗位标准核实本人动作。');
  }
  if(kind==='brand'){
    await page.locator('#brand-headline').fill('跨门店工单可追踪，预约演示');
    for(const [k,v] of Object.entries({media:'industry',search:'search',email:'crm'}))await page.locator('#utm-'+k).fill(v);
  }
  await page.locator('#operation-form button[type="submit"]').click();
  assert.equal(await page.locator('#decision-form').isVisible(),true,'操作通过后没有进入决定');
  await page.getByText('查看或修改刚才的操作',{exact:true}).click();
  await snapshot(kind+'-operation-'+(kind==='design'?'mobile':'desktop'));
  await page.getByText('查看或修改刚才的操作',{exact:true}).click();
}
try{
  await page.goto(base+'/career.html');await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('.career-card').count(),6);assert.equal(await page.locator('.case-option').count(),7);
  const flowdesk=page.locator('.case-option').filter({has:page.locator('[data-start-case="flowdesk-pm"]')});
  assert.ok(!(await flowdesk.innerText()).includes('校园助手'),'FlowDesk目录混入校园助手任务');
  await snapshot('catalog-desktop');
  await page.locator('#profile-button').click();await page.locator('#player-name').fill('职业验收');await page.locator('#profile-form button[type="submit"]').click();
  for(const kind of ['design','pm','dev','ops','hr','brand']){
    const c=getCase('flowdesk-'+kind);
    await page.setViewportSize(kind==='design'?{width:390,height:844}:{width:1280,height:800});
    await page.goto(base+'/career.html');await page.locator(`[data-start-case="${c.id}"]`).click();await page.waitForURL(/career-route/);await page.waitForLoadState('networkidle');
    if(kind==='design'){
      await snapshot('design-scene-mobile');
      const sizes=await page.locator('.scene-actions').evaluate(el=>({main:el.querySelector('.primary').getBoundingClientRect().width,total:el.getBoundingClientRect().width}));
      assert.ok(Math.abs(sizes.main-sizes.total)<2,'手机剧情主按钮未独占整行');
      await page.keyboard.press('Tab');
    }
    const initial=await state(),runId=initial.activeRunId;
    for(let i=0;i<c.tasks.length;i++){
      const task=c.tasks[i];await skipScene();
      if(i===0){await snapshot(kind+'-first-work');await operation(kind);await decision(task,true);}
      await decision(task);
      if(task.documentRequired){
        if(kind==='design'&&i===c.tasks.length-1){
          for(const id of ['goal','evidence','action','verification'])await page.locator('#doc-'+id).fill('苹果很好吃，我今天去散步。');
          await page.locator('input[name="document-citation"]').first().check();await page.locator('#document-form button[type="submit"]').click();
          assert.equal(await page.locator('#advance-career').count(),0,'无关四栏文档解锁了交接');
        }
        await document(task);
      }
      const before=await state();assert.equal(before.runs[runId].currentTaskId,task.id);
      await page.locator('#advance-career').click();
      if(i===0){await page.reload();await page.waitForLoadState('networkidle');const restored=await state();assert.equal(restored.runs[runId].currentTaskId,c.tasks[1].id);}
    }
    assert.equal(await page.locator('#career-record').count(),1);const final=await state();assert.ok(final.runs[runId].careerData.completedAt);
    const download=page.waitForEvent('download');await page.locator('#export-html').click();const artifact=await download;assert.ok(artifact.suggestedFilename().includes(runId));
    await artifact.saveAs(output+kind+'-record.html');
    results.push({caseId:c.id,runId,tasks:c.tasks.length,completed:true});
  }
  await page.goto(base+'/career.html');const saved=await state(),designRun=Object.values(saved.runs).find(r=>r.caseId==='flowdesk-design');
  await page.goto(base+`/career-route.html?case=flowdesk-design&run=${designRun.runId}`);await page.waitForLoadState('networkidle');
  await page.locator('#career-record details summary').click();await page.locator(`[data-revisit="${getCase('flowdesk-design').tasks.at(-1).id}"]`).click();
  await page.locator('#doc-goal').fill('苹果与散步，修改已提交的目标');
  assert.equal((await state()).runs[designRun.runId].careerData.completedAt,null);assert.equal(await page.locator('#advance-career').count(),0);
  assert.match(await page.locator('#document-status').innerText(),/草稿/);
  await page.reload();await page.waitForLoadState('networkidle');assert.equal(await page.locator('#doc-goal').inputValue(),'苹果与散步，修改已提交的目标');
  await page.setViewportSize({width:390,height:844});await snapshot('design-revised-document-mobile');
  await page.goto(base+'/career.html');await snapshot('catalog-mobile');
  assert.equal(errors.length,0,'浏览器错误：'+errors.join('\n'));
  await writeFile(output+'result.json',JSON.stringify({ok:true,base,results,errors,checked:['six-routes-full','49-nodes','six-operations','wrong-choice-recovery','irrelevant-document','refresh','completed-edit-revocation','case-text','mobile-scene','no-overflow','isolated-current-run-export']},null,2));
  console.log(JSON.stringify({ok:true,completedCases:results.length,tasks:results.reduce((n,r)=>n+r.tasks,0),errors,output}));
}catch(error){
  await page.screenshot({path:output+'failure.png',fullPage:true});
  await writeFile(output+'failure.json',JSON.stringify({ok:false,error:error.message,url:page.url(),errors,results,body:await page.locator('body').innerText()},null,2));
  console.error(JSON.stringify({error:error.message,errors,results,url:page.url()}));throw error;
}finally{await context.close();await browser.close();}
