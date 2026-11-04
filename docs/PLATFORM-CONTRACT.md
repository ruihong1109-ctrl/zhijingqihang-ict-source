# v12 平台实施契约

本次目标为大学生 AI 职前教育平台。旧版 apprentice.html 及依赖完整保留；新版平台入口 platform.html，完成验收后 index.html 指向平台。学习档案是真实服务端账户，浏览器历史成果仅在本人确认后导入为历史模拟作品，不能计入新课程完成。

## 架构与分工

- `dist/platform-catalog.js` / `docs/PLATFORM-CURRICULUM.md`：课程代理维护，命名导出 CAREERS、COURSES、LESSONS、CASES、RUBRIC、DIAGNOSTIC、POSTTEST、PROJECT_BRIEF。数组项使用稳定 id，唯一上线课程 `ai-pm`；其余准确标记状态。
- `platform/api.mjs`, `platform/storage.mjs`, `platform/schema.sql`, `platform/local-db.mjs`, `server-platform.mjs`, `tests/platform-api.test.mjs`：后端代理独占。
- `platform/agent.mjs`, `platform/tools.mjs`, `tests/platform-agent.test.mjs`：Agent代理独占。
- `dist/platform.html`, `dist/platform.js`, `dist/platform.css`, `DESIGN.md`：平台界面代理独占。
- `dist/platform-workspace.js`, `dist/platform-workspace.css`：工作台代理独占。
- 主代理：部署适配、文档总方案、集成、验收；各代理不切分支、不提交，不改对方文件。

后端为 Web Request/Response API，可部署 Worker+D1，开发用 Node24 内置 SQLite 提供兼容 D1 adapter。相同 API 与数据约束运行在两个环境。DB schema 外部迁移，不在每次请求自动建表。前端无外部框架依赖；通过 hash 路由，兼容静态资源部署。旧 server.mjs 保留不动，新的 server-platform.mjs 默认4319。

## 公共 API

API 根 `/api/platform`，JSON body，错误 `{error:{code,message}}`。fetch携带credentials同源。所有写请求检查Origin同源、会话与X-CSRF-Token；登录/注册检查Origin。cookie HttpOnly SameSite=Lax，HTTPS Secure。每个资源由服务端userId隔离，前端不能指定所有者或角色。

- GET `/status` -> `{version:'v12',modelConfigured,storageConfigured}`，不暴露key。
- GET `/session` -> `{user:null|{id,email,name,role,profile},csrfToken,authMode,signInPath?,signOutPath?}`。本地使用 `AUTH_MODE=local`；Sites生产由官方 dispatch 注入身份，Worker固定 `AUTH_MODE=sites`。线上使用 `/signin-with-chatgpt?return_to=...` 顶层导航，本地不信任身份请求头，生产禁止本地密码登录。Sites用户ID是永久归属键，邮件不能作为归属键。
- POST `/auth/register` `{email,password,name}`、POST `/auth/login` `{email,password}` -> 同session；POST `/auth/logout`。
- PATCH `/profile` `{name,major,year,careerGoal,experience,weeklyHours}` -> `{user}`。
- GET `/learning` -> `{enrollments:[{courseId,state,revision,completedDays,updatedAt}],reports:[],artifacts:[]}`。
- POST `/enroll` `{courseId:'ai-pm'}` -> enrollment，幂等，其他课程不可入学。
- GET `/courses/ai-pm/state` -> `{courseId,state,revision,completedDays,runs:[],messages:[],submissions:[],report:null|object}`。
- PUT `/courses/ai-pm/state` `{revision,state}` -> 同上；409表示并发冲突，UI保留未保存文字提示刷新；只接受state白名单字段，不接受完成、评分、run证据。
- POST `/courses/ai-pm/diagnostic` `{phase:'pre'|'post',answers:{questionId:answer}}` -> `{result,state,revision}`，独立记录两次分数、来源、解释。题库见catalog；不向客户端接受总分。
- POST `/courses/ai-pm/submit` `{day:1..5}` -> `{completedDays,submission,report?,state,revision}`；服务端校验上游任务和持久化真实证据，缺项422明确返回；禁止客户端冒充完成。
- POST `/agent/run` `{courseId:'ai-pm',mode:'baseline'|'candidate',input}` -> `{run}`，run包含id、mode、input、output、trace、configVersion、createdAt、status、usage、model；配置取服务端已保存agentConfig，完成run服务端保存。
- POST `/roles/chat` `{courseId:'ai-pm',role:'manager'|'developer'|'designer'|'business'|'mentor'|'user',message}` -> `{reply,message}`；历史从服务端读取并按角色隔离，客户端不能传system或伪造history。
- GET `/export` -> 本人可下载JSON，含档案、课程、作品、运行记录与报告；无密码hash/session/secret。
- POST `/imports/legacy` `{title,content,sourceVersion}` -> `{artifact}`，明确历史教学模拟属性，限制体积。
- GET `/admin/overview` -> 教师/管理员授权视图，只读本人授权班级，未分班教师不能看所有用户。GET `/admin/catalog`、PUT `/admin/catalog` `{draft}`、POST `/admin/catalog/publish` 管理员校验课程草稿/版本/审核记录；详细实现可保留规划状态。不要伪装上线完整运营后台。
- POST `/admin/reviews` `{reportId,scores,notes}` 仅授权教师复核，审计记录，不能由学生自提权。

## state 结构

`{schemaVersion:1,activeDay:1,lessonIds:[],docs:{brief:'',research:'',prd:'',review:'',retro:''},agentConfig:{systemPrompt:'',enabledTools:['search_knowledge','read_notice','build_checklist']},decisions:{scope:'',priority:'',release:'',rationale:''},board:[{id,title,priority,status}],notes:''}`。

服务端保留pretest/posttest字段只由diagnostic接口写。completedDays/runs/messages/submissions/reports独立持久化，不允许state覆盖。revision为乐观锁。文档自动保存有明确状态，切换页面前flush。

## 真实 Agent 接口

`runProductAgent({env,input,config,mode,fetchImpl?})` 返回 `{output,trace,usage,model,status:'succeeded',configVersion}`；`chatRole({env,role,message,history,project,fetchImpl?})` 返回 `{reply,usage,model}`；`assessPortfolio({env,evidence,rubric,fetchImpl?})` 返回 `{dimensions:[{id,score:null|0..4,evidenceIds:[],reason,improvement}],summary,recommendations,provisional:true}`。

API层将运行结果附加id等并保存。Agent层不用DB、不读本机env文件、不接触用户密码。env使用DEEPSEEK_API_KEY、DEEPSEEK_MODEL、DEEPSEEK_BASE_URL。工具基于本地脱敏教学校园资料，真实执行检索/读取/生成清单，循环调用DeepSeek返回的tool_calls并回传结果；无模型配置返回明确错误，不伪造模型结果。最多4次模型调用、8次工具调用、总超时60秒；限制输入与工具结果。工具参数schema及权限服务端验证，禁止任意网络/文件/代码执行。baseline固定不带工具；candidate使用学生保存的配置。trace仅记录模型输出、工具名、参数、结果摘要，不输出隐藏思维链。

评估使用实际证据id绑定，缺乏证据标记null，结果为教学建议待复核，非招聘判定。过程门槛只验证完成事实，不把字数/关键词作为职业能力分数。学生可以返工，返工触发后续结果过时标记，不能沿用旧报告假装对应新作品。

## 工作台模块接口

`platform-workspace.js` 导出 `mountWorkspace(container,{api,notify,navigate,user,courseId:'ai-pm'})`；返回 `{destroy:async()=>{...}}`。api为async函数 `(path,{method='GET',body}={})`，相对路径从 `/api/platform` 开始；自动带csrf，非2xx抛出error带code/status。UI平台代理在#/workspace调用并加载workspace.css。

工作台分区为项目概览、通讯、文档、数据、Agent实验室、任务与会议、知识库。每一天只有一个当前目标，清楚显示背景/输入/操作/交付/下一步，不将所有资料堆在同一页。每阶段有适度人物介绍，不依赖冗长过场。真实编辑文档、同事对话、工具日志、baseline/candidate比较、任务排序、数据筛选、提交与返工。每个操作都有成功/错误/保存反馈。

## 验收

新用户首页->职业->课程->注册->档案->前测->微课->实训->真实Agent运行->保存/提交->五天完成->后测与证据报告->学习中心->退出重新登录恢复。负面测试：跨用户读取/篡改、CSRF、未配置模型、上游超时、重入提交、revision冲突、模型费用额度、XSS、移动端布局。旧版80组检查仍须通过。公共部署前必须接好持久化与模型secret；禁止把只有静态外壳的新平台替换成线上正式功能。
