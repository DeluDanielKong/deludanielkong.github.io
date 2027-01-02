'use strict';
const official='https://tem.fltonline.cn/?p=74688';
const myYears=[...years,...older.slice(0,7)];
const reference=y=>y>=2022&&y<=2025?`https://zhenti.burningvocabulary.cn/tem4/${y}`:'';
const bookName=y=>y>=2016?realTitle(y):y>=2009?y+' 年改编卷':y+' 年试题资料';
const known=y=>shelf.meta('paper-'+y);
const recordsFor=y=>S.log.filter(a=>a.ids[0]?.startsWith('year-'+y+'.'));
function activity(){
 const h=Object.keys(S.errors).length, st=scores();
 return `<div class="activity">${[
 ['stats',S.log.length,'完成练习'],['stats',st.accuracy,'客观题正确率'],['review',h,'待订正'],['words/due',due().length,'待复习词']
 ].map(([to,n,s])=>link(to,`<strong>${n}</strong><span>${s}</span>`,'stat')).join('')}</div>`;
}
function grid(){
 return `<div class="subgrid">${sections.map(s=>link('area/'+s.id,
 `<span class="topic-icon">${icon(s.icon,24)}</span><span><b>${s.name}</b><small lang="en">${s.en}</small></span>${icon('next',16)}`,'topic')).join('')}</div>`;
}
function recent(y){
 const m=known(y);
 return link('paper/'+y,`<span class="year">${y}</span><span>${y>=2016?'专四真题':y>=2009?'改编卷':'旧题选读'}<small>${m?'本机试卷'+(m.audio?' · 含听力':''):reference(y)?'原卷链接 · 答题卡':y>=2016?'答题卡 · 自评':'本地资料'}</small></span><span class="end">${recordsFor(y).length?'已练':''}${icon('next',17)}</span>`,'year-row');
}
views.home=()=>{
 const d=S.draft, stats=S.log.length;
 const dueErrors=validIds(S.errors).length;
 const goal=d?'接着上次的练习':dueErrors?'订正错题':S.plan?'今天的任务':'语言知识';
 const subtitle=d?d.title:dueErrors?`${dueErrors} 道题等待订正`:S.plan?`${S.plan.days} 天备考计划`:'10 分钟 · 20 道选择题';
 const dest=d?'work':dueErrors?'review':S.plan?'plan':'group/tem4-practice-01-grammar';
 return `<section class="hero"><div class="hero-copy"><div class="kicker"><span></span> TEM-4 &nbsp; / &nbsp; ${d?'继续学习':'英语专业四级'}</div>
 <h1>${d?'继续作答':'专四备考'}</h1>
 <p>${html(d?subtitle+' · 已答 '+savedCount(d)+' / '+d.ids.length:goal+'　'+subtitle)}</p>
 <div class="actions">${link(dest,(d?'回到试卷':dueErrors?'查看错题':S.plan?'查看任务':'开始练习')+icon('right'),'btn primary')}${link('exam',icon('clock',18)+'整卷模考','btn clear')}</div></div>
 <img src="desk.svg" width="520" height="260" alt="" class="hero-art"></section>
 <div class="columns"><section>${sectionHead('专项训练',link('practice','全部练习 '+icon('next',15)))}${grid()}</section>
 <section>${sectionHead('历年真题',link('papers','所有年份 '+icon('next',15)))}<div class="box year-box">${years.slice(0,3).map(recent).join('')}</div></section></div>
 <div class="columns"><section>${sectionHead('我的学习',link('stats','学习记录 '+icon('next',15)))}${stats||Object.keys(S.vocab).length?activity():`<div class="box">${row('安排复习时间','选择 7、30、60 或 90 天计划','plan',icon('calendar'))}${row('词汇复习','按主题选词，安排下一次复习','words',icon('book'))}</div>`}</section>
 <section>${sectionHead('备考资料')}<div class="box">${row('我的资料','试卷、专项练习和词频表','library')}${row('考试指南','时间、分值及答题要求','guide')}</div></section></div>`;
};
views.practice=()=>head('专项训练','选择题型，按自己的进度练习。','',link('review','去错题本','btn plain'))+
 `<div class="cards">${sections.map(s=>link('area/'+s.id,`<div class="spread"><span class="topic-icon">${icon(s.icon,26)}</span><small>${s.min} 分钟 · ${s.pts} 分</small></div><h2>${s.name}</h2><p>${s.help}</p><b>${sectionGroups(s.id).length} 组练习 ${icon('right',18)}</b>`,'panel area')).join('')}</div>`+
 `<section class="section">${sectionHead('配套资料')}${shelfRows()}<div class="actions">${link('library','管理资料','btn plain')}${importBtn()}</div></section>`;
function shelfRows(sec,onlyBooks=true){
 const ms=shelf.all().filter(m=>(!onlyBooks||!m.year)&&(!sec||m.section===sec));
 return ms.length?`<div class="box">${ms.map(m=>row(m.title,`${m.words?m.words+' 个词':m.pages+' 页'} · ${m.year?'试卷':labelFor(m.section)}`,m.year?'paper/'+m.year:m.words?'words/frequency':'book/'+m.id)).join('')}</div>`:'<p class="muted">从手机或电脑导入资料包，练习进度保存在当前浏览器。</p>';
}
views.area=()=>{
 const s=part(arg);if(!s)return missing();
 const gs=sectionGroups(arg),ms=shelf.all().filter(m=>m.year&&m.year>=2009);
 return head(s.name,s.help+'。整卷中本部分约 '+s.min+' 分钟，占 '+s.pts+' 分。',['practice','专项训练'],shareBtn(route))+
 `<div class="columns first"><section>${sectionHead('分组练习')}<div class="box">${gs.map(g=>row(g.name,g.ids.length+' '+(s.id==='reading'?'题':s.id==='writing'||s.id==='dictation'?'篇':'题')+(g.paper?' · '+papers.find(p=>p.id===g.paper).title:' · 课程练习'),'group/'+g.id,summary(g.ids[0]))).join('')}</div>
 ${s.id==='grammar'?`${sectionHead('按考点练习')}<div class="actions">${grammarTags().map((tag,i)=>link('tag/'+i,html(tag),'chip')).join('')}</div>`:''}</section>
 <aside>${sectionHead('历年试题')}<div class="box">${ms.length?ms.sort((a,b)=>b.year-a.year).map(m=>row(bookName(m.year),s.name,'paper/'+m.year+'/'+s.id)).join(''):years.slice(0,4).map(y=>row(bookName(y),known(y)?'本机试卷':'分项答题卡','paper/'+y+'/'+s.id)).join('')}</div>
 ${sectionHead('专项资料')}${shelfRows(s.id)}<div class="actions">${importBtn()}</div></aside></div>`;
};
function grammarTags(){
 const tags=allQ().filter(q=>q.sec==='grammar').map(q=>q.tag).filter(Boolean);
 return uniq(tags).filter(t=>tags.filter(x=>x===t).length>=2);
}
const descs={
 dictation:'首句已给出。从第二句开始听写，交卷后对照原文检查漏词和拼写。',
 listening:'先读提纲或选项，再播放录音。讲座每空填写一至三个词。',
 grammar:'每题选出一个最佳答案。遇到拿不准的题，可以先标记，稍后再看。',
 cloze:'结合上下文，从词表中选出十个合适的词，每词限用一次。',
 reading:'根据原文回答问题。留意题干中的人名、时间和限定词。',
 writing:'先概括材料的主要观点，再表明自己的立场。全文不少于 200 词。'
};
function entry(title,ids,minutes,back,desc){
 if(!ids.length)return missing();
 return head(title,desc,back,shareBtn(route))+
 `<section class="panel start-panel"><div class="spread"><b>共 ${ids.length} 题</b><small>建议用时 ${minutes} 分钟</small></div><div class="actions">${btn('launch','自主练习 '+icon('right'),'btn primary')}${btn('launch',icon('clock')+'限时练习','btn plain',minutes)}</div><p>自主练习可以随时核对答案。限时练习在交卷后显示解析。</p></section>`+resumeBar();
}
views.group=()=>{
 const g=groups.get(arg);if(!g)return missing();
 return entry(g.name,g.ids,estimate(g.ids),['area/'+g.sec,labelFor(g.sec)],descs[g.sec]);
};
views.tag=()=>entry(grammarTags()[+arg]||'考点',selected().ids,estimate(selected().ids),['area/grammar','语言知识'],'练习同一考点在不同句子里的用法。');
function estimate(ids){
 return Math.max(1,Math.round(sum(ids.map(id=>{const q=getQ(id);return ({dictation:10,listening:1,grammar:.5,cloze:1,reading:2.33,writing:45})[q.sec]}))));
}
function resumeBar(){
 return S.draft?`<div class="bar"><div><strong>${html(S.draft.title)}</strong><small>已答 ${savedCount(S.draft)} / ${S.draft.ids.length}${S.draft.end?' · 计时中':''}</small></div>${draftLink()}</div>`:'';
}
views.exam=()=>head('整卷模考','按专四现行结构组卷，共 67 题，满分 100 分。交卷后核对答案，主观题按参考要点自评。','',link('guide','分值与时间','btn plain'))+resumeBar()+
 `<div class="two section">${papers.map((p,i)=>`<section class="panel paper"><div class="spread"><small>原创模拟卷　${pad(i+1)}</small>${shareBtn('mock/'+p.id)}</div><h2>${html(p.title)}</h2><p>听写、听力理解、语言知识、完形填空、阅读理解及写作</p>${link('mock/'+p.id,'查看试卷 '+icon('right'),'btn primary')}</section>`).join('')}</div>
 ${sectionHead('历年真题',link('papers','查看全部'))}<div class="box">${years.slice(0,4).map(recent).join('')}</div>`;
views.mock=()=>{
 const p=papers.find(p=>p.id===arg);if(!p)return missing();
 return head(p.title,'原创模拟卷 · 130 分钟 · 100 分',['exam','整卷模考'],shareBtn(route))+resumeBar()+
 `<div class="columns first"><section>${formatTable()}</section><aside class="panel"><h2>开始前</h2><p>请戴好耳机。听写录音包含分句停顿和复读，讲座与会话在模考时各播放一次。</p><p>离开页面后继续计时，到时自动交卷。</p><div class="actions">${btn('launch','开始模考','btn primary','130')}${btn('launch','不限时作答','btn plain')}</div></aside></div>`;
};
function formatTable(){
 return `<div class="box">${sections.map(s=>`<div class="line"><strong>${s.name}</strong><span>${s.min} 分钟</span><span>${s.pts} 分</span></div>`).join('')}<div class="line total"><strong>合计</strong><span>130 分钟</span><span>100 分</span></div></div>`;
}
views.papers=()=>head('历年真题','选择年份，打开原卷或配合手中的试题作答。','',importBtn())+
 `<div class="tabs">${[['','现行题型'],['adapted','早年改编卷'],['archive','旧题资料']].map(([t,label])=>link(t?'papers/'+t:'papers',label,arg===t?'on':'')).join('')}</div>
 <p class="muted">${arg==='archive'?'1996 至 2008 年的试题按原版收录，部分年份资料不全，适合选读。':arg==='adapted'?'2009 至 2015 年的本地练习按现行题型改编，成绩与原始真题分开记录。':'2016 年起采用六部分试卷。2020 年停考。'}</p>
 <div class="paper-list">${(arg==='archive'?older.slice(7):arg==='adapted'?older.slice(0,7):years).map(recent).join('')}</div>
 <div class="actions">${link('library','我的资料','btn plain')}${ext('https://zhenti.burningvocabulary.cn/tem4','英语真题在线')}</div>`;
views.paper=()=>{
 const y=+arg;if(![...years,...older].includes(y))return missing();
 const m=known(y), ref=reference(y), sec=part(sub), extra=sub==='extra',modern=y>=2009;
 if(extra&&!m?.extra)return missing();
 const selectedPart=sec?' · '+sec.name:'';
 const title=extra?realTitle(y,true):bookName(y)+selectedPart;
 const source=m?`已导入试题 ${m.pages} 页${m.audio?'、听力录音':''}${m.solutions?'和解析':''}。`:modern?'可配合纸质试卷使用电子答题卡，自行核对答案。导入配套资料包后，可在此查看原卷与解析。':'导入本年度资料包，查阅试卷及配套材料。';
 return head(title,source,[sub?'paper/'+y:'papers'+(y<2009?'/archive':y<2016?'/adapted':''),sub?bookName(y):'历年真题'],shareBtn(route))+
 `<div class="columns first"><section><div class="panel"><h2>${extra?'补充卷':sec?sec.name:modern?'整卷作答':'试题资料'}</h2>
 <p>${extra?'本卷只列出与主卷不同的题目。':sec?descs[sec.id]:modern?'听力开始前请先检查音量。限时作答时，离开页面仍会计时。':'历史卷保留原书编排。'}</p>
 <div class="actions">${modern&&selected().ids.length?btn('launch',m?'开始练习':'打开答题卡','btn primary')+(extra?'':btn('launch',icon('clock')+(sec?sec.min:130)+' 分钟','btn plain',sec?sec.min:130)):''}
 ${!m?importBtn():link('book/paper-'+y+(extra?'/extra':''),'查阅原卷','btn plain')}</div>
 ${ref&&!extra?`<div class="source-line">${ext(ref,'英语真题在线 · '+y+' 年原卷')}<small>在新窗口查看试题与音频</small></div>`:''}
 ${m?.extra&&!extra?`<div class="source-line">${link('paper/'+y+'/extra','打开补充卷 '+icon('right',16))}</div>`:''}</div>
 ${resumeBar()}${recordsFor(y).length?sectionHead('答题记录')+logBox(recordsFor(y)):''}</section>
 <aside>${modern?`<div class="box">${sections.map(s=>row(s.name,s.min+' 分钟 · '+s.pts+' 分','paper/'+y+'/'+s.id)).join('')}</div>`:''}${!m?`<div class="actions">${link('library','资料导入说明 '+icon('next'))}</div>`:''}</aside></div>`;
};
views.guide=()=>head('考试指南','英语专业四级考试共 130 分钟，六个部分。','',ext(official,'考试大纲','btn plain'))+
 `<div class="columns first"><section>${formatTable()}${sectionHead('答题要点')}${sections.map(s=>`<details><summary>${s.name}</summary><p>${descs[s.id]}</p>${link('area/'+s.id,'进入练习')}</details>`).join('')}</section><aside><h2>考试与备考资料</h2><div class="box section">${legacy.resources.filter(r=>r.exams.includes('TEM4')&&/^https:\/\//.test(r.url)).map(r=>ext(r.url,r.title,'row')).join('')}</div></aside></div>`;
views.library=()=>{
 const ms=shelf.all(),sec=arg;
 const kinds=uniq(ms.map(m=>m.section));
 const shown=ms.filter(m=>!sec||m.section===sec);
 return head('我的资料','选取一个或多个语途资料包（.json）。文件只保存在这台设备的浏览器中。','',importBtn())+
 `<div class="panel"><h2>怎样使用资料包</h2><p>把老师提供的资料包下载到手机「文件」或电脑，点击「导入资料包」。试卷按年份归档，练习册从上次读到的页码继续。换设备或清除网站数据后，需要重新导入。</p><div id="import-log" aria-live="polite"></div></div>
 ${sectionHead(`已导入 ${ms.length} 份`,ms.length?`<small>${(sum(ms.map(m=>m.bytes))/1048576).toFixed(1)} MB</small>`:'')}
 ${ms.length?`<div class="tabs">${['',...kinds].map(k=>link(k?'library/'+k:'library',!k?'全部':k==='paper'?'历年真题':labelFor(k),sec===k?'on':'')).join('')}</div>
 <div class="box">${shown.map(m=>`<div class="lib-row">${row(m.year?bookName(m.year):m.title,(m.words?m.words+' 个词':m.pages+' 页')+' · '+(m.bytes/1048576).toFixed(1)+' MB',m.year?'paper/'+m.year:m.words?'words/frequency':'book/'+m.id)}${btn('forget','移除','btn quiet',m.id)}</div>`).join('')}</div>`:empty('还没有导入资料','也可以直接做站内原创题。',link('practice','选择专项练习'))}`;
};
actions.import=()=>$('#upload').click();
actions.forget=id=>ask('从此浏览器移除资料？','不会改动原文件。移除后，查看原卷或重做原题需再次导入。','移除','removed',id);
actions.removed=async id=>{closeModal();await shelf.remove(id);goReplace('library')};
let readingMode='pages',currentPage=1;
function readerView(data,mode='pages',n=1,compact=false){
 const list=data?.[mode]||[];
 if(!list.length)return '';
 const labels=(mode==='pages'?data.labels:mode==='solutions'?data.solutionLabels:[])||[];
 currentPage=Math.max(1,Math.min(list.length,Number(n)||1));readingMode=mode;
 const source=html(list[currentPage-1]);
 return `<div class="reader-controls">${btn('turn',icon('back'),'square',-1,'aria-label="上一页"'+(currentPage===1?' disabled':''))}
 <select id="page-pick" aria-label="页码">${list.map((_,i)=>`<option value="${i+1}" ${i+1===currentPage?'selected':''}>${html(labels[i]||`第 ${i+1} / ${list.length} 页`)}</option>`).join('')}</select>
 ${btn('turn',icon('next'),'square',1,'aria-label="下一页"'+(currentPage===list.length?' disabled':''))}${btn('zoom',icon('search'),'square','','aria-label="放大原页"')}</div>
 <div class="scan${compact?' compact':''}"><img src="${source}" alt="${html(labels[currentPage-1]||'第 '+currentPage+' 页')}" decoding="async"></div>`;
}
function audioBar(src){
 return `<audio id="track" controls playsinline preload="metadata" aria-label="听力录音" src="${html(src)}"></audio><div class="audio-tools">${btn('rewind','回退 5 秒','btn quiet')}<select id="speed" aria-label="播放速度">${[.75,1,1.25,1.5].map(n=>`<option value="${n}" ${n===1?'selected':''}>${n} ×</option>`).join('')}</select>${btn('ab','设起点','btn quiet')}${btn('stopLoop','取消循环','btn quiet','','hidden')}</div>`;
}
views.book=async()=>{
 const data=await shelf.load(arg);if(!data?.pages)return missing();
 const loc=S.opened[arg]||{};
 const mode=['pages','solutions','extra'].includes(sub)&&data[sub]?.length?sub:'pages';
 return head(data.year?bookName(data.year):data.title,data.source||'',data.year?['paper/'+data.year,'返回年份']:['library','我的资料'])+
 `<div class="book-layout"><div><div class="tabs">${[['pages',data.year?'试题':'正文'],['solutions','答案与解析'],['extra','补充卷']].filter(([k])=>data[k]?.length).map(([k,name])=>link('book/'+arg+'/'+k,name,k===mode?'on':'')).join('')}</div><div id="reader">${readerView(data,mode,loc[mode]||1)}</div></div>
 <aside class="panel sticky">${data.audio?audioBar(data.audio):''}<h2>练习笔记</h2><p id="page-text">第 ${currentPage} 页</p><label for="book-answer">我的答案</label><textarea rows="8" id="book-answer" maxlength="6000">${html(S.notes[readerKey()])}</textarea>
 <div class="actions">${btn('pageDone','本页完成','btn primary')}${btn('turn','下一页','btn plain',1)}</div><small id="read-stat">${readStat()}</small>
 ${data.year&&data.year>=2009?link('paper/'+data.year,'打开答题卡 '+icon('next')):''}</aside></div>`;
};
function readStat(){return `本册已练 ${Object.keys(S.study).filter(k=>k.startsWith(arg+'/')).length} 页`}
function readerKey(){return arg+'/'+readingMode+'/'+currentPage}
function changePage(n){
 const data=page==='book'?shelf.current():readerData(activeQ());
 if(!data||!$('#reader'))return;
 const prev=$('#reader').getBoundingClientRect().top;
 $('#reader').innerHTML=readerView(data,readingMode,n,page==='work');
 if(page==='book'){
  (S.opened[arg]??={})[readingMode]=currentPage;
  $('#book-answer').value=S.notes[readerKey()]||'';
  $('#page-text').textContent=`第 ${currentPage} 页`+(S.study[readerKey()]?' · 已完成':'');save();
  if(prev<0)$('#reader').scrollIntoView({block:'start'});
 }
}
actions.turn=v=>changePage(currentPage+Number(v));
actions.zoom=()=>{const src=$('#reader .scan img')?.src;if(src)dialog('第 '+currentPage+' 页',`<div class="magnified"><img src="${html(src)}" alt="放大原页"></div>`)};
actions.pageDone=()=>{S.study[readerKey()]=Date.now();save();$('#read-stat').textContent=readStat();$('#page-text').textContent=`第 ${currentPage} 页 · 已完成`;toast('已记录')};
let wordIndex=0,wordFilter='',wordList=[],wordShown=false;
const normWord=w=>String(w).trim().toLowerCase();
function getWords(){
 const dict=new Map();
 const add=w=>{const k=normWord(w.word);if(!dict.has(k)&&k&&!Object.hasOwn(Object.prototype,k))dict.set(k,arg==='saved'&&S.words[k]?S.words[k]:w)};
 if(arg==='frequency'){
  for(const w of shelf.current()?.words||[])add({...w,meaning:w.meaning||window.TEM_WORDS.find(x=>x.word===w.word)?.meaning||''});
 }else{
  window.TEM_WORDS.forEach(add);
  legacy.words.filter(w=>w.exams.includes('TEM4')).forEach(w=>add({...w,phrase:w.translation,tag:'课堂词汇'}));
  Object.values(S.words).forEach(add);
 }
 return [...dict.values()];
}
function applyWords(){
 const q=wordFilter.trim().toLowerCase();
 const selected=$('#word-cat')?.value||'';
 wordList=getWords().filter(w=>{
  const k=normWord(w.word);
  return (!q||[k,w.meaning,w.phrase].join(' ').toLowerCase().includes(q))&&(!selected||w.tag===selected)&&
   (arg==='due'?S.vocab[k]?.due<=Date.now():arg==='saved'?!!S.words[k]:true);
 });wordIndex=0;wordShown=false;displayWord();
}
views.words=async()=>{
 if(arg==='frequency')await shelf.load('frequency');
 const tags=uniq(getWords().map(w=>w.tag).filter(Boolean));wordFilter='';
 return head('词汇复习','读例句，回想词义，再翻看释义和搭配。','',importBtn('导入词频表'))+
 `<div class="tabs">${[['','全部词汇'],['due','到期复习'],['saved','生词本'],['frequency','真题词频']].map(([t,v])=>link('words'+(t?'/'+t:''),v,t===arg?'on':'')).join('')}</div>
 ${arg==='frequency'?`<p>按试卷文字层统计，保留原词形。仅列出在至少两个年份出现的词。</p>`:''}
 <div class="filters"><input type="search" placeholder="搜索单词或释义" id="find-word" aria-label="搜索单词或释义">${tags.length?`<select id="word-cat" aria-label="词汇主题"><option value="">所有主题</option>${tags.map(t=>`<option>${html(t)}</option>`).join('')}</select>`:''}</div><div id="word-study"></div>`;
};
function displayWord(){
 const w=wordList[wordIndex],root=$('#word-study');if(!root)return;
 if(!w){
  root.innerHTML=empty(wordFilter?'没有找到这个词':arg==='due'?'今天没有到期词':'这里还没有词条',arg==='frequency'?'导入真题词频包，按年份查看原文语境。':arg==='saved'?'在词卡或阅读中收藏单词。':'',arg==='frequency'?importBtn():arg?link('words','查看全部词汇'):'');return;
 }
 const k=normWord(w.word);
 const start=Math.max(0,Math.min(wordList.length-20,wordIndex-7));
 root.innerHTML=`<div class="word-layout"><section class="panel word-card"><div class="spread"><small>${html(w.tag||'真题用词')} · ${wordIndex+1} / ${wordList.length}</small>${btn('starWord',icon('save')+(S.words[k]?'已收藏':'收藏'),'btn quiet')}</div>
 <h2 lang="en">${html(w.word)} ${btn('say',icon('sound',24),'square',k,'aria-label="读音"')}</h2>
 ${w.count?`<small>共 ${Number(w.count)} 次 · ${html(w.years.join(' / '))}</small>`:''}
 <p lang="en">${html(w.example)}</p>
 ${wordShown?`<div class="definition"><b>${html(w.meaning)}</b><p>${html(w.phrase)}</p>${ext('https://dictionary.cambridge.org/dictionary/english-chinese-simplified/'+encodeURIComponent(k),'查词典')}</div>
 <div class="actions">${btn('rate','再看一遍','btn plain',0)}${btn('rate','明天复习','btn plain',1)}${btn('rate','记住了','btn primary',2)}</div>`:`<div class="actions">${btn('flip','查看释义','btn primary')}${btn('moveWord','下一个 '+icon('next'),'btn plain',1)}</div>`}</section>
 <div class="box word-list">${wordList.slice(start,start+20).map((x,i)=>btn('pickWord',html(x.word),'word-row '+(start+i===wordIndex?'on':''),start+i)).join('')}</div></div>`;
}
actions.flip=()=>{wordShown=true;displayWord()};
actions.pickWord=i=>{wordIndex=+i;wordShown=false;displayWord()};
actions.moveWord=n=>actions.pickWord((wordIndex+Number(n)+wordList.length)%wordList.length);
actions.starWord=()=>{const w=wordList[wordIndex],k=normWord(w.word);if(S.words[k])delete S.words[k];else S.words[k]=w;save();if(arg==='saved')applyWords();else displayWord()};
actions.rate=n=>{
 const w=wordList[wordIndex],k=normWord(w.word);
 const old=S.vocab[k]?.step||0,step=n==='2'?Math.min(5,old+1):0;
 const days=n==='0'?0:n==='1'?1:[1,3,7,14,30,60][step];
 if(!getWordsKnown(k))S.words[k]=w;
 S.vocab[k]={due:Date.now()+days*86400000,step,at:Date.now()};save();
 toast(days?`${days} 天后复习`:'已加入到期复习');
 if(arg==='due'&&days)applyWords();else actions.moveWord(1);
};
function getWordsKnown(k){return window.TEM_WORDS.some(w=>normWord(w.word)===k)||legacy.words.some(w=>normWord(w.word)===k&&w.exams.includes('TEM4'))}
actions.say=word=>{
 if(!window.speechSynthesis)return toast('这台设备未提供英语朗读');
 const u=new SpeechSynthesisUtterance(word);u.lang='en-US';u.rate=.9;u.onerror=()=>toast('当前设备无法朗读，请检查英语语音设置');speechSynthesis.cancel();speechSynthesis.speak(u);
};
function logBox(log){
 return `<div class="box">${log.map(a=>row(a.title,stamp(a.ts)+' · 作答 '+a.done+'/'+a.ids.length,'result/'+a.id,a.n?`客观题 ${a.correct}/${a.n}`:'自评')).join('')}</div>`;
}
function bySec(){
 return sections.map(s=>{
  const items=S.log.flatMap(a=>a.results.filter(r=>r.sec===s.id&&r.ok!==null));
  return {...s,n:items.length,correct:items.filter(r=>r.ok).length};
 });
}
views.stats=()=>{
 const stats=bySec(),weak=stats.filter(s=>s.n).sort((a,b)=>a.correct/a.n-b.correct/b.n)[0];
 return head('我的学习','记录保存在当前设备的浏览器中。','',btn('export','导出记录','btn plain'))+resumeBar()+activity()+
 `<div class="columns first"><section>${sectionHead('客观题正确率')}<div class="box">${stats.map(s=>link('area/'+s.id,`<b>${s.name}</b><span class="meter"><i style="width:${s.n?pct(s.correct,s.n):'0'}"></i></span><small>${s.n?pct(s.correct,s.n):['dictation','writing'].includes(s.id)?'自评':'未练'}</small>`,'barstat')).join('')}</div>
 ${weak?`<div class="bar"><span>${weak.name}答对 ${weak.correct} / ${weak.n} 题</span>${link('area/'+weak.id,'再练一组 '+icon('right'))}</div>`:''}
 ${sectionHead('练习记录')}${S.log.length?logBox(S.log):empty('还没有交卷记录','提交后可以回看答题过程。',link('practice','开始练习'))}</section>
 <aside>${sectionHead('复习与资料')}<div class="box">${row('错题本','订正、收藏与笔记','review')}${row('备考计划',S.plan?S.plan.days+' 天':'选择复习周期','plan')}${row('我的资料',shelf.all().length+' 份本机资料','library')}${row('考试指南','题型、时间与分值','guide')}${row('教师工具','组卷、投屏与打印','class')}</div><div class="actions">${link('words','复习词汇','btn plain')}<a class="btn plain" href="../#progress">其他学习记录</a></div></aside></div>`;
};
actions.export=()=>download('语途-专四-'+day()+'.json',{name:'语途 · 专四学习记录',...S});
views.review=()=>{
 const store=arg==='fav'?S.fav:arg==='notes'?S.notes:S.errors;
 const ids=validIds(store).reverse(),used=ids.filter(id=>!sub||getQ(id).sec===sub);
 return head('错题与笔记','重练答对的题目会移出错题本。收藏和笔记会保留。',['stats','我的学习'])+
 `<div class="tabs">${[['','待订正'],['fav','我的收藏'],['notes','题目笔记']].map(([v,n])=>link(v?'review/'+v:'review',n,v===arg?'on':'')).join('')}</div>
 ${ids.length?`<div class="actions">${[['','全部'],...sections.filter(s=>ids.some(id=>getQ(id).sec===s.id)).map(s=>[s.id,s.name])].map(([k,title])=>link('review/'+arg+'/'+k,title,'chip '+(k===sub?'on':''))).join('')}</div>`:''}
 ${used.length?`<div class="bar"><strong>共 ${used.length} 题</strong>${btn('launch','重新练习','btn primary')}</div>
 <div class="box">${used.map(id=>{const q=getQ(id);return row(preview(q.q,115),`${groupTitle(q)} · ${showN(q)} ${S.notes[id]?' · '+preview(S.notes[id],90):''}`,'one/'+id)}).join('')}</div>`:
 empty(arg?'没有对应的题目':'没有待订正的题目','',link('practice','选择练习','btn plain'))}
 ${Object.keys(store).some(id=>/^(supp|year)-\d{4}\./.test(id)&&!getQ(id))?'<p>导入对应年份的资料包，可继续查看补充卷记录。</p>':''}`;
};
views.one=()=>{
 const q=getQ(arg);return q?entry(groupTitle(q)+' · '+showN(q),[q.id],estimate([q.id]),['review','错题与笔记'],S.notes[arg]||q.q):missing();
};
function planTasks(count,index){
 const low=bySec().filter(s=>s.n).sort((a,b)=>a.correct/a.n-b.correct/b.n)[0];
 const sec=sections[(index-1)%6];
 const lessons=sectionGroups(sec.id),g=lessons[Math.floor((index-1)/6)%lessons.length];
 const tasks=[['背词与复习','words'],[sec.name+' · '+g.name,'group/'+g.id],['订正错题','review']];
 if(count>=60&&index<=count/3)tasks.splice(1,0,['基础语法','area/grammar']);
 if(index%7===0||count<=30&&index%5===0)tasks[1]=['限时整卷','exam'];
 if(index>count-7&&low)tasks[1]=[low.name+' · 薄弱项回顾','area/'+low.id];
 return tasks;
}
views.plan=()=>{
 const p=S.plan,ix=p?Math.max(1,Math.round((Date.parse(day())-Date.parse(p.start))/86400000)+1):1;
 const num=p?Math.min(p.days,Number(arg)||ix):1;
 const tasks=p?(S.plan.schedules?.[num]||planTasks(p.days,num)):[];
 return head('备考计划','选定周期，从今天开始。完成当天任务后，在左侧打勾。',['stats','我的学习'])+
 (p?`<section class="panel"><div class="spread"><h2>${p.days} 天计划 · 第 ${num} 天</h2><small>${p.start} 开始</small></div>
 <div class="box section">${tasks.map(([name,url],i)=>{const key=p.start+'/'+p.days+'/'+num+'/'+i;return `<div class="todo"><input type="checkbox" aria-label="标记完成" data-task="${key}" ${S.done[key]?'checked':''}>${row(name,'',url)}</div>`}).join('')}</div><div class="actions">${num>1?link('plan/'+(num-1),'上一天','btn plain'):''}${num<p.days?link('plan/'+(num+1),'下一天','btn plain'):''}${link('plan','回到今天')}</div></section>`:'')+
 sectionHead(p?'重新安排':'选择周期')+`<div class="box">${[[90,'基础','先练词汇和语法，再按题型轮换'],[60,'强化','听写、听力与阅读交替练习'],[30,'冲刺','每周整卷和分项复盘'],[7,'考前','回看错题，练习薄弱项']].map(([n,t,s])=>btn('setPlan',`<span><strong>${n} 天 · ${t}</strong><small>${s}</small></span>${icon('next')}`,'row',n)).join('')}</div>`;
};
actions.setPlan=n=>{if(S.plan)ask('从今天重新安排？','已提交的练习和错题都会保留。','重新安排','planYes',n);else actions.planYes(n)};
actions.planYes=n=>{closeModal();S.plan={days:Number(n),start:day(),schedules:{}};save();goReplace('plan')};
function classData(){
 const ids=uniq(arg.split('~')).filter(id=>groups.has(id));
 return {title:'专四课堂练习',ids:ids.flatMap(id=>groups.get(id).ids),list:ids};
}
views.class=()=>{
 const c=classData();
 return head('教师工具','选取练习组，生成学生可直接打开的链接。','',link('guide','考试指南','btn plain'))+
 `<div class="columns first"><section class="box">${sections.map(s=>`<details ${s.id==='grammar'?'open':''}><summary>${s.name}</summary>${sectionGroups(s.id).map(g=>`<label class="check-line"><input type="checkbox" data-class="${g.id}" ${c.list.includes(g.id)?'checked':''}><span>${html(g.name)} · ${g.ids.length} 题</span></label>`).join('')}</details>`).join('')}</section>
 <aside class="panel sticky"><div id="composer"></div><p>链接只含题组编号。个人笔记、答题记录和本机资料不会随链接传出。</p><div class="source-line">${link('papers','按年份选择试卷 '+icon('right'))}</div></aside></div>`;
};
function updateClass(){
 const ids=$$('[data-class]:checked').map(x=>x.dataset.class),path='lesson/'+ids.join('~');
 const n=sum(ids.map(k=>groups.get(k).ids.length));
 $('#composer').innerHTML=`<h2>${ids.length} 组 · ${n} 题</h2>${n?`<div class="actions">${shareBtn(path,'复制练习链接')}${link(path,'投屏练习','btn primary')}</div><div class="actions">${link('print/'+ids.join('~'),'打印试卷','btn plain')}${link('print/'+ids.join('~')+'/key','打印答案','btn plain')}</div>`:'<p>请至少选择一个题组。</p>'}`;
}
views.lesson=()=>{const c=classData();return entry(c.title,c.ids,estimate(c.ids),['practice','专项训练'],`共 ${c.list.length} 组。作答进度会保存在本机。`)};
views.print=()=>{
 const c=classData(),key=sub==='key';let lastCtx='';
 if(!c.ids.length)return missing();
 return head(c.title+(key?' · 答案':''),'',['class/'+arg,'返回组卷'],btn('print','打印','btn primary'))+
 c.list.map(groupId=>{const g=groups.get(groupId);
 return `<section class="print-block"><h2>${labelFor(g.sec)} · ${html(g.name)}</h2>${g.ids.map((id,i)=>{
  const q=getQ(id),ctx=(key?q.script:q.context)||'';
  const show=ctx&&ctx!==lastCtx;lastCtx=ctx;
  return `${show?`<div class="print-context">${lines(ctx)}</div>`:''}<div class="print-item"><b>${showN(q)}. </b>${key?html(q.a)+'　'+html(q.why):html(q.q)+(q.first?' '+html(q.first):'')+(q.options?`<div>${q.options.map((o,j)=>alpha[j]+'. '+html(o)).join('　　 ')}</div>`:`<div class="answer-line ${['writing','dictation'].includes(q.kind)?'long':''}"></div>`)}</div>`;
 }).join('')}</section>`}).join('');
};
actions.print=()=>window.print();
