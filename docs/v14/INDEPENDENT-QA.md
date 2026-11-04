# V14 独立集成验收

2026-10-13准备，2026-10-14执行。修改范围仅为 `tests/platform-v14-integration.test.mjs` 和本文；临时副本、SQLite及日志位于 `.tmp/independent-v14-qa/`。

## 最新结果

**最终共享源码全量验证：103/103命令组通过，退出码0。** 本次按主审要求对当前项目直接执行一次 `node scripts/verify.mjs --all`，没有额外复跑可选测试，没有修改他人源码或测试，也没有操作4330及其数据库。

| 记录项 | 实际值 |
| --- | --- |
| Node | Node24，实际版本v24.19.0 |
| 开始（香港时间） | 2026-10-14 00:35:07 HKT，UTC为2026-10-13T16:35:07.706Z |
| 完成（香港时间） | 2026-10-14 00:35:15 HKT，UTC为2026-10-13T16:35:15.228Z |
| 耗时 | 7.522秒 |
| 命令组 | 71组语法检查 + 32组回归测试 = 103组，全部通过 |
| V14六组 | backend/content/hosting/integration/journey/workspace，全部通过 |
| 失败 | 0组；运行摘要没有非零skipped/todo/cancelled记录 |
| 版本一致性 | 对142个相关源码/测试文件记录运行前后SHA256，changedFiles=[] |

标准报告：`.tmp/verification/all.json`（passed=true，报告时间2026-10-13T16:35:15.225Z）。独立留档目录：`.tmp/independent-v14-qa/final-verify-20261013T163507Z/`，内有 `stdout.log`、`stderr.log`、`all.json`副本及包含时间/退出码/源码哈希的 `run.json`。stderr日志为空。索引为 `.tmp/independent-v14-qa/final-verification-latest.json`。运行器将系统临时目录设为该留档目录的tmp子目录；测试及全量报告输出均在项目.tmp内。

以下保留此前独立集成场景的验证过程；全量命令也已重新执行并通过当前版本的独立集成测试。

**第七轮：20个Node测试计数，20通过、0失败、0跳过，退出码0。11个主场景及其子测试全部通过，本独立集成范围内没有未决失败。**

日志：`.tmp/independent-v14-qa/seventh-run.tap`。本轮复制的关键源文件SHA256、时间及Node版本见 `.tmp/independent-v14-qa/last-source-snapshot.json`。第五轮首次20/20通过后，哈希检查发现A/C继续更新，因此按更新后的真实源码执行第六/七轮，均20/20通过。第五/六轮哈希分别另存 `fifth-source-snapshot.json` / `sixth-source-snapshot.json`。

第七轮副本捕获于2026-10-14 00:12:53 HKT，运行后00:12:54即时核对关键文件，`changedSinceTest=[]`。Node v24.19.0。此后的代码变化需要另行重跑。

**C04已实测修复：** B的day4声明五类，A已新增每类真实运行及核查门槛。夹具通过state API保存五个类别、本人实际配对run ID、非空notes；update使用revise，unreadable使用blocked，其余pass。第4天只删unreadable一类，提交返回422，revision及完成日均不变；恢复五类后提交成功，不强迫全部pass。

另在实际第4天提交记录上移除可选V14字段，再读取/幂等重复提交，保留同一submission ID及[1,2,3,4]完成事实，旧已提交兼容通过。没有制造完成记录。

## 实际覆盖与结果

| 场景 | 最新实际结果 |
| --- | --- |
| 真实源码→独立hosting构建→API及共享模块导入 | 通过；执行实际发布同步脚本，输入是实际源文件，输出仅在私有副本 |
| 全对诊断免修 | source/hosting均通过；服务端100分，所有映射知识门槛满足；state/SQLite/export的lessonIds仍空，无虚假提交 |
| 薄弱知识及跳过诊断 | C实际diagnosticRecommendations、B映射、GET requirements和submit错误详情一致；阅读仅解除对应门槛，跳过不免修 |
| 五天提交、报告503、后测503、重登、DB重开、重评、导出 | 全组通过；每类用实际baseline/candidate运行和真实服务器工具，经API保存五类记录，再按实际门槛逐天提交 |
| 诊断免修用户结课标签 | 第四轮通过；真实五日及后测完成且lessonIds=[]，C实际learningView显示课程已完成 |
| C实际writer与D实际workspacePatch交错保存 | 通过；保留平台新作品、探索/活动稿及另一角色草稿，不从工作台旧副本覆盖 |
| 新引用与草稿归属 | 通过；拒绝另一账户run/message引用，拒绝后revision不变；草稿不计沟通证据，另一账户导出无私有稿件；允许有理由不同意反馈 |
| 无V14字段旧state | source/hosting均通过；schemaVersion=1原文、笔记、已读记录经增量保存及DB重开保留 |
| 实际退出按钮与session身份替换 | 第四轮均通过；实际C事件/函数清理上一账户新增内存草稿 |
| B场景ID→C writer→真实state API | 第三/四轮通过；全部10个实际场景ID均可保存，不生成任务完成事实 |
| 页面声明的练习/作品输入长度边界 | 第三/四轮通过；从实际HTML读取maxlength，再通过实际writer和API保存到边界长度 |
| 真实API文本→C活动/探索/作品HTML | 通过；textarea关闭标签、img事件、script字符串均转义 |
| 第4天只缺一类/完整五类含revise与blocked | 第五轮通过；缺一类422且状态不变，补齐后可提交，旧已提交记录保留 |

## 方法与边界

已阅读 `AGENTS.md`、`README.md`、`docs/CURRENT.md`、本轮修改方案及V14实施契约。不修改A/B/C/D源文件和测试，不访问主代理端口4330及其数据库，不读取环境文件/真实密钥，不调用真实模型、浏览器或生产服务。

测试使用真实Request/Response API、独立SQLite/D1适配器、身份会话、乐观锁、工具执行、提交及报告校验。只替换模型提供方fetch，所有外部请求均被截获；模型配置为固定的非秘密测试哨兵。未监听端口。

构建同步脚本在独立副本执行，不写共享hosting目录。source/hosting两个入口实际执行同样的诊断及旧存档操作。C页面事件与HTML生成以轻量document适配器执行真实模块，属于Node行为验证；没有浏览器渲染或公网发布结论。

## 只读安全复核

| 范围 | 观察及限制 |
| --- | --- |
| state引用归属 | v14-state真实SQL同时约束ID、user_id、course_id；评估还核对mode、实际input、stale。外账户引用在集成场景中被拒绝。失败运行可以留作故障记录，D的caseEvidence以succeeded且当前配对为核查通过前提。 |
| 报告重试竞态 | startReport以enrollment.revision及90秒租约抢占，合并在途重试；finishReport按token+evidence_version+running状态做SQL guard，报告插入/失效/作业完成同一batch，不替换state_json。有效证据变化增加version并取消旧token。此项为源码复核，未重复A的竞态/容量故障单元测试。 |
| 草稿隔离 | 服务端按账号/课程读取；草稿不进入messages。成功发信仅在服务器草稿仍等于发送文字时清除，避免清掉别页新稿。C+D局部保存、账户导出、显式退出及直接身份替换均已通过。 |
| HTML | C的活动、探索、作品页用真实API攻击文本验证通过。D新增evaluation/feedback/prototype位置使用esc，预览动态赋值用textContent，对话Markdown先转义，未发现这些新增位置直接拼入未转义用户文字；D部分是源码复核。 |
| 权限与生产 | 独立集成场景未调用管理员写接口、生产服务或真实模型。认证、CSRF、教师/题库权限测试没有另行复制；本次按主审要求执行一次全仓verify，包含其既有隔离回归，103/103通过。 |

## 验证命令

使用Node24，在项目根目录执行：

```sh
node --check tests/platform-v14-integration.test.mjs
node --test tests/platform-v14-integration.test.mjs
node scripts/verify.mjs --all
```

语法检查已通过。完整集成测试第五/六/七轮均退出码0、20/20通过；最终共享源码全量verify退出码0、103/103命令组通过。本结论限于实际执行的自动验证范围。

## 已发现问题的恢复记录

| 问题 | 最初证据 | 最新状态 |
| --- | --- | --- |
| 场景ID/数量不一致 | A只收introduction/day1..day5且最多6项，C/D保存B具体scene.id；真实API422 | 第三/四轮通过 |
| 练习/作品8000与6000边界 | 第二轮从真实页面读取的两个8000字边界经API均422 | 第三/四轮页面边界保存通过 |
| 免修用户结课显示正在学习 | 已有五日和后测但lessonIds=[]，C仍要求全部已读 | 第四轮通过 |
| 新缓存跨身份残留 | 第二/三轮实际setSession换到B仍保留A探索/练习/作品草稿；显式退出当时已通过 | 第四轮通过 |
| 第4天五类门槛缺失 | 第三/四轮仅一条evaluationCases仍submit成功；主审明确了真实配对、核查与旧记录保留要求 | 第五轮缺一类422、五类含revise/blocked提交成功、旧已提交保留，全部通过 |

首轮13计数10通过/3失败；第二轮18计数11通过/7失败；第三轮19计数15通过/4失败；第四轮19计数17通过/2失败；第五/六/七轮20计数20通过/0失败。计数均包括父测试，没有跳过或弱化失败断言。

曾尝试直接通知主代理，但本会话的send_message_to_thread拒绝向native ancestor发信。主代理随后确认已读取并向A/C转发风险，要求继续更新本文、不用聊天工具发信；已遵循。

## 待验证与交接

- 本集成范围内所有已发现问题已修复并通过。后续相关源码改变需重跑，不把第七轮副本结果扩展到未测版本。
- D真实浏览器的草稿、反馈、五类操作及视觉；C完整新用户/回访用户浏览器旅程。
- 最终共享源码全仓回归已由本QA执行并通过。托管D1迁移、公开部署和真实模型质量验收由主代理负责。
- 未提交、推送、合并或发布；保留其他代理文件及所有未提交内容。每轮结束关闭独立SQLite、删除该轮运行/构建副本，只保留自有文本日志和哈希记录。
