import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createStore,startRun} from './dist/career-store.js';
import {applyEvent} from './dist/apprentice-missions.js';
import {editDocument} from './dist/apprentice-documents.js';
const fresh=()=>startRun(createStore());
const emit=(run,type,fields={})=>applyEvent(run,{type,...fields});

async function director() {
  assert.ok(existsSync(new URL('./dist/apprentice-director.js', import.meta.url)), '场景导演接口需要实现');
  return import('./dist/apprentice-director.js');
}
const texts = scene => scene.beats.map(b => b.text).join('\n');

test('昵称和用户方案转义后呈现，阅读不修改任务、成果或游标', async () => {
  const {renderScene,getScene} = await director();
  const run = {currentTaskId:'C05.review',sceneCursor:{S10:1},decisions:{strategy:{value:'persistent-examples'}},prototype:{title:'<img src=x onerror=alert(1)>'},artifacts:{D02:{fields:{goal:'保留用户输入'}}}};
  const before=JSON.stringify(run);
  const html=renderScene({sceneId:'S10',profile:{name:'<script>姓名</script>'},run,beat:0});
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<script>姓名'));
  assert.match(texts(getScene('S02',{profile:{name:'雨桐'}})),/雨桐/);
  assert.equal(JSON.stringify(run),before);
});

test('S04 的讲解与事实核验分段恢复，不重新播放概念段',async()=>{
  const {getScene}=await director();
  const a=getScene('S04',{taskId:'C00.components'}),b=getScene('S04',{taskId:'C00.fact-check'});
  assert.notEqual(a.segmentId,b.segmentId);
  assert.match(texts(a),/模型/);
  assert.match(texts(b),/预约记录/);
  assert.ok(!texts(b).includes('二十个人、六百元，是'));
});

test('两种入口决定和用户改过的标题进入投屏与设计追问',async()=>{
  const {getScene,renderScene}=await director();
  for(const value of ['task-cards','persistent-examples']){
    for(const decision of [value,{value},{chosenValue:value}]){
      const run={decisions:{strategy:decision},prototype:{title:'一起办社团活动'}};
      const scene=getScene('S10',{run});
      assert.match(texts(scene),value==='task-cards'?/卡片/:/示例/);
      assert.match(renderScene({sceneId:'S10',run}),/一起办社团活动/);
    }
  }
  assert.match(texts(getScene('S10',{})),/还没有确认/);
});

test('提前写清草稿保护时陈屿确认约定，缺少约定时才追问',async()=>{
  const {getScene}=await director();
  const run=fresh();
  emit(run,'development.confirm',{draftProtection:'confirm-replace',releasePlan:'on-time',rationale:'确认后替换，取消保留原文'});
  emit(run,'prototype.input',{text:'周六的活动安排'});
  editDocument(run,'D02','interaction','已有草稿时先确认替换，取消保留原文');
  const known=getScene('S11',{run});
  assert.match(texts(known),/已经写了|已经约定/);
  assert.match(texts(known),/取消/);
  assert.ok(!texts(known).includes('原来的内容怎么办？'));
  assert.match(texts(getScene('S11',{run:{}})),/原来的内容怎么办/);
});

test('S13 修复按钮和旧版本复测不能成为当前版通过台词',async()=>{
  const {getScene}=await director();
  const run=fresh();
  emit(run,'strategy.select',{value:'persistent-examples',rationale:'常驻示例方便返回'});
  emit(run,'development.confirm',{draftProtection:'new-draft',releasePlan:'on-time',rationale:'保留原文另开草稿'});
  emit(run,'test.run',{testId:'binding'});
  emit(run,'defect.report',{testId:'binding',steps:'点击公告入口',expected:'公告草稿',actual:'学习计划',priority:'P1'});
  emit(run,'test.fix',{testId:'binding'});
  assert.match(texts(getScene('S13',{run})),/复测/);
  assert.ok(!texts(getScene('S13',{run})).includes('两项复测都有当前版本'));
  emit(run,'test.run',{testId:'binding'});
  emit(run,'test.run',{testId:'draft-protection'});
  assert.match(texts(getScene('S13',{run})),/两项复测都有当前版本/);
  editDocument(run,'D02','acceptance','点击公告填入公告草稿；另开草稿保留原文');
  assert.ok(!texts(getScene('S13',{run})).includes('两项复测都有当前版本'));
});

test('S14 只呈现本次已有产物，没有成果时不声称三份已完成',async()=>{
  const {getScene,renderScene}=await director();
  assert.ok(!texts(getScene('S14',{run:{}})).includes('三份文档都完成'));
  const run={runId:'current',artifacts:{D01:{fields:{observations:'同学没有发现公告入口'}}},tests:{binding:{retested:true,passed:true,version:1}},prototype:{version:1}};
  assert.match(renderScene({sceneId:'S14',run}),/同学没有发现公告入口/);
});

test('14场景都有手动下一句、上一句、跳过及可聚焦落点，非法游标安全恢复',async()=>{
  const {getScene,renderScene}=await director();
  for(let i=1;i<=14;i++){
    const sceneId='S'+String(i).padStart(2,'0');
    const s=getScene(sceneId,{});
    assert.ok(s.beats.length>=2);
    for(const beat of [-99,NaN,Infinity,999]){
      const html=renderScene({sceneId,beat});
      assert.match(html,/id="current-task"/);
      assert.match(html,/tabindex="-1"/);
      assert.match(html,/data-scene-next/);
      assert.match(html,/data-scene-back/);
      assert.match(html,/data-scene-skip/);
      assert.ok(!html.includes('undefined'));
    }
  }
  for(const id of ['bad','__proto__','constructor','toString'])assert.equal(getScene(id),null);
});

test('投屏保留用户实际编辑过的三项入口标题与结果说明',async()=>{
  const {renderScene}=await director();
  const run=fresh();
  emit(run,'strategy.select',{value:'task-cards',rationale:'卡片显示具体交付'});
  emit(run,'prototype.entry.edit',{id:'activity',title:'把社团活动排起来',result:'给负责同学看的执行清单'});
  emit(run,'prototype.entry.edit',{id:'summary',title:'读完公告再整理',result:'保留公告中已有日期'});
  const html=renderScene({sceneId:'S10',run});
  assert.match(html,/把社团活动排起来/);
  assert.match(html,/给负责同学看的执行清单/);
  assert.match(html,/读完公告再整理/);
  assert.match(html,/保留公告中已有日期/);
});
