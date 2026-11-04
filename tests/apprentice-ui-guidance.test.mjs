import test from 'node:test';
import assert from 'node:assert/strict';
import {getGuidance} from '../dist/apprentice-guidance.js';

test('带教优先定位真实缺项而且不修改业务状态',()=>{
  const input={task:{id:'C07.retest',objective:'复测修复版本'},gate:{canContinue:false,missingItems:['公告入口还未按原步骤复测'],targetId:'prototype-draft'},level:1};
  const before=JSON.stringify(input);const hint=getGuidance(input);
  assert.match(hint.text,/公告入口/);assert.equal(hint.targetId,'prototype-draft');assert.equal(JSON.stringify(input),before);
});
test('三级帮助提供开始动作，不提供提交或通关事件',()=>{
  const task={id:'C00.budget',objective:'核算费用'};
  const hint=getGuidance({task,gate:{missingItems:['需要当前计算结果']},level:3});
  assert.match(hint.text,/物料|费用/);assert.equal(hint.targetId,'budget-material');assert.equal(hint.event,undefined);
});
test('没有缺项时给出当前准确的接续动作',()=>{
  const hint=getGuidance({task:{id:'C04.document',objective:'提交问题分析',primaryAction:'给入口想个办法'},gate:{canContinue:true,missingItems:[]},level:1});
  assert.match(hint.text,/给入口想个办法/);
});
