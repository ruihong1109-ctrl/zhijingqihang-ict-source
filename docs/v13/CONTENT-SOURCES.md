# v13 内容来源与核验记录

核验日期：2026-10-11。目录内容版本：`2026-10-11.2`。本文件登记原创内容、继承来源与本轮重新读取的官方一手资料，供内容和前台追溯。

## 本轮官方企业资料

研究仅访问 Shopify 官方帮助站。公开企业研究介绍的每条事实通过 `sourceIds` 对应以下来源；没有将网页原文、品牌图片或人员资料搬入题库。

| 来源 ID | 官方资料与定位 | 本轮可支持的事实 | 核验状态 |
| --- | --- | --- | --- |
| `shopify-sidekick-overview` | Shopify Help Center，[Sidekick](https://help.shopify.com/en/manual/ai-powered-tools/sidekick)，概述首段 | 商户后台中的AI商务助手，结合店铺上下文接受自然语言任务 | verified-primary；官方页面原文已读 |
| `shopify-sidekick-guidance` | Shopify Help Center，[Getting help and guidance from Sidekick](https://help.shopify.com/en/manual/ai-powered-tools/sidekick/help-and-guidance)，Editing orders / Creating and editing draft orders两节 | 现有订单变更先供商户复核并确认更新；草稿订单经复核和保存后才存下 | verified-primary；从官方概述链接进入并已读 |

页面内容按读取日记录，文档没有提供本轮所用段落的固定发布版本。复核时应重新读取同一官方页面；本研究不推定其他功能、历史版本、采用率或经营效果。

三条事实映射：`sidekick-fact-1` → overview；`sidekick-fact-2`与`sidekick-fact-3` → guidance。使用原创概括，未复制官方提示词、截图、logo或员工姓名。

## 检索与回退证据

首次网页读取 `https://help.shopify.com/en/manual/shopify-admin/productivity-tools/sidekick` 成功重定向到现行 `/en/manual/ai-powered-tools/sidekick`。网页工具访问旧 `/sidekick/limitations` 路径返回无法打开，未将此错误描述为 Shopify 网站不可用。

按项目回退约定进行了后台、只读 HTTPS 访问：`curl --silent --show-error --location --connect-timeout 8 --max-time 25 --output /dev/null --write-out 'HTTP %{http_code} %{url_effective}\n'`，目标为该旧 limitations URL。命令沿用环境中的代理配置，返回 **HTTP 200**，最终地址为 [现行概述页](https://help.shopify.com/en/manual/ai-powered-tools/sidekick)。因此旧地址没有提供独立“限制”文档；本研究只采用实际读到的概述与订单复核文档，不引用不存在的限制条款。

未调用外部聚合检索、未读取非相关网站，也未使用浏览器前台交互。此次是网页工具的单页访问失败与旧路径重定向；没有观察到搜索服务502/503/504，也没有循环重试搜索端点。

## 原创案例与练习的来源边界

| 内容 | sourceType / 属性 | 可追溯范围 |
| --- | --- | --- |
| 前测6题、后测6题、微课检查4题 | `original-teaching`；`provenance.scenarioOrigin:'authored-simulation'` | 平台既有教学内容及本轮AI辅助改写。原始个人署名未登记；不补造命题人、许可证或专业审核人 |
| 四项微课开放练习 | 平台原创练习 | 工作任务与示范自主编写；方法来源保留，示范数据标为练习设定 |
| 校园助手及三个子案例 | `fictional-training` / 等级D | 业务数据、团队、校园通知、用户反馈、资源与故事中的发布情况为虚构。`provenance.facts`为空，adaptations记录方法借鉴，fiction列出设定 |
| 实训中的模型输出与工具轨迹 | `server-agent-run` | 来自实际服务端运行，保留原成功/失败状态、版本与记录；来源不同于虚构业务材料 |
| Shopify研究介绍 | `enterprise-public-research` / 等级B | 三项公开事实来自上表；练习任务与组织条件由平台原创，无企业合作或授权实训 |
| `TRANSFER_TASK` | `original-teaching`，`simulation:true` | 社区共享工具站、人物、TR-R01借用说明、TR-R02值班留言、窗口与资格条件均为新编练习材料，不对应真实工具站规则 |
| `catalog-original` | 本地原创内容登记 | 指向 [CONTENT-AUDIT.md](./CONTENT-AUDIT.md)，URL为null；不冒充外部知识来源或版权许可 |

Shopify练习假设单独列在 `provenance.fiction`：小店设计订单修改预览、只做数量与运费、两天原型、三位同学试读。`provenance.adaptations`说明从公开复核机制抽取教学问题。上述条件没有出现在企业事实列表，也没有被写成企业的真实任务、人员、资源或效果。

新场景自检没有隐藏标准答案或能力分数。3项标准只观察回答是否说明适用条件、行动步骤与未确定项；来源编号用于学习者解释依据，不能据词语命中给职业适合性结论。最新主API用 `{response,revision}` 保存，在 `enrollment.state.transfer` 留存；当前反馈为 `self-check`，包含公开观察标准和 `scored:false`，没有自动判定完整度等级。内容侧不宣称端到端提交已验收。

## 继承的课程阅读来源

以下资料已在原目录登记，本轮保留 URL、版本及原 accessedAt；未重新读取原文，新增 `verificationStatus:'inherited-not-rechecked'`。这些链接服务方法和教学形式阅读，不支持“合作企业案例”“获得原题授权”“专业双审通过”等结论。原 accessedAt不是本轮网络核验凭证。

| 来源 ID | 继承资料 | 保留用途 |
| --- | --- | --- |
| `book-1` | 原作者GitHub，[《深入理解AI Agent》第1章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md) | Agent入门方法 |
| `book-2` | 原作者GitHub，[第2章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md) | 上下文工程阅读 |
| `book-3` | 原作者GitHub，[第3章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md) | 记忆与知识库阅读 |
| `book-4` | 原作者GitHub，[第4章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md) | 工具方法阅读 |
| `book-7` | 原作者GitHub，[第7章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md) | 评估方法阅读 |
| `forage-tasks` | Forage，[HPE Software Engineering Job Simulation](https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij) | 岗位任务教学形式 |
| `forage-reference` | Forage，[Crack the Career Code With Forage Job Simulations](https://www.theforage.com/blog/basics/ways-to-leverage-forage) | 实训学习方式 |
| `ibm-toolkit` | IBM SkillsBuild，[Career Readiness Teacher Toolkit](https://skillsbuild.org/career-readiness-teacher-toolkit.pdf) | 既有目录记录PDF第3–8及33页；本轮未重核页码 |
| `ibm-university` | IBM SkillsBuild，[University Students](https://skillsbuild.org/university/students) | 大学生学习项目形式 |
| `forage-marketing` | Forage，[Pearson Marketing Explorer](https://www.theforage.com/simulations/pearson/marketing-oxce) | 职业探索形式 |
| `forage-project` | Forage，[What Is Project Management?](https://www.theforage.com/blog/careers/project-management) | 岗位介绍形式 |

题目通过 `provenance.methodSourceIds` 对应book系列方法参考，不把章节链接作为题目的直接出处；`sourceUrl:null`、`licenseId:null`真实反映没有外部试题原文或授权合同。本轮未引入北森、牛客试题、企业泄露真题、量表、常模或人才测评算法。

## 审核与更新记录

`review.status:'ai-content-initial-review'`、`humanReviewStatus:'pending'`、`humanReviewers:[]`与 `qualityFlags`记录本轮真实状态。AI辅助改写、自动测试、另一代理的独立运行都属于技术或内容初审，不计为双人专家审核。

后续需要真实教研人员分别核验答案与歧义、试做对应题对、记录有效署名和版本。引入企业直授权内容时再另行登记许可范围、有效期和品牌素材权限；现有公开研究没有这些凭证。
