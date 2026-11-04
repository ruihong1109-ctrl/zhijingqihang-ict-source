# v16 官网线交接

日期：2026-10-14。分支 `codex/v16-official-visual`，共同基线 `46801eba1a72691753bdf408aa8f4702208bab70`。本线完成本地官网改版供统筹审阅；未推送、未合并main、未发布、未操作生产数据库。

## 改动

- `dist/platform-welcome.js`：仅重做renderWelcome正文；首屏明确大学生AI职前教育/岗位实训，原创DOM校园助手工作示意，四痛点与解法配对（第二项为岗位方法训练缺口），按需知识/实战/作品流程，讨论/交付/评审说明与FAQ。
- `dist/platform-welcome.css`：新增v16官网局部类与响应式规则，保留暖白/深绿系统。
- `docs/v16/visual/RESEARCH.md`、`ACCEPTANCE.md`、本文件：研究、素材来源、验收与整合说明。

三个纯渲染导出签名保留。renderLearningHome与renderOnboarding代码原样；没有新增后端、路由、数据结构、存储、课程状态或依赖。`#/login?next=home`、`#v15-how-it-works`及所有原动作属性保持。新类`v16-welcome`只用于公开介绍，未影响账户/引导样式。

## 本地运行

需Node24在PATH（本机也可用Codex bundled Node）。在本工作树运行：

```sh
PORT=4426 node server-platform.mjs
```

页面 `http://localhost:4426/platform.html`，本工作树独立SQLite `.tmp/platform.sqlite`。本线不读取原仓库.env/数据库，没有模型密钥；页面保留真实“Agent模型暂未配置”提示。该环境可检验入口/存储/文档流程，不能作为真实模型调用或生产运行证据。

验证：

```sh
node scripts/verify.mjs --all
node --test tests/platform-welcome.test.mjs tests/platform-entry.test.mjs
```

## 本地证据

以下为相对本工作树的本地产物，均被忽略、不提交Git：

- `.tmp/official-visual/round1-{1440,768,390,320}.png`：同一首轮的完整页面截图。
- `.tmp/official-visual/round1-measurements.json`：4宽度均scrollWidth=innerWidth。
- `.tmp/official-visual/round2-{1440,390}.png`：统筹指定第二痛点修正后的最终确认。
- `.tmp/official-visual/click-checks.json`、`account-home.png`：实际点击与账户空状态。
- `.tmp/official-visual/entry-tests.txt`：28入口/渲染测试通过。
- `.tmp/verification/all.json`：主代理独立全量验证，108/108 command groups通过。

第一轮桌面/手机统一检查；主代理复用同批截图验收，无阻塞视觉问题。按统筹需求一致性修正第二痛点后，仅第二轮1440/390确认更新文案，随后停止视觉检查。Browser仅使用本线创建的标签页；viewport临时覆写已reset。独立点击与剩余范围见ACCEPTANCE。

## 统筹整合

可cherry-pick本线代码与文档，不需公共文件接线。介绍页现在只宣传当前已开放AI产品经理/校园助手。若资讯助手经过冻结与上线验收，统筹另行将项目示意替换为其真实运行界面，并同步FAQ/可用性表述；不能单凭本线提交标为资讯上线。

整合后由统筹准备托管资源、部署同一主站、验证旧简历跳转与生产账户兼容。本线不承担发布、真实模型/调度、新资讯项目或完整五天回归结论。
