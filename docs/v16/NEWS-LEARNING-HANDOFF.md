# 资讯案例：我的学习与 JSON 导出交接

2026-10-14。本交付是在主仓库中的四个独立文件，未提交。服务端路由、学员页接线、迁移和发布由主统筹完成。

## 文件与导出

| 文件 | 导出 / 用途 |
| --- | --- |
| `platform/news-learning.mjs` | `async readNewsLearning({db, userId, includeHistory = false})` |
| `dist/platform-news-learning.js` | `renderNewsLearning(summary, {view = 'overview', labels = {}} = {})` |
| `tests/platform-v16-news-learning.test.mjs` | Node 24 + `node:sqlite` 内存数据库行为测试 |
| `docs/v16/NEWS-LEARNING-HANDOFF.md` | 返回结构、接线示例、验证结果 |

读取函数接收与 D1 相同的 `prepare(sql).bind(...).first()/all()` 接口，兼容现有本地数据库适配器。它不导入案例的剧情、训练 handler 或数据模块；前端渲染也没有外部依赖。因此案例源码尚未合入时，这两个模块仍可独立导入和测试。

对照了案例工作树的 `platform/news-training.sql`、`platform/news-schema.sql`、`platform/news-training.mjs`、`dist/platform-news-data.js`，并读取训练 API 的提交快照结构。测试中的三个训练表与真实 DDL 的列一致。小型阶段、文档标签只作显示 fallback，没有复制剧情、教学数据或评估算法。整合后的 UI 可通过 `labels` 覆盖标签。

## 读取边界

- `userId` 必须由服务器已认证的账户提供，不能信任查询参数或请求体中的所有者。原字符串直接绑定，不裁剪、不模糊匹配；每条 SQL 都是 `SELECT ... WHERE user_id = ?`，当前版本查询额外绑定 `saved_revision = ?`。
- 没有 `news_training` 行时返回 `null`，立即停止。不会新建训练、报名、评审或作品，不调用模型，不读取资讯调度表或旧课程表。
- 正常摘要执行三次读取：草稿、按时间最近的一次提交、当前 revision 的提交是否存在。`includeHistory: true` 再执行两次读取，取本人全部作品快照与同事评审历史，并增加当前草稿 `state`。
- 作品历史不沿用案例 UI 的 20 版展示窗口，不递归展开快照内的旧作品、旧评审和运行依据；导出的每版仅保留独立学员状态、文档及该次规则反馈。
- `completed` 严格表示本次读到的草稿 revision 有实际提交行。选择末阶段、填文档、同事回复、`readyForPortfolio` 均不会改变它；展示用语是“当前版本已提交”。
- `latestSubmission` 按 `created_at DESC, id DESC` 选择。即使旧版本带有更晚时间，也单独查询当前版本提交来判断 `completed`。每个作品和评审的 `stale` 都比较其 `saved_revision` 与本次草稿 revision。
- 反馈只读取已提交的 `feedback_json`，不重新运行评估，不生成分数、完成百分比或教学提升结论。反馈固定标为“作品反馈（规则核验）”；案例固定标明教学模拟；同事评审作为 AI 对话历史显示。
- 用明确的字段投影保留学员正文、规则检查和评审文本，不透传整份 `snapshot_json`、`model_json`、`trace_json`、`error_json` 或未知字段。密码、会话、预览 token、模型密钥等字段不会因快照展开而进入 JSON。学员自行写入正文的文本仍完整保留。
- 非法账户参数抛出 `TypeError`；损坏的 JSON、案例 ID 或 revision 抛出 `code = INVALID_NEWS_LEARNING_RECORD`。数据库读取失败、缺表继续抛出，由既有 API 错误处理负责呈现；缺迁移不能当作空账户。读取不执行迁移。

这些是普通只读查询，不提供跨查询数据库事务快照。返回的所有版本比较以最初读到的草稿 revision 为准；主壳层在保存草稿或提交成功后重新读取，更新显示。

## JSON 返回结构

有存档时的摘要：

```js
{
  caseId: 'ai-news-assistant',
  title: 'AI资讯助手 · 定时简报',
  teachingSimulation: true,
  stage: {id: 'prd', label: '逐步写 PRD'},
  revision: 3,
  updatedAt: '2026-10-14T02:00:00Z',
  completed: false,
  documents: [
    {id: 'prd', title: '需求文档 PRD', content: '原样保存的非空正文'}
  ],
  latestSubmission: {
    id: '作品 ID', revision: 2, createdAt: '提交时的 UTC 时间', stale: true,
    feedback: {
      kind: 'rule-check', label: '作品反馈（规则核验）', teachingSimulation: true,
      feedback: ['该提交实际保存的反馈'],
      requirements: [{stage: 'prd', checks: [{label: '要求', met: true}], missing: [], ready: true}],
      blockingTests: []
      // 原记录中存在时才返回 choice、readyForPortfolio、operationCount、execution。
    }
  }
}
```

没有提交时 `latestSubmission: null`。`documents` 只列出实际保存且 `trim()` 后非空的八类文档，返回正文保持原有空格和换行。阶段标签只表示所选阶段。

`includeHistory: true` 在同一摘要上增加：

```js
{
  state: {
    caseId, version, stage, introAcknowledged,
    trial: {itemId, observation}, choice, docs,
    tests: [{id, input, expected, actual, priority, status}]
  },
  history: {
    submissions: [
      {id, revision, createdAt, stale, feedback, state, documents}
    ], // 作品版本倒序；state 来自各自的 snapshot.state，不替换成当前草稿。
    reviews: [
      {id, role, message, reply, revision, status, createdAt, stale}
    ] // 创建时间、ID 倒序；保留 running / succeeded / failed。
  }
}
```

`state` 中仅返回存档实际存在的允许字段；没有值时不会创建新的训练状态。正常摘要不含 `state` 或 `history`。可以直接 `JSON.stringify(summary)` 加入现有导出结构，模块不生成下载动作。

## 主统筹接线示例

服务端在现有认证之后，分别为 `/learning` 和 `/export` 增加一个独立字段；保持既有课程返回结构：

```js
import {readNewsLearning} from './news-learning.mjs';

const newsLearning = await readNewsLearning({
  db: env.DB, userId: actor.id, includeHistory: path === '/export'
});
return json({...existingPayload, newsLearning});
```

API 当前由认证结果生成 `actor`，不要把客户端的 `userId` 传入此函数。表结构须由统筹的迁移流程先安装。上面是接线示例，本交付没有修改 `platform/api.mjs`。

学员页用同一个字段组合片段：

```js
import {renderNewsLearning} from './platform-news-learning.js';

const extraHTML = renderNewsLearning(learning.newsLearning, {view: 'overview'});
container.innerHTML = existingHTML + extraHTML;
```

`view` 支持 `overview / documents / reports / history`。只有需要历史显示或导出时才请求 `includeHistory: true`；未读取历史的片段会如实显示“本次未读取作品与同事评审历史”。主壳层可将已有 tab 映射到这里的 `view`，未知 view 返回空字符串。`null`、`undefined` 在所有视图返回空字符串，适合与现有学员页组合。

当案例教学模块已进入主仓库时，调用方可把实际标签传入：

```js
const labels = {
  stages: Object.fromEntries(NEWS_STAGES.map(({id, title}) => [id, title])),
  documents: NEWS_DOCS,
  roles: {mentor: '带教导师', developer: '研发同事', designer: '设计同事'}
};
const extraHTML = renderNewsLearning(learning.newsLearning, {view: 'documents', labels});
```

此示例中的 `NEWS_STAGES/NEWS_DOCS` 由调用方已有案例模块提供，不要求新渲染模块静态导入它们。

渲染没有事件监听、DOM 查询、网络、存储、下载或对象修改。所有动态文本和传入标签统一转义 `& < > " '`；文档按纯文本显示。唯一链接固定为 `#/news-training`，不会读取存档中的 `url/href`，也不会把文档正文或 Markdown URL 转成链接。`#/news-training` 的合法导航映射仍由统筹接线。

## 验证与待接线事项

本地 Node 24.19.0：

```sh
node --test tests/platform-v16-news-learning.test.mjs
```

结果：**14/14 通过，0 失败，0 跳过**。覆盖 A/B 与近似 ID 隔离、所有查询精确所有者谓词、空账户不写入、阶段选择不计完成、真实当前提交、实际草稿修订后过期、乱序提交时间、旧版本原文、超过 20 版的完整历史、导出敏感字段排除、损坏记录、四种视图空记录、XSS 转义、固定链接和标签注入。

所有数据库行为使用 `node:sqlite` 的 `:memory:`，读取期间开启 `PRAGMA query_only = ON`。SQL 在真实 SQLite 上执行，没有用伪造行替代查询。

另在内存库执行了案例工作树的原始 `news-training.sql` 和 `news-schema.sql`，用实际 `createNewsTrainingState/evaluateNewsWork` 的数据完成兼容检查：正文与规则反馈吻合，只有插入真实提交行后才完成。**该检查通过。**

对主仓库 `dist / platform / tests` 及根目录 `.mjs` 逐个执行了 `node --check`：**112/112 通过**，未生成检查报告文件。验证计数对应本次检查时的仓库状态。

仓库的 `node scripts/verify.mjs --all` 会写 `.tmp/verification/all.json`，部分旧测试还会写磁盘夹具。为遵守本轮四文件写集，本轮没有执行这个会写额外文件的全量入口。**主统筹在案例合入、迁移与接线后运行全量回归，并验收实际学员页及导出响应。**

需要主统筹接线的具体范围：`platform/api.mjs` 的 `/learning`、`/export` 返回字段；`dist/platform.js` 的学员页组合、标签及历史读取；合法 `#/news-training` 路由与已有案例入口；托管文件同步及迁移。这里的学习数据读取与渲染已独立验证，真实 HTTP 接口、浏览器组合、线上数据和发布尚待统筹验收。
