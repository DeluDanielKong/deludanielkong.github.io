(() => {
"use strict";
const c = window.LEARNING_CONTENT || {};
const C = {words:Array.isArray(c.words)?c.words:[],questions:Array.isArray(c.questions)?c.questions:[],lessons:Array.isArray(c.lessons)?c.lessons:[],sources:Array.isArray(c.sources)?c.sources:[],resources:Array.isArray(c.resources)?c.resources:[],exams:Array.isArray(c.exams)?c.exams:[]};
const wordById=new Map(C.words.map(w=>[String(w.id),w])),questionById=new Map(C.questions.map(q=>[String(q.id),q])),lessonById=new Map(C.lessons.map(l=>[String(l.id),l])),sourceById=new Map(C.sources.map(s=>[String(s.id),s]));
const examNames={TEM4:"专四 TEM4",TEM8:"专八 TEM8",CET4:"四级 CET4",CET6:"六级 CET6",GAOKAO:"上海高考",BEC:"剑桥商务英语 BEC",IELTS:"雅思 IELTS"};
C.exams.forEach(e=>{if(e.id&&e.label)examNames[e.id]=e.label});
const exams=Object.keys(examNames);
const $=(sel,scope=document)=>scope.querySelector(sel);
const esc=x=>String(x??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const at=x=>esc(x), arr=x=>Array.isArray(x)?x:[], txt=x=>Array.isArray(x)?x.join("；"):String(x??"");
const key="yutu-learning-v1";
const currentDate=()=>new Date().toISOString();
const dateLocal=x=>{try{return new Date(x).toLocaleDateString("zh-CN",{month:"short",day:"numeric"})}catch{return ""}};
function blankState(){return {v:1,words:{},notes:{},mistakes:{},attempts:[],events:[],current:null,last:null}}
let state=blankState(),storageOk=true;
try{const raw=localStorage.getItem(key);if(raw){const saved=JSON.parse(raw);if(saved&&saved.v===1){state={...blankState(),...saved};for(const k of ["words","notes","mistakes"])if(!state[k]||typeof state[k]!=="object"||Array.isArray(state[k]))state[k]={};for(const k of ["attempts","events"])if(!Array.isArray(state[k]))state[k]=[];}}}catch{storageOk=false}
function save(){try{localStorage.setItem(key,JSON.stringify(state));storageOk=true}catch{storageOk=false}}
function log(kind,id,extra={}){state.events.push({kind,id:String(id??""),at:currentDate(),...extra});if(state.events.length>1200)state.events=state.events.slice(-1200)}
const topicNames={energy:"能源与电力",campus:"校园生活",daily:"日常交流",academic:"学术语境",research:"学术研究",business:"商务与职场",environment:"环境与可持续发展",technology:"科技与创新",culture:"文化与社会",language:"语言与表达",society:"社会文化",education:"教育",travel:"旅行与交通",listening:"听力",grammar:"语言运用",reading:"阅读",vocabulary:"词汇"};
function titleTopic(x){return topicNames[x]||x||"综合"}
function dateKey(x){const d=new Date(x);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const icons={
home:'<path d="M3 11.5 12 4l9 7.5V20H6a1 1 0 0 1-1-1v-7.5M9 20v-5h6v5"/>',
words:'<path d="M4 4.5h13a3 3 0 0 1 3 3V20H7a3 3 0 0 1-3-3zM4 16h16M8 8h8M8 11h6"/>',
practice:'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="m8 9 1.5 1.5L12 8m2 1.5h2M8 15l1.5 1.5L12 14m2 1.5h2"/>',
notes:'<path d="M5 4h12a2 2 0 0 1 2 2v11l-4 3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm10 16v-4h4M7 8h8M7 12h5"/>',
progress:'<path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8V4m4 11v-5"/>',
sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
star:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4L3 9.7l6.2-.9z"/>',
random:'<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c1.4 0 2.5-.8 3.4-2M14.5 8c1.2-1.4 2.3-2 3.5-2h3m-4-4 4 4-4 4"/>',
arrow:'<path d="m9 5 7 7-7 7"/>',
back:'<path d="m15 5-7 7 7 7"/>'
};
function icon(s){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[s]||"")+"</svg>"}
const navItems=[["home","学习"],["words","词汇"],["practice","练习"],["notes","笔记"],["progress","进度"]];
const routeNames={home:"学习首页",words:"词汇学习",practice:"练习与测验",notes:"个人笔记",progress:"学习进度",lessons:"视听说课堂",teacher:"教师视图",sources:"考试资料库"};
let route="home",wordFilter={exam:"all",topic:"all",search:"",tab:"all",random:false,selected:null,order:[]},practiceConfig={exam:"all",topic:"all",count:10,minutes:10},selectedLesson=null,notesFilter="all",showResults=false,teacherDemo=false,noteTarget=null;
let resourceFilter={exam:"all",kind:"all",search:""},resourceComposing=false;
let toastTimer,player=null,speaking=false,audioKey=null,composingSearch=false;
const failedAudio=new Set();
const main=$("#main");
function toast(msg){const el=$("#toast");el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3400)}
function safeUrl(url){try{const u=new URL(url);if(u.protocol==="https:"||u.protocol==="http:")return u.href}catch{}return ""}
function wordState(id){return state.words[String(id)]||{}}
function setWordState(id,patch){state.words[String(id)]={...wordState(id),...patch,updatedAt:currentDate()}}
function dueWords(){const now=Date.now();return C.words.filter(w=>{const s=wordState(w.id);return s.dueAt&&Date.parse(s.dueAt)<=now})}
function countToday(){const k=dateKey(Date.now());return state.events.filter(e=>dateKey(e.at)===k).length}
function stats(){
 const answers=state.attempts.reduce((sum,a)=>sum+(Number(a.total)||0),0),correct=state.attempts.reduce((sum,a)=>sum+(Number(a.correct)||0),0);
 return {words:C.words.filter(w=>wordState(w.id).reviewedAt).length,fav:C.words.filter(w=>wordState(w.id).favorite).length,due:dueWords().length,miss:C.questions.filter(q=>state.mistakes[String(q.id)]).length,answered:answers,correct,accuracy:answers?Math.round(correct/answers*100):null,attempts:state.attempts.length,notes:Object.keys(state.notes).length,today:countToday()};
}
function go(r,{replace=false}={}){
 if(!routeNames[r])r="home";
 if(r!==route)stopAudio();
 if(location.hash.replace(/^#/,"")!==r){
   if(replace)history.replaceState(null,"","#"+r);else history.pushState(null,"","#"+r);
 }
 route=r;render(true);
}
window.addEventListener("popstate",()=>{route=routeNames[location.hash.slice(1)]?location.hash.slice(1):"home";stopAudio();render(true)});
window.addEventListener("hashchange",()=>{const r=location.hash.slice(1);if(route!==r){route=routeNames[r]?r:"home";stopAudio();render(true)}});
function navRender(){
 const active=route==="lessons"||route==="sources"?"home":route==="teacher"?"progress":route;
 const h=navItems.map(([r,label])=>'<button type="button" class="nav-item '+(r===active?"active":"")+'" data-go="'+r+'" '+(r===active?'aria-current="page"':"")+'>'+icon(r)+'<span>'+label+"</span></button>").join("");
 $("#nav").innerHTML=h;$("#mobile-nav").innerHTML=h;$("#breadcrumb").textContent=routeNames[route];document.title=routeNames[route]+" · 语途";
}
function header(title,desc,actions="",sub="YOUR LEARNING SPACE"){return '<div class="page-head"><div><div class="eyebrow">'+esc(sub)+'</div><h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':"")+'</div>'+(actions?'<div class="title-actions">'+actions+"</div>":"")+"</div>"}
const button=(action,label,cls="secondary",data={})=>'<button type="button" class="'+cls+'" data-action="'+at(action)+'" '+Object.entries(data).map(([k,v])=>'data-'+k+'="'+at(v)+'"').join(" ")+">"+label+"</button>";
const goButton=(r,label,cls="subtle")=>'<button type="button" class="'+cls+'" data-go="'+at(r)+'">'+label+"</button>";
function empty(title,desc,actions=""){return '<div class="empty"><strong>'+esc(title)+'</strong><p>'+esc(desc)+'</p>'+actions+"</div>"}
function badge(s,cl=""){return '<span class="badge '+cl+'">'+esc(s)+"</span>"}
function topicBadges(ts){return arr(ts).map(x=>badge(titleTopic(x),"inactive")).join("")}
function examBadges(xs){return arr(xs).map(x=>badge(examNames[x]||x,"inactive")).join("")}
function provenance(s){
 if(!s)return {label:"待核验来源",class:"orange",description:"未提供可核验标识；不列为真实考试出现。"};
 if(s.kind==="verified_appearance"&&s.verified===true&&s.exam&&s.year&&s.section&&s.locator)return {label:"已核考试出现",class:"",description:"真实考试索引，仅在核验字段完整时展示。"};
 if(s.kind==="official_sample")return {label:"官方样例",class:"",description:"官方样例或公开资源；不等同于正式真题。"};
 if(s.kind==="original")return {label:"专项练习",class:"",description:"能力训练标签，不代表曾在某个考试年份出现。"};
 return {label:s.kind==="verified_appearance"?"待核实考试索引":"参考资料",class:"orange",description:"仅作资料参考，不代表已证实考试出现。"};
}
function sourceItems(ids){
 return arr(ids).map(id=>{
  const s=sourceById.get(String(id));if(!s)return '<div class="source-item">'+esc("来源编号 "+id+" 待核验")+"</div>";
  const pr=provenance(s),details=[s.exam?(examNames[s.exam]||s.exam):null,s.year,s.section,s.locator].filter(Boolean).join(" · "),u=safeUrl(s.url);
  return '<div class="source-item"><div class="tagline">'+badge(pr.label,pr.class)+'<strong>'+esc(s.label||id)+'</strong></div>'+(details?'<p>'+esc(details)+'</p>':"")+'<p>'+esc(pr.description)+'</p>'+(s.rights?'<p>使用范围：'+esc(s.rights)+'</p>':"")+(u?'<a href="'+at(u)+'" target="_blank" rel="noopener noreferrer">查看来源说明</a>':"")+"</div>";
 }).join("")||'<p class="row-note">本条未附可核验来源索引，不能认定为真题出现。</p>';
}
function sourceDetails(ids,label="来源与使用范围"){return '<details class="source-details"><summary>'+esc(label)+'</summary>'+sourceItems(ids)+"</details>"}
function formatSource(id){const s=sourceById.get(String(id)),p=provenance(s);return badge(p.label,p.class)}
function illustration(){
 return '<svg class="feature-illustration" viewBox="0 0 240 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="173" cy="51" r="24" fill="#e5bf72"/><g stroke="#d9e6d5" fill="none" stroke-width="2"><path d="M173 15v10m36 26h12m-48 36v10m-36-46h-11m22-27-9-9m60 12 9-9m-10 54 8 8"/><path stroke-linejoin="round" d="M18 151 64 83l83 3-28 65z" fill="#356770"/><path d="M33 129h97M47 109h92M93 84l-42 67m68-65-35 65M61 151l-10 12m65-11 7 11M28 164h112"/><path d="M151 113h63v53h-63z" stroke-linejoin="round"/><path d="M173 113v-6h19v6M160 139h14m-7-7v14m19-7h15"/></g><path d="M139 145h11" stroke="#e5bf72" stroke-width="3" stroke-dasharray="3 5"/><path d="M6 173c40 10 176 10 225 0" stroke="#88a59c" fill="none" stroke-width="1.5"/></svg>'
}
function home(){
 const s=stats(),lesson=C.lessons[0],due=dueWords(),fallback=lesson?lesson.title:"视听说小课";
 const resume=state.current?'<div class="note"><strong>未完成的练习</strong><br>已保存答题进度，'+(state.current.expiresAt?"计时仍在运行。":"可以继续。")+' '+button("resume","继续作答","subtle")+"</div>":"";
 return header("从今天的一个小目标开始", "听得懂，记得住，用得出。把英语课堂和自主复习放在一个工作台。",goButton("sources","考试资料库","primary"))+
 resume+'<div class="dash-grid"><div><section class="editorial-feature"><div><div class="eyebrow">视听说 · 本周练习</div><h2 lang="en">'+esc(fallback)+'</h2><p>'+esc(lesson?.subtitle||"能源校园场景 · 理解与口语表达")+'</p>'+ (lesson?button("open-lesson","进入听力练习","primary",{id:lesson.id}):goButton("lessons","查看课堂","primary"))+'</div>'+illustration()+'</section><section class="section"><div class="section-head"><h2>今日学习路径</h2><span class="label">按自己的节奏</span></div><div class="quick-steps"><div class="quick-step"><span class="step-mark">01</span><div><h3>听一段</h3><p>先理解，再对照文本。</p></div>'+goButton("lessons","开始听力","secondary")+'</div><div class="quick-step"><span class="step-mark">02</span><div><h3>记几个词</h3><p>音标、例句、来源分开看。</p></div>'+button("random-words","随机学习","secondary")+'</div><div class="quick-step"><span class="step-mark">03</span><div><h3>做几道题</h3><p>练习后看解析，错题自动归档。</p></div>'+goButton("practice","开始做题","secondary")+"</div></div></section><section class='section'><div class='section-head'><h2>按考试能力训练</h2>"+goButton("sources","考试资料库")+'</div><p class="row-note">考试标签仅表示训练方向；除非提供完整已核验索引，不声称题目或词汇曾在该考试出现。</p><div class="tracks">'+exams.map(id=>{const n=C.words.filter(w=>arr(w.exams).includes(id)).length,k=C.questions.filter(q=>q.exam===id).length;return '<div class="track"><button type="button" data-action="track" data-id="'+at(id)+'"><div class="track-head"><strong>'+esc(examNames[id])+'</strong><small>'+n+' 词 · '+k+' 题</small></div><p>进入专项词汇学习</p></button></div>'}).join("")+"</div></section></div><aside class='dash-aside'><section class='panel side-panel'><div class='section-head'><h2>学习记录</h2>"+goButton("progress","查看详情")+'</div><div class="stats-mini"><div class="metric"><strong>'+s.words+'</strong><span>已复习词汇</span></div><div class="metric"><strong>'+s.answered+'</strong><span>已答题目</span></div><div class="metric"><strong>'+s.due+'</strong><span>待复习词汇</span></div><div class="metric"><strong>'+s.miss+'</strong><span>错题本</span></div></div><p class="row-note">今天完成 '+s.today+' 次学习操作 · 仅本机</p></section><section class="section panel side-panel"><div class="section-head"><h2>该复习了</h2>'+button("due-words","查看全部","subtle")+"</div>"+(due.length?'<div class="line-list">'+due.slice(0,4).map(w=>'<div class="line-row"><div><div class="row-title" lang="en">'+esc(w.word)+'</div><div class="row-note">'+esc(txt(w.meaning))+'</div></div>'+button("open-word","复习","subtle",{id:w.id})+"</div>").join("")+"</div>":'<p class="muted">目前没有到期词汇。学习一个新词，为下一次复习安排时间。</p>'+button("random-words","学习新词","secondary"))+'</section><section class="section panel"><h2>课堂与题源</h2><p class="row-note">按考试与题型选择练习，查阅官方样题入口及来源说明。</p>'+goButton("sources","查看考试资料库","secondary")+"</section></aside></div>";
}
function allTopics(words=true){return [...new Set((words?C.words.flatMap(w=>arr(w.topics)):C.questions.map(q=>q.topic)).filter(Boolean))].sort()}
function option(v,t,selected){return '<option value="'+at(v)+'"'+(String(v)===String(selected)?" selected":"")+'>'+esc(t)+"</option>"}
function filteredWords(){
 let list=C.words.filter(w=>{
 const ws=wordState(w.id),s=wordFilter.search.trim().toLowerCase();return (wordFilter.exam==="all"||arr(w.exams).includes(wordFilter.exam))&&(wordFilter.topic==="all"||arr(w.topics).includes(wordFilter.topic))&&(!s||[w.word,w.ipa,txt(w.meaning),w.example,w.translation].some(t=>String(t??"").toLowerCase().includes(s)))&&(wordFilter.tab!=="favorites"||ws.favorite)&&(wordFilter.tab!=="due"||ws.dueAt&&Date.parse(ws.dueAt)<=Date.now())&&(wordFilter.tab!=="learned"||ws.reviewedAt)
 });
 if(wordFilter.random){const byId=new Map(list.map(w=>[String(w.id),w]));const existing=wordFilter.order.filter(id=>byId.has(id));const fresh=shuffle(list.filter(w=>!existing.includes(String(w.id)))).map(w=>String(w.id));wordFilter.order=[...existing,...fresh];list=wordFilter.order.map(id=>byId.get(id)).filter(Boolean)}
 return list;
}
function wordPage(){
 const list=filteredWords();if(!list.some(w=>String(w.id)===String(wordFilter.selected)))wordFilter.selected=list[0]?String(list[0].id):null;
 const w=list.find(w=>String(w.id)===String(wordFilter.selected)),idx=list.indexOf(w);
 return header("词汇学习","按考试或专题筛选，记下例句，安排下次复习。<br>".replace("<br>",""),button("shuffle-now",icon("random")+" 随机顺序","secondary"),"VOCABULARY")+
 '<div class="tabs" aria-label="词汇范围">'+[["all","全部词汇"],["favorites","收藏"],["due","待复习"],["learned","已学习"]].map(([id,label])=>button("word-tab",esc(label),"tab "+(wordFilter.tab===id?"active":""),{id})).join("")+
 '</div><div class="filterbar"><label class="search" for="word-search">搜索词汇<input type="search" id="word-search" placeholder="英文或中文释义" value="'+at(wordFilter.search)+'" autocomplete="off"></label><label for="word-exam">考试能力标签<select id="word-exam">'+option("all","全部考试",wordFilter.exam)+exams.map(id=>option(id,examNames[id],wordFilter.exam)).join("")+'</select></label><label for="word-topic">专题<select id="word-topic">'+option("all","全部专题",wordFilter.topic)+allTopics().map(t=>option(t,titleTopic(t),wordFilter.topic)).join("")+'</select></label>'+button("word-reset","重置条件","subtle")+'</div><div class="word-step"><span>'+list.length+' 个词 · '+(wordFilter.random?"随机顺序":"默认顺序")+'</span><span>标签是练习方向，不是实际真题记录</span></div>'+
 (w?'<div class="word-layout"><div class="word-list" aria-label="筛选后的词汇列表">'+list.map(x=>'<button type="button" class="word-row '+(String(x.id)===String(w.id)?"selected":"")+'" data-action="select-word" data-id="'+at(x.id)+'" '+(String(x.id)===String(w.id)?'aria-current="true"':"")+'><span><strong lang="en">'+esc(x.word)+'</strong><small>'+esc(txt(x.meaning))+'</small></span>'+(wordState(x.id).favorite?'<span class="tiny-star" aria-label="已收藏">★</span>':'')+"</button>").join("")+'</div><article class="word-focus"><div class="word-step"><span>第 '+(idx+1)+' / '+list.length+' 词</span><div>'+button("word-prev",icon("back"),"icon-button",{label:"上一个"})+button("word-next",icon("arrow"),"icon-button",{label:"下一个"})+'</div></div><div class="word-header"><h2 class="word-headline" lang="en">'+esc(w.word)+'</h2>'+button("speak-word",icon("sound"),"secondary",{id:w.id,label:"朗读单词"})+'</div><div class="word-ipa" lang="en">'+esc(w.ipa||"音标待补充")+'</div><div class="word-meaning"><span>'+esc(w.pos||"")+'</span>'+esc(txt(w.meaning))+'</div><div class="tagline">'+topicBadges(w.topics)+examBadges(w.exams)+'</div><div class="example"><label class="label">原创例句</label><blockquote lang="en">'+esc(w.example||"暂无例句")+'</blockquote><p>'+esc(w.translation||"")+'</p></div><div class="word-actions">'+button("favorite",icon("star")+(wordState(w.id).favorite?" 已收藏":" 收藏"),"secondary favorite "+(wordState(w.id).favorite?"selected":""),{id:w.id})+button("note-word",icon("notes")+(state.notes["word:"+w.id]?" 编辑笔记":" 记笔记"),"secondary",{id:w.id})+button("speak-example",icon("sound")+" 例句","subtle",{id:w.id})+'</div><p class="row-note">发音由浏览器合成朗读；不是考试原始音频。</p>'+ (state.notes["word:"+w.id]?'<div class="privacy"><strong>我的笔记</strong><div class="notes-text">'+esc(state.notes["word:"+w.id].text)+"</div></div>":"")+sourceDetails(w.sourceIds,"真实题源 / 参考资料 / 原创标注")+'<div class="study-controls">'+button("review-word","需要再练","secondary",{id:w.id,grade:"again"})+button("review-word","已掌握 · 安排复习","primary",{id:w.id,grade:"known"})+'</div><div class="row-note">'+(wordState(w.id).dueAt?"下次复习："+dateLocal(wordState(w.id).dueAt):"首次掌握后安排复习周期。")+"</div></article></div>":empty("没有符合条件的词汇","可重置筛选条件，或切换到全部词汇。",button("word-reset","重置筛选","primary")));
}
function questionPool(exam=practiceConfig.exam,topic=practiceConfig.topic){return C.questions.filter(q=>arr(q.options).length>=2&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length&&(exam==="all"||q.exam===exam)&&(topic==="all"||q.topic===topic)&&(!q.lessonId||lessonById.has(String(q.lessonId))))}
function secondsLeft(a){return a.expiresAt?Math.max(0,Math.ceil((a.expiresAt-Date.now())/1000)):null}
function clockText(sec){if(sec===null)return "不限时";return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0")}
function startAttempt(mode,{ids,exam,topic,lessonId,minutes}={}){
 if(state.current&&!window.confirm("已有未提交的练习。开始新练习将丢弃那次未提交的答题记录，确定继续吗？"))return;
 let qs=arr(ids).map(x=>questionById.get(String(x))).filter(Boolean);if(!ids)qs=shuffle(questionPool(exam,topic)).slice(0,Math.min(practiceConfig.count,questionPool(exam,topic).length));
 if(!qs.length){toast("暂无符合条件的题目，调整筛选后再试。");return}
 // All answers are local-only. Randomisation happens once here; stored ids preserve the sequence.
 const timed=mode==="exam"||mode==="lessonExam";
 const requested=Number(minutes||practiceConfig.minutes||5),mins=Math.max(1,Math.min(120,requested));
 const a={id:Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8),mode,exam:exam||"all",topic:topic||"all",lessonId:lessonId||null,questionIds:qs.map(q=>String(q.id)),index:0,answers:{},checked:{},startedAt:currentDate(),expiresAt:timed?Date.now()+mins*60000:null};
 state.current=a;state.last=null;showResults=false;save();stopAudio();go("practice");
}
function finishAttempt(auto=false){
 const a=state.current;if(!a)return;
 const total=a.questionIds.length,answered=a.questionIds.filter(id=>Number.isInteger(a.answers[id])).length;
 if(!auto&&answered<total&&!window.confirm("还有 "+(total-answered)+" 道题未作答，未答题按错题计。确定提交？"))return;
 const results=a.questionIds.map(id=>{const q=questionById.get(String(id));const ans=Number.isInteger(a.answers[id])?a.answers[id]:null;const correct=q&&ans===q.answer;
 if(!correct){const old=state.mistakes[id]||{};state.mistakes[id]={count:(Number(old.count)||0)+1,lastAt:currentDate()};}else delete state.mistakes[id];
 return {id:String(id),answer:ans,correct:!!correct};});
 const correct=results.filter(r=>r.correct).length,done={id:a.id,mode:a.mode,exam:a.exam,topic:a.topic,lessonId:a.lessonId,startedAt:a.startedAt,finishedAt:currentDate(),total,correct,answered,auto,results};
 state.attempts.push(done);if(state.attempts.length>250)state.attempts=state.attempts.slice(-250);state.last=done;state.current=null;log("attempt",done.id,{total,correct,mode:a.mode,exam:a.exam,topic:a.topic});save();showResults=true;stopAudio();
 if(route==="practice"){render();try{$("#result-title").focus()}catch{}}
 else toast(auto?"测验已到时自动提交；在练习页查看结果。":"已提交练习。")
}
function modeName(a){return({exam:"限时测验",lessonExam:"课堂限时测验",lessonStudy:"视听说练习",mistakes:"错题重练",practice:"自主练习"})[a.mode]||"自主练习"}
function audioControls(lesson){
 if(!lesson)return "";
 return '<div class="lesson-lead" style="margin:0 0 16px"><div class="tagline">'+formatSource(lesson.sourceId)+badge(titleTopic(lesson.topic),"inactive")+'</div><h2 lang="en" style="margin-top:8px">'+esc(lesson.title)+'</h2><p>'+esc(lesson.subtitle||"本题依据该篇课程材料作答。")+'</p><div class="audio-box">'+button("play-lesson",icon("sound")+" 播放材料","primary",{id:lesson.id})+button("stop-audio","停止","secondary")+'<span class="audio-status" id="audio-status" aria-live="polite">'+esc(lesson.audio?lesson.audioLabel||"课程音频，可手动播放。":"浏览器合成朗读 · 非考试原始音频")+'</span></div><p class="row-note">材料文本将在提交后出现；可以在作答前重复收听。</p></div>';
}
function practicePage(){
 if(state.current)return attemptView();
 if(showResults&&state.last)return resultsPage(state.last);
 const n=questionPool().length,maxCount=Math.max(1,Math.min(30,n)), count=Math.min(practiceConfig.count,maxCount);
 let out=header("练习与测验","自主练习逐题核对，限时测验提交后统一查看答案与解析。",goButton("sources","考试资料库","secondary"),"PRACTICE");
 if(state.last)out+='<p>'+button("last-results","查看最近一次提交结果","secondary")+"</p>";
 out+='<section class="panel exam-form"><div><h2>自定义组卷</h2><p class="row-note">每次随机选题，开始后题序固定并在本机保存。</p></div><div class="exam-options"><label class="field" for="practice-exam">考试能力标签<select id="practice-exam">'+option("all","全部考试",practiceConfig.exam)+exams.map(id=>option(id,examNames[id],practiceConfig.exam)).join("")+'</select></label><label class="field" for="practice-topic">专题<select id="practice-topic">'+option("all","全部专题",practiceConfig.topic)+allTopics(false).map(t=>option(t,titleTopic(t),practiceConfig.topic)).join("")+'</select></label><label class="field" for="practice-count">题量<input id="practice-count" type="number" min="1" max="'+maxCount+'" value="'+count+'" inputmode="numeric"></label><label class="field" for="practice-min">测验时间（分钟）<input id="practice-min" type="number" min="1" max="120" value="'+Math.max(1,Math.min(120,practiceConfig.minutes))+'" inputmode="numeric"></label></div><p class="muted" style="margin:0">当前题库 '+n+' 题。含听力上下文的题目可在作答页面点击播放材料。</p><div class="form-row">'+button("start-practice","自主练习","secondary")+button("start-exam","开始限时测验","primary")+'</div><div class="note" style="margin:0">本工具只进行本机模拟测验，非正式考试或安全测评系统。计时以首次开始的时间为准，到时自动提交（关闭页面时会在重新打开后提交）。</div></section>';
 const misses=C.questions.filter(q=>state.mistakes[String(q.id)]);
 out+='<section class="section panel" style="max-width:780px"><div class="section-head"><h2>我的错题</h2>'+badge(misses.length+" 道")+'</div>'+(misses.length?'<p class="muted">提交答错或未答的题目会进入此处，重练正确后移出。</p>'+button("start-mistakes","重练全部错题","primary")+'<div class="line-list" style="margin-top:15px">'+misses.map(q=>'<div class="line-row"><div><div class="row-title" lang="en">'+esc(q.prompt)+'</div><div class="row-note">'+esc(examNames[q.exam]||q.exam)+' · '+esc(titleTopic(q.topic))+'</div></div><div class="row-actions">'+button("replay-question","重练","subtle",{id:q.id})+'</div></div>').join("")+"</div>":empty("错题本是空的","完成一次练习后，错题会自动记录。"))+'</section><section class="section"><div class="section-head"><h2>课堂材料练习</h2>'+goButton("lessons","查看课堂")+'</div><p class="muted">先收听原文，再完成配套理解题和口语任务。</p></section>';
 return out;
}
function attemptView(){
 const a=state.current;if(!a)return practicePage();
 if(!a.questionIds||!a.questionIds.length){state.current=null;save();return practicePage()}
 a.index=Math.max(0,Math.min(Number(a.index)||0,a.questionIds.length-1));let q=questionById.get(String(a.questionIds[a.index]));
 if(!q){return header("题目已经更新","当前版本无法恢复原组卷。")+button("cancel-attempt","返回并重新组卷","danger")}
 const isExam=!!a.expiresAt,answered=a.questionIds.filter(id=>Number.isInteger(a.answers[id])).length,sel=a.answers[String(q.id)],checked=!!a.checked[String(q.id)],feedbackVisible=!isExam&&checked,sec=secondsLeft(a);
 const lesson=lessonById.get(String(a.lessonId||q.lessonId||"")),passage=lesson?audioControls(lesson):"";
 let out=header(modeName(a),"提交后可查阅成绩、来源和解析。"+(lesson?" 本题须先听关联材料。":""),goButton("home","暂时离开","secondary"),"SESSION");
 out+='<div class="session-banner"><div><strong>'+answered+' / '+a.questionIds.length+' 题已作答</strong><div class="status">第 '+(a.index+1)+' 题 · '+esc(examNames[a.exam]||"综合练习")+' · '+(isExam?"题序固定":"作答后可核对")+'</div></div><div id="timer" class="timer '+(isExam&&sec<60?"urgent":"")+'" aria-label="剩余时间">'+esc(clockText(sec))+'</div></div><div class="meter"><span style="width:'+Math.round(answered/a.questionIds.length*100)+'%"></span></div>';
 out+='<div class="question-grid" aria-label="题目导航">'+a.questionIds.map((id,i)=>button("question-index",String(i+1),"q-index "+(Number.isInteger(a.answers[id])?"answered ":"")+(i===a.index?"current":""),{index:i,label:"第 "+(i+1)+" 题"})).join("")+'</div>'+passage;
 if(q.context)out+='<details class="panel reading-context" open><summary><strong>阅读材料</strong></summary><div class="transcript" lang="en">'+esc(q.context)+'</div>'+(q.type==="cloze"&&q.options.length===15?'<p class="row-note">完形单空训练：使用原15词词库，独立选择当前空格。</p>':'')+'</details>';
 out+='<article class="question-block"><div class="tagline">'+formatSource(q.sourceId)+badge(examNames[q.exam]||q.exam||"综合","inactive")+badge(titleTopic(q.topic),"inactive")+'</div><div class="question-prompt" lang="en">'+esc(q.prompt)+'</div><div role="group" aria-label="答题选项">'+q.options.map((o,i)=>'<button type="button" class="choice '+(sel===i?"selected ":"")+(feedbackVisible&&i===q.answer?"correct ":"")+(feedbackVisible&&i===sel&&i!==q.answer?"incorrect":"")+'" data-action="pick-answer" data-index="'+i+'" '+(feedbackVisible?"disabled":"")+' aria-pressed="'+(sel===i?"true":"false")+'"><span>'+String.fromCharCode(65+i)+'</span><span lang="en">'+esc(o)+'</span></button>').join("")+"</div>";
 if(feedbackVisible){const correct=sel===q.answer;out+='<div class="feedback '+(correct?"":"bad")+'"><strong>'+(correct?"回答正确":"参考答案："+String.fromCharCode(65+q.answer))+'</strong><p>'+esc(q.explanation||"暂无解析")+'</p></div>'+sourceDetails([q.sourceId],"题目来源")}
 out+='<div class="question-buttons"><div class="group">'+button("prev-question","上一题","secondary")+(isExam||checked?"":button("check-answer","核对答案","primary"))+'</div><div class="group">'+(a.index<a.questionIds.length-1?button("next-question","下一题","secondary"):"")+button("submit-attempt","提交全部","primary")+'</div></div></article>';
 out+='<div class="title-actions" style="margin-top:14px">'+button("cancel-attempt","取消本次练习","subtle")+'</div>';
 return out;
}
function lessonResult(l){
 return '<section class="section panel" style="max-width:780px"><div class="tagline">'+formatSource(l.sourceId)+'</div><h2 style="margin-top:10px">原文 · '+esc(l.title)+'</h2><div class="transcript" lang="en">'+esc(l.transcript)+'</div><h3>口语任务</h3><p lang="en">'+esc(l.speakingPrompt)+'</p><p class="row-note">请自己尝试表达；这里不进行自动口语评分。</p><div class="row-actions">'+button("note-lesson","记下我的回答","secondary",{id:l.id})+button("open-lesson","返回课堂","subtle",{id:l.id})+'</div><div class="lesson-words" style="margin-top:16px">'+arr(l.wordIds).map(id=>wordById.has(String(id))?button("open-word",esc(wordById.get(String(id)).word),"secondary",{id}):"").join("")+'</div>'+sourceDetails([l.sourceId],'课文来源')+'</section>';
}
function resultsPage(a){
 const pct=a.total?Math.round(a.correct/a.total*100):0;
 const related=[...new Set([a.lessonId,...arr(a.results).map(r=>questionById.get(String(r.id))?.lessonId)].filter(Boolean))].map(id=>lessonById.get(String(id))).filter(Boolean);
 return header("练习已完成","结果依据本机记录，仅供复习参考。"+(a.auto?" 本次测验由到时自动提交。":""),button("new-practice","再练一组","secondary"),"RESULTS")+'<section class="results-top" id="result-title" tabindex="-1"><div class="result-score"><strong>'+pct+'%</strong><small>正确率</small></div><div><h2>'+a.correct+' / '+a.total+' 题正确</h2><p>已作答 '+a.answered+' 题 · '+esc(modeName(a))+'</p><p class="row-note">'+esc(dateLocal(a.finishedAt))+' · 错题已按提交结果更新</p><div class="row-actions">'+button("start-mistakes","错题重练","secondary")+goButton("progress","学习记录")+'</div></div></section><section class="section"><h2>逐题解析</h2>'+arr(a.results).map((r,i)=>{
 const q=questionById.get(String(r.id));if(!q)return "";
 const ans=r.answer===null?"未作答":String.fromCharCode(65+r.answer)+" · "+q.options[r.answer];
 return '<div class="solution"><div class="tagline">'+badge("第 "+(i+1)+" 题",r.correct?"":"orange")+formatSource(q.sourceId)+'</div><div class="solution-title" lang="en" style="margin:8px 0">'+esc(q.prompt)+'</div>'+(q.context?'<details class="source-details"><summary>查看阅读材料</summary><div class="transcript" lang="en">'+esc(q.context)+'</div></details>':'')+'<div class="answer '+(!r.correct?"bad":"")+'">你的答案：'+esc(ans)+'</div><div class="answer">参考答案：'+String.fromCharCode(65+q.answer)+' · '+esc(q.options[q.answer])+'</div><p>'+esc(q.explanation||"暂无解析")+'</p>'+sourceDetails([q.sourceId])+'</div>';
 }).join("")+"</section>"+related.map(lessonResult).join("");
}
function lessonsPage(){
 if(selectedLesson&&lessonById.has(String(selectedLesson))){
 const l=lessonById.get(String(selectedLesson)),qs=arr(l.questionIds).filter(id=>questionById.has(String(id)));
 return header("视听说课堂",titleTopic(l.topic)+" · 课堂任务",button("lesson-index","返回课文目录","secondary"),"LISTENING & SPEAKING")+
 audioControls(l)+'<section class="panel" style="max-width:780px"><div class="section-head"><h2>理解练习</h2>'+badge(qs.length+" 题")+'</div><p>先听一遍材料，选择练习方式。提交后显示原文、逐题解析及配套口语任务。</p><div class="row-actions">'+button("lesson-study","自主听力练习","secondary",{id:l.id})+button("lesson-exam","课堂限时测验","primary",{id:l.id})+'</div><p class="row-note">课堂测验限时 '+Math.max(3,Math.ceil(qs.length*1.5))+' 分钟，题序固定。非正式考试。</p></section><section class="section panel" style="max-width:780px"><h2>单元词汇</h2><p class="row-note">课前可先复习关键词。</p><div class="lesson-words">'+arr(l.wordIds).map(id=>wordById.has(String(id))?button("open-word",esc(wordById.get(String(id)).word),"secondary",{id}):"").join("")+'</div>'+sourceDetails([l.sourceId])+'</section>';
 }
 return header("视听说课堂","先听、再理解、最后尝试用英语说出来。",goButton("practice","综合练习","secondary"),"LISTENING & SPEAKING")+'<div class="lesson-list">'+(C.lessons.length?C.lessons.map(l=>'<article class="panel lesson-lead"><div class="tagline">'+badge(titleTopic(l.topic))+formatSource(l.sourceId)+'<small>'+arr(l.questionIds).length+' 道理解题</small></div><h2 lang="en" style="margin-top:10px">'+esc(l.title)+'</h2><p>'+esc(l.subtitle||"听力与口语表达")+'</p>'+button("open-lesson","开始学习","primary",{id:l.id})+'</article>').join(""):empty("课堂材料准备中","暂时可以使用词汇和练习。"))+'</div>';
}
function notesPage(){
 const list=Object.entries(state.notes).filter(([k])=>notesFilter==="all"||k.startsWith(notesFilter+":")).sort((a,b)=>String(b[1].at).localeCompare(String(a[1].at)));
 const tabs=[["all","全部笔记"],["word","词汇笔记"],["lesson","课堂笔记"]];
 return header("我的笔记","留下自己真实的理解、例句和口语回答。笔记只保存在本机浏览器。",button("new-note","新增随手记","primary"),"NOTEBOOK")+
 '<div class="tabs" aria-label="笔记筛选">'+tabs.map(([id,label])=>button("filter-notes",label,"tab "+(notesFilter===id?"active":""),{id})).join("")+'</div>'+(list.length?'<div class="notes-list">'+list.map(([id,n])=>'<article class="notes-row"><div class="section-head"><div><h3>'+esc(n.label||"随手记")+'</h3><div class="notes-meta">'+esc(dateLocal(n.at))+' · '+(id.startsWith("word:")?"词汇":id.startsWith("lesson:")?"课堂":"随手记")+'</div></div><div class="row-actions">'+button("edit-note","编辑","subtle",{id})+button("delete-note","删除","subtle",{id})+'</div></div><div class="notes-text">'+esc(n.text)+'</div></article>').join("")+"</div>":empty("还没有笔记","学习单词和听力单元时，可以随时记下你的感受与理解。",button("new-note","写一条笔记","primary")))+'<div class="privacy section">个人笔记不会进入教师视图，也不会向服务器传输。清除浏览器数据或使用其他设备时，当前记录可能丢失。可在进度页导出备份。</div>';
}
function chart(){
 const days=[],today=new Date();
 for(let i=6;i>=0;i--){const d=new Date(today);d.setDate(d.getDate()-i);const k=dateKey(d);days.push({key:k,label:d.toLocaleDateString("zh-CN",{month:"numeric",day:"numeric"}),n:state.events.filter(e=>dateKey(e.at)===k).length})}
 const max=Math.max(1,...days.map(d=>d.n));
 return '<div class="chart" role="img" aria-label="'+at(days.map(d=>d.label+' '+d.n+'次').join("，"))+'">'+days.map(d=>'<div class="bar-col"><strong>'+d.n+'</strong><div class="bar_col_body" style="height:'+Math.max(d.n?7:2,90*d.n/max)+'px"></div><span>'+esc(d.label)+'</span></div>').join("")+"</div>";
}
function progressPage(){
 const s=stats(),rec=[...state.attempts].reverse();
 return header("我的学习进度","以实际操作与已提交答案为依据，不追踪浏览器之外的行为。",goButton("teacher","教师视图","secondary"),"PROGRESS")+
 '<div class="stats-grid"><div class="metric"><strong>'+s.words+'</strong><span>复习过的词汇</span></div><div class="metric"><strong>'+s.answered+'</strong><span>累计完成题目</span></div><div class="metric"><strong>'+(s.accuracy===null?"—":s.accuracy+"%")+'</strong><span>已提交正确率</span></div><div class="metric"><strong>'+s.due+'</strong><span>待复习词汇</span></div></div><section class="section panel"><h2>过去七天的学习操作</h2><p class="row-note">每次复习、收藏切换、提交测验等记录为操作次数。</p>'+chart()+'</section><section class="section"><div class="section-head"><h2>已提交的练习</h2><span class="label">'+rec.length+' 次</span></div>'+(rec.length?'<div class="table-wrap"><table class="simple-table"><thead><tr><th>日期</th><th>模式</th><th>训练范围</th><th>得分</th></tr></thead><tbody>'+rec.slice(0,50).map(a=>'<tr><td>'+esc(dateLocal(a.finishedAt))+'</td><td>'+esc(modeName(a))+'</td><td>'+esc(examNames[a.exam]||"综合")+'</td><td>'+a.correct+'/'+a.total+'</td></tr>').join("")+'</tbody></table></div>':empty("暂无已提交记录","完成一道练习题组后，成绩会在这里显示。",goButton("practice","前往练习","secondary")))+'</section><section class="section panel"><h2>数据与隐私</h2><p>目前仅在此浏览器保存，没有账户、跨设备同步或教师后台。导出包含个人笔记及学习记录，请自行妥善保存。</p><div class="row-actions">'+button("export-data","导出本机学习记录","secondary")+button("clear-data","清除本机记录","danger")+'</div></section>';
}
function teacherPage(){
 const s=stats();let example=teacherDemo;
 const values=example?[
 {name:"合成 A",attempts:3,total:28,score:79,due:4},
 {name:"合成 B",attempts:2,total:20,score:70,due:7},
 {name:"合成 C",attempts:4,total:35,score:89,due:2}
 ]:[{name:"当前浏览器",attempts:s.attempts,total:s.answered,score:s.accuracy,due:s.due}];
 return header("教师视图","演示学习统计的组织方式。此预览不具备真实教师权限或学生数据后台。",goButton("progress","返回我的进度","secondary"),"TEACHER PREVIEW")+
 '<div class="privacy"><strong>当前范围：</strong> 无学生身份数据、无账号注册、无跨设备汇总。个人笔记内容及笔记数量不包含在教师统计中。</div><div class="tabs" style="margin-top:16px">'+button("teacher-local","当前浏览器数据","tab "+(!example?"active":""))+button("teacher-demo","合成班级示例","tab "+(example?"active":""))+'</div><section class="panel"><h2>'+(example?"合成数据示例（非真实学生）":"当前浏览器汇总（非班级报表）")+'</h2><div class="table-wrap"><table class="simple-table"><thead><tr><th>显示对象</th><th>练习次数</th><th>累计题数</th><th>提交正确率</th><th>待复习词</th></tr></thead><tbody>'+values.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+x.attempts+'</td><td>'+x.total+'</td><td>'+(x.score===null?"—":x.score+"%")+'</td><td>'+x.due+'</td></tr>').join("")+'</tbody></table></div><p class="row-note">'+(example?"以上仅为虚构数值，用于展示将来如何呈现班级学习信息。":"当前数值只反映此浏览器里的已提交练习与复习任务。")+'</p></section><section class="section"><h2>后续接入真实教学前</h2><div class="quick-steps"><div class="quick-step"><span class="step-mark">01</span><div><h3>教师与学生经过身份验证</h3><p>独立权限、最少必要记录、清楚的课程范围。</p></div></div><div class="quick-step"><span class="step-mark">02</span><div><h3>明确学生知情与退出方式</h3><p>数据用途、保存期限、删除机制和合法依据。</p></div></div><div class="quick-step"><span class="step-mark">03</span><div><h3>试题、教材先核验许可</h3><p>真实题源需精确定位，本页不对未经验证的试题作出真题声明。</p></div></div></div></section>';
}
const resourceKinds={"past-paper-source":"历年真题入口","sample":"官方样题","mock":"模拟题与练习","audio":"听力与音频","answer":"答案解析","strategy":"命题分析与技巧","format":"考试大纲与规则","rights":"版权与使用规则"};
function filteredResources(){
 const f=resourceFilter,needle=f.search.trim().toLowerCase();
 return C.resources.filter(r=>{
  const searchText=[r.title,r.provider,r.year,r.note,resourceKinds[r.kind],...arr(r.exams).map(x=>examNames[x]||x)].join(" ").toLowerCase();
  const terms=needle.split(/\s+/).filter(Boolean);
  const match=terms.every(t=>searchText.includes(t)||(/^\d{4}$/.test(t)&&[...String(r.year||"").matchAll(/(\d{4})(?:\.\d{1,2})?\s*[–—至-]\s*(\d{4})(?:\.\d{1,2})?/g)].some(m=>Number(t)>=Number(m[1])&&Number(t)<=Number(m[2]))));
  return (f.exam==="all"||arr(r.exams).includes(f.exam))&&(f.kind==="all"||r.kind===f.kind)&&match;
 });
}
function sourcesPage(){
 const exact=C.sources.filter(s=>s.kind==="verified_appearance"&&s.verified===true&&s.exam&&s.year&&s.section&&s.locator).length,rs=filteredResources();
 const kinds=Object.keys(resourceKinds),f=resourceFilter;
 const resourceCards=rs.map(r=>{const u=safeUrl(r.url);return '<article class="resource-card"><div class="tagline">'+badge(resourceKinds[r.kind]||"考试资料")+arr(r.exams).map(x=>badge(examNames[x]||x,"inactive")).join("")+'</div><h3>'+esc(r.title)+'</h3><div class="resource-meta">'+esc([r.provider,r.year].filter(Boolean).join(" · "))+'</div><p>'+esc(r.note||"")+'</p><p class="resource-access">'+esc((r.rights||"请按原站使用条件访问。").replace(/。；/g,"；"))+'</p>'+(u?'<a class="resource-link" href="'+at(u)+'" target="_blank" rel="noopener noreferrer">打开原站资源 <span aria-hidden="true">↗</span></a>':"")+'</article>'}).join("");
 return header("考试资料库","按考试、资料类型和年份查找真实试题渠道、官方样题、模拟练习及备考资源。",goButton("practice","站内自测","primary"),"EXAM RESOURCE LIBRARY")+
 '<div class="resource-summary"><div class="metric"><strong>'+C.resources.length+'</strong><span>已整理资源入口</span></div><div class="metric"><strong>'+C.resources.filter(x=>x.kind==="past-paper-source").length+'</strong><span>历年真题获取渠道</span></div><div class="metric"><strong>'+C.questions.length+'</strong><span>可直接自测的练习题</span></div></div>'+
 '<section class="panel resource-controls"><div class="resource-filters"><label class="field" for="resource-exam">考试类别<select id="resource-exam">'+option("all","全部考试",f.exam)+exams.map(id=>option(id,examNames[id],f.exam)).join("")+'</select></label><label class="field" for="resource-kind">资料类型<select id="resource-kind">'+option("all","全部资料",f.kind)+kinds.map(k=>option(k,resourceKinds[k],f.kind)).join("")+'</select></label><label class="field resource-search-field" for="resource-search">搜索名称、年份或出版社<input id="resource-search" type="search" placeholder="如 2026、专四、听力" value="'+at(f.search)+'"></label></div><p class="row-note">显示 '+rs.length+' 条资源。标注年份可能是考试年份、出版年份或适用届次，以资源说明为准；历史资料不一定适用于当前题型。</p></section>'+
 '<section class="section"><div class="section-head"><h2>考试资源</h2><span class="label">'+rs.length+' 条</span></div>'+(resourceCards?'<div class="resource-grid">'+resourceCards+'</div>':empty("没有匹配资料","试试更换考试类别、资料类型或搜索关键词。"))+'</section>'+
 '<section class="section panel"><h2>题源及使用说明</h2><p>本站自测题为课程训练；历年真题或受限样题请通过对应正式渠道获取。公开链接不代表已取得重新发布许可。真题出现索引需核实具体试卷年份、题型和题号，目前已核实并获本站收录许可的记录为 '+exact+' 条。音频如标注为合成朗读，则不是考试原始录音。</p><details class="source-details"><summary>站内题目来源及考试说明（'+C.sources.length+' 条）</summary>'+sourceItems(C.sources.map(s=>s.id))+'</details></section>';
}
function stopAudio(){
 if(player){try{player.pause();player.currentTime=0}catch{}player=null}
 if(window.speechSynthesis){try{window.speechSynthesis.cancel()}catch{}}
 speaking=false;audioKey=null;const el=$("#audio-status");if(el)el.textContent="已停止";
}
function speak(text,rate=0.9,label="浏览器合成朗读"){
 if(!text){toast("没有可以朗读的内容。");return}
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){toast("此浏览器不支持合成朗读。可使用设备的辅助发音功能；已提交后可读原文。");const el=$("#audio-status");if(el)el.textContent="设备不支持合成朗读";return}
 stopAudio();
 try{const utter=new SpeechSynthesisUtterance(text);utter.lang="en-US";utter.rate=rate;const vs=speechSynthesis.getVoices();const v=vs.find(x=>x.lang==="en-US"&&x.localService)||vs.find(x=>x.lang==="en-US");if(v)utter.voice=v;
 utter.onend=()=>{speaking=false;const el=$("#audio-status");if(el)el.textContent="朗读完毕 · "+label};
 utter.onerror=ev=>{speaking=false;if(ev.error!=="interrupted"&&ev.error!=="canceled"){toast("朗读不可用，请检查设备的语音设置。");const el=$("#audio-status");if(el)el.textContent="朗读失败 · 请检查设备语音设置"}};
 speaking=true;speechSynthesis.speak(utter);const el=$("#audio-status");if(el)el.textContent="正在朗读 · "+label;
 if(!el)toast("合成朗读 · "+(text.length<35?text:"例句"));
 }catch{toast("暂时无法调用设备合成朗读。")}
}
function playLesson(l){
 if(!l)return;stopAudio();
 if(l.audio&&typeof l.audio==="string"&&!failedAudio.has(String(l.id))&&!/^\w+:\/\//.test(l.audio)&&!l.audio.startsWith("//")){
  try{const a=new Audio(l.audio);player=a;audioKey=l.id;const label=l.audioLabel||"课程音频";const el=$("#audio-status");if(el)el.textContent="正在播放 · "+label;
   a.onended=()=>{const el=$("#audio-status");if(el)el.textContent="播放结束 · "+label};
   a.onerror=()=>{if(player===a){failedAudio.add(String(l.id));toast("课程音频暂不可用，再点播放可使用浏览器合成朗读。");$("#audio-status")&&($("#audio-status").textContent="音频不可用 · 再点播放切换合成朗读")}};
   a.play().catch(()=>{if(player===a){failedAudio.add(String(l.id));toast("课程音频不可用，再点播放可使用合成朗读。");$("#audio-status")&&($("#audio-status").textContent="音频不可用 · 再点播放切换合成朗读")}});
   return;
  }catch{failedAudio.add(String(l.id));toast("课程音频暂不可用，改为合成朗读。")}
 }
 speak(l.transcript,0.88,failedAudio.has(String(l.id))?"浏览器合成朗读（课程音频不可用）":"浏览器合成朗读 · 非考试原始音频");
}
function openNote(id,label){
 noteTarget={id,label};$("#note-label").textContent=label;$("#note-input").value=state.notes[id]?.text||"";const d=$("#note-dialog");if(typeof d.showModal==="function")d.showModal();else{d.setAttribute("open","");d.style.position="fixed";d.style.top="10%";d.style.zIndex="100"}$("#note-input").focus()
}
function closeNote(){const d=$("#note-dialog");if(d.open&&typeof d.close==="function")d.close();else d.removeAttribute("open");noteTarget=null}
$("#note-form").addEventListener("submit",ev=>{ev.preventDefault();if(!noteTarget)return;const text=$("#note-input").value.trim();if(!text){toast("请输入笔记内容。");$("#note-input").focus();return}state.notes[noteTarget.id]={label:noteTarget.label,text,at:currentDate()};save();closeNote();render();toast("已保存本机笔记")});
function render(focusMain=false){
 const active=document.activeElement;
 const oldId=active?.id,oldData=active?.dataset?{...active.dataset}:{};const selStart=active?.tagName==="INPUT"&&active.type==="search"?active.selectionStart:null;const selEnd=active?.tagName==="INPUT"&&active.type==="search"?active.selectionEnd:null;
 navRender();
 const pages={home,words:wordPage,practice:practicePage,notes:notesPage,progress:progressPage,lessons:lessonsPage,teacher:teacherPage,sources:sourcesPage};
 main.innerHTML=(!storageOk?'<div class="storage-warning" role="alert">当前浏览器的本地存储不可用。记录可能只在此页面会话中保留；建议及时导出。</div>':"")+(pages[route]||home)();
 main.querySelectorAll("button[data-label]").forEach(b=>{b.setAttribute("aria-label",b.dataset.label)});
 if(focusMain){window.scrollTo({top:0,behavior:"instant"});try{main.focus({preventScroll:true})}catch{}}
 else if(oldId){const el=document.getElementById(oldId);if(el){try{el.focus({preventScroll:true});if(selStart!==null)el.setSelectionRange(selStart,selEnd)}catch{}}}
 else if(oldData.action||oldData.go){const el=[...document.querySelectorAll("button[data-action],button[data-go]")].find(b=>Object.keys(oldData).every(k=>String(b.dataset[k])===String(oldData[k])));try{el?.focus({preventScroll:true})}catch{}}
}
function clearWordFilter(patch={}){wordFilter={exam:"all",topic:"all",search:"",tab:"all",random:false,selected:null,order:[],...patch}}
function goWord(id){clearWordFilter({selected:String(id)});go("words")}
function advanceWord(delta){
 const list=filteredWords();if(!list.length)return;
 const i=list.findIndex(w=>String(w.id)===String(wordFilter.selected));
 wordFilter.selected=String(list[(i+delta+list.length)%list.length].id);render();
}
function exportData(){
 if(!window.confirm("导出包含本机学习记录、答案和个人笔记的 JSON 文件？请仅保存到自己的设备。"))return;
 const data={label:"语途本机个人学习记录",exportedAt:currentDate(),version:1,data:state};
 const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="语途学习记录-"+dateKey(Date.now())+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast("已发起学习记录下载");
}
function action(name,d){
 const id=String(d.id??""),w=wordById.get(id),l=lessonById.get(id),a=state.current;
 switch(name){
  case "track":clearWordFilter({exam:id});go("words");break;
  case "random-words":clearWordFilter({random:true});go("words");break;
  case "due-words":clearWordFilter({tab:"due"});go("words");break;
  case "open-word":goWord(id);break;
  case "word-tab":wordFilter.tab=id;wordFilter.selected=null;render();break;
  case "word-reset":clearWordFilter();render();break;
  case "shuffle-now":wordFilter.random=true;wordFilter.order=shuffle(filteredWords()).map(w=>String(w.id));wordFilter.selected=wordFilter.order[0]||null;render();toast("已随机排序");break;
  case "select-word":wordFilter.selected=id;render();if(matchMedia("(max-width:760px)").matches){$(".word-focus")?.scrollIntoView({block:"start",behavior:"instant"})}break;
  case "word-prev":advanceWord(-1);break;
  case "word-next":advanceWord(1);break;
  case "speak-word":if(w)speak(w.word,0.87);break;
  case "speak-example":if(w)speak(w.example,0.88);break;
  case "favorite":if(w){const f=!wordState(id).favorite;setWordState(id,{favorite:f});log("favorite",id,{value:f});save();render();toast(f?"已收藏":"已取消收藏")}break;
  case "review-word":
   if(w){const known=d.grade==="known",old=wordState(id),stage=known?Math.min((old.stage||0)+1,5):0,days=[0,1,3,7,14,30],next=Date.now()+(known?days[stage]*86400000:15*60000);
   setWordState(id,{stage,dueAt:new Date(next).toISOString(),reviewedAt:currentDate(),lastResult:known?"known":"again"});log("review",id,{grade:known?"known":"again"});save();toast(known?"已掌握，下次复习："+days[stage]+" 天后":"已安排 15 分钟后复习");const list=filteredWords();if(!list.some(x=>String(x.id)===id))wordFilter.selected=list[0]?String(list[0].id):null;else if(list.length>1){const i=list.findIndex(x=>String(x.id)===id);wordFilter.selected=String(list[(i+1)%list.length].id)}render()}break;
  case "note-word":if(w)openNote("word:"+id,w.word);break;
  case "note-lesson":if(l)openNote("lesson:"+id,l.title);break;
  case "new-note":openNote("free:"+Date.now(),"随手记");break;
  case "edit-note":if(state.notes[id])openNote(id,state.notes[id].label||"笔记");break;
  case "delete-note":if(state.notes[id]&&window.confirm("删除这条本机笔记？")){delete state.notes[id];save();render();toast("已删除笔记")}break;
  case "filter-notes":notesFilter=id;render();break;
  case "note-cancel":closeNote();break;
  case "start-practice":practiceConfig.count=Math.max(1,Math.min(30,Number($("#practice-count")?.value)||practiceConfig.count||1));startAttempt("practice",{exam:practiceConfig.exam,topic:practiceConfig.topic});break;
  case "start-exam":practiceConfig.count=Math.max(1,Math.min(30,Number($("#practice-count")?.value)||practiceConfig.count||1));practiceConfig.minutes=Math.max(1,Math.min(120,Number($("#practice-min")?.value)||practiceConfig.minutes||5));startAttempt("exam",{exam:practiceConfig.exam,topic:practiceConfig.topic,minutes:practiceConfig.minutes});break;
  case "start-mistakes":{const ids=C.questions.filter(q=>state.mistakes[String(q.id)]).map(q=>String(q.id));if(ids.length)startAttempt("mistakes",{ids:shuffle(ids)});else toast("目前没有错题。");break}
  case "replay-question":if(questionById.has(id))startAttempt("mistakes",{ids:[id]});break;
  case "resume":showResults=false;go("practice");break;
  case "pick-answer":if(a){if(a.expiresAt&&secondsLeft(a)===0){finishAttempt(true);break}const qid=a.questionIds[a.index],q=questionById.get(qid),i=Number(d.index);if(q&&i>=0&&i<q.options.length&&!a.checked[qid]){a.answers[qid]=i;save();render()}}break;
  case "check-answer":if(a&&!a.expiresAt){const qid=a.questionIds[a.index];if(!Number.isInteger(a.answers[qid]))toast("先选择一个选项，再核对答案。");else{a.checked[qid]=true;save();render()}}break;
  case "question-index":case "prev-question":case "next-question":
   if(a){if(a.expiresAt&&secondsLeft(a)===0){finishAttempt(true);break}const newIdx=name==="question-index"?Number(d.index):a.index+(name==="prev-question"?-1:1);const idx=Math.max(0,Math.min(a.questionIds.length-1,newIdx));if(idx!==a.index){const old=questionById.get(a.questionIds[a.index])?.lessonId,now=questionById.get(a.questionIds[idx])?.lessonId;if(old!==now)stopAudio();a.index=idx;save();render()}}break;
  case "submit-attempt":if(a)finishAttempt(a.expiresAt&&secondsLeft(a)===0);break;
  case "cancel-attempt":if(a&&window.confirm("取消本次练习？未提交的答案不会进入成绩或错题本。")){state.current=null;showResults=false;save();stopAudio();render();toast("练习已取消")}break;
  case "new-practice":showResults=false;go("practice");break;
  case "last-results":showResults=true;go("practice");break;
  case "open-lesson":selectedLesson=id;go("lessons");break;
  case "lesson-index":selectedLesson=null;stopAudio();go("lessons");break;
  case "lesson-study":case "lesson-exam":
   if(l){startAttempt(name==="lesson-study"?"lessonStudy":"lessonExam",{ids:arr(l.questionIds),topic:l.topic,lessonId:id,minutes:Math.max(3,Math.ceil(arr(l.questionIds).length*1.5))})}break;
  case "play-lesson":playLesson(l);break;
  case "stop-audio":stopAudio();break;
  case "teacher-local":teacherDemo=false;render();break;
  case "teacher-demo":teacherDemo=true;render();break;
  case "export-data":exportData();break;
  case "clear-data":
   if(window.confirm("确定删除此浏览器保存的所有学习记录、收藏、笔记、错题和进行中的练习？此操作无法恢复，建议先导出。")){
    stopAudio();state=blankState();showResults=false;save();render();toast("本机记录已清除");
   }break;
 }
}
document.addEventListener("click",ev=>{const b=ev.target.closest("button[data-action],button[data-go]");if(!b||b.disabled)return;if(b.dataset.go)go(b.dataset.go);else action(b.dataset.action,b.dataset)});
document.addEventListener("change",ev=>{const el=ev.target;switch(el.id){
 case "word-exam":wordFilter.exam=el.value;wordFilter.selected=null;render();break;
 case "word-topic":wordFilter.topic=el.value;wordFilter.selected=null;render();break;
 case "practice-exam":practiceConfig.exam=el.value;render();break;
 case "practice-topic":practiceConfig.topic=el.value;render();break;
 case "resource-exam":resourceFilter.exam=el.value;render();break;
 case "resource-kind":resourceFilter.kind=el.value;render();break;
 case "practice-count":practiceConfig.count=Math.max(1,Math.min(30,Number(el.value)||1));break;
 case "practice-min":practiceConfig.minutes=Math.max(1,Math.min(120,Number(el.value)||5));break;
}});
function updateSearch(value){wordFilter.search=value;wordFilter.selected=null;render()}
document.addEventListener("compositionstart",ev=>{if(ev.target.id==="word-search")composingSearch=true;if(ev.target.id==="resource-search")resourceComposing=true});
document.addEventListener("compositionend",ev=>{if(ev.target.id==="word-search"){composingSearch=false;updateSearch(ev.target.value)}if(ev.target.id==="resource-search"){resourceComposing=false;resourceFilter.search=ev.target.value;render()}});
document.addEventListener("input",ev=>{if(ev.target.id==="word-search"&&!composingSearch&&!ev.isComposing)updateSearch(ev.target.value);if(ev.target.id==="resource-search"&&!resourceComposing&&!ev.isComposing){resourceFilter.search=ev.target.value;render()}});
// Avoid blind save on page close; every actual user action already saves immediately.
// Other tabs on the same origin receive the most recent committed record.
window.addEventListener("storage",ev=>{
 if(ev.key!==key)return;
 try{const fresh=ev.newValue?JSON.parse(ev.newValue):blankState();if(fresh.v!==1)return;state={...blankState(),...fresh};showResults=!!state.last&&!state.current;render();toast("其他标签页更新了本机记录。为避免同时编辑，请只使用一个标签页。")}catch{}
});
if(state.current?.expiresAt&&secondsLeft(state.current)===0)finishAttempt(true);
route=routeNames[location.hash.slice(1)]?location.hash.slice(1):"home";
if(route==="practice"&&state.last&&!state.current)showResults=true;
render();
setInterval(()=>{const a=state.current;if(!a||!a.expiresAt)return;const sec=secondsLeft(a);if(sec<=0){finishAttempt(true);return}const timer=$("#timer");if(timer){timer.textContent=clockText(sec);timer.classList.toggle("urgent",sec<60)}},1000);
})();
