# 公开研究证据索引

采集：2026-10-14。只读研究，未发布。来源链接、HTTP状态、采集时间见 source-manifest.json；GitHub候选metadata及快照时间见 github-candidates-summary.json。文件完整性见 checksums.json。

三份公开文本仅清除了行末空白以通过代码包格式检查；正文内容与来源不变。`normalization.json`记录原始与规范化文件的字节数和SHA256；未经处理的下载件另保存在当前工作树`.tmp/research-originals/`。

## 分类

- `*__metadata.json` / `*__root.json` / `*__README.md`：GitHub作者公开仓库快照，不等同本项目采用或用户原指确认。
- `aihot-license.txt` / `aihot-package.txt` / `aihot-architecture.txt` / `aihot-docker.txt`：最强候选公开许可与运行配置。未安装、未启动，不能声称候选功能实测通过。
- `newsroom-package.txt` / `aihot-site-package.txt`：另外候选的公开脚本与依赖。小候选README许可与package字段冲突已在研究正文列明。
- `workbuddy-*.html`：官方公开静态页面，HTTP200。
- `chatgpt-tasks.html` / `perplexity-tasks.html`：shell请求HTTP403的响应，**不是文档正文**。官方正文通过web工具读取；正文链接与能力摘要在上级RESEARCH.md。没有绕过403重试。
- `browser-observations.json`：脱敏界面观察，明确登录与未执行边界。ChatGPT曾看到已登录配置；没有创建任务，管理/执行未实测。
- `chatgpt-page-error-observed.jpg`：仅错误页，没有个人侧栏/标题/账户姓名；不能充当配置或执行失败截图。
- `perplexity-unauthenticated-entry.jpg` / `perplexity-login-required.jpg`：未登录公开页及登录要求，无个人任务或账号信息。
- `workbuddy-public-landing.jpg`：公开官网首屏，页面内产品示范图属于厂商公开宣传素材；不是本用户后台。
- `lark-access-check.json`：CLI不可用，本人PRD已读数量=0；没有使用旧身份，没有保存飞书内部链接或文件。

## 隐私与归属检查

逐张查看四张截图，检查HTML/JSON/文本中个人昵称、私人ChatGPT会话路径、邮箱、飞书内部链接、JWT及凭据字段；没有发现当前用户私密内容。未保存原始ChatGPT AX/DOM，个性化建议不在共享文件中。本轮没有需要迁移到`.tmp/research-private`的文件。代码/API字段中的公开模型配置说明不含真实密钥。

所有浏览器页面是本轮创建的独立tab（1、2、3），已全部关闭，无交付或handoff保留页。截图通过Browser截图接口直接取得，不使用图像编辑或伪造界面。该索引只说明隐私与来源边界，不宣称竞品完整功能已实测。
