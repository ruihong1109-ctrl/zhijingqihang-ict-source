# 职场前传：Codex 项目说明

本文件供共同开发本仓库的 Codex 使用。先读 `README.md`、`docs/CURRENT.md`，再读与任务有关的 v11 契约或源码。当前开发主线为 v12 `/platform.html` 综合职前教育平台；v11 保存在 Git 历史和原有源码中用于回退。详见 `docs/PLATFORM-CONTRACT.md`。

## 产品边界

- 玩家扮演校园助手的 AI 产品经理，负责新用户首次任务体验优化。开始工作前应看懂产品、用户和本次任务。
- 流程是：产品熟悉、问题分析、用户访谈、方案设计、需求评审、研发协作、AI 效果评估、产品验收、发布决策。
- 交互应像真实工作：让玩家操作、提出问题和作出取舍，结果据此变化。使用自然、明确的中文岗位表达。
- 业务数据与企业角色为教学情境。v12 Agent 和同事对话通过服务端调用真实模型，必须保留真实运行与错误记录；不得将教学资料描述为真实用户研究或线上成效。

## 开发约定

- 每项独立任务从最新 `main` 建分支，分支名用 `codex/` 前缀。未经同伴审核，不直接合并到 `main`。
- 开始前看 `git status`，保留他人的未提交内容。修改阶段 ID、状态结构或公共函数时，同步更新调用处、文档和相关测试。
- 控制任务范围。若两项工作会改同一文件，先在 PR 或任务描述中约定接口与负责人。
- 运行 `node scripts/verify.mjs --all`。影响体验流程时，从新存档实际走通受影响路径，并说明测试环境。
- PR 写清问题、改法、测试结果、截图或演示路径，以及已知限制。由另一人验收后合并。
- 密钥只放本地忽略的环境文件或托管服务端机密变量；不要提交 `.env`、浏览器进度、日志、临时截图或机器专属绝对路径。
- 新成果放在本仓库内。`design-system/review/` 和 `.tmp/` 是本地检查产物，不属于共享源码。

## 主要文件

- `dist/episode-data.js`：产品与情境数据；`dist/episode-story.js`：人物与带教文字。
- `dist/episode-overview.js`、`dist/episode-views.js`、`dist/episode.css`：产品介绍、活动界面与视觉。
- `dist/episode-engine.js`：进度、门槛、文档；`dist/episode-app.js`、`dist/episode-store.js`：交互与存储。
- `server.mjs`、`apprentice-prompts.mjs`：本地服务与可选模型上下文。

项目内 `design-reference/` 含引用的设计方法和来源；不要将个人 Codex 对话记录、账号配置或用户个人资料复制到仓库。
