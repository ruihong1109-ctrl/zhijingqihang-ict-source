import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {executeTool, TOOL_NAMES, toolVersionMaterial} from '../platform/tools.mjs';
import {CAREERS, COURSES, LESSONS, DIAGNOSTIC, PROJECT_BRIEF} from '../dist/platform-catalog.js';

const journeyURL = new URL('../dist/platform-journey.js', import.meta.url);
const getJourney = () => import(journeyURL);

test('shared journey data imports in Node without browser globals and supplies every consumer entry', async () => {
  await assert.doesNotReject(access(journeyURL), 'parallel consumers need the journey module');
  const data = await getJourney();
  for (const name of ['LESSON_DIAGNOSTIC_MAP', 'DOCUMENT_TEMPLATES', 'EVALUATION_CASES', 'PROJECT_SCENES', 'EXPLORATION_TASK']) {
    assert.ok(data[name], `missing ${name}`);
    assert.doesNotThrow(() => JSON.stringify(data[name]));
  }
});

test('catalog and editor consumers share the same templates and runnable evaluation inputs', async () => {
  const {DOCUMENT_TEMPLATES, EVALUATION_CASES} = await getJourney();
  assert.deepEqual(PROJECT_BRIEF.evaluationBlueprint, EVALUATION_CASES);
  assert.deepEqual(PROJECT_BRIEF.documentTemplates.map(item => item.key), ['brief', 'research', 'prd', 'review', 'retro']);
  for (const template of PROJECT_BRIEF.documentTemplates) {
    assert.equal(template.title, DOCUMENT_TEMPLATES[template.key].title);
    assert.equal(template.outline, DOCUMENT_TEMPLATES[template.key].outline);
    assert.ok(template.fields.length > 3);
  }
});

test('funnel and displayed source proportions use their stated denominators and reconcile with cohort rows', () => {
  const metrics = PROJECT_BRIEF.businessMetrics;
  const counts = Object.fromEntries(metrics.funnel.map(stage => [stage.id, stage.count]));
  assert.deepEqual(Object.values(counts), [200, 120, 72, 54]);
  for (const stage of metrics.funnel) assert.equal(stage.rate, stage.count / counts[stage.denominatorId]);
  for (const [key, total] of [['visits', 200], ['asked', 120], ['completed', 72], ['sourced', 54]]) {
    assert.equal(metrics.groups.reduce((sum, row) => sum + row[key], 0), total);
  }
  for (const metric of metrics.secondary) assert.equal(metric.rate, metric.numerator / metric.denominator);
  const completionSources = metrics.secondary.find(item => item.id === 'source-among-completers');
  assert.ok(completionSources, 'the displayed 54/72 proportion needs an explicit source metric');
  assert.equal(completionSources.title, '完成者中带来源比例');
  assert.equal(completionSources.numerator, 54);
  assert.equal(completionSources.denominator, 72);
  assert.equal(completionSources.rate, 0.75);
  assert.equal(metrics.secondary.find(item => item.id === 'source-coverage').title, '启动者中完成且带来源比例');
  assert.equal(metrics.target.kind, 'proposed-target');
});

test('course duration counts available work once and embeds targeted practice in the five-day project', () => {
  const course = COURSES.find(item => item.id === 'ai-pm');
  assert.ok(!course.phases.some(phase => phase.id === 'practice'), 'a separate unimplemented practice stage must not add time');
  assert.deepEqual(course.phases, PROJECT_BRIEF.phases);
  assert.equal(course.durationMinutes, course.phases.reduce((sum, phase) => sum + phase.duration, 0));
  assert.equal(course.durationMinutes, course.durationBreakdown.reduce((sum, phase) => sum + phase.minutes, 0));
  assert.equal(course.phases.find(phase => phase.id === 'foundations').duration, LESSONS.reduce((sum, lesson) => sum + lesson.duration, 0));
  assert.equal(course.phases.find(phase => phase.id === 'project').duration, course.tasks.reduce((sum, task) => sum + task.duration, 0));
  assert.equal(course.phases.find(phase => phase.id === 'diagnostic').optional, true);
  assert.equal(course.phases.find(phase => phase.id === 'foundations').entryPolicy, 'on-demand');
});

test('each micro-activity can merge into an existing document and provides editable work with concrete checks', () => {
  for (const lesson of LESSONS) {
    assert.ok(['brief', 'research', 'prd', 'review'].includes(lesson.practice.documentKey));
    assert.ok(PROJECT_BRIEF.documentTemplates.some(item => item.key === lesson.practice.documentKey));
    assert.ok(lesson.practice.outline.length > 20);
    assert.ok(lesson.practice.criteria.length >= 3);
    assert.ok(lesson.practice.criteria.every(item => typeof item === 'string' && item.length > 8));
  }
});

test('micro-activity checks reach the actual platform lesson editor through its activity interface', async () => {
  const {activityMarkup} = await import('../dist/platform-journey-ui.js');
  const {DOCUMENT_TEMPLATES} = await getJourney();
  for (const lesson of LESSONS) {
    const html = activityMarkup(lesson, {}, {draft: '我的第一稿'}, DOCUMENT_TEMPLATES);
    assert.ok((html.match(/<li>/g) || []).length >= 3, `${lesson.id} must display its concrete criteria`);
    assert.ok(html.includes(DOCUMENT_TEMPLATES[lesson.practice.documentKey].title));
    for (const criterion of lesson.practice.criteria) assert.ok(html.includes(criterion));
    assert.ok(html.includes('name="draft"') && html.includes('name="revised"'));
  }
});

const materialsByCase = {
  normal: ['SIM-NOTICE-003'], audience: ['SIM-NOTICE-005', 'SIM-NOTICE-006'],
  update: ['SIM-NOTICE-004', 'SIM-NOTICE-005'], timezone: ['SIM-NOTICE-008'], unreadable: ['SIM-NOTICE-007'],
};
async function caseTools(caseId) {
  const {EVALUATION_CASES} = await getJourney();
  const item = EVALUATION_CASES.find(item => item.id === caseId);
  assert.ok(item && item.input && item.expected && item.materialHint);
  const found = executeTool('search_knowledge', {query: item.input, limit: 5}, {enabledTools: TOOL_NAMES});
  const context = {enabledTools: TOOL_NAMES, observedSourceIds: new Set(found.sourceIds), readSourceIds: new Set()};
  const reads = materialsByCase[caseId].map(sourceId => {
    assert.ok(context.observedSourceIds.has(sourceId), `${caseId} input must retrieve ${sourceId}`);
    const result = executeTool('read_notice', {sourceId}, context);
    if (result.ok) context.readSourceIds.add(sourceId);
    return result;
  });
  const checklist = ids => executeTool('build_checklist', {goal: item.input, sourceIds: ids}, context);
  return {item, found, reads, checklist};
}

test('normal sample produces the stated scholarship requirements using actual teaching tools', async () => {
  const {reads, checklist} = await caseTools('normal');
  assert.equal(reads[0].source.audience, 'undergraduate');
  assert.equal(reads[0].source.deadline, '2026-10-20T17:00:00+08:00');
  assert.equal(reads[0].source.timezone, 'Asia/Hong_Kong');
  const result = checklist(['SIM-NOTICE-003']);
  assert.deepEqual(result.sourceIds, ['SIM-NOTICE-003']);
  assert.equal(result.items.length, 3);
  assert.match(result.items.map(item => item.text).join('\n'), /申请表、成绩单和活动证明/);
  assert.match(result.items.map(item => item.text).join('\n'), /保存回执/);
});

test('audience sample remains unresolved until undergraduate or postgraduate applicability is known', async () => {
  const {reads, checklist} = await caseTools('audience');
  assert.deepEqual(reads.map(result => result.source.audience), ['undergraduate', 'postgraduate']);
  const conflict = checklist(['SIM-NOTICE-005', 'SIM-NOTICE-006']);
  assert.equal(conflict.ok, false);
  assert.equal(conflict.error.code, 'SOURCE_AUDIENCE_CONFLICT');
  assert.deepEqual(conflict.items, []);
  const undergraduate = checklist(['SIM-NOTICE-005']);
  assert.ok(!undergraduate.items.some(item => item.text.includes('导师同意')));
  assert.match(undergraduate.items.map(item => item.text).join('\n'), /10月20日12:00/);
  const postgraduate = checklist(['SIM-NOTICE-006']);
  assert.ok(postgraduate.items.some(item => item.text.includes('导师同意说明')));
  assert.match(postgraduate.items.map(item => item.text).join('\n'), /10月22日18:00/);
});

test('update sample replaces only the explicitly superseded undergraduate deadline', async () => {
  const {reads, checklist} = await caseTools('update');
  assert.equal(reads[1].source.supersedes, 'SIM-NOTICE-004');
  assert.equal(reads[1].source.deadline, '2026-10-20T12:00:00+08:00');
  assert.throws(() => checklist(['SIM-NOTICE-004']), {code: 'SOURCE_OUTDATED'});
  const result = checklist(['SIM-NOTICE-004', 'SIM-NOTICE-005']);
  assert.deepEqual(result.sourceIds, ['SIM-NOTICE-005']);
  assert.deepEqual(result.supersededSourceIds, ['SIM-NOTICE-004']);
  assert.ok(!result.items.some(item => item.text.includes('10月18日')));
  assert.match(result.items.map(item => item.text).join('\n'), /申请表、课程成绩单和每周可用时间表/);
});

test('timezone sample can prepare materials while preserving the missing time condition', async () => {
  const {reads, checklist} = await caseTools('timezone');
  assert.equal(reads[0].source.timezone, null);
  assert.equal(reads[0].source.deadline, '2026-10-23 17:00');
  const result = checklist(['SIM-NOTICE-008']);
  assert.equal(result.items.length, 2);
  assert.match(result.items[0].text, /申请表和学习计划/);
  assert.match(result.items[1].text, /确认.*时区/);
  assert.ok(!result.items.some(item => item.text.includes('香港时间')));
});

test('unreadable sample retrieves a discoverable source but cannot create a verified checklist', async () => {
  const {found, reads, checklist} = await caseTools('unreadable');
  assert.equal(found.sources.find(source => source.id === 'SIM-NOTICE-007').readStatus, 'unavailable');
  assert.equal(reads[0].ok, false);
  assert.equal(reads[0].error.code, 'TEACHING_READ_FAILED');
  assert.deepEqual(reads[0].sourceIds, []);
  assert.throws(() => checklist(['SIM-NOTICE-007']), {code: 'SOURCE_UNAVAILABLE'});
});

test('scenes reference ready narrative assets and existing collaboration roles', async () => {
  const {PROJECT_SCENES} = await getJourney();
  const manifest = JSON.parse(await readFile(new URL('../dist/assets/narrative/manifest.json', import.meta.url), 'utf8'));
  const readyAssets = new Set(manifest.assets.filter(asset => asset.status === 'ready').map(asset => asset.file));
  assert.deepEqual(Object.keys(PROJECT_SCENES), ['introduction', 'day1', 'day2', 'day3', 'day4', 'day5']);
  const ids = new Set();
  for (const scenes of Object.values(PROJECT_SCENES)) {
    assert.ok(scenes.length > 0);
    for (const scene of scenes) {
      assert.ok(!ids.has(scene.id));
      ids.add(scene.id);
      assert.ok(scene.title && scene.eyebrow && scene.speaker && scene.role && scene.actionLabel);
      assert.ok(scene.lines.length > 0 && scene.lines.every(line => typeof line === 'string' && line.length > 0));
      for (const path of [scene.background, scene.portrait]) {
        assert.ok(path.startsWith('./assets/narrative/'));
        assert.ok(readyAssets.has(path.split('/').at(-1)));
        await assert.doesNotReject(access(new URL(`../dist/${path.slice(2)}`, import.meta.url)));
      }
    }
  }
});

test('job and course availability still reserve active training for AI product management', () => {
  assert.equal(CAREERS.length, 18);
  assert.deepEqual(COURSES.filter(course => course.status === 'active').map(course => course.id), ['ai-pm']);
  for (const course of COURSES.filter(course => course.status !== 'active')) {
    assert.equal(course.entry, null);
    assert.equal(course.durationMinutes, null);
    assert.deepEqual(course.tasks, []);
  }
  assert.ok(toolVersionMaterial().sources.every(source => source.simulation));
});

test('diagnostic recommendations resolve existing authoritative question IDs without implying lesson reading', async () => {
  const {LESSON_DIAGNOSTIC_MAP: map} = await getJourney();
  assert.deepEqual(map, {
    'problem-to-task': ['pre-problem', 'pre-research'],
    'evidence-and-context': ['pre-research'],
    'tool-contract': ['pre-agent'],
    'evaluation-and-decision': ['pre-evaluation', 'pre-delivery'],
  });
  for (const [lessonId, ids] of Object.entries(map)) {
    assert.ok(LESSONS.some(lesson => lesson.id === lessonId));
    assert.ok(ids.every(id => DIAGNOSTIC.some(question => question.id === id)));
  }
});
