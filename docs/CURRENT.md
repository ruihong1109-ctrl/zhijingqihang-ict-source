# 当前产品与代码状态

更新：2026-10-14。当前开发分支为 `codex/platform-v16-integration`，公开版本v16（Sites第16版，后台调度已启用，已验证自然执行）。产品介绍、登录引导与学习首页分离，沿用v14课程、角色和作品能力。方案见 `v15/ENTRY-CONTRACT.md`，验收见 `v15/ACCEPTANCE.md`，当前部署回执见 `v16/PUBLIC-RELEASE.md`。旧简历地址继续跳转同一主站。

## v16 本地整合

资讯助手定时简报案例、官网痛点展示、学习中心文档/评审/作品接线已完成本地验收。最新126/126组检查及Sites构建r12通过。新用户完整流程、真实模型、自然到点执行和刷新恢复见 `v16/MAIN-ACCEPTANCE.md`。v16已首次发布，回执见 `v16/PUBLIC-RELEASE.md`；公开注册至作品提交、学习中心恢复已验收，见 `v16/PUBLIC-ACCEPTANCE.md`；云端调度自然触发已于19:00验收。

## 当前用户路径

职业探索：岗位介绍 → 观察任务 → 自由追问 → 小提案 → 兴趣反思 → 自选深入训练。技能提升：可选基础诊断 → 薄弱知识练习或免读 → 产品与团队入场 → 五天连续项目 → 后测、评价、作品与学习中心。访客先看公开产品介绍；进入应用须登录，首次三步引导可跳过和重看。引导状态、模型运行与学习成果保存于本人账户。历史访客草稿与考试路由保留兼容。

六类职业、18个岗位具有介绍与统一课程结构。AI产品经理为首门开放课程，其余课程如实标明规划状态。校园助手项目围绕首次任务完成率，学生查看漏斗、访谈用户、写需求、配置并运行有工具的Agent、开展评审、完成交接复盘。

## 代码索引

| 范围 | 文件 |
| --- | --- |
| 入口路由、首次引导与学习首页 | `dist/platform-entry.js`、`platform-welcome.js`、`platform-welcome.css` |
| 平台入口与页面 | `dist/platform.html`、`platform.js`、`platform.css` |
| 岗位、课程、任务、评分规则 | `dist/platform-catalog.js`、`platform-journey.js` |
| 双路径与场景展示 | `dist/platform-journey-ui.js` |
| 运行配对、草稿合并 | `dist/platform-workspace-state.js` |
| 扩展状态、报告作业与作品证据 | `platform/v14-state.mjs`、`portfolio-evidence.mjs`、`v14-backend.sql` |
| 实训工作台 | `dist/platform-workspace.js`、`platform-workspace.css` |
| 账户、权限、进度、文档与提交 | `platform/api.mjs`、`storage.mjs`、`schema.sql` |
| 多方式身份与登录 | `platform/auth-v13.mjs`、`auth-v13.sql` |
| 招聘笔试、错题、申诉与内容审核 | `platform/exams.mjs`、`exams.sql`、`question-seeds.mjs`、`dist/platform-exams.js` |
| 开放回答迁移练习 | `platform/transfer.mjs`，保存于本人课程状态 |
| 模型、角色与实际工具 | `platform/agent.mjs`、`tools.mjs` |
| 本地Node24与SQLite | `server-platform.mjs`、`platform/local-db.mjs` |
| 新版托管容器 | `hosting/`，Vinext、Sites身份、D1 |
| 构建同步 | `scripts/prepare-platform-hosting.mjs` |
| 旧地址跳转准备 | `scripts/prepare-legacy-redirect.mjs` |
| 核验 | `tests/platform-api.test.mjs`、`tests/platform-agent.test.mjs`、`scripts/verify.mjs` |

## 数据与部署

本地账户及数据库不自动迁移到公网。v13允许公开版使用邮箱密码或Sites身份，D1保存学习数据；模型密钥只在服务端配置。两条公开入口使用同一新版主站，旧简历地址跳转，避免两套账户、学习记录和作品发生分歧。短信与邮件发送按用户要求暂缓。正式题库仅在真实教研双审后发布；原创种子默认为草稿。

旧版v11回退依据为GitHub主线提交 `7ee0388`，旧站ID仍保留于根`.openai/hosting.json`。新Site ID只写入`hosting/.openai/hosting.json`。未经过同伴审核不合并main。

## 上一版v12验证范围

86/86组回归通过，包括79项Agent测试、20项API测试。本地真实模型及浏览器五天完整路径通过；线上真实模型、检索/通知/清单工具、角色上下文、第1天交付及刷新恢复通过。教师权限、报告复核与课程修订归档提供基础能力；课程修订发布到学生端、班级管理的完整可视化界面仍需后续开发。

---

## v11历史状态（保留作为回退说明）

# 当前产品与代码状态

更新：2026-10-09。入口为 `dist/apprentice.html`，当前主线版本 v11。

## 玩家实际在做什么

玩家是「校园助手」团队的新任 AI 产品经理。校园助手已有文字整理能力，但新用户打开首页时只看见聊天框，难以理解可以完成哪些任务。玩家先试用现有产品，再依据案例数据和访谈找到问题，设计入口方案，经过评审、研发协作、AI 效果评估与验收，最后提出发布建议。

九个阶段依次为：产品熟悉、问题分析、用户访谈、方案设计、需求评审、研发协作、AI 效果评估、产品验收、发布决策。当前情境由本地规则驱动，用户的部分操作会影响后续原型与决策；模型接口保留在本地服务中，尚未完成公开版在线接入。

## 代码索引

| 范围 | 文件 |
| --- | --- |
| 入口、流程编排 | `dist/apprentice.html`、`dist/episode-app.js` |
| 产品说明及试用 | `dist/episode-overview.js` |
| 产品、用户、阶段数据 | `dist/episode-data.js` |
| 人物对话、带教 | `dist/episode-story.js` |
| 活动界面与样式 | `dist/episode-views.js`、`dist/episode.css` |
| 状态、门槛、文档 | `dist/episode-engine.js`、`dist/episode-store.js` |
| 服务与模型适配 | `server.mjs`、`apprentice-prompts.mjs` |
| 自动检查 | `scripts/verify.mjs`、`test-episode-v11.mjs` 和其他 `test-*.mjs` |

v10 在 `dist/apprentice-v10.html`，v09 在 `dist/apprentice-v09.html`；保留原有依赖与存档。`PRODUCT.md` 后半部分记录历史方案，不代表当前主线。

## 当前待办

1. 由两位开发者实际体验 v11，记录首次使用时不清楚的环节，再按独立任务改进剧情、界面和因果反馈。
2. 在服务端接入真实模型，验证角色上下文、回复质量和失败退回；部署时另行配置服务端密钥。
3. 每次改动完成后检查电脑与窄屏的受影响流程。发布前单独核对线上版本和访问权限。

历史本机验收见 `交付说明_v11.md`。该验收基于规则版；共享仓库内的自动检查可以在新克隆目录重新运行。

## 2026-10-22 UI布局润色（本地未发布）
参考用户答辩PPT的模块和学习档案布局，保留原深绿暖白配色。新侧栏档案、学习首页四入口与官网留白已完成本地检查，126/126组回归通过。见 `ui-polish-20261022/REVIEW.md`。线上仍为之前发布版本。

2026-10-22 本地4326资讯接口502及调度未配置问题已修复并真实到点运行通过，证据见docs/ui-polish-20261022/REVIEW.md及.tmp/ui-polish-20261022/news-runtime-acceptance.json。重启使用Node --use-env-proxy --env-file=.tmp/ui-polish-20261022/model.env，保留同一qa.sqlite。现有Netlify为最终交付入口，新增大陆无代理可用的验收要求；当前仅本机直连首页和状态接口已核验，未发布本地改动。
