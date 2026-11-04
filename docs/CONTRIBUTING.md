# 两人协作办法

## 第一次接入

仓库所有者创建 GitHub **私有**仓库并邀请另一位开发者。双方在各自电脑上克隆同一仓库，用 Codex 打开克隆后的 `first-shift` 目录，先阅读 `README.md`、`AGENTS.md` 和 `docs/CURRENT.md`。运行 `node server.mjs`，访问 `/apprentice.html?new=1`，再运行 `node scripts/verify.mjs --all`。

GitHub 用户名、Git 身份和模型密钥由每个人在自己电脑上配置；不要写进仓库。代码上传、PR 合并与演示网站发布是不同操作。

## 日常流程

1. 把需求写成一个清楚的小任务：用户碰到什么问题、希望看到什么行为、怎样验收。标注预计会修改的文件。
2. 从最新 `main` 建任务分支，例如 `codex/clear-product-intro`。两个人并行时，各用自己的分支；同一文件由一人主改。
3. 用 Codex 开发。涉及流程状态或数据结构时，先约定阶段 ID、输入输出和存档兼容方式。
4. 本地运行自动检查。界面或流程任务还要从新存档实际体验受影响章节。
5. 推送分支并创建 Pull Request（PR）。PR 写明改动、测试、截图或体验路径，以及未解决的问题。
6. 另一人检查 PR 的代码和真实体验；修改到满意后合并。合并者检查 `main`，再决定是否发布演示站点。

Codex Worktree 可供**同一台电脑**同时处理多个分支。Worktree 不会把代码自动传给另一位开发者；跨电脑共享仍需推送到 GitHub。

## 建议的首批分工

| 任务 | 主改区域 | 验收重点 |
| --- | --- | --- |
| 产品交代与角色台词 | `episode-overview.js`、`episode-story.js` | 首次进入能说清产品、用户、任务 |
| 阶段页面与视觉 | `episode-views.js`、`episode.css` | 当前行动明显，手机可操作 |
| 状态、文档及因果反馈 | `episode-engine.js`、`episode-app.js` | 玩家选择真实影响后续内容 |
| 模型接入 | `server.mjs`、`apprentice-prompts.mjs` | 密钥不进前端，失败有可理解的反馈 |

两项工作如同时修改 `episode-app.js` 或阶段数据，先在任务讨论里确定负责人和接口，再分别编码。

## 给同事 Codex 的开工提示

> 请先阅读 README.md、AGENTS.md、docs/CURRENT.md 和相关 v11 实现约定；检查 git status，保留已有改动。从最新 main 创建 codex/ 开头的任务分支。本次任务是【具体问题】，验收标准是【可观察的行为】。完成后运行相关自动检查并实际体验受影响流程；报告修改、测试、限制，创建 PR 等另一位开发者审核。
