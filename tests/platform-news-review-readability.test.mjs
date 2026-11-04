import test from 'node:test';
import assert from 'node:assert/strict';
import {createNewsClient, renderNewsApp} from '../dist/platform-news.js';

const draft = stage => ({
  caseId: 'ai-news-assistant', version: 1, stage, introAcknowledged: false,
  trial: {itemId: '', observation: ''}, choice: '',
  docs: {research: '', competition: '', decision: '', prd: '', review: '', acceptance: '', iteration: '', retro: ''},
  tests: [],
});

function renderStage(stage, roleMessages = []) {
  const client = createNewsClient({request: async () => ({})});
  client.model.user = {id: 'learner-1', name: '测试学员'};
  client.model.state = draft(stage);
  client.model.revision = 6;
  client.model.roleMessages = roleMessages;
  return renderNewsApp(client.model);
}

test('intro names the AI news assistant consistently for assistive technology', () => {
  const html = renderStage('intro');

  assert.match(html, /class="news-team-entry" aria-label="资讯助手项目团队介绍"/);
  assert.match(html, /class="news-team-scene" role="img" aria-label="资讯助手团队办公室 · 教学情境"/);
  assert.match(html, /资讯助手团队办公室 · 教学情境/);
});

test('review history keeps the latest readable, folds earlier replies, and renders only safe text formatting', () => {
  const longReply = `历史开头\n${'完整历史评审内容'.repeat(300)}\n[历史节选；完整内容保留在账户记录中] 历史末尾未截断`;
  const html = renderStage('review', [
    {
      role: 'developer', message: '核对旧版边界 <img src=x onerror=alert(1)>', reply: longReply,
      runId: 'review-history-001', revision: 4, status: 'succeeded', createdAt: '2026-10-13T08:00:00Z',
    },
    {
      role: 'mentor', message: '补充检查记录', reply: '中间版本的完整回复。',
      runId: 'review-history-002', revision: 5, status: 'succeeded', createdAt: '2026-10-13T10:00:00Z',
    },
    {
      role: 'designer', message: '请检查 **入口术语**\n<script>alert("message")</script>',
      reply: '**最新建议**\n保留可读换行。\n\n[外部链接](https://example.invalid)',
      runId: 'review-latest-002', revision: 5, status: 'succeeded', createdAt: '2026-10-14T08:00:00Z',
    },
  ]);
  const section = html.match(/<div class="news-role-messages">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(section, 'review history is present in the rendered page');

  const disclosures = [...section.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/g)].map(match => match[0]);
  assert.equal(disclosures.length, 3, 'each review remains independently expandable');
  assert.doesNotMatch(disclosures[0], /<details\b[^>]*\bopen(?:\s|>)/, 'earlier review is collapsed by default');
  assert.doesNotMatch(disclosures[1], /<details\b[^>]*\bopen(?:\s|>)/, 'every earlier review is collapsed by default');
  assert.match(disclosures[0], /研发同事/);
  assert.match(disclosures[0], /16:00/);
  assert.match(disclosures[0], /作品 v4/);
  assert.match(disclosures[0], /review-history-001/);
  assert.match(disclosures[0], /历史末尾未截断/);
  assert.match(disclosures[0], /\[历史节选；完整内容保留在账户记录中\]/);

  assert.match(disclosures[1], /带教导师/);
  assert.match(disclosures[1], /作品 v5/);
  assert.match(disclosures[1], /review-history-002/);
  assert.match(disclosures[1], /中间版本的完整回复。/);

  assert.match(disclosures[2], /<details\b[^>]*\bopen(?:\s|>)/, 'latest review is expanded by default');
  assert.match(disclosures[2], /设计同事/);
  assert.match(disclosures[2], /16:00/);
  assert.match(disclosures[2], /作品 v5/);
  assert.match(disclosures[2], /最新建议/);
  assert.match(disclosures[2], /review-latest-002/);
  assert.match(disclosures[2], /<strong>最新建议<\/strong>/);
  assert.match(disclosures[2], /<strong>最新建议<\/strong><br>保留可读换行。<\/p>/);
  assert.match(disclosures[2], /<\/p><p>\[外部链接\]/);
  assert.match(disclosures[2], /&lt;script&gt;alert\(&quot;message&quot;\)&lt;\/script&gt;/);
  assert.match(disclosures[2], /\[外部链接\]\(https:\/\/example\.invalid\)/);
  assert.doesNotMatch(section, /<script\b|<img\b|href="https:\/\/example\.invalid"/i);
});

test('review rendering never invents a missing historical version and fallback keeps the requested version', async () => {
  const legacyHtml = renderStage('review', [{
    role: 'designer', message: '旧评审没有保存版本号', reply: '完整旧回复。',
    runId: 'legacy-review-001', status: 'succeeded', createdAt: '2026-10-12T08:00:00Z',
  }]);
  assert.match(legacyHtml, /作品版本未记录/);
  assert.doesNotMatch(legacyHtml, /作品 v6/);

  let requestedRevision;
  let client;
  client = createNewsClient({request: async (path, {body} = {}) => {
    requestedRevision = body.revision;
    client.model.revision = 9;
    return {reply: '这是针对原请求版本的回复。', run: {
      id: 'fallback-review-001', status: 'succeeded', createdAt: '2026-10-14T08:00:00Z',
    }};
  }});
  client.model.user = {id: 'learner-1', name: '测试学员'};
  client.model.state = draft('review');
  client.model.revision = 7;
  client.model.forms.role = 'designer';
  client.model.forms.roleMessage = '检查版本归属';

  await client.review();

  assert.equal(requestedRevision, 7);
  assert.equal(client.model.roleMessages[0].revision, 7);
  const fallbackHtml = renderNewsApp(client.model);
  assert.match(fallbackHtml, /作品 v7/);
  assert.doesNotMatch(fallbackHtml, /作品 v9/);
});
