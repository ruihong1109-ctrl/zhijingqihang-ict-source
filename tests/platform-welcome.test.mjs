import test from 'node:test';
import assert from 'node:assert/strict';
import {renderWelcome, renderLearningHome, renderOnboarding} from '../dist/platform-welcome.js';
import {finishDestination, safeNext} from '../dist/platform-entry.js';
import {PROJECT_SCENES} from '../dist/platform-journey.js';

const emptyLearning = () => ({enrollments: [], reports: [], artifacts: []});
const finishButtons = html => [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
  .filter(([, attributes]) => /data-action="onboard-finish"/.test(attributes))
  .map(([, attributes, body]) => ({
    destination: /data-destination="([^"]*)"/.exec(attributes)?.[1],
    label: body.replace(/<[^>]*>/g, '')
  }));

test('explicit deep links offer one finish action whose label matches the shell destination', () => {
  for (const next of ['course/ai-pm', 'workspace?day=3&view=docs&doc=prd', '#/project/ai-pm?day=2', '/learning/reports', 'learn/reports', 'home?from=resume']) {
    const html = renderOnboarding({step: 2, next});
    const buttons = finishButtons(html);
    assert.equal(buttons.length, 1, next);
    assert.equal(buttons[0].label, '继续原目标', next);
    assert.equal(buttons[0].destination, undefined, next);
    assert.equal(finishDestination(next, buttons[0].destination).route, safeNext(next));
    assert.doesNotMatch(html, /选择起点|这次，你想从哪里开始|data-destination=/, next);
    assert.match(html, /回到原目标/);
  }
});

test('default home offers career and course choices that set the corresponding learning intent', () => {
  for (const next of [undefined, null, '', 'home', '#/home', '/home']) {
    const buttons = finishButtons(renderOnboarding({step: 2, next}));
    assert.deepEqual(buttons.map(button => button.destination), ['careers', 'courses']);
    assert.deepEqual(finishDestination(next, buttons[0].destination), {route: 'careers', learningIntent: 'explore'});
    assert.deepEqual(finishDestination(next, buttons[1].destination), {route: 'courses', learningIntent: 'improve'});
  }
});

test('invalid next uses home choices and never appears in rendered controls', () => {
  for (const next of ['https://evil.test', '//evil.test', 'javascript:alert(1)', 'login?next=home', 'onboarding?next=home', 'workspace/%2e%2e', 'workspace/%252e%252e', 'learning/unknown', 'workspace\n', 'course/<img src=x onerror=alert(1)>']) {
    const html = renderOnboarding({step: 2, next});
    assert.deepEqual(finishButtons(html).map(button => button.destination), ['careers', 'courses'], next);
    assert.doesNotMatch(html, /evil\.test|javascript:|onerror=|继续原目标/, next);
  }
});

test('onboarding exposes one current step and keeps back, next and skip available', () => {
  for (let step = 0; step < 3; step++) {
    const html = renderOnboarding({step, next: 'course/ai-pm'});
    assert.equal([...html.matchAll(/aria-current="step"/g)].length, 1);
    assert.match(html, /data-action="onboard-skip"/);
    assert.equal(html.includes('data-action="onboard-back"'), step > 0);
    assert.equal(html.includes('data-action="onboard-next"'), step < 2);
    assert.equal(finishButtons(html).length, step === 2 ? 1 : 0);
  }
});

test('account names and error details render as text rather than executable markup', () => {
  const input = '<img src=x onerror="alert(1)">&\'';
  const escaped = '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&amp;&#39;';
  for (const user of [{name: input}, {profile: {name: input}}]) {
    for (const html of [renderOnboarding({user}), renderLearningHome({user, learning: emptyLearning()})]) {
      assert.ok(html.includes(escaped));
      assert.doesNotMatch(html, /<img src=x|<script\b/);
    }
  }
  for (const error of [input, new Error(input)]) {
    const html = renderLearningHome({learning: emptyLearning(), error});
    assert.ok(html.includes(escaped));
    assert.doesNotMatch(html, /<img src=x|<script\b/);
    assert.match(html, /role="alert"/);
  }
});

test('welcome uses the existing project manager name for visible copy and image description', () => {
  const manager = PROJECT_SCENES.introduction.find(frame => frame.role === '产品负责人');
  assert.equal(manager.speaker, '林澜');
  const html = renderWelcome();
  assert.ok(html.includes(`alt="教学角色${manager.speaker}"`));
  assert.ok(html.includes(`${manager.speaker} · 教学项目中的产品负责人`));
  assert.doesNotMatch(html, /林岚/);
});

test('public welcome starts at login and keeps teaching examples separate from account progress', () => {
  const html = renderWelcome();
  assert.match(html, /href="#\/login\?next=home"/);
  assert.match(html, /教学示例/);
  assert.doesNotMatch(html, /href="#\/(?:workspace|explore|courses|careers)\b|data-action="(?:enroll|start-course)"|项目提交|已保存文档/);
});

test('a loaded empty account offers two paths without an invented continuation or progress', () => {
  const html = renderLearningHome({learning: emptyLearning()});
  assert.match(html, /还没有学习记录/);
  assert.match(html, /href="#\/careers"/);
  assert.match(html, /href="#\/courses"/);
  assert.doesNotMatch(html, /继续校园助手项目|项目提交|已保存文档|读取失败/);
});

test('supplied account records determine the single primary continuation and saved counts', () => {
  const course = {courseId: 'ai-pm', completedDays: [1, 1, 2, 8], state: {activeDay: 3, docs: {brief: '问题简报', research: '访谈依据', prd: ' ', review: ''}}};
  const before = JSON.stringify(course);
  for (const options of [{course, learning: emptyLearning()}, {learning: {...emptyLearning(), enrollments: [course]}}]) {
    const html = renderLearningHome(options);
    assert.match(html, /href="#\/workspace\?day=3&amp;view=overview"/);
    assert.match(html, /<dd>2 \/ 5 天<\/dd>/);
    assert.match(html, /<dd>2 份<\/dd>/);
    assert.equal([...html.matchAll(/class="v15-button v15-button-primary"/g)].length, 1);
    assert.doesNotMatch(html, /还没有学习记录|读取失败/);
  }
  assert.equal(JSON.stringify(course), before);
});

test('saved outputs without an active project remain accessible without fake project progress', () => {
  for (const saved of [{reports: [{id: 'report-1'}]}, {artifacts: [{id: 'artifact-1'}]}, {enrollments: [{courseId: 'other-course'}]}]) {
    const html = renderLearningHome({learning: {...emptyLearning(), ...saved}});
    assert.match(html, /href="#\/learning"/);
    assert.doesNotMatch(html, /还没有学习记录|继续校园助手项目|项目提交|已保存文档/);
  }
});

test('failed or missing account reads show recovery instead of a false empty or zero progress state', () => {
  const course = {courseId: 'ai-pm', completedDays: [1, 2], state: {docs: {brief: '已保存'}}};
  for (const options of [{}, {learning: null}, {learning: {}}, {learning: emptyLearning(), error: '数据库暂不可用'}, {learning: {enrollments: [course]}, course, error: new Error('读取失败')}]) {
    const html = renderLearningHome(options);
    assert.match(html, /学习记录读取失败/);
    assert.match(html, /data-action="reload"/);
    assert.doesNotMatch(html, /还没有学习记录|继续校园助手项目|项目提交|已保存文档/);
  }
});
