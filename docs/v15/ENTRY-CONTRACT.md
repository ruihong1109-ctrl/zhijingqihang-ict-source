# v15 入口与学习导航改版

日期：2026-10-14。基于已发布 v14，遵循本轮用户明确的先介绍、登录后体验要求。原访客优先方案由本约定替代，已有草稿与学习成果保留。

## 用户问题与设计依据

- 公开介绍与应用操作混在一页；访客尚不了解产品就面对课程、测评、实训及重复入口。
- “先体验一个岗位”直接跳 AI 产品经理，误把首门课程当成整个职业目录。
- 课程中心、学习中心、企业实训语义重叠；招聘笔试分散主线注意力。
- 登录前后没有明确过渡，新用户不知道平台模块与先后关系。

参考：ChatGPT 官方介绍 https://chatgpt.com/overview/ 采用产品用途→展示→开始使用；飞书当前地区跳转 https://www.larksuite.com/en_sg/?from_site=feishu 区分产品介绍与登录；豆包 https://www.doubao.com/download/desktop 作为产品场景介绍参考。借鉴结构，不搬运商标、营销数据或合作背书。使用已有 Impeccable（https://github.com/pbakaus/impeccable）审查/引导方法、humanizer-zh 自然中文与 Browser 实际验收。审查A/B独立进行，证据与推断分开。2026-10-14 GitHub 官方 API 读取 pbakaus/impeccable 为 80,784 stars；星数仅作为筛选参考，实际采用其认知负担审查、操作反馈和渐进引导方法。

## 路由与权限

| 路由 | 含义 | 访问 |
| --- | --- | --- |
| `#/welcome`，无hash默认入口 | 产品介绍 | 公开 |
| `#/login` / `#/register` | 登录/注册，保留合法next | 公开 |
| about/help/privacy/contact | 平台说明 | 公开 |
| `#/onboarding?next=...` | 3步首次引导，可跳过/重看 | 登录 |
| `#/home` | 学习首页 | 登录 |
| careers/career/:id | 岗位列表→职责→可用短体验 | 登录 |
| courses/course/:id/lesson/:id | 知识学习、课程安排 | 登录 |
| training/project/workspace | 项目实训 | 登录 |
| learning/portfolio/evidence | 我的学习、进度、作品、反馈 | 登录 |
| profile | 账户与学习档案 | 登录 |

旧 `#/home` 未登录指向产品介绍；其他应用深链先到登录，成功后完成或跳过引导，再回合法目标。用户主动完成/跳过后不自动重复；帮助/首页提供重看。`learn` Sites回跳兼容；next必须同应用白名单，禁止外链、循环auth/onboarding。账户切换清理缓存。服务读取失败不可误认未登录而覆盖目标或数据。

## 页面内容

公开页保持现有暖白/深绿品牌：一句明确定位“在实习之前，了解岗位、练习工作”；简短说明服务大学生；一个主要CTA立即体验；用真实教学工作场景/产品预览说明“先认识岗位→补充方法→与AI同事完成项目→留下作品和反馈”。可折叠产品说明/FAQ，当前只有AI产品经理完整实训明确说明，其余岗位可了解职责。不得用虚构学员数、效果或企业Logo。

登录后的学习首页为操作页面：称呼、一个主要继续入口（仅真实进度）、两个新旅程入口“了解职业”→careers、“提升能力”→courses；简短解释职业探索/知识学习/项目实训/我的学习；新账号显示可操作空状态，已有账号显示真实记录，读取失败与暂无记录分别处理。

导航：学习首页、职业探索、知识学习、项目实训、我的学习；右上角用户名称进入账户设置。招聘笔试仅保留历史路由和数据，不在主导航、主页及新引导推广。公开页只保留品牌、介绍锚点和登录/立即体验，不展示应用导航。

引导：①认识平台与两条路径；②了解知识学习与实训关系；③选择了解职业或提升能力并进入。3步以内，正文短、按钮明确，支持返回、跳过、重看；不强制再填已有姓名，不自动报名或完成任务。深链优先恢复原目标，选路径仅针对默认home。

## 代码分工与接口

- 前台整合worker独占 dist/platform.js、dist/platform.html、dist/platform-entry.js：权限分流、导航、onboarding状态、登录回跳、学习首页渲染接线。可修改平台CSS末尾少量旧布局适配，优先留给新独立CSS。
- 视觉worker独占新 dist/platform-welcome.js、dist/platform-welcome.css：公开页、学习首页、引导的纯渲染函数。导出 renderWelcome({user}), renderLearningHome({user,learning,course,error}), renderOnboarding({user,step,next})；返回HTML、样式类统一v15前缀。不依赖平台闭包。href用上述hash；引导data-action='onboard-next'/'onboard-back'/'onboard-skip'/'onboard-finish'；finish可data-destination='careers'/'courses'。说明主worker提供的实际状态，不虚构进度。
- 后端worker独占platform/api.mjs及新tests/platform-onboarding.test.mjs：PATCH /profile 支持 onboardingVersion=1、learningIntent='explore'|'improve'，服务器写onboardingCompletedAt；保存user.profile，返回现有user结构，保留其他字段。无数据库迁移。
- 主代理：契约、研究、构建发布脚本、整合验收、Git与发布。审核worker只写自身报告，无应用编辑。

## 必过验收

1. 未登录根入口无应用导航、无学习表单；立即体验→登录，真实注册后→短引导。
2. 完成/跳过后真实保存，刷新、退出重登不再自动引导；重看可用，旧成果不变。
3. 了解职业进入18岗位列表→详情→仅已上线AI产品短体验，其他状态如实；能力提升进入知识/课程目录→诊断/按需学习→实训。
4. 直接进入课程/项目深链先登录，回跳不丢路径/参数；恶意next拒绝；Sites登录回跳与邮箱登录均保留。
5. 已有用户真实进度、文档、报告及退出正常；服务失败不显示伪造空进度，登录过期有可恢复提示。
6. 桌面/手机导航、键盘焦点、浏览器前进后退、reduced-motion；新表单防重复提交、错误保留输入。
7. node scripts/verify.mjs --all；本地从新账号至实训保存/返回我的学习；公开站部署结果+真实入口验收；旧简历链接仍指向同一站点。

本轮已授权执行。Questions skipped: 用户已明确入口顺序、登录要求和导航取舍，常规样式与交互由主代理决定。
