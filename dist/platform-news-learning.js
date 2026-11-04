import {NEWS_STAGES} from './platform-news-data.js';
// Pure HTML fragments; the platform shell owns routing, data reads and JSON downloads.
const stageNames = Object.fromEntries(NEWS_STAGES.map(stage => [stage.id, stage.title]));
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const array = value => Array.isArray(value) ? value : [];
const savedTime = value => { const d = new Date(value); return value && Number.isFinite(d.getTime()) ? d.toLocaleString('zh-CN', {timeZone:'Asia/Hong_Kong',hour12:false}) + '（香港时间）' : '尚无记录'; };
const resume = '<a href="#/news-training">继续资讯助手实训</a>';
const roles = { mentor: '带教导师', developer: '研发同事', designer: '设计同事' };
const statuses = { running: '进行中', succeeded: '已完成', failed: '失败' };
function label(labels, id, fallback) {
  return labels && Object.hasOwn(labels, id) && typeof labels[id] === 'string' ? labels[id] : fallback;
}
function savedDocuments(docs, labels) {
  return array(docs).map(doc => `<article class="news-learning-document">
    <h3>${escapeHTML(label(labels.documents, doc.id, doc.title || doc.id))}</h3>
    <pre>${escapeHTML(doc.content)}</pre>
  </article>`).join('');
}
function savedFeedback(work, labels) {
  if (!work) return '<p>尚无作品提交与规则反馈。</p>';
  const feedback = work.feedback;
  return `<article class="news-learning-feedback">
    <h3>作品反馈（规则核验）</h3>
    <p>提交版本 ${escapeHTML(work.revision)} · ${escapeHTML(savedTime(work.createdAt))}</p>
    <p>${work.stale === true ? '已过期：草稿版本已变化，请提交当前版本后查看新反馈。' : '对应当前草稿版本。'}</p>
    ${array(feedback?.feedback).length ? `<ul>${array(feedback.feedback).map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul>` : '<p>该提交未保存反馈文字。</p>'}
    ${array(feedback?.requirements).map(item => `<div>
      <h4>${escapeHTML(label(labels.stages, item.stage, label(stageNames, item.stage, item.stage)))}</h4>
      <ul>${array(item.checks).map(check => `<li>${escapeHTML(check.label)}：${check.met === true ? '已满足' : check.met === false ? '待补充' : '未记录'}</li>`).join('')}</ul>
      ${array(item.missing).length ? `<p>待补充：${array(item.missing).map(escapeHTML).join('；')}</p>` : ''}
    </div>`).join('')}
    ${array(feedback?.blockingTests).length ? `<p>阻塞走查：${array(feedback.blockingTests).map(escapeHTML).join('、')}</p>` : ''}
  </article>`;
}

/**
 * renderNewsLearning(summary, { view = 'overview', labels = {} }) -> HTML string.
 * labels: { stages: {id: title}, documents: {id: title}, roles: {id: title} }.
 * Null records and unsupported views contribute no markup to the existing learner page.
 */
export function renderNewsLearning(summary, { view = 'overview', labels = {} } = {}) {
  if (!summary || !['overview', 'documents', 'reports', 'history'].includes(view)) return '';
  labels = labels ?? {};
  let content;
  if (view === 'overview') {
    content = `<dl>
      <dt>当前阶段</dt><dd>${escapeHTML(label(labels.stages, summary.stage?.id, summary.stage?.label))}</dd>
      <dt>草稿版本</dt><dd>${escapeHTML(summary.revision)}</dd>
      <dt>最近保存</dt><dd>${escapeHTML(savedTime(summary.updatedAt))}</dd>
      <dt>已写文档</dt><dd>${escapeHTML(array(summary.documents).length)} 份</dd>
      <dt>作品提交</dt><dd>${summary.completed === true ? '当前版本已提交' : '尚未提交当前版本'}</dd>
    </dl>${summary.latestSubmission ? `<p>最近作品：版本 ${escapeHTML(summary.latestSubmission.revision)}，${summary.latestSubmission.stale === true ? '反馈已过期' : '反馈对应当前版本'}。</p>` : ''}`;
  } else if (view === 'documents') {
    content = savedDocuments(summary.documents, labels) || '<p>尚未保存文档正文。</p>';
  } else if (view === 'reports') {
    content = savedFeedback(summary.latestSubmission, labels);
  } else if (!summary.history) {
    content = '<p>本次未读取作品与同事评审历史。</p>';
  } else {
    content = `<h3>已提交作品版本</h3>${array(summary.history.submissions).map(work => `<details>
      <summary>版本 ${escapeHTML(work.revision)} · ${escapeHTML(savedTime(work.createdAt))} · ${work.stale === true ? '历史版本' : '当前版本'}</summary>
      ${savedDocuments(work.documents, labels)}${savedFeedback(work, labels)}
    </details>`).join('') || '<p>尚无作品提交。</p>'}
    <h3>同事评审历史（AI 对话）</h3>${array(summary.history.reviews).map(review => `<article>
      <h4>${escapeHTML(label(labels.roles, review.role, label(roles, review.role, review.role)))}</h4>
      <p>版本 ${escapeHTML(review.revision)} · ${escapeHTML(savedTime(review.createdAt))} · ${escapeHTML(label(statuses, review.status, review.status))}${review.stale === true ? ' · 已过期' : ''}</p>
      <h5>我的提问</h5><pre>${escapeHTML(review.message)}</pre>
      ${review.reply ? `<h5>同事回复</h5><pre>${escapeHTML(review.reply)}</pre>` : ''}
    </article>`).join('') || '<p>尚无同事评审。</p>'}`;
  }
  return `<section class="news-learning">
    <h2>${escapeHTML(summary.title)}</h2>
    <p>教学模拟案例；作品反馈为规则核验。</p>
    ${content}${resume}
  </section>`;
}
