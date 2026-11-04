# v16 官网线本地验收

日期：2026-10-14。本记录只适用于独立worktree的公开介绍及既有入口合同，未发布。

## 代码与自动验证

- Node24执行入口/渲染专项：28/28测试通过，证据`.tmp/official-visual/entry-tests.txt`。覆盖欢迎CTA、教学示例标记、角色名称、XSS、账户空记录/读取失败/真实记录、引导动作及安全深链。
- 主代理独立执行 `node scripts/verify.mjs --all`：108/108 command groups通过，exit0；本线重新读取`.tmp/verification/all.json`确认passed=true、无失败项。
- `git diff --check`通过。
- 对比共同基线：从readFailure至文件结尾完全相同；renderLearningHome/renderOnboarding及辅助业务渲染没有改动。CSS新增规则限定v16官网类，既有登录/学习/引导不引用这些类。

## 响应式与画面

Browser独立标签页访问localhost:4426。首轮统一保存1440/768/390/320宽度完整截图，均实测scrollWidth等于innerWidth。首屏标题分别62/52/39/32px；移动端痛点与应对保持配对，流程两列不横向溢出，FAQ与CTA可见。

主代理查看同一批4张截图，四痛点、按需知识/实战区分、教学标记与窄屏排版清楚，无阻塞视觉问题。按统筹校准第二痛点为岗位方法训练缺口，仅第二轮1440/390确认修正后的最终文案；不再追加视觉检查。临时viewport已reset。证据`.tmp/official-visual/round1-*.png`及`round1-measurements.json`；截图不提交Git。

## 实际点击

本线通过Browser实际点击：

- “了解流程”：hash为`#v15-how-it-works`，焦点移到同ID区块。
- “现在可以体验哪些岗位？”：原生details展开，正文明确AI产品经理已开放、当前项目校园助手、其他岗位以开放状态为准。
- “进入平台，开始自己的练习”：到`#/login?next=home`，显示邮箱登录表单。

主代理独立Browser复核：首屏CTA进入登录且无访客绕过；第2FAQ可点击/Enter展开关闭、Tab移至下一FAQ。summary焦点3px实线/5px外偏。67个可见直接文字DOM节点对比度最低4.924，低于4.5的节点为0；控件均有名称、标题层级及图片alt正常。仅其标签页模拟reduced-motion后v16所有子节点animationName为none、transitionDuration为0s，检查后已恢复。

本线隔离合成账户路径：注册成功→三步引导（下一步/上一步/完成到courses）→学习首页显示本人称呼与真实空记录→提升能力进入知识目录→基础微课→项目实训→workspace显示未报名门槛。未被自动报名或制造进度。

退出后打开微课深链，实际到login?next=lesson%2Fproblem-to-task；邮箱登录恢复原微课，不重复引导。重看引导/跳过成功回学习首页，刷新保留已完成状态。第1/3FAQ实际展开；四个footer实际到about/help/privacy/contact页面。最后退出测试账户、关闭本线应用标签页。证据`.tmp/official-visual/click-checks.json`与`account-home.png`。

## 环境与未测

隔离服务、本工作树`.tmp/platform.sqlite`，不读取原仓库.env/生产DB。模型未配置，截图保留提示；本轮不将静态教学示意计为模型运行或真实项目截图。未测生产部署、Sites身份登录、旧简历线上跳转、新资讯助手/调度、完整五天真实模型任务、iPhone/Safari实体设备；这些由统筹按整合发布范围独立验证。
