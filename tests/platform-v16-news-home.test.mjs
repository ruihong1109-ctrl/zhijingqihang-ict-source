import test from 'node:test';
import assert from 'node:assert/strict';
import {renderLearningHome} from '../dist/platform-welcome.js';

const newsLearning = {
  caseId: 'ai-news-assistant', title: 'AI资讯助手 · 定时简报',
  stage: {id: 'prd', label: '需求文档'}, revision: 4,
  updatedAt: '2026-10-14T04:00:00Z', completed: false,
  documents: [{id: 'prd', content: '我的方案'}], latestSubmission: null,
};
const learning = {enrollments: [], artifacts: [], reports: [], newsLearning};

test('news-only learner can resume the saved case without a false empty account', () => {
  const before = JSON.stringify(learning);
  const html = renderLearningHome({learning});
  assert.match(html, /href="#\/news-training"/);
  assert.match(html, /需求文档/);
  assert.match(html, /1 份/);
  assert.doesNotMatch(html, /还没有学习记录|继续校园助手项目|读取失败/);
  assert.equal(JSON.stringify(learning), before);
});

test('both saved cases keep their own continuation and progress', () => {
  const html = renderLearningHome({learning: {...learning, enrollments: [
    {courseId: 'ai-pm', completedDays: [1], state: {activeDay: 2, docs: {brief: '旧作品'}}},
  ]}});
  assert.match(html, /href="#\/news-training"/);
  assert.match(html, /href="#\/workspace\?day=2&amp;view=overview"/);
  assert.match(html, /1 \/ 5 天/);
  assert.doesNotMatch(html, /还没有学习记录/);
  assert.equal([...html.matchAll(/id="v15-continue-title"/g)].length, 1);
});

test('news read failure shows recovery rather than stale continuation', () => {
  const html = renderLearningHome({learning, error: new Error('读取失败')});
  assert.match(html, /data-action="reload"/);
  assert.doesNotMatch(html, /href="#\/news-training"/);
});

test('stored news stage renders as text on the learning home', () => {
  const html = renderLearningHome({learning: {...learning, newsLearning: {
    ...newsLearning, stage: {id: 'prd', label: '<img src=x onerror="alert(1)">'},
  }}});
  assert.match(html, /&lt;img src=x/);
  assert.doesNotMatch(html, /<img src=x/);
});
