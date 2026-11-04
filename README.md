# 职场前传——AI情景式职业体验平台

职境启航团队的参赛源码。包含可交互前端、Node 服务端、SQLite 数据结构与迁移、角色与工具逻辑、华为云 MaaS / DeepSeek 模型接口，以及测试和托管适配源码。

[下载参赛源码 ZIP](https://github.com/ruihong1109-ctrl/zhijingqihang-ict-source/archive/refs/tags/ict-submission-20261104.zip) · [给队友 AI 的下载打包指令](docs/DOWNLOAD-FOR-SUBMISSION.md) · [完整运行与配置说明](docs/ICT-SOURCE-DELIVERY.md)

## 本地启动

需要 Node.js 24 或更高版本。在源码目录执行：

```sh
npm run setup
```

在自动创建的 `.env` 中，选择填写使用者自己的 `HUAWEI_MAAS_API_KEY` 或 `DEEPSEEK_API_KEY`。两者均填写时，代码优先使用华为 MaaS。密钥只保存在自己的服务端环境，不要提交到 GitHub 或打包到比赛材料。

```sh
npm run config:check
npm start
```

打开 http://127.0.0.1:4319/platform.html。应用自动创建独立的本地 SQLite 数据库；角色对话使用所配置的真实模型服务。`config:check` 只检查配置，不调用模型。

## 源码结构

- `dist/`：纳入源码的前端页面、交互、样式和素材，需保留。
- `platform/`：服务端业务、AI 角色、模型适配、数据库结构及迁移。
- `server-platform.mjs`：本地服务入口。
- `tests/` 与 `test-*.mjs`：自动测试。
- `.env.example`：不含实际密钥的配置模板。
- `hosting/` 与 `netlify-port/`：历史托管适配代码。独立复现使用根目录的本地服务。

## 验证和打包

```sh
npm test
npm run source:check
npm run source:package -- /目标目录/职场前传_完整源码.zip
```

最后一条命令在 Git 克隆目录运行，生成以 `03_完整源码/` 为根目录的源码包、SHA-256 和提交号记录。比赛总包另需放入报名表、需求文档、技术设计和演示视频。

本仓库是参赛源码快照。现有代码可通过自己的密钥接入华为 MaaS 或 DeepSeek；本地独立运行采用 SQLite，云端资源需由使用者按部署说明自行配置。
