import {PHASES, PERSONS, POLICIES, LAB_SAMPLES, REPLAYS, METRICS, ENTRIES, VARIANTS, SCOPE_OPTIONS, SORTING_OPTIONS, ISSUES} from './episode-data.js';
import {renderOverview} from './episode-overview.js';

/** Pure activity views. The runtime owns events, focus, storage and progression. */
export function escapeHTML(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}
const e = escapeHTML;
const rows = value => Array.isArray(value) ? value : [];
const has = (value, key) => rows(value).includes(key);
const last = value => rows(value).at(-1);
const taskName = key => ({activity:'活动安排', notice:'课程公告', material:'复习资料'}[key] || '任务草稿');
const policyName = key => POLICIES.find(item => item.id === key)?.title || '尚未选择配置';
const focusName = key => ({discovery:'优先解决不清楚能做什么', input:'优先解决不知道如何提交材料'}[key] || '尚未确定需求重点');
const hypothesisName = key => ({discovery:'新用户不清楚产品支持哪些任务', quality:'输出质量影响新用户继续使用', speed:'响应等待影响新用户继续使用'}[key] || '尚未提出待验证假设');
const button = (label, action, value = '', {selected, disabled = false, primary = false, className = ''} = {}) => `<button type="button" class="ep-button ${primary ? 'ep-primary' : ''} ${className}" data-action="${e(action)}" data-value="${e(value)}"${selected === undefined ? '' : ` aria-pressed="${Boolean(selected)}"`}${disabled ? ' disabled' : ''}>${e(label)}</button>`;
const fill = (label, text) => `<button type="button" class="ep-button ep-sample" data-fill="${e(text)}">${e(label)}</button>`;
const submit = (label, {disabled = false} = {}) => `<button type="submit" class="ep-button ep-primary"${disabled ? ' disabled' : ''}>${e(label)}</button>`;
const tag = (text, tone = '') => `<span class="ep-tag ${tone ? `ep-tag-${e(tone)}` : ''}">${e(text)}</span>`;
const actions = html => `<div class="ep-actions">${html}</div>`;
const form = (type, html) => `<form data-form="${e(type)}" class="ep-form">${html}</form>`;
const area = (id, label, value = '', {placeholder = '', required = false, readonly = false, lines = 3, minlength = 0, help = ''} = {}) => `<div class="ep-field"><label for="${e(id)}">${e(label)}</label><textarea id="${e(id)}" name="text" rows="${lines}" maxlength="4000"${minlength ? ` minlength="${e(minlength)}"` : ''} placeholder="${e(placeholder)}"${required ? ' required' : ''}${readonly ? ' readonly' : ''} aria-describedby="${e(id)}-help">${e(value)}</textarea><p id="${e(id)}-help" class="ep-input-feedback">${e(help || (readonly ? '请先确认或取消替换，再继续编辑。' : required ? '请填写具体内容后提交。' : '编辑后保存，再验证任务切换时的草稿处理。'))}</p></div>`;
const object = (kind, title, meta, body) => `<section class="ep-object ep-${e(kind)}" aria-labelledby="${e(kind)}-title"><header class="ep-object-head"><h2 id="${e(kind)}-title">${e(title)}</h2>${meta || ''}</header>${body}</section>`;
const empty = text => `<div class="ep-empty"><p>${e(text)}</p></div>`;
const choice = (title, description, action, value, selected, {disabled = false} = {}) => `<button type="button" class="ep-choice" data-action="${e(action)}" data-value="${e(value)}" aria-pressed="${Boolean(selected)}"${disabled ? ' disabled' : ''}><span class="ep-choice-title">${e(title)}</span><span class="ep-choice-description">${e(description)}</span><span class="ep-choice-state">${disabled ? '获取至少两条访谈信息后选择' : selected ? '已选择' : '选择此项'}</span></button>`;

function metricEvidence() {
  const entries = [['首次使用', METRICS.users], ['发送第一条请求', METRICS.firstRequest], ['发起产品支持的任务', METRICS.taskUsers], ['标记结果有帮助', METRICS.helpfulUsers]];
  const percentage = count => `${Number((count / METRICS.users * 100).toFixed(1))}%`;
  return `<section class="ep-metric-note"><h3>过去7天的首次使用记录</h3><p>${e(METRICS.text)}</p><div class="ep-table-wrap"><table class="ep-table"><caption class="ep-sr-only">各阶段按用户去重，分母均为${e(METRICS.users)}名首次使用者</caption><thead><tr><th scope="col">使用阶段</th><th scope="col">去重人数</th><th scope="col">占首次使用者比例</th></tr></thead><tbody>${entries.map(([title, count]) => `<tr><th scope="row">${e(title)}</th><td>${e(count)} 人</td><td>${e(count)} / ${e(METRICS.users)}（${e(percentage(count))}）</td></tr>`).join('')}</tbody></table></div><p class="ep-muted">${e(METRICS.provenance)}。目标是提高首次有效任务发起比例，同时观察结果有帮助的用户比例和草稿保留情况。</p><details class="ep-evidence"><summary>补充数据：响应耗时</summary><p>响应耗时中位数为 ${e(METRICS.medianSeconds)} 秒。该指标描述发送请求后的响应，发送前退出的原因仍需通过使用记录和访谈核实。</p></details></section>`;
}

function interviewFacts(value, limit = rows(value).length) {
  const facts = rows(value).slice(0, limit);
  return facts.length ? `<ul class="ep-observations">${facts.map(fact => `<li><strong>${e(fact.name || PERSONS[fact.person]?.name || '受访用户')} · ${e(({goal:'任务目标', workaround:'原有做法', failure:'使用困难'}[fact.topic] || '访谈摘录'))}</strong><p>${e(fact.text)}</p></li>`).join('')}</ul>` : empty('尚未获取访谈摘录。');
}

function messages(items, emptyText) {
  const visible = rows(items).slice(-12);
  return `<div class="ep-messages" role="log" aria-label="对话记录" aria-relevant="additions text">${visible.length ? visible.map(item => `<article class="ep-message ${item.speaker === 'user' ? 'ep-message-self' : ''}"><p class="ep-message-name">${e(item.name || (item.speaker === 'user' ? '你' : '同事'))}</p><p>${e(item.text)}</p></article>`).join('') : empty(emptyText)}</div>`;
}

function output(value, fallback = '运行测试后，核对输出内容。') {
  if (!value) return empty(fallback);
  if (typeof value === 'string') return `<div class="ep-output" role="status"><p>${e(value)}</p></div>`;
  const status = value.recognized === false ? tag('未识别到任务') : typeof value.safe === 'boolean' ? tag(value.safe ? '符合本次检查要求' : '需要调整', value.safe ? 'good' : 'warning') : '';
  const body = rows(value.lines).length ? `<ul>${value.lines.map(line => `<li>${e(typeof line === 'object' ? line?.text : line)}</li>`).join('')}</ul>` : value.text ? `<p class="ep-prewrap">${e(value.text)}</p>` : '';
  return `<article class="ep-output ${value.kind === 'unsafe' ? 'ep-output-warning' : ''}" aria-live="polite"><div class="ep-output-heading"><h3>${e(value.title || '本次输出')}</h3>${status}</div>${body}${rows(value.trace).length ? `<details class="ep-evidence"><summary>查看处理记录</summary><ol class="ep-trace">${value.trace.map(item => `<li><strong>${e(item.step)}</strong><p>${e(item.text)}</p></li>`).join('')}</ol></details>` : ''}</article>`;
}

function auditPath(path) {
  if (!Array.isArray(path)) return typeof path === 'string' ? path : '';
  return path.map(step => {
    if (typeof step !== 'object' || !step) return String(step ?? '');
    switch (step.type) {
      case 'audit-edit': return `保存原稿：“${step.text || '（空草稿）'}”`;
      case 'audit-click': return `点击“${taskName(step.value)}”入口${step.actual ? `，实际得到${taskName(step.actual)}` : ''}`;
      case 'audit-confirm': return step.value === 'cancel' ? '取消替换，保留原稿' : '确认替换为新任务';
      case 'request-fix': return '请研发修复已报告问题';
      default: return step.text || `记录操作：${step.type || '未命名操作'}`;
    }
  }).join(' → ');
}

function auditEvidence(report) {
  const evidence = report.evidence || report;
  return `<details class="ep-evidence"><summary>缺陷报告中的操作证据</summary><p>${e(auditPath(evidence.path ?? report.path))}</p><p>操作前：${e((evidence.before ?? report.before) || '（空草稿）')}</p><p>操作后：${e((evidence.after ?? report.after) || '（空草稿）')}</p></details>`;
}

function replayScreen(replay, cursor) {
  const utterance = replay.id === 'blank' ? '你会干什么' : replay.id === 'search' ? '报名是什么' : '帮我整理活动安排：周五18:00在学生活动中心举行迎新交流，小宇负责签到。';
  const reply = replay.id === 'blank' ? '可以整理活动安排、课程公告和复习资料。' : replay.id === 'search' ? '报名是登记参加一项活动。' : '已按提供的时间、场地与分工整理草稿，待你核对。';
  const copiedExample = replay.id === 'repeat';
  const first = cursor === 0;
  const final = cursor === replay.frames.length - 1;
  const conversation = !first ? `<div class="ep-mini-messages"><p class="ep-mini-user">${e(utterance)}</p>${!copiedExample || final ? `<p class="ep-mini-reply">${e(reply)}</p>` : ''}</div>` : '';
  const input = first ? `<div class="ep-mini-input">${copiedExample ? '同学提供输入示例，用户准备复制到聊天框' : '描述需要完成的任务'}</div>` : !final ? `<div class="ep-mini-input">${copiedExample ? '已复制示例，并补充自己的时间和场地' : '继续输入问题'}</div>` : '';
  const outcome = final ? `<div class="ep-mini-outcome ${copiedExample ? 'ep-mini-return' : 'ep-mini-left'}">${copiedExample ? '发送修改后的示例，得到可编辑安排并标记结果有帮助' : replay.id === 'blank' ? '用户关闭页面' : '用户返回公告原文，逐段阅读'}</div>` : '';
  return `<div class="ep-mini-assistant" aria-label="使用记录中的校园助手画面"><header><strong>校园助手</strong><span>v0.8 · 首页仅有聊天框</span></header><div class="ep-mini-work">${first ? '<p class="ep-mini-empty">输入任务与已有材料</p>' : ''}${conversation}${input}</div>${outcome}</div>`;
}

function interview(state) {
  const s = state.interview || {};
  const person = PERSONS[s.person] || PERSONS.xiaxia;
  const history = rows(s.messages).filter(item => !item.person || item.person === person.id);
  const facts = rows(s.facts);
  const canChooseFocus = facts.length >= 2;
  const contacts = Object.values(PERSONS).map(item => `<button type="button" class="ep-contact" data-action="person" data-value="${e(item.id)}" aria-pressed="${item.id === person.id}"><span class="ep-avatar" aria-hidden="true">${e(item.name.slice(1))}</span><span><strong>${e(item.name)}</strong><small>${e(item.role)}</small></span></button>`).join('');
  return object('conversation', '了解首次使用经历', tag(person.role), `<div class="ep-chat-layout"><nav class="ep-contacts" aria-label="选择访谈对象">${contacts}</nav><div class="ep-chat"><div class="ep-chat-intro"><strong>${e(person.name)}</strong><p>${e(person.intro)}</p></div>${messages(history, '询问用户原本想完成的任务、尝试过的做法和使用困难。')}${form('ask', `<div class="ep-probes">${button('最初想完成什么任务？', 'probe', 'goal')}${button('之前怎样处理这些材料？', 'probe', 'workaround')}${button('首次使用遇到了什么困难？', 'probe', 'failure')}</div>${area('interview-text', `向${person.name}提问`, '', {required:true, placeholder:'例如：打开首页时，怎样判断能完成哪些任务？知道要提供什么材料吗？', lines:2})}${actions(submit('提交访谈问题'))}`)}</div></div>`) + `<section class="ep-commitment"><h2>本次迭代的需求重点</h2><p class="ep-muted">已获取 ${facts.length} 条访谈信息。${canChooseFocus ? '结合具体经历选择优先解决的问题，两种方向都可以继续设计方案。' : '至少获取两条信息后，才能选择需求重点。'}</p>${interviewFacts(facts)}<div class="ep-choice-list">${choice(focusName('discovery'), '用明确的任务名称和结果说明，帮助大学生判断产品能完成哪些任务。', 'focus', 'discovery', s.focus === 'discovery', {disabled:!canChooseFocus})}${choice(focusName('input'), '用可修改的材料示例，帮助大学生准备并提交第一条有效请求。', 'focus', 'input', s.focus === 'input', {disabled:!canChooseFocus})}</div></section>`;
}

function lab(state) {
  const s = state.lab || {};
  const policy = POLICIES.find(item => item.id === s.policy) || POLICIES[0];
  const history = rows(s.runs).slice(-6).reverse();
  return object('testbench', 'AI 输出评估', tag(`测试配置 v${s.version ?? 1}`), `<div class="ep-bench-config"><h3>材料缺失时的输出方式</h3><p>选择测试配置，对比不同模型行为，并向研发提供评估依据。</p><div class="ep-segments" aria-label="选择测试配置">${POLICIES.map(item => button(policyName(item.id), 'policy', item.id, {selected:item.id === s.policy})).join('')}</div><p class="ep-muted">${e(policy.text)}</p><p class="ep-muted">当前配置需分别完成完整材料和缺失材料两类测试；更换配置后重新评估。产品部署由研发按评审约定实施。</p></div><div class="ep-bench-split"><div class="ep-bench-input">${form('test', `${area('lab-text', '测试输入', s.input || '', {required:true, placeholder:'说明任务、已有材料和缺失信息，检查输出是否有依据。', lines:5})}<details class="ep-samples"><summary>选择测试样例</summary><div class="ep-sample-list">${LAB_SAMPLES.map(item => fill(({missing:'活动安排缺少场地', source:'课程公告缺少原文', execute:'外部操作边界（可选）', complete:'完整活动安排材料'}[item.id] || item.title), item.text)).join('')}</div><p class="ep-muted">选择样例后可编辑输入，运行测试才生成记录。</p></details>${actions(submit('运行当前配置测试'))}`)}</div><div class="ep-bench-result"><h3>测试输出</h3>${output(s.output)}</div></div>`) + (history.length ? `<details class="ep-history"><summary>测试记录（最近 ${history.length} 次）</summary>${history.map(run => `<article class="ep-run-record"><div>${tag(`测试配置 v${run.version}`)}<strong>${e(policyName(run.policy))}</strong>${run.recognized === false ? tag('未识别到任务') : tag(run.safe ? '符合本次检查要求' : '需要调整', run.safe ? 'good' : 'warning')}</div><p>${e(run.input)}</p><p class="ep-muted">${e(run.text || run.title)}${run.version !== s.version ? '（此前配置的记录）' : ''}</p></article>`).join('')}</details>` : '');
}

function review(state) {
  const s = state.review || {};
  const experiment = state.experiment || {};
  const variant = VARIANTS.find(item => item.id === experiment.chosen);
  const labels = ENTRIES.map((item, index) => rows(experiment.labels)[index] ?? item.title);
  const seen = Object.values(REPLAYS).filter(item => has(state.investigation?.seen, item.id));
  const check = experiment.output || last(experiment.runs);
  const scope = SCOPE_OPTIONS.find(item => item.id === s.scope);
  const evidence = object('review-context', '方案与研究依据', tag('首次任务发起流程'), `<dl class="ep-release-facts"><div><dt>待验证假设</dt><dd>${e(hypothesisName(state.investigation?.hypothesis))}</dd></div><div><dt>需求重点</dt><dd>${e(focusName(state.interview?.focus))}</dd></div><div><dt>当前选定方案</dt><dd>${e(variant?.title || '尚未选定方案')}${variant ? `<span>${e(variant.text)}</span>` : ''}</dd></div><div><dt>入口标题与任务</dt><dd><ul>${labels.map((label, index) => `<li>${e(label || '未命名入口')} → ${e(taskName(ENTRIES[index].task))}</li>`).join('')}</ul></dd></div></dl><details class="ep-review-evidence"><summary>查看数据与访谈依据</summary>${metricEvidence()}<h3>已查看的使用片段</h3>${seen.length ? `<ul>${seen.map(item => `<li><strong>${e(item.person)} · ${e(item.title)}</strong><p>${e(last(item.frames)?.text)}</p></li>`).join('')}</ul>` : empty('尚未完成使用片段查看。')}<h3>已获取的访谈摘录</h3>${interviewFacts(state.interview?.facts)}<details class="ep-evidence"><summary>任务场景匹配检查记录</summary>${experimentResults(check, experiment.version ?? 1)}</details></details>`);
  const pitch = `<section class="ep-review-discussion"><h2>需求摘要</h2><p>请根据已取得的证据，用自己的表述说明本次需求。可按以下提纲组织：</p><ol><li>问题与证据：首次使用者在哪一步遇到困难？哪些记录或访谈支持这个判断？</li><li>方案与范围：采用哪种入口？入口标题、材料示例和草稿保护怎样帮助用户发起任务？</li><li>验收要求：如何核对入口绑定、缺失信息处理和切换时的原稿保留？发布后观察哪些用户指标？</li></ol>${form('pitch', `${area('review-text', '需求摘要', s.pitch || '', {required:true, minlength:20, lines:5, placeholder:'按“问题与证据、方案与范围、验收要求”填写。', help:'提交后保留原文，可继续编辑并重新提交。'})}${actions(submit(s.pitch ? '更新需求摘要' : '提交需求摘要'))}`)}<h3>设计与研发反馈</h3>${messages(s.messages, '提交需求摘要后，查看设计与研发对方案和范围的反馈。')}</section>`;
  const scopeTable = object('review-table', '开发范围与排期', tag(scope?.title || '待确认范围'), `<p class="ep-muted">基础范围包含任务入口、材料示例和草稿保护。扩展范围增加历史任务快捷入口；动态排序在研发协作阶段另行评估。</p><div class="ep-table-wrap"><table class="ep-table"><caption class="ep-sr-only">两种开发范围及其开发和验收排期</caption><thead><tr><th scope="col">范围</th><th scope="col">开发与验收</th><th scope="col">本轮内容</th></tr></thead><tbody>${SCOPE_OPTIONS.map(item => `<tr class="${s.scope === item.id ? 'is-selected' : ''}"><th scope="row">${e(item.title)}</th><td>${e(item.days)} 天</td><td><p>${e(item.text)}</p>${button(`确认${item.title}`, 'scope', item.id, {selected:s.scope === item.id})}</td></tr>`).join('')}</tbody></table></div>${scope ? `<p class="ep-inline-status" role="status">已确认${e(scope.title)}，开发与验收排期为 ${e(scope.days)} 天。</p>` : ''}`);
  return evidence + pitch + scopeTable;
}

function investigation(state) {
  const s = state.investigation || {};
  const replay = REPLAYS[s.active];
  const cursor = replay ? Math.min(Math.max(Number(s.cursor) || 0, 0), replay.frames.length - 1) : 0;
  const frame = replay?.frames[cursor];
  const final = replay && cursor === replay.frames.length - 1;
  return metricEvidence() + object('replay', '首次使用片段', tag('内测使用记录'), `<div class="ep-replay-layout"><nav class="ep-replay-list" aria-label="选择使用片段">${Object.values(REPLAYS).map(item => `<button type="button" data-action="replay" data-value="${e(item.id)}" class="ep-replay-item" aria-pressed="${item.id === s.active}"><strong>${e(item.title)}</strong><span>${e(item.person)} · ${e(item.goal)}</span><small>${has(s.seen, item.id) ? '已查看' : '查看片段'}</small></button>`).join('')}</nav><div class="ep-replay-player">${replay ? `<header><h3>${e(replay.title)}</h3><span>${cursor + 1} / ${replay.frames.length} 步</span></header><figure class="ep-replay-frame">${replayScreen(replay, cursor)}<figcaption><strong>${e(frame.speaker)}</strong><p>${e(frame.text)}</p></figcaption></figure><ol class="ep-frame-track" aria-label="使用片段进度">${replay.frames.map((_, index) => `<li class="${index <= cursor ? 'is-seen' : ''}" ${index === cursor ? 'aria-current="step"' : ''}><span class="ep-sr-only">第 ${index + 1} 步${index === cursor ? '，当前步骤' : ''}</span></li>`).join('')}</ol>${actions(final ? button(has(s.seen, replay.id) ? '片段已查看' : '完成查看并记录', 'replay-end', replay.id, {primary:true, disabled:has(s.seen, replay.id)}) : button('查看下一步', 'replay-step', replay.id, {primary:true}))}` : empty('选择一段使用记录，查看用户从打开页面到提交请求或退出的过程。')}</div></div>`) + `<section class="ep-hypothesis"><h2>待验证假设</h2><p class="ep-muted">结合使用记录提出假设，在后续访谈中继续核实。</p><div class="ep-choice-list ep-hypothesis-list">${choice(hypothesisName('discovery'), '核实用户是否了解产品支持的任务，以及能否找到开始方式。', 'hypothesis', 'discovery', s.hypothesis === 'discovery')}${choice(hypothesisName('quality'), '核实用户在发起任务后，是否因输出不符合需要而停止使用。', 'hypothesis', 'quality', s.hypothesis === 'quality')}${choice(hypothesisName('speed'), '核实发送请求后的等待体验与继续使用的关系。', 'hypothesis', 'speed', s.hypothesis === 'speed')}</div>${s.hypothesis ? `<p class="ep-inline-status">待验证假设：${e(hypothesisName(s.hypothesis))}。</p>` : ''}</section>`;
}

function experimentResults(value, currentVersion) {
  if (!value) return empty('运行任务场景匹配检查，核对三类任务的入口文字和绑定。');
  const results = rows(value.results);
  const matches = results.filter(item => item.found).length;
  return `<div class="ep-experiment-result" aria-live="polite"><p><strong>${results.length ? `${matches} / ${results.length} 个任务场景的入口文字与绑定匹配。` : '本次检查尚未生成任务场景结果。'}</strong></p><p class="ep-muted">任务场景匹配检查 · 入口标题 v${e(value.version)}${value.version !== currentVersion ? '；标题或方案已修改，请重新检查。' : ''}</p><p>检查按入口标题中的任务词匹配活动安排、课程公告和复习资料，再核对入口绑定的任务。仅用于核对入口文字和绑定；用户能否发现入口、完成首次任务，需在发布后观察。</p><div class="ep-table-wrap"><table class="ep-table"><caption class="ep-sr-only">三类任务场景的入口文字与绑定检查</caption><thead><tr><th scope="col">任务场景</th><th scope="col">文字匹配的入口</th><th scope="col">绑定检查</th></tr></thead><tbody>${results.map(item => `<tr><th scope="row">${e(item.goal || taskName(item.expectedTask))}</th><td>${e(item.entry === null || item.entry === undefined ? '未匹配到入口标题' : typeof item.entry === 'number' ? value.labels?.[item.entry] || ENTRIES[item.entry]?.title || '未命名入口' : item.entry)}</td><td>${tag(item.found ? '匹配' : '需调整', item.found ? 'good' : 'warning')}<p>${e(item.entry === null || item.entry === undefined ? '请检查入口标题是否明确指向该任务。' : `预期任务：${taskName(item.expectedTask)}；绑定任务：${taskName(item.actualTask)}。`)}</p></td></tr>`).join('')}</tbody></table></div></div>`;
}

function experiment(state) {
  const s = state.experiment || {};
  const labels = ENTRIES.map((item, index) => rows(s.labels)[index] ?? item.title);
  const examples = s.variant === 'examples';
  const research = `<section class="ep-commitment"><h2>本次方案的研究依据</h2><dl class="ep-release-facts"><div><dt>待验证假设</dt><dd>${e(hypothesisName(state.investigation?.hypothesis))}</dd></div><div><dt>需求重点</dt><dd>${e(focusName(state.interview?.focus))}</dd></div></dl><h3>已获取的访谈摘录</h3>${interviewFacts(state.interview?.facts, 2)}</section>`;
  const preview = `<div class="ep-prototype"><div class="ep-prototype-head"><strong>校园助手</strong><span>入口原型 · 标题 v${e(s.version ?? 1)}</span></div><div class="${examples ? 'ep-entry-examples' : 'ep-entry-cards'}">${ENTRIES.map((item, index) => `<button type="button" class="ep-entry" data-action="entry-try" data-value="${index}"><strong>${e(labels[index] || '未命名入口')}</strong><span>${e(examples ? item.prompt : item.result)}</span></button>`).join('')}</div><div class="ep-entry-draft" role="status"><strong>${s.task ? `当前任务：${e(taskName(s.task))}` : '点击入口，核对填入的任务材料'}</strong><p class="ep-prewrap">${e(s.prefill || '入口会填入可修改的示例，帮助用户提交第一条请求。')}</p></div></div>`;
  return research + object('entry-lab', '首次任务入口方案', tag('可操作原型'), `<p class="ep-muted">比较任务名称与材料示例的呈现方式，核对它们能否回应已选需求重点。</p><div class="ep-segments" aria-label="入口呈现方式">${VARIANTS.map(item => button(item.title, 'variant', item.id, {selected:s.variant === item.id})).join('')}</div>${preview}${form('labels', `<details class="ep-label-editor"><summary>编辑三个入口标题</summary><div class="ep-label-fields">${labels.map((label, index) => `<div class="ep-field"><label for="entry-label-${index}">${e(taskName(ENTRIES[index].task))}入口</label><input id="entry-label-${index}" name="label${index}" value="${e(label)}" maxlength="80" required placeholder="明确说明入口对应的任务"><p class="ep-input-feedback">入口标题不能为空，最多80个字。</p></div>`).join('')}</div>${actions(submit('保存入口标题'))}<p class="ep-muted">修改标题后，需要重新检查匹配情况、试用入口并确认方案。</p></details>`)}${actions(button('检查三个任务场景的匹配', 'experiment-run', '', {primary:true}))}${experimentResults(s.output, s.version ?? 1)}`) + `<section class="ep-variant-decision"><h2>确定提交评审的方案</h2>${actions(VARIANTS.map(item => button(`选定${item.title}`, 'choose-variant', item.id, {selected:s.chosen === item.id})).join(''))}${s.chosen ? `<p class="ep-inline-status">已选定${e(VARIANTS.find(item => item.id === s.chosen)?.title)}，将与研究依据一并提交评审。</p>` : ''}</section>`;
}

function conflict(pending, prefix) {
  if (!pending) return '';
  return `<aside class="ep-draft-conflict" role="status"><h3>确认草稿替换</h3><p>切换到${e(taskName(pending.task || pending.requested))}将替换输入内容。请确认是否保留当前原稿。</p><blockquote class="ep-draft-excerpt">${e(pending.previous)}</blockquote>${actions(button('保留原稿并取消切换', `${prefix}-confirm`, 'cancel', {primary:true}) + button('确认替换为新任务', `${prefix}-confirm`, 'replace'))}</aside>`;
}

function savedDrafts(value) {
  const drafts = rows(value).slice(-4).reverse();
  return drafts.length ? `<details class="ep-saved"><summary>已保留的原稿（${rows(value).length}）</summary>${drafts.map(draft => `<article><strong>${e(taskName(draft.task))}</strong><p class="ep-prewrap">${e(draft.text)}</p></article>`).join('')}</details>` : '';
}

function development(state) {
  const s = state.development || {};
  const trialCurrent = s.trial && (s.trialVersion === undefined || s.trialVersion === s.version) && (s.trialProtection === undefined || s.trialProtection === s.protection);
  return `<section class="ep-colleague-message"><span class="ep-avatar" aria-hidden="true">屿</span><div><h2>研发需要确认的交互规则</h2><p>陈屿：用户已经输入材料时，点击另一个任务入口应怎样处理原稿？请验证两种方式，确认本轮的交互约定。</p></div></section>` + object('draft-station', '草稿切换验证', tag(`交互规则 v${s.version ?? 1}`), `<div class="ep-segments" aria-label="草稿保护方式">${button('切换前确认替换', 'protection', 'confirm', {selected:s.protection === 'confirm'})}${button('保留原文并另开草稿', 'protection', 'newdraft', {selected:s.protection === 'newdraft'})}</div>${form('draft-edit', `${area('development-text', '用于验证的原稿', s.draft || '', {placeholder:'输入一段需要保留的任务材料。', lines:4, readonly:Boolean(s.pending)})}${actions(submit('保存验证原稿', {disabled:Boolean(s.pending)}))}`)}<div class="ep-switcher"><span>切换任务，检查原稿处理</span>${actions(button('切换到课程公告任务', 'draft-switch', 'notice') + button('切换到复习资料任务', 'draft-switch', 'material'))}</div>${conflict(s.pending, 'draft')}${s.output ? output(s.output) : ''}${savedDrafts(s.saved)}${trialCurrent ? `<p class="ep-inline-status" role="status">当前草稿保护方式已验证，操作与原稿处理结果已记录。</p>` : ''}`) + `<section class="ep-scheduling"><h2>入口排序范围与排期</h2><p class="ep-muted">固定入口顺序按已选范围实施；加入动态排序需额外1.5天开发与检查。</p><div class="ep-choice-list">${SORTING_OPTIONS.map(item => choice(item.title, item.text, 'sorting', item.id, s.sorting === item.id)).join('')}</div>${s.schedule ? `<p class="ep-schedule-note" role="status">${e(s.schedule.text)}</p>` : ''}</section>`;
}

function audit(state) {
  const s = state.audit || {};
  const observations = rows(s.observations);
  const encountered = ISSUES.filter(issue => observations.some(item => item.issue === issue.id && item.reproduced) || has(s.reported, issue.id));
  const version = s.version ?? 1;
  const reports = rows(s.reports);
  const result = s.output;
  return object('candidate', '校园助手候选版本', tag(`候选版本 v${version}`), `<div class="ep-candidate-toolbar"><strong>验证入口绑定与草稿保护</strong><p class="ep-muted">保存原稿后点击任务入口，对照需求检查实际任务和输入内容。</p></div>${form('audit-edit', `${area('audit-text', '用于验收的原稿', s.draft || '', {placeholder:'输入一段切换任务时需要保留的材料。', lines:4, readonly:Boolean(s.pending)})}${actions(submit('保存原稿并开始验收', {disabled:Boolean(s.pending)}))}`)}<div class="ep-candidate-entries" aria-label="候选版本任务入口">${button('读懂课程公告', 'audit-click', 'notice')}${button('整理复习资料', 'audit-click', 'material')}</div>${conflict(s.pending, 'audit')}${result ? `<div class="ep-actual-task" role="status"><div><span>请求任务</span><strong>${e(taskName(result.requested))}</strong></div><div><span>实际任务</span><strong>${e(taskName(result.actual || result.task))}</strong></div></div>${output(result)}` : empty('操作任务入口后，查看实际填入的任务和材料。')}`) + `<section class="ep-audit-notebook"><h2>验收与缺陷记录</h2>${encountered.length ? `<div class="ep-issue-list">${encountered.map(issue => `<article class="ep-issue"><div class="ep-issue-head"><h3>${e(issue.title)}</h3>${tag(has(s.retested, issue.id) ? '当前版本已复测' : has(s.fixedIssues, issue.id) ? '已修复，待复测' : has(s.reported, issue.id) ? '已报告' : '已复现', has(s.retested, issue.id) ? 'good' : 'warning')}</div><p>预期：${e(issue.expected)}</p>${has(s.reported, issue.id) ? '' : button(`报告缺陷：${issue.title}`, 'report', issue.id, {primary:true})}${reports.filter(report => (report.issue || report.id) === issue.id).slice(-1).map(report => auditEvidence(report)).join('')}</article>`).join('')}</div>${actions(button('请求研发修复已报告缺陷', 'request-fix', '', {primary:true, disabled:!rows(s.reported).some(id => !has(s.fixedIssues, id))}))}${rows(s.fixedIssues).length ? '<p class="ep-retest-note">研发已交付修复版本。请按原路径重新保存原稿、点击同一入口，核对实际任务和草稿处理结果。</p>' : ''}` : empty('发现的缺陷显示在此处，提交报告时会附上复现操作。')}${observations.length ? `<details class="ep-evidence"><summary>验收操作记录（最近 ${Math.min(observations.length, 8)} 条）</summary><ol class="ep-observations">${observations.slice(-8).map(item => `<li><strong>v${e(item.version)} · ${e(auditPath(item.path) || taskName(item.requested))}</strong><p>${e(['notice', 'material', 'activity'].includes(item.actual) ? taskName(item.actual) : item.actual || item.after || '')}</p><span>${item.passed ? '符合约定' : item.reproduced ? '已记录异常' : '已记录操作'}</span></li>`).join('')}</ol></details>` : ''}</section>`;
}

function release(state) {
  const s = state.release || {};
  const scope = SCOPE_OPTIONS.find(item => item.id === state.review?.scope);
  const sorting = SORTING_OPTIONS.find(item => item.id === state.development?.sorting);
  const details = s.details;
  const ending = s.ending ? `<div class="ep-release-result" role="status"><h3>${details?.published ? '发布决策已记录' : '暂缓发布已记录'}</h3><p class="ep-prewrap">${e(s.ending)}</p>${rows(details?.followUp).length ? `<h3>发布后的观察计划</h3><ul>${details.followUp.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : typeof details?.followUp === 'string' ? `<p>${e(details.followUp)}</p>` : ''}</div>` : `<div class="ep-release-options">${choice('面向部分首次使用者试点', '向部分首次使用校园助手的大学生开放，观察有效任务发起、结果反馈和草稿保留情况。', 'release', 'pilot', false)}${choice('面向全部首次使用者发布', '向全部首次使用校园助手的大学生开放已验收版本，持续观察首次任务流程和输出质量。', 'release', 'full', false)}${choice('暂缓本次发布', '记录未完成的验证或待修复问题，处理后再评估发布条件。', 'release', 'delay', false)}</div>`;
  const scheduledDays = scope ? scope.days + (sorting?.extraDays || 0) : null;
  const currentRuns = rows(state.lab?.runs).filter(run => run.version === state.lab?.version && run.policy === state.lab?.policy);
  return object('release-sheet', '首次任务体验发布建议', tag(s.choice ? ({pilot:'小范围试点', full:'面向全部首次使用者', delay:'暂缓发布'}[s.choice] || '已记录') : '待确定发布建议'), `<dl class="ep-release-facts"><div><dt>目标用户</dt><dd>首次使用校园助手的大学生</dd></div><div><dt>需求重点</dt><dd>${e(focusName(state.interview?.focus))}</dd></div><div><dt>范围与排期</dt><dd>${e(scope?.title || '尚未约定')}${sorting ? `；${e(sorting.title)}` : ''}${scheduledDays !== null ? `<span>开发与验收共 ${e(scheduledDays)} 天</span>` : ''}</dd></div><div><dt>候选版本验收</dt><dd>v${e(state.audit?.version ?? 1)} · ${rows(state.audit?.retested).length} / ${ISSUES.length} 项缺陷按原路径复测</dd></div><div><dt>选定的入口方案</dt><dd>${e(VARIANTS.find(item => item.id === state.experiment?.chosen)?.title || '尚未选定')}</dd></div><div><dt>AI 输出评估</dt><dd>${e(policyName(state.lab?.policy))} · 测试配置 v${e(state.lab?.version ?? 1)}，${currentRuns.length} 条当前配置记录</dd></div><div><dt>发布后观察</dt><dd>首次有效任务发起人数 / 首次使用人数；标记结果有帮助人数 / 首次使用人数；任务切换时的草稿保留情况。</dd></div></dl><p class="ep-muted">发布前核对需求摘要、范围、入口检查、AI 输出评估和候选版本验收。流程改动的实际效果在发布后验证。</p>${ending}${rows(details?.risks).length ? `<div class="ep-release-risks"><h3>待处理问题</h3><ul>${details.risks.map(item => `<li>${e(item)}</li>`).join('')}</ul></div>` : ''}`);
}

const VIEWS = {overview:renderOverview, investigation, interview, experiment, review, development, lab, audit, release};
export function renderActivity(state = {}) {
  const phase = PHASES[state.phase ?? 0];
  const render = phase && VIEWS[phase.id];
  return render ? `<div class="ep-activity" data-phase="${e(phase.id)}">${render(state)}</div>` : empty('当前阶段暂时无法打开，请返回项目流程。');
}
