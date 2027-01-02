'use strict';
function selected(){
 if(page==='group'){const g=groups.get(arg);return {title:g?.name,ids:g?.ids||[]}}
 if(page==='tag'){const t=grammarTags()[+arg];return {title:t,ids:allQ().filter(q=>q.sec==='grammar'&&t&&q.tag===t).map(q=>q.id)}}
 if(page==='mock')return {title:papers.find(p=>p.id===arg)?.title,ids:setIds(arg)};
 if(page==='paper'){
  const y=+arg,s=part(sub),extra=sub==='extra';
  const ids=paperItems(y,known(y),extra).filter(id=>!s||getQ(id).sec===s.id);
  return {title:extra?realTitle(y,true):bookName(y)+(s?' · '+s.name:''),ids};
 }
 if(page==='lesson')return classData();
 if(page==='one')return {title:groupTitle(getQ(arg)),ids:[arg]};
 if(page==='review'){
  const o=arg==='fav'?S.fav:arg==='notes'?S.notes:S.errors;
  return {title:arg==='fav'?'收藏重练':arg==='notes'?'笔记重练':'错题重练',ids:validIds(o).filter(id=>!sub||getQ(id).sec===sub)};
 }
 return {title:'',ids:[]};
}
actions.launch=minutes=>{
 const d=S.draft;
 if(d&&d.path===route&&Number(d.minutes)===Number(minutes))return go('work');
 if(d)return dialog('还有一份练习没有交卷',`<p>${html(d.title)}，已答 ${savedCount(d)} / ${d.ids.length} 题。交卷后可在学习记录中回看。</p>`,btn('close','取消','btn plain')+btn('replace','交卷并开始新练习','btn plain',minutes)+link('work','继续上次练习','btn primary'));
 start(minutes);
};
actions.replace=minutes=>{closeModal();finish(false,true);start(minutes)};
function start(minutes){
 const info=selected();
 if(!info.ids.length)return toast('请先选择练习');
 const now=Date.now();
 S.draft={id:dateId()+'a',path:route,title:info.title,ids:info.ids,i:0,minutes:+minutes,start:now,end:+minutes?now+Number(minutes)*60000:0,answers:{},checked:{},flags:{},played:{},times:{}};
 save();go('work');
}
function grade(d){
 const results=d.ids.map(id=>{
  const q=getQ(id),a=d.answers[id];
  const ok=q?mark(q,a):null;
  const rec={id,ok,sec:q?.sec||'',pts:q?.pts||1};
  if(q?.year&&q.a)rec.localAnswer=q.a;
  if(ok===false)S.errors[id]=Date.now();
  if(ok===true)delete S.errors[id];
  return rec;
 });
 return {...d,ts:Date.now(),done:savedCount(d),results,self:{},n:results.filter(r=>r.ok!==null).length,correct:results.filter(r=>r.ok===true).length};
}
function finish(auto=false,quiet=false){
 if(!S.draft)return;
 const report=grade(S.draft);
 report.auto=auto;
 S.log.unshift(report);S.draft=null;save();closeModal();stopTrack();
 if(!quiet)goReplace('result/'+report.id);
}
actions.submit=()=>{
 const d=S.draft,n=d.ids.length-savedCount(d);
 ask('确认交卷？',n?`还有 ${n} 题未答。可自动评分的空题将按答错记录。`:'交卷后可以查阅解析并为主观题评分。','交卷','finish');
};
actions.finish=()=>finish();
function tick(){
 const d=S.draft;if(!d?.end)return;
 const left=Math.ceil((d.end-Date.now())/1000);
 if(left<=0){finish(true);return}
 const timer=$('#timer');if(timer){timer.textContent=clockText(left);timer.classList.toggle('urgent',left<180)}
}
function activeAttempt(){return page==='work'?S.draft:S.log.find(a=>a.id===arg)}
function currentIndex(){return page==='work'?S.draft.i:Math.max(0,Number(sub)-1)}
function activeQ(){return getQ(activeAttempt()?.ids[currentIndex()])}
function card(d,review=false){
 const map=new Map();
 d.ids.forEach((id,i)=>{
  const q=getQ(id),r=review?d.results[i]:null,answer=d.answers[id];
  const group=q?.sec||r?.sec||'';
  if(!map.has(group))map.set(group,[]);
  const cl=review?(r.ok===true?'right':r.ok===false?'wrong':Object.hasOwn(d.self,id)?'self':''):d.checked[id]&&mark(q,answer)===false?'wrong':hasAnswer(answer)?'answered':'';
  const label=q?String(q.n):String(i+1);
  map.get(group).push(btn('jump',html(label.replace('D','听写').replace('W','写作')),`number ${cl} ${d.flags[id]?'flagged':''} ${(!review||sub)&&i===currentIndex()?'here':''}`,i,`aria-label="${html(labelFor(group)+' '+label)}"`));
 });
 return [...map.entries()].map(([sec,items])=>`<section class="numbers"><strong>${labelFor(sec)}</strong><div>${items.join('')}</div></section>`).join('');
}
actions.showCard=()=>dialog('答题卡',`<p>实色为已答，右上角圆点为存疑。</p>`+card(S.draft));
function diff(expected,input){
 const tok=s=>(s||'').replace(/’/g,"'").match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g)?.slice(0,400)||[];
 const a=tok(expected),b=tok(input),n=a.length,m=b.length;
 const eq=(i,j)=>a[i].toLowerCase()===b[j].toLowerCase();
 const d=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)d[i][j]=eq(i,j)?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1]);
 let i=0,j=0;const result=[];
 while(i<n||j<m){
  if(i<n&&j<m&&eq(i,j)){result.push(html(a[i++]));j++}
  else if(i<n&&(j===m||d[i+1][j]>=d[i][j+1]))result.push(`<ins>${html(a[i++])}</ins>`);
  else result.push(`<del>${html(b[j++])}</del>`);
 }
 return `<h3>逐词对照</h3><small>下划线表示漏写，删除线表示多写。忽略大小写和标点。</small><p class="diff" lang="en">${result.join(' ')}</p>`;
}
function solution(q,d,i,review){
 const a=d.answers[q.id],r=review?d.results[i]:null;
 const result=r?r.ok:mark(q,a),data=q.year?shelf.current():null;
 const expected=r?.localAnswer||q.a||(q.kind==='dictation'&&data?.dictation)||'';
 const first=q.first||'';
 const given=expected?.match(/^.*?[.!?](?=\s|$)/)?.[0];
 const includeFirst=first||(q.year&&given&&a&&!normalize(a).startsWith(normalize(given).slice(0,12))?given:'');
 const text=q.kind==='choice'&&expected?expected+' '+(q.options[alpha.indexOf(expected)]||''):expected;
 const score=d.self?.[q.id];
 const manual=review&&result===null;
 const tips={writing:'检查是否准确概括材料、立场明确、论据充分，并核对衔接、用词和语法。',short:'核对原文依据、关键信息和题目规定的字数。',dictation:'对照原文，逐句核对漏词、拼写、单复数和标点。',gap:'核对拼写和提纲中的语法形式。',choice:'请按手中试卷的答案核对。'};
 return `<section class="answer ${result===false?'bad':''}"><div class="spread"><h3>${result===null?'自行核对':result?'回答正确':'需要订正'}</h3>${result!==null?`<strong>${result?q.pts:0} / ${q.pts} 分</strong>`:''}</div>
 ${q.kind==='choice'?`<p>你的选择　${html(a||'未答')}</p>`:''}
 ${text?`<b>${q.kind==='writing'?'参考范文':q.kind==='dictation'?'听写原文':'参考答案'}</b><div class="answer-copy" lang="en">${lines(text)}</div>`:''}
 ${q.kind==='dictation'&&expected&&a?diff(expected,includeFirst+' '+a):''}
 ${q.why?`<p>${html(q.why)}</p>`:''}
 ${q.script&&q.kind!=='dictation'?`<details><summary>听力原文</summary><div class="passage" lang="en">${lines(q.script)}</div></details>`:''}
 ${result===null?`<p>${tips[q.kind]}</p>`:''}
 ${manual?`<label class="self-mark">自评分 <select id="self-score" aria-label="自评分"><option value="">待评</option>${Array.from({length:q.pts+1},(_,s)=>`<option value="${s}" ${s===score?'selected':''}>${s} / ${q.pts}</option>`).join('')}</select></label>`:''}
 ${q.tag?`<small>考点　${html(q.tag)}</small>`:''}
 ${review&&result===false?link(q.tag&&grammarTags().includes(q.tag)?'tag/'+grammarTags().indexOf(q.tag):'area/'+q.sec,'再练同类题 '+icon('next',16)):''}</section>`;
}
function answerFields(q,d,i,locked){
 const a=d.answers[q.id]||'',dis=locked?' disabled':'';
 if(q.kind==='choice'){
  const used=new Map();
  if(q.sec==='cloze')for(const id of d.ids){const x=getQ(id);if(x?.group===q.group&&x.sec==='cloze'&&id!==q.id&&d.answers[id])used.set(d.answers[id],x.n)}
  const compact=q.year?' letters':q.sec==='cloze'?' choices-cloze':'';
  return `<div class="choices${compact}" role="group" aria-label="选项">${q.options.map((opt,j)=>{
   const k=alpha[j],t=used.get(k);
   return btn('answer',`<span>${k}</span>${opt?`<div lang="en">${html(opt)}</div>`:''}${t?`<small>已选 ${t}</small>`:''}`,`choice ${k===a?'picked':''} ${locked&&k===q.a?'correct':''} ${t?'used':''}`,k,`aria-pressed="${k===a}"${dis}`);
  }).join('')}</div>`;
 }
 const limit=({gap:100,short:500,writing:10000,dictation:4000})[q.kind];
 return `${q.first?`<p class="first-sentence" lang="en">${html(q.first)}</p>`:''}
 <textarea lang="en" autocorrect="off" autocomplete="off" autocapitalize="off" spellcheck="false" id="answer-text" aria-label="输入答案" maxlength="${limit}" ${locked?'readonly':''} rows="${q.kind==='gap'?2:q.kind==='short'?4:12}" placeholder="${q.kind==='gap'?'填写 1 至 3 个词':'在此输入答案'}">${html(a)}</textarea>
 <div class="spread"><small id="words-now">${countWords(a)} 词</small><small>${q.kind==='writing'?'要求至少 200 词':q.kind==='gap'?'不超过 3 词':''}</small></div>`;
}
function question(q,d,i,review){
 const locked=review||!!d.checked[q.id];
 const last=i===d.ids.length-1;
 const parts=part(q.sec);
 return `<div class="spread qline"><span>${parts.name}　${html(showN(q))}</span><span>${i+1} / ${d.ids.length}</span></div>
 <div class="qtools">${!review?btn('flag',d.flags[q.id]?'已标存疑':'标存疑','btn quiet '+(d.flags[q.id]?'chosen':'')):''}${btn('fav',icon('save',16)+(S.fav[q.id]?'已收藏':'收藏'),'btn quiet')}${btn('note',icon('edit',16)+(S.notes[q.id]?'查看笔记':'笔记'),'btn quiet')}</div>
 <h2 class="prompt" lang="${q.year?'zh':'en'}">${html(q.q)}</h2>
 ${answerFields(q,d,i,locked)}
 ${!review&&!d.end&&!locked?`<div class="actions">${btn('check','核对答案','btn plain')}</div>`:''}
 ${locked?solution(q,d,i,review):''}
 ${S.notes[q.id]?`<p class="memo">${html(S.notes[q.id])}</p>`:''}
 <div class="qnav">${btn('jump',icon('back')+'上一题','btn plain',i-1,i===0?'disabled':'')}${(q.context||q.year?btn('switchView',q.year?'原卷':'原文','btn quiet swap-view'):'') + (last?review?link('result/'+d.id,'查看汇总','btn primary'):btn('submit','交卷','btn primary'):btn('jump','下一题'+icon('next'),'btn primary',i+1))}</div>`;
}
function passage(q,d){
 const text=q.context;
 if(!text)return '';
 let copy=lines(text);
 if(q.sec==='cloze')copy=copy.replace(/\((\d+)\)(?:\s*_+)?/g,(whole,n)=>{
  const j=d.ids.findIndex(id=>{const x=getQ(id);return x?.group===q.group&&String(x.n)===n});
  if(j<0)return whole;
  const a=d.answers[d.ids[j]],word=a?q.options[alpha.indexOf(a)]:'___';
  return btn('jump','('+n+') '+html(word),'blank '+(q.id===d.ids[j]?'on':''),j);
 });
 const mark=S.highlights[q.id];
 if(mark&&q.sec!=='cloze')copy=copy.replace(html(mark),'<mark>'+html(mark)+'</mark>');
 return `<article class="passage" lang="en" id="passage">${q.heading?`<h2>${html(q.heading)}</h2>`:''}${copy}</article>
 ${q.sec==='cloze'?'':`<div class="actions">${btn('highlight',mark?'重新标记':'标记选文','btn quiet')}${btn('newword','摘录生词','btn quiet')}${mark?btn('unmark','清除标记','btn quiet'):''}</div>`}`;
}
let trackKey='',loopStart=null,loopEnd=null;
function stopTrack(){
 const a=$('#track');if(a){a.pause();a.removeAttribute('src');a.load()}
 trackKey='';loopStart=loopEnd=null;
}
function setTrack(q,d,review){
 const key=q.year?'paper-'+q.year:q.audio;
 const data=q.year?shelf.current():null;
 const src=q.year?(['dictation','listening'].includes(q.sec)?data?.audio:''):q.audioFile||(q.audio?'audio/'+q.audio+'.mp3':'');
 const host=$('#audio-hold');
 if(!src){stopTrack();host.innerHTML='';return}
 if(trackKey===key&&$('#track'))return;
 stopTrack();trackKey=key;
 const strict=!!d.end&&!review;
 const marks=data?.audioMarks||{};
 const cueNames={dictation:'听写',talk:'讲座',conversation:'会话'};
 const cueLinks=Object.keys(marks).filter(k=>cueNames[k]&&Number.isFinite(marks[k])).map(k=>btn('seek',cueNames[k],'btn quiet',marks[k])).join('');
 host.innerHTML=`<div class="audio-wrap"><strong>${q.year?'试卷录音':html(groupTitle(q))}</strong>${strict?`<div class="spread">${btn('play',d.played[key]?'已播完':'播放录音','btn primary','',d.played[key]?'disabled':'')}<span id="position"></span></div><audio preload="metadata" playsinline id="track" src="${html(src)}"></audio>`:audioBar(src)+(cueLinks?`<div class="actions">${cueLinks}</div>`:'')}</div>`;
 const a=$('#track');
 if(q.year&&q.sec==='listening'&&!d.times?.[key]&&d.ids.every(id=>getQ(id)?.sec==='listening')&&marks.talk)
   a.addEventListener('loadedmetadata',()=>{a.currentTime=marks.talk},{once:true});
 if(d.times?.[key]&&!review&&!d.played[key])a.addEventListener('loadedmetadata',()=>{a.currentTime=d.times[key]},{once:true});
 a.onended=()=>{if(strict){d.played[key]=true;save();const b=host.querySelector('[data-act=play]');if(b){b.disabled=true;b.textContent='已播完'}}};
 a.addEventListener('timeupdate',()=>{if(!review&&d===S.draft&&Math.floor(a.currentTime)!==d.times[key]){d.times[key]=Math.floor(a.currentTime);if(!(d.times[key]%4))save()}
  if($('#position'))$('#position').textContent=clockText(Math.floor(a.currentTime));
 });
}
actions.play=async(_,el)=>{
 const a=$('#track');if(!a)return;
 if(a.paused){try{await a.play();el.textContent='暂停'}catch{toast('录音暂时无法播放，请检查网络后重试')}}else{a.pause();el.textContent='继续播放'}
};
actions.rewind=()=>{const a=$('#track');a.currentTime=Math.max(0,a.currentTime-5)};
actions.seek=n=>{const a=$('#track');a.currentTime=+n;a.play().catch(()=>toast('请点击播放录音'))};
actions.ab=(_,el)=>{
 const t=$('#track').currentTime;
 if(loopStart===null||loopEnd!==null){loopStart=t;loopEnd=null;el.textContent='设终点';$('[data-act=stopLoop]').hidden=false}
 else if(t>loopStart+.4){loopEnd=t;el.textContent='重新设点';$('#track').currentTime=loopStart;toast('已开启片段循环')}else toast('请在起点之后设置终点');
};
actions.stopLoop=()=>{loopStart=loopEnd=null;$('[data-act=ab]').textContent='设起点';$('[data-act=stopLoop]').hidden=true};
function workFrame(d,review){
 return `<div class="worktop"><div>${link(review?'result/'+d.id:'home',icon('back')+(review?'汇总':'退出'),'btn quiet')}<b>${html(d.title)}</b></div><div>${review?btn('reviewCard','题号','btn plain'):(d.end?'<strong id="timer"></strong>':'')+btn('showCard','答题卡','btn plain')+btn('submit','交卷','btn primary')}</div></div>
 <div id="audio-hold"></div><div id="worksheet"><div id="material"></div><section id="itempanel"></section></div>`;
}
const preparedPaper=new WeakMap();
function readerData(q,review,checked,mode){
 const data=shelf.current();
 if(!data)return null;
 if(!q.extra)return data;
 if(!preparedPaper.has(data))preparedPaper.set(data,{...data,pages:data.extra.slice(0,data.extraQuestionPages||1),solutions:data.extra.slice(data.extraQuestionPages||1)});
 return preparedPaper.get(data);
}
let previousContext='',lastYear='';
async function drawItem(jump=false){
 const d=activeAttempt(),q=activeQ(),i=currentIndex(),review=page==='result',token=renderToken;
 if(!d||!$('#itempanel'))return;
 if(!q){
  $('#itempanel').innerHTML=empty('请重新导入对应年份的试题资料','答题记录仍保存在本机。',link('library','导入资料'));
  return;
 }
 const paperKey=q.year?'paper-'+q.year:'';
 if(q.year&&known(q.year))await shelf.load(paperKey);else if(shelf.current())await shelf.load('');
 if(token!==renderToken||activeQ()?.id!==q.id)return;
 const mat=$('#material'),sheet=$('#worksheet'),show=!!(q.context||q.year);
 const oldTop=mat.querySelector('.passage')?.scrollTop||0;
 const same=jump&&!!q.context&&previousContext===q.context;
 sheet.className=(show?'split':'solo')+(q.year?' with-paper':'');
 mat.hidden=!show;
 if(q.year){
  const data=readerData(q),canView=review||d.checked[q.id];
  if(data?.pages){
   const pg=q.extra?(q.sec==='cloze'?Math.min(data.pages.length,2):q.page):q.kind==='gap'?data.pages.length:data.questionPages?.[q.n]||q.page;
   const tab=canView&&data.solutions?.length?`<div class="tabs">${btn('readerMode','试题','on','pages')}${btn('readerMode','解析','','solutions')}</div>`:'';
   mat.innerHTML=tab+`<div id="reader">${readerView(data,'pages',pg,true)}</div>`;
  }else{
   mat.innerHTML=`<div class="panel"><h2>${html(bookName(q.year))}</h2><p>请对照纸质试卷或已打开的原卷作答，交卷后按手中的解析自评。</p>${reference(q.year)?ext(reference(q.year),'打开本年试卷','btn plain'):''}</div>`;
  }
 }else mat.innerHTML=passage(q,d);
 if(same&&mat.querySelector('.passage'))mat.querySelector('.passage').scrollTop=oldTop;
 const gap=mat.querySelector('.blank.on'), para=mat.querySelector('.passage');
 if(gap&&para&&gap.getBoundingClientRect().bottom>para.getBoundingClientRect().bottom-12)para.scrollTop+=gap.getBoundingClientRect().top-para.getBoundingClientRect().top-para.clientHeight*.34;
 previousContext=q.context||'';selectedText='';
 $('#itempanel').innerHTML=question(q,d,i,review);
 setTrack(q,d,review);tick();updateSwap();
 if(jump){
  if(window.matchMedia('(max-width:760px)').matches&&(same||q.year&&q.year===lastYear&&q.page===currentPage)&&q.sec!=='cloze')$('#itempanel')?.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
 }
 lastYear=q.year;
}
actions.readerMode=mode=>{
 const q=activeQ(),x=readerData(q);
 const pg=q.extra?(q.sec==='cloze'&&mode==='pages'?Math.min(2,x.pages.length):1):mode==='solutions'?x.solutionPages?.[q.n]||1:q.kind==='gap'?x.pages.length:x.questionPages?.[q.n]||q.page;
 $('#reader').innerHTML=readerView(x,mode,pg,true);
 $$('[data-act=readerMode]').forEach(b=>b.classList.toggle('on',b.dataset.val===mode));
};
actions.reviewCard=()=>dialog('答题卡',card(activeAttempt(),true));
actions.jump=n=>{
 const d=activeAttempt();if(!d||Number(n)<0||Number(n)>=d.ids.length)return;
 closeModal();
 if(page==='work'){d.i=Number(n);save();drawItem(true)}
 else if(sub){sub=String(Number(n)+1);route='result/'+d.id+'/'+sub;history.replaceState(null,'','#'+route);drawItem(true)}
 else go('result/'+d.id+'/'+(Number(n)+1));
};
actions.answer=v=>{
 const d=S.draft,q=activeQ();
 if(!d||page!=='work'||d.checked[q.id])return;
 if(q.sec==='cloze'){
  const conflict=d.ids.find(id=>{const x=getQ(id);return id!==q.id&&x?.sec==='cloze'&&x.group===q.group&&d.answers[id]===v});
  if(conflict)return toast(`选项 ${v} 已用于第 ${getQ(conflict).n} 空，请先取消原选择`);
 }
 d.answers[q.id]=d.answers[q.id]===v?'':v;
 save();
 for(const b of $$('.choice')){const on=b.dataset.val===d.answers[q.id];b.classList.toggle('picked',on);b.setAttribute('aria-pressed',String(on))}
 if(q.sec==='cloze'&&q.context){
  const b=$('.blank.on');if(b)b.textContent='('+q.n+') '+(d.answers[q.id]?q.options[alpha.indexOf(v)]:'___');
 }
};
actions.check=()=>{
 const d=S.draft,q=activeQ();
 if(!d||d.end)return;
 if(!hasAnswer(d.answers[q.id]))return toast('先填写答案，再核对');
 d.checked[q.id]=true;save();drawItem().then(()=>$('.answer')?.scrollIntoView({block:'nearest'}));
};
actions.flag=(_,b)=>{const q=activeQ(),d=S.draft;d.flags[q.id]=!d.flags[q.id];b.textContent=d.flags[q.id]?'已标存疑':'标存疑';b.classList.toggle('chosen',d.flags[q.id]);save()};
actions.fav=(_,b)=>{const q=activeQ();if(S.fav[q.id])delete S.fav[q.id];else S.fav[q.id]=Date.now();save();b.innerHTML=icon('save',16)+(S.fav[q.id]?'已收藏':'收藏')};
actions.note=()=>dialog('题目笔记',`<textarea aria-label="题目笔记" maxlength="2500" id="memo" rows="6">${html(S.notes[activeQ().id])}</textarea>`,btn('saveNote','保存','btn primary'));
actions.saveNote=()=>{const key=activeQ().id,v=$('#memo').value.trim();if(v)S.notes[key]=v;else delete S.notes[key];save();closeModal();drawItem()};
let selectedText='';
function saveSelection(){
 const sel=window.getSelection();
 if(sel?.toString().trim()&&$('#passage')?.contains(sel.anchorNode))selectedText=sel.toString().trim().slice(0,240);
}
actions.highlight=()=>{const q=activeQ();if(!selectedText||!q.context.includes(selectedText))return toast('请先选中一段原文');S.highlights[q.id]=selectedText;save();drawItem(true)};
actions.unmark=()=>{delete S.highlights[activeQ().id];save();drawItem(true)};
actions.newword=()=>dialog('加入生词本',`<label>单词或短语<input id="custom-word" maxlength="80" value="${html(selectedText.slice(0,80))}"></label><label>释义<input id="custom-def" maxlength="160"></label>`,btn('addWord','保存','btn primary'));
actions.addWord=()=>{
 const k=normWord($('#custom-word').value);
 if(!/^[a-z][a-z' -]{0,79}$/i.test(k)||Object.hasOwn(Object.prototype,k))return toast('请填写英文单词或短语');
 const q=activeQ(),w=window.TEM_WORDS.find(x=>normWord(x.word)===k);
 S.words[k]={word:k,tag:'阅读摘录',meaning:$('#custom-def').value.trim()||w?.meaning||'',example:q.context.split(/(?<=[.?!])\s+/).find(s=>s.toLowerCase().includes(k))?.slice(0,500)||'',phrase:groupTitle(q)};
 save();closeModal();toast('已加入生词本');
};
views.work=()=>S.draft?workFrame(S.draft,false):empty('暂无进行中的练习','',link('practice','去练习','btn primary'));
views.result=()=>{
 const d=activeAttempt();if(!d)return missing();
 if(sub&&Number.isInteger(+sub)&&+sub>0&&+sub<=d.ids.length)return workFrame(d,true);
 sub='';
 const rest=d.results.filter(r=>r.ok===null&&!Object.hasOwn(d.self,r.id));
 const autoPts=sum(d.results.map(r=>r.ok?r.pts:0)),max=sum(d.results.map(r=>r.pts)),score=autoPts+sum(Object.values(d.self));
 const wrong=d.results.findIndex(r=>r.ok===false);
 return head(d.title,(d.auto?'时间到，已自动交卷。':'')+`已答 ${d.done} / ${d.ids.length} 题　用时 ${clockText(Math.max(0,Math.round((Math.min(d.end||d.ts,d.ts)-d.start)/1000)))}`,['stats','学习记录'],link('practice','继续练习','btn plain'))+
 `<section class="panel result-top"><div><small>${rest.length?'已核算分数':'本次练习得分'}</small><h2>${score} <span>/ ${max}</span></h2></div><div>${d.n?`<b>客观题答对 ${d.correct} / ${d.n}</b>`:''}<p>${rest.length?`还有 ${rest.length} 题待自评，未计入得分。`:'已完成全部核对。'}</p></div>
 <div class="actions">${wrong>=0?btn('jump','查看错题','btn primary',wrong):''}${rest.length?btn('jump','开始自评','btn plain',d.results.indexOf(rest[0])):''}</div></section>
 <div class="columns first"><section class="panel"><h2>逐题回看</h2><p class="legend"><i></i>正确 <i></i>答错或未答 <i></i>已自评　空白为待评</p>${card(d,true)}</section>
 <aside class="panel"><h2>各项得分</h2>${sections.map(s=>{
   const rs=d.results.filter(r=>r.sec===s.id);if(!rs.length)return '';
   const pending=rs.some(r=>r.ok===null&&!Object.hasOwn(d.self,r.id));
   return `<div class="line"><b>${s.name}</b><small>${pending?'待自评':''}</small><strong>${sum(rs.map(r=>r.ok?r.pts:d.self[r.id]||0))} / ${sum(rs.map(r=>r.pts))}</strong></div>`;
 }).join('')}<div class="actions">${link('review','去错题本','btn plain')}${link(d.path,'再练一次','btn plain')}</div></aside></div>`;
};

function updateSwap(){
 const b=$('.swap-view');if(!b||!$('#material'))return;
 const view=$('#material').getBoundingClientRect();
 const canRead=view.bottom>Math.min(190,innerHeight*.32);
 b.textContent=canRead?'答题':activeQ()?.year?'原卷':'原文';
 b.dataset.val=canRead?'itempanel':'material';
}
actions.switchView=id=>{const el=document.getElementById(id);if(el)el.scrollIntoView({block:'start'});updateSwap()};
window.addEventListener('scroll',updateSwap,{passive:true});
