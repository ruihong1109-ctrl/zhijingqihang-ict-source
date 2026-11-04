import {BRIEF, ENTRIES} from './episode-data.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function productBriefHTML() {
  return `<div class="ep-product-brief"><h3>校园助手</h3><p>${esc(BRIEF.summary)}</p><dl class="ep-brief-list"><div><dt>目标用户</dt><dd>${esc(BRIEF.audience)}</dd></div><div><dt>现有能力</dt><dd>整理活动安排、提取公告待办、整理复习清单。</dd></div><div><dt>当前版本</dt><dd>${esc(BRIEF.version)}。用户通过聊天框输入任务和材料。</dd></div><div><dt>能力范围</dt><dd>${esc(BRIEF.boundary)}</dd></div><div><dt>你的岗位</dt><dd>${esc(BRIEF.role)}，负责${esc(BRIEF.assignment)}。</dd></div><div><dt>项目背景</dt><dd>${esc(BRIEF.background)}</dd></div><div><dt>迭代目标</dt><dd>${esc(BRIEF.objective)}</dd></div><div><dt>团队分工</dt><dd>${esc(BRIEF.team)}</dd></div><div><dt>交付内容</dt><dd>${esc(BRIEF.deliverables)}</dd></div></dl></div>`;
}

export function renderOverview(state) {
  const s = state.overview || {};
  const result = s.output;
  return `<section class="ep-product-intro" aria-labelledby="product-intro-title">
    <h2 id="product-intro-title">你将负责的产品：校园助手</h2>
    <p>${esc(BRIEF.summary)}</p>
    <p class="ep-capability-line">活动安排 <span aria-hidden="true">·</span> 公告待办 <span aria-hidden="true">·</span> 复习清单</p>
    <p class="ep-muted">${esc(BRIEF.boundary)}</p>
  </section>
  <section class="ep-product-trial" aria-labelledby="trial-title">
    <div class="ep-trial-heading"><h2 id="trial-title">试用现有产品</h2><span>产品组提供的体验环境</span></div>
    <form data-form="overview-test" class="ep-form">
      <div class="ep-trial-materials"><p>选择一份体验材料，或输入自己的内容。</p><div class="ep-actions">${ENTRIES.map(item => `<button type="button" data-fill="${esc(item.prompt)}">${esc(item.title)}</button>`).join('')}</div></div>
      <div class="ep-product-window">
        <header><div><span class="ep-product-symbol" aria-hidden="true">校</span><strong>校园助手</strong></div><span>内测版 v0.8</span></header>
        <div class="ep-product-window-body">
          ${result ? `<article class="ep-product-response" aria-live="polite"><h3>${esc(result.title)}</h3><ul>${(s.draft?s.draft.split('\n'):(result.lines || [result.text])).map(line => `<li>${esc(line.replace(/^•\s*/,''))}</li>`).join('')}</ul></article>` : `<div class="ep-product-empty"><h3>今天需要整理什么？</h3><p>描述你的任务，并粘贴相关材料。</p></div>`}
          <label for="product-input">任务与材料</label>
          <textarea id="product-input" name="text" rows="4" maxlength="4000" required placeholder="例如：请从下面这份课程公告中提取待办……">${esc(s.input || '')}</textarea>
          <div class="ep-product-send"><span>结果生成后由用户核对和修改。</span><button type="submit" class="ep-primary">发送给校园助手</button></div>
        </div>
      </div>
    </form>
    ${result?.recognized ? `<details class="ep-result-editor"><summary>编辑结果草稿</summary><form data-form="overview-edit"><label for="product-result">结果草稿</label><textarea id="product-result" name="text" rows="7" maxlength="4000" required>${esc(s.draft||result.text)}</textarea><button type="submit" class="ep-primary">保存结果草稿</button></form></details><div class="ep-trial-observation"><strong>从产品经理的角度观察</strong><p>你已经看到了产品的输入与输出。接下来查看使用记录：其他同学是否也能找到这些能力，顺利提交材料？</p></div>` : ''}
  </section>
  <section class="ep-assignment" aria-labelledby="assignment-title"><h2 id="assignment-title">本次任务：${esc(BRIEF.assignment)}</h2><p>${esc(BRIEF.background)}</p><p><strong>你负责：</strong>分析用户问题、提出改进方案、与设计及研发确认需求，最后评估和验收版本。</p><p class="ep-muted">${esc(BRIEF.team)}</p></section>`;
}
