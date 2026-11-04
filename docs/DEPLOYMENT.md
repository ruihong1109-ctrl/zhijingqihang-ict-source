# v12 部署与协作交接

更新：2026-10-11。具体线上版本、验证范围见 `PLATFORM-VALIDATION.md`。

## 两条地址，一套学习档案

- 主站：`https://first-shift-academy.ruihong1109.chatgpt.site/`。
- 简历入口：`https://first-shift-pm-lab.ruihong1109.chatgpt.site/`。
- 主站维护页面、Sites 登录、D1 和模型接口。旧入口仅通过 HTTP 302 转向主站，不复制用户数据或密钥。
- 旧路径中的 `run`、`new` 查询参数不传到新平台；它们属于旧版浏览器体验。新版进度以登录账户为准。
- GitHub 保留代码；本地 SQLite 与线上 D1 分开，不自动同步。

## 同事接续开发

1. 克隆私有仓库，检出 `codex/platform-v12`，先阅读 README、AGENTS 和接口契约。
2. 在本人环境建立忽略的 `.env`，按 `.env.example` 配置。不要将密钥发送到 PR 或聊天正文。
3. 用 Node 24 启动 `server-platform.mjs`，从本地新账号验证修改。
4. 完成后运行 `node scripts/verify.mjs --all`，提交独立分支和 PR，由同伴审核。
5. 网站部署独立于 GitHub Actions，推送 Git 不会自动更新站点。

## 发布新版

1. `node scripts/prepare-platform-hosting.mjs` 将平台页面和服务复制进 `hosting/`。
2. 在 `hosting/` 依照 Sites skill 的正式源代码同步、构建、保存版本和部署流程执行。
3. 继续使用 `hosting/.openai/hosting.json` 中的新站 ID，禁止为了更新而重复创建站点。
4. 服务端保留 `AUTH_MODE=sites`、`DEEPSEEK_API_KEY`（机密变量）和 `DEEPSEEK_MODEL=deepseek-flash`。环境配置保存后需要重新部署使其生效。
5. 数据库使用追加迁移。现有初始迁移和修订记录迁移应保留，不对空 ORM 占位结构自动生成删表迁移。
6. 验证匿名首页、登录、文档保存/恢复、真实 Agent 工具调用、角色上下文和任务提交；检查未登录访问私人接口返回401。
7. 记录版本、环境修订与验证结果。正文不能以“密钥已配置”代替“实际模型已调用成功”。

## 旧入口与回退

- 根 `.openai/hosting.json` 保留旧站 ID，新站 ID 只在 `hosting/`。
- `node scripts/prepare-legacy-redirect.mjs https://first-shift-academy.ruihong1109.chatgpt.site` 仅准备旧入口源码，不自动发布。需按 Sites Worker ESM 正式构建配置适配，再使用旧站原 ID 部署。
- `main` 提交 `7ee0388` 保存 v11。需要回退时从该提交取回旧版源码并对原站部署，不删除新版 D1 或 Git 分支。
- 若只回退新平台某次改动，应使用新站上一已验证版本，并核对数据库迁移兼容性。

## 当前边界

AI 产品经理课程已经实现核心学习与实训流程。其他职业有介绍和课程结构，开放状态如实标注。教师复核与课程修订有服务端基础；班级排课、批量课程管理、可视化发布和账户自助删除尚未开放。
