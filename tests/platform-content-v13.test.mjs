import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as catalog from '../dist/platform-catalog.js';

const {CAREERS, COURSES, LESSONS, CASES, DIAGNOSTIC, POSTTEST, PROJECT_BRIEF} = catalog;
const legacyKeys = {
  'pre-problem':'b', 'pre-research':'c', 'pre-agent':'a',
  'pre-evaluation':'b', 'pre-delivery':'d', 'pre-reflection':'a',
  'post-problem':'c', 'post-research':'a', 'post-agent':'d',
  'post-evaluation':'d', 'post-delivery':'a', 'post-reflection':'c',
};
const dimensions = ['problem','research','agent','evaluation','delivery','reflection'];
const checks = LESSONS.map(l => l.check);

test('legacy saved responses retain question IDs, option IDs, answer keys and dimension mappings', () => {
  assert.equal(DIAGNOSTIC.length, 6);
  assert.equal(POSTTEST.length, 6);
  assert.equal(checks.length, 4);
  const questions = [...DIAGNOSTIC,...POSTTEST];
  assert.deepEqual(Object.fromEntries(questions.map(q=>[q.id,q.answer])), legacyKeys);
  for (const q of questions) {
    assert.equal(q.id, `${q.phase}-${q.dimension}`);
    assert.equal(q.pairId, `${q.dimension}-1`);
    assert.equal(q.courseId, 'ai-pm');
    assert.equal(q.points, 1);
    assert.deepEqual(q.options.map(o=>o.id), ['a','b','c','d']);
  }
  assert.deepEqual(checks.map(q=>q.answer), ['b','c','d','a']);
});

test('five-day prerequisites and server evidence bindings remain compatible', () => {
  const keys = ['id','day','documentKey','requiredDocKeys','dependsOnDays','evidenceRequirements','requiredDecisions','requireBoard','lessonIds','rubricIds','caseIds'];
  for (const tasks of [COURSES[0].tasks, PROJECT_BRIEF.days]) {
    const gates = tasks.map(t=>Object.fromEntries(keys.filter(k=>k in t).map(k=>[k,t[k]])));
    assert.equal(createHash('sha256').update(JSON.stringify(gates)).digest('hex'), '71b77a33c0724a5a51b7a146cdfbec511cbef093d3dbb8b5ee6c449956f07367');
  }
});

test('all 16 teaching items expose provenance, job mapping and honest initial-review status', () => {
  for (const q of [...DIAGNOSTIC,...POSTTEST,...checks]) {
    assert.equal(q.sourceType, 'original-teaching');
    assert.equal(q.provenance.scenarioOrigin, 'authored-simulation');
    assert.ok(q.provenance.authorRecord);
    assert.deepEqual(q.jobIds, ['ai-pm']);
    assert.ok(dimensions.includes(q.competencyId));
    assert.ok(q.version && q.updatedAt && q.knowledgePoint);
    assert.ok(q.estimatedSeconds > 0);
    assert.ok(q.options.some(o=>o.id===q.answer));
    assert.ok(q.explanation.length > 20);
    assert.deepEqual(Object.keys(q.optionExplanations).sort(), ['a','b','c','d']);
    assert.equal(q.review.status, 'ai-content-initial-review');
    assert.equal(q.review.humanReviewStatus, 'pending');
    assert.deepEqual(q.review.humanReviewers, []);
    assert.ok(q.qualityFlags.includes('difficulty-uncalibrated'));
  }
});

test('different pre/post forms cover the same six concepts with matching predicted workload', () => {
  assert.deepEqual(DIAGNOSTIC.map(q=>q.dimension), dimensions);
  assert.deepEqual(POSTTEST.map(q=>q.dimension), dimensions);
  for (let i=0; i<6; i++) {
    const pre=DIAGNOSTIC[i], post=POSTTEST[i];
    assert.notEqual(pre.question, post.question);
    assert.notDeepEqual(pre.options.map(o=>o.text), post.options.map(o=>o.text));
    assert.equal(pre.difficulty.level, post.difficulty.level);
    assert.equal(pre.difficulty.calibrated, false);
    assert.equal(post.difficulty.calibrated, false);
    assert.equal(pre.estimatedSeconds, post.estimatedSeconds);
    assert.equal(pre.cognitiveLevel, post.cognitiveLevel);
  }
});

test('delivery and recovery items supply the feasibility conditions needed for a unique best answer', () => {
  assert.match(DIAGNOSTIC.find(q=>q.id==='pre-delivery').question, /半天.*修/);
  assert.match(POSTTEST.find(q=>q.id==='post-delivery').question, /排除.*时区/);
  assert.match(LESSONS.find(l=>l.id==='tool-contract').check.question, /支持.*通道|人工.*支持/);
});

test('course metadata does not invent ready content for the other 17 jobs', () => {
  assert.equal(CAREERS.length, 18);
  assert.equal(new Set(CAREERS.map(c=>c.categoryId)).size, 6);
  assert.equal(COURSES.length, 18);
  assert.deepEqual(COURSES.filter(c=>c.status==='active').map(c=>c.id), ['ai-pm']);
  for (const c of COURSES) {
    assert.ok(c.targetAudience.length && c.audience);
    assert.ok(c.difficulty.label && c.version && c.updatedAt);
    assert.ok(c.sources.length);
    assert.equal(c.careerId, c.id);
    if (c.status==='active') {
      assert.ok(c.prerequisites.length && c.teachingMethods.length);
      assert.equal(c.durationMinutes, 665);
      assert.equal(c.durationBreakdown.reduce((sum,p)=>sum+p.minutes,0), c.durationMinutes);
      assert.equal(c.assessment.transferTaskId, 'community-tool-pickup-v13');
    } else {
      assert.equal(c.entry, null);
      assert.deepEqual(c.tasks, []);
      assert.deepEqual(c.lessonIds, []);
      assert.equal(c.durationMinutes, null);
      assert.equal(c.difficulty.level, null);
      assert.equal(c.teachingDesignStatus, 'pending');
    }
  }
});

test('campus fiction has explicit provenance while actual run evidence stays separately identified', () => {
  assert.deepEqual(CASES.map(c=>c.id), ['campus-main','notice-conflict','tool-recovery','release-evidence']);
  for (const c of CASES) {
    assert.equal(c.sourceType, 'fictional-training');
    assert.equal(c.sourceLevel, 'D');
    assert.equal(c.realEmployerPartnership, false);
    assert.deepEqual(c.provenance.facts, []);
    assert.ok(c.provenance.adaptations.length);
    assert.ok(c.provenance.fiction.length);
  }
  assert.equal(PROJECT_BRIEF.provenance.runtimeEvidenceOrigin, 'server-agent-run');
  assert.equal(PROJECT_BRIEF.sourceType, 'fictional-training');
});

test('verified enterprise research is read-only and cannot be mistaken for a complete training project', () => {
  const studies=catalog.PUBLIC_CASE_STUDIES;
  assert.ok(Array.isArray(studies) && studies.length===1);
  const c=studies[0];
  assert.equal(c.id, 'shopify-sidekick-public-study');
  assert.equal(c.sourceType, 'enterprise-public-research');
  assert.equal(c.sourceLevel, 'B');
  assert.equal(c.trainingStatus, 'research-introduction');
  assert.equal(c.fullTrainingAvailable, false);
  assert.equal(c.canStartTraining, false);
  assert.equal(c.entry, null);
  assert.equal(c.courseId, null);
  assert.equal(c.realEmployerPartnership, false);
  assert.ok(!CASES.some(old=>old.id===c.id), 'legacy case renderer must not supply a misleading project CTA');
  assert.ok(c.provenance.facts.length>=2);
  assert.ok(c.provenance.adaptations.length && c.provenance.fiction.length);
  for (const fact of c.provenance.facts) {
    assert.ok(fact.sourceIds.length);
    for (const id of fact.sourceIds) {
      const s=c.sources.find(s=>s.id===id);
      assert.ok(s);
      assert.equal(new URL(s.url).hostname, 'help.shopify.com');
      assert.equal(s.verificationStatus, 'verified-primary');
      assert.ok(s.location && s.accessedAt);
    }
  }
});

test('one optional open-response transfer task has three observable criteria and no hidden answer or score', () => {
  const t=catalog.TRANSFER_TASK;
  assert.ok(t);
  assert.equal(t.id, 'community-tool-pickup-v13');
  assert.ok(t.version && t.title && t.scenario && t.prompt);
  assert.match(t.scenario, /工具站|电钻/);
  assert.match(t.prompt, /短答|字/);
  assert.equal(t.sourceType, 'original-teaching');
  assert.equal(t.simulation, true);
  assert.deepEqual(t.criteria.map(c=>c.id), ['conditions','action-plan','uncertainty']);
  assert.ok(t.criteria.every(c=>c.label && c.description));
  for (const forbidden of ['answer','correctAnswer','modelAnswer','explanation','score','maxScore','points','psychologicalProfile']) {
    assert.equal(Object.hasOwn(t,forbidden), false);
    assert.ok(t.criteria.every(c=>!Object.hasOwn(c,forbidden)));
  }
  assert.equal(COURSES[0].assessment.transferOptional, true);
  assert.ok(!DIAGNOSTIC.concat(POSTTEST).some(q=>q.id===t.id));
});
