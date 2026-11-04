# 给队友 AI 的源码下载说明

公开仓库：https://github.com/ruihong1109-ctrl/zhijingqihang-ict-source

固定标签：`ict-submission-20261104`。此仓库可匿名下载，不需要作者的 GitHub 或模型密钥。

可以把下面的话交给负责打包的 AI：

> 请从公开仓库 `https://github.com/ruihong1109-ctrl/zhijingqihang-ict-source` 下载固定标签 `ict-submission-20261104`，用独立临时目录克隆，记录完整提交 SHA。阅读根目录 README 和 `docs/ICT-SOURCE-DELIVERY.md`。使用 Node.js 24 或更高版本运行 `npm run source:check`，然后运行 `npm run source:package -- <我的目标目录>/职场前传_完整源码.zip`。解压 ZIP，把 `03_完整源码` 放进比赛材料总文件夹，与报名表、需求文档、技术设计和视频并列。保留现有材料。确保前端 dist、后端 platform、数据库结构与迁移、README、配置模板、测试和素材齐全；不要带入 .git、真实 .env、密钥、数据库实例、日志、node_modules、浏览器状态或个人云资源绑定。打包不需要模型密钥或付费调用。如果我要运行演示，再运行 npm run setup，让我自行在本地 .env 填写自己的 DeepSeek 或华为 MaaS 密钥。完成后报告提交 SHA、压缩包 SHA256、检查结果和路径。不要代我提交比赛网站。

```sh
git clone --depth 1 --branch ict-submission-20261104 https://github.com/ruihong1109-ctrl/zhijingqihang-ict-source.git first-shift-ict-source
cd first-shift-ict-source
npm run source:check
npm run source:package -- ../职场前传_完整源码.zip
```

也可以直接下载 [固定版本 ZIP](https://github.com/ruihong1109-ctrl/zhijingqihang-ict-source/archive/refs/tags/ict-submission-20261104.zip)，解压后将根目录改名为 `03_完整源码`。
