export const NEWS_CASE_ID='ai-news-assistant';
export const NEWS_TIMEZONE='Asia/Hong_Kong';
export class NewsError extends Error {
 constructor(code,status,message,trace=[]) {super(message);this.code=code;this.status=status;this.trace=trace;}
}
export const fail=(code,status,message)=>{throw new NewsError(code,status,message);};
export const iso=value=>new Date(value).toISOString();
export const clock=env=>iso(typeof env.NEWS_NOW==='function'?env.NEWS_NOW():new Date());
export const uid=prefix=>`${prefix}_${crypto.randomUUID()}`;
export const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export function text(value,max=1000) {if(typeof value!=='string'||!value.trim()||value.length>max)fail('INVALID_INPUT',422,'输入内容为空或超过长度限制。');return value.trim();}
export function nextDaily(time,after) {
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))fail('INVALID_TIME',422,'请填写明确的24小时时间，例如08:00。');
 const now=new Date(after).getTime();if(!Number.isFinite(now))fail('INVALID_TIME',422,'时间格式无效。');
 const date=new Date(now+8*3600000).toISOString().slice(0,10);
 let at=new Date(`${date}T${time}:00+08:00`).getTime();if(at<=now)at+=86400000;
 return iso(at);
}
export function normalizeConfig(value) {
 if(!record(value)||Object.keys(value).some(k=>!['topic','time','timezone','frequency','windowHours','sourceIds','destination','missedPolicy'].includes(k)))fail('INVALID_CONFIG',422,'任务配置包含不支持的字段。');
 const topic=text(value.topic??'AI',100),time=text(value.time,5);
 nextDaily(time,new Date());
 if((value.timezone??NEWS_TIMEZONE)!==NEWS_TIMEZONE||(value.frequency??'daily')!=='daily'||(value.destination??'in_app')!=='in_app'||(value.missedPolicy??'skip')!=='skip')fail('INVALID_CONFIG',422,'当前支持香港时区每日站内简报，错过执行则跳过。');
 const windowHours=value.windowHours??24;
 if(!Number.isInteger(windowHours)||windowHours<1||windowHours>168)fail('INVALID_WINDOW',422,'资讯窗口须为1至168小时。');
 const sourceIds=value.sourceIds??['arxiv-ai','huggingface'];
 if(!Array.isArray(sourceIds)||!sourceIds.length||sourceIds.length>2||sourceIds.some(x=>!['arxiv-ai','huggingface'].includes(x))||new Set(sourceIds).size!==sourceIds.length)fail('INVALID_SOURCE',422,'请选择许可的公开资讯源。');
 return {topic,time,timezone:NEWS_TIMEZONE,frequency:'daily',windowHours,sourceIds:[...sourceIds].sort(),destination:'in_app',missedPolicy:'skip'};
}
export async function fingerprint(config) {
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(config)));
 return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
}
export function parseExplicitSchedule(message) {
 text(message,2000);
 if(/(?:或者|或是|左右|大概|约\d|工作日|周末|每周|不要|取消|停止|暂停|不需要|不再)/.test(message))return {clarification:'请确认是否创建每天执行的任务，并提供唯一、明确的香港时间。取消或暂停现有任务请从任务卡操作。'};
 if(!/(每天|每日|daily)/i.test(message))return {clarification:'请说明是否每天执行，以及具体的24小时时间。'};
 // No interpretation of relative dates or unqualified 12-hour clocks.
 const colon=message.match(/(?:早上|上午|下午|晚上|凌晨)?\s*([01]?\d|2[0-3]):([0-5]\d)/);
 const chinese=message.match(/(早上|上午|下午|晚上|凌晨)\s*(\d{1,2})\s*[点時时](?:\s*(\d{1,2})分?)?/);
 let hour,minute;
 if(colon){hour=Number(colon[1]);minute=Number(colon[2]);if(/下午|晚上/.test(colon[0])&&hour<12)hour+=12;}
 else if(chinese){hour=Number(chinese[2]);minute=Number(chinese[3]??0);if(['下午','晚上'].includes(chinese[1])&&hour<12)hour+=12;}
 else return {clarification:'请补充明确时间，例如“每天早上8点”或“每天20:00”。默认时区为Asia/Hong_Kong。'};
 if(hour>23||minute>59||/(?:点半|时半|時間|北京时间|纽约|上海|北京时区|UTC|GMT)/i.test(message))return {clarification:'请确认香港时区的具体24小时时间，例如08:30。'};
 const match=message.match(/过去\s*(\d+)\s*(小时|天)/),windowHours=match?Number(match[1])*(match[2]==='天'?24:1):24;
 const topicMatch=message.match(/(?:整理|关注|阅读|收集|关于|看)\s*([^，,。]{1,60}?)(?:新闻|资讯)/);
 const topic=topicMatch?topicMatch[1].replace(/^(?:过去\d+小时|把|的)+/g,'').trim()||'AI':'AI';
 return {config:normalizeConfig({topic,time:`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`,windowHours})};
}
