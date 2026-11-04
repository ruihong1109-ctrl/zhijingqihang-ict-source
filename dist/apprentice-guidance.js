const HINTS={
  'C00.budget':['三个费用加起来，与600元比较。费用从第一次进入就能修改。','先查看物料这一行，修改一项费用，再亲自核算。','budget-material'],
  'C00.components':['人数和预算是上下文；组织方案的是模型；真正加总费用的是工具。','先给“20人、600元、2小时”选择对应组件。','part-context'],
  'C00.fact-check':['材料里没有预约记录。“写好了”与“订好了”需要不同证据。','先把预约状态改为“待确认”，再写需要查的材料。','fact-status'],
  'C01.interview':['20人、600元、2小时已经知道了。现在缺的是谁用这份安排、怎样执行。','先读小宇的原话，再填“这份安排交给谁用”。','field-audience'],
  'C01.brief':['把受众、要做的事、最终交付物连成一句话，引用刚才的访谈。','先写这份安排给谁用，剩下的用自己的话补。','brief-input'],
  'C02.configure':['完整的安排要有流程、分工和费用；缺条件先补问，预约付款由人确认。','先确定结果里必须出现哪些部分。','config-output'],
  'C02.try':['发一次完整需求，再故意少一个条件，看看助手能否补问。','先把已知的人数、预算和时长放入草稿；发送前可以改。','prototype-draft'],
  'C02.review':['许知关心结果是否好用，陈屿关心缺输入和实际执行的权限。','先回答当前同事的问题，别只回“好的”。','conversation-input'],
  'C03.audit':['对照原公告，找出结果多写的日期。修复后还要用同一材料重新检查。','点击“用原公告检查候选版”，对照结果和原文。','prototype-draft'],
  'C04.try':['现在有学习计划和公告整理两项新能力。亲自试一次，看看入口清不清楚。','先选一项新能力，把材料放入草稿。','prototype-draft'],
  'C04.data':['32%的分母是150条提问，分子是48条任务型提问。分组差异还不能证明原因。','先核对两行各有多少条提问，再写总数。','metrics-total'],
  'C04.interviews':['一条数据说明现象，一条访谈提供原因线索。把原因标为待验证假设。','先引用一位受访同学说的话。','evidence-list'],
  'C05.strategy':['两种常驻入口都可行。你要说明信息清楚与占用空间之间怎样取舍。','先选择你想试的入口，再解释这次保留什么。','strategy-choice'],
  'C05.preview':['入口必须先放进草稿，由用户发送；关掉结果后还要能找到。','先改一项入口标题，点击它，再发送。','entry-title-0'],
  'C05.review':['回应手机布局、交付物和三天范围，最后确认当前需求版本。','先回答许知眼前这个问题。','conversation-input'],
  'C06.agreement':['确认替换与另开草稿都能保护原文。基础工作3天，动态排序另加1.5天。','先选一种草稿保护方式，再向陈屿说明范围。','draft-policy'],
  'C07.report':['先点击公告入口并发送，记下预期、实际和复现步骤。','先点“公告整理”，观察填入的草稿是否仍是公告任务。','prototype-draft'],
  'C07.fix':['拿到修复版本之后，验收仍要由你亲自做。','向陈屿请求修复当前已登记的缺陷。','request-fix'],
  'C07.retest':['用原材料再点公告入口；另写一段草稿，再点别的入口，核对原文是否被保护。','先重新点击公告入口，按原步骤发送。','prototype-draft'],
  'C08.release':['看当前版本的复测与阻塞项。发布理由要对应记录。','先核对“绑定”和“草稿保护”两条记录。','release-choice'],
  'C08.reflection':['记一件愿意再做的事和一件费劲的事；这会成为下一次职业体验的线索。','先想想刚才哪个实际操作最愿意再试。','reflection-like']
};
export function getGuidance({task={},gate={},level=1}={}){
  const [hint,first,target]=HINTS[task.id]||['对照旁边的材料、引用和当前检查结果，先补最影响下一步的一处。','先打开当前字段，写一条自己的判断，再对照证据。','document-field'];
  const missing=gate.missingItems?.[0];
  const item=typeof missing==='string'?missing:missing?.message||missing?.label;
  return {title:['我现在该做什么？','给我一点提示。','带我做第一步。'][Math.min(3,Math.max(1,level))-1],
    text:level===1?(gate.canContinue?`这件事的检查已齐备。现在可以“${task.primaryAction||'继续当前工作'}”。`:`${task.objective||'完成当前工作'}。${item||'先完成当前操作，再确认结果。'}`):level===2?hint:first,
    targetId:gate.targetId||target,actionLabel:level===3?'回到这里，亲自试试':'定位当前操作'};
}
