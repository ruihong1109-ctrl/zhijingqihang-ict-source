# v16 首次公开发布回执（2026-10-14）

最新状态：Sites16/环境6已发布；云端自然调度和公开主流程已验收。下文按时间保留发布过程，旧段落中的待接通并非当前状态。最新部署见末节，自然执行证据见CLOUD-SCHEDULER-ACCEPTANCE.md。

|字段|值|
|---|---|
|主站|https://first-shift-academy.ruihong1109.chatgpt.site/platform.html|
|旧简历入口|https://first-shift-pm-lab.ruihong1109.chatgpt.site/|
|本地源码|42d27e2c434084071e0c23286147dbbea3cdf739|
|云端源码|7e44b5126d2015a43697690d398905a57cea4f8f|
|Sites版本|11|
|保存版本|appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_519b86e210948191a05223373072c1b2|
|部署|appgdep_6acf4e2420cc819191abd470bd222679|
|终态|succeeded|
|环境修订|5|
|受众|public|
|迁移|0000—0005一致，追加0006，DB已有11张news_*表|

部署包185个文件哈希一致；实际应用62个业务/路由/迁移文件，保留宿主框架与认证适配。原账号、DB、模型机密和旧站保留。

统筹Browser从旧域名/apprentice?new=1进入，实际跳转主站/platform.html，v16介绍页和立即体验→登录页正常。截图.tmp/v16-public-welcome.png。公开登录后完整流程仍待核验。

## 后台接线状态

原生has_mcp=true；官方插件已建立plugin_asdk_app_sites_32a7cad7da4481918b116b505a4b1c7d。发布聊天未暴露工具，需要连接该插件。当前NEWS_SCHEDULER_ENABLED=false、owner白名单未配置、linked automations=[]，没有云端自然运行证据。保持默认拒绝，继续连接和验证；不得将本次发布称为定时功能完整上线。

此版本还不是视频最终冻结版本。另有评审文字折叠与读屏名称小补丁正在本地制作，尚未发布。


## 评审可读性补丁：Sites12

2026-10-14 17:57 原发布聊天返回成功终态：
- 版本ID：appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_5cf40518ccdc819199cc09f41ab87f06
- 部署ID：appgdep_6acf519b2cb4819183eb18c259c0b6ea，succeeded。
- 云端源码：1a7fce94d0c263f5a0ba39cc928035da9119e85a；本地对应6056104。
- 环境修订5未变，后台调度仍关闭。
- 仅两文件：public/platform-news.js、public/platform-news.css，manifest 2/2匹配。
- 本地124/124组检查、Sites构建r7及实际长评审展开检查通过。截图.tmp/v16-review-expanded.png。
- 公开注册、三步引导、岗位介绍、资讯试用、文档保存、真实带教评审、任务预览确认、人工运行与暂停刷新已逐项验收。完整作品提交与补丁在线呈现继续核验，尚未冻结视频版。

## 18:04 公开用户路径验收

独立新用户已完成注册至提交与个人学习中心恢复；8份文档、2次真实评审、版本19回执已核。详见PUBLIC-ACCEPTANCE.md。Sites12评审折叠与段落样式亦已在公开页读回。本站插件已获用户当场批准并完成OAuth连接，详情页显示管理/在聊天中试用；后台接线仍进行中。

## 同版本工具同步刷新

2026-10-14：按Sites官方重发布机制，对同一Sites12保存版本与env5执行一次重新部署。部署ID `appgdep_6acf555397c88191b03a6191732789ab`，终态`succeeded`、`has_mcp:true`、`failure_message:null`。未更改源码、用户数据或旧站。该回执没有工具列表同步明细，发布聊天仍未暴露调度工具；不能据此认定工具调用已成功。后台继续关闭，独立新聊天只读诊断继续。

## Sites13：仅增加MCP安全诊断

版本ID `appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_fc14c2ebdb448191ad711cdf14b563d8`；部署 `appgdep_6acf583a9f308191b39d320a51eafca6`，终态`succeeded`。云端源码 `6a430aba45a259ae9b74b92fa02306fb72164c49`，env5未改。仅两文件诊断补丁，产品页面与数据不变。18:24:16同步实际发现_meta被拒绝，详见MCP-DIAGNOSIS.md。后台继续关闭，修复与自然运行验收待续。

## Sites14：工具发现兼容修复

2026-10-14 18:33:02，版本 `appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_31f37ac70fc08191aa9f312a94632ca4`、部署 `appgdep_6acf5a4e502881919eb1ef27d07e23cd`，终态 `succeeded`；云端源码 `f10afb75c627d477d1b2423b79b20f08b364916f`，环境5未改。本地对应 `6c11651`。仅MCP处理文件修复，保留页面、数据库与原链接。

原生同步日志确认 `server/discover` 和 `tools/list` 均返回200、无RPC错误，后者实际返回3个工具；独立设置页刷新工具不再报错。原发布聊天尚未载入这三个工具，正在独立新聊天核验。owner白名单、启用环境与自然调度仍待接通，不将发现成功写成自动执行成功。

本地126/126组检查与Sites构建r9通过；协议元数据用例4/4通过。公开用户路径沿用Sites12验收，本次未改变前端。

## Sites14 / 环境6：后台调度已接通，等待自然验收

原发布聊天已实际调用本站identity工具，精确身份仅写入原生owner secret。部署 `appgdep_6acf5cbb43bc81918f2ad88f46d6cd7d`，同一Sites14源码、环境修订6，终态succeeded。

官方关联调度 `Automation_c72b9a3c4cf08191a3df3191a854b443`，已启用，每小时；首轮保存的计划时间为2026-10-14 18:50香港时间，回执next_run_time暂为null，不能以计划替代执行。预检前原生只读确认仅1条暂停任务、无活动到期任务；limit=1人工预检claimed/completed/failed/skipped均为0，随后status成功，scheduled累计为0。首次status曾报-32603，随后成功，尚未确认首次错误原因。

统筹通过公开GUI将唯一隔离验收任务改为每天18:48，预览确认后仍暂停，再明确恢复。当前启用且下次2026-10-14 18:48；已离开实训页，未点击立即试运行，等18:50自然扫描证据。未改学生文档或提交历史。

### 首轮权限问题与重新安排

原生调度在18:45:51产生运行指令，早于原保存18:50计划；tick等待逐次授权，随后拒绝，未执行成功。调度于18:46:55暂停，暂停原因原生回执未说明。不得将原计划写成自然执行结果。

用户明确允许仅本站插件改为低风险自动运行；统筹已在设置页更改，并重新打开确认“允许低风险操作”。原调度已恢复，exact_schedule，首轮保存为19:00香港时间、随后每小时（官方读时18:56:02，间隔3分58秒）。next_run_time仍null，待实际回执。未手动tick、未创建重复调度。

## Sites15：异常恢复与简报易读性修复

2026-10-14 19:10:21，版本appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_4b23f4f65f708191b011f772cbe5967d；部署appgdep_6acf631289208191a135f41ca1ec2ab5，succeeded，环境6。云端提交f2bd9bc6991c08b8fc038fc41453e0bd0478b2da；本地2dd434c。仅public/platform-news.js变更，SHA256为4ceec3979e6a7339b417a920498e4f64ead88821d90818695561ba83b2e6abd2。原用户、DB、MCP、每小时调度和旧站保留。

统筹在公开页核对：简报默认短预览，真实点击可展开/收起全文，来源保留；测试任务保持暂停，原v19作品保留。已退出合成账户，旧域名/apprentice?new=1仍跳转主站访客介绍页。截图public-acceptance/scheduled-brief.png已实际查看，无裁切或横向溢出。

自然调度已于Sites14/env6验证，详见CLOUD-SCHEDULER-ACCEPTANCE.md；Sites15只改前端。旧的“未接通”段落均为过程记录。


## 服务端边界修复：Sites16

- 本地提交：f572276；云端源码：9188836327961b48f5ec549acacaa1b80c162378。
- 版本：appgprj_6acafc00f3888191864b6e27b2ee661d~appgver_99dddb314e708191ad9dc3dd4f478b8d。
- 部署：appgdep_6acf6794e95c8191a3832b8301eab773，终态 succeeded，环境6，完成时间2026-10-14 19:29:34香港时间。
- 仅更新 runtime/platform/news-store.mjs、runtime/platform/news-agent.mjs。确认操作记录与任务变更原子提交；预算等待后重新检查取消。
- ZIP 8045字节，SHA256 68832b4441ea0d5d915017858b5bbab4f74bc951aaeb8405712dffb0d8899496。两文件哈希分别为38011d67a6f42c2cd5d577b1e62f64347a8fd33d481da91b5f11d5798e026508、2ab5fa12c90ce3e04c5cf0b96ad4d0a1d8b59cc3bab54db0f5a029d1a6b69744。
- 本地126/126命令组、构建r12及发布端正式构建通过；公开主站介绍页与旧/apprentice?new=1跳转重新核验正常。边界故障证据见BOUNDARY-ACCEPTANCE.md。
- 未改环境、迁移或旧站，公开受众、MCP与每小时调度保留。本次未手动调用tick或模型。19:00自然调度证据对应Sites14，完整公开用户流程见PUBLIC-ACCEPTANCE.md。
