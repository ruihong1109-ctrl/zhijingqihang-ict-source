import pm from './cases/flowdesk-pm.js';
import design from './cases/flowdesk-design.js';
import dev from './cases/flowdesk-dev.js';
import ops from './cases/flowdesk-ops.js';
import hr from './cases/flowdesk-hr.js';
import brand from './cases/flowdesk-brand.js';

export const CAREERS = [
  {id:'pm',name:'AI 产品经理',task:'把校园助手的入口做出来，亲自走查与复测',summary:'从用户的一句话，走到一份可执行的需求。',caseIds:['campus-agent','flowdesk-pm']},
  {id:'design',name:'体验设计',task:'排列权限配置流程，预览并解释关键状态',summary:'客户总点错同一个设置，你要找到原因。',caseIds:['flowdesk-design']},
  {id:'dev',name:'研发工程师',task:'修改权限条件，运行空值和权限回归测试',summary:'旧环境里的一次白屏，要有复现和修复证据。',caseIds:['flowdesk-dev']},
  {id:'ops',name:'客户运营',task:'给客户分组，制定跟进与升级安排',summary:'客户开通后没用起来，你先接住哪件事？',caseIds:['flowdesk-ops']},
  {id:'hr',name:'招聘人资',task:'核对匿名候选材料，筛选并安排面试',summary:'业务急着招人，先把岗位要求说清楚。',caseIds:['flowdesk-hr']},
  {id:'brand',name:'品牌市场',task:'分配活动预算，配置渠道参数和主信息',summary:'曝光不错，但销售还在等有效线索。',caseIds:['flowdesk-brand']},
];
const campus = {id:'campus-agent',careerId:'pm',version:'v09',title:'校园助手 · 第一份工作',productName:'校园助手',teamName:'AI 产品组',duration:'约 45–60 分钟',summary:'先检查一份活动安排，再做出能用的助手入口。',status:'available',level:'入门'};
const imported = [pm,design,dev,ops,hr,brand];
export const CASES = [campus,...imported.map(c=>({...c,title:c.assignment,status:'available',level:c.careerId==='pm'?'进阶':'岗位体验'}))];
export const CAREER_MIGRATION_MAP = CASES.filter(c=>c.tasks).flatMap(c=>c.tasks.map(t=>({caseId:c.id,sourceRouteId:t.source.routeId,sourceSceneIndex:t.source.sceneIndex,taskId:t.id,templateId:t.templateId})));
export function getCase(caseId) { return CASES.find(c=>c.id===caseId)||null; }
export function getCaseHref(caseId) {
  const c=getCase(caseId);
  return !c?null:c.id==='campus-agent'?'apprentice.html':`career-route.html?case=${encodeURIComponent(c.id)}`;
}
export function listCareerProgress(store,caseId) {
  return Object.values(store?.runs||{}).filter(r=>r.caseId===caseId).sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))).map(r=>({
    runId:r.runId,caseId:r.caseId,currentTaskId:r.currentTaskId,updatedAt:r.updatedAt,
    completed:Boolean(r.careerData?.completedAt||r.tasks?.['C08.reflection']?.status==='completed'||r.completedAt),mode:r.mode||'learner',
    title:r.careerData?.completedAt?'查看本次成果':getCase(caseId)?.tasks?.find(t=>t.id===r.currentTaskId)?.title||'继续当前任务',
  }));
}
