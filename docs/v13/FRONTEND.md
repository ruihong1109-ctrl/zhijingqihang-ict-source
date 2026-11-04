# v13 前台交接

前台范围：platform.html/js/css 与独立 platform-exams.js/css。沿用专业绿色与米白视觉；工作台、目录与服务端由其他代理维护。

## 已对齐接口

- `GET /exams/samples` 返回 `{questions:[4 个教学样例，含 answer/explanation]}`。教学样例与正式卷分开；本地反馈只展示学习解释，不写入职业能力报告。
- `GET /exams/samples` 同时返回 `sampleVersion:'v13-samples-1'`。`POST /exams/sample-record` 请求 `{answers:{[questionId]:optionId},sampleVersion}`，响应 `{attempt,result}`；服务端重算保存。字段已按题库代理交接确认。前台仅在用户登录后主动勾选导入时调用；不将样例写入 `/imports/legacy` 或正式卷。
- `POST /courses/ai-pm/diagnostic/skip {}` 保存独立 `state.diagnosticSkipped=true`。UI 显示“已跳过”，不显示分数或伪装完成前测。

所有请求沿用 `/api/platform` 与会话 CSRF。正式题库无已发布题目时呈现待教研双审开放状态，草稿不用于正式计分。

## 实现文件与路径

| 文件 | 职责 |
| --- | --- |
| `dist/platform.html` | 六主导航、右侧个人入口、v13资源引用 |
| `dist/platform.js` | 邮箱认证、身份区、微课、学习推荐、迁移表单、公开案例动态渲染 |
| `dist/platform.css` | 沿用绿米白视觉的表单、身份区、次级导航和响应式补充 |
| `dist/platform-exams.js` | 正式考试与独立样例模块、自动保存控制器、题审和申诉 |
| `dist/platform-exams.css` | 题目工作区、答题卡、计时、记录、结果解析与题审布局 |
| `tests/platform-frontend-v13.test.mjs` | 独立前台逻辑与无浏览器渲染/交互测试 |

主导航为首页、职业探索、课程中心、招聘笔试、企业实训、学习中心。案例入口置于企业实训；学习能力自检置于招聘笔试与学习中心。旧 `cases/case/assessment/lesson/workspace/learn/report` 路径保持可用。新增 `training`、`transfer`、`exams`、`exams/papers`、`exams/attempt?id=`、`exams/samples`、`exams/wrong`、`exams/history`、`exams/appeals`、`exams/admin`。

## 账户与游客

- `/auth/options` 决定真实可用入口，邮箱密码默认，ChatGPT可选。注册必须主动勾选隐私同意；不会把“提交即同意”当作主动确认。
- 个人中心读取 `/auth/identities` 并按 capabilities 显示身份绑定。邮箱绑定提交 `{email,password,consent:true,currentPassword?}`，ChatGPT绑定提交 `{password,consent:true}`；成功后使用返回的新session/CSRF。绑定需要可信ChatGPT身份时，提供同源顶层验证链接并保留邮箱会话。当前身份使用 `authMethod` 识别。
- 邮箱身份标为“邮件验证尚未开放”；ChatGPT验证标为“平台身份已验证”。没有伪造邮件验证、找回、解绑或自动账号合并。
- 密码仅发送到认证/绑定API，不进入任何本地存储。游客本机记录只有样例版本及有效选项答案；没有身份、成绩、题干、解析或密码。
- 游客可直接阅读四篇微课、做理解检查与写本次会话练习稿；记录完成或保存项目笔记时才转登录。
- 游客样例解析可返回修改或重新练习。未保存反馈显示“尚未保存到账户”；保存后展示服务端结果及记录时间。导入前必须确认本人答案与当前账户，成功后清除本机答案。

## 正式练习、计时与内容治理

- 目录只读取 `/exams/catalog`；正式答案与解析仅从交卷结果取得，没有引入静态正式题库答案。
- 岗位/知识点/难度筛选传给 `/exams/start`。限时试卷只提交 paperId，错题练习使用 wrong 模式。
- hash包含attempt编号，刷新通过 `/exams/attempt?id=` 恢复账户记录。服务器返回的serverTime用于校正显示倒计时；到时尝试交卷，真实结算以服务端最后保存版本为准。
- 自动保存请求串行并使用revision；在请求途中新增的编辑继续保存，不被响应覆盖。离开模块先等待保存；未保存时浏览器刷新有提示。网络失败保留当前答案供重试。
- 409保留答案；读取最新记录后主动选择恢复账户答案或保留当前答案再保存。已交卷/超时不能覆盖；重新读取服务器已结算结果。
- 交卷页显示本人答案、参考答案、解析、建议与逐题申诉。`GET /exams/appeals` 展示自己的状态与回复。
- teacher/admin可查看题审；真实审核数组使用 `question.reviewer`，按author/authorIds禁止自审。仅admin显示发布/下架入口，双审与授权由服务器再次校验。
- admin申诉处理按最终契约 `POST /admin/questions/appeals/resolve {appealId,revision,response}`。教师只读后端授权的题目与汇总，不提供管理员处理表单。

## 学习中心与新情境

下一步说明与按钮来自同一推荐函数：可选前测 → 第一篇未完成微课 → 首个未完成项目日 → 后测 → 报告。不会按旧activeDay继续建议已完成的第1天。顶部及题末均可跳过前测；学习中心显示独立“已跳过”，不生成零分或完成测评假记录。

`GET /courses/ai-pm/transfer` 读取 `{task,submission,revision}`；POST发送 `{response,revision}`，正文80–6000字符。表单完全由学生输入；保存后立即更新服务器保存时间，刷新恢复。409保留输入，重新读取最新提交用于比较，用户确认后再点击保存。feedback以“观察标准自检”展示criteria，不生成AI评分或职业适合性分数。

课程页动态展示targetAudience/prerequisites/difficulty/version/updatedAt/teachingMethods/durationBreakdown/durationBasis/sources。`PUBLIC_CASE_STUDIES` 具有独立只读详情，动态展示公开事实、教学改编、虚构假设及sourceIds关联来源；未建设实训不提供启动按钮。旧四案例保留专属示范；新ID使用通用内容渲染，不落入发布建议示范。

## 本地验证与主代理交接

2026-10-11 使用捆绑Node 24运行时完成：

- `node scripts/verify.mjs --all`：94/94命令组通过，包含已有API、认证、题库、迁移、内容和旧版检查。
- 最后补充的身份区及保存时间回归：`node --test tests/platform-frontend-v13.test.mjs`，16/16通过。
- 最后代码状态：platform.js与platform-exams.js语法检查通过；所改已跟踪文件的`git diff --check`通过。

前台测试使用显式测试响应、内存容器和VM，不启动浏览器、不读取密钥。测试覆盖自动保存竞态/版本冲突/断网保留、计时恢复、筛选、游客数据最小化与主动导入入口、双审角色UI、可选前测、首个未完成微课和项目日、匿名阅读、公开案例、动态认证能力、身份区和迁移练习冲突/时间同步。

已读取impeccable技能与现有PRODUCT/DESIGN，沿用专业绿色米白视觉。上下文启动器权限拒绝后按技能回退直接读取规范；未运行独立视觉reviewer或浏览器检查。本轮浏览器终测、公开Sites身份绑定/回调、托管打包与部署由主代理负责。正式题目仍需真实双审，前台空状态已就绪。

本代理没有提交Git、部署或修改工作台/目录/服务端。上述前台文件与测试现已释放，供主代理验收与打包。

### 浏览器反馈修复：错题中文能力标签

错题列表保留服务端competencyLabel优先；缺失时将data-reasoning/product-reasoning/workplace-reasoning分别显示为“数据计算与证据判断”“产品问题与需求判断”“职场逻辑与协作判断”。本次仅修改该回退映射，补充列表渲染验证；`node --test --test-name-pattern='wrong-question competency labels' tests/platform-frontend-v13.test.mjs` 1/1通过，platform-exams.js语法检查通过，未运行全量。文件再次释放。

后续同类修正已统一正式题目列表、知识点筛选与错题的标签解析：接受服务端label/title及题目competencyLabel，缺失时使用中文映射；未知ID显示“待标注知识点”。筛选值和API参数继续使用原ID。管理员申诉状态open/resolved显示“待处理/已处理”。仅运行`node --test --test-name-pattern='competency labels|admin appeal status labels' tests/platform-frontend-v13.test.mjs`，4/4通过；语法检查通过，未重新运行全回归。相关文件已再次释放。
