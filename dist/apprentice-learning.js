// Original, campus-specific exercises; bibliography is in the project knowledge map.
export const LEARNING_STEPS = [
 {id:'ai-basics',chapter:0,mode:'learn',tag:'知识关 01 · 认识大模型',title:"校园助手说场地有空，\n这句话能信吗？",body:"我们用到的大语言模型，简称“大模型”，能根据你给的信息写方案、回答问题。但学校刚改的规定、场地有没有被预订，它未必知道。",action:"看看 Agent 怎么做事",tip:"可以让模型帮忙写草稿。涉及场地状态、学校规定等事实，要看预约记录或其他资料；重要信息还需要核对。"},
 {id:'agent-parts',chapter:0,mode:'learn',tag:'知识关 02 · Agent 的三个组件',title:"校园助手要办事，\n得有这三样。",body:"书里把 Agent 的组成讲成“模型 + 上下文 + 工具”。模型判断下一步做什么，上下文是它当前能看到的信息，工具负责实际查询或计算。把下面三项对应起来。",action:"看看它的工作顺序",tip:"谁来判断，是模型；它知道了哪些信息，是上下文；能用什么接口查询、计算，是工具。后面说的框架，负责把它们连接起来。"},
 {id:'agent-loop',chapter:0,mode:'learn',tag:'知识关 03 · 行动与反馈',title:"查到了结果，\n然后怎么办？",body:"Agent 会根据工具返回的结果决定下一步。拿核对预算来说，把下面四个动作按顺序点出来，看看它该怎样完成这件事。",action:"亲手算一次预算",tip:"得先知道用户要做什么、预算多少，才能调用工具。拿到金额后再判断：超支就调整，没超支就交付。复杂任务可能要重复几次，但要约定什么时候停止。"},
 {id:'agent-lab',chapter:0,mode:'learn',tag:'知识关 04 · 一个真实工具',title:"这份活动方案，\n600元够不够？",body:"下面是给20人活动准备的费用。点一下计算，看看有没有超过600元；如果超了，改一项费用再算。",action:"去了解小宇的需求",tip:"240+270+150是660元，比预算多了60元。比如把机动费用改成90元，就能控制在600元内。改完还要重新计算，不能把总预算改大。"},
 {id:'agent-framework',chapter:1,mode:'learn',tag:'工作中的知识关 · 框架与验收',title:"“框架接好了，\n是不是就能上线了？”",body:"研发说的框架，会帮忙组织上下文、调用工具、记录任务做到哪一步。你还得和团队约定：结果怎样才算能用，缺资料或执行失败时怎么办，什么时候停止。",action:"找设计和研发讨论",tip:"可以跟研发逐项确认：费用会不会超支，缺信息会不会补问，没接预约系统会不会说已预约，反复失败能不能停下来。框架接好后，这些仍要检查。"}
];
export const PARTS = [
 {id:'decision',title:'理解“20人、600元”，选择下一步怎么做',correct:'model'},
 {id:'information',title:'本次人数、预算、时长，以及工具返回的金额',correct:'context'},
 {id:'action',title:'能够实际计算费用的接口',correct:'tools'}
];
export const LOOP = [
 {id:'observe',label:'检查工具返回的总额'},
 {id:'decide',label:'根据是否超支，调整或交付'},
 {id:'call',label:'调用预算计算工具'},
 {id:'read',label:'读取用户目标和600元预算'}
];
export const KNOWLEDGE = {
 model:{"title": "大模型", "text": "你给它问题和材料，它可以生成内容，也可以提出下一步要做什么。不过，回答得肯定不代表查证过。最新消息或学校内部资料，通常还需要另外提供。", "apply": "写需求时说清要给校园助手什么信息、希望拿到什么结果，以及哪些内容必须核实。"},
 context:{"title": "上下文与提示词", "text": "模型这一次能看到的目标、资料、对话记录和工具结果，合起来叫上下文。提示词是其中的任务说明或规则；一条说明补不上原本没有的事实。", "apply": "人数、预算、时长没给全时，让校园助手一起问清。和同事讨论时，也要带上对方需要的信息。"},
 tools:{"title": "工具调用", "text": "模型可以请求查资料、算费用，但要由程序实际调用工具，再把结果送回来。模型写出“已预约”，不代表预约系统里真的有了记录。", "apply": "预算要用数字算；没有接预约接口，就告诉用户还需要自己订场地。"},
 loop:{"title": "执行循环与规划", "text": "任务复杂时，可以拆成几步。每做完一步，看一下结果，再决定接着做什么。也要约好最多重试几次、花多少资源、遇到什么情况停止。", "apply": "算出预算超了，就调整费用再算。工具一直失败时，要停下来说明情况。"},
 rag:{"title": "知识库与检索", "text": "把相关资料存起来，收到问题后找出用得上的片段，再交给模型回答，这就是常说的检索。找到材料以后，还得核对出处、版本和适用范围。", "apply": "公告没写报名截止日期，就留作待确认。别把另一场活动的日期补进来。"},
 memory:{"title": "记忆", "text": "当前对话里的信息，和下次打开还能用的记录，不是同一回事。需要长期记住的偏好要另外保存，也要允许用户修改、删除。", "apply": "这里的进度保存在你的浏览器里。它能让你继续上次的体验，不代表模型会永久记住这些对话。"},
 evaluation:{"title": "评估与验收", "text": "验收时拿事先说好的要求，一项项对照实际结果。除了做得对不对，还要看失败次数、等待时间和费用。不能只凭 Agent 回复“完成了”就放行。", "apply": "这次要核对费用和公告内容，也要点卡片试试。修好后再测一次，上线后再观察用户用得怎样。"},
 framework:{"title": "Agent 框架与协作", "text": "框架把模型、工具和任务状态组织起来。需要多个角色时，还要分清谁负责什么、能看到哪些信息，结果由谁检查。角色加得多，也可能更难配合。", "apply": "设计和研发各自收到相关需求；是否通过验收，要看实际检查结果。"}
};
export const KNOWLEDGE_AT = {brief:'context',boundary:'tools',prototype:'loop',review:'framework',test:'rag',bridge:'memory',metrics:'evaluation',interviews:'model',panel:'context',review2:'framework',development:'tools',audit:'evaluation',validation:'evaluation'};
export function freshLearning(){return {parts:{},partsChecked:false,partsPassed:false,loop:[],loopChecked:false,loopPassed:false,lab:{material:240,snack:270,reserve:150},labResult:null,attempts:[],notice:''};}
export function checkParts(l){l.partsChecked=true;l.partsPassed=PARTS.every(p=>l.parts[p.id]===p.correct);l.attempts.push({exercise:'parts',passed:l.partsPassed});return l.partsPassed;}
export function checkLoop(l){l.loopChecked=true;l.loopPassed=l.loop.join(',')==='read,call,observe,decide';l.attempts.push({exercise:'loop',passed:l.loopPassed});return l.loopPassed;}
export function calculateBudget(values,limit=600){
 if(['material','snack','reserve'].some(k=>values[k]===undefined||String(values[k]).trim()===''))return {ok:false,error:'请明确填写每一项费用；没有费用时填0。'};
 const numbers=['material','snack','reserve'].map(k=>Number(values[k]));
 if(numbers.some(n=>!Number.isFinite(n)||n<0||n>600||!Number.isInteger(n)))return {ok:false,error:'请输入0到600之间的整数金额。'};
 const total=numbers.reduce((a,b)=>a+b,0);return {ok:true,limit,total,remaining:limit-total,withinBudget:total<=limit,items:{material:numbers[0],snack:numbers[1],reserve:numbers[2]}};
}
export function learningPass(s,id){
 switch(id){
  case 'ai-basics':return s.answers['ai-basics']==='verify';
  case 'agent-parts':return s.learning.partsPassed&&PARTS.every(p=>s.learning.parts[p.id]===p.correct);
  case 'agent-loop':return s.learning.loopPassed&&s.learning.loop.join(',')==='read,call,observe,decide';
  case 'agent-lab':return s.learning.labResult?.ok&&s.learning.labResult?.withinBudget&&['material','snack','reserve'].every(k=>Number(s.learning.lab[k])===s.learning.labResult.items[k]);
  case 'agent-framework':return s.answers['agent-framework']==='criteria';
  default:return null;
 }
}

export function isTentative(value){return /假设|可能|我猜|猜测|推测|猜想|尚待|待验证|继续确认|(?:还|仍|尚|需要|需|进一步|有待).{0,6}验证|未(?:证实|验证)|不能证明/.test(String(value||''));}
export function unnegated(value,pattern){
 const input=String(value||'');const re=new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g');
 return [...input.matchAll(re)].some(m=>!/不(?:会|能|应|要|需|需要|允许|代表)?\s*$|无法\s*$|尚未\s*$|未\s*$|没有\s*$/.test(input.slice(Math.max(0,m.index-10),m.index)));
}
export function claimsCausality(value){return unnegated(value,/证明|必然|一定会|已证实/);}
