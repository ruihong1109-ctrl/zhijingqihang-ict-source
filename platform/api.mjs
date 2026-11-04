import { Storage, fail, PlatformError, id, now, parse } from './storage.mjs';
import { AUTH_ROUTES, authOptions, modeFor, publicUser, createAuthContext, requireAuth, handleAuth } from './auth-v13.mjs';
import { handleExams } from './exams.mjs';
import { handleTransfer } from './transfer.mjs';
import {V14_STATE_FIELDS,mergeV14State,diagnosticWaives,changedV14Evidence} from './v14-state.mjs';
import {portfolioEvidence,currentRuns,runEvidence} from './portfolio-evidence.mjs';
import {EVALUATION_CASES} from '../dist/platform-journey.js';
import {NEWS_TRAINING_ROUTES,handleNewsTraining} from './news-training-api.mjs';
import {readNewsLearning} from './news-learning.mjs';
import {isModelConfigured,redactModelKey} from './model-provider.mjs';

/* Integration notes for docs/PLATFORM-CONTRACT.md (no shared-file mutations):
 * Sites dispatch is the ONLY trusted source of oai-authenticated-* headers.
 * The production wrapper must force AUTH_MODE=sites and have no public bypass.
 * Local Node always forces local mode. IDs in ADMIN_USER_IDS/TEACHER_USER_IDS
 * grant staff roles; email lists are considered only for trusted Sites identities.
 * AI_USER_DAILY_LIMIT=30 / AI_GLOBAL_DAILY_LIMIT=200 count API attempts, UTC day;
 * both counters reserve atomically in D1, including attempts that later fail.
 * GET state/enroll and submit include requirements [{day,checks,missing,ready}].
 * Machine codes/field IDs stay stable; message/label are student-facing Chinese.
 * Document checks expose minChars=80 separately from their action guidance.
 * GET /courses/ai-pm/materials is an enrolled-user, free teaching-data read.
 * Admin catalog publication records a reviewed version; runtimeCatalogChanged=false.
 * Class rosters/grants are provisioned offline in schema tables, never by students.
 * schema.sql is the migration source. This handler never migrates a production DB.
 */

const ROOT = '/api/platform';
const TOOLS = ['search_knowledge', 'read_notice', 'build_checklist'];
const ROLES = ['manager', 'developer', 'designer', 'business', 'mentor', 'user'];
const DOCS = ['brief', 'research', 'prd', 'review', 'retro'];
const DOC_LABELS={brief:'项目简报',research:'用户研究',prd:'需求方案',review:'评估与修订',retro:'交接与复盘'};
const ROLE_LABELS={manager:'项目负责人',developer:'研发同事',designer:'设计同事',business:'业务同事',mentor:'带教导师',user:'学生用户'};
const DECISION_LABELS={scope:'需求范围',priority:'迭代优先级',release:'发布建议',rationale:'取舍理由'};
const DOCUMENT_GUIDANCE={brief:'补充项目简报的用户、问题与完成标准',research:'补充用户研究的任务、来源与主要发现',prd:'补充需求方案的流程、取舍与验收条件',review:'补充评估与修订的对比结果、失败原因及后续验证',retro:'补充交接与复盘的发布建议、责任人与下一步'};
const encoder = new TextEncoder();

function json(value, status = 200, headers = {}) {
  return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function keys(value, allowed) {
  if (!object(value) || Object.keys(value).some(k => !allowed.includes(k))) fail(422, 'INVALID_FIELDS', '请求含有不允许的字段。');
}
function string(value, max, label, { min = 0, trim = false } = {}) {
  if (typeof value !== 'string' || value.length > max || value.length < min || value.includes('\u0000')) fail(422, 'INVALID_INPUT', `${label}格式或长度无效。`);
  return trim ? value.trim() : value;
}
async function body(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) fail(415, 'JSON_REQUIRED', '请使用 JSON 请求。');
  if (Number(request.headers.get('content-length')) > 131072) fail(413, 'BODY_TOO_LARGE', '请求内容过大。');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'INVALID_JSON', '缺少 JSON 内容。');
  let size = 0;
  const parts = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 131072) { await reader.cancel(); fail(413, 'BODY_TOO_LARGE', '请求内容过大。'); }
    parts.push(value);
  }
  const buffer = new Uint8Array(size);
  let offset = 0;
  for (const p of parts) { buffer.set(p, offset); offset += p.length; }
  let value;
  try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer)); } catch { fail(400, 'INVALID_JSON', 'JSON 格式无效。'); }
  if (!object(value)) fail(400, 'INVALID_JSON', 'JSON 内容必须是对象。');
  return value;
}
function sameOrigin(request) {
  if (request.headers.get('origin') !== new URL(request.url).origin || request.headers.get('sec-fetch-site') === 'cross-site') fail(403, 'ORIGIN_REQUIRED', '请求来源验证失败。');
}
let catalogPromise;
async function catalog() {
  catalogPromise ??= import('../dist/platform-catalog.js').catch(() => { catalogPromise = null; fail(503, 'CATALOG_UNAVAILABLE', '课程目录尚未就绪。'); });
  return catalogPromise;
}
function array(value, members = ['items','questions','dimensions','criteria']) {
  if (Array.isArray(value)) return value;
  for (const key of members) if (Array.isArray(value?.[key])) return value[key];
  return [];
}
function lessonsOf(cat) { return array(cat.LESSONS).filter(l => !l.courseId || l.courseId === 'ai-pm'); }
function dayOf(item) { return Number(item.day ?? item.dayNumber ?? item.stage); }
function courseTasks(cat) {
  const course = array(cat.COURSES).find(c => c.id === 'ai-pm');
  const tasks = array(course?.tasks, ['days']);
  if (tasks.length !== 5 || new Set(tasks.map(dayOf)).size !== 5 || tasks.some(t => !DOCS.includes(t.documentKey) || !Number.isInteger(dayOf(t)) || dayOf(t) < 1 || dayOf(t) > 5)) fail(503,'INVALID_CURRICULUM','课程任务配置尚未就绪。');
  return tasks;
}

/** One authoritative checklist drives state, submit and UI missing-item guidance. */
function requirementsFor(snapshot, cat) {
  return courseTasks(cat).map(task => {
    const day = dayOf(task), checks = [];
    const check = (code,message,met,view,field) => checks.push({code,message,label:message,met:!!met,view,...(field?{field}:{})});
    const runs = snapshot.runs.filter(r => !r.stale && r.status === 'succeeded');
    for (const prior of task.dependsOnDays ?? []) check(`day-${prior}-submission`,`先完成第 ${prior} 天提交`,snapshot.completedDays.includes(prior),'overview');
    check('pretest','完成或跳过学习前测',!!snapshot.state.pretest || snapshot.state.diagnosticSkipped === true,'course');
    for (const lessonId of task.lessonIds ?? []) {
      if (!lessonsOf(cat).some(l => l.id === lessonId)) fail(503,'INVALID_CURRICULUM','课程引用了未配置微课。');
      check(`lesson:${lessonId}`,`完成微课或通过对应诊断：${lessonsOf(cat).find(l => l.id === lessonId)?.title ?? lessonId}`,snapshot.state.lessonIds.includes(lessonId)||diagnosticWaives(snapshot.state,lessonId),'course');
    }
    const evidenceRules = task.requiredEvidence ?? task.evidenceRequirements ?? [];
    for (const rule of evidenceRules) {
      if (rule.type === 'document') {
        if (!DOCS.includes(rule.key)) fail(503,'INVALID_CURRICULUM','课程文档要求无效。');
        check(`document:${rule.key}:minimum-80-characters`,DOCUMENT_GUIDANCE[rule.key],snapshot.state.docs[rule.key].trim().length >= 80,'docs',rule.key);
        checks.at(-1).minChars=80;
      } else if (rule.type === 'agent-run') {
        const selected = runs.filter(r => !rule.mode || r.mode === rule.mode);
        check(rule.mode?`${rule.mode}-run`:'current-agent-run',`完成${rule.mode==='baseline'?'基础版':rule.mode==='candidate'?'改进版':'当前方案'}的成功模型运行`,selected.length > 0,'lab');
        if (rule.mode === 'candidate' && day === 3) check('candidate-tool-trace','改进版至少成功执行一次允许的工具',selected.some(r => r.trace.some(e => e.type === 'tool' && e.status === 'succeeded')),'lab');
      } else if (rule.type === 'role-message') {
        check(`${rule.role}-interview`,`保存与${ROLE_LABELS[rule.role]??'课程同事'}的模拟对话`,snapshot.messages.some(m => m.role === rule.role),'chat',rule.role);
      } else if (rule.type === 'agent-config') {
        check('saved-agent-config','保存改进版的任务说明与工具设置',!!snapshot.state.agentConfig.systemPrompt.trim() && snapshot.state.agentConfig.enabledTools.length > 0,'lab');
      } else if (rule.type === 'submission') {
        check('upstream-submissions','前序作品已通过服务端提交校验',Array.from({length:day-1},(_,i)=>i+1).every(d => snapshot.completedDays.includes(d)),'overview');
      } else fail(503,'INVALID_CURRICULUM','课程存在未支持的证据要求。');
    }
    // Decision and board delivery requirements come from the same task description.
    const deliverables = task.deliverables ?? [];
    const decisions=new Set([...(task.requiredDecisions??[]),...deliverables.flatMap(text=>String(text).match(/decisions\.([a-z/]+)/)?.[1]?.split('/')??[])]);
      for (const name of decisions) {
        if (!Object.hasOwn(snapshot.state.decisions,name)) fail(503,'INVALID_CURRICULUM','课程决策要求无效。');
        check(`decision:${name}`,`保存${DECISION_LABELS[name]}及依据`,!!snapshot.state.decisions[name].trim(),'tasks',name);
      }
    if (task.requireBoard === true || deliverables.some(text => /^board\b/.test(text))) check('task-board','保存至少一项任务和优先级',snapshot.state.board.length > 0,'tasks');
    if (evidenceRules.some(r => r.type==='agent-run'&&r.mode==='baseline') && evidenceRules.some(r => r.type==='agent-run'&&r.mode==='candidate')) check('same-input-comparison','使用相同输入比较基础版与改进版结果',runs.some(b => b.mode==='baseline' && runs.some(c => c.mode==='candidate'&&c.input===b.input)),'lab');
    if(day===4) for(const definition of EVALUATION_CASES) {
      const item=snapshot.state.evaluationCases?.find(c=>c.id===definition.id);
      const actual=mode=>snapshot.runs.find(r=>r.id===item?.[`${mode}RunId`]&&r.mode===mode&&!r.stale&&['succeeded','failed'].includes(r.status)&&r.input===item.input);
      const baseline=actual('baseline'),candidate=actual('candidate');
      const met=item&&item.input.trim()&&baseline&&candidate&&['pass','revise','blocked'].includes(item.verdict)&&item.notes.trim()&&(item.verdict!=='pass'||baseline.status==='succeeded'&&candidate.status==='succeeded');
      check(`evaluation-case:${definition.id}`,`完成${definition.title}的两版实际试用并保存核对结论与依据`,met,'lab',definition.id);
      checks.at(-1).caseId=definition.id;
    }
    const missing = checks.filter(c => !c.met).map(({met,...item})=>item);
    return {day,title:task.title,documentKey:task.documentKey,dependsOnDays:task.dependsOnDays??[],checks,missing,ready:missing.length===0};
  });
}
async function courseState(store,userId) {
  const snapshot = await store.state(userId);
  return {...snapshot,requirements:requirementsFor(snapshot,await catalog())};
}
function rubricOf(cat) {
  const dimensions = array(cat.RUBRIC).map(d => ({ ...d, id: d.id ?? d.key }));
  if (!dimensions.length || dimensions.some(d => typeof d.id !== 'string')) fail(503, 'INVALID_RUBRIC', '能力量规配置尚未就绪。');
  return dimensions;
}
function questionsOf(cat, phase) {
  const questions = array(phase === 'pre' ? cat.DIAGNOSTIC : cat.POSTTEST);
  if (!questions.length || questions.some(q => typeof q.id !== 'string')) fail(503, 'INVALID_DIAGNOSTIC', '测评题库尚未就绪。');
  return questions;
}
function scoreDiagnostic(cat, phase, answers) {
  const questions = questionsOf(cat, phase);
  keys(answers, questions.map(q => q.id));
  const items = questions.map(q => {
    const provided = answers[q.id];
    if (provided === undefined) fail(422, 'INCOMPLETE_DIAGNOSTIC', '请回答所有测评题。', { questionId: q.id });
    const options = array(q.options, ['choices']);
    const accepted = options.map((o, index) => object(o) ? (o.id ?? o.value ?? index) : index);
    let correct = q.correctAnswer ?? q.correctOptionId ?? q.answer ?? q.correct;
    if (correct === undefined && q.correctIndex !== undefined) correct = accepted[q.correctIndex];
    if (correct === undefined) {
      const option = options.find(o => object(o) && o.correct === true);
      correct = option?.id ?? option?.value;
    }
    if (correct === undefined) fail(503, 'INVALID_DIAGNOSTIC', '测评评分规则尚未就绪。');
    if (!['string','number','boolean'].includes(typeof provided) || (accepted.length && !accepted.some(a => String(a) === String(provided)))) fail(422, 'INVALID_ANSWER', '测评答案无效。', { questionId: q.id });
    const passed = String(provided) === String(correct);
    return { questionId: q.id, answer: provided, correct: passed, score: passed ? 1 : 0, maxScore: 1, explanation: String(q.explanation ?? q.rationale ?? '按课程题库答案核对。') };
  });
  const points = items.reduce((n,q) => n+q.score,0);
  return { id: id(), phase, score: Math.round(points / questions.length * 100), points, maxPoints: questions.length, source: 'server-catalog-answer-key', explanation: '课程知识测验按题库答案评分，职业能力建议另依据作品证据。', items, createdAt: now() };
}
async function validateState(input, previous, store, userId) {
  keys(input, ['schemaVersion','activeDay','lessonIds','docs','agentConfig','decisions','board','notes',...V14_STATE_FIELDS]);
  const state = structuredClone(previous);
  if (input.schemaVersion !== undefined && input.schemaVersion !== 1) fail(422, 'INVALID_SCHEMA', '状态版本无效。');
  if (input.activeDay !== undefined) {
    if (!Number.isInteger(input.activeDay) || input.activeDay < 1 || input.activeDay > 5) fail(422, 'INVALID_DAY', '学习日必须为 1 至 5。');
    state.activeDay = input.activeDay;
  }
  if (input.lessonIds !== undefined) {
    const valid = new Set(lessonsOf(await catalog()).map(l => l.id));
    if (!Array.isArray(input.lessonIds) || input.lessonIds.length > 100 || input.lessonIds.some(l => !valid.has(l))) fail(422, 'INVALID_LESSONS', '含有无效的微课记录。');
    state.lessonIds = [...new Set(input.lessonIds)];
  }
  if (input.docs !== undefined) {
    keys(input.docs, DOCS);
    for (const [key,value] of Object.entries(input.docs)) state.docs[key] = string(value, 20000, '文档');
  }
  if (input.agentConfig !== undefined) {
    keys(input.agentConfig, ['systemPrompt','enabledTools']);
    if (input.agentConfig.systemPrompt !== undefined) state.agentConfig.systemPrompt = string(input.agentConfig.systemPrompt, 6000, 'Agent 指令');
    if (input.agentConfig.enabledTools !== undefined) {
      if (!Array.isArray(input.agentConfig.enabledTools) || input.agentConfig.enabledTools.length > 3 || input.agentConfig.enabledTools.some(t => !TOOLS.includes(t))) fail(422, 'INVALID_TOOLS', '只能启用课程允许的工具。');
      state.agentConfig.enabledTools = [...new Set(input.agentConfig.enabledTools)];
    }
  }
  if (input.decisions !== undefined) {
    keys(input.decisions, ['scope','priority','release','rationale']);
    for (const [key,value] of Object.entries(input.decisions)) state.decisions[key] = string(value, 4000, '决策');
  }
  if (input.board !== undefined) {
    if (!Array.isArray(input.board) || input.board.length > 60) fail(422, 'INVALID_BOARD', '任务板格式无效。');
    state.board = input.board.map(item => {
      keys(item, ['id','title','priority','status']);
      const itemId = string(item.id, 100, '任务 ID', { min: 1 });
      const title = string(item.title, 300, '任务名称', { min: 1 });
      if (!['high','medium','low','P0','P1','P2','p0','p1','p2',1,2,3].includes(item.priority) || !['todo','doing','done','blocked','backlog','in-progress'].includes(item.status)) fail(422, 'INVALID_BOARD', '任务优先级或状态无效。');
      return { id: itemId, title, priority: item.priority, status: item.status };
    });
    if (new Set(state.board.map(i => i.id)).size !== state.board.length) fail(422, 'INVALID_BOARD', '任务 ID 不可重复。');
  }
  if (input.notes !== undefined) state.notes = string(input.notes, 10000, '笔记');
  await mergeV14State(input,state,store,userId);
  if (encoder.encode(JSON.stringify(state)).length > 120000) fail(413, 'STATE_TOO_LARGE', '学习状态内容过大。');
  return state;
}
function changedDay(before, after, cat, diagnosticState) {
  let day = 6;
  DOCS.forEach((doc, i) => { if (before.docs[doc] !== after.docs[doc]) day = Math.min(day,i+1); });
  for(const key of Object.keys(before.decisions)) if(before.decisions[key]!==after.decisions[key]) {
    const affected=courseTasks(cat).filter(task=>(task.requiredDecisions??[]).includes(key)).map(dayOf);
    day=Math.min(day,...affected);
  }
  const configChanged = JSON.stringify(before.agentConfig) !== JSON.stringify(after.agentConfig);
  if (configChanged || JSON.stringify(before.board) !== JSON.stringify(after.board)) day = Math.min(day,3);
  const lessonChanges = new Set(before.lessonIds.filter(l => !after.lessonIds.includes(l)));
  for (const task of courseTasks(cat)) if ((task.lessonIds??[]).some(l => lessonChanges.has(l)&&!diagnosticWaives(diagnosticState,l))) day = Math.min(day,dayOf(task));
  return { day: day <= 5 ? day : undefined, configChanged };
}
function modelConfigured(env) { return isModelConfigured(env); }
async function agentCall(store, userId, env, method, args) {
  if (!modelConfigured(env)) fail(503, 'MODEL_NOT_CONFIGURED', '服务端尚未配置真实模型。');
  await store.reserveAI(userId, env);
  let agent;
  try { agent = await import('./agent.mjs'); } catch { fail(503, 'AGENT_UNAVAILABLE', '模型服务尚未就绪。'); }
  try { return await agent[method]({ env, ...args }); }
  catch (error) {
    let status=502,code='AI_UPSTREAM_FAILURE',message='模型服务暂时未能完成请求，请稍后重试。';
    if (error.code==='MODEL_NOT_CONFIGURED'||error.status===503) {status=503;code='MODEL_NOT_CONFIGURED';message='服务端模型配置不可用。';}
    else if (/timeout|abort/i.test(error.code??error.name??'')||error.status===504) {status=504;code='AI_TIMEOUT';message='模型响应超时，请稍后重试。';}
    else if (error.status===429 || /(?:BUDGET|LIMIT)_EXCEEDED/.test(error.code??'')) {status=429;code='AI_UPSTREAM_LIMIT';message='模型服务请求或本次执行预算已用完。';}
    else if (['MODEL_UNSUPPORTED','MODEL_ENDPOINT_INVALID','CONFIG_INVALID'].includes(error.code)) {status=503;code='MODEL_CONFIGURATION_INVALID';message='服务端模型配置无效。';}
    const safeCodes=['MODEL_AUTH_FAILED','MODEL_REQUEST_REJECTED','AGENT_BUDGET_EXCEEDED','AGENT_LOOP_LIMIT','AGENT_TOOL_LIMIT','ASSESSMENT_EVIDENCE_MISSING','ASSESSMENT_FORMAT_INVALID','ASSESSMENT_REFERENCE_INVALID','EVIDENCE_INVALID','EVIDENCE_TOO_LARGE','HISTORY_INVALID','MENTOR_OUTPUT_REJECTED','MODEL_OUTPUT_EMPTY','MODEL_OUTPUT_TRUNCATED','MODEL_PROTOCOL_INVALID','MODEL_RESPONSE_TOO_LARGE','MODEL_TIMEOUT','MODEL_UNAVAILABLE','PROJECT_INVALID','PROJECT_TOO_LARGE','RUBRIC_INVALID','SOURCE_REFERENCE_INVALID','SOURCE_REFERENCE_MISSING','TOOL_ARGS_INVALID','TOOL_NOT_ALLOWED','TOOL_RESULT_INVALID','TOOL_RESULT_TOO_LARGE'];
    if(safeCodes.includes(error.code)) code=error.code;
    if(error.code==='MODEL_AUTH_FAILED') message='模型服务认证失败，请联系平台维护者检查服务端配置。';
    if(error.code==='MODEL_REQUEST_REJECTED') message='模型服务未接受当前请求，请联系平台维护者检查配置。';
    if(error.code==='SOURCE_REFERENCE_INVALID') message='回答引用了本次未读取的资料，尚不能作为核验结果。请查看运行过程并调整后重试。';
    if(['AGENT_BUDGET_EXCEEDED','AGENT_LOOP_LIMIT','AGENT_TOOL_LIMIT'].includes(error.code)) {status=429;message='本次 Agent 执行预算已用完，请查看失败记录后调整任务。';}
    if(['EVIDENCE_INVALID','EVIDENCE_TOO_LARGE','PROJECT_TOO_LARGE'].includes(error.code)) {status=422;message=method==='assessPortfolio'?'作品已保存，系统评分容量不足；可以重试或由教师查阅已保存全文。':'本次项目内容超出模型服务可处理范围，请缩减当前材料。';}
    const problem=new PlatformError(status,code,message);
    if (method==='runProductAgent'||method==='chatRole') {
      const redact=value => {
        if (typeof value==='string') return redactModelKey(value,env);
        if (Array.isArray(value)) return value.map(redact);
        if (object(value)) return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,redact(v)]));
        return value;
      };
      const fallbackModel=typeof env.HUAWEI_MAAS_API_KEY==='string'&&env.HUAWEI_MAAS_API_KEY.trim()
        ? env.HUAWEI_MAAS_MODEL||'deepseek-v4.1-flash-1017'
        : env.DEEPSEEK_MODEL||'deepseek-flash';
      problem.agentFailure={status:'failed',error:{code,message,...(Number.isInteger(error.providerStatus)&&error.providerStatus>=100&&error.providerStatus<=599?{providerStatus:error.providerStatus}:{})},trace:redact(Array.isArray(error.trace)?error.trace:[]),usage:object(error.usage)?error.usage:{},model:String(error.model??fallbackModel),configVersion:typeof error.configVersion==='string'?error.configVersion:null};
    }
    throw problem;
  }
}
function insertion(table, columns, values) {
  return { sql: `INSERT INTO ${table}(${columns.join(',')}) SELECT ${columns.map(() => '?').join(',')} WHERE 1`, values };
}
function gateSubmission(snapshot, day, cat) {
  const requirements=requirementsFor(snapshot,cat).find(r=>r.day===day);
  if (requirements.missing.length) fail(422,'SUBMISSION_INCOMPLETE','请先补齐本日交付及依赖证据。',{missing:requirements.missing,requirements});
  return requirements.documentKey;
}
function submissionEvidence(snapshot, day, submissionId, docKey) {
  const document = { id: `${submissionId}:doc:${docKey}`, type: 'document', docKey, title:DOC_LABELS[docKey], content: snapshot.state.docs[docKey], revision: snapshot.revision };
  const evidence = [document];
  if (day === 2 || day === 3 || day === 5) for (const role of ROLES) for (const m of snapshot.messages.filter(m => m.role===role&&(day!==2||role==='user')).slice(-2)) evidence.push({ id:m.id,type:'role-message',role:m.role,content:m.content,reply:m.reply,createdAt:m.createdAt });
  if ([1,3,5].includes(day)) evidence.push({ id:`${submissionId}:decisions`,type:'decision-record',content:JSON.stringify(snapshot.state.decisions),revision:snapshot.revision });
  if ([1,3,4,5].includes(day)) {
    for (const r of currentRuns(snapshot.runs).filter(r=>day!==1||r.mode==='baseline')) evidence.push(...runEvidence(r));
  }
  if (day === 3) {
    evidence.push({id:`${submissionId}:config`,type:'agent-config',content:JSON.stringify(snapshot.state.agentConfig),revision:snapshot.revision});
    evidence.push({id:`${submissionId}:board`,type:'decision-record',content:JSON.stringify(snapshot.state.board),revision:snapshot.revision});
  }
  if (day===4) evidence.push({id:`${submissionId}:evaluation`,type:'evaluation-table',content:snapshot.state.docs.review,caseChecks:(snapshot.state.evaluationCases??[]).map(c=>({id:c.id,input:c.input,baselineRunId:c.baselineRunId,candidateRunId:c.candidateRunId,verdict:c.verdict,notes:c.notes})),revision:snapshot.revision});
  evidence.push({id:submissionId,type:'submission',status:'submitted',content:`第 ${day} 天完成事实校验，关联文档 ${document.id}。`,revision:snapshot.revision});
  return evidence;
}
async function reportFor(store, userId, env, snapshot, cat) {
  const evidence=portfolioEvidence(snapshot,rubricOf(cat));
  const ids = new Set(evidence.map(e => e.id));
  const rubric = rubricOf(cat);
  const assessed = await agentCall(store, userId, env, 'assessPortfolio', { evidence, rubric: cat.RUBRIC });
  if (!object(assessed) || !Array.isArray(assessed.dimensions)) fail(502, 'INVALID_AI_ASSESSMENT', '模型评估结果格式无效。');
  const dimensions = rubric.map(r => {
    const d = assessed.dimensions.find(x => x.id === r.id);
    const evidenceIds = Array.isArray(d?.evidenceIds) ? [...new Set(d.evidenceIds.filter(e => ids.has(e)))].slice(0,20) : [];
    const score = evidenceIds.length && Number.isInteger(d?.score) && d.score >= 0 && d.score <= 4 ? d.score : null;
    return { id: r.id, score, evidenceIds, reason: score === null && !evidenceIds.length ? '缺少可核对的作品证据，暂不评分。' : string(String(d?.reason ?? ''), 3000, '评估说明'), improvement: string(String(d?.improvement ?? ''), 3000, '改进建议') };
  });
  return { id: id(), courseId: 'ai-pm', dimensions, summary: string(String(assessed.summary ?? ''), 6000, '报告总结'), recommendations: Array.isArray(assessed.recommendations) ? assessed.recommendations.slice(0,12).map(r => string(String(r), 2000, '学习建议')) : [], provisional: true, status: 'pending-review', source: 'model-assessPortfolio', evidenceIds: [...ids], evidence, evidenceSelection:{selected:evidence.length,historyRetained:true},revision: snapshot.revision, createdAt: now() };
}
function pendingReport(userId) {
  const extra=insertion('report_jobs',['user_id','course_id','status','updated_at'],[userId,'ai-pm','pending',now()]);
  extra.suffix=' ON CONFLICT(user_id,course_id) DO NOTHING';return extra;
}
async function generateReport(store,userId,env,expectedRevision) {
  const enrollment=await store.enrollment(userId);
  if(expectedRevision!==undefined&&enrollment.revision!==expectedRevision) fail(409,'REVISION_CONFLICT','内容已更新，请刷新后重试报告。');
  const snapshot=await courseState(store,userId);
  if(snapshot.completedDays.length!==5) fail(422,'REPORT_NOT_READY','请先完成五天有效提交再重评。');
  if(snapshot.report&&!snapshot.report.stale&&snapshot.reportJob?.status==='ready') return snapshot;
  const job=await store.startReport(enrollment);
  if(!job) return courseState(store,userId);
  try {
    // Lease/version must still match the snapshot after asynchronous reads.
    const current=await store.one('SELECT token,evidence_version FROM report_jobs WHERE user_id=? AND course_id=?',userId,'ai-pm');
    if(current.token!==job.token||current.evidence_version!==job.evidence_version) return courseState(store,userId);
    const report=await reportFor(store,userId,env,snapshot,await catalog());
    await store.finishReport(job,report);
  } catch(error) {
    const safe=error instanceof PlatformError?error:new PlatformError(500,'REPORT_GENERATION_FAILED','报告暂时未能生成，请重试。');
    await store.finishReport(job,null,safe);
  }
  return courseState(store,userId);
}
function validateDraft(draft) {
  keys(draft, ['courses','lessons','careers','notes','rubric','diagnostic','posttest','projectBrief']);
  if (encoder.encode(JSON.stringify(draft)).length > 64000) fail(413, 'CATALOG_TOO_LARGE', '课程草稿过大。');
  if (!Array.isArray(draft.courses) || draft.courses.length < 1 || draft.courses.length > 30) fail(422, 'INVALID_CATALOG', '草稿须含有课程列表。');
  const ids = new Set();
  for (const course of draft.courses) {
    if (!object(course) || typeof course.id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(course.id) || ids.has(course.id) || typeof course.title !== 'string' || !course.title.trim()) fail(422, 'INVALID_CATALOG', '课程 ID 或标题无效。');
    ids.add(course.id);
    if (course.id !== 'ai-pm' && ['available','active','published','live'].includes(course.status)) fail(422, 'COURSE_UNAVAILABLE', '当前仅 ai-pm 可开放报名。');
  }
  return draft;
}

const routes = {
  '/status': ['GET'], ...AUTH_ROUTES,
  '/profile': ['PATCH'], '/learning': ['GET'], '/enroll': ['POST'], '/courses/ai-pm/state': ['GET','PUT'],
  '/courses/ai-pm/diagnostic': ['POST'], '/courses/ai-pm/submit': ['POST'], '/courses/ai-pm/materials':['GET'], '/agent/run': ['POST'], '/roles/chat': ['POST'],
  '/export': ['GET'], '/imports/legacy': ['POST'], '/admin/overview': ['GET'], '/admin/catalog': ['GET','PUT'],
  '/admin/catalog/publish': ['POST'], '/admin/reviews': ['POST'],
  '/courses/ai-pm/diagnostic/skip':['POST'], '/courses/ai-pm/transfer':['GET','POST'],
  '/courses/ai-pm/report/retry':['POST'],
  '/exams/catalog':['GET'], '/exams/samples':['GET'], '/exams/sample-record':['POST'],
  '/exams/start':['POST'], '/exams/attempt':['GET','PUT'], '/exams/submit':['POST'],
  '/exams/history':['GET'], '/exams/wrong':['GET'], '/exams/appeal':['POST'], '/exams/appeals':['GET'],
  '/admin/questions':['GET','PUT'], '/admin/questions/review':['POST'],
  '/admin/questions/publish':['POST'], '/admin/questions/unpublish':['POST'], '/admin/questions/appeals/resolve':['POST'],
};

/** Worker and Node share this handler. D1 schema is migrated externally. */
export async function handlePlatform(request, env = {}, ctx = {}) {
  try {
    const url = new URL(request.url);
    if (url.pathname !== ROOT && !url.pathname.startsWith(ROOT + '/')) fail(404, 'NOT_FOUND', '接口不存在。');
    const path = url.pathname.slice(ROOT.length) || '/';
    const news=path.startsWith('/news/');
    const methods=NEWS_TRAINING_ROUTES[path]??routes[path];
    if (!methods&&!news) fail(404, 'NOT_FOUND', '接口不存在。');
    if (methods&&!methods.includes(request.method)) return json({ error: { code: 'METHOD_NOT_ALLOWED', message: '该接口不支持此请求方法。' } }, 405, { allow: methods.join(', ') });
    if (path === '/status') return json({ version: 'v16', modelConfigured: modelConfigured(env), storageConfigured: !!env.DB?.prepare&&!!env.DB?.batch, authMode: modeFor(env), authOptions: authOptions(env) });
    if (path === '/auth/options') return json(authOptions(env));
    if (!env.DB?.prepare || !env.DB?.batch) fail(503, 'STORAGE_NOT_CONFIGURED', '持久化存储尚未配置。');
    const store = new Storage(env.DB);
    if (request.method !== 'GET') sameOrigin(request);
    if (path === '/exams/catalog' || path === '/exams/samples') return await handleExams({path,request,store,actor:null,env});
    const auth = await createAuthContext({ store, request, env });
    if (Object.hasOwn(AUTH_ROUTES, path)) {
      const input = ['/auth/register','/auth/login','/auth/bind/email','/auth/bind/chatgpt'].includes(path) ? await body(request) : undefined;
      return await handleAuth({ store, request, env, auth }, path, input);
    }
    const { row, actor, userId } = requireAuth(auth, request, env);
    if(NEWS_TRAINING_ROUTES[path]) return handleNewsTraining({request,path,env,user:actor,input:request.method==='GET'?undefined:await body(request)});
    if(news){const {handleNews}=await import('./news-api.mjs');return handleNews(request,env,{user:actor});}
    if(path.startsWith('/exams/') || path.startsWith('/admin/questions')) return await handleExams({path,request,store,actor,env,input:request.method==='GET'?undefined:await body(request)});
    if(path==='/courses/ai-pm/transfer') return json(await handleTransfer({store,userId,request,input:request.method==='POST'?await body(request):undefined,catalog:await catalog()}));
    if(path==='/courses/ai-pm/diagnostic/skip') {
      keys(await body(request),[]);
      const enrollment=await store.enrollment(userId), state=parse(enrollment.state_json);
      const pretest=await store.one("SELECT id FROM diagnostics WHERE user_id=? AND course_id='ai-pm' AND phase='pre'",userId);
      if(!pretest && !state.diagnosticSkipped) await store.mutate(enrollment,{...state,diagnosticSkipped:true});
      return json(await courseState(store,userId));
    }
    if (path === '/profile') {
      const input = await body(request);
      keys(input,['name','major','year','careerGoal','experience','weeklyHours','onboardingVersion','learningIntent']);
      const profile = {};
      for (const [k,max] of [['major',150],['year',80],['careerGoal',1000],['experience',5000]]) if (input[k] !== undefined) profile[k] = string(input[k],max,'档案字段');
      if (input.weeklyHours !== undefined) {
        if (typeof input.weeklyHours !== 'number' || !Number.isFinite(input.weeklyHours) || input.weeklyHours < 0 || input.weeklyHours > 168) fail(422,'INVALID_PROFILE','每周学习时间须为 0 至 168 小时。');
        profile.weeklyHours = input.weeklyHours;
      }
      if (input.onboardingVersion !== undefined) {
        if (!Number.isInteger(input.onboardingVersion) || input.onboardingVersion !== 1) fail(422,'INVALID_PROFILE','引导版本须为整数 1。');
        profile.onboardingVersion = 1;
      }
      if (input.learningIntent !== undefined) {
        if (!['explore','improve'].includes(input.learningIntent)) fail(422,'INVALID_PROFILE','学习意向须为 explore 或 improve。');
        profile.learningIntent = input.learningIntent;
      }
      const name = input.name !== undefined ? string(input.name,80,'姓名',{min:1,trim:true}) : null;
      if (name !== null && !name) fail(422,'INVALID_NAME','请填写姓名。');
      const timestamp = now();
      // Merge into the current row at write time so overlapping patches retain
      // unrelated fields, an omitted name, and the first completion timestamp.
      await store.run(`UPDATE users SET name=coalesce(?,name),
        profile_json=json_patch(json_patch(profile_json,?),
          CASE WHEN ?=1 THEN json_object('onboardingCompletedAt',coalesce(json_extract(profile_json,'$.onboardingCompletedAt'),?)) ELSE '{}' END),
        updated_at=? WHERE id=?`,name,JSON.stringify(profile),input.onboardingVersion??null,timestamp,timestamp,userId);
      return json({user:publicUser(await store.user(userId),env,auth.trustedIdentity)});
    }
    if (path === '/learning' || path === '/export') {
      const enrolled = await store.all('SELECT course_id FROM enrollments WHERE user_id=? ORDER BY course_id',userId);
      const courses = [];
      for (const e of enrolled) courses.push(await store.state(userId,e.course_id));
      const reports = await store.reports(userId), artifacts = await store.artifacts(userId);
      const newsLearning = await readNewsLearning({db:env.DB,userId,includeHistory:path === '/export'});
      if (path === '/export') {
        const attempts=(await store.all('SELECT id,mode,status,answers_json,result_json,started_at,submitted_at FROM exam_attempts WHERE user_id=? ORDER BY started_at,id',userId)).map(r=>({id:r.id,mode:r.mode,status:r.status,answers:parse(r.answers_json),result:r.result_json?parse(r.result_json):null,startedAt:r.started_at,submittedAt:r.submitted_at}));
        const appeals=await store.all('SELECT id,attempt_id,question_id,question_version,reason,response,status,created_at,resolved_at FROM exam_appeals WHERE user_id=? ORDER BY created_at,id',userId);
        return json({version:'v16',exportedAt:now(),user:actor,courses,reports,artifacts,newsLearning,exams:{attempts,appeals}},200,{'content-disposition':'attachment; filename="first-shift-learning.json"'});
      }
      return json({enrollments:courses.map(({courseId,state,revision,completedDays,updatedAt})=>({courseId,state,revision,completedDays,updatedAt})),reports,artifacts,newsLearning});
    }
    if (path === '/enroll') {
      const input=await body(request); keys(input,['courseId']);
      if (input.courseId !== 'ai-pm') fail(422,'COURSE_UNAVAILABLE','该课程尚未开放报名，当前仅 AI 产品经理可学习。');
      await store.enroll(userId); return json(await courseState(store,userId));
    }
    if(path==='/courses/ai-pm/materials') {
      await store.enrollment(userId);
      const {toolVersionMaterial}=await import('./tools.mjs');
      const material=toolVersionMaterial();
      const safe=['id','title','content','kind','actions','simulation','audience','publishedAt','timezone','deadline','eventId','version','supersedes','supersededBy','readFault'];
      return json({sources:material.sources.map(source=>Object.fromEntries(safe.filter(key=>Object.hasOwn(source,key)).map(key=>[key,source[key]]))),datasetVersion:material.version});
    }
    if (path === '/courses/ai-pm/state') {
      if (request.method === 'GET') return json(await courseState(store,userId));
      const input=await body(request); keys(input,['revision','state']);
      if (!Number.isSafeInteger(input.revision) || input.revision < 0) fail(422,'INVALID_REVISION','状态 revision 无效。');
      const enrollment=await store.enrollment(userId);
      if (input.revision !== enrollment.revision) fail(409,'REVISION_CONFLICT','内容已更新，请刷新后合并未保存文字。');
      const before=parse(enrollment.state_json), after=await validateState(input.state,before,store,userId);
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        const changes=changedDay(before,after,await catalog(),(await store.state(userId)).state);
        if(JSON.stringify(before.evaluationCases)!==JSON.stringify(after.evaluationCases)) {
          // V14 day-four submissions bind the five cases; grandfathered V13 submissions do not.
          const current=await store.state(userId);
          if(current.submissions.some(s=>s.day===4&&!s.stale&&s.evidence.some(e=>e.type==='evaluation-table'&&e.caseChecks))) changes.day=Math.min(changes.day??6,4);
        }
        await store.mutate(enrollment,after,{invalidateDay:changes.day,invalidateRuns:changes.configChanged,invalidateReports:changedV14Evidence(before,after)});
      }
      return json(await courseState(store,userId));
    }
    if (path === '/courses/ai-pm/diagnostic') {
      const input=await body(request); keys(input,['phase','answers']);
      if (!['pre','post'].includes(input.phase)) fail(422,'INVALID_PHASE','测评阶段无效。');
      const enrollment=await store.enrollment(userId), snapshot=await store.state(userId), cat=await catalog();
      if (input.phase === 'post' && snapshot.completedDays.length !== 5) fail(422,'POSTTEST_NOT_READY','请完成五天作品后进行后测。');
      const result=scoreDiagnostic(cat,input.phase,input.answers), extras=[];
      const previous=snapshot.state[input.phase==='pre'?'pretest':'posttest'];
      // An identical delivery is idempotent; report retry is an explicit route.
      if(previous&&JSON.stringify(previous.items.map(i=>[i.questionId,i.answer]))===JSON.stringify(result.items.map(i=>[i.questionId,i.answer]))) return json({result:previous,...snapshot,requirements:requirementsFor(snapshot,cat)});
      const diagnostic=insertion('diagnostics',['id','user_id','course_id','phase','result_json','created_at'],[result.id,userId,'ai-pm',input.phase,JSON.stringify(result),result.createdAt]);
      diagnostic.suffix=' ON CONFLICT(user_id,course_id,phase) DO UPDATE SET id=excluded.id,result_json=excluded.result_json,created_at=excluded.created_at';
      extras.push(diagnostic);
      if (input.phase==='post') extras.push(pendingReport(userId));
      await store.mutate(enrollment,parse(enrollment.state_json),{invalidateDay:input.phase === 'pre'?1:undefined,invalidateReports:true,extras});
      const saved=input.phase==='post'?await generateReport(store,userId,env):await courseState(store,userId);
      return json({result,...saved});
    }
    if(path==='/courses/ai-pm/report/retry') {
      const input=await body(request);keys(input,['revision']);
      if(!Number.isSafeInteger(input.revision)||input.revision<0) fail(422,'INVALID_REVISION','状态 revision 无效。');
      return json(await generateReport(store,userId,env,input.revision));
    }
    if (path === '/courses/ai-pm/submit') {
      const input=await body(request); keys(input,['day']);
      if (!Number.isInteger(input.day) || input.day < 1 || input.day > 5) fail(422,'INVALID_DAY','提交日必须为 1 至 5。');
      const enrollment=await store.enrollment(userId), snapshot=await store.state(userId);
      const existing=snapshot.submissions.find(s=>s.day===input.day&&!s.stale);
      if (existing) return json({...snapshot,submission:existing,requirements:requirementsFor(snapshot,await catalog())});
      const cat=await catalog(), docKey=gateSubmission(snapshot,input.day,cat), submissionId=id();
      const evidence=submissionEvidence(snapshot,input.day,submissionId,docKey), createdAt=now();
      const extras=[insertion('submissions',['id','user_id','course_id','day','evidence_json','saved_revision','created_at'],[submissionId,userId,'ai-pm',input.day,JSON.stringify(evidence),enrollment.revision+1,createdAt])];
      if (input.day===5) extras.push(pendingReport(userId));
      await store.mutate(enrollment,parse(enrollment.state_json),{invalidateDay:input.day,extras});
      const saved=input.day===5?await generateReport(store,userId,env):await courseState(store,userId);
      return json({...saved,submission:saved.submissions.find(s=>s.id===submissionId)});
    }
    if (path === '/agent/run') {
      const input=await body(request); keys(input,['courseId','mode','input']);
      if (input.courseId!=='ai-pm' || !['baseline','candidate'].includes(input.mode)) fail(422,'INVALID_RUN','课程或 Agent 模式无效。');
      const text=string(input.input,6000,'Agent 输入',{min:1});
      const enrollment=await store.enrollment(userId), state=parse(enrollment.state_json);
      let result,problem;
      try {result=await agentCall(store,userId,env,'runProductAgent',{input:text,config:state.agentConfig,mode:input.mode});}
      catch(error) {if(!error.agentFailure)throw error;problem=error;result=error.agentFailure;}
      if (!object(result) || !['succeeded','failed'].includes(result.status) || (result.status==='succeeded'&&typeof result.output!=='string') || !Array.isArray(result.trace)) fail(502,'INVALID_AGENT_RESULT','Agent 返回结果格式无效。');
      const run={id:id(),mode:input.mode,input:text,output:string(result.output??'',40000,'Agent 输出'),trace:result.trace,configVersion:result.configVersion,status:result.status,usage:result.usage??{},model:String(result.model??''),createdAt:now(),revision:enrollment.revision+1,...(problem?{error:result.error}:{})};
      if (encoder.encode(JSON.stringify(run)).length > 180000) fail(502,'AGENT_RESULT_TOO_LARGE','Agent 返回结果过大。');
      run.sourceRevision=enrollment.revision;
      const savedRun=await store.persistRun(enrollment,run,state.agentConfig);
      return json({run:savedRun,revision:(await store.enrollment(userId)).revision,...(problem?{error:result.error}:{})},problem?.status??200);
    }
    if (path === '/roles/chat') {
      const input=await body(request); keys(input,['courseId','role','message']);
      if (input.courseId!=='ai-pm'||!ROLES.includes(input.role)) fail(422,'INVALID_ROLE','课程或沟通角色无效。');
      const text=string(input.message,4000,'消息',{min:1});
      const enrollment=await store.enrollment(userId), state=parse(enrollment.state_json);
      const prior=await store.all('SELECT message_json FROM messages WHERE user_id=? AND course_id=? AND role=? ORDER BY created_at DESC,id DESC LIMIT 12',userId,'ai-pm',input.role);
      const history=prior.reverse().flatMap(r=>{const m=parse(r.message_json);return [{role:'user',content:m.content},{role:'assistant',content:m.reply}];});
      const cat=await catalog();
      const startedAt=now(),attemptId=id();
      let result,problem;
      try {
        result=await agentCall(store,userId,env,'chatRole',{role:input.role,message:text,history,project:{...cat.PROJECT_BRIEF,docs:state.docs,decisions:state.decisions,board:state.board,agentConfig:state.agentConfig,notes:state.notes}});
        if (!object(result)||typeof result.reply!=='string') fail(502,'INVALID_AGENT_RESULT','角色回复格式无效。');
      } catch(error) {if(!(error instanceof PlatformError)) throw error;problem=error;result=error.agentFailure??{};}
      const attempt={id:attemptId,role:input.role,content:text,status:problem?'failed':'succeeded',startedAt,createdAt:now(),usage:result.usage??{},usageKnown:Number.isInteger(result.usage?.modelCalls)&&result.usage.verifiedModelCalls===result.usage.modelCalls,model:String(result.model??''),trace:result.trace??[],...(problem?{error:result.error??{code:problem.code,message:problem.message}}:{})};
      const message=problem?null:{id:attemptId,role:input.role,content:text,reply:string(result.reply,20000,'角色回复'),usage:result.usage??{},model:String(result.model??''),createdAt:attempt.createdAt};
      if(message) attempt.messageId=message.id;
      await store.persistMessage(enrollment,message,attempt);
      return json({...(!problem?{reply:message.reply,message}:{error:attempt.error}),attempt,revision:(await store.enrollment(userId)).revision},problem?.status??200);
    }
    if (path === '/imports/legacy') {
      const input=await body(request); keys(input,['title','content','sourceVersion']);
      if (typeof input.content==='string'&&encoder.encode(input.content).length>64000) fail(413,'IMPORT_TOO_LARGE','历史作品内容过大。');
      const artifact={id:id(),title:string(input.title,150,'标题',{min:1}),content:string(input.content,64000,'历史作品',{min:1}),sourceVersion:string(input.sourceVersion,40,'来源版本',{min:1}),kind:'legacy-simulation',countsForCompletion:false,createdAt:now()};
      await store.run('INSERT INTO artifacts(id,user_id,title,content,source_version,kind,created_at) VALUES(?,?,?,?,?,?,?)',artifact.id,userId,artifact.title,artifact.content,artifact.sourceVersion,artifact.kind,artifact.createdAt);
      return json({artifact});
    }
    if (path.startsWith('/admin/')) {
      if (!['teacher','admin'].includes(actor.role)) fail(403,'STAFF_REQUIRED','需要教师或管理员授权。');
      if (path==='/admin/overview') {
        const allowed=actor.role==='admin' ? await store.all('SELECT * FROM users ORDER BY created_at,id LIMIT 501') : await store.all('SELECT DISTINCT u.* FROM users u JOIN class_members m ON m.user_id=u.id JOIN teacher_class_grants g ON g.class_id=m.class_id WHERE g.teacher_id=? ORDER BY u.created_at,u.id LIMIT 501',userId);
        const users=[];
        for (const u of allowed.slice(0,500)) {
          const courses=await store.all('SELECT course_id,revision,updated_at FROM enrollments WHERE user_id=?',u.id);
          for (const c of courses) c.completedDays=(await store.all('SELECT day FROM submissions WHERE user_id=? AND course_id=? AND stale=0 ORDER BY day',u.id,c.course_id)).map(s=>s.day);
          users.push({...publicUser(u,env),enrollments:courses,reports:(await store.reports(u.id)).map(({id,stale,status,dimensions,createdAt,reviews})=>({id,stale,status,dimensions,createdAt,reviews}))});
        }
        const classes=actor.role==='admin'?await store.all('SELECT id,name FROM classes ORDER BY id'):await store.all('SELECT c.id,c.name FROM classes c JOIN teacher_class_grants g ON g.class_id=c.id WHERE g.teacher_id=? ORDER BY c.id',userId);
        return json({scope:actor.role==='admin'?'all-users':'granted-classes',users,classes,truncated:allowed.length>500,capabilities:{readOnlyOverview:true,catalogDrafts:actor.role==='admin',reportReview:true,rosterManagement:false}});
      }
      if (path==='/admin/reviews') {
        const input=await body(request); keys(input,['reportId','scores','notes']);
        const report=await store.one('SELECT * FROM reports WHERE id=?',string(input.reportId,100,'报告 ID',{min:1}));
        if (!report || !await store.authorizedUser(actor,report.user_id)) fail(404,'REPORT_NOT_FOUND','报告不存在或不在授权范围内。');
        if (report.stale) fail(409,'REPORT_STALE','报告对应作品已修改，请重新生成报告后复核。');
        const parsed=parse(report.report_json); keys(input.scores,parsed.dimensions.map(d=>d.id));
        for (const [key,value] of Object.entries(input.scores)) {
          if (value!==null&&(!Number.isInteger(value)||value<0||value>4)) fail(422,'INVALID_REVIEW','复核分数须为 0 至 4 或 null。');
          if (value!==null&&!parsed.dimensions.find(d=>d.id===key)?.evidenceIds.length) fail(422,'MISSING_REVIEW_EVIDENCE','缺乏证据的维度不能给能力分数。');
        }
        const notes=string(input.notes??'',6000,'复核意见'), reviewId=id(), createdAt=now();
        await store.db.batch([
          store.stmt('INSERT INTO report_reviews(id,report_id,reviewer_id,scores_json,notes,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM reports WHERE id=? AND stale=0)',reviewId,report.id,userId,JSON.stringify(input.scores),notes,createdAt,report.id),
          store.stmt('INSERT INTO audit_log(id,actor_id,action,target_id,details_json,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM report_reviews WHERE id=?)',id(),userId,'report.review',report.id,JSON.stringify({reviewId,scores:input.scores}),createdAt,reviewId),
        ]);
        if (!await store.one('SELECT id FROM report_reviews WHERE id=?',reviewId)) fail(409,'REPORT_STALE','报告已过时，请刷新后复核。');
        return json({review:{id:reviewId,reportId:report.id,reviewerId:userId,scores:input.scores,notes,createdAt}});
      }
      if (actor.role!=='admin') fail(403,'ADMIN_REQUIRED','需要管理员授权。');
      if (path==='/admin/catalog'&&request.method==='GET') {
        const versions=(await store.all('SELECT * FROM catalog_versions ORDER BY version DESC LIMIT 100')).map(v=>({version:v.version,draft:parse(v.draft_json),status:v.status,createdBy:v.created_by,reviewedBy:v.reviewed_by,createdAt:v.created_at,publishedAt:v.published_at}));
        return json({versions,runtimeCatalogChanged:false,publishingScope:'reviewed-version-records',rosterManagement:false});
      }
      if (path==='/admin/catalog') {
        const input=await body(request);keys(input,['draft']);const draft=validateDraft(input.draft),timestamp=now();
        const results=await store.db.batch([
          store.stmt('INSERT INTO catalog_versions(draft_json,status,created_by,created_at) VALUES(?,\'draft\',?,?)',JSON.stringify(draft),userId,timestamp),
          store.stmt('INSERT INTO audit_log(id,actor_id,action,target_id,details_json,created_at) VALUES(?,?,\'catalog.draft\',\'catalog\',?,?)',id(),userId,JSON.stringify({courseIds:draft.courses.map(c=>c.id)}),timestamp),
        ]);
        const version=await store.one('SELECT * FROM catalog_versions WHERE version=?',results[0].meta.last_row_id);
        return json({version:{version:version.version,draft:parse(version.draft_json),status:version.status,createdAt:version.created_at},runtimeCatalogChanged:false});
      }
      if (path==='/admin/catalog/publish') {
        const input=await body(request);keys(input,['version']);
        if (input.version!==undefined&&(!Number.isSafeInteger(input.version)||input.version<1)) fail(422,'INVALID_VERSION','课程版本无效。');
        const version=input.version ? await store.one('SELECT * FROM catalog_versions WHERE version=?',input.version) : await store.one('SELECT * FROM catalog_versions WHERE status=\'draft\' ORDER BY version DESC LIMIT 1');
        if (!version) fail(404,'DRAFT_NOT_FOUND','没有可审核发布的课程草稿。');
        if (version.status!=='draft') fail(409,'VERSION_ALREADY_PUBLISHED','该版本已经审核发布。');
        validateDraft(parse(version.draft_json));
        const timestamp=now();
        const results=await store.db.batch([
          store.stmt('UPDATE catalog_versions SET status=\'published\',reviewed_by=?,published_at=? WHERE version=? AND status=\'draft\'',userId,timestamp,version.version),
          store.stmt('INSERT INTO audit_log(id,actor_id,action,target_id,details_json,created_at) SELECT ?,?,\'catalog.publish\',?,?,? WHERE EXISTS(SELECT 1 FROM catalog_versions WHERE version=? AND published_at=?)',id(),userId,String(version.version),JSON.stringify({runtimeCatalogChanged:false}),timestamp,version.version,timestamp),
        ]);
        if (!results[0].meta.changes) fail(409,'VERSION_ALREADY_PUBLISHED','该版本已经审核发布。');
        return json({version:{version:version.version,status:'published',reviewedBy:userId,publishedAt:timestamp},runtimeCatalogChanged:false});
      }
    }
    fail(404,'NOT_FOUND','接口不存在。');
  } catch (error) {
    if (error instanceof PlatformError) return json({error:{code:error.code,message:error.message,...(error.details?{details:error.details}:{})}},error.status,error.code==='AUTH_RATE_LIMIT'?{'retry-after':String(error.details.retryAfterSeconds)}:{});
    // Never return SQL, credentials, upstream bodies, stack traces or native filesystem paths.
    return json({error:{code:'INTERNAL_ERROR',message:'服务暂时无法完成请求，请稍后重试。'}},500);
  }
}
