import {fail,parse} from './storage.mjs';
import {LESSON_DIAGNOSTIC_MAP,EVALUATION_CASES,PROJECT_SCENES} from '../dist/platform-journey.js';

const ROLES=['manager','developer','designer','business','mentor','user'];
const DOCS=['brief','research','prd','review','retro'];
export const V14_STATE_FIELDS=['journey','chatDrafts','evaluationCases','feedbackItems','entryPrototype'];
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function keys(v,allowed) {if(!record(v)||Object.keys(v).some(k=>!allowed.includes(k))) fail(422,'INVALID_FIELDS','请求含有不允许的字段。');}
function text(v,max) {if(typeof v!=='string'||v.length>max||v.includes('\0')) fail(422,'INVALID_INPUT','学习字段格式或长度无效。');return v;}
function boolean(v) {if(typeof v!=='boolean') fail(422,'INVALID_INPUT','展示偏好必须为布尔值。');return v;}
function choice(v,values) {if(!values.includes(v)) fail(422,'INVALID_INPUT','学习字段选项无效。');return v;}
function stringsPatch(input,previous,limits) {
  keys(input,Object.keys(limits)); const result={...previous};
  for(const [k,v] of Object.entries(input)) result[k]=text(v,limits[k]);
  return result;
}
function list(input,max,convert) {
  if(!Array.isArray(input)||input.length>max) fail(422,'INVALID_INPUT','学习记录数量或格式无效。');
  const result=input.map(convert); if(new Set(result.map(i=>i.id)).size!==result.length) fail(422,'INVALID_INPUT','学习记录 ID 不可重复。');
  return result;
}
export function diagnosticWaives(state,lessonId) {
  const ids=LESSON_DIAGNOSTIC_MAP[lessonId];
  return !!ids?.length && ids.every(id=>state.pretest?.items?.some(item=>item.questionId===id&&item.correct===true));
}
export async function mergeV14State(input,state,store,userId) {
  const lessonIds=Object.keys(LESSON_DIAGNOSTIC_MAP);
  if(input.journey!==undefined) {
    const patch=input.journey;
    keys(patch,['intent','orientationSeen','sceneSeen','exploration','activities','portfolio']);
    const journey={...state.journey};
    if(patch.intent!==undefined) journey.intent=choice(patch.intent,['explore','improve']);
    if(patch.orientationSeen!==undefined) journey.orientationSeen=boolean(patch.orientationSeen);
    if(patch.sceneSeen!==undefined) {
      const valid=Object.values(PROJECT_SCENES).flatMap(scenes=>scenes.map(s=>s.id));
      if(!Array.isArray(patch.sceneSeen)||patch.sceneSeen.length>valid.length||patch.sceneSeen.some(v=>!valid.includes(v))) fail(422,'INVALID_INPUT','项目过场偏好无效。');
      journey.sceneSeen=[...new Set(patch.sceneSeen)];
    }
    if(patch.exploration!==undefined) journey.exploration=stringsPatch(patch.exploration,journey.exploration,{observation:6000,question:6000,proposal:6000,reflection:6000});
    if(patch.activities!==undefined) {
      keys(patch.activities,lessonIds); journey.activities={...journey.activities};
      for(const [lesson,activity] of Object.entries(patch.activities)) {
        keys(activity,['draft','revised','merged']);
        const value={...journey.activities[lesson]};
        for(const k of ['draft','revised']) if(activity[k]!==undefined) value[k]=text(activity[k],8000);
        if(activity.merged!==undefined) value.merged=boolean(activity.merged);
        journey.activities[lesson]=value;
      }
    }
    if(patch.portfolio!==undefined) journey.portfolio=text(patch.portfolio,8000);
    state.journey=journey;
  }
  if(input.chatDrafts!==undefined) state.chatDrafts=stringsPatch(input.chatDrafts,state.chatDrafts,Object.fromEntries(ROLES.map(r=>[r,6000])));
  if(input.entryPrototype!==undefined) state.entryPrototype=stringsPatch(input.entryPrototype,state.entryPrototype,{title:200,description:2000,example:2000,resultHint:1000});
  if(input.evaluationCases!==undefined) {
    state.evaluationCases=list(input.evaluationCases,10,item=>{
      keys(item,['id','input','expected','baselineRunId','candidateRunId','verdict','notes']);
      return {id:choice(item.id,EVALUATION_CASES.map(c=>c.id)),input:text(item.input,6000),expected:text(item.expected,3000),baselineRunId:text(item.baselineRunId??'',128),candidateRunId:text(item.candidateRunId??'',128),verdict:choice(item.verdict,['pending','pass','revise','blocked']),notes:text(item.notes??'',6000)};
    });
    for(const item of state.evaluationCases) for(const mode of ['baseline','candidate']) {
      const runId=item[`${mode}RunId`]; if(!runId) continue;
      const row=await store.one('SELECT mode,run_json,stale FROM runs WHERE id=? AND user_id=? AND course_id=?',runId,userId,'ai-pm');
      if(!row||row.mode!==mode||parse(row.run_json).input!==item.input||row.stale) fail(422,'INVALID_RUN_REFERENCE','评估引用必须对应本人当前配置、实际输入和运行模式。');
    }
  }
  if(input.feedbackItems!==undefined) {
    state.feedbackItems=list(input.feedbackItems,30,item=>{
      keys(item,['id','messageId','docKey','disposition','reason','resolution']);
      const result={id:text(item.id,100),messageId:text(item.messageId,128),docKey:choice(item.docKey,DOCS),disposition:choice(item.disposition,['open','accepted','deferred','disagreed']),reason:text(item.reason??'',4000),resolution:text(item.resolution??'',4000)};
      if(!result.id.trim()||!result.messageId) fail(422,'INVALID_INPUT','反馈必须关联真实对话。');
      return result;
    });
    for(const item of state.feedbackItems) if(!await store.one('SELECT id FROM messages WHERE id=? AND user_id=? AND course_id=?',item.messageId,userId,'ai-pm')) fail(422,'INVALID_MESSAGE_REFERENCE','反馈引用必须属于本人课程中的成功对话。');
  }
  return state;
}
export function changedV14Evidence(before,after) {
  return ['evaluationCases','feedbackItems','entryPrototype'].some(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])) || before.journey?.portfolio!==after.journey?.portfolio;
}
