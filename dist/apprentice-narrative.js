import {STEPS} from './apprentice-data.js';

export const AVATARS = [
 {id:'leaf',label:'叶子',icon:'leaf',color:'sage'},
 {id:'compass',label:'指南针',icon:'compass',color:'blue'},
 {id:'sun',label:'太阳',icon:'sun',color:'clay'},
 {id:'coffee',label:'咖啡',icon:'coffee',color:'sand'}
];
export function freshProfile(){return {name:'',avatar:'leaf',registered:false};}
export function validateName(value){
 if(typeof value!=='string'||/[\u0000-\u001f\u007f-\u009f]/.test(value))return {ok:false,error:'称呼里不能包含控制字符。'};
 const name=value.normalize('NFC').trim().replace(/\s+/g,' ');
 if(!name)return {ok:false,error:'填一个称呼吧，同事会用它来叫你。'};
 if([...name].length>16)return {ok:false,error:'称呼最多16个字，可以换个短一点的昵称。'};
 if(!/^[\p{L}\p{N}\p{M} .·_-]+$/u.test(name))return {ok:false,error:'可以用中文、字母、数字、空格或中点，不要填网址和特殊符号。'};
 return {ok:true,name};
}
export function normaliseProfile(raw){
 const base=freshProfile(),checked=validateName(raw?.name);
 if(!raw?.registered||!checked.ok)return base;
 return {name:checked.name,avatar:AVATARS.some(a=>a.id===raw.avatar)?raw.avatar:base.avatar,registered:true};
}
export function hasProfile(s){return normaliseProfile(s.profile).registered;}
export function updateProfile(s,raw){
 const checked=validateName(raw.name);if(!checked.ok)return checked;
 s.profile=normaliseProfile({...raw,name:checked.name,registered:true});return {ok:true};
}

export const SCENES = {
 welcome:{id:'welcome',place:'AI 产品组办公室',time:'第一天 · 09:00',title:'今天，你来做产品经理。',lines:[
  {speaker:'narrator',text:'你把刚领到的工牌别好，走进办公室。窗边的同事抬起头，向你招了招手。'},
  {speaker:'mentor',text:'{name}，早上好。我是林岚，今天由我带你。先带你认识一下大家。'},
  {speaker:'design',text:'{name}，我是许知，做产品设计。等你有了想法，随时来找我聊。'},
  {speaker:'eng',text:'我叫陈屿，负责研发。{name}，需要做什么、哪些地方不好实现，我们一起看看。'},
  {speaker:'mentor',text:'我们在做“校园助手”，一个帮大学生处理日常任务的 AI 助手。今天会有个同学来聊活动策划，你来帮他问清需求。'},
  {speaker:'mentor',text:'没接触过 AI 也没关系。我会边做边讲，有不懂的随时问。我们从产品经理的工作开始。'}
 ]},
 review:{id:'review',place:'项目讨论区',time:'第一版 · 需求评审',title:'同事想听听你的想法。',lines:[
  {speaker:'design',text:'{name}，刚才那份方案我看了。结果里有流程、分工、费用，我们聊聊怎么排，才能让小宇好找。'},
  {speaker:'eng',text:'我还有个情况想确认：用户没写人数或预算怎么办？这些要在开发前讲清楚。'},
  {speaker:'mentor',text:'评审就是把需求拿给同事讨论。用自己的话说就好，点他们的名字能切换对话。'}
 ]},
 release:{id:'release',place:'AI 产品组办公室',time:'第一版 · 检查完成',title:'第一版检查完了。',lines:[
  {speaker:'eng',text:'编出来的截止日期已经处理了，同一份公告也复测过。可以按现在的范围发第一版。'},
  {speaker:'mentor',text:'辛苦了，{name}。你写的需求和检查记录都放进了工作台，随时可以翻。'},
  {speaker:'narrator',text:'两周后，团队又加了两个功能。你打开产品，发现首页看起来还是那个聊天框。'}
 ]},
 bridge:{id:'bridge',place:'你的工位',time:'两周后 · 新任务',title:'新功能，用户知道吗？',lines:[
  {speaker:'mentor',text:'{name}，现在校园助手也能排学习计划、整理公告了。你试试新版，我们再一起看这一周的使用记录。'},
  {speaker:'narrator',text:'屏幕上没有功能目录，只有一个空白输入框。你想起第一次使用它时，也不知道该从哪里问起。'}
 ]},
 development:{id:'development',place:'你的工位',time:'开发中 · 陈屿来找你',title:'一个没写进需求的情况。',lines:[
  {speaker:'eng',text:'{name}，面板基本接好了，有个地方想问你。用户已经写了字，再点卡片，是直接换掉吗？'},
  {speaker:'mentor',text:'这种细节经常到开发时才发现。距离上线还有三天，你得把原文怎么保留、这次做哪些说清楚。'}
 ]},
 audit:{id:'audit',place:'你的工位',time:'上线前 · 候选版本',title:'来试试做出来的版本。',lines:[
  {speaker:'eng',text:'{name}，候选版本发你了。点点卡片，看看是不是按我们说好的在走；有问题记下来找我。'},
  {speaker:'mentor',text:'这就叫走查。把自己当成第一次使用的人，照着需求亲手试一遍。公告卡片你多留意一下。'}
 ]}
};
export function freshStory(){return {seen:[],cursor:{}};}
export function normaliseStory(raw){
 const cursor={};for(const [id,scene] of Object.entries(SCENES))cursor[id]=Math.min(scene.lines.length-1,Math.max(0,Math.floor(Number(raw?.cursor?.[id])||0)));
 return {seen:Array.isArray(raw?.seen)?[...new Set(raw.seen.filter(id=>Object.hasOwn(SCENES,id)))]:[],cursor};
}
export function sceneFor(s){
 if(!hasProfile(s))return null;
 const step=STEPS[s.index],scene=SCENES[step.id];
 return scene&&(step.mode==='scene'||!s.story.seen.includes(step.id))?scene:null;
}
export function storyLine(s,id,index=s.story.cursor[id]||0){
 const scene=SCENES[id];if(!scene)return null;
 const line=scene.lines[Math.max(0,Math.min(scene.lines.length-1,index))];
 return {...line,text:line.text.replaceAll('{name}',normaliseProfile(s.profile).name||'新同学')};
}
export function stepScene(s,id,delta=1){
 const scene=SCENES[id];if(!scene)return;
 s.story.cursor[id]=Math.max(0,Math.min(scene.lines.length-1,(s.story.cursor[id]||0)+delta));
}
export function finishScene(s,id,{replay=false}={}){
 const step=STEPS[s.index];if(!SCENES[id]||(!replay&&step.id!==id))return;
 if(!s.story.seen.includes(id))s.story.seen.push(id);
 s.story.cursor[id]=SCENES[id].lines.length-1;
 if(!replay&&step.mode==='scene'&&s.index<STEPS.length-1){s.index++;s.unlocked=Math.max(s.unlocked,s.index);s.events.push({type:'step',id:STEPS[s.index].id,at:new Date().toISOString()});}
 s.events.push({type:'scene_read',id,replay,at:new Date().toISOString()});s.events=s.events.slice(-120);
}
