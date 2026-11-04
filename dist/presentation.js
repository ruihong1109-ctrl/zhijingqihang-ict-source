import {freshState,docs} from './engine.js';
import {referenceBrief} from './case-data.js';
export function prepareScene(scene){
 const s=freshState();
 if(scene==='start')return s;
 s.sample=true;s.read=docs.map(x=>x.id);s.insight=referenceBrief.problem;
 s.brief={...referenceBrief,features:[...referenceBrief.features]};
 s.stage=2;s.unlocked=2;
 s.meeting=[{role:'boss',text:'资料和需求我都看过了。客户周五会来，我们先对齐这期能解决什么问题。请你来主持。'},{role:'eng',text:'日期概览、点击定位和跨天展示合计 2 个研发日，剩余 1 日留给走查修复。'}];
 if(['development','audit'].includes(scene)){
  s.stage=3;s.unlocked=3;s.meetingStarted=true;s.meetingDone=true;s.sceneOrigin='handoff';
  s.notes='团队交接：本期做只读月历、日期定位与跨天显示；拖拽与提醒暂缓。按需求检查日期、连续活动及取消状态。';
  s.meeting.push({role:'design',text:'交接已确认。日期要与事件对应，跨天两天都算占用。'});
  if(scene==='audit'){s.stage=4;s.unlocked=4;s.developmentDone=true;s.developmentOrigin='handoff';s.developmentNotes='团队交接：沿用评审范围，连续活动两天标记占用，详情展示完整起止；已取消事件从标记与详情过滤。';}
 }
 return s;
}
