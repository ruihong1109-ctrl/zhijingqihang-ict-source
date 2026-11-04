# AI 资讯助手与定时任务：研究记录

核验日期：2026-10-14，Asia/Hong_Kong。范围按 v16 任务书第 4 节与总方案 8C：公开仓库和竞品只读研究、本人飞书定时任务 PRD 限定只读访问。未创建真实外部任务、未发送邮件或 IM、未发布。

## 结论与实现取舍

1. **AI Hot 尚未唯一定位。** 最强候选是 [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT)，但搜索相关性、名称和 stars 均不能证明它就是用户原指仓库。本轮继续原创小型模块，不把候选代码或品牌当成已获选依赖。
2. **Workbody 尚未唯一定位。** [腾讯官方产品页](https://cloud.tencent.com/product/workbuddy)证实真实产品名为 WorkBuddy；它与口述名称接近，按候选研究，保留待确认状态。
3. 选择 **ChatGPT Scheduled、腾讯 WorkBuddy、Perplexity Computer Automations** 三个已有官方定时能力的产品。ChatGPT 已登录界面观察到入口和配置；其余两者未完成登录后任务流程。文档能力和实际界面观察分开记录。
4. 一期可采用自然语言表达→结构化预览→确认→最小任务卡→站内结果，但必须保留查看、暂停和删除。二期 GUI 是可比较的改进方案，不能仅凭竞品有左侧入口就认定适合本产品。
5. 本人飞书 PRD **本次无法核验**：当前没有可调用的飞书连接器，`lark-cli` 不在 PATH 或检查的常见安装位置。没有读取本人云端文档，也没有据此声称复用个人经历。[PRD-REFERENCE.md](PRD-REFERENCE.md)为原创教学参考。

## 证据分级

| 标记 | 含义 | 可以怎样引用 |
| --- | --- | --- |
| 官方文档 verified | 本轮打开官方页面/API/仓库文件，支持所述能力 | “官方文档说明……” |
| 界面观察 verified | 本轮独立后台标签页实际可见的控件和状态 | 只覆盖观察到的动作和状态 |
| 未登录 unverified | 页面可打开，但功能需要登录或尚未进入任务后台 | 不能写“已走通创建/管理” |
| 未执行 unverified | 本轮只读限制下没有提交或运行 | 不能声称创建回执、通知到账或执行成功 |
| 推断 | 依据产品约束提出的本项目设计建议 | 写出推断理由和待验收条件 |

原始公开证据与访问结果见 [research-evidence/source-manifest.json](research-evidence/source-manifest.json)、[GitHub API 快照](research-evidence/github-candidates-summary.json)、[脱敏界面观察](research-evidence/browser-observations.json)。

## AI Hot 仓库候选

stars 为当日 GitHub API 精确快照，最近推送使用 `pushed_at`，时间均为 UTC；`updated_at` 可能仅因仓库元数据变化，不能替代代码维护时间。

| 候选官方仓库 | 当日 stars / 最近推送 | 许可核验 | 声明可运行的模块与条件 | 本项目适配判断 |
| --- | --- | --- | --- | --- |
| [KKKKhazix/AIHOT](https://github.com/KKKKhazix/AIHOT) | 7,538 / 2026-10-13 18:13:16Z；未归档 | API 识别 MIT，根目录 LICENSE 已读取；README 明确 AIHOT 名称/logo 不在许可范围，字体另有许可 | Node≥24.11、Docker/PostgreSQL、模型密钥；api/worker/web 三进程，采集、摘要、事件去重、公开读取、日报、RSS/API/MCP；本轮没有安装或运行其软件 | 可研究信源追溯、公开读取层、去重和结果回执的设计；整套导入将引入本项目当前不需要的数据库与部署改造 |
| [xingfanxia/newsroom](https://github.com/xingfanxia/newsroom) | 3 / 2026-09-30 00:26:22Z；未归档 | API `license=null`，根目录未见 LICENSE | README/脚本包含 Next.js、Turso、LLM enrichment、Vercel Cron、双语页面和 RSS/API；依赖多个服务，未运行 | 品牌与实现均不能当用户原指；许可未明确前不复制代码 |
| [vx78020329-creator/aihot-site](https://github.com/vx78020329-creator/aihot-site) | 0 / 2026-06-18 19:02:40Z；未归档 | README 写 MIT，package.json 写 ISC，根目录未见 LICENSE；存在不一致 | Express、SQLite、RSS、node-cron、WebSocket；声明 `npm install`/`npm start`，未运行 | 技术规模较接近，但许可冲突与较旧维护状态须先确认；本轮保持原创 |

仓库声明、配置与结构已读取，**没有完成候选仓库的安装、类型检查、采集或发布验证**。关于“可跑”这里只记录其可启动模块和前置条件。候选对比不构成用户选型。

最强候选的 [架构文件](https://github.com/KKKKhazix/AIHOT/blob/main/docs/architecture.md)将页面读取与后台采集/模型加工分开，并保留来源和任务回执。这支持本项目采用“可追溯资讯→受限 Agent 工具→确定性调度→可查看结果”的分工。其行业源和品牌边界见 [README](https://github.com/KKKKhazix/AIHOT/blob/main/README.md)。

## 三个定时任务产品

### 官方能力对比

| 观察项 | ChatGPT Scheduled | 腾讯 WorkBuddy | Perplexity Computer Automations |
| --- | --- | --- | --- |
| 入口 | Scheduled；设置通知与对话菜单也可到任务列表 | 桌面自动化；小程序自动化；企业项目右侧配置 | Computer 与 Automations 统一管理页 |
| 创建 | 官方允许描述想执行的动作；创建后确认卡 | 小程序文档同时展示表单和对话创建；企业项目表单包括名称/提示词/频率 | 官方说明自然语言提出周期工作，再确认时间表与任务内容 |
| 时间确认 | 官方有任务时间/时区；本轮 GUI 实际见香港时间 | 官方文档有频率、时间、生效区间；未实测确认文案 | 官方说明显示本地时区和下一次运行，创建前确认 |
| 结果 | 官方任务页可以审阅结果及设置通知 | 官方小程序详情看测试结果；桌面保存指定目录；企业端执行记录 | 官方将结果保存在任务 session，通知链接到完整结果 |
| 编辑/暂停/删除 | 官方任务面板支持；本轮没有执行这些操作 | 官方小程序菜单含编辑、测试运行、暂停、删除 | 官方 Actions 含 Run now、Pause、Edit、Delete，暂停后可 Enable |
| 失败 | 官方说明需操作、聊天删除等可能导致暂停；本轮仅观察到页面错误 | 桌面文档指出通知失败不阻塞任务执行；企业执行记录有成功/失败 | 官方说明授权过期、额度不足、需用户输入等会造成跳过/暂停，并提供恢复步骤 |

以上为各官方页面的摘要，不等同三者完整实测。

- **ChatGPT 官方文档 verified**：[Scheduled tasks](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt)。当日文档按账户/版本区分可用性，不能沿用旧教程统一的入口和配额描述。本项目只借鉴表达、确认和控制方式，不照搬权限、模型和配额规则。
- **WorkBuddy 官方文档 verified**：[桌面自动化](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Automation-Guide)、[小程序自动化](https://www.codebuddy.cn/docs/workbuddymini/features/Auto)、[企业项目](https://cloud.tencent.cn/document/product/1831/138797)。桌面本地模式、小程序云上模式和企业项目是不同运行环境，比较时保留环境列。
- **Perplexity 官方文档 verified**：[Scheduled Tasks in Computer](https://www.perplexity.ai/help-center/en/articles/11521526-perplexity-tasks)，文档最后修改 2026-09-21。当前文档明确替换旧 Tasks，不能按旧教程虚构当前界面。

### 本轮真实界面记录

采用 Browser 技能、独立 in-app 标签页，未展示或接管用户既有页。只保存脱敏结构及公开页面；未保存账户昵称、个人建议、私有任务内容或认证信息。

| 产品 / 本轮独立 tab | 实际观察 verified | 未验证范围 |
| --- | --- | --- |
| ChatGPT / 1 | 既有已登录会话；“定时任务”导航；搜索/新建/筛选；新建面板有说明、重复开关、频率、香港时间09:00、结束重复、高级、取消/创建；说明为空时创建禁用；频率含每天/工作日/每周/每月/自定义 | 未输入或发送自然语言，未点击有效创建；因此没有创建回执、实际结果、管理操作或调度执行证明 |
| WorkBuddy / 2 | 真实官网名称、登录和文档入口；公开落地页截图 | 未登录任务后台，所有任务操作均 unverified；文档内截图只属于官方文档证据 |
| Perplexity / 3 | 真实 Automations 页有自动化导航、创建、行业新闻摘要模板；点击创建出现“登录以使用自动化” | **未登录 unverified**；不能把公开空态页面当成任务创建或管理成功 |

ChatGPT 观察后出现“遇到了问题”的页面错误；一次重试恢复首页与任务页。[错误截图](research-evidence/chatgpt-page-error-observed.jpg)只证明页面错误，不证明任务调度失败。配置字段证据在脱敏观察记录中；保存截图时页面已切到错误状态，因此没有冒用错误截图作为配置面板证据。

## 给学员的观察任务

先阅读对应官方页面，再在自己拥有且允许使用的账号中观察。每行填写证据等级，无法登录也可以完成基于文档的研究，并保留未验证项。

| 问题 | 学员要记录的证据 | 本实训验收关注 |
| --- | --- | --- |
| 第一次能否找到入口？ | 从首页开始的路径、所需点击、所在信息层级 | 不预设左侧导航一定正确 |
| 一句话能否准确表达需求？ | 原始表达→解析主题、周期、时间、窗口→澄清 | 含糊时间不得自行猜测生效 |
| 确认时是否知道会发生什么？ | 时间、时区、来源/主题、结果去向、下一次执行 | 取消后无有效任务；确认后可找到任务卡 |
| 稍后能否找回并控制？ | 任务列表/卡片、状态、暂停恢复、编辑、删除 | 新配置更新后重算下次执行，暂停期间不执行 |
| 结果是否值得信任？ | 结果链接、原文、时间范围、执行状态 | 资讯不足直说；去重；不把旧内容补成新消息 |
| 出错以后能做什么？ | 错误状态、原因、运行记录、恢复动作 | 区分取源失败、任务失败、通知失败、页面错误 |

## 设计推断与待验证决策

**推断：**固定晨读且重复检索的人群可能从定时整理获益；上午访问多本身不证明愿意推送。需要结合明确需求、重复操作、漏看及打扰顾虑；反例可以支持晨间专栏、收藏或普通提醒。教学数据必须标模拟，并使用同一事件表算分母。

**一期建议：**一个时区、每日一次、受限来源、站内结果；LUI 先形成待确认配置，服务端校验后存储；显示下一次运行、来源窗口、任务状态，保留最小管理卡。立即试运行、真实到点运行、教学时钟推进分别标记。

**二期建议：**比较任务卡内表单、产品页入口和独立管理列表的可发现性、修改成本与使用频率。允许学员根据证据提出一期 GUI 或其他顺序，并说明开发投入与验收影响，不把 LUI→GUI 当唯一答案。

**来源范围：**当前实现只读审阅时采用 arXiv AI 与 Hugging Face 两源，适合“AI 论文与开源动态”。如果页面称“AI 产品新闻”，应说明受限来源覆盖，或另行核验并增加厂商一手发布源；不能让学员以为两源代表全部产品行业。

## 检索与访问边界

公开检索使用原生 web；本轮没有遇到明确的搜索服务 HTTP 502/503/504。一次不存在的 Perplexity 帮助 URL 返回 Internal Error，随后使用已查到的官方正确 URL，没有循环请求同一搜索端点。

GitHub 和公开文档归档采用保留代理环境的只读 `curl -L --connect-timeout 10 --max-time 30`。GitHub API/raw 和腾讯页面成功；OpenAI/Perplexity 帮助页面 shell 请求为 HTTP403，而 web 官方页面读取成功。403文件是访问受阻证据，不是帮助文档正文，也不代表源网站宕机。未绕过403或认证；需要 JavaScript 的产品界面才使用浏览器。

后续若补飞书权限，只检索标题/关键词“定时任务、自动化 PRD、定时简报”，核对本人文档后局部读取；公开交付只保留匿名结构、决策方法和验收方法，不保留内部原文、组织、人员或链接。
