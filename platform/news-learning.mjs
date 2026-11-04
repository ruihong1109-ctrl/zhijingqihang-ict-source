// Independent read model: no training-state handler, enrollment, model call or story import.
const CASE_ID = 'ai-news-assistant';
const STAGES = {
  intro: '团队入场', trial: '亲自试用', research: '数据与访谈', competition: '竞品观察',
  decision: '比较方案', prd: '逐步写 PRD', review: '同事评审', acceptance: '走查与复测',
  iteration: '二期管理设计', portfolio: '作品与修订',
};
const DOCS = {
  research: '问题与证据', competition: '竞品观察表', decision: '方案取舍', prd: '需求文档 PRD',
  review: '评审与修订', acceptance: '走查与发布条件', iteration: '二期管理方案', retro: '作品复盘',
};
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const strings = value => Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
const text = value => typeof value === 'string' ? value : '';
const label = (labels, key) => Object.hasOwn(labels, key) ? labels[key] : key;
function invalid() {
  const error = new Error('资讯学习记录格式无效，请核对案例存档。');
  error.code = 'INVALID_NEWS_LEARNING_RECORD';
  throw error;
}
function objectJSON(value) {
  let parsed;
  try { parsed = JSON.parse(value); } catch { invalid(); }
  if (!plain(parsed)) invalid();
  return parsed;
}
function revision(value) {
  if (!Number.isSafeInteger(value) || value < 0) invalid();
  return value;
}
function documents(state) {
  return Object.keys(DOCS).filter(id => typeof state.docs?.[id] === 'string' && state.docs[id].trim())
    .map(id => ({ id, title: DOCS[id], content: state.docs[id] }));
}

// Project only learner-owned fields, never spread a persisted snapshot or model payload.
function learnerState(state) {
  if (!plain(state) || (state.caseId !== undefined && state.caseId !== CASE_ID)) invalid();
  const result = { caseId: CASE_ID, docs: {} };
  for (const key of ['stage', 'choice']) if (typeof state[key] === 'string') result[key] = state[key];
  if (Number.isSafeInteger(state.version)) result.version = state.version;
  if (typeof state.introAcknowledged === 'boolean') result.introAcknowledged = state.introAcknowledged;
  if (plain(state.trial)) result.trial = { itemId: text(state.trial.itemId), observation: text(state.trial.observation) };
  for (const id of Object.keys(DOCS)) if (typeof state.docs?.[id] === 'string') result.docs[id] = state.docs[id];
  if (Array.isArray(state.tests)) result.tests = state.tests.filter(plain).map(test => Object.fromEntries(
    ['id', 'input', 'expected', 'actual', 'priority', 'status'].filter(key => typeof test[key] === 'string')
      .map(key => [key, test[key]]),
  ));
  return result;
}
function ruleFeedback(value) {
  const result = {
    kind: 'rule-check', label: '作品反馈（规则核验）', teachingSimulation: true,
    feedback: strings(value.feedback),
    requirements: Array.isArray(value.requirements) ? value.requirements.filter(plain).map(item => ({
      stage: text(item.stage),
      checks: Array.isArray(item.checks) ? item.checks.filter(plain).map(check => ({
        label: text(check.label), met: typeof check.met === 'boolean' ? check.met : null,
      })) : [],
      missing: strings(item.missing), ready: typeof item.ready === 'boolean' ? item.ready : null,
    })) : [],
    blockingTests: strings(value.blockingTests),
  };
  if (typeof value.choice === 'string') result.choice = value.choice;
  if (typeof value.readyForPortfolio === 'boolean') result.readyForPortfolio = value.readyForPortfolio;
  if (Number.isSafeInteger(value.operationCount) && value.operationCount >= 0) result.operationCount = value.operationCount;
  if (plain(value.execution)) result.execution = Object.fromEntries(['manual', 'scheduled', 'failed']
    .filter(key => Number.isSafeInteger(value.execution[key]) && value.execution[key] >= 0)
    .map(key => [key, value.execution[key]]));
  return result;
}
function submission(row, currentRevision, includeSnapshot = false) {
  const savedRevision = revision(row.saved_revision);
  const result = {
    id: text(row.id), revision: savedRevision, createdAt: text(row.created_at),
    stale: savedRevision !== currentRevision, feedback: ruleFeedback(objectJSON(row.feedback_json)),
  };
  if (includeSnapshot) {
    const snapshot = objectJSON(row.snapshot_json);
    result.state = learnerState(snapshot.state);
    result.documents = documents(result.state);
  }
  return result;
}
function review(row, currentRevision) {
  const savedRevision = revision(row.saved_revision);
  return {
    id: text(row.id), role: text(row.role), message: text(row.message), reply: text(row.reply),
    revision: savedRevision, status: text(row.status), createdAt: text(row.created_at),
    stale: savedRevision !== currentRevision,
  };
}

/**
 * Read an authenticated owner's existing news archive through a D1-compatible binding.
 * Returns null without further queries when no archive exists. Errors propagate to the caller.
 * History preserves all submitted versions; secrets/model traces are intentionally not exported.
 */
export async function readNewsLearning({ db, userId, includeHistory = false }) {
  if (typeof userId !== 'string' || !userId.trim()) throw new TypeError('userId 必须来自已认证账户。');
  if (!db || typeof db.prepare !== 'function') throw new TypeError('需要可读取的数据库绑定。');
  if (typeof includeHistory !== 'boolean') throw new TypeError('includeHistory 必须为布尔值。');
  const row = await db.prepare(`SELECT case_id, state_json, revision, updated_at
    FROM news_training WHERE user_id = ?`).bind(userId).first();
  if (!row) return null;
  if (row.case_id !== CASE_ID) invalid();
  const currentRevision = revision(row.revision);
  const state = learnerState(objectJSON(row.state_json));
  const latest = await db.prepare(`SELECT id, saved_revision, feedback_json, created_at
    FROM news_training_submissions WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1`)
    .bind(userId).first();
  const current = await db.prepare(`SELECT id FROM news_training_submissions
    WHERE user_id = ? AND saved_revision = ? LIMIT 1`).bind(userId, currentRevision).first();
  const stageId = text(state.stage);
  const result = {
    caseId: CASE_ID, title: 'AI资讯助手 · 定时简报', teachingSimulation: true,
    stage: { id: stageId, label: stageId ? label(STAGES, stageId) : '尚未选择阶段' },
    revision: currentRevision, updatedAt: text(row.updated_at), completed: !!current,
    documents: documents(state), latestSubmission: latest ? submission(latest, currentRevision) : null,
  };
  if (includeHistory) {
    result.state = state;
    const works = await db.prepare(`SELECT id, saved_revision, snapshot_json, feedback_json, created_at
      FROM news_training_submissions WHERE user_id = ? ORDER BY saved_revision DESC, created_at DESC, id DESC`)
      .bind(userId).all();
    const reviews = await db.prepare(`SELECT id, role, message, reply, saved_revision, status, created_at
      FROM news_training_reviews WHERE user_id = ? ORDER BY created_at DESC, id DESC`).bind(userId).all();
    result.history = {
      submissions: works.results.map(work => submission(work, currentRevision, true)),
      reviews: reviews.results.map(item => review(item, currentRevision)),
    };
  }
  return result;
}
