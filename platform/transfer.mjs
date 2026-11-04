import {fail,id,now,parse} from './storage.mjs';

// Transfer practice is separate from scored diagnostics and psychological assessment.
export async function handleTransfer({store,userId,request,input,catalog}) {
 const task=catalog.TRANSFER_TASK;
 if(!task?.id||!Array.isArray(task.criteria)) fail(503,'TRANSFER_UNAVAILABLE','迁移练习内容尚未就绪。');
 const enrollment=await store.enrollment(userId);
 const state=parse(enrollment.state_json);
 if(request.method==='POST'){
  if(!input||Object.keys(input).some(k=>!['response','revision'].includes(k)))fail(422,'INVALID_FIELDS','迁移练习字段无效。');
  if(!Number.isInteger(input.revision)||input.revision!==enrollment.revision)fail(409,'REVISION_CONFLICT','学习记录已有更新，请重新读取后保存你的答案。',{revision:enrollment.revision});
  const response=input.response;
  if(typeof response!=='string'||response.trim().length<80||response.length>6000||response.includes('\u0000'))fail(422,'INVALID_TRANSFER_RESPONSE','请用80至6000字说明你的判断、依据和下一步行动。');
  const timestamp=now();
  const submission={id:state.transfer?.id||id(),taskId:task.id,version:task.version,response:response.trim(),createdAt:state.transfer?.createdAt||timestamp,updatedAt:timestamp,feedback:{type:'self-check',scored:false,summary:'答案已保存。请按下列观察标准检查自己的推理；此处不生成职业适合性结论。',criteria:task.criteria.map(c=>({id:c.id,label:c.label,description:c.description}))}};
  const nextState={...state,transfer:submission};
  if(JSON.stringify(nextState).length>120000)fail(413,'STATE_TOO_LARGE','学习记录空间不足，请精简项目笔记后再保存。');
  await store.mutate(enrollment,nextState);
  return {task,submission,revision:enrollment.revision+1};
 }
 return {task,submission:state.transfer??null,revision:enrollment.revision};
}
