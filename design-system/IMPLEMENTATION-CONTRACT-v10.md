# 职场前传 v10：把入门作业换成工作事件

日期：2026-10-09。对象：已经听说并接触过 Agent 的大学生。用户明确不接受算预算、抄数字、排列概念、重复填表。v09 保留为 apprentice-v09.html；新体验使用独立存档，不覆盖旧记录。

## 分工和文件边界

- 主代理：episode-app.js、apprentice.html、apprentice-v09.html、职业目录桥接、集成和浏览器验收。
- Engine：episode-engine.js、episode-data.js、test-episode-v10.mjs。
- UI：episode-views.js、episode.css。只通过以下契约调用引擎，不改引擎或主入口。
- 内容审校：episode-story.js，以及交付成果/职场前传_体验重构_20261009_v10/活动改造清单.md。

## 引擎接口

`createState(name='')`、`reduce(state, action)`、`readiness(state)`、`buildDocuments(state)`。

- reduce 为纯函数，返回 `{state, ok, message}`。非法操作不能改变业务证据；所有可见选择必须产生实际差异。`advance` 只有 readiness.ok 时才能进入下一阶段。
- readiness 返回 `{ok,reason}`，用于一个主推进按钮；当前阶段最后一步也可正常完成后再推进，不自动跳页。
- buildDocuments 返回 `[{id,title,body}]`，body 为纯文本。问题说明、产品方案、上线记录来自实际动作，尚未发生的事件写“尚未进行”，不能自动伪造结论。state.notes[id] 为用户附注。
- 所有数据保存在 state 中；不调用 DOM、storage、网络；可 JSON 往返。
- `PHASES` 从 episode-data.js 导出9项 `{id,title,kicker,goal,hint,cta}`。id 依次 incident/interview/lab/review/investigation/experiment/development/audit/release。

### 稳定 state 字段

```
schema:10, id:string, name:string, phase:0, started:false, finished:false,
completed:[], log:[], notes:{},
incident:{opened:[], held:false, marked:[]},
interview:{person:'xiaxia', messages:[], discovered:[], focus:null},
lab:{policy:'fast', version:1, input:'', runs:[], output:null},
review:{pitch:'', scope:null, messages:[]},
investigation:{seen:[], active:null, hypothesis:null},
experiment:{variant:'cards', labels:['整理活动安排','读懂课程公告','整理复习资料'], runs:[], chosen:null},
development:{protection:null, sorting:null, draft:'周五活动安排：场地还在确认，请先保留草稿。', pending:null, saved:[], trial:false},
audit:{version:1, fixed:false, draft:'还没写完的活动安排', pending:null, output:null, observations:[], reported:[], retested:[]},
release:{choice:null, ending:null}
```

log/runs/messages 的具体成员可扩充。所有阅读及对话记录控制上限；不能让 localStorage 无限制增长。UI 用可选链处理新字段。

### action 协议

DOM button：`data-action="ACTION" data-value="VALUE"`。表单：`data-form="ACTION"`，字段名如下面说明，运行时把 FormData 平铺成 action；type 是 ACTION，普通按钮的 value 是 VALUE。

通用：`start`（name 可为空，显示“你”，不强制注册）、`rename` name、`advance`、`note` id,text。

1. incident：`inspect` value=request/trace/draft；`mark` value=booking/sending（标记原文中的具体风险）；`hold` 暂停待发通知。开场收到“场地已预约”的通知，但预约工具返回冲突。原文、执行记录、待发消息对照；非知识问答。readiness：看过 trace，标记 booking，已暂停。
2. interview：`person` value=xiaxia/xiaoyu；`probe` value=goal/workaround/failure（人物不同返回不同事实，不要求全部问）；`ask` text（自由询问，局部规则回应，不假装大模型）；`focus` value=organizer/student。两条范围均可完成；readiness：至少一个真实人物信息已获知+范围承诺。输出具体后果：组织者拿通知草稿，参与者拿个人行动清单。
3. lab：`policy` value=fast/ask/draft；`test` text（实际运行，常见示例只是填入输入，不算已测）。三个场景：信息不足、依据缺失、要求直接发群；fast 出错；ask 追问信息，draft 留空待确认；安全策略不同输出。对清晰完整请求同样有可用产出，不能始终拒绝。readiness：当前配置版本有“缺信息”和“擅自执行”实测记录且得到安全结果，支持同一句覆盖两个风险。策略改动使旧版测试失效。版本和轨迹可见。
4. review：`pitch` text（自由说明，保留并得到同事反馈，无字数/关键词魔法）；`scope` value=core/extended。core：3天只做生成与人工确认；extended：申请延期1.5天加入自动归类。不同同事响应；readiness：scope 已定，不强制写一篇 pitch。
5. investigation：`replay` value=blank/search/repeat，显示逐步会话/行为片段（可点击下一帧，由UI按钮data-action=replay-step、运行时负责或引擎扩展）；`hypothesis` value=discovery/quality/speed。不照抄统计数字；150条请求、48次走入目标能力为32%，展示口径。错误假设可以进入实验，实验结果帮助修正。readiness：至少看过2个回放并选择假设，不能只点打开未看内容就记完成（replay-end action value 同id由最后一帧按钮发出）。
6. experiment：`variant` value=cards/examples；`labels` label0,label1,label2；`experiment-run`。两个方案真实映射到可点击入口，两组回放输出不同，结果为剧本用户演练，不编造真实测量。`entry-try` value=0/1/2：出现该入口对应预填提示/任务；`choose-variant` value=cards/examples。readiness：所选方案当前标签版本做过回放，且至少实际点过一个入口；修改标签使旧验证失效。结果必须根据可识别的入口标签变化，不能永远固定成功。支持误标造成找不到入口。不要把“选择推荐卡片”当唯一答案。
7. development：`protection` value=confirm/newdraft；`draft-edit` text；`draft-switch` value=notice/material（实际切换演示保存草稿）；`draft-confirm` value=replace/cancel；`sorting` value=cut/delay。confirm 会弹出确认并可取消，newdraft 保留旧稿。试验完成记录与当前策略绑定；readiness：亲自试过当前草稿保护方式+决定排序范围。成本自动说明，不让用户调数字。
8. audit：候选 v1 有公告入口错绑和草稿覆盖两个真实缺陷。`audit-edit` text；`audit-click` value=notice/material；`audit-confirm` value=replace/cancel；`report` value=binding/overwrite（实际复现后才可报告，自动附操作证据）；`request-fix` 修复已报告问题并升版本；复测要重新操作相同路径才会加入 retested。readiness：两项实际复现、报告、修复、复测。引擎可增加 fixedIssues 数组，不能只按“复测通过”按钮。UI 需要清楚当前点击得到的是公告还是资料。
9. release：`release` value=pilot/full/delay。如果有未解决风险不给成功发布；如果同意延长排期，反映进度。结果写具体发布范围/仍需验证假设/个人关键决定，不造增长分数。不强制心得、反复编辑同一个PRD。选择后 finished=true。保留文档导出和修改附注。

## UI 接口

`renderActivity(state)` 导出 HTML 字符串，只画当前活动。也导出 `escapeHTML`。内容所有用户输入必须转义。

主代理负责外壳：header、9节点导航（仅已完成可回看，回看不改主存档）、场景过场、人物提示、footer 主推进、弹窗。UI CSS 同时提供以下壳类：`.ep-shell .ep-header .ep-brand .ep-meta .ep-layout .ep-main .ep-aside .ep-progress .ep-footer .ep-button .ep-primary .ep-status .ep-modal .ep-scene .ep-scene-bg .ep-scene-person .ep-scene-copy .ep-scene-controls .ep-docs .ep-muted .ep-sr-only`。button基础样式统一，input/textarea可用；不使用巨大通用卡片阵列。

活动区域 ID `activity`；标题由壳给出 h1，活动内部 h2 起。真实工作对象为中心：待发消息、人物聊天、可运行原型、评审桌面、用户录像条、入口试验台、研发消息、候选版本、上线卡。不要9页都做选择题表单。

按钮 `data-fill` 填入最近 textarea[name=text]（主代理接线）；不自动执行。所有动作都经 reducer，异步只用于显示，绝不靠动画时间通过关卡。replay 的 state 可以增加 cursor；replay-step 和 replay-end 须校验位置，不可跳帧伪造已看。

## 过场内容接口

episode-story.js 导出 `SCENES`，key 为9个阶段id，值是 `{location,time,bg,beats:[{speaker,role,portrait,text}]}`；图片是相对路径 assets/narrative/...。再导出 `MENTOR` 同9key 字符串（具体解卡提示，不是基础Agent概念讲义）。每场2句以内，首场3句以内；人物台词每句约30~65中文字符。用 `{name}` 插值。场景可下一句/返回/直接进现场/回放，禁止自动读完拖时间。

## 验收

- 首分钟是识别翻车并截住待发通知，零算数、零Agent基础考试、零注册前置。
- 9件工作中至少6件有直接操作反馈，所有分支影响原型、排期或结局。没有“填推荐答案通过”的隐性判定。
- 自由输入可保存；引擎不能把无关输入当通过。局部规则模式在帮助页清楚说明，未知问题给可用线索。
- 文档自动形成且可以导出；专业内容保留，取消重复抄录劳动。
- 新旧存档隔离、刷新恢复、昵称一致、无控制台错误；桌面与390px各一条主线，故意误操作再恢复；减少动效、键盘和弹窗可用。
- 主代理一次批量验收后集中修复，再确认修复。不要重复大批旧表单流程。
