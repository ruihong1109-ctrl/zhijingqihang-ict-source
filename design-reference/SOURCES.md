# 网站设计 Skills 来源

检索日期：2026-09-30。使用 GitHub 官方仓库与 API；下载固定提交，保留原许可。

- [Taste Skill](https://github.com/Leonxlnx/taste-skill)，91,328 Stars，MIT；提交 `ce26fc25c0e5e8cab638f883de62d9a86ee5e45b`。官方 skill-installer 下载 `skills/taste-skill` 与 `skills/redesign-skill`。
- [Impeccable](https://github.com/pbakaus/impeccable)，72,677 Stars，Apache-2.0；提交 `0d6b47ea19b63afe15e3f93a44d5d9fbbc6fd275`。整个仓库下载中断，改用官方 Raw HTTPS 下载 `.agents/skills/impeccable/SKILL.md`、本次相关的 `reference` 文档及 LICENSE。当前保存的是设计参考文档包，不是二进制运行环境。
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)，本次核实 131,716 Stars；当前保存的是上一版固定提交 `dcc40ff5133ef78276117db0cc34e7b83cc8aeba`，MIT。
- [UI Skills](https://github.com/ibelick/ui-skills)，9,249 Stars，调研后未安装。

Stars 是仓库整体的指标，不是独立 Skill 的评分。设计取舍见 `design-system/DESIGN.md`。

## 2026-10-02 再次核查与实际应用

通过 GitHub 官方 API 核查仓库整体 Stars：

| 仓库 | Stars | 本地下载与用途 |
|---|---:|---|
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 132,468 | 沿用本地固定版本的布局与可访问性规则 |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | 91,937 | 使用同仓库 Redesign Skill，固定提交仍为 ce26fc2，适用现有原生 CSS |
| [Impeccable](https://github.com/pbakaus/impeccable) | 73,983 | 使用已保存的 operate/typeset/layout/polish 文档，不运行仓库二进制 |
| [UI Skills](https://github.com/ibelick/ui-skills) | 9,316 | 新下载 baseline-ui/SKILL.md、LICENSE、SOURCE.json，固定提交 ebf5f26 |

Baseline UI 用于一处强调色、数字等宽、原生键盘交互、移动安全区、明确的空状态和无多余动画。该项目已有原生 CSS 和 `<dialog>`，沿用现有结构，不引入其面向 React 的组件依赖。不同 Skill 的意见有分歧时，以现有功能、可读性和产品场景为准。
