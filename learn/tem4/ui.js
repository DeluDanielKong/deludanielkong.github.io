'use strict';
const mainNav=[['home','备考首页','首页','home'],['papers','历年真题','真题','stack'],['practice','专项训练','专项','grid'],['exam','整卷模考','模考','clock'],['words','词汇复习','词汇','book'],['stats','我的学习','我的','chart']];
function missing(){return empty('没有找到这份练习','请检查链接，或从题型目录进入。',link('home','返回首页','btn primary'))}
function chrome(){
 const active=({paper:'papers',book:'stats',area:'practice',group:'practice',tag:'practice',one:'stats',lesson:'practice',mock:'exam',class:'stats',library:'stats',review:'stats',guide:'stats',plan:'stats',result:'stats'})[page]||page;
 const nav=(small=false)=>mainNav.map(([key,label,short,svg])=>`<a href="#${key}" ${key===active?'aria-current="page"':''}>${small?icon(svg,21)+short:label}</a>`).join('');
 const label=mainNav.find(a=>a[0]===active)?.[1]||'英语专业四级';
 $('#mast').innerHTML=`<div class="wrap"><a class="brand" href="../"><img src="mark.svg" alt="" width="36" height="36">语途</a>${link('home','TEM-4','course')}<nav aria-label="主导航">${nav()}</nav>
 <a href="../" class="to-lab">${icon('back',16)}学习首页</a>${btn('copy',icon('share',19),'square',route,'aria-label="分享本页" title="复制链接"')}</div>`;
 $('#dock').innerHTML=nav(true);
 $('#foot').innerHTML=`<span>语途　/　英语专业四级</span><div>${link('guide','考试指南')}${link('library','我的资料')}${link('class','教师工具')}<a href="../#sources">其他考试</a></div>`;
 document.title=(page==='home'?'专四备考':label)+' · 语途';
}
async function render(){
 const token=++renderToken;
 stopTrack();closeModal();selectedText='';
 route=location.hash.slice(1)||'home';
 if(!/^[a-zA-Z0-9_.~/-]{1,2200}$/.test(route))route='missing';
 [page,arg='',sub='']=route.split('/');
 const writing=page==='work'&&S.draft||page==='result'&&sub;
 document.body.classList.toggle('working',!!writing);
 chrome();
 if(!['work','result','book','words'].includes(page))await shelf.load('');
 try{
   const view=Object.hasOwn(views,page)?views[page]:missing;
   const content=await view();
   if(token!==renderToken)return;
   app.innerHTML=content;
   if($('h1'))document.title=$('h1').textContent+' · 语途专四';
   if(page==='words')applyWords();
   if(page==='class')updateClass();
   if($('#worksheet'))await drawItem();
   if(token!==renderToken)return;
   app.focus({preventScroll:true});window.scrollTo(0,0);
 }catch(err){console.error(err);app.innerHTML=missing()}
}
let importing=false;
async function importFiles(files){
 if(importing||!files.length)return;
 importing=true;
 const failed=[],added=[];
 try{
  await shelf.init();
  for(const [i,file] of files.entries()){
   toast(`正在导入 ${i+1} / ${files.length}`);
   try{added.push(await shelf.put(file))}catch(err){failed.push(file.name+' · '+(err.name==='QuotaExceededError'?'设备存储空间不足':err.message))}
  }
  await shelf.refresh();
 }catch{failed.push('浏览器未能打开本机存储，请检查隐私设置。')}
 importing=false;
 if(added.length){
  const m=added[0];
  const dest=m.year?'paper/'+m.year:m.words?'words/frequency':'book/'+m.id;
  if(files.length===1)go(dest);else goReplace('library');
 }
 if(failed.length)window.setTimeout(()=>dialog(`已导入 ${added.length} 份`,failed.map(line=>`<p>${html(line)}</p>`).join('')),150);
 else toast(`已导入 ${added.length} 份资料`);
}
$('#upload').onchange=e=>{const list=[...e.target.files];e.target.value='';importFiles(list)};
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');
 if(!el||el.disabled)return;
 const act=el.dataset.act;
 if(act==='close'){closeModal();return}
 if(act==='copy'){share(el.dataset.val);return}
 if(Object.hasOwn(actions,act))Promise.resolve().then(()=>actions[act](el.dataset.val,el)).catch(err=>{console.error(err);toast('操作未能完成，请重试')});
});
document.addEventListener('input',e=>{
 const {id,value}=e.target;
 if(id==='answer-text'&&page==='work'&&S.draft){
  const q=activeQ();if(!q||S.draft.checked[q.id])return;
  S.draft.answers[q.id]=value;save();$('#words-now').textContent=countWords(value)+' 词';
 }else if(id==='book-answer'){
  if(value.trim())S.notes[readerKey()]=value;else delete S.notes[readerKey()];save();
 }else if(id==='find-word'&&!e.isComposing){wordFilter=value;applyWords()}
});
document.addEventListener('compositionend',e=>{if(e.target.id==='find-word'){wordFilter=e.target.value;applyWords()}});
document.addEventListener('change',e=>{
 const {id,value,dataset,checked}=e.target;
 if(id==='page-pick')changePage(+value);
 if(id==='speed'&&$('#track'))$('#track').playbackRate=+value;
 if(id==='word-cat')applyWords();
 if(dataset.class)updateClass();
 if(dataset.task){
  const n=+dataset.task.split('/')[2];(S.plan.schedules??={})[n]??=planTasks(S.plan.days,n);
  S.done[dataset.task]=checked;save();
 }
 if(id==='self-score'){
  const d=activeAttempt(),q=activeQ();if(!d||!q)return;
  if(value==='')delete d.self[q.id];
  else{
   d.self[q.id]=Number(value);
   if(+value<q.pts)S.errors[q.id]=Date.now();else delete S.errors[q.id];
  }
  save();toast('已保存自评');
 }
});
document.addEventListener('selectionchange',saveSelection);
document.addEventListener('timeupdate',e=>{if(e.target.id==='track'&&loopStart!==null&&loopEnd!==null&&e.target.currentTime>=loopEnd)e.target.currentTime=loopStart},true);
document.addEventListener('error',e=>{if(e.target.id==='track'&&e.target.hasAttribute('src'))toast('录音加载失败，请检查网络或重新导入资料。')},true);
document.addEventListener('keydown',e=>{
 if($('#modal').open||page!=='work'||!S.draft||!activeQ()||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,audio,button'))return;
 const q=activeQ(),k=e.key.toUpperCase();
 if(q.kind==='choice'&&k.length===1&&alpha.slice(0,q.options.length).includes(k))actions.answer(k);
 if(k==='ARROWRIGHT'||k==='ARROWLEFT')actions.jump(S.draft.i+(k==='ARROWRIGHT'?1:-1));
});
window.addEventListener('storage',e=>{if(e.key!==rootKey||!e.newValue)return;
 try{const next=JSON.parse(e.newValue);if(next.version!==2)return;
 const different=S.draft?.id!==next.draft?.id;
 S=next;if(page==='work'&&different)render();else if(page!=='work'&&!$('#modal').open&&!document.activeElement.matches('textarea,input,select'))render();
 }catch{}
});
window.addEventListener('hashchange',render);
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();app.focus()});
window.addEventListener('pagehide',()=>{if(S.draft&&page==='work')save()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
$('#modal').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.target.getBoundingClientRect();if(e.clientX<r.x||e.clientY<r.y||e.clientX>r.right||e.clientY>r.bottom)closeModal()}});
(async()=>{
 try{await shelf.init()}catch{console.warn('Local library unavailable')}
 if(S.draft?.end&&S.draft.end<=Date.now()){finish(true);setInterval(tick,1000);return}
 await render();setInterval(tick,1000);
})();
