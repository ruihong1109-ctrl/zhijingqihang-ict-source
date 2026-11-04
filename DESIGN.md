# 职场前传 v12 · 平台前台与学习页面

本次范围为 `dist/platform.html`、`dist/platform.js`、`dist/platform.css` 与本文件。平台依照 `docs/PLATFORM-CONTRACT.md` 接口，课程内容来自 `platform-catalog.js`，实训工作台由 `platform-workspace.js` 独立维护。没有修改旧版入口、后台、课程目录，也没有切分支或提交。

## 视觉方向

成熟、简洁的教育科技平台。首页用于认识职业与学习路径，课程详情用于理解产品、目标、每天的工作与产出，微课用于阅读和练习，学习中心用于回看账户记录。平台前台与办公工作台使用不同的页面结构。

首页使用文字与现有办公室图的双栏首屏、一门精选课程、顺序学习路径和问题简报示范。其他页面以开放行列、分隔线、折叠任务与阅读段落组织内容，避免连续同型卡片。教学性质在页脚与示范中清晰标注；不展示虚构学员数量、评价或企业标识。

| Token | 值 | 用途 |
| --- | --- | --- |
| Brand | `#173f35` | 导航当前项、主按钮、重点文字 |
| Brand hover | `#245e4c` | 主操作悬停 |
| Canvas | `#f8f7f2` | 暖白页面背景 |
| Paper | `#fffefa` | 阅读与表单背景 |
| Ink | `#213c32` | 主文字 |
| Muted | `#5b6a61` | 次要文字 |
| Green soft | `#eaf0e7` | 课程、学习目标与进度区域 |
| Line | `#dedfd6` | 内容分隔 |
| Error | `#953f30` | 错误文字 |
| Error background | `#f9ece7` | 失败提示 |
| Radius | `14px` | 主要内容容器；控件为 6–7px |
| Content width | `1160px` | 普通页面最大宽度 |

复用本地 Manrope 字体与系统中文字体。标题层级为 56/48/34/25/21px，手机主标题约 39px，正文为 14–16px。正文有明确行距与段落分隔；数据启用等宽数字。图像均为仓库原有教学资产：`bg-office-morning.webp`、`bg-meeting-day.webp`、`bg-desk-day.webp`、`bg-lounge-day.webp` 与 `linlan-neutral.webp`。图标采用一致的简单 SVG 线条，不引入依赖。

## 路由与页面

顶部七模块为 `#/home`、`#/careers`、`#/courses`、`#/cases`、`#/assessment`、`#/learning`、`#/profile`。详情使用 `#/career/:id`、`#/course/:id`、`#/case/:id`；微课使用 `#/lesson/:id`；实训为 `#/workspace`。生产登录返回的 `#/learn` 支持转为 `#/learning`。

课程只有 `ai-pm` 且 `status=active` 可以报名。其他课程显示开发中或规划中，可查看岗位方向，没有假开始按钮。页脚的 about/help/privacy/contact 均有独立内容；反馈页整理可复制的文本，没有虚构邮箱和自动发送。

手机导航通过展开按钮访问全部七模块，支持 Escape 关闭。学习中心标签支持左右方向键和 Home/End。路由切换将焦点移到标题，标题程序焦点不画外框；交互控件保留可见键盘焦点。跳到主内容链接不会误触发 hash 页面路由。减少动态效果偏好关闭入场动画与滚动效果。

## 接口使用

API 根为同源 `/api/platform`，所有请求使用 `credentials: same-origin`。写请求传 JSON 与会话 CSRF。非成功响应抛出带 `status/code/details` 的错误，若包含 `run/revision/state` 则一并保留给调用者。Agent、角色对话、项目提交与诊断请求超时为 85 秒，其余为 20 秒；后测显示可能需要约一分钟的等待提示。模型操作失败只反馈该操作，存储或账户基础服务故障才显示对应全局提醒。

| 页面职责 | 接口 |
| --- | --- |
| 服务与账户模式 | `GET /status`、`GET /session` |
| 自托管注册、登录、退出 | `POST /auth/register`、`POST /auth/login`、`POST /auth/logout` |
| 个人档案 | `PATCH /profile` |
| 报名 | `POST /enroll`，固定 `courseId=ai-pm` |
| 课程恢复与微课进度 | `GET/PUT /courses/ai-pm/state`，带 revision |
| 前后测 | `POST /courses/ai-pm/diagnostic`，提交 phase 与题目答案 |
| 学习中心 | `GET /learning` 与课程 state |
| 导出与历史归档 | `GET /export`、`POST /imports/legacy` |
| 授权教学视图、复核 | `GET /admin/overview`、`POST /admin/reviews` |

Sites 模式由后端 `authMode=sites` 指定，登录/注册页只显示后端 `signInPath` 的普通 `a target=_top`，退出优先使用 `signOutPath`。路径限同源相对地址。local 模式提供邮箱与密码；密码至少 10 位，不写入浏览器本地存储。

学习档案字段为 name/major/year/careerGoal/experience/weeklyHours。时间可选：空值不提交，非空显式转 number 并检查 0–168。从课程开始进入注册时保留选课意图，登录后幂等报名，档案页显示所选课程及直接进入前测的按钮。

微课理解检查提供解释；练习稿可保存到项目 notes，完成本篇写入 lessonIds。分数与项目完成状态由服务端读取。保存失败保留本次会话中的练习稿并显示 inline 提示；revision 冲突后重试会读取最新 state 再追加。报告显示各维评分、依据与改进，缺材料保持空。历史导入要求本人明确确认，单独归档。

工作台通过 `await mountWorkspace(container,{api,notify,navigate,user,courseId:'ai-pm'})` 挂载。离开时先 `await destroy()`；失败保留当前工作台并提示，不能继续离开丢失内容。平台事件监听忽略工作台内部控件，避免重复操作。

教师与管理员入口仅根据会话角色显示，仍由真实 API 授权。后台学习报告从 overview 的用户报告中读取；过时报告不能提交复核，缺证据维度不能填分。可视化课程发布与班级排课列为建设计划，学生目录随版本发布；没有将数据库修订归档描述为完整 CMS。

## 本地验收与交接

2026-10-11：完整检查 86/86 组通过，包含旧版回归与平台 API/Agent 检查。独立本地 QA 服务使用单独数据库、localhost:4327，与主代理 127.0.0.1:4319 的账户验收隔离。

实际浏览器已验证注册、档案空时间保存、8 小时数字提交与刷新恢复、报名、前测提交、理解检查、微课练习保存、微课完成进度、重新登录恢复、notes 独立展示及 `learn` 别名。档案中的 HTML 样文本以文字保留。传输层另验证四类模型请求的 85 秒超时、失败 run/revision 保留、CSRF、模型故障与账户服务故障的区分及恢复；该传输检查使用明确测试响应。

一次批量视觉检查覆盖 1440px 桌面首页与课程详情、390px 手机首页/课程/微课及七模块导航。检查页面 `scrollWidth` 与视口宽度一致；标题焦点框已移除。截图在 `.tmp/platform-ui-review/`，有效手机画面使用 390×844 内容视口截图。Impeccable 脚本按用户要求跳过，采用直接规范阅读与人工画面检查，没有独立 reviewer 工具结论。

最终生产 Sites 顶层登录、发布域名跳转、真实模型五天完整项目及后测报告联调由主代理验收；本地表单和服务端恢复已验证。本前台不硬编码旧域名、不推广旧版体验、不假定不同 Site 账户互通。
