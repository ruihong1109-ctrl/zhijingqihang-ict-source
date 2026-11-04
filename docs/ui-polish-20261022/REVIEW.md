# PPT布局借鉴与本地验收（2026-10-22）

## 本轮原则
用户提供图片版答辩PPT（实际26页），只借鉴布局与信息组织。用户明确要求保留原深绿、暖白体系；最初蓝白改色已撤回，未发布到线上。全局platform.css、platform-workspace.css、platform-news.css与本轮前版本一致。

## 借鉴与实现
- 第25页：四个模块的清楚入口，落实到学习首页的职业探索、知识学习、项目实训、我的学习；所有入口使用现有路由。
- 第12–13页：左侧档案分类、右侧个人资料/课程/作品内容。桌面采用侧栏，窄屏分类横向滚动。
- 官网：改善标题比例、段落宽度、区块留白与流程结构，保留痛点、教学项目和岗位开放状态。
- 不复制PPT的3000+用户、4.8评分、60+项目等数字；缺少个人资料或学习记录时显示真实空状态。
- 后台、权限、模型、工作台数据及既有保存逻辑保持原实现。

## 文件
- dist/platform-welcome.js / .css：官网与学习首页布局。
- dist/platform.js：learningView与档案渲染辅助函数；档案导航增加上下方向键支持。
- dist/platform-learning.css：新增作用域样式，引用现有品牌tokens。
- dist/platform.html：引入新CSS、更新前端资源版本号。

## 验收
主代理使用独立本地数据库及测试账户，未改线上用户数据。
- 登录、首次引导、跳过导览、学习首页、个人学习档案实际点击检查。
- 个人资料与项目文档从本地服务端保存后刷新读取成功；文档可展开。
- 方向键可切换档案分类。
- 1440桌面、390手机档案与320官网宽度检查，无页面横向溢出。
- node scripts/verify.mjs --all：126/126 command groups passed。
- git diff --check：通过。
- 本地验收环境未配置模型，页面对应提示属实；本轮不重跑模型质量验收。

截图及日志在 .tmp/ui-polish-20261022/；documents-desktop.png为绿色版有记录档案，learning-mobile.png为绿色版空档案。
当前为本地分支codex/ppt-ui-polish-20261022，尚未提交、合并或公开部署。
发布注意：netlify-port/build.mjs只打包Git已跟踪文件；新增platform-learning.css必须纳入跟踪后再打包，避免样式缺失。原Sites同步发布仍须按项目部署约定执行。

## 模型接通补充
2026-10-22 已读取用户此前提供的职场前传专用Key，以权限0600保存在被Git忽略的 `.tmp/ui-polish-20261022/model.env`。4326预览服务已加载该配置并沿用同一qa.sqlite，未清空学习记录。状态接口modelConfigured=true；真实带教请求成功（provider deepseek，model deepseek-flash，run 0f7b570b-44f2-4750-876b-46cda3230ed2）。回执 `.tmp/ui-polish-20261022/model-connection-check.json`。
重启本预览时需使用Node的 `--use-env-proxy --env-file=.tmp/ui-polish-20261022/model.env`，调用createPlatformServer时不要传空env；数据库沿用`.tmp/ui-polish-20261022/qa.sqlite`，端口4326。

## 视频线截图服务恢复
2026-10-22 21:21（北京时间）：原4326进程已退出，现以独立后台进程恢复，沿用原qa.sqlite与model.env。模型/存储状态均为true。真实带教调用deepseek-flash成功，run=d3e88428-9d4c-42c4-bafc-c83b71f9d175。回执见`.tmp/ui-polish-20261022/video-model-acceptance.json`。本地专用截图账号文件为`.tmp/ui-polish-20261022/screenshot-account.json`，权限0600，不得打包或提交。未修改线上部署。

## 资讯读取与调度恢复（2026-10-22）
根因与处理：本机macOS已有127.0.0.1:7897网络代理，原Node预览启动未使用该代理；Hugging Face直连失败，arXiv读取超时，两个来源均失败造成资讯接口502。为本地私有model.env增加HTTP_PROXY、HTTPS_PROXY和NO_PROXY，并以Node --use-env-proxy启动，模型官方API和localhost保持直连。NEWS_SCHEDULER_ENABLED=true启用本地15秒轮询。没有修改全局网络设置、资讯源白名单、线上部署或视频文件。

实际验收：
- GET /api/platform/news/items：HTTP200，20条结果；arXiv与Hugging Face均为success，各解析150条源记录。
- 创建明确到点的验收任务，等待真实时钟触发。运行run_dc00a614-bd98-4050-890e-22b95b93612c于2026-10-22T15:30:08.113Z开始，15:30:15.574Z完成，trigger=scheduled、status=succeeded；deepseek-flash，4条有来源资讯，6005 tokens。
- 验收任务task_38e2d4d3-cad3-4623-8d30-6dfd7fe16566随后通过正常API暂停，避免每天重复执行；任务、运行、简报和旧学习记录均保留。
- 浏览器独立页面核对：站内结果显示真实简报与来源；未配置调度/来源失败提示消失；页面.news-error数量0，console error数量0。
- node --test tests/platform-news-agent.test.mjs tests/platform-news-ui.test.mjs：33/33通过。
- 回执：.tmp/ui-polish-20261022/news-runtime-acceptance.json；截图：news-runtime-succeeded.png。

Netlify交付补充：沿用现有Netlify地址。老师验收要求为中国大陆不使用代理可正常使用。当前本机curl --noproxy '*'直连首页HTTP200（3.21秒），/api/platform/status返回modelConfigured=true、storageConfigured=true；这是本机连通结果，尚不是大陆多网络或完整线上登录/AI工作流验收。本次未重新发布。
