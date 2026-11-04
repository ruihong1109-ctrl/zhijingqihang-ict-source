# AI资讯助手：连续实训与前端交接

日期：2026-10-14。基线 `46801eb`，工作树 `first-shift-v16-news-training`。本线交付本地实现与验证，未提交Git、未发布。平台壳、账户API、新闻Agent、调度器和训练持久化由统筹/后端负责；本文件记录前端与纯教学模块的契约。

## 运行与文件

入口 `/platform-news.html`，平台登录目标 `#/news-training`。页面先读取现有 `/api/platform/session`；未登录进入平台登录，新账户 `profile.onboardingVersion < 1` 回到 `#/onboarding?next=news-training`，完成或跳过后返回独立案例。注册、角色权限和CSRF沿用平台。

| 文件 | 职责 |
|---|---|
| `dist/platform-news.html` / `.css` | 独立实训页面、暖白深绿、响应式与键盘焦点 |
| `dist/platform-news.js` | 真实服务客户端、十步骤实训、作品保存提交、资讯与任务GUI |
| `dist/platform-news-data.js` | 教学阶段、四种方案、真实竞品资料、固定seed事件生成与指标 |
| `platform/news-training.mjs` | 严格草稿验证、步骤检查、规则反馈、真实模型角色context |
| `tests/platform-news-training.test.mjs` | 数据/隔离/替代方案/运行证据/context预算 |
| `tests/platform-news-ui.test.mjs` | 服务请求行为、错误保留、确认、编辑、提交、revision恢复 |
| `teaching-data/` | 完整模拟数据、事件CSV、指标与SHA256清单 |

`createNewsClient({request})` 可由平台壳提供已认证的API函数；`mountNewsTraining(root,{request,session})` 可供未来嵌入。独立页默认自动挂载，原生fetch只做真实网络请求，计时器仅用于请求超时中止。客户端不会用动画、浏览器计时器或本地摘要伪造执行结果。

## 连续教学与因果关系

| 天/步骤 | 学员操作与产出 | 后续反馈如何改变 |
|---|---|---|
| 1/团队入场 | 理解产品、服务人群、职责与本期约束 | 入场检查确认后继续；开场只由带教说明 |
| 1/亲自试用 | 读取真实资讯、打开原文、选一条观察、按主题提问 | 试用记录引用真实资讯ID；提交还核验服务端来源依据 |
| 2/数据与访谈 | 检查事件/指标/分母、阅读6条含反例的访谈 | 研究忽略拒绝通知者时规则反馈追问适用范围 |
| 2/竞品观察 | 沿创建/确认/管理/失败四维写观察表 | 区分本人实际观察、官方文档、尚未实测 |
| 2/比較方案 | 比较定时简报、晨间专栏、收藏、普通提醒 | 方案选择影响带教规则和真实同事context，不强迫LUI |
| 3/逐步PRD | 背景、目标/非目标、范围、流程、规则、异常、指标验收 | 用章节提示逐步追加，不覆盖草稿；模型引用本人文档 |
| 3/同事评审 | 保存后真实询问带教/研发/设计，记录接受与拒绝理由 | 当前文档、方案与服务端操作决定角色评审context |
| 4/走查复测 | 真实预览/确认/暂停/编辑/运行；记录步骤、预期、实测、优先级 | P0未通过复测阻塞正式提交；本人声明通过与服务执行分别记录 |
| 5/二期管理 | 用GUI实际创建或编辑，再讨论入口与管理效率 | 比较独立导航、资讯页任务卡、账户菜单；不预设唯一入口 |
| 5/作品修订 | 保存复盘、真实模型评审、正式提交、继续修改 | 提交回执与旧版本保留；修改后需重新取得当前作品评审 |

```mermaid
flowchart TD
  A[导师介绍服务谁、职责和约束] --> B[真实资讯试用与原文]
  B --> C[事件表、通知偏好与访谈反例]
  C --> D[竞品观察：创建/确认/管理/失败]
  D --> E{本期选哪个方案}
  E --> F[定时简报：明确同意与执行控制]
  E --> G[晨间专栏：检验主动回访]
  E --> H[收藏回看：检验七日回看]
  E --> I[普通提醒：检验阅读成本与关闭]
  F --> J[逐步PRD与真实同事评审]
  G --> J
  H --> J
  I --> J
  J --> K[可运行产品走查与P0/P1/P2]
  K --> L{发布条件与复测}
  L -->|未满足| J
  L -->|已说明依据和待验证项| M[二期GUI与管理入口比较]
  M --> N[作品评审、正式提交回执]
  N -->|继续修订| J
```

替代方案是在同一可运行资讯产品中比较的产品判断练习；页面不会宣称晨间专栏、收藏或外部提醒功能已实现。真实可操作范围是资讯阅读/问答、每日站内简报和任务管理。学员不写调度代码。

## 教学数据字典与复现

所有人、行为和访谈均为教学模拟。固定seed `16014`，14天（2026-09-14—09-27）、香港时区、120人、3537事件。数据源是 `createTeachingDataset(16014)`，UI聚合使用 `summarizeTeachingData(data)`，导出与页面使用同一份生成规则。

完整文件：

- [数据集JSON](teaching-data/dataset-seed16014.json)：用户、事件、访谈、时间窗口与seed。
- [事件CSV](teaching-data/events-seed16014.csv)：UTF8 BOM，方便表格软件打开。
- [指标JSON](teaching-data/metrics-seed16014.json)：分子、分母、比例。
- [校验清单](teaching-data/manifest.json)：规模、生成函数与SHA256。

| 字段 | 定义 |
|---|---|
| `users.id` | 模拟用户唯一ID；事件/访谈外键 |
| `users.cohort` | 固定晨读、不定时阅读、晚间阅读 |
| `users.notificationPreference` | `yes`明确愿意、`conditional`条件同意、`no`不愿通知 |
| `events.id/userId` | 事件唯一ID、用户ID |
| `events.at` | ISO UTC时间，显示按Asia/Hong_Kong转换 |
| `events.localHour` | 该事件的香港本地小时 |
| `events.type=visit` | 一次访问，访问时段指标的分母 |
| `search/brief_request` | 手动检索、手动整理请求；附`query` |
| `item_open` | 打开模拟资讯；附`itemId` |
| `missed_item` | 找回上次消息困难；附`reason` |
| `interviews.id/userId/preference/quote/signal` | 脱离真实个人信息的教学访谈、偏好和信号 |

| 指标 | 分子 / 分母 | 值与解释 |
|---|---|---|
| 7—9点访问占比 | 本地小时7≤h<9的visit / 全部visit | 505/1148，44.0%；阅读时段线索 |
| 重复手动整理用户 | 两周brief_request≥3次的唯一用户 / 120人 | 46/120，38.3%；重复操作线索 |
| 漏看/找回困难用户 | 至少1次missed_item的唯一用户 / 120人 | 106/120，88.3%；与收藏替代方案相关 |
| 明确愿意定时整理 | preference=yes / 120人 | 40/120，33.3% |
| 条件同意 | preference=conditional / 120人 | 44/120，36.7% |
| 不愿通知 | preference=no / 120人 | 36/120，30.0% |

上午访问以事件为分母，通知意愿以用户为分母。I03/I06为拒绝通知反例；I02为条件同意；I01有重复检索与明确需求；I04要求来源及资讯不足如实展示；I05提示时区确认。晨读集中不能独立推出默认通知或唯一正确方案。

复现：使用Node24导入 `dist/platform-news-data.js`，调用上述函数。前端研究步骤提供完整事件CSV和数据JSON下载，学员可以检查所有事件而不只看聚合卡片。

## 状态、证据与真实模型

`caseId='ai-news-assistant'`，`version=1`。旧校园助手课程、文档、Agent与作品均不迁移、不改名、不混入本案例。

草稿字段：`stage`、`introAcknowledged`、`trial:{itemId,observation}`、`choice`、`docs:{research,competition,decision,prd,review,acceptance,iteration,retro}`、`tests:[{id,input,expected,actual,priority,status}]`。文档最长30000字；最多40条走查。草稿验证拒绝未知字段、其他caseId、重复走查ID、伪造`roleMessages/runs/submittedAt`与手写运行ID。

训练API的顶层读取字段为 `state,revision,roleMessages,runtimeEvidence,requirements,feedback,submissions`。角色对话、运行日志和提交回执归服务端控制，不写入学员可编辑草稿。`revision`用乐观锁；409时保留输入，可导出冲突前作品再读取新版本。读取失败不会清空草稿或标成已恢复。401保留作品并提供平台登录链接。

步骤检查用于判断资料是否已填写，是明确标注的规则检查；最低字数不会证明需求合理。`evaluateNewsWork`结合选择、文档、P0状态及真实操作，给出差异反馈。`execution.manual`与`execution.scheduled`只计服务端`status=succeeded`的运行；学员在走查里写“通过”不会生成运行证据。

`buildNewsReviewContext({state,role,message,runtimeEvidence})`返回 `{system,user}`，由训练后端调用真实模型：

- 带教：服务人群、问题证据、替代方案和关键假设。
- 研发：一期范围、时区/确认/重复/暂停/删除/失败/不足/错过执行；不让学员写代码。
- 设计：入口可发现性、确认信息、用户控制和二期GUI；尊重合理替代方案。

三种角色context均要求先引用一项依据、再提出一个具体风险和可执行修改；明确教学模拟与真实操作的来源差别，不编造已修复或上线成效。模型输入包含预算内的文档与运行节选，标注截取，完整资料仍在存档。纯context测试<48KB；后端另外按UTF8预算裁剪历史对话。

模型缺失、超时、限额、内容不完整或源引用失败都显示错误，保留问题与文档，不回填固定“评审通过”。成功评审显示真实运行ID；规则反馈、模型评审和正式提交回执在作品页分别标记。

## 前后端实际接线

`request(path,{method,body})`的path均相对 `/api/platform`：

| 操作 | 请求与关键返回 |
|---|---|
| 会话 | GET `/session` → user、csrfToken |
| 训练读取/保存 | GET `/news/training-state`；PUT `{state,revision}` → 新snapshot |
| 同事评审 | POST `/news/training-review` `{role,message,revision}` → reply、run、roleMessages |
| 正式提交 | POST `/news/training-submit` `{revision}` → snapshot.submissions；客户端核验当前revision回执 |
| 来源与调度说明 | GET `/news/sources` → sources、scheduler.expectedDelay/configured |
| 资讯 | GET `/news/items?topic=…&windowHours=…` → items、trace、window |
| 资讯整理 | POST `/news/ask` `{message,topic,windowHours}` → brief |
| 任务预览 | POST `/news/previews` `{message}`或`{config,taskId?}` → preview或clarification |
| 确认 | POST `/news/tasks/confirm` `{previewId,confirmationToken}` → task、duplicate |
| 查看/记录 | GET `/news/tasks`；GET `/news/tasks/:id` → task、runs |
| 暂停/恢复 | PATCH `/news/tasks/:id` `{action,revision}` |
| 删除 | DELETE `/news/tasks/:id` `{revision}`；页面二次点击确认 |
| 立即试运行 | POST `/news/tasks/:id/run` `{}` → brief、run；失败可返回error.run |
| 站内结果 | GET `/news/briefs` → briefs |

config目前是香港时区的每日站内简报：topic、time、timezone、frequency、windowHours、sourceIds、destination、missedPolicy。GUI仅显示实际支持的香港时区。当前两来源覆盖AI论文与开源技术动态，页面不宣称全面AI产品新闻覆盖。

自然语言表达明确后调用真实模型理解配置；时间含糊时先追问，无任务创建。GUI的确定字段由服务端校验。两种方式都要展示时间/时区/主题/窗口/去向/来源/错过策略，确认前不生效。GUI编辑也先生成预览，不静默改变旧配置。暂停、恢复、删除携带本页展示revision，拒绝旧页覆盖新编辑。

实际执行与“立即试运行”分开。页面显示服务端调度说明：未配置时不承诺自动运行；托管小时扫描可能延迟，具体以`scheduler.expectedDelay`和真实日志为准。标称任务时间不是分钟准点执行保证。本站没有浏览器教学时钟推进，未购买/发送邮件或短信。

## 本线验证记录

技能：test-driven-development、verification-before-completion、humanizer-zh；Browser用于独立本地页面检查。新关键行为先看到失败，再实现与复测。

- 最新命令：`node --test tests/platform-news-training.test.mjs tests/platform-news-ui.test.mjs tests/platform-v16-news-integration.test.mjs tests/platform-v16-news-entry.test.mjs`，28/28通过。其中本线纯教学/客户端21项，统筹接线/历史预算/调度/提交7项。
- `node --check dist/platform-news.js`及`platform/news-training.mjs`退出0。
- 本线曾运行 `node scripts/verify.mjs --all`：114/115 command groups，唯一失败为统筹新增ticker等待时机测试。统筹修复后，本线重跑该集成测试通过；全量最终验收由统筹另跑。没有将那次全量失败写成通过。
- Browser使用独立 `localhost:4352`、独立SQLite `.tmp/news-ui-only.sqlite`。与统筹 `127.0.0.1:4348` 使用不同cookie主机，避免共享账号写入。
- 新本地测试账户登录 → 平台首次导览 → 跳过 → 回独立实训，成功。
- 真实RSS读取返回Hugging Face原文链接与发布时间。独立环境未配置模型，明确表达LUI/立即运行如实返回MODEL_NOT_CONFIGURED，没有成功简报；失败run实际写入服务端并可查看。
- GUI选择主题/09:00/香港时区 → 预览未生效 → 确认返回真实task → 含糊“每天八点”追问 → 携带revision暂停，状态已暂停。
- 研究文字实际保存后刷新，原文一致；模型失败后LUI输入原样保留。键盘从输入框Tab可达“理解并预览”。
- 390及320宽度的 `document.documentElement.scrollWidth===innerWidth`；桌面1280与手机390已截图并视觉检查。
- 该独立测试页console error日志为空；HTTP业务错误在界面明确显示。未将本地无模型环境算作模型内容质量验收，统筹的真实模型完整路径需另记证据。

本线截图保存在忽略的 `.tmp/news-ui/desktop.png` 与 `mobile-research.png`；手机截图用该tab独有的设备尺寸配置，未改其他聊天的页面。其他接口单元/模型/源检索/托管调度验收由后端及统筹报告。

已清理本线自建Browser tab、tab尺寸配置及4352进程。保留本线忽略的截图与隔离测试库用于复核，不删除他人资料。本线前端在2026-10-14冻结，后续只通过统筹整合，不自行发布。
