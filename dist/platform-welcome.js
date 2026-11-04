import {nextLearningStep} from './platform-journey-ui.js';
import {safeNext} from './platform-entry.js';

// These renderers read supplied account records; navigation and writes belong to the shell.
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const array = value => Array.isArray(value) ? value : [];
const paths = {
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  document: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6"/>',
  book: '<path d="M12 5q-5-3-9 0v15q5-3 9 0 5-3 9 0V5q-4-3-9 0zM12 5v15"/>',
  career: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1z"/>',
  project: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/>',
  folder: '<path d="M3 6h7l2 2h9v11H3zM3 8h18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  retry: '<path d="M4 9a8 8 0 1 1 0 6M4 4v5h5"/>',
};
const icon = name => `<svg class="v15-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] || paths.arrow}</svg>`;
const routeLink = (label, route, variant = 'primary') => `<a class="v15-button v15-button-${variant}" href="#/${escapeHTML(route)}">${escapeHTML(label)}${icon('arrow')}</a>`;
const actionButton = (label, action, variant = 'primary') => `<button class="v15-button v15-button-${variant}" type="button" data-action="${action}">${escapeHTML(label)}${variant === 'primary' ? icon('arrow') : ''}</button>`;
const accountName = user => String(user?.name || user?.profile?.name || '').trim();

function documentPreview(compact = false) {
  return `<article class="v15-paper${compact ? ' v15-paper-compact' : ''}" aria-label="问题简报教学示例">
    <div class="v15-paper-heading"><span>${icon('document')}问题简报</span><span class="v15-example-note">教学示例</span></div>
    <h3>减少每天重复查找资讯</h3>
    <dl class="v15-paper-fields">
      <div><dt>用户任务</dt><dd>及时了解关心的 AI 动态，能查看原始出处。</dd></div>
      <div><dt>观察事实</dt><dd>部分读者反复搜索相同主题，也有人不想被通知。</dd></div>
      ${compact ? '' : '<div><dt>下一步</dt><dd>核对阅读习惯，再比较简报、专栏与收藏方案。</dd></div>'}
    </dl>
  </article>`;
}

function journeyEntries() {
  return `<section class="v15-empty-learning" aria-labelledby="v15-empty-learning-title">
    <h2 id="v15-empty-learning-title">还没有学习记录</h2>
    <p>从认识岗位开始，按需学习方法，再进入项目练习。完成的进度与作品可在「我的学习」回看。</p>
  </section>`;
}

function moduleGuide() {
  const modules = [
    ['career', '职业探索', '认识岗位', 'careers'],
    ['book', '知识学习', '方法按需学', 'courses'],
    ['project', '项目实训', '在任务中练', 'training'],
    ['folder', '我的学习', '进度与作品', 'learning'],
  ];
  return `<nav class="v15-module-guide" aria-labelledby="v15-modules-title">
    <h2 id="v15-modules-title">从岗位了解，到项目实践</h2>
    <p>按自己的需要选择入口，学习进度与作品可随时回看。</p>
    <ol class="v15-module-list">${modules.map(([symbol, label, detail, route]) => `<li><a href="#/${route}" aria-label="${label}：${detail}"><span class="v15-module-symbol">${icon(symbol)}</span><strong>${label}</strong><small>${detail}</small></a></li>`).join('')}</ol>
  </nav>`;
}

export function renderWelcome({user} = {}) {
  return `<div class="v15-surface v15-welcome v16-welcome">
    <section class="v16-hero" aria-labelledby="v15-welcome-title">
      <div class="v16-hero-copy">
        <h1 id="v15-welcome-title" tabindex="-1">实习之前，<br>先做一次项目。</h1>
        <p class="v16-definition">面向大学生的 AI 职前教育与岗位实训平台。</p>
        <p class="v16-hero-description">先了解职业，再像实习一样与 AI 同事讨论、交付文档、接受评审。在具体任务中，学会岗位需要的方法。</p>
        <div class="v15-hero-actions">${routeLink('立即体验', 'login?next=home')}<a class="v15-text-link" href="#v15-how-it-works">了解流程<span aria-hidden="true">↓</span></a></div>
        <p class="v16-availability">目前开放 AI 产品经理完整实训。</p>
      </div>
      <figure class="v16-project-preview" aria-label="AI资讯助手项目工作示意">
        <div class="v16-project-top"><span>${icon('document')}AI资讯助手项目</span><span class="v16-teaching-label">教学示例</span></div>
        <div class="v16-project-brief"><h2>让读者少做一次<br>重复检索</h2><p>AI 产品经理 · 教学项目</p></div>
        <div class="v16-discussion">
          <img src="./assets/narrative/linlan-neutral.webp" alt="教学角色林澜" width="1024" height="1536">
          <div><span>林澜 · 教学项目中的产品负责人</span><p>我们的产品帮读者了解 AI 动态。先亲自试用，再看阅读习惯与反馈，判断这次应该改什么。</p></div>
        </div>
        <div class="v16-project-evidence"><span>${icon('document')}问题简报 · 教学示例</span><dl><div><dt>用户任务</dt><dd>及时了解关心的 AI 动态，并查看原始出处。</dd></div><div><dt>观察线索</dt><dd>晨间阅读较集中，但读者对通知的态度不同。</dd></div></dl></div>
        <figcaption>阅读资料、讨论方案、完成交付。你来作出判断。</figcaption>
      </figure>
    </section>

    <section class="v16-reasons" aria-labelledby="v16-reasons-title">
      <div class="v16-section-intro"><h2 id="v16-reasons-title">为什么需要职场前传</h2><p>从“想试试”，到知道怎么开始。</p></div>
      <dl class="v16-reason-list">
        <div><dt><span class="v16-reason-symbol">${icon('arrow')}</span><span>方向还没想清楚<small>只看岗位名称，很难知道适不适合。</small></span></dt><dd><strong>先认识岗位，再做短体验</strong><span>看看每天做什么，记录自己想继续了解的方向。</span></dd></div>
        <div><dt><span class="v16-reason-symbol">${icon('book')}</span><span>岗位要用的方法，还没学过<small>缺少需求分析、沟通和文档交付的练习。</small></span></dt><dd><strong>按需补方法，放进任务里练</strong><span>可选基础诊断，补充分析、访谈和文档方法。</span></dd></div>
        <div><dt><span class="v16-reason-symbol">${icon('retry')}</span><span>课业忙，时间难安排<small>想实践，也需要配合自己的节奏。</small></span></dt><dd><strong>分阶段推进，随时回来继续</strong><span>项目可暂停、恢复，文档与进度保存在账户中。</span></dd></div>
        <div><dt><span class="v16-reason-symbol">${icon('check')}</span><span>自己练，没人帮忙看<small>写出了方案，却不知道依据够不够。</small></span></dt><dd><strong>围绕作品讨论、评审与修改</strong><span>AI 带教和同事结合项目资料追问，帮你复盘判断。</span></dd></div>
      </dl>
    </section>

    <section class="v15-process v16-process" id="v15-how-it-works" aria-labelledby="v15-process-title" tabindex="-1">
      <div class="v16-section-intro"><h2 id="v15-process-title">从了解职业，到交出作品</h2><p>已有基础，可以进入项目；需要时再回来学。</p></div>
      <ol class="v16-process-list">
        <li><span class="v16-step" aria-hidden="true"></span><h3>了解职业</h3><p>看岗位职责，尝试可用的短体验。</p></li>
        <li><span class="v16-step" aria-hidden="true"></span><h3>基础知识学习<small>按需</small></h3><p>补充需要的方法，练习如何使用。</p></li>
        <li><span class="v16-step" aria-hidden="true"></span><h3>实战项目体验</h3><p>与 AI 同事协作，亲手完成任务。</p></li>
        <li><span class="v16-step" aria-hidden="true"></span><h3>作品与反馈</h3><p>保存文档，回看评价并修订。</p></li>
      </ol>
    </section>

    <section class="v16-work-story" aria-labelledby="v15-story-title">
      <figure class="v16-office-scene"><img src="./assets/narrative/bg-office-morning.webp" alt="资讯助手教学团队的办公室场景" width="1672" height="941" loading="lazy"><figcaption>教学团队办公室的生成情境图</figcaption></figure>
      <div class="v16-story-copy"><h2 id="v15-story-title">像实习一样，<br>把一件事做完整。</h2><p>你加入一个 AI 资讯产品团队：先使用产品，再结合阅读数据和访谈比较方案，设计定时简报的规则。与研发讨论限制、亲手走查，最后交出自己的 PRD 和复盘。</p>
        <ul class="v16-work-actions"><li><strong>和同事讨论</strong><span>结合访谈资料，和带教、研发、设计讨论取舍。</span></li><li><strong>交付工作文档</strong><span>把依据和取舍写成问题简报、PRD等材料。</span></li><li><strong>接受评审，再修改</strong><span>查看反馈，补充证据，让方案更清楚。</span></li></ul>
        <a class="v15-text-link" href="#/login?next=home">进入平台，开始自己的练习${icon('arrow')}</a>
      </div>
    </section>

    <section class="v15-welcome-faq v16-faq" aria-labelledby="v15-faq-title">
      <h2 id="v15-faq-title">开始前，你可能想了解</h2>
      <details class="v15-faq"><summary>现在可以体验哪些岗位？</summary><p>AI 产品经理提供岗位短体验与项目实训。新项目围绕 AI 资讯助手展开；原校园助手项目及已有作品仍可继续。其他岗位可先查看职责，体验与课程以页面上的开放状态为准。</p></details>
      <details class="v15-faq"><summary>需要先学完课程，才能做项目吗？</summary><p>基础知识学习按需安排。可以先做可选诊断，补充需要的方法；已有基础时也可以进入实战项目体验，遇到问题再回看知识。</p></details>
      <details class="v15-faq"><summary>作品和反馈会保存在哪里？</summary><p>登录后保存的项目文档、进度与学习反馈可以在「我的学习」回看。项目中的团队、人物和业务材料为教学情境。</p></details>
    </section>
  </div>`;
}

function readFailure(error) {
  const detail = typeof error === 'string' ? error : error?.message;
  return `<section class="v15-read-error" role="alert"><h2>学习记录读取失败</h2><p>${escapeHTML(detail || '暂时无法读取你的学习记录，请重新加载。')}</p><button class="v15-button v15-button-primary" type="button" data-action="reload">重新加载${icon('retry')}</button></section>`;
}

function continueLearning(record, learning) {
  const days = [...new Set(array(record.completedDays).map(Number).filter(day => Number.isInteger(day) && day >= 1 && day <= 5))];
  const documents = Object.values(record.state?.docs || {}).filter(value => typeof value === 'string' && value.trim()).length;
  const next = nextLearningStep(record);
  return `<section class="v15-continue" aria-labelledby="v15-continue-title">
    <div class="v15-continue-main"><h2 id="v15-continue-title">继续校园助手项目</h2><p>${escapeHTML(next.message)}</p>${routeLink(next.label, next.path)}<dl class="v15-record-facts"><div><dt>项目提交</dt><dd>${days.length} / 5 天</dd></div><div><dt>已保存文档</dt><dd>${documents} 份</dd></div></dl></div>
    <div class="v15-record-links"><h3>回看已有记录</h3><a href="#/learning/documents">项目文档${icon('arrow')}</a><a href="#/learning/reports">学习报告${icon('arrow')}</a><a href="#/learning">全部学习记录${icon('arrow')}</a><p>这些进度来自当前账户的学习记录。</p></div>
  </section>`;
}

function continueNewsLearning(record) {
  return `<section class="v15-continue" aria-labelledby="v16-news-continue-title">
    <div class="v15-continue-main"><h2 id="v16-news-continue-title">继续资讯助手项目</h2><p>当前阶段：${escapeHTML(record.stage?.label || '认识产品与团队')}。你的文档与讨论记录已保存。</p>${routeLink('继续实训', 'news-training')}<dl class="v15-record-facts"><div><dt>已保存文档</dt><dd>${array(record.documents).length} 份</dd></div><div><dt>作品状态</dt><dd>${record.completed === true ? '当前版本已提交' : '当前版本待提交'}</dd></div></dl></div>
    <div class="v15-record-links"><h3>回看资讯助手记录</h3><a href="#/learning/documents">项目文档${icon('arrow')}</a><a href="#/learning/reports">作品反馈${icon('arrow')}</a><a href="#/learning">全部学习记录${icon('arrow')}</a><p>教学项目：为 AI 资讯助手设计定时简报功能。</p></div>
  </section>`;
}

export function renderLearningHome({user, learning, course, error} = {}) {
  const name = accountName(user);
  const record = course?.courseId === 'ai-pm' ? course : array(learning?.enrollments).find(item => item?.courseId === 'ai-pm');
  const newsRecord = learning?.newsLearning?.caseId === 'ai-news-assistant' ? learning.newsLearning : null;
  const hasSavedOutputs = !!newsRecord || array(learning?.reports).length > 0 || array(learning?.artifacts).length > 0 || array(learning?.enrollments).length > 0;
  const notLoaded = !record && !Array.isArray(learning?.enrollments);
  const failed = !!error || notLoaded;
  let content;
  if (failed) content = readFailure(error);
  else if (record || newsRecord) content = `${newsRecord ? continueNewsLearning(newsRecord) : ''}${record ? continueLearning(record, learning) : ''}`;
  else if (hasSavedOutputs) content = `<section class="v15-saved-outputs"><h2>回看已有的学习成果</h2><p>你的账户中有已保存的记录，可以从「我的学习」继续查看。</p>${routeLink('查看学习记录', 'learning')}</section>`;
  else content = journeyEntries();
  const hasActiveProject = !!record || !!newsRecord;
  const learningNavigation = moduleGuide();
  const sections = failed || hasActiveProject ? `${content}${learningNavigation}` : `${learningNavigation}${content}`;
  return `<div class="v15-surface v15-learning-home">
    <header class="v15-home-heading"><div><h1 tabindex="-1">${name ? `你好，${escapeHTML(name)}。` : '从这里开始你的学习。'}</h1><p>${failed ? '重新读取记录后，继续已有的学习。' : record || hasSavedOutputs ? '继续上次的练习，或探索新的方向。' : '了解一个岗位，或补充一项工作方法。'}</p></div><a class="v15-text-link" href="#/onboarding?next=home">重看使用引导</a></header>
    ${sections}
  </div>`;
}

function onboardingProgress(step, restoreTarget) {
  return `<ol class="v15-onboard-progress" aria-label="使用引导，共三步">${['认识平台', '方法与实践', restoreTarget ? '回到原目标' : '选择起点'].map((label, index) => `<li class="v15-onboard-stage${index === step ? ' v15-current' : index < step ? ' v15-done' : ''}"${index === step ? ' aria-current="step"' : ''}><span class="v15-stage-number" aria-hidden="true">${index < step ? icon('check') : index + 1}</span><span>${label}${index === step ? `<span class="v15-sr-only">，第 ${step + 1} 步</span>` : index < step ? '<span class="v15-sr-only">，已看过</span>' : ''}</span></li>`).join('')}</ol>`;
}

export function renderOnboarding({user, step = 0, next = 'home'} = {}) {
  // step is zero-based: 0 -> platform, 1 -> practice, 2 -> destination.
  const current = Math.min(2, Math.max(0, Math.trunc(Number(step) || 0)));
  const name = accountName(user);
  const restoreTarget = safeNext(next) !== 'home';
  let body;
  if (current === 0) body = `<h1 id="v15-onboard-title" tabindex="-1">${name ? `${escapeHTML(name)}，` : ''}欢迎来到职场前传。</h1><p class="v15-onboard-description">从你现在想做的事开始。两条路径都可以通向项目实践。</p><div class="v15-onboard-paths"><div><h2>了解职业</h2><p>先看岗位做什么，再选择感兴趣的方向与可用短体验。</p></div><div><h2>提升能力</h2><p>先学工作方法，再按自己的准备情况进入项目。</p></div></div>`;
  else if (current === 1) body = `<h1 id="v15-onboard-title" tabindex="-1">学到的方法，可以用在项目里。</h1><p class="v15-onboard-description">知识学习帮你补充方法，项目实训让你动手运用。基础诊断可选；已经掌握的内容可以按需回看。</p><div class="v15-onboard-practice"><ol class="v15-practice-flow"><li><h2>学方法</h2><p>阅读知识，完成小练习。</p></li><li><h2>做项目</h2><p>与 AI 同事讨论，写下方案与依据。</p></li><li><h2>看反馈</h2><p>在「我的学习」回看作品，再修订。</p></li></ol>${documentPreview(true)}</div>`;
  else if (restoreTarget) body = `<h1 id="v15-onboard-title" tabindex="-1">继续刚才的目标。</h1><p class="v15-onboard-description">完成引导后，回到刚才想打开的页面。</p><div class="v15-resume-target">${actionButton('继续原目标', 'onboard-finish')}</div>`;
  else body = `<h1 id="v15-onboard-title" tabindex="-1">这次，你想从哪里开始？</h1><p class="v15-onboard-description">先选一个起点。进入平台后，随时可以切换方向。</p><div class="v15-destination-list"><button class="v15-destination" type="button" data-action="onboard-finish" data-destination="careers"><span><strong>了解职业</strong><span>进入职业目录，看看不同岗位的职责。</span></span>${icon('arrow')}</button><button class="v15-destination" type="button" data-action="onboard-finish" data-destination="courses"><span><strong>提升能力</strong><span>进入知识与课程目录，安排自己的学习。</span></span>${icon('arrow')}</button></div>`;
  return `<section class="v15-surface v15-onboarding" aria-labelledby="v15-onboard-title"><header class="v15-onboard-top">${onboardingProgress(current, restoreTarget)}${actionButton('跳过引导', 'onboard-skip', 'quiet')}</header><div class="v15-onboard-body">${body}</div><footer class="v15-onboard-footer"><div>${current > 0 ? actionButton('上一步', 'onboard-back', 'secondary') : '<span class="v15-step-caption">第 1 步，共 3 步</span>'}</div>${current < 2 ? actionButton('下一步', 'onboard-next') : '<span class="v15-step-caption">第 3 步，共 3 步</span>'}</footer></section>`;
}
