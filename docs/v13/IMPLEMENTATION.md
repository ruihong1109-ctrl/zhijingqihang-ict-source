# 职场前传 v13 同伴需求实施方案

日期：2026-10-11。来源：用户提供《产品需求开发文档》V1.0，SHA256 5354226fe5c782cbaabaa687db22a4a93a412e4c0749e6afd8b68bbae37e8932。原文只读备份于本地 .tmp/partner-prd-20261011。执行基于已公开的v12提交a7cbd19；分支codex/platform-v13-prd，保留既有账号、课程、作品和旧简历入口。

## 本轮决策

用户已确认暂不接入短信或付费发送服务。因此本轮实现真实邮箱密码登录，ChatGPT作为可选；短信、邮箱验证码/找回、微信QQ待供应商与审批配置，不显示为已可用。不采购服务。

题库需要真实的审核记录。现有题量按实际清点，不为满足“50题”虚构抽样；新增原创题先进入草稿，AI审查不冒充专业人员双人签审。正式招聘卷须满足审核和授权条件。游客可体验有明确来源的学习样例，不能生成心理适配结论或假认证。

## 实施与职责

| 阶段 | 修改内容 | 负责人 | 验收 |
| --- | --- | --- | --- |
| M0 | 现有题目、案例、认证及流程差距清单 | 内容子代理、主代理 | 正常/需修复/需新建/外部依赖清楚区分 |
| M1账号 | Sites公开部署同时支持邮箱密码会话、频控、隐私同意、身份状态、游客进度导入 | 账号子代理 | 无ChatGPT身份也可注册登录；旧Sites账户不被覆盖；跨用户隔离 |
| M1笔试 | 题目与授权元数据、草稿/双审/发布、专项练习、服务器计时模拟、错题本、申诉及记录 | 题库子代理 | 试卷提交前不泄露答案；所有权/计时/发布门槛有效 |
| M1界面 | 六大主导航、邮箱入口、招聘笔试、练习/试卷/错题/记录/审核页 | 前台子代理 | 真接口交互、自动保存、手机布局、空状态明确 |
| M2教学 | 前后测区分与迁移任务、案例事实/改编/虚构标签与来源、课程字段 | 内容子代理 | 无伪造题源/企业合作；保留五天依赖及已存数据 |
| 集成 | API路由、追加数据库迁移、托管拷贝、测试、Git及部署 | 主代理 | 本地全回归、新用户全程、旧存档迁移、线上真实邮箱流程 |

## 模块接口与写入边界

- 账号代理拥有 platform/api.mjs（只改认证部分）、platform/auth-v13.mjs、platform/auth-v13.sql、tests/platform-auth-v13.test.mjs，提交接口说明 docs/v13/AUTH.md。
- 题库代理拥有 platform/exams.mjs、platform/exams.sql、platform/question-seeds.mjs、tests/platform-exams.test.mjs，提交 docs/v13/EXAMS.md；不改api/storage/schema。
- 前台代理拥有 dist/platform.js、dist/platform.html、dist/platform.css、dist/platform-exams.js、dist/platform-exams.css；不改工作台/目录/服务端。
- 内容代理拥有 dist/platform-catalog.js、docs/v13/CONTENT-AUDIT.md、docs/v13/CONTENT-SOURCES.md，及必要内容测试；不改工作台/API/题库种子。
- 主代理在账号代理完成后整合api；拥有迁移与构建脚本、local-db、workspace必要小修、验收文档。各代理直接改所分配文件，不提交Git，不触碰密钥与他人未提交文件。

## 公共API约定

继续使用/api/platform，JSON成功对象或 {error:{code,message}}，修改请求同源和x-csrf-token。身份对象继续user{id,email,name,role,profile}。

GET /auth/options -> {emailPassword:true,sms:false,emailRecovery:false,chatgpt:boolean,signInPath?,privacyVersion:'2026-10-11'}。
POST /auth/register -> {email,password,name,consent:true}；POST /auth/login -> {email,password}。成功沿用session响应；原local测试未提供consent须保持兼容或说明新规则并更新测试。
GET /auth/identities -> {identities:[{type,label,verified}],capabilities:{...}}；无供应商的绑定/找回返回明确未开放，不造成功。

题库处理器 export handleExams({path,request,store,actor,env,input})，返回Response或null；actor由主API鉴权，input为已校验body。模块使用Storage现有one/all/run/stmt与store.db.batch。不在请求中建表。
GET /exams/catalog -> {questions:[公开题目元信息，不含answer/explanation],papers:[...],availability:{published,draft,...},competencies:[...]}，游客可读。
POST /exams/start {mode:'practice'|'mock'|'wrong',jobId?,competencyId?,difficulty?,paperId?} -> {attempt:{id,mode,status,questions:[{id,title,content,type,options,...}],answers,startedAt,deadlineAt,revision}}。
GET /exams/attempt?id= -> {attempt}；PUT /exams/attempt {id,answers,revision} -> {attempt}；POST /exams/submit {id,revision} -> {attempt,result:{score,total,items:[{questionId,correct,answer,explanation,...}],recommendations}}。
GET /exams/history -> {attempts:[...]}；GET /exams/wrong -> {questions:[...]}；POST /exams/appeal {questionId,attemptId,reason} -> {appeal}。
GET /admin/questions -> {questions:[...],appeals:[...]}；POST /admin/questions/review {questionId,decision:'approve'|'reject',notes,version}；POST /admin/questions/publish {questionId,version}；POST /admin/questions/unpublish {questionId,reason}。仅受信任teacher/admin可审，发布admin；命题者不得自审，两名不同真实账号批准后才能发布；草稿修改重置审核。

完整双审前，正式题库显示待教研审核，不拿草稿供正式计分。可提供明确“教学样例”的游客演示与独立学习练习，须和正式招聘卷分开且不进入职业能力报告。

## Skills

- documents：读原始需求和表格。
- impeccable / frontend-design：信息层级、表单、题目工作区、错误/空状态及响应式。
- humanizer-zh：正常中文产品文案，说明真实边界。
- systematic-debugging、webapp-testing、verification-before-completion：迁移、权限、计时和浏览器端到端验证。
- Browser：独立页面实测；Sites：沿用现有新站部署，旧入口继续指向主站。

## 外部依赖与后续

短信、微信QQ、邮箱发送恢复及批量商业题源暂缓。正式题库内容需要教研双审；标准化心理测量须另有授权和信效度证据。企业直授权案例、班级规模化运营、科研效果验证属于后续阶段，不能写成已完成。
