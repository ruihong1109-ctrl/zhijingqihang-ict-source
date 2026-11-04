# v16 应用接口与整合约定（r1.3）

2026-10-14，统筹维护。共同开发基线46801eba1a72691753bdf408aa8f4702208bab70，整合分支codex/platform-v16-integration。各线不必rebase基线；交付独立提交供统筹cherry-pick。上一版公开v15，仅本文件不代表上线。

## 1. 文件责任与交接

- 官网线：dist/platform-welcome.js、platform-welcome.css、assets/v16-welcome/（或本线独立素材目录），自己的tests及docs/v16/visual/。保留renderWelcome({user})、renderLearningHome({user,learning,course,error})、renderOnboarding({user,step,next})导出与原动作属性。新参数向后兼容。
- 案例线：新dist/platform-news.html、dist/platform-news*.js/css、platform/news-*.mjs、platform/news-schema.sql、docs/v16/news/和tests/platform-news-*；案例目录/工具/模型/状态模块均由此线实现。已授权最小api/local-db/server-platform/platform.js接线，须单独提交；统筹在该交付前不修改这四个共享文件。
- 统筹：dist/platform.js/html/entry.js/catalog.js、platform/api.mjs/local-db.mjs、server-platform.mjs、scripts/prepare-platform-hosting.mjs、hosting路由/迁移、共享学习入口/导出/个人中心。
- 经统筹书面协商可扩展文件范围。业务实现不等待全部研究结束；接口变化先报告具体影响。
- 模型遵循共享STATUS最新约定：包括统筹在内，执行子代理GPT-6 Luna max；资料查找与事实核验GPT-6.1 Sol high。主代理模式保持已有设置。

接线范围补充：案例线同时获准修改dist/platform-entry.js，只加入news-training的合法next及导航映射，随独立接线提交交付。以上五个共享文件由案例线交付后再由统筹接管。

## 2. 案例与历史状态

职业ID保留ai-pm。历史课程courseId=ai-pm、现有校园助手数据、五天任务、诊断、文档、模型运行、报告一律原样保留；历史无caseId默认解释为原案例，不自动变成新资讯案例。

新案例固定caseId=ai-news-assistant，schemaVersion=1，显示名暂用“AI资讯助手 · 定时简报”。新数据使用独立news_*表，user_id外键；不改旧enrollments主键、state_json与历史评分含义。不把新案例进度塞进旧ai-pm状态。学习中心由统筹组合两类记录。

## 3. 前台入口

- 保持公开welcome→登录→首次引导→home，两条路径继续使用职业目录与知识学习。
- 案例线首批入口为独立/platform-news.html；统一壳层后续采用#/news/intro、#/news/workspace或合法同源链接，以接线实际为准。独立页必须沿用账号、支持合法登录回跳与引导、提供返回平台，不另建认证。旧#/workspace及#/project/ai-pm仍可用。
- 统筹在#/training和ai-pm课程详情展示可选项目，学习中心显示新案例实际进度，只有通过上线门槛才标记开放。
- 案例线建议导出mountNewsWorkspace(container,{api,notify,navigate,user,caseId,view,step})，返回{destroy()}；intro可由同模块view='intro'渲染。api沿用应用相对/api/platform路径，返回JSON，错误含code/message/details；不要自行复制登录系统。
- 统筹负责html脚本/CSS引用、安全next白名单、路由与动态加载、容器事件隔离、旧工作台destroy；案例线提供精确导出函数及预期参数。非注册导出不得由统筹猜。
- 网页教学情景/模拟统计适当标记，真实运行失败需显式显示。新手先见mentor的产品背景、当前可试产品，再接任务；同事按剧情出场。

## 4. 服务端接口（按案例线实际实现接线）

所有新接口前缀/api/platform/news/。由platform/api.mjs并入方法表，并在sameOrigin及requireAuth之后转交；服务端传actor/userId，禁止从请求体相信user_id。采纳案例线已选handleNews(request,env,{user})，user由requireAuth结果注入。返回Response与既有错误结构一致。独立handler必须限制body大小并校验所有参数。可导出NEWS_ROUTES或前缀内自带明确方法表，不得跳过身份与同源验证。

|路径|方法|用途|
|---|---|---|
|/news/sources、/news/items|GET|新闻来源与实际内容，保留来源链接和时间|
|/news/ask|POST|资讯问答与工具调用，返回可核对的来源|
|/news/previews|POST|生成定时任务草案，缺失项追问，不立即激活|
|/news/tasks/confirm|POST|用户确认草案后创建任务|
|/news/tasks、/news/tasks/:id|按HANDOFF方法表|本人任务列表与管理；查看、暂停、恢复、删除|
|/news/briefs|GET|本人生成的简报与失败记录|
|/news/training-state|GET/PUT|新案例状态、revision、文档、决定、当前任务；乐观锁|
|/news/training-review|POST|角色评审与案例反馈|
|/news/training-submit|POST|工作证据核验、提交与反馈|

训练状态至少包含caseId/schemaVersion/revision，时间UTC保存，UI展示Asia/Hong_Kong；一期允许固定时区但界面要明示。精确请求结构和方法以交付代码及HANDOFF为准。全线应用输入上限、频率/预算控制、请求超时、用户与状态版本校验。不重新实现和放宽模型密钥处理规则。

## 5. 调度与真实Agent边界

平台作为教学系统；资讯助手是学员要改进的真实基座。新闻来源白名单，限源/限时/限条数，来源保留URL、标题、时间。外部网页内容按不可信数据处理，不执行其指令。

模型负责结构化意图/摘要，数据库+服务器负责计划/执行，不让模型自行模拟定时已完成。任务创建需预览主题/时间/时区/站内渠道并主动确认。LUI一期仍有任务卡、查看/暂停/删除；二期增加表单与集中管理。

案例线实际导出runNewsScheduler({env,now,limit})与startNewsScheduler({env,intervalMs,onError})，后者返回stop函数供本地服务关闭时清理。生产触发器调用前者，由统筹接线上可用的服务端scheduler。唯一(user,task,scheduledFor)执行记录+原子抢占/租约或等效设计，避免重叠执行重复简报。失败记录可解释并可重试，不把失败写成功，已暂停/已删除/过期租约按一致规则处理。

一期只发站内，不购买短信/邮件，不发第三方邮件。不能用浏览器setInterval或页面刷新假装线上后台调度。线上托管是否支持触发器由统筹验证；如果不能部署定时器，应如实标明尚未接通并继续解决，不能将run-now当定时上线验收。

## 6. 持久化、迁移与发布

案例线交两份独立幂等DDL news-schema.sql与news-training.sql及数据兼容说明，并在独立接线提交中完成本地加载。统筹负责追加部署迁移，保留原DB和所有旧用户；只在隔离测试库/新测试用户下做测试。不提交凭据、学生资料、个人聊天或本机数据库。

公开主站仍first-shift-academy；旧first-shift-pm-lab保持跳转同一账号数据系统。仅统筹发布。准备发布、部署成功、公开验收分别记录。

## 7. 交付

每线HANDOFF包含提交SHA/路径、导出与API示例、迁移、运行命令、测试结果及证据、失败限制、需要统筹接线的每个文件。官网可先交首批；案例优先完整可运行闭环，后续修复增量提交。

## 8. 学习汇总接线（统筹）

独立读取模块platform/news-learning.mjs的readNewsLearning({db,userId,includeHistory})已提交db7d40c，渲染模块dist/platform-news-learning.js同时交付。/learning追加newsLearning摘要，/export追加含完整history的同名字段；认证userId由服务端提供。无记录返回null，不自动报名、不创建作品。当前revision存在真实提交才计已提交；旧提交与评审保留并标版本。首页renderLearningHome已准备读取同名字段，案例接线交付后再完成API与个人中心壳层组合。14项独立数据库/渲染测试已过，不能替代实际HTTP与浏览器验收。
