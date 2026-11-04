import {openingBeats} from './story.js';

// Presentation only. Completion and progress belong to the application.
export function createStoryPlayer({dialog,onFinish,icons}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,timer,playing=false,narrating=false,replay=false,beats=openingBeats,kind='opening',stage=0;
 function stop(){clearTimeout(timer);window.speechSynthesis?.cancel();}
 function schedule(){clearTimeout(timer);const beat=beats[index];if(playing&&beat.duration&&!document.hidden)timer=setTimeout(()=>{if(index<beats.length-1){index++;draw();}},beat.duration);}
 function draw(){
  dialog.scrollTop=0;stop();const b=beats[index],last=index===beats.length-1;
  const labels={boss:['林岚','产品负责人'],design:['许知','产品设计师'],eng:['陈屿','研发负责人']};
  const focused=document.activeElement?.dataset.story;
  dialog.innerHTML=`<div class="story-stage ${b.role?'has-person':'arrival'} ${kind==='chapter'?'chapter-interlude':''}" style="--scene:url('./assets/story/${b.scene}.png')" data-beat="${index}">
   <div class="story-top"><span>职场前传 <small>Before Day One</small></span><div><button data-story="sound" aria-pressed="${narrating}" aria-label="${narrating?'关闭剧情朗读':'开启剧情朗读'}"><i aria-hidden="true" data-lucide="${narrating?'volume-2':'volume-x'}"></i></button><button data-story="skip">直接进入工作台 <i aria-hidden="true" data-lucide="skip-forward"></i></button></div></div>
   <div class="story-location">${b.time}</div>
   ${b.role?`<img class="story-character" width="1024" height="1536" decoding="async" src="./assets/story/${b.role}.png" alt="${labels[b.role][0]}的人物肖像"><div class="character-caption"><strong>${labels[b.role][0]}</strong><span>${labels[b.role][1]}</span></div>`:''}
   <div class="story-dialogue"><span class="story-speaker">${b.role?labels[b.role][0]+' · '+labels[b.role][1]:'你的职场前传'}</span><h1 id="story-title">${b.title}</h1><p>${b.text}</p><div class="story-cue">${b.cue}</div><div class="story-controls"><div class="story-pages" aria-label="剧情进度">${beats.map((_,i)=>`<span class="${i===index?'active':i<index?'passed':''}" aria-label="第 ${i+1} 幕${i===index?'，当前':''}"></span>`).join('')}</div><button data-story="back" ${index===0?'disabled':''} aria-label="上一幕"><i aria-hidden="true" data-lucide="arrow-left"></i></button>${last||kind==='chapter'?'':`<button data-story="pause" aria-pressed="${!playing}">${playing?'暂停':'自动播放'}</button>`}<button data-story="next" class="story-next">${last?(replay?'回到工作台':b.finishLabel||'去看客户反馈'):'继续剧情'} <i aria-hidden="true" data-lucide="arrow-right"></i></button></div></div>
  </div>`;
  icons();if(focused)dialog.querySelector(`[data-story="${focused}"]`)?.focus({preventScroll:true});
  if(narrating&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(b.text);u.lang='zh-CN';u.rate=1;window.speechSynthesis.speak(u);}
  schedule();
 }
 function finish(skip){stop();dialog.close();onFinish({skip,replay,kind,stage});}
 dialog.addEventListener('click',e=>{
  const action=e.target.closest('[data-story]')?.dataset.story;
  if(action==='skip')return finish(true);
  if(action==='next'){if(index===beats.length-1)return finish(false);index++;draw();}
  if(action==='back'&&index>0){index--;draw();}
  if(action==='pause'){playing=!playing;draw();}
  if(action==='sound'){narrating=!narrating;draw();}
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(true);});
 dialog.addEventListener('close',stop);
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(dialog.open&&!document.hidden)schedule();});
 reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;if(dialog.open)draw();}});
 return {open({isReplay=false,chapter=null,chapterStage=0,portal=false}={}){stop();index=0;replay=isReplay;beats=chapter||openingBeats;kind=chapter?'chapter':'opening';stage=chapterStage;playing=kind==='opening'&&!reduced.matches;narrating=false;dialog.classList.toggle('portal-entry',portal&&!reduced.matches);draw();if(!dialog.open)dialog.showModal();dialog.querySelector('[data-story="next"]')?.focus({preventScroll:true});},close(){stop();dialog.close();}};
}
