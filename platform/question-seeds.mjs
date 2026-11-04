/** Original AI-assisted drafts, NOT human-reviewed questions or recruitment originals.
 * Explicit initialization only. Stable SQL preserves manual edits with INSERT OR IGNORE.
 */
const INITIAL_TIME = '2026-10-11T00:00:00.000Z';
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
export const COMPETENCIES = freeze([
  { id: 'product-reasoning', title: '产品问题与需求判断' },
  { id: 'data-reasoning', title: '数据计算与证据判断' },
  { id: 'workplace-reasoning', title: '职场逻辑与协作判断' },
]);
const make = (id, title, content, texts, answer, explanation, competencyId, difficulty = 'medium', type = 'single-choice') => ({
  id, title, content, type, options: texts.map((text, i) => ({ id: String.fromCharCode(65 + i), text })), answer, explanation,
  competencyId, jobId: competencyId === 'data-reasoning' ? 'data-analyst' : 'ai-pm', difficulty, estimatedTime: difficulty === 'hard' ? 120 : 90,
  sourceType: 'original', sourceUrl: null, sourceNote: '平台独立编写的假设教学情境与计算题，AI 辅助生成草稿；未引用企业招聘原题。',
  licenseId: 'first-shift-original-draft', licenseScope: '平台原创教学题，使用权与内容质量仍待真实教研核验', licenseExpiresAt: null,
  author: { id: 'codex-v13-draft', name: 'Codex 辅助原创草稿', kind: 'ai-assisted', userId: null }, reviewer: [],
  status: 'draft', version: 1, updatedAt: INITIAL_TIME,
  qualityFlags: ['needs-human-review', 'needs-independent-solution', 'needs-pilot'], qualityEvidence: {},
});
export const QUESTION_SEEDS = freeze([
  make('v13-product-01', '漏斗中的主要流失', '某工具有600名新用户进入首页，480人开始任务，240人生成结果，216人保存。若只按相邻步骤的流失比例定位最大瓶颈，应该先检查哪一步？', ['进入首页→开始任务', '开始任务→生成结果', '生成结果→保存', '不能计算任何一步'], 'B', '首页到开始的流失率为(600−480)/600=20%；开始到生成为(480−240)/480=50%；生成到保存为(240−216)/240=10%。因此第二步流失比例最高，应先检查生成环节。这里比较的是相邻步骤比例，并没有声称改动后必然提高留存。', 'product-reasoning', 'easy'),
  make('v13-product-02', '把反馈转为验收条件', '用户反馈“上传失败后不知道该怎么办”。本轮只改善失败恢复，哪条验收标准最能验证目标？', ['首页色彩更丰富', '累计页面浏览量增加', '所有提示都改成红色', '可重试失败时显示原因与重试入口，重试保留已填写内容'], 'D', '目标是用户在上传失败后能够恢复操作。D同时规定触发条件、可见信息、动作和数据保留，能通过构造可重试失败来验收。色彩和浏览量没有直接验证恢复路径，统一红色也不能说明用户知道下一步做什么。', 'product-reasoning'),
  make('v13-product-03', '实验分组单位', '同一账号会从手机与电脑访问功能。希望比较两种入口对账号首次任务完成率的影响，并减少用户见到两个版本。应采用哪种分组方法？', ['按账号随机分组且保持一致', '每次页面刷新随机分组', '工作日用A，周末用B', '主动使用功能的人分入A'], 'A', '指标按账号计算，账号随机分组并跨设备保持一致能减少同一账号被两个版本污染。按刷新会混用版本；工作日和周末混入时间差异；按是否主动使用会混入用户积极程度。账号随机分组仍需检查数据质量与样本量。', 'product-reasoning'),
  make('v13-product-04', '访谈问题的中立性', '团队想了解用户上一次整理课程通知的实际过程。哪一个开场问题最能获取具体行为证据？', ['你是不是很讨厌现有工具？', '如果有AI功能你肯定会用吧？', '请回忆最近一次整理通知：从哪里开始，做了哪些操作？', '你觉得我们方案是不是很好？'], 'C', '回忆一次已经发生的任务，可以追问起点、操作、失败和替代办法。C不把预期答案放进问题。A带有负面预设，B要求预测未来行为，D要求评价团队方案，这些回答都不如具体事件适合解释当前任务问题。', 'product-reasoning', 'easy'),
  make('v13-product-05', '明确规则下的优先级', '本题规定优先级=每周预计减少的人工处理分钟数÷开发人日。方案甲减少240分钟需4人日，乙减少150分钟需2人日，丙减少90分钟需3人日。无其他约束，哪项优先级最高？', ['甲', '乙', '丙', '三者相同'], 'B', '依照题目给定规则，甲为240/4=60，乙为150/2=75，丙为90/3=30，乙最大。此题不是要求默认所有真实项目都用该公式排序，而是在明确规则和无其他约束时正确计算与比较。', 'product-reasoning', 'easy'),
  make('v13-product-06', '需求范围和依赖', '本周需求承诺只修复“筛选条件刷新后丢失”，但研发发现还需要调整保存接口，增加两天。哪一步最合适？', ['记录接口依赖、影响和备选范围，与负责人重新确认计划', '仍然承诺原日期并隐藏依赖', '直接把其他需求全部删除', '要求研发忽略保存接口继续开发'], 'A', '新的接口依赖影响已约定的工期和结果，应把影响、风险与备选方案带入范围和计划确认。A使决策者获得信息并留下变更依据。隐藏依赖可能造成无法交付；未经确认删除全部需求或绕过保存接口均不能可靠满足原目标。', 'product-reasoning'),
  make('v13-product-07', '指标口径稳定', '上线前“完成任务”指生成并保存结果；上线后只要点击生成按钮就算完成。报表显示完成率从40%升到65%。哪项判断最可靠？', ['上线效果一定提升25个百分点', '用户留存一定提升', '功能无效', '先按同一完成定义重算两期再比较'], 'D', '前后指标定义不同，分子不再代表相同行为。需要用同一完成口径重算才能比较，D正确。不能从当前报表直接判断提升幅度，也不能推导留存或断言功能无效；口径变化本身就能引起数值变化。', 'product-reasoning'),
  make('v13-product-08', '灰度发布的停止条件', '计划给10%的账号开放新表单。除提交成功率外，团队明确最担心原有数据被覆盖。下列哪些准备直接有助于控制该风险？选择所有符合项。', ['验证数据恢复方案', '只关注按钮点击率', '设置覆盖异常监控和停止阈值', '取消原有数据备份'], ['A', 'C'], 'A和C分别提供恢复手段与发现/停止条件，直接对应数据覆盖风险。按钮点击率无法识别记录被覆盖，取消备份削弱恢复能力。本题多选必须同时选择A、C，不能包含B、D；灰度比例本身不能替代数据保护措施。', 'product-reasoning', 'medium', 'multiple-choice'),
  make('v13-data-01', '百分点与相对增长', '某指标由20%升到25%。其百分点变化和相对增长率分别是多少？', ['5个百分点，25%', '5个百分点，5%', '25个百分点，5%', '相同，都是25%'], 'A', '百分点变化直接相减：25%−20%=5个百分点。相对增长以原来的20%为基准：(25%−20%)/20%=25%。二者衡量方式不同，必须注明单位，不能把5个百分点直接写成5%的相对增长。', 'data-reasoning', 'easy'),
  make('v13-data-02', '整体转化率', '渠道甲100次访问有20次购买，渠道乙900次访问有90次购买。总购买转化率是多少？', ['15%', '20%', '11%', '10%'], 'C', '合计购买为20+90=110，访问为100+900=1000，总转化率为110/1000=11%。直接平均两个渠道20%和10%得到15%会忽略访问量不同。整体比例应把相同口径的分子分母分别加总。', 'data-reasoning', 'easy'),
  make('v13-data-03', '收入缺失处理', '订单表有10%的收入字段缺失，缺失含义尚不明确。计算平均订单收入前最适合做什么？', ['全部填0并视为真实收入', '调查缺失原因并说明处理口径及影响', '删掉后宣称样本完整', '把缺失订单的收入填成最大值'], 'B', '缺失可能代表未支付、埋点遗漏或其他状态，含义不同会影响收入口径。B要求先定位原因，并记录保留、排除或估计的依据与影响。任意填0或最大值会改变数据；删掉记录后声称完整会隐藏样本选择问题。', 'data-reasoning'),
  make('v13-data-04', '次日留存的分母', '周一新注册200个账号，其中50个在周二活跃。周二共有300个账号活跃，包括老用户。按“次日留存=注册队列次日活跃/该队列注册数”，周一次日留存是多少？', ['50/300', '200/300', '300/200', '50/200=25%'], 'D', '题目按周一注册队列定义留存，分母为该队列200人，分子为其中次日活跃的50人，所以25%。周二全部活跃300人包含其他队列，不能作为该注册队列的留存分母或分子。', 'data-reasoning', 'easy'),
  make('v13-data-05', '相关性和选择偏差', '主动使用训练功能的学生平均成绩高于未使用者。没有随机分配，也没有控制原有水平。现在能得出哪项结论？', ['训练功能必然造成提高', '成绩较高完全由训练造成', '观察到相关差异，还需处理原有水平及自选择等解释', '未使用者必然不努力'], 'C', '使用功能由学生主动选择，原有水平、投入时间等可能同时影响使用和成绩。当前只能确认两组存在观察差异，C指出需要检验的其他解释。其他选项把未经识别的因果关系或个人评价当成确定事实。', 'data-reasoning'),
  make('v13-data-06', '订单去重的粒度', '一张订单有3条商品行，每行都重复记录订单总金额120元。要统计订单收入总额，哪种做法正确？', ['按订单ID保留一份总金额后加总', '把三条总金额相加得360元', '以商品行数作为收入', '任意取最后一条商品数量乘120'], 'A', '金额120属于订单粒度，商品明细重复了同一订单金额。应先按订单ID形成一条订单记录，再累计不同订单的总金额。直接累加明细会重复计算。若统计的是商品行金额，则应使用对应行金额字段而非重复订单总额。', 'data-reasoning'),
  make('v13-data-07', '条件比例', '部门有80名员工，其中30人会SQL，20人会Python，12人两者都会。已知随机选中的员工会Python，那么该员工也会SQL的比例是多少？', ['12/80=15%', '12/30=40%', '20/80=25%', '12/20=60%'], 'D', '条件已限定员工会Python，因此比较对象是20名Python使用者，其中12人也会SQL，比例为12/20=60%。12/80是全体同时会两者的比例；12/30则把条件错误地换成会SQL。', 'data-reasoning', 'medium'),
  make('v13-data-08', '客观比较实验数据', 'A组1000人有120人提交，B组1000人有150人提交。题目只要求计算观测提交率和差值，不要求显著性检验。哪些说法正确？选择所有符合项。', ['B组提交率15%', '差值为30个百分点', 'B比A高3个百分点', '仅凭差值即可断言总体必然提高'], ['A', 'C'], 'A组120/1000=12%，B组150/1000=15%，差值3个百分点，A和C正确。B把30人的计数差错写成百分点；D超出本题提供的统计证据。多选采用全部匹配才得分，避免把不支持的结论作为正确知识。', 'data-reasoning', 'medium', 'multiple-choice'),
  make('v13-work-01', '必要条件', '本逻辑题假定所有文档都严格遵守规则：凡是正式发布的文档，都已经通过审核。已知文档甲没有通过审核。仅根据这些为真的条件，可以确定什么？', ['甲已正式发布', '甲不能是已正式发布的文档', '所有已审核文档都正式发布', '没有任何文档能发布'], 'B', '题目明确假定所有文档遵守规则，正式发布蕴含已审核；甲未审核，因此甲不可能处于正式发布状态。规则并未说审核通过就一定发布。实际工作中制度要求可能被违反，本题的逆否推理依赖已明确的“这些条件为真”前提。', 'workplace-reasoning', 'easy'),
  make('v13-work-02', '任务依赖次序', '四项任务各需1天且只能串行执行。B依赖A，C依赖A，D依赖B和C。哪一个次序满足所有依赖？', ['B→A→C→D', 'A→D→B→C', 'A→C→B→D', 'C→B→A→D'], 'C', 'A必须在B和C之前，B和C都必须在D之前，因此A→C→B→D合法；A→B→C→D也可，但不在选项里。其他方案至少把某个依赖任务放到先决任务前。单选题只选给定的合法次序。', 'workplace-reasoning', 'easy'),
  make('v13-work-03', '未确认信息的沟通', '会上已有暂定上线日期、负责确认的人及下一次确认时间，但最终日期尚未批准。你需要给协作方同步进度，最合适的表达是哪一项？', ['写明当前暂定日期、待确认负责人及下一次确认时间', '只同步暂定日期，省略待确认状态', '等最终日期批准后再同步任何进度', '把下一次确认时间写成正式上线时间'], 'A', '题目已给出暂定日期和确认安排，A如实说明当前状态、负责确认的人与后续时间，协作方能据此安排工作。省略待确认状态会使暂定计划被当成承诺；完全延迟同步缺少当前进度；确认时间也不等于上线时间。缺失的信息应先确认，不能自行补造。', 'workplace-reasoning'),
  make('v13-work-04', '最小必要数据', '你只需要让教研老师检查题目是否歧义。下列哪份材料最符合这项任务的数据需要？', ['全部学生姓名、手机号和完整作答', '学生账号密码及所有课程记录', '全平台申诉原文和学生联系方式', '题目文本、版本以及不含身份的争议摘要'], 'D', '检查题目歧义需要题目和争议信息，不需要识别具体学生。D保留任务所需上下文并去除身份。其他选项带入无关联系方式、账号秘密或全量作答，增加了不必要的数据暴露，也没有改善题目语义审查。', 'workplace-reasoning'),
  make('v13-work-05', '相互冲突的需求', '业务要求“所有草稿立即公开”，教研规则要求“未经审核不公开”。你负责落地，首先应做什么？', ['选择声音更大的一方', '明确冲突与影响，请有决策权限的负责人确认规则和可行替代方案', '偷偷移除审核记录', '同时宣称两项规则已全部满足'], 'B', '两项要求对同一批草稿存在直接冲突，应清楚呈现约束、影响和替代方案，并交由有权限的负责人确认。B可产生明确实施依据。按声音大小决定、删除审核记录或虚报同时满足都没有解决规则冲突。', 'workplace-reasoning'),
  make('v13-work-06', '从集合关系推断', '已知所有分析师都属于项目组；项目组中有些成员参加了培训。仅凭这些条件，哪项一定成立？', ['所有分析师参加培训', '至少一名分析师参加培训', '至少一名项目组成员参加培训', '没有分析师参加培训'], 'C', '题干已经给出项目组有些成员参加培训，因此至少一名项目组成员参加培训必然成立。参加培训者可能是分析师，也可能不是；条件没有说明两个子集合是否相交，所以不能推出所有、部分或没有分析师参加培训。', 'workplace-reasoning'),
  make('v13-work-07', '交付证据', '验收要求“重新登录后能恢复上次保存的内容”。哪个测试最直接验证该要求？', ['保存内容、退出、重新登录并核对服务端恢复内容', '只检查保存按钮颜色', '只在页面内切换标签', '看到提示成功就不再读取'], 'A', '需求包含持久保存和重新登录恢复。A实际走过保存、退出、重登、读取并核对，覆盖验收链路。按钮颜色、页面切换或成功提示都不能单独证明服务端持久化与身份恢复正确，需要读取真实结果。', 'workplace-reasoning', 'easy'),
  make('v13-work-08', '固定资源下的排期', '一名审核员每天最多审核4题。有12题待审，每题只需该审核员的一次审核且不能并行增加人手。最少需要多少个工作日？', ['1天', '2天', '4天', '3天'], 'D', '每天最多4题，12题至少需要12/4=3个工作日。题目明确只有一名审核员且不增加并行资源；不能用人手扩张假设缩短排期。这是给定资源和工作量下的下界计算，不代表正式双审流程只需一次审核。', 'workplace-reasoning', 'easy'),
]);
export const SAMPLE_VERSION = 'v13-samples-1';
export const SAMPLE_QUESTIONS = freeze([
  make('sample-funnel', '样例：相邻步骤转化率', '100人查看活动，80人打开报名表，40人提交报名。打开报名表到提交的转化率是多少？', ['40%', '50%', '80%', '20%'], 'B', '该步骤分母是已经打开报名表的80人，分子是提交的40人，所以40/80=50%。40%是从查看活动到提交的整体转化率，80%是查看到打开的转化率。先确定比较的两个步骤，再用后一步人数除以前一步人数。', 'data-reasoning', 'easy'),
  make('sample-priority', '样例：给定规则的排序', '本教学例规定得分=收益÷成本。甲收益6成本3，乙收益8成本2。按该规则优先哪个方案？', ['甲', '乙', '相同', '无法算出'], 'B', '甲得分6/3=2，乙得分8/2=4，因此乙优先。题目已限定排序规则，直接代入计算即可。在实际产品决策中仍会考虑风险与依赖，本题只训练读取规则、计算和比较，不生成个人职业适配结论。', 'product-reasoning', 'easy'),
  make('sample-logic', '样例：依赖关系', 'B必须在A完成后开始，C必须在B完成后开始。哪项执行顺序可行？', ['B→A→C', 'A→C→B', 'A→B→C', 'C→B→A'], 'C', 'B依赖A，所以A在B前；C依赖B，所以B在C前。合起来只能按A→B→C的方向执行，选C。其他选项至少违反一个先决条件。这个样例训练任务依赖的识别，不属于标准化心理或潜质测评。', 'workplace-reasoning', 'easy'),
  make('sample-experiment', '样例：两组观测差值', 'A组100人有20人完成，B组100人有25人完成。B组完成率比A组高多少个百分点？', ['25个百分点', '5个百分点', '20个百分点', '不能计算'], 'B', 'A组完成率20/100=20%，B组25/100=25%，相减得到5个百分点。相对增长为5%/20%=25%，但题目问的是百分点。观测差值可直接计算；要判断总体影响还需要实验设计与统计证据。', 'data-reasoning', 'easy'),
].map(q => ({ ...q, mode: 'sample', status: 'sample', countsForCareer: false, qualityFlags: ['teaching-sample'], qualityEvidence: {} })));
export const PAPER_SEEDS = freeze([{
  id: 'v13-product-data', title: '产品与数据原创模拟卷', version: 1,
  kind: 'recruitment-mock', questionIds: QUESTION_SEEDS.slice(0, 16).map(q => q.id), durationSeconds: 1800,
  description: '平台原创岗位知识模拟练习；仅在全部题目真实双审发布后开放，不标称企业真题或心理评估。',
}]);
const sqlValue = value => "'" + String(value).replaceAll("'", "''") + "'";
function seedStatements() {
  const statements = [];
  for (const q of QUESTION_SEEDS) {
    statements.push(`INSERT OR IGNORE INTO exam_questions(id,version,status,data_json,author_ids_json,created_at,updated_at) VALUES(${sqlValue(q.id)},1,'draft',${sqlValue(JSON.stringify(q))},'[]',${sqlValue(INITIAL_TIME)},${sqlValue(INITIAL_TIME)})`);
    // Snapshot the persisted initial row; never overwrite an existing version or human revision.
    statements.push(`INSERT OR IGNORE INTO exam_question_versions(question_id,version,data_json,author_ids_json,created_by,created_at) SELECT id,version,data_json,author_ids_json,NULL,created_at FROM exam_questions WHERE id=${sqlValue(q.id)} AND version=1`);
  }
  for (const paper of PAPER_SEEDS) statements.push(`INSERT OR IGNORE INTO exam_papers(id,data_json,version,created_at) VALUES(${sqlValue(paper.id)},${sqlValue(JSON.stringify(paper))},1,${sqlValue(INITIAL_TIME)})`);
  return statements;
}
export function buildExamSeedSQL() { return '-- v13 original drafts only; no human approvals or staff grants.\n' + seedStatements().map(sql => sql + ';').join('\n') + '\n'; }
export async function seedExamQuestions(store) { return store.db.batch(seedStatements().map(sql => store.stmt(sql))); }
