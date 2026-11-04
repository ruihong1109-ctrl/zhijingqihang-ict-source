# First Shift v5 · 职场互动剧情

## 设计依据

用户要求：更接近剧本杀和游戏，有开场图片、人物肖像、台词、场景变化和新用户引导；保留自由交流和真实操作。

使用已有 Impeccable 的 onboard、animate 和 craft floor 参考。上下文加载器因本地执行权限不可用，按其规定改为直接读取项目和参考文档。

- https://github.com/pbakaus/impeccable/blob/main/skill/reference/onboard.md
- https://github.com/pbakaus/impeccable/blob/main/skill/reference/animate.md
- https://github.com/pbakaus/impeccable/blob/main/skill/reference/craft-floor.md

## 视觉与交互

暖光办公室与玻璃会议室、三位原创东亚人物、深绿剧情界面和米色工作纸张。标题使用本地 Noto Serif SC 字符子集（SIL OFL），工作区继续使用 Manrope 和系统中文字体。

五幕开场合计约 25 秒：进入公司、林岚交代问题、许知介绍客户场景、陈屿说明资源、交给用户第一个动作。最后一幕等待用户接下任务。可以暂停、前后切换、跳过、重播，以及主动开启朗读。切换标签页时暂停自动推进；系统减少动态效果时默认手动推进。

阶段变化使用短暂章节转场，返回已看过的阶段不重复打断。阶段场景给出地点、时间、人物与当前任务。会议中显示三位人物，最近回应者被突出；正文保留完整发言记录。

下一步引导来自项目状态，不使用固定轮播：资料未读、笔记不足、需求缺项、发言不足、会议决定未写、数据加载失败、修复未复验等都有对应的实际操作。问题修复后还提供原位置的复验按钮。

## 素材生成规格

所有五张图均使用内置 imagegen 生成，保留原始文件，并复制到 `dist/assets/story/`。人物是真实透明背景 PNG，办公室与会议室是横向环境图；没有网页文字、商标或水印。

共同风格提示：Chinese workplace interactive narrative; polished cinematic graphic novel illustration; semi-realistic painted people and materials; muted warm paper, olive and terracotta palette; soft natural light; subtle painterly texture; believable contemporary East Asian workplace. Not anime, chibi, stock photography or icon cartoons. No writing, labels, watermark or brand marks.

| 文件 | 人物或场景提示 |
| --- | --- |
| boss.png | Fictional Chinese woman Lin Lan, 34, product lead. Shoulder-length straight black hair; calm, confident, approachable; dark olive tailored blazer over ivory top; slim closed notebook at waist. Centered upper body down to hips, hands visible, isolated transparent background, generous head clearance. |
| design.png | Fictional Chinese woman Xu Zhi, 28, designer. Short black bob, thin round glasses, curious and thoughtful; loose cream knit cardigan, muted rust top; tablet at waist. Same centered composition, transparent background. |
| eng.png | Fictional Chinese man Chen Yu, 31, engineer. Tidy short black hair, slight stubble, reserved and patient; muted blue-gray overshirt over charcoal T-shirt; closed laptop at waist. Same centered composition, transparent background. |
| office.png | Contemporary small software office at 08:50. Morning light, quiet city and greenery, warm wood desks, mugs, notebooks and indistinct monitors. Newcomer's desk and pulled-out chair in foreground; glass meeting room behind. No people, no readable text; darker lower third. Wide 16:9 composition. |
| meeting.png | Same office's glass meeting room at 14:00. Wood oval table, three empty chairs, laptop, whiteboard with unlabelled calendar squares and sticky notes, sunlight through blinds; participant viewpoint. No people or readable text; darker lower third. Wide 16:9 composition. |

## 本轮验证

1. 桌面从清空后的入职开场开始，手写问题和需求，私聊研发、完成两轮评审、登记三个问题、修复复验、按期发布、填写偏好并导出记录。实际导出文件包含本轮填写内容。
2. 390×844 手机从零跳过开场，选择空闲日期列表，手写需求和评审，模拟失败并恢复，修复三个问题。工期 3.5 日时按期发布不可选，延期后复盘正确说明超时。
3. 检查刷新恢复、重播不覆盖项目、减少动态效果默认暂停、重新调整需求清空旧评审与验收、演示路线与普通路线进度隔离。
4. 演示入口检查主持评审与交付走查；开放问题不能伪装修复，能够记录延期理由。保留场景缺陷作为体验的一部分。
5. 逻辑检查使用 `npm run check`，自动测试共 16 项。浏览器体验是视口验证，不代表已经在实体手机测试语音识别。

公开版仍使用本地项目规则回应。大模型、真实多人实时语音和企业能力认证不在当前完成范围内。
