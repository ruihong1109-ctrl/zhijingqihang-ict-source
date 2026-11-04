import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

// Independent cross-module acceptance: only the provider transport is replaced.
// No .env, live credential, listener, browser or production database is used.
const root = fileURLToPath(new URL('../', import.meta.url));
const tempRoot = join(root, '.tmp/independent-v14-qa');
const origin = 'http://independent-v14.example.test';
const statePath = '/courses/ai-pm/state';
const password = 'Independent QA fixture password 2026!';
const docs = ['brief', 'research', 'prd', 'review', 'retro'];
const requiredMap = {
  'problem-to-task': ['pre-problem', 'pre-research'],
  'evidence-and-context': ['pre-research'],
  'tool-contract': ['pre-agent'],
  'evaluation-and-decision': ['pre-evaluation', 'pre-delivery'],
};
let buildRoot, source, hosted, catalog, journey, openLocalDatabase;

before(async () => {
  await mkdir(tempRoot, {recursive: true});
  buildRoot = await mkdtemp(join(tempRoot, 'imports-'));
  for (const dir of ['scripts', 'dist/assets', 'platform', 'hosting/.openai']) {
    await mkdir(join(buildRoot, dir), {recursive: true});
  }
  // Execute the actual publishing script against actual runtime source in our
  // directory. Never invoke it against the shared hosting output.
  await cp(join(root, 'scripts/prepare-platform-hosting.mjs'), join(buildRoot, 'scripts/prepare-platform-hosting.mjs'));
  for (const file of await readdir(join(root, 'dist'))) {
    if (/^platform(?:-[a-z0-9-]+)?\.(?:html|js|css)$/.test(file)) await cp(join(root, 'dist', file), join(buildRoot, 'dist', file));
  }
  await cp(join(root, 'dist/assets/narrative'), join(buildRoot, 'dist/assets/narrative'), {recursive: true});
  await cp(join(root, 'dist/assets/Manrope.ttf'), join(buildRoot, 'dist/assets/Manrope.ttf'));
  await cp(join(root, 'dist/assets/Manrope-OFL.txt'), join(buildRoot, 'dist/assets/Manrope-OFL.txt'));
  for (const file of await readdir(join(root, 'platform'))) {
    if (/^[a-z0-9-]+\.(?:mjs|sql)$/.test(file)) await cp(join(root, 'platform', file), join(buildRoot, 'platform', file));
  }
  await writeFile(join(buildRoot, 'package.json'), JSON.stringify({type: 'module'}));
  await writeFile(join(buildRoot, 'hosting/.openai/hosting.json'), JSON.stringify({project_id: 'independent-test-only', d1: 'DB'}));
  const files = ['scripts/prepare-platform-hosting.mjs', 'platform/api.mjs', 'platform/storage.mjs', 'platform/schema.sql', 'platform/v14-state.mjs', 'platform/portfolio-evidence.mjs', 'platform/agent.mjs', 'dist/platform-catalog.js', 'dist/platform-journey.js', 'dist/platform-journey-ui.js', 'dist/platform.js', 'dist/platform-workspace.js', 'dist/platform-workspace-state.js'];
  const hashes = {};
  for (const file of files) hashes[file] = createHash('sha256').update(await readFile(join(buildRoot, file))).digest('hex');
  await writeFile(join(tempRoot, 'last-source-snapshot.json'), JSON.stringify({capturedAt: new Date().toISOString(), node: process.version, hashes}, null, 2) + '\n');
  const built = spawnSync(process.execPath, [join(buildRoot, 'scripts/prepare-platform-hosting.mjs')], {cwd: buildRoot, encoding: 'utf8', timeout: 30000});
  assert.equal(built.status, 0, built.stderr || built.error?.message);
  ({handlePlatform: source} = await import(pathToFileURL(join(buildRoot, 'platform/api.mjs'))));
  ({handlePlatform: hosted} = await import(pathToFileURL(join(buildRoot, 'hosting/runtime/platform/api.mjs'))));
  catalog = await import(pathToFileURL(join(buildRoot, 'dist/platform-catalog.js')));
  journey = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey.js')));
  ({openLocalDatabase} = await import(pathToFileURL(join(buildRoot, 'platform/local-db.mjs'))));
});
after(async () => { if (buildRoot) await rm(buildRoot, {recursive: true, force: true}); });

function expectStatus(result, status = 200) {
  assert.equal(result.status, status, JSON.stringify({error: result.json.error, completedDays: result.json.completedDays, reportJob: result.json.reportJob}));
  return result.json;
}
async function fixture(t, handler = source) {
  const dir = await mkdtemp(join(tempRoot, 'sqlite-'));
  const file = join(dir, 'independent.sqlite');
  let db = await openLocalDatabase(file);
  const env = {DB: db, AUTH_MODE: 'local', DEEPSEEK_API_KEY: 'NON_SECRET_TEST_SENTINEL', DEEPSEEK_MODEL: 'deepseek-flash', AI_USER_DAILY_LIMIT: '100', AI_GLOBAL_DAILY_LIMIT: '200'};
  t.after(async () => { db.close(); await rm(dir, {recursive: true, force: true}); });
  function client() {
    let cookie = '', csrf = '';
    return {
      async call(path, method = 'GET', value) {
        const headers = {cookie};
        if (method !== 'GET') Object.assign(headers, {origin, 'content-type': 'application/json', 'x-csrf-token': csrf});
        const response = await handler(new Request(origin + '/api/platform' + path, {method, headers, ...(value === undefined ? {} : {body: JSON.stringify(value)})}), env, {});
        const set = response.headers.get('set-cookie');
        if (set) cookie = set.split(';')[0];
        const json = await response.json();
        if (Object.hasOwn(json, 'csrfToken')) csrf = json.csrfToken || '';
        return {status: response.status, json};
      },
      async snapshot() { return expectStatus(await this.call(statePath)); },
      async save(state) {
        const current = await this.snapshot();
        return expectStatus(await this.call(statePath, 'PUT', {revision: current.revision, state}));
      },
    };
  }
  async function register(email) {
    const c = client();
    expectStatus(await c.call('/auth/register', 'POST', {email, name: '独立验收夹具', password, consent: true}));
    expectStatus(await c.call('/enroll', 'POST', {courseId: 'ai-pm'}));
    return c;
  }
  return {env, client, register, get db() { return db; }, async reopen() { db.close(); db = await openLocalDatabase(file); env.DB = db; }};
}
function answers(questions, wrongIds = []) {
  return Object.fromEntries(questions.map(q => {
    const accepted = q.options.map((o, index) => typeof o === 'object' ? (o.id ?? o.value ?? index) : index);
    const correct = q.correctAnswer ?? q.correctOptionId ?? q.answer ?? q.correct ?? accepted[q.correctIndex];
    assert.ok(accepted.includes(correct), `diagnostic answer key missing: ${q.id}`);
    return [q.id, wrongIds.includes(q.id) ? accepted.find(v => v !== correct) : correct];
  }));
}
function lessonChecks(snapshot) {
  return snapshot.requirements.flatMap(r => r.checks.filter(c => c.code.startsWith('lesson:')));
}
const usage = {prompt_tokens: 10, completion_tokens: 5, total_tokens: 15};
const completion = (content, tool_calls) => Response.json({model: 'deepseek-flash', usage, choices: [{finish_reason: tool_calls ? 'tool_calls' : 'stop', message: {role: 'assistant', content, ...(tool_calls ? {tool_calls} : {})}}]});
function provider(t) {
  const control = {failReport: false, requests: [], assessments: []};
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(String(url), /^https:\/\/api\.deepseek\.com\/(?:v1\/)?chat\/completions$/, 'all transport is intercepted; unexpected destinations are rejected');
    assert.equal(new Headers(options.headers).get('authorization'), 'Bearer NON_SECRET_TEST_SENTINEL');
    const payload = JSON.parse(options.body);
    control.requests.push(payload);
    if (payload.response_format?.type === 'json_object') {
      const material = JSON.parse(payload.messages.at(-1).content);
      control.assessments.push(material);
      if (control.failReport) return new Response('fixture assessment unavailable', {status: 503});
      return completion(JSON.stringify({
        dimensions: material.rubric.map(d => {
          const evidenceIds = material.evidence.filter(e => d.evidenceTypes?.includes(e.type)).map(e => e.id).slice(0, 20);
          return {id: d.id, score: evidenceIds.length && !material.missingEvidenceByDimension[d.id]?.length ? 2 : null, evidenceIds, reason: '依据已保存的教学作品及真实工具运行记录。', improvement: '补充反例，说明修订后需要怎样验证。'};
        }),
        summary: '独立集成夹具报告，评分仅用于验证数据和引用契约。', recommendations: ['继续核对边界样本。'], provisional: true,
      }));
    }
    if (payload.tools?.length && !payload.messages.some(m => m.role === 'tool')) {
      return completion(null, [{id: 'independent-search', type: 'function', function: {name: 'search_knowledge', arguments: JSON.stringify({query: '奖学金', limit: 1})}}]);
    }
    const tool = payload.messages.find(m => m.role === 'tool');
    const sourceId = tool ? JSON.parse(tool.content).data?.sourceIds?.[0] : null;
    return completion(sourceId ? `教学模拟：核对适用对象与申请材料。[${sourceId}]` : '教学模拟：先核对任务、来源、范围与未确认条件。');
  });
  return control;
}
async function diagnose(c, wrongIds = []) {
  const result = expectStatus(await c.call('/courses/ai-pm/diagnostic', 'POST', {phase: 'pre', answers: answers(catalog.DIAGNOSTIC, wrongIds)}));
  assert.equal(result.result.source, 'server-catalog-answer-key');
  return c.snapshot();
}
async function run(c, mode, input) {
  return expectStatus(await c.call('/agent/run', 'POST', {courseId: 'ai-pm', mode, input})).run;
}
async function chat(c, role, message = '请结合我的材料讨论证据、实现取舍和下一步验证。') {
  return expectStatus(await c.call('/roles/chat', 'POST', {courseId: 'ai-pm', role, message})).message;
}
function uiWriter(ui, c) {
  return ui.createJourneyWriter({api: async (path, options) => {
    const response = await c.call(path, options?.method || 'GET', options?.body);
    if (response.status >= 400) throw Object.assign(new Error(response.json.error?.message), {status: response.status, code: response.json.error?.code});
    return response.json;
  }});
}
async function platformShell(c, identity) {
  const entry=await import('../dist/platform-entry.js'),welcome=await import('../dist/platform-welcome.js');
  // Evaluate the real module with a tiny document adapter. This checks returned
  // HTML and event state; it is not a browser or a rendering-quality assertion.
  const events = new Map(), elements = new Map();
  const element = () => ({innerHTML: '', isConnected: true, classList: {remove() {}, add() {}, toggle() {}}, setAttribute() {}, removeAttribute() {}, addEventListener() {}, focus() {}});
  const document = {querySelector(selector) { if (!elements.has(selector)) elements.set(selector, element()); return elements.get(selector); }, querySelectorAll() { return []; }, addEventListener(type, handler) { events.set(type, handler); }};
  const context = vm.createContext({...entry,...welcome,document, location: {origin, hash: '#/learning', pathname: '/platform.html'}, history: {replaceState() {}}, window: {addEventListener() {}, scrollTo() {}}, URL, URLSearchParams, Map, Set, WeakSet, Promise, AbortController, setTimeout, clearTimeout, console, hasGuestSampleDraft: () => false, guestImportNotice: () => '', mountExams() {}, catalogData: catalog, journeyData: journey, journeyUI: await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js'))), identity, transport: async (path, options) => expectStatus(await c.call(path, options?.method || 'GET', options?.body))});
  const code = await readFile(join(buildRoot, 'dist/platform.js'), 'utf8');
  vm.runInContext(code.replace(/^import .*;$/gm, '').replace(/\bexport /g, '').replace(/^void start\(\)\.catch[\s\S]*$/m, ''), context);
  vm.runInContext('Object.assign(app,{catalog:catalogData,ui:journeyUI,journeyData,user:identity}); api=transport; notify=()=>{}; navigate=()=>{}; refreshService=async()=>{};', context);
  return {context, events};
}

test('actual source and prepared hosting modules import and agree on the shared V14 data', async () => {
  assert.deepEqual(journey.LESSON_DIAGNOSTIC_MAP, requiredMap);
  const published = await import(pathToFileURL(join(buildRoot, 'hosting/public/platform-journey.js')));
  for (const name of ['LESSON_DIAGNOSTIC_MAP', 'DOCUMENT_TEMPLATES', 'EVALUATION_CASES', 'PROJECT_SCENES', 'EXPLORATION_TASK']) {
    assert.ok(journey[name], `missing shared export ${name}`);
    assert.deepEqual(published[name], journey[name], `hosting content diverges: ${name}`);
  }
  assert.equal(typeof source, 'function');
  assert.equal(typeof hosted, 'function');
  const apiText = await readFile(join(buildRoot, 'hosting/runtime/platform/api.mjs'), 'utf8');
  assert.doesNotMatch(apiText, /(['"])\.\.\/dist\/platform(?:-[a-z0-9-]+)?\.js\1/);
});

test('all-correct authoritative diagnostics waive every lesson gate without fabricating reading: source and hosting', async t => {
  for (const [name, handler] of [['source', source], ['hosting', hosted]]) await t.test(name, async t => {
    const f = await fixture(t, handler), c = await f.register(`${name}-waiver@example.test`);
    const snapshot = await diagnose(c);
    const ui = await import(pathToFileURL(join(buildRoot, name === 'hosting' ? 'hosting/public/platform-journey-ui.js' : 'dist/platform-journey-ui.js')));
    const recommendations = ui.diagnosticRecommendations(catalog.LESSONS, snapshot.state, journey.LESSON_DIAGNOSTIC_MAP);
    assert.ok(recommendations.every(item => item.status === 'mastered'));
    assert.equal(snapshot.state.pretest.score, 100);
    assert.deepEqual(snapshot.state.lessonIds, []);
    assert.ok(lessonChecks(snapshot).length >= 4);
    assert.ok(lessonChecks(snapshot).every(check => check.met), 'correct diagnostic knowledge must satisfy mapped lesson checks');
    assert.deepEqual(snapshot.completedDays, [], 'knowledge waiver must not fabricate project submissions');
    assert.equal(snapshot.runs.length, 0);
    const exported = expectStatus(await c.call('/export'));
    assert.deepEqual(exported.courses[0].state.lessonIds, []);
    const row = await f.db.prepare('SELECT state_json FROM enrollments').first();
    assert.deepEqual(JSON.parse(row.state_json).lessonIds, []);
  });
});

test('weak diagnostic topics and skipped diagnostics match actual submission gates', async t => {
  const f = await fixture(t), c = await f.register('weak-topics@example.test');
  const snapshot = await diagnose(c, ['pre-research', 'pre-agent']);
  const weak = Object.entries(journey.LESSON_DIAGNOSTIC_MAP).filter(([, ids]) => ids.some(id => !snapshot.state.pretest.items.find(i => i.questionId === id)?.correct)).map(([id]) => id);
  assert.deepEqual(weak.sort(), ['evidence-and-context', 'problem-to-task', 'tool-contract']);
  const ui = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js')));
  const recommendations = ui.diagnosticRecommendations(catalog.LESSONS, snapshot.state, journey.LESSON_DIAGNOSTIC_MAP);
  assert.deepEqual(recommendations.map((item, i) => [catalog.LESSONS[i].id, item.status]), catalog.LESSONS.map(lesson => [lesson.id, weak.includes(lesson.id) ? 'recommended' : 'mastered']));
  for (const check of lessonChecks(snapshot)) assert.equal(check.met, !weak.includes(check.code.slice('lesson:'.length)), check.code);
  const denied = expectStatus(await c.call('/courses/ai-pm/submit', 'POST', {day: 1}), 422);
  assert.deepEqual(denied.error.details.requirements.missing, snapshot.requirements.find(r => r.day === 1).missing);
  const read = await c.save({lessonIds: ['problem-to-task']});
  assert.ok(read.requirements.find(r => r.day === 1).checks.find(c => c.code === 'lesson:problem-to-task').met);
  assert.ok(!read.requirements.find(r => r.day === 2).checks.find(c => c.code === 'lesson:evidence-and-context').met);
  const skipped = await f.register('skipped-diagnostic@example.test');
  expectStatus(await skipped.call('/courses/ai-pm/diagnostic/skip', 'POST', {}));
  const skipState = await skipped.snapshot();
  assert.equal(skipState.state.diagnosticSkipped, true);
  assert.ok(!skipState.state.pretest);
  assert.deepEqual(skipState.state.lessonIds, []);
  assert.ok(lessonChecks(skipState).every(check => !check.met));
});

test('five real days preserve submissions/posttest through report failure, retry, relogin and SQLite reopen', async t => {
  const p = provider(t), f = await fixture(t), c = await f.register('five-day@example.test');
  await diagnose(c);
  const works = Object.fromEntries(docs.map(key => [key, `独立验收作品 ${key}：明确目标用户，查阅原始资料，记录判断依据、反例、限制、修订和下一步验证。`.repeat(4)]));
  const portfolio = '这是本人可编辑的教学项目陈述：问题、职责、关键选择、修改依据、验证范围与个人反思。';
  await c.save({docs: works, decisions: {scope: '优化有来源的申请入口', priority: '先核对对象与来源', release: '满足全部边界用例后再建议发布', rationale: '目前只完成教学夹具验证'}, board: [{id: 'qa-check', title: '核对五类边界任务', priority: 'P1', status: 'todo'}], agentConfig: {systemPrompt: '先检索资料，保留适用对象和未确认条件。', enabledTools: ['search_knowledge', 'read_notice', 'build_checklist']}, journey: {intent: 'improve', orientationSeen: true, portfolio}});
  const evaluationCases = [];
  for (const sample of journey.EVALUATION_CASES) {
    const baseline = await run(c, 'baseline', sample.input), candidate = await run(c, 'candidate', sample.input);
    assert.equal(baseline.status, 'succeeded');
    assert.equal(candidate.status, 'succeeded');
    assert.ok(candidate.trace.some(e => e.type === 'tool' && e.status === 'succeeded'));
    evaluationCases.push({id: sample.id, input: sample.input, expected: sample.expected, baselineRunId: baseline.id, candidateRunId: candidate.id, verdict: sample.id === 'unreadable' ? 'blocked' : sample.id === 'update' ? 'revise' : 'pass', notes: '已核查实际保存的输入及配对运行，记录需修订或需交接的阻塞条件。夹具仅核对运行、归属和提交契约。'});
  }
  const casesSaved = await c.save({evaluationCases});
  assert.deepEqual(casesSaved.state.evaluationCases.map(item => item.id), journey.EVALUATION_CASES.map(item => item.id));
  assert.deepEqual(casesSaved.state.evaluationCases.map(item => item.verdict), ['pass', 'pass', 'revise', 'pass', 'blocked']);
  // Derive role work from the actual authoritative requirements, so changed
  // catalog requirements cannot be hidden by a disconnected hand-built state.
  const roles = new Set((await c.snapshot()).requirements.flatMap(r => r.missing.filter(m => m.view === 'chat').map(m => m.field)));
  for (const role of roles) await chat(c, role);
  const submittedIds = [];
  for (let day = 1; day <= 5; day++) {
    if (day === 4) {
      const incomplete = await c.save({evaluationCases: evaluationCases.slice(0, -1)});
      assert.equal(incomplete.state.evaluationCases.length, 4);
      assert.deepEqual(incomplete.completedDays, [1, 2, 3]);
      await t.test('day four rejects exactly one missing category before accepting all five including revise/blocked', async () => {
        const result = await c.call('/courses/ai-pm/submit', 'POST', {day: 4});
        expectStatus(result, 422);
        assert.ok(result.json.error.details.missing.length > 0);
        const unchanged = await c.snapshot();
        assert.equal(unchanged.revision, incomplete.revision);
        assert.deepEqual(unchanged.completedDays, [1, 2, 3]);
      });
      const complete = await c.save({evaluationCases});
      assert.equal(complete.state.evaluationCases.length, 5);
      assert.ok(complete.state.evaluationCases.some(item => item.verdict === 'revise') && complete.state.evaluationCases.some(item => item.verdict === 'blocked'));
    }
    const before = await c.snapshot(), requirement = before.requirements.find(r => r.day === day);
    assert.equal(requirement.ready, true, JSON.stringify(requirement.missing));
    if (day === 5) p.failReport = true;
    const saved = expectStatus(await c.call('/courses/ai-pm/submit', 'POST', {day}));
    submittedIds.push(saved.submission.id);
    assert.deepEqual(saved.completedDays, Array.from({length: day}, (_, i) => i + 1));
    assert.deepEqual(saved.state.lessonIds, []);
    if (day === 4) await t.test('a stored day-four submission survives a legacy state with no V14 fields', async () => {
      // Reuse an actual submitted record. Only this isolated SQLite row is
      // converted to the historical optional-field shape; no completion rows
      // are manufactured and no production migration is performed.
      const ownerId = expectStatus(await c.call('/session')).user.id;
      const row = await f.db.prepare('SELECT state_json FROM enrollments WHERE user_id=? AND course_id=?').bind(ownerId, 'ai-pm').first();
      const legacy = JSON.parse(row.state_json);
      for (const key of ['journey', 'chatDrafts', 'evaluationCases', 'feedbackItems', 'entryPrototype']) delete legacy[key];
      try {
        await f.db.prepare('UPDATE enrollments SET state_json=? WHERE user_id=? AND course_id=?').bind(JSON.stringify(legacy), ownerId, 'ai-pm').run();
        const old = await c.snapshot();
        assert.deepEqual(old.completedDays, [1, 2, 3, 4]);
        const idempotent = expectStatus(await c.call('/courses/ai-pm/submit', 'POST', {day: 4}));
        assert.equal(idempotent.submission.id, saved.submission.id);
        assert.deepEqual(idempotent.completedDays, [1, 2, 3, 4]);
      } finally {
        await f.db.prepare('UPDATE enrollments SET state_json=? WHERE user_id=? AND course_id=?').bind(row.state_json, ownerId, 'ai-pm').run();
      }
    });
  }
  const failed = await c.snapshot();
  assert.equal(failed.reportJob.status, 'failed');
  const ui = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js')));
  assert.match(ui.reportJobMarkup(failed.reportJob), /data-action="retry-report"/);
  assert.deepEqual(failed.state.docs, works);
  assert.equal(failed.state.journey.portfolio, portfolio);
  const postAnswers = answers(catalog.POSTTEST);
  const post = expectStatus(await c.call('/courses/ai-pm/diagnostic', 'POST', {phase: 'post', answers: postAnswers}));
  assert.equal(post.result.score, 100);
  const postSnapshot = await c.snapshot();
  assert.equal(postSnapshot.reportJob.status, 'failed');
  assert.deepEqual(Object.fromEntries(postSnapshot.state.posttest.items.map(i => [i.questionId, i.answer])), postAnswers);
  const counts = async () => {
    const entries = [];
    for (const table of ['submissions', 'diagnostics']) entries.push([table, (await f.db.prepare(`SELECT count(*) AS n FROM ${table}`).first()).n]);
    return Object.fromEntries(entries);
  };
  const savedCounts = await counts();
  expectStatus(await c.call('/auth/logout', 'POST', {}));
  await f.reopen();
  const restored = f.client();
  expectStatus(await restored.call('/auth/login', 'POST', {email: 'five-day@example.test', password}));
  const reopened = await restored.snapshot();
  assert.deepEqual(reopened.completedDays, [1, 2, 3, 4, 5]);
  assert.deepEqual(reopened.submissions.map(s => s.id).sort(), submittedIds.sort());
  assert.equal(reopened.state.journey.portfolio, portfolio);
  assert.equal(reopened.state.posttest.id, post.result.id);
  p.failReport = false;
  expectStatus(await restored.call('/courses/ai-pm/report/retry', 'POST', {revision: reopened.revision}));
  const ready = await restored.snapshot();
  assert.equal(ready.reportJob.status, 'ready');
  assert.ok(ready.report && !ready.report.stale);
  assert.equal(ready.reportJob.reportId, ready.report.id);
  assert.deepEqual(await counts(), savedCounts, 'report retry must not recreate submissions or diagnostics');
  const evidence = new Set(ready.report.evidence.map(e => e.id));
  for (const dimension of ready.report.dimensions) assert.ok(dimension.evidenceIds.every(id => evidence.has(id)));
  assert.ok(p.assessments.at(-1).evidence.some(e => e.id === post.result.id));
  const noExtraCall = p.requests.length;
  const again = expectStatus(await restored.call('/courses/ai-pm/submit', 'POST', {day: 5}));
  assert.equal(again.submission.id, submittedIds.find(id => ready.submissions.find(s => s.id === id)?.day === 5));
  assert.equal(p.requests.length, noExtraCall);
  const exported = expectStatus(await restored.call('/export'));
  assert.equal(exported.courses[0].state.journey.portfolio, portfolio);
  assert.deepEqual(exported.courses[0].state.docs, works);
  assert.doesNotMatch(JSON.stringify(exported), /NON_SECRET_TEST_SENTINEL|password_hash|csrf_token/);
  await t.test('actual learning card recognizes a completed exempt user', async () => {
    const shell = await platformShell(restored, exported.user);
    const html = await shell.context.learningView();
    assert.ok(html.includes('课程已完成'), 'five real submissions and posttest must not require fabricated lessonIds');
  });
});

test('platform/workspace partial saves keep drafts isolated and reject foreign run/message references', async t => {
  provider(t);
  const f = await fixture(t), a = await f.register('draft-owner-a@example.test'), b = await f.register('draft-owner-b@example.test');
  const foreignRun = await run(b, 'baseline', journey.EVALUATION_CASES[0].input);
  const foreignMessage = await chat(b, 'developer');
  await a.save({journey: {intent: 'explore', exploration: {observation: 'A观察稿', question: 'A追问稿', proposal: 'A方案稿', reflection: 'A反思稿'}, activities: {'problem-to-task': {draft: 'A原稿', revised: 'A修订稿', merged: false}}, portfolio: 'A私有作品'}, chatDrafts: {user: 'A未发送消息', developer: 'A研发消息'}});
  const workspace = await import(pathToFileURL(join(buildRoot, 'dist/platform-workspace-state.js')));
  const base = workspace.workspaceState((await a.snapshot()).state), local = structuredClone(base);
  local.journey.sceneSeen.push(journey.PROJECT_SCENES.day1[0].id);
  local.entryPrototype = {title: '<img src=x onerror=alert(1)>', description: 'A预览', example: 'A输入', resultHint: 'A结果'};
  local.chatDrafts.developer = 'A研发消息第二稿';
  // Simulate C saving a newer portfolio while D is still editing its copy.
  const writer = uiWriter(await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js'))), a);
  await writer.write(() => ({journey: {portfolio: 'A私有作品的新版本'}}));
  const patch = await a.save(workspace.workspacePatch(base, local));
  assert.equal(patch.state.journey.exploration.question, 'A追问稿');
  assert.equal(patch.state.journey.activities['problem-to-task'].revised, 'A修订稿');
  assert.equal(patch.state.journey.portfolio, 'A私有作品的新版本');
  assert.equal(patch.state.chatDrafts.user, 'A未发送消息');
  assert.equal(patch.messages.length, 0, 'drafts cannot become role evidence');
  const before = await a.snapshot();
  expectStatus(await a.call(statePath, 'PUT', {revision: before.revision, state: {feedbackItems: [{id: 'foreign-feedback', messageId: foreignMessage.id, docKey: 'prd', disposition: 'accepted', reason: '引用另一账户', resolution: ''}]}}), 422);
  expectStatus(await a.call(statePath, 'PUT', {revision: before.revision, state: {evaluationCases: [{id: journey.EVALUATION_CASES[0].id, input: foreignRun.input, expected: '夹具', baselineRunId: foreignRun.id, candidateRunId: '', verdict: 'pending', notes: ''}]}}), 422);
  assert.equal((await a.snapshot()).revision, before.revision, 'rejected references must not partially save');
  const own = await chat(a, 'developer');
  const valid = await a.save({feedbackItems: [{id: 'own-feedback', messageId: own.id, docKey: 'prd', disposition: 'disagreed', reason: '有合理依据保留原判断', resolution: '继续核对反例'}]});
  assert.equal(valid.state.feedbackItems[0].disposition, 'disagreed');
  assert.equal(valid.state.chatDrafts.user, 'A未发送消息');
  const bExport = expectStatus(await b.call('/export'));
  assert.doesNotMatch(JSON.stringify(bExport), /A未发送消息|A研发消息|A私有作品|A追问稿/);
  const state = await b.snapshot();
  assert.ok(!state.state.chatDrafts?.user);
});

test('legacy schemaVersion=1 state without V14 keys survives real reads, partial saves and database reopen', async t => {
  for (const [name, handler] of [['source', source], ['hosting', hosted]]) await t.test(name, async t => {
    const f = await fixture(t, handler), c = await f.register(`${name}-legacy@example.test`);
    const legacy = {schemaVersion: 1, activeDay: 2, lessonIds: ['problem-to-task'], docs: {brief: '历史用户问题简报', research: '', prd: '', review: '', retro: ''}, agentConfig: {systemPrompt: '', enabledTools: ['search_knowledge', 'read_notice', 'build_checklist']}, decisions: {scope: '', priority: '', release: '', rationale: ''}, board: [], notes: '历史笔记'};
    await f.db.prepare('UPDATE enrollments SET state_json=?').bind(JSON.stringify(legacy)).run();
    const old = await c.snapshot();
    assert.equal(old.state.schemaVersion, 1);
    assert.equal(old.state.docs.brief, legacy.docs.brief);
    assert.deepEqual(old.state.lessonIds, legacy.lessonIds);
    assert.deepEqual(old.completedDays, []);
    assert.equal(old.reportJob, null);
    await c.save({journey: {portfolio: '历史用户新增作品说明'}, chatDrafts: {user: '历史用户的新草稿'}});
    await f.reopen();
    const restored = await c.snapshot();
    assert.equal(restored.state.docs.brief, legacy.docs.brief);
    assert.equal(restored.state.notes, legacy.notes);
    assert.deepEqual(restored.state.lessonIds, legacy.lessonIds);
    assert.equal(restored.state.journey.portfolio, '历史用户新增作品说明');
    assert.equal(restored.state.chatDrafts.user, '历史用户的新草稿');
    assert.equal(restored.state.schemaVersion, 1);
  });
});

test('actual platform logout clears V14 memory drafts before another account enters', async t => {
  const f = await fixture(t), a = await f.register('memory-drafts-a@example.test');
  const shell = await platformShell(a, expectStatus(await a.call('/session')).user);
  vm.runInContext("app.explorationDraft={question:'账号A私有探索'};app.explorationDirty=true;app.activityDrafts.set('problem-to-task',{draft:'账号A私有练习'});app.activitySnapshots.set('problem-to-task',{draft:'账号A私有原稿'});app.activityPreviews.set('problem-to-task',{draft:'账号A合并预览'});app.portfolioDraft='账号A未保存作品';app.portfolioDirty=true;", shell.context);
  const button = {dataset: {action: 'logout'}, disabled: false, isConnected: true, innerHTML: '退出登录', closest() { return null; }, setAttribute() {}, removeAttribute() {}};
  await shell.events.get('click')({target: {closest(selector) { return selector === '[data-action]' ? button : null; }}, preventDefault() {}});
  assert.equal(vm.runInContext('app.user', shell.context), null);
  assert.equal(vm.runInContext('app.explorationDraft', shell.context), null, 'exploration draft must not reach another account');
  assert.equal(vm.runInContext('app.activityDrafts.size + app.activitySnapshots.size + app.activityPreviews.size', shell.context), 0);
  assert.equal(vm.runInContext('app.portfolioDraft', shell.context), null, 'portfolio draft must not reach another account');
  assert.equal(vm.runInContext('app.portfolioDirty || app.explorationDirty', shell.context), false);
});

test('scene IDs actually written by platform/workspace are accepted by the real state API', async t => {
  const f = await fixture(t), c = await f.register('scene-contract@example.test');
  const ui = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js')));
  const ids = Object.values(journey.PROJECT_SCENES).flatMap(scenes => scenes.map(s => s.id));
  const saved = await uiWriter(ui, c).write(record => ({journey: {orientationSeen: true, sceneSeen: [...new Set([...(record.state.journey?.sceneSeen || []), ...ids])]}}));
  assert.deepEqual(saved.state.journey.sceneSeen, ids);
  assert.deepEqual(saved.completedDays, []);
});

test('frontend activity and portfolio input limits agree with the real state writer', async t => {
  const f = await fixture(t), c = await f.register('input-limits@example.test');
  const ui = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js')));
  const lesson = catalog.LESSONS[0], snapshot = await c.snapshot();
  const activityHtml = ui.activityMarkup(lesson);
  const portfolioHtml = ui.portfolioMarkup(snapshot);
  const activityLimit = Number(activityHtml.match(/name="draft" maxlength="(\d+)"/)?.[1]);
  const portfolioLimit = Number(portfolioHtml.match(/name="portfolio" maxlength="(\d+)"/)?.[1]);
  assert.ok(activityLimit >= 1 && portfolioLimit >= 1, 'use the actual rendered input limits');
  const writer = uiWriter(ui, c);
  await t.test('activity draft accepted at the advertised input boundary', async () => {
    const text = '观'.repeat(activityLimit);
    const saved = await writer.write(record => ui.activityPatch(record, {lessonId: lesson.id, draft: text, revised: '', expectedActivity: record.state.journey?.activities?.[lesson.id]}));
    assert.equal(saved.state.journey.activities[lesson.id].draft.length, activityLimit);
  });
  await t.test('portfolio accepted at the advertised input boundary', async () => {
    const saved = await writer.write(() => ({journey: {portfolio: '作'.repeat(portfolioLimit)}}));
    assert.equal(saved.state.journey.portfolio.length, portfolioLimit);
  });
});

test('session identity replacement clears the previous account V14 drafts', async t => {
  const f = await fixture(t), a = await f.register('identity-a@example.test'), b = await f.register('identity-b@example.test');
  const shell = await platformShell(a, expectStatus(await a.call('/session')).user);
  vm.runInContext("app.explorationDraft={question:'账号A未保存探索'};app.activityDrafts.set('problem-to-task',{draft:'账号A未保存练习'});app.portfolioDraft='账号A未保存作品';app.portfolioDirty=true;", shell.context);
  shell.context.newSession = expectStatus(await b.call('/session'));
  vm.runInContext('setSession(newSession)', shell.context);
  assert.equal(vm.runInContext('app.user.id', shell.context), shell.context.newSession.user.id);
  assert.equal(vm.runInContext('app.explorationDraft', shell.context), null);
  assert.equal(vm.runInContext('app.activityDrafts.size', shell.context), 0);
  assert.equal(vm.runInContext('app.portfolioDraft', shell.context), null);
});

test('actual API user text is escaped by platform activity/exploration/portfolio renderers', async t => {
  const f = await fixture(t), c = await f.register('html-escaping@example.test');
  const attack = '</textarea><img src=x onerror=alert(1)><script>alert(2)</script>"&';
  const saved = await c.save({journey: {portfolio: attack, exploration: {observation: attack}, activities: {'problem-to-task': {draft: attack, revised: attack, merged: false}}}, docs: {brief: attack}});
  const ui = await import(pathToFileURL(join(buildRoot, 'dist/platform-journey-ui.js')));
  const views = [ui.portfolioMarkup(saved, journey.DOCUMENT_TEMPLATES), ui.explorationMarkup(journey.EXPLORATION_TASK, saved.state.journey.exploration), ui.activityMarkup(catalog.LESSONS[0], saved.state.journey.activities['problem-to-task'])];
  for (const html of views) {
    assert.ok(!html.includes(attack));
    assert.ok(!html.includes('<script>') && !html.includes('<img src=x'));
    assert.ok(html.includes('&lt;/textarea&gt;&lt;img'));
  }
});
