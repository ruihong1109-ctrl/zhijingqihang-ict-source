# 职境启航：完整源码交付与复现

产品：职场前传——AI情景式职业体验平台。

此版本保留完整产品前端、Node 后端、真实 SQLite 持久化、角色提示词、模型调用、数据库结构、迁移脚本和测试。v16 产品工程来自团队当前开发版本；华为 MaaS 适配整合自此前参赛工程。历史入口与托管适配源码一并保留。

## 独立运行

准备 Node.js 24 或更高版本。在源码根目录执行：

```sh
npm run setup
```

这会从空密钥模板生成本地 `.env`；已存在的文件不会被覆盖。选择一种模型服务，填写使用者自己的密钥：

```dotenv
# 使用华为 MaaS 时填写此项，DeepSeek 项可留空。
HUAWEI_MAAS_API_KEY=
HUAWEI_MAAS_MODEL=deepseek-v4.1-flash-1017
HUAWEI_MAAS_ENDPOINT=https://api.modelarts-maas.com/v2/chat/completions

# 使用直接 DeepSeek API 时，将上面的华为密钥留空，填写此项。
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
DEEPSEEK_BASE_URL=https://api.deepseek.com
```

华为密钥非空时优先使用华为 MaaS。模型名称须是使用者账号已开通且当前适配器支持的模型；可选名称见 `platform/model-provider.mjs`。密钥只在服务端读取。缺少密钥时，模型功能明确返回配置未就绪，不会生成假回复。

```sh
npm run config:check
npm start
```

打开 `http://127.0.0.1:4319/platform.html`。核心本地服务使用 Node 内置模块，无需先安装托管目录的依赖。第一次运行会创建本机独立数据库 `.tmp/platform.sqlite`，不连接作者的学习数据库，也不携带作者的账号和学习记录。端口可在 `.env` 的 `PORT` 修改。

在本机注册自己的测试账号，按以下路径验证：选择岗位、进入项目、与 AI 带教/同事交流、提交作品、刷新查看保存记录。真实模型调用产生的费用由使用者自己配置的服务账号承担。`config:check` 仅检查配置格式，不调用模型。

## 文件位置

| 目录/文件 | 内容 |
| --- | --- |
| `dist/` | 已纳入版本控制的可运行前端源码、样式、教学情境及素材；此目录不是应删除的临时构建目录 |
| `platform/` | 账户、角色、项目、工具、作品、资讯助手与服务端模型逻辑 |
| `platform/schema.sql`、同目录 SQL | 数据库结构与迁移；空数据库由本地服务初始化 |
| `server-platform.mjs` | 独立 Node/SQLite 服务入口 |
| `.env.example` | 全部密钥为空的配置模板 |
| `tests/`、根目录 `test-*.mjs` | 测试与固定教学样例，测试模型调用采用受控响应 |
| `hosting/` | 历史 Sites/Worker/D1 托管源码；独立本地复现不需要它 |
| `netlify-port/` | 现有 Netlify 前端发布与代理适配源码，固定连接旧上游；独立复现使用根目录自带后端 |
| `config/` | 删除个人云资源绑定后保留的配置示例 |

个人 Sites 绑定文件未包含在源码包。需要自己的 Sites 部署时，将 `config/sites-hosting.example.json` 复制为 `hosting/.openai/hosting.json`，填入自己的资源绑定后再按 `hosting/README.md` 构建。该文件被 Git 忽略。源码包含华为 MaaS 接入，不将本地 SQLite 运行描述为已完成 ECS/RDS 部署。

## 完整性和隐私

提供可复现功能的源码与数据库结构；不提供私人 `.env`、API Key、登录令牌、数据库实例文件、真实学习记录、运行日志、浏览器会话、账号绑定、依赖缓存或 `.git` 目录。数据和账号由使用者在自己的机器上新建。不要将本地 `.env` 放回比赛压缩包。

在 Git 工作副本中，可运行：

```sh
npm run source:check
npm test
```

`source:check` 检查已纳入 Git 的文件，只报告文件名、行号和风险类型，不显示疑似密钥值。`npm test` 执行源码约定的完整回归，不使用作者的真实模型密钥。

## 生成比赛用代码 ZIP

从已提交且无未提交源码修改的工作副本执行：

```sh
npm run source:package -- /目标目录/职场前传_完整源码.zip
```

生成的 ZIP 以 `03_完整源码/` 为顶层目录，同时输出 `.sha256` 校验文件及记录 Git 提交号的 JSON。把该目录放到比赛总包中，与报名表、需求文档、技术设计和视频并列。代码包只包含确定提交中的文件；本地私密配置和数据库不会进入归档。

完整源码按原有授权与第三方许可证使用，字体等资源的许可证随源码保留。
