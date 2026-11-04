# v11 产品情境与职责合同

本轮直接修复用户体验。既有 v10 全部依赖已复制为 episode-v10-*，入口 apprentice-v10.html，旧 localStorage 不改。新版使用 schema11 / first-shift-episode-v11 / pm-* ID。

## 唯一产品与任务

产品「校园助手」：大学生使用的网页 AI 助手。当前 v0.8 内测版可依据用户提供的文本整理活动安排、提取课程公告中的待办、整理复习清单。输出可编辑。未接入群聊、预约、支付系统。当前首页只有聊天框。已有能力，本轮是 1→2 迭代，不重新开发整个 AI。

玩家岗位：AI产品经理，负责新用户首次任务体验。职责是研究问题、定义需求与验收标准、和设计/研发协商、评估AI输出及验收发布。用户为大学生、基础AI知识已知，不考定义、不调数字、不当活动组织者操作业务。

项目来源：过去7天120名首次使用者，72人发送第一条请求，46人进入产品支持的任务，30人标记结果有帮助。分母统一120名去重用户；响应耗时中位数4.2s，发送前退出不能归因等待；这些数值是案例设定。先给证据，不卡唯一结论。目标为提高首次有效任务发起比例，同时观察结果有帮助/用户数与草稿保留，发布后才验证。

正式阶段依次：0 overview 产品熟悉；1 investigation 问题分析；2 interview 用户访谈；3 experiment 方案设计；4 review 需求评审；5 development 研发协作；6 lab AI效果评估；7 audit 产品验收；8 release 发布决策。

## 新增状态与动作（engine worker 实施）

overview:{runs:[],input:'',output:null}。action overview-test {text} 使用当前可用保留缺失信息的行为运行样例，overview只需一条 recognized 的运行，不能改变lab策略或通过后续gate。input来自实际表单；支持3个样例和自由输入。欢迎/剧情可跳，产品体验不设知识选择题。

interview仍保留现有state格式；focus改值 discovery/input，含义「优先解决不清楚能做什么」/「优先解决不知道如何提交材料」。访谈至少2条facts，再选择重点。两方向都有效，不改变产品服务对象，也不将玩家变成发通知的用户。问答自然语言识别应覆盖如何发现功能、如何开始、需要材料等。

保留其它动作名与state字段，但phase-gating按phaseId写，避免数字错序。review.pitch是需求摘要（输入问题、方案、验收要求），至少20个字；可编辑，不能自动替用户填好整篇。不用精确关键词判语义，仅要求实际提交和scope，带教有提纲。

lab策略fast/ask/draft改名 baseline/先补充材料/保留待确认项，ID不改；用于对比模型行为，不将切换开关描写成产品经理直接部署修复。当前版本需完整输入+缺信息输入两类safe结果；不再要求发群或暂停通知。拒绝外部动作仍可测但非强制。

experiment原本3/3「剧本用户找到」改为「3个任务场景的入口匹配检查」，透明规则仅核对文字与入口绑定，不声称预测用户行为。不把覆盖检查当真实可用性实验。按钮/summary/文档保持一致。

scope core=基础任务入口+材料示例+草稿保护，3天；extended=额外增加历史任务快捷入口，4.5天。sorting保持固定顺序/增加1.5天动态排序；排期前后一致。保留实际草稿冲突试验及缺陷复现/修复/按原路径复测，发布前依赖全部当前证据。

## 文件分工

- 主代理：episode-data.js、episode-app.js、episode-store.js、episode.css、episode-overview.js、入口/职业目录、研究说明、测试与验收。
- engine worker：仅 episode-engine.js，适配本文合同，修正文档、完整受影响copy。不改其它文件。
- views worker：仅 episode-views.js，移除incident，import renderOverview from ./episode-overview.js；修改所有内部文案、状态显示、访谈focus、评审、实验与release。可增加规范class，但不改CSS/主运行时。使用data动作合同。
- story worker：仅 episode-story.js，9段SCENES和MENTOR。完整产品→问题→证据→协作因果链；每段2句、overview3句。不使用隐喻口号。说话是专业同事，清楚且适度自然。保留现有资产。

## 验收

首屏立即可说清岗位、产品、用户和本次任务。先看产品，再做工作。常驻「产品资料」入口，随时找回上下文。阶段标题、活动标题、操作反馈、对话、帮助、文档统一正式中文。不卡唯一研究结论；不产生假增长。手机无横溢出，旧v09/v10记录可继续，文档与当前输入一致。
