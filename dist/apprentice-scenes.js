import {AVATARS,storyLine} from './apprentice-narrative.js';

export function avatarMark(profile,icon,extra=''){
 const a=AVATARS.find(x=>x.id===profile.avatar)||AVATARS[0];
 return `<span class="player-mark" data-color="${a.color}" ${extra}>${icon(a.icon)}</span>`;
}
export function profileForm(profile,{e,icon,settings=false}){
 return `<form data-form="${settings?'profile':'register'}" class="profile-form" novalidate>
   <label class="field-label" for="player-name">同事该怎么称呼你？</label>
   <input id="player-name" name="nickname" data-profile-name type="text" autocomplete="nickname" maxlength="32" value="${e(profile.name)}" placeholder="昵称就好" aria-describedby="name-note profile-error" required>
   <p id="name-note" class="name-note">最多16个字，之后可以在工牌里修改。</p>
   <fieldset class="avatar-picker"><legend>给工牌选个图案</legend><div>${AVATARS.map(a=>`<button type="button" data-action="avatar" data-avatar="${a.id}" aria-label="选择${a.label}图案" aria-pressed="${profile.avatar===a.id}">${avatarMark({avatar:a.id},icon)}<span>${a.label}</span></button>`).join('')}</div></fieldset>
   <div class="employee-badge"><span class="badge-team">AI 产品组</span><div>${avatarMark(profile,icon,'data-avatar-preview')}<span><strong data-name-preview>${e(profile.name)||'你的称呼'}</strong><small>AI 产品实习生</small></span></div><span class="badge-caption">带教：林岚 · 产品负责人</span></div>
   <p id="profile-error" class="profile-error" role="alert" hidden></p>
   <button type="submit" class="primary profile-submit">${settings?'保存称呼和图案':'领工牌，进办公室'} ${icon('arrow')}</button>
   <p class="profile-storage">体验档案和进度保存在这台设备上。</p>
 </form>`;
}
export function enrollmentView(s,{e,icon,draft}){
 return `<div class="enrollment-shell"><header><a class="brand" href="apprentice.html"><span class="brand-mark">${icon('spark')}</span><span>职场前传<small>你的第一份产品工作</small></span></a><span class="arrival-time">第一天 · 08:55</span></header>
 <main id="current-task" data-step="registration" tabindex="-1" class="enrollment-main">
   <section class="arrival-scene"><div class="arrival-photo"></div><div class="arrival-copy"><h1>今天，<br>你来做产品经理。</h1><p>一款刚起步的 AI 产品，<br>几个等着认识你的同事。<br>先领工牌，然后去找林岚。</p><div class="arrival-cast"><span>林岚 / 带教</span><span>许知 / 设计</span><span>陈屿 / 研发</span></div></div></section>
   <section class="registration-paper" aria-label="入职登记"><div class="registration-heading"><span>${icon('file')}</span><div><h2>入职登记</h2><p>${s.index>0?'登记称呼后，就能接着上次的进度体验。':'不用真名，用你想被同事叫的名字就好。'}</p></div></div>${profileForm(draft,{e,icon})}</section>
 </main><footer class="entry-footer"><span>AI 产品经理 · AI 产品组</span><span>入职之后，随时可以找带教。</span></footer></div>`;
}
export function narrativeView(s,scene,{e,icon,people,replay=false,entering=false,speakerChanged=false,workspaceAvailable=false}){
 const cursor=s.story.cursor[scene.id]||0,line=storyLine(s,scene.id,cursor),p=people[line.speaker],last=cursor===scene.lines.length-1;
 const actions={welcome:'去了解产品经理',review:'开始和同事讨论',release:'去试试两周后的版本',bridge:'试用新功能',development:'回复陈屿',audit:'开始走查'};
 return `<div class="narrative-shell ${entering?'is-entering':''}"><header><a class="brand" href="apprentice.html"><span class="brand-mark">${icon('spark')}</span><span>职场前传<small>AI 产品组 / 你的工作现场</small></span></a><nav aria-label="剧情工具"><button class="profile-chip" data-action="profile" aria-label="修改你的体验档案">${avatarMark(s.profile,icon)}<span>${e(s.profile.name)}</span></button>${workspaceAvailable?`<button class="nav-button" data-action="workspace">${icon('folder')}<span>工作台</span></button>`:''}<button class="nav-button" data-action="help">${icon('help')}<span>问林岚</span></button></nav></header>
 <main id="current-task" data-step="${s.index===0?'welcome':e(scene.id=== 'welcome'&&replay?'replay':scene.id)}" data-scene="${scene.id}" tabindex="-1" class="narrative-stage">
   <div class="narrative-photo"></div><div class="narrative-shade"></div>
   <div class="scene-location"><span>${icon('clock')} ${e(scene.time)}</span><h1>${e(scene.title)}</h1><span>${e(scene.place)}</span></div>
   <button data-action="skip-scene" class="skip-scene">${replay?'返回当前工作':'跳过这段过场'} ${icon('arrow')}</button>
   ${p?`<img class="narrative-person ${speakerChanged?'speaker-enter':''}" src="assets/story/${p.image}.png" alt="${e(p.name)}" width="1024" height="1536">`:'<div class="empty-office-note">办公室的早晨</div>'}
   <div class="scene-cast" aria-label="在场的同事">${Object.entries(people).map(([key,person])=>`<span class="${key===line.speaker?'speaking':''}">${e(person.name)}<small>${key==='mentor'?'带教':key==='design'?'设计':'研发'}</small></span>`).join('')}</div>
   <section class="dialogue-box ${line.speaker==='narrator'?'narration':''}" aria-label="当前对白"><div class="dialogue-heading"><div><strong>${p?e(p.name):'旁白'}</strong><span>${p?e(p.job):'你的第一天'}</span></div><span>${cursor+1} / ${scene.lines.length}</span></div><p class="dialogue-line">${e(line.text)}</p><div class="dialogue-actions"><button data-action="scene-back" class="text-button" ${cursor===0?'disabled':''}>${icon('back')} 上一句</button><span class="scene-key-hint">空格键也可以继续</span><button data-action="scene-next" class="primary">${last?(replay?'回到当前工作':actions[scene.id]):'下一句'} ${icon('arrow')}</button></div></section>
 </main><footer class="narrative-footer"><span>对白进度已保存</span><span>读完再继续，按自己的节奏来。</span></footer></div>`;
}
