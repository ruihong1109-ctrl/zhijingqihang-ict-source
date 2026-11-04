// Original fictional case material. Context and source disclosure live in the case notes.
export const project={id:'TP-247',name:'日程概览改版',company:'同频',client:'拾光活动策划',sprint:'2026.10.12 — 10.16',deadline:'10 月 16 日 · 周五 18:00',researchDate:'2026.10.09',build:'0.8.3-rc1'};
export const feedback=[
 {id:'CS-1048',name:'何佳',role:'拾光活动策划 · 项目协调',date:'10.08 · 16:24',title:'“客户在电话里问哪天方便，我要来回翻列表。”',body:'昨天客户想约 12 到 23 日之间的一天。我一边接电话，一边翻已有活动，再对照电脑日历。列表里没有空闲的日期，我确认了快一分钟。其实我想先看哪天没安排，再点进去核对。',kind:'电话约期'},
 {id:'CS-1051',name:'唐祺',role:'拾光活动策划 · 活动执行',date:'10.09 · 09:17',title:'“工作坊连续两天，第二天也要算占用。”',body:'我们 18—19 日有全天工作坊。只看到开始的 18 日，会以为 19 日可以约新活动。安排下一场之前，我需要知道每一天的占用情况，取消的活动也不能再算进去。',kind:'连续活动'},
 {id:'CS-1057',name:'周宁',role:'漫野设计工作室 · 客户经理',date:'10.09 · 14:06',title:'“能不能拖一下改期？再加个会前提醒。”',body:'客户沟通常改时间，现在点开详情可以修改，但步骤有点多。如果能拖动会更方便。提醒也想要，不过我们暂时还会在工作群里通知。',kind:'效率诉求'}
];
export const taskRecords=[
 {id:'U01',role:'项目协调',seconds:24,note:'对照纸质月历'},
 {id:'U02',role:'活动执行',seconds:45,note:'反复滚动事件列表'},
 {id:'U03',role:'客户经理',seconds:31,note:'切换到系统日历'},
 {id:'U04',role:'行政协调',seconds:27,note:'记下占用日期后排除'},
 {id:'U05',role:'活动执行',seconds:64,note:'需要重新确认跨天范围'},
 {id:'U06',role:'项目协调',seconds:52,note:'来回检查相邻日期'},
 {id:'U07',role:'客户经理',seconds:88,note:'打开多个事件核对'},
 {id:'U08',role:'行政协调',seconds:29,note:'借助电脑月历'},
 {id:'U09',role:'项目协调',seconds:41,note:'把已有事件写在便笺上'},
 {id:'U10',role:'活动执行',seconds:19,note:'熟悉本周活动安排'},
 {id:'U11',role:'客户经理',seconds:57,note:'向同事二次确认'},
 {id:'U12',role:'行政协调',seconds:72,note:'逐日排除已有活动'}
];
export function summarizeTasks(records=taskRecords){const times=records.map(x=>x.seconds).sort((a,b)=>a-b),n=times.length;return {total:n,within30:records.filter(x=>x.seconds<=30).length,over30:records.filter(x=>x.seconds>30).length,median:n?(n%2?times[(n-1)/2]:(times[n/2-1]+times[n/2])/2):0};}
export const research=summarizeTasks();
export const referenceBrief={problem:'项目协调者在电话约期时，需要快速找出空闲日期；旧列表只展示已有事件，必须反复对照外部月历。',goal:'让同一组使用者在 30 秒内找到一个空闲日期，并能核对当天具体事件。',rationale:'先解决看清日期占用的任务，复用已有数据。拖拽和提醒进入后续需求池。功能安排 2 日，预留 1 日给走查修复。',acceptance:'点击 15 日显示当天两场事件；18—19 日都显示工作坊；20 日已取消的沟通不占用日期；选中日期与详情一致。',view:'month',features:['overview','jump','span']};
