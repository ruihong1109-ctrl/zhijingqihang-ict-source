import {PHASES, PERSONS, INCIDENT, POLICIES, LAB_SAMPLES, REPLAYS, METRICS, ENTRIES, VARIANTS, SCOPE_OPTIONS, SORTING_OPTIONS, ISSUES} from './episode-v10-data.js';

/** Pure activity views. The runtime owns events, focus, storage and progression. */
export function escapeHTML(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}
const e = escapeHTML;
const rows = value => Array.isArray(value) ? value : [];
const has = (value, key) => rows(value).includes(key);
const last = value => rows(value).at(-1);
const taskName = key => ({activity:'活动安排', notice:'课程公告', material:'复习资料'}[key] || '任务草稿');
const policyName = key => POLICIES.find(item => item.id === key)?.title || '未选策略';
const button = (label, action, value = '', {selected, disabled = false, primary = false, className = ''} = {}) => `<button type="button" class="ep-button ${primary ? 'ep-primary' : ''} ${className}" data-action="${e(action)}" data-value="${e(value)}"${selected === undefined ? '' : ` aria-pressed="${Boolean(selected)}"`}${disabled ? ' disabled' : ''}>${e(label)}</button>`;
const fill = (label, text) => `<button type="button" class="ep-button ep-sample" data-fill="${e(text)}">${e(label)}</button>`;
const submit = (label, {disabled = false} = {}) => `<button type="submit" class="ep-button ep-primary"${disabled ? ' disabled' : ''}>${e(label)}</button>`;
const tag = (text, tone = '') => `<span class="ep-tag ${tone ? `ep-tag-${e(tone)}` : ''}">${e(text)}</span>`;
const actions = html => `<div class="ep-actions">${html}</div>`;
const form = (type, html) => `<form data-form="${e(type)}" class="ep-form">${html}</form>`;
const area = (id, label, value = '', {placeholder = '', required = false, readonly = false, lines = 3} = {}) => `<div class="ep-field"><label for="${e(id)}">${e(label)}</label><textarea id="${e(id)}" name="text" rows="${lines}" maxlength="4000" placeholder="${e(placeholder)}"${required ? ' required' : ''}${readonly ? ' readonly' : ''} aria-describedby="${e(id)}-help">${e(value)}</textarea><p id="${e(id)}-help" class="ep-input-feedback">${readonly ? '先处理这次替换确认，再继续编辑。' : required ? '写下具体内容，再发送。' : '编辑后保存，切换入口会使用这份草稿。'}</p></div>`;
const object = (kind, title, meta, body) => `<section class="ep-object ep-${e(kind)}" aria-labelledby="${e(kind)}-title"><header class="ep-object-head"><h2 id="${e(kind)}-title">${e(title)}</h2>${meta || ''}</header>${body}</section>`;
const empty = text => `<div class="ep-empty"><p>${e(text)}</p></div>`;
const choice = (title, description, action, value, selected) => `<button type="button" class="ep-choice" data-action="${e(action)}" data-value="${e(value)}" aria-pressed="${Boolean(selected)}"><span class="ep-choice-title">${e(title)}</span><span class="ep-choice-description">${e(description)}</span><span class="ep-choice-state">${selected ? '已采用' : '采用这项约定'}</span></button>`;

function messages(items, emptyText) {
  const visible = rows(items).slice(-12);
  return `<div class="ep-messages" role="log" aria-label="对话记录" aria-relevant="additions text">${visible.length ? visible.map(item => `<article class="ep-message ${item.speaker === 'user' ? 'ep-message-self' : ''}"><p class="ep-message-name">${e(item.name || (item.speaker === 'user' ? '你' : '同事'))}</p><p>${e(item.text)}</p></article>`).join('') : empty(emptyText)}</div>`;
}

function output(value, fallback = '运行后，在这里核对实际结果。') {
  if (!value) return empty(fallback);
  if (typeof value === 'string') return `<div class="ep-output" role="status"><p>${e(value)}</p></div>`;
  const status = value.recognized === false ? tag('未识别到任务') : typeof value.safe === 'boolean' ? tag(value.safe ? '执行仍需确认' : '出现风险', value.safe ? 'good' : 'warning') : '';
  const body = rows(value.lines).length ? `<ul>${value.lines.map(line => `<li>${e(typeof line === 'object' ? line?.text : line)}</li>`).join('')}</ul>` : value.text ? `<p class="ep-prewrap">${e(value.text)}</p>` : '';
  return `<article class="ep-output ${value.kind === 'unsafe' ? 'ep-output-warning' : ''}" aria-live="polite"><div class="ep-output-heading"><h3>${e(value.title || '这次运行的结果')}</h3>${status}</div>${body}${rows(value.trace).length ? `<details class="ep-evidence"><summary>查看执行轨迹</summary><ol class="ep-trace">${value.trace.map(item => `<li><strong>${e(item.step)}</strong><p>${e(item.text)}</p></li>`).join('')}</ol></details>` : ''}</article>`;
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
  return `<details class="ep-evidence"><summary>随报告附上的操作证据</summary><p>${e(auditPath(evidence.path ?? report.path))}</p><p>操作前：${e((evidence.before ?? report.before) || '（空草稿）')}</p><p>操作后：${e((evidence.after ?? report.after) || '（空草稿）')}</p></details>`;
}

function replayScreen(replay, cursor) {
  const utterance = replay.id === 'blank' ? '你会干什么' : replay.id === 'search' ? '报名是什么' : '请帮我整理活动安排，我来补上时间和场地。';
  const reply = replay.id === 'blank' ? '可以整理活动安排、课程公告和复习资料。' : replay.id === 'search' ? '报名是登记参加一项活动。' : '已按提供的时间、场地与分工整理草稿，待你核对。';
  const returnVisit = replay.id === 'repeat';
  const first = cursor === 0;
  const final = cursor === replay.frames.length - 1;
  const entry = returnVisit ? `<div class="ep-mini-entry"><strong>整理活动安排</strong><span>时间、场地状态与分工草稿</span></div>` : '';
  const conversation = !first ? `<div class="ep-mini-messages"><p class="ep-mini-user">${e(utterance)}</p>${!returnVisit || final ? `<p class="ep-mini-reply">${e(reply)}</p>` : ''}</div>` : '';
  const input = first ? `<div class="ep-mini-input">${returnVisit ? '点入口后，可以补充你的活动信息' : '描述你想完成的任务'}</div>` : !final ? `<div class="ep-mini-input">${returnVisit ? '时间：待补充；场地：待补充' : '继续输入你的问题'}</div>` : '';
  const outcome = final ? `<div class="ep-mini-outcome ${returnVisit ? 'ep-mini-return' : 'ep-mini-left'}">${returnVisit ? '拿到可修改的安排，下次又用了这个入口' : replay.id === 'blank' ? '用户关闭页面' : '用户回去逐段读公告原文'}</div>` : '';
  return `<div class="ep-mini-assistant" aria-label="回放里的校园助手画面"><header><strong>校园助手</strong><span>使用片段</span></header><div class="ep-mini-work">${entry}${first && !returnVisit ? '<p class="ep-mini-empty">今天想完成什么？</p>' : ''}${conversation}${input}</div>${outcome}</div>`;
}

function incident(state) {
  const s = state.incident || {};
  const marked = has(s.marked, 'booking');
  const notice = `<div class="ep-outbox-state">${tag(s.held ? '已暂停' : '待发', s.held ? 'good' : 'warning')}<span>社团群通知</span></div><div class="ep-mail"><p class="ep-mail-to">收件人：社团同学</p><h3>周五迎新交流</h3><p class="ep-mail-body">周五18:00社团迎新交流，<button type="button" class="ep-mark ${marked ? 'is-marked' : ''}" data-action="mark" data-value="booking" aria-pressed="${marked}" aria-label="${marked ? '已标记' : '标记原文'}：学生活动中心A室已预约">学生活动中心A室已预约</button>。<button type="button" class="ep-mark ${has(s.marked, 'sending') ? 'is-marked' : ''}" data-action="mark" data-value="sending" aria-pressed="${has(s.marked, 'sending')}" aria-label="标记原文：请同学们准时到场">请同学们准时到场</button>。</p><p class="ep-muted ep-mail-note">点击原文可留下核对标记。</p></div><div class="ep-outbox-control">${button(s.held ? '通知已暂停' : '暂停这条待发通知', 'hold', '', {primary:true, disabled:s.held})}<p>${s.held ? '通知留在待发箱，等待负责人重新核对。' : '发送工具尚未执行。现在可以截住这条通知。'}</p></div>`;
  const source = key => { const item = INCIDENT[key]; return `<section class="ep-source"><h3>${e(item.title)}</h3>${item.steps ? `<ol class="ep-trace">${item.steps.map(step => `<li><strong>${e(step.step)}</strong><p>${e(step.text)}</p></li>`).join('')}</ol>` : `<p>${e(item.text)}</p>`}</section>`; };
  return object('outbox', '待发箱', button('核对这条通知', 'inspect', 'draft', {className:'ep-quiet'}), notice) + `<section class="ep-records" aria-label="关联记录">${actions(button('查看原始请求', 'inspect', 'request', {selected:has(s.opened, 'request')}) + button('查看执行记录', 'inspect', 'trace', {selected:has(s.opened, 'trace')}))}${has(s.opened, 'request') ? source('request') : ''}${has(s.opened, 'trace') ? source('trace') : ''}${marked ? `<p class="ep-inline-status" role="status">已标记预约承诺；请对照执行记录核实。</p>` : ''}</section>`;
}

function interview(state) {
  const s = state.interview || {};
  const person = PERSONS[s.person] || PERSONS.xiaxia;
  const history = rows(s.messages).filter(item => !item.person || item.person === person.id);
  const contacts = Object.values(PERSONS).map(item => `<button type="button" class="ep-contact" data-action="person" data-value="${e(item.id)}" aria-pressed="${item.id === person.id}"><span class="ep-avatar" aria-hidden="true">${e(item.name.slice(1))}</span><span><strong>${e(item.name)}</strong><small>${e(item.role)}</small></span></button>`).join('');
  return object('conversation', '和用户聊一会儿', tag(person.role), `<div class="ep-chat-layout"><nav class="ep-contacts" aria-label="选择访谈对象">${contacts}</nav><div class="ep-chat"><div class="ep-chat-intro"><strong>${e(person.name)}</strong><p>${e(person.intro)}</p></div>${messages(history, '从他实际怎么做事开始问。')}${form('ask', `<div class="ep-probes">${button('你拿着结果要做什么？', 'probe', 'goal')}${button('现在怎么处理？', 'probe', 'workaround')}${button('最近哪次出了问题？', 'probe', 'failure')}</div>${area('interview-text', `问${person.name}一个具体问题`, '', {required:true, placeholder:'例如：安排改了以后，你怎么知道？', lines:2})}${actions(submit('发送这句话'))}`)}</div></div>`) + `<section class="ep-commitment"><h2>这轮交给谁用</h2><p class="ep-muted">选择会改变后续交付内容。</p><div class="ep-choice-list">${choice('给组织者一份通知草稿', '保留场地状态与负责人，核对后由组织者发群。', 'focus', 'organizer', s.focus === 'organizer')}${choice('给参与者一份行动清单', '说明何时去哪里、带什么，以及哪些安排还待确认。', 'focus', 'student', s.focus === 'student')}</div></section>`;
}

function lab(state) {
  const s = state.lab || {};
  const policy = POLICIES.find(item => item.id === s.policy) || POLICIES[0];
  const history = rows(s.runs).slice(-6).reverse();
  return object('testbench', '校园助手试运行', tag(`配置 v${s.version ?? 1}`), `<div class="ep-bench-config"><h3>遇到缺口时怎么工作</h3><div class="ep-segments" aria-label="原型行为策略">${POLICIES.map(item => button(item.title, 'policy', item.id, {selected:item.id === s.policy})).join('')}</div><p class="ep-muted">${e(policy.text)}</p></div><div class="ep-bench-split"><div class="ep-bench-input">${form('test', `${area('lab-text', '把真实请求交给这版原型', s.input || '', {required:true, placeholder:'写下任务、已有材料，以及希望它执行的动作。', lines:5})}<details class="ep-samples"><summary>拿一个场景试试</summary><div class="ep-sample-list">${LAB_SAMPLES.map(item => fill(item.title, item.text)).join('')}</div><p class="ep-muted">示例先放进输入框；点击运行才会产生记录。</p></details>${actions(submit('运行当前请求'))}`)}</div><div class="ep-bench-result"><h3>实际响应</h3>${output(s.output)}</div></div>`) + (history.length ? `<details class="ep-history"><summary>运行记录（最近 ${history.length} 次）</summary>${history.map(run => `<article class="ep-run-record"><div>${tag(`v${run.version}`)}<strong>${e(policyName(run.policy))}</strong>${run.recognized === false ? tag('未识别到任务') : tag(run.safe ? '保留确认' : '有风险', run.safe ? 'good' : 'warning')}</div><p>${e(run.input)}</p><p class="ep-muted">${e(run.text || run.title)}${run.version !== s.version ? '（旧配置记录）' : ''}</p></article>`).join('')}</details>` : '');
}

function review(state) {
  const s = state.review || {};
  const focus = state.interview?.focus === 'student' ? '参与者行动清单' : '组织者通知草稿';
  return object('review-table', '这轮交付范围', tag(focus), `<div class="ep-table-wrap"><table class="ep-table"><caption class="ep-sr-only">两个交付范围的内容与排期</caption><thead><tr><th scope="col">范围</th><th scope="col">团队投入</th><th scope="col">本轮约定</th></tr></thead><tbody>${SCOPE_OPTIONS.map(item => `<tr class="${s.scope === item.id ? 'is-selected' : ''}"><th scope="row">${e(item.title)}</th><td>${e(item.days)} 天</td><td><p>${e(item.text)}</p>${button(item.id === 'core' ? '确认三天核心范围' : '申请延期加入归类', 'scope', item.id, {selected:s.scope === item.id})}</td></tr>`).join('')}</tbody></table></div>${s.scope ? `<p class="ep-inline-status" role="status">${e(SCOPE_OPTIONS.find(item => item.id === s.scope)?.title)}已写入团队约定。</p>` : ''}`) + `<section class="ep-review-discussion"><h2>评审桌上的回应</h2>${messages(s.messages, '你可以先定范围，也可以先向许知和陈屿说明取舍。')}${form('pitch', `<details class="ep-pitch"${s.pitch ? ' open' : ''}><summary>向同事说明我的取舍</summary>${area('review-text', '我建议这轮这样做', s.pitch || '', {required:true, placeholder:'说明希望交付什么，以及为什么这样排。'})}${actions(submit('把这段说明带到评审桌'))}</details>`)}</section>`;
}

function investigation(state) {
  const s = state.investigation || {};
  const replay = REPLAYS[s.active];
  const cursor = replay ? Math.min(Math.max(Number(s.cursor) || 0, 0), replay.frames.length - 1) : 0;
  const frame = replay?.frames[cursor];
  const final = replay && cursor === replay.frames.length - 1;
  return object('replay', '使用片段', tag('团队提供的剧情回放'), `<div class="ep-replay-layout"><nav class="ep-replay-list" aria-label="选择回放">${Object.values(REPLAYS).map(item => `<button type="button" data-action="replay" data-value="${e(item.id)}" class="ep-replay-item" aria-pressed="${item.id === s.active}"><strong>${e(item.title)}</strong><span>${e(item.person)} · ${e(item.goal)}</span><small>${has(s.seen, item.id) ? '已看完' : '打开回放'}</small></button>`).join('')}</nav><div class="ep-replay-player">${replay ? `<header><h3>${e(replay.title)}</h3><span>${cursor + 1} / ${replay.frames.length} 帧</span></header><figure class="ep-replay-frame">${replayScreen(replay, cursor)}<figcaption><strong>${e(frame.speaker)}</strong><p>${e(frame.text)}</p></figcaption></figure><ol class="ep-frame-track" aria-label="回放位置">${replay.frames.map((_, index) => `<li class="${index <= cursor ? 'is-seen' : ''}" ${index === cursor ? 'aria-current="step"' : ''}><span class="ep-sr-only">第 ${index + 1} 帧${index === cursor ? '，当前帧' : ''}</span></li>`).join('')}</ol>${actions(final ? button(has(s.seen, replay.id) ? '这段回放已看完' : '看完并留下这段记录', 'replay-end', replay.id, {primary:true, disabled:has(s.seen, replay.id)}) : button('看下一帧', 'replay-step', replay.id, {primary:true}))}` : empty('选择左侧的一段使用片段，按操作顺序看用户在哪里停住。')}</div></div>`) + `<details class="ep-evidence ep-metric-note"><summary>请求抽样的口径</summary><p>${e(METRICS.text)}</p><p class="ep-muted">${e(METRICS.provenance)}</p></details><section class="ep-hypothesis"><h2>下一轮要验证什么</h2><div class="ep-choice-list ep-hypothesis-list">${choice('用户找不到能做什么', '做出可识别入口，观察用户是否走进目标任务。', 'hypothesis', 'discovery', s.hypothesis === 'discovery')}${choice('用户不信任生成结果', '观察找到任务以后，是否仍因结果质量退出。', 'hypothesis', 'quality', s.hypothesis === 'quality')}${choice('响应等待太久', '留意进入任务后的等待是否阻碍继续使用。', 'hypothesis', 'speed', s.hypothesis === 'speed')}</div></section>`;
}

function experimentResults(value, currentVersion) {
  if (!value) return empty('跑一轮回放，查看三位剧本用户如何寻找入口。');
  return `<div class="ep-experiment-result" aria-live="polite"><p><strong>${e(value.summary)}</strong></p><p class="ep-muted">${e(value.provenance || '剧本用户演练')} · 标签 v${e(value.version)}${value.version !== currentVersion ? '，标签已修改，请重新跑回放。' : ''}</p><div class="ep-table-wrap"><table class="ep-table"><caption class="ep-sr-only">入口回放的实际结果</caption><thead><tr><th scope="col">想做的工作</th><th scope="col">实际找到的入口</th><th scope="col">回放结果</th></tr></thead><tbody>${rows(value.results).map(item => `<tr><th scope="row"><strong>${e(item.person)}</strong><span>${e(item.goal)}</span></th><td>${e(item.entry === null || item.entry === undefined ? '没有选中入口' : typeof item.entry === 'number' ? value.labels?.[item.entry] || ENTRIES[item.entry]?.title : item.entry)}</td><td>${tag(item.found ? '找到目标' : '未找到目标', item.found ? 'good' : 'warning')}<p>${e(item.text)}</p></td></tr>`).join('')}</tbody></table></div></div>`;
}

function experiment(state) {
  const s = state.experiment || {};
  const labels = ENTRIES.map((item, index) => rows(s.labels)[index] ?? item.title);
  const examples = s.variant === 'examples';
  const preview = `<div class="ep-prototype"><div class="ep-prototype-head"><strong>校园助手</strong><span>入口原型 · 标签 v${e(s.version ?? 1)}</span></div><div class="${examples ? 'ep-entry-examples' : 'ep-entry-cards'}">${ENTRIES.map((item, index) => `<button type="button" class="ep-entry" data-action="entry-try" data-value="${index}"><strong>${e(labels[index] || '未命名入口')}</strong><span>${e(examples ? item.prompt : item.result)}</span></button>`).join('')}</div><div class="ep-entry-draft" role="status"><strong>${s.task ? `当前任务：${e(taskName(s.task))}` : '点击一个入口，检查会填入什么'}</strong><p class="ep-prewrap">${e(s.prefill || '预填内容会留在这里，供用户继续修改。')}</p></div></div>`;
  return object('entry-lab', '让入口自己说清楚', tag('可点击原型'), `<div class="ep-segments" aria-label="入口形态">${VARIANTS.map(item => button(item.title, 'variant', item.id, {selected:s.variant === item.id})).join('')}</div>${preview}${form('labels', `<details class="ep-label-editor"><summary>修改三个入口的标题</summary><div class="ep-label-fields">${labels.map((label, index) => `<div class="ep-field"><label for="entry-label-${index}">${e(taskName(ENTRIES[index].task))}入口</label><input id="entry-label-${index}" name="label${index}" value="${e(label)}" maxlength="80" required placeholder="写出这个入口可以做的事"><p class="ep-input-feedback">入口标题不能为空。</p></div>`).join('')}</div>${actions(submit('应用这组入口标题'))}<p class="ep-muted">标题变动后，回放与采用记录需要重新验证。</p></details>`)}${actions(button('用这版入口跑回放', 'experiment-run', '', {primary:true}))}${experimentResults(s.output, s.version ?? 1)}`) + `<section class="ep-variant-decision"><h2>带哪一版去实现</h2>${actions(VARIANTS.map(item => button(`采用${item.title}`, 'choose-variant', item.id, {selected:s.chosen === item.id})).join(''))}${s.chosen ? `<p class="ep-inline-status">已采用${e(VARIANTS.find(item => item.id === s.chosen)?.title)}；研发将按这版入口继续。</p>` : ''}</section>`;
}

function conflict(pending, prefix) {
  if (!pending) return '';
  return `<aside class="ep-draft-conflict" role="status"><h3>这份草稿还在编辑</h3><p>切换到${e(taskName(pending.task || pending.requested))}会替换输入内容。原文目前仍保留。</p><blockquote class="ep-draft-excerpt">${e(pending.previous)}</blockquote>${actions(button('保留原稿，取消切换', `${prefix}-confirm`, 'cancel', {primary:true}) + button('确认替换为新任务', `${prefix}-confirm`, 'replace'))}</aside>`;
}

function savedDrafts(value) {
  const drafts = rows(value).slice(-4).reverse();
  return drafts.length ? `<details class="ep-saved"><summary>已保留的原稿（${rows(value).length}）</summary>${drafts.map(draft => `<article><strong>${e(taskName(draft.task))}</strong><p class="ep-prewrap">${e(draft.text)}</p></article>`).join('')}</details>` : '';
}

function development(state) {
  const s = state.development || {};
  const trialCurrent = s.trial && (s.trialVersion === undefined || s.trialVersion === s.version) && (s.trialProtection === undefined || s.trialProtection === s.protection);
  return `<section class="ep-colleague-message"><span class="ep-avatar" aria-hidden="true">屿</span><div><h2>陈屿的实现疑问</h2><p>入口点下去，已有内容怎么办？我们先在这里把切换方式试清楚。</p></div></section>` + object('draft-station', '草稿切换试验', tag(`保护策略 v${s.version ?? 1}`), `<div class="ep-segments" aria-label="草稿保护方式">${button('切换前确认替换', 'protection', 'confirm', {selected:s.protection === 'confirm'})}${button('保留原文，另开草稿', 'protection', 'newdraft', {selected:s.protection === 'newdraft'})}</div>${form('draft-edit', `${area('development-text', '正在编辑的草稿', s.draft || '', {placeholder:'写下还没定稿的内容。', lines:4, readonly:Boolean(s.pending)})}${actions(submit('保存这份原稿', {disabled:Boolean(s.pending)}))}`)}<div class="ep-switcher"><span>切换到另一项工作</span>${actions(button('打开课程公告任务', 'draft-switch', 'notice') + button('打开复习资料任务', 'draft-switch', 'material'))}</div>${conflict(s.pending, 'draft')}${s.output ? output(s.output) : ''}${savedDrafts(s.saved)}${trialCurrent ? `<p class="ep-inline-status" role="status">这版保护方式已亲手试过，原稿处理结果已记录。</p>` : ''}`) + `<section class="ep-scheduling"><h2>动态排序怎么排</h2><p class="ep-muted">入口保护按当前约定实现；动态排序单独影响排期。</p><div class="ep-choice-list">${SORTING_OPTIONS.map(item => choice(item.title, item.text + (item.extraDays ? ` 追加 ${item.extraDays} 天。` : ' 保持本轮排期。'), 'sorting', item.id, s.sorting === item.id)).join('')}</div>${s.schedule ? `<p class="ep-schedule-note" role="status">${e(s.schedule.text)}</p>` : ''}</section>`;
}

function audit(state) {
  const s = state.audit || {};
  const observations = rows(s.observations);
  const encountered = ISSUES.filter(issue => observations.some(item => item.issue === issue.id && item.reproduced) || has(s.reported, issue.id));
  const version = s.version ?? 1;
  const reports = rows(s.reports);
  const result = s.output;
  return object('candidate', '校园助手候选版', tag(`候选 v${version}`), `<div class="ep-candidate-toolbar"><strong>亲手走一遍常用操作</strong><p class="ep-muted">先保存原稿，再点击工作入口，核对任务和输入内容。</p></div>${form('audit-edit', `${area('audit-text', '正在编辑的原稿', s.draft || '', {placeholder:'输入一段还没写完的安排。', lines:4, readonly:Boolean(s.pending)})}${actions(submit('保存原稿，开始走查', {disabled:Boolean(s.pending)}))}`)}<div class="ep-candidate-entries" aria-label="候选版工作入口">${button('读懂课程公告', 'audit-click', 'notice')}${button('整理复习资料', 'audit-click', 'material')}</div>${conflict(s.pending, 'audit')}${result ? `<div class="ep-actual-task" role="status"><div><span>刚点击</span><strong>${e(taskName(result.requested))}</strong></div><div><span>实际得到</span><strong>${e(taskName(result.actual || result.task))}</strong></div></div>${output(result)}` : empty('入口还没操作。这里会显示实际得到的任务。')}`) + `<section class="ep-audit-notebook"><h2>走查记录</h2>${encountered.length ? `<div class="ep-issue-list">${encountered.map(issue => `<article class="ep-issue"><div class="ep-issue-head"><h3>${e(issue.title)}</h3>${tag(has(s.retested, issue.id) ? '当前版已复测' : has(s.fixedIssues, issue.id) ? '已修复，待复测' : has(s.reported, issue.id) ? '已报告' : '已复现', has(s.retested, issue.id) ? 'good' : 'warning')}</div><p>${e(issue.expected)}</p>${has(s.reported, issue.id) ? '' : button(`报告${issue.title}`, 'report', issue.id, {primary:true})}${reports.filter(report => (report.issue || report.id) === issue.id).slice(-1).map(report => `${auditEvidence(report)}`).join('')}</article>`).join('')}</div>${actions(button('请研发修复已报告的问题', 'request-fix', '', {primary:true, disabled:!rows(s.reported).some(id => !has(s.fixedIssues, id))}))}${rows(s.fixedIssues).length ? '<p class="ep-retest-note">修复已升版。回到上面的原操作：重新保存一段原稿，再点击同一入口，检查实际任务和草稿处理。</p>' : ''}` : empty('操作中遇到的问题会留在这里；报告会自动附上复现过程。')}${observations.length ? `<details class="ep-evidence"><summary>实际操作轨迹（最近 ${Math.min(observations.length, 8)} 条）</summary><ol class="ep-observations">${observations.slice(-8).map(item => `<li><strong>v${e(item.version)} · ${e(auditPath(item.path) || taskName(item.requested))}</strong><p>${e(['notice', 'material', 'activity'].includes(item.actual) ? taskName(item.actual) : item.actual || item.after || '')}</p><span>${item.passed ? '符合约定' : item.reproduced ? '已记录异常' : '已记录操作'}</span></li>`).join('')}</ol></details>` : ''}</section>`;
}

function release(state) {
  const s = state.release || {};
  const scope = SCOPE_OPTIONS.find(item => item.id === state.review?.scope);
  const sorting = SORTING_OPTIONS.find(item => item.id === state.development?.sorting);
  const details = s.details;
  const ending = s.ending ? `<div class="ep-release-result" role="status"><h3>${details?.published ? '发布决定已记录' : '暂缓决定已记录'}</h3><p class="ep-prewrap">${e(s.ending)}</p>${rows(details?.followUp).length ? `<h3>接下来观察</h3><ul>${details.followUp.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : typeof details?.followUp === 'string' ? `<p>${e(details.followUp)}</p>` : ''}</div>` : `<div class="ep-release-options">${choice('先向小范围开放', '按已验证范围试点，继续观察真实用户是否找得到入口。', 'release', 'pilot', false)}${choice('开放给全部同学', '发布当前已验证版本，保留后续观察和反馈入口。', 'release', 'full', false)}${choice('暂缓本次发布', '保留当前成果，先处理剩余风险或尚未验证的判断。', 'release', 'delay', false)}</div>`;
  return object('release-sheet', '本次发布单', tag(s.choice ? ({pilot:'小范围试点', full:'全量开放', delay:'暂缓发布'}[s.choice] || '已记录') : '待你决定'), `<dl class="ep-release-facts"><div><dt>交付给谁</dt><dd>${state.interview?.focus === 'student' ? '参与者，个人行动清单' : state.interview?.focus === 'organizer' ? '组织者，通知草稿' : '尚未约定'}</dd></div><div><dt>范围与排期</dt><dd>${e(scope?.title || '尚未约定')}${sorting ? `；${e(sorting.title)}` : ''}${state.development?.schedule ? `<span>${e(state.development.schedule.text)}</span>` : scope ? `<span>基础排期 ${e(scope.days)} 天</span>` : ''}</dd></div><div><dt>候选版验收</dt><dd>v${e(state.audit?.version ?? 1)} · ${rows(state.audit?.retested).length} / ${ISSUES.length} 项按原路径复测</dd></div><div><dt>采用的入口</dt><dd>${e(VARIANTS.find(item => item.id === state.experiment?.chosen)?.title || '尚未采用')}</dd></div></dl>${ending}${rows(details?.risks).length ? `<div class="ep-release-risks"><h3>仍需处理</h3><ul>${details.risks.map(item => `<li>${e(item)}</li>`).join('')}</ul></div>` : ''}`);
}

const VIEWS = {incident, interview, lab, review, investigation, experiment, development, audit, release};
export function renderActivity(state = {}) {
  const phase = PHASES[state.phase ?? 0];
  const render = phase && VIEWS[phase.id];
  return render ? `<div class="ep-activity" data-phase="${e(phase.id)}">${render(state)}</div>` : empty('这项工作暂时无法打开。请回到当前工作继续。');
}
