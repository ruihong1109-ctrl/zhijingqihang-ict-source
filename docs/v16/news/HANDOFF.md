# 案例线交接：AI资讯助手与定时简报

2026-10-14。本线从 `46801eba1a72691753bdf408aa8f4702208bab70` 建立独立 Git worktree，分支 `codex/v16-news-training`。本地完整实训与真实定时验收完成，代码由统筹整合及发布；当前未公开发布。

## 成果入口

- [竞品与仓库研究](RESEARCH.md)：AIHOT候选、三家官方任务能力、真实界面观察、未登录与未执行范围。
- [PRD参考](PRD-REFERENCE.md)：原创教学结构；本人飞书PRD本次无法访问，已读数量为0。
- [资讯与调度接口](BACKEND.md)：白名单来源、模型协议、任务配置、迁移、预算、取消、租约、宽限和容量。
- [连续实训](TRAINING.md)：十步骤因果图、角色上下文、方案分支、数据字典与UI测试。
- [教学数据](teaching-data/manifest.json)：固定seed16014，120人、3537事件、1148次访问；JSON、CSV与指标分母一致。

## 本地运行与入口

需要Node24及现有服务端DeepSeek配置。密钥只由环境提供，不进入代码、浏览器或交接包。

```sh
NEWS_SCHEDULER_ENABLED=true node --env-file=.tmp/platform.env server-platform.mjs
```

该命令的env文件应由统筹在自己的忽略目录配置；本线没有复制密钥。默认服务器端口4319；`PORT`可另设。案例入口 `/platform-news.html`，合法登录目标 `/platform.html#/news-training`。新用户完成或跳过原三步引导后回案例，已有用户沿用平台账户。页面提供返回项目实训与我的学习。

本地ticker默认每15秒扫描，明确启用后才运行。HTTP服务停服先等待ticker完成当前轮次，再关闭自建数据库。独立CLI使用 `scripts/news-scheduler.mjs --db .tmp/platform.sqlite`；不要把本地ticker当成公网调度已启用的证据。

## 整合边界

核心检查点`bb9dfda`，平台接线`5dc66d0`，按顺序整合；最终验收增量仍待写入。五个共享文件写集已释放给统筹，本线后续不再修改。平台接线只有以下五个文件及两份集成测试：

|文件|改动|
|---|---|
|`platform/api.mjs`|既有会话、同源、CSRF之后，将`/news/*`交给资讯或训练处理器；`user`由`requireAuth`注入|
|`platform/local-db.mjs`|仅本地初始化追加`news-schema.sql`和`news-training.sql`|
|`server-platform.mjs`|可配置ticker及等待关闭；未启用时不运行|
|`dist/platform-entry.js`|唯一新增安全目标`news-training`，保留拒绝外链/遍历/认证循环|
|`dist/platform.js`|登录与引导完成后，`news-training`定向同源独立案例页|

原校园助手`ai-pm`的课程、文档、进度、Agent、成果与历史含义保持原样。资讯数据使用独立`news_*`表，caseId=`ai-news-assistant`；UI与服务端均按当前账户隔离。统筹另外负责课程目录、`/learning`、`/export`汇总、公开版本号、Hosting迁移与主站入口。

前端实际导出 `mountNewsTraining(root,{request,session})`、`createNewsClient({request})`、`renderNewsApp(model)`；独立页面会自动挂载。此交付没有名为`mountNewsWorkspace`的导出，不应猜测调用。当前建议先使用完整独立页及同源回跳。

## 迁移与服务端导出

两份幂等DDL：`platform/news-schema.sql`与`platform/news-training.sql`。统筹在隔离D1副本验证后追加生产迁移，保留已有数据库；HTTP处理器不执行生产迁移。

```js
handleNews(request, env, {user: authenticatedActor})
handleNewsTraining({request, path, env, user: authenticatedActor, input})
runNewsScheduler({env, now: new Date(), limit})
startNewsScheduler({env, intervalMs, onError}) // 返回可await的stop()
```

训练`GET/PUT /news/training-state`、`POST /news/training-review`、`POST /news/training-submit`；精确资讯/任务路由见BACKEND。草稿revision冲突返回409；角色对话、运行和不可变提交快照由服务端保存，客户端不能伪造完成记录。提交返回`submission`和`submissions`，修订保留旧回执。

## 托管调度待统筹接线

统筹已核实Sites云端触发器最低每小时一次。建议实际承载器配置scan60/grace120，批次容量由托管执行预算决定，最多20。一次批次内逐任务重算领取时间和完整120秒租约。来源读取与模型调用有独立超时；大批次可能超过托管请求时限，应从小批次实际验收再扩容。

公开承载器实际启用之后，才能设置`NEWS_SCHEDULER_ENABLED=true`、正确kind和扫描周期。UI展示无积压延迟估计；积压和失败会增加等待，不能宣传08:00分钟准点推送。默认只存站内简报，不发送邮件、短信或第三方消息。统筹尚未发布时保留`configured=false`。

## 验证范围与已发现问题

独立SQLite与synthetic测试账户下验证；没有修改生产用户或真实题库。自动协议测试使用可控外部feed/model夹具，SQLite事务、状态、接口和调度逻辑真实运行；另有公开RSS、真实模型、浏览器和墙钟验收。

- 全量命令 `node scripts/verify.mjs --all`，首次、引用修复后及主代理最新复核均117/117组通过；修复后的Sites正式构建退出0。
- 真实浏览器已走过登录/引导、资讯原文、数据/反例、竞品、方案与PRD、三种模型角色评审、走查、GUI编辑、暂停、删除与作品阻塞检查。
- 390/320窄屏没有横向溢出；读取失败与模型失败保留输入，版本冲突可导出后合并。
- 真实手动执行成功；第一次11:44香港墙钟任务失败为`SOURCE_REFERENCE_INVALID`，旧记录保留。根因是模型完整`citedItemIds`正确，正文缩写来源ID。修复改为服务端生成引用，唯一别名可规范，未知/歧义ID与自创URL继续拒绝。新增真实响应形态及跨作者同slug回归。
- P0未复测且缺当前作品评审时，正式提交实际返回422，没有假回执。14:10第二次到点仍来源校验失败，旧记录保留；14:19使用已核对源码hash的新进程，实际14:19:00.292启动、14:19:04.958完成`succeeded`，有真实DeepSeek模型与原文工具轨迹，站内简报正确保留1条资讯并标不足。没有推进教学时钟或改due时间冒充执行。
- 14:29跨真实应执行窗口：暂停任务与已删除任务均无新增run，证明控制动作会影响后台执行，见[负向墙钟记录](acceptance-evidence/negative-wallclock.json)。
- 当前作品revision28经真实带教复评后正式提交，回执`77426196-8a66-426f-8546-93b983049aed`；随后修改为revision29并实际刷新，八份文档、新草稿及旧提交回执均保留，见[修订恢复记录](acceptance-evidence/portfolio-recovery.json)。revision29是继续修改的草稿，没有假称已重新提交。
- [本地运行摘要](acceptance-evidence/local-summary.json)包含真实手动/定时成功与失败、模型用量及角色评审版本；[正式提交截图](screenshots/portfolio-submitted.png)和[390视口研究截图](screenshots/mobile-research.png)已视觉检查。窄屏证据为浏览器视口测试。

完整实测顺序为：登录与导览回跳 → 带教入场 → 原文试用和真实资讯摘要 → 数据/访谈反例 → 竞品观察 → 方案选择与PRD → 三角色真实评审 → 可复现问题/P0 → GUI编辑/暂停恢复/删除 → 真正到点成功及负向跨窗 → 作品反馈 → 正式提交 → 修订及刷新恢复。原案例兼容、两账户隔离、CSRF与版本冲突另外由真实SQLite集成测试覆盖。

研究快照保留官方链接、访问日期与HTTP状态；三份文本只规范行末空白，原始hash在`research-evidence/normalization.json`，未处理下载件留本地`.tmp/research-originals`。原始源码、私密env、SQLite、会话凭据和后台日志不进入代码包。

## 仍需说明的范围

AI Hot与Workbody口述对应未唯一确认，已交候选及理由；本模块原创实现，没有照搬未确认仓库或品牌。飞书资料因CLI/连接器不可用未读取。真实来源限arXiv AI与Hugging Face公开博客，适合AI论文和开源动态，不能代表全部AI产业新闻。资讯不足会保留窗口和实际来源，不用旧内容凑数。教学模拟数据不能当作市场调查或线上效果。
