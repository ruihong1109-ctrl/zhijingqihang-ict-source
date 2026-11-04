import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {NEWS_STAGES} from '../dist/platform-news-data.js';
import {createNewsClient, renderNewsApp} from '../dist/platform-news.js';

const draft = () => ({
  caseId: 'ai-news-assistant', version: 1, stage: 'intro', introAcknowledged: false,
  trial: {itemId: '', observation: ''}, choice: '',
  docs: {research: '', competition: '', decision: '', prd: '', review: '', acceptance: '', iteration: '', retro: ''},
  tests: [],
});
const clientWithDraft = () => {
  const client = createNewsClient({request: async () => ({})});
  client.model.user = {id: 'learner-1', name: '测试学员'};
  client.model.state = draft();
  return client;
};

test('intro uses the existing project scene and team portraits, and keeps the current stage visible', () => {
  const html = renderNewsApp(clientWithDraft().model);
  for (const file of [
    'dist/assets/narrative/bg-office-morning.webp',
    'dist/assets/narrative/linlan-neutral.webp',
    'dist/assets/narrative/xuzhi-neutral.webp',
    'dist/assets/narrative/chenyu-neutral.webp',
  ]) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${file} exists`);

  assert.match(html, /news-team-scene/);
  assert.match(html, /news-team-entry/);
  assert.match(html, /资讯助手团队办公室 · 教学情境/);
  assert.match(html, /林澜/);
  assert.match(html, /许知/);
  assert.match(html, /陈屿/);
  assert.match(html, /news-avatar[^>]*><img src="\/assets\/narrative\/linlan-neutral\.webp"/);
  assert.match(html, /<details class="news-stage-list">/);
  assert.match(html, /当前第1步，共10步/);
  assert.equal((html.match(/data-action="stage"/g) || []).length, NEWS_STAGES.length);
  assert.ok(html.includes(`<h1 id="news-stage-title" tabindex="-1">${NEWS_STAGES[0].title}</h1>`));
});

test('task navigation names creation and scheduled task cards without changing their actions', () => {
  const client = clientWithDraft();
  client.model.productTab = 'gui';
  let html = renderNewsApp(client.model);
  assert.match(html, /data-action="product-tab" data-tab="tasks"[^>]*>定时任务卡<\/button>/);
  assert.match(html, /data-action="product-tab" data-tab="gui"[^>]*>创建任务<\/button>/);
  assert.match(html, /创建定时任务或编辑已有设置。先核对预览，确认后才会生效。/);
  assert.match(html, /data-action="gui-preview"/);
  assert.doesNotMatch(html, /GUI管理/);

  client.model.productTab = 'tasks';
  html = renderNewsApp(client.model);
  assert.match(html, /用自然语言提出任务/);
  assert.match(html, /data-action="lui-preview"/);
  assert.match(html, /还没有任务。提出需求后先核对预览。/);
});

test('brief, task, and run states render in Chinese while technical traces stay available', () => {
  const client = clientWithDraft();
  client.model.briefs = [
    {id: 'b1', status: 'insufficient_news', trigger: 'manual', summary: '只有一条来源。', items: []},
    {id: 'b2', status: 'success', trigger: 'scheduled', summary: '有来源的简报。', items: []},
  ];
  client.model.productTab = 'briefs';
  let html = renderNewsApp(client.model);
  assert.match(html, /资讯不足/);
  assert.match(html, /已生成/);
  assert.match(html, /本次简报没有附带可核对的原文来源/);
  assert.doesNotMatch(html, /news-brief-full/);
  assert.doesNotMatch(html, /insufficient_news|>success</);

  client.model.tasks = [{
    id: 't1', revision: 2, status: 'paused',
    config: {topic: 'AI', time: '08:00', timezone: 'Asia/Hong_Kong', windowHours: 24},
  }];
  client.model.productTab = 'tasks';
  html = renderNewsApp(client.model);
  assert.match(html, /已暂停/);

  client.model.runs = ['running', 'succeeded', 'failed', 'cancelled', 'skipped'].map((status, index) => ({
    id: `r${index}`, status, trigger: 'manual', createdAt: '2026-10-14T00:00:00Z',
    trace: [{status: 'succeeded', tool: 'read_news'}],
  }));
  client.model.productTab = 'runs';
  html = renderNewsApp(client.model);
  for (const label of ['进行中', '已完成', '失败', '已取消', '已跳过']) assert.ok(html.includes(label), `${label} is shown`);
  assert.match(html, /&quot;status&quot;: &quot;succeeded&quot;/);
});

test('long briefs show a sentence-bounded preview and keep the full escaped brief, sources, and trace expandable', () => {
  const client = clientWithDraft();
  const first = '本周简报包含阶段性进展，'.repeat(8) + '请检查来源。';
  const second = '下一句补充信息。';
  const remainder = '后续内容等待确认，'.repeat(20) + '<script>alert(1)</script>';
  const summary = `${first}${second}${remainder}`;
  client.model.briefs = [{
    id: 'long-brief', status: 'success', trigger: 'scheduled', summary,
    items: [{title: '可核对来源', url: 'https://example.com/story', sourceId: 'source-1'}],
    trace: [{status: 'succeeded', tool: 'read_news'}],
  }];
  client.model.productTab = 'briefs';

  const html = renderNewsApp(client.model);
  const preview = html.match(/<p class="news-prewrap">([^<]*)<\/p><details class="news-brief-full">/);
  assert.ok(preview, 'long brief has a preview followed by native details');
  assert.equal(preview[1], `${first}${second}…`);
  assert.ok(Array.from(preview[1].slice(0, -1)).length <= 200);
  assert.match(html, /<summary>展开完整简报<\/summary>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /可核对来源/);
  assert.match(html, /查看实际工具轨迹与来源/);
  assert.match(html, /&quot;tool&quot;: &quot;read_news&quot;/);
});

test('stage transition styling is brief, mobile route remains vertically bounded, and reduced motion is respected', () => {
  const css = readFileSync(new URL('../dist/platform-news.css', import.meta.url), 'utf8');
  assert.match(css, /\.news-stage-entering\{animation:news-stage-appear 220ms ease-out both\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.news-stage-entering\{animation:none\}\}/);
  assert.match(css, /@media\(max-width:680px\)\{[^}]*\.news-stage-nav \.news-stage-list ol\{[^}]*max-height:290px;[^}]*overflow-y:auto;overflow-x:hidden/s);
  assert.match(css, /:focus-visible/);
});
