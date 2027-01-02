'use strict';
const sections=[
  ['dictation','听写','Dictation',10,10,'pen','短文听写与逐词对照'],
  ['listening','听力理解','Listening',20,20,'headphones','讲座提纲与双人会话'],
  ['grammar','语言知识','Language usage',10,20,'type','语法、词义与搭配'],
  ['cloze','完形填空','Cloze',10,10,'grid','从十五个词中选填十空'],
  ['reading','阅读理解','Reading',35,20,'book','篇章选择与简答'],
  ['writing','写作','Writing',45,20,'edit','材料概括与观点论证']
].map(([id,name,en,min,pts,icon,help],i)=>({id,name,en,min,pts,icon,help,i}));
const part=id=>sections.find(s=>s.id===id);
const alpha='ABCDEFGHIJKLMNO';
const bank=new Map(),groups=new Map(),papers=window.TEM_SETS||[];
const years=[2026,2025,2024,2023,2022,2021,2019,2018,2017,2016];
const older=Array.from({length:20},(_,i)=>2015-i);
const labelFor=sec=>part(sec)?.name||({words:'词汇',guide:'备考指南'})[sec]||'材料';
function addGroup(id,name,sec,rows,paper=''){
 const ids=rows.map((r,i)=>{
   const uid=r.id||`${id}.${i+1}`;
   const item={kind:'choice',a:'',pts:1,n:i+1,sec,group:id,paper,...r,id:uid};
   bank.set(uid,item);
   return uid;
 });
 groups.set(id,{id,name,sec,ids,paper});
}
function makeSet(p,j){
 const task=(suffix,title,sec,rows)=>addGroup(p.id+'-'+suffix,title,sec,rows,p.id);
 const d=p.dictation, t=p.talk;
 task('d',d.title,'dictation',[{kind:'dictation',q:'Write down the passage. The first sentence is given.',first:d.text.match(/^.*?[.!?](?=\s|$)/)?.[0]||'',a:d.text,script:d.text,audio:p.id+'-d',pts:10,n:'D'}]);
 task('t',t.title,'listening',t.items.map((q,i)=>({...q,n:'T'+(i+1),kind:'gap',script:t.text,audio:p.id+'-t'})));
 p.conversations.forEach((cv,k)=>task('c'+k,cv.title,'listening',cv.items.map((q,i)=>({...q,n:5*k+i+1,script:cv.text,audio:p.id+'-c'+k}))));
 task('g','语言知识 · '+(j+1),'grammar',p.grammar.map((q,i)=>({...q,n:11+i})));
 task('f',p.cloze.title||['完形填空 · 一','完形填空 · 二'][j],'cloze',p.cloze.items.map((q,i)=>({...q,n:31+i,q:`Blank (${i+31})`,context:p.cloze.text,options:p.cloze.options})));
 const rr=[],sr=[];
 p.readings.forEach(r=>{
   r.items.forEach(q=>rr.push({...q,n:41+rr.length,heading:r.title,context:r.text}));
   r.short.forEach(q=>sr.push({...q,n:51+sr.length,heading:r.title,context:r.text,kind:'short',pts:2}));
 });
 task('r','阅读理解 · '+(j+1),'reading',[...rr,...sr]);
 task('w',p.writing.title,'writing',[{kind:'writing',q:'Write at least 200 words.',context:p.writing.text,a:p.writing.a,why:p.writing.why,pts:20,n:'W'}]);
}
papers.forEach(makeSet);
function inferTag(q){
 const why=q.explanation||'';
 return [['虚拟语气',/虚拟|subjunctive/i],['从句',/从句|关系代词|定语|先行词/],['倒装',/倒装/],['非谓语',/不定式|分词|动名词|非谓语/],['搭配',/搭配|介词|固定|短语/],['时态',/时态|完成时|过去时/],['一致关系',/一致/]].find(([,r])=>r.test(why))?.[0]||'词义辨析';
}
const legacy=window.LEARNING_CONTENT||{questions:[],lessons:[],resources:[]};
const byGroup=new Map();
legacy.questions.filter(q=>q.exam==='TEM4').forEach(q=>{
 const id=q.lessonId&&!q.id.startsWith('tem4-')?'course-'+q.lessonId:(q.id.startsWith('tem4-')?q.sourceId:'word-choice');
 if(!byGroup.has(id))byGroup.set(id,[]);
 byGroup.get(id).push(q);
});
let lastType={grammar:papers.length,reading:papers.length,cloze:papers.length};
for(const [id,qs] of byGroup){
 const first=qs[0], l=legacy.lessons.find(l=>l.id===first.lessonId);
 const sec=l?'listening':first.type==='cloze'?'cloze':first.type==='reading'?'reading':'grammar';
 const title=l?l.title:id==='word-choice'?'用词辨析':labelFor(sec)+' · '+(++lastType[sec]);
 addGroup(id,title,sec,qs.map((row,i)=>{
   const gap=row.type==='talk-gap';
   return {id:row.id,kind:gap?'gap':'choice',n:sec==='cloze'?Number(row.prompt.match(/\d+/)?.[0]||i+1):i+1,
     q:row.prompt,options:gap?undefined:row.options,a:gap?row.options[row.answer]:alpha[row.answer],why:row.explanation,
     context:row.context,script:l?.transcript,audio:l?.id,audioFile:l?.audio?'../'+l.audio:'',tag:sec==='grammar'?inferTag(row):''};
 }));
}
function setIds(id){return [...groups.values()].filter(g=>g.paper===id).flatMap(g=>g.ids)}
const letterItems=n=>Array.from({length:n},()=> '');
function paperItems(year,data,extra=false){
 const gid=(extra?'supp-':'year-')+year;
 const key=(extra?data?.extraKey:data?.key)||{};
 const pages=data?.sectionPages||[1,1,2,3,4,8];
 const rows=[];
 function row(n,sec,kind,q,pts=1,a='',options){
   const item={id:`${gid}.${n}`,n,kind,q,a,pts,sec,options,year:+year,extra,group:gid,
    page:extra?1:String(n).startsWith('T')?(Array.isArray(data?.pages)?data.pages.length:9):pages[part(sec).i]};
   rows.push(item);bank.set(item.id,item);
 }
 if(!extra){
   row('D','dictation','dictation','听写正文',10);
   for(let i=1;i<=10;i++)row('T'+i,'listening','gap','讲座填空 '+i,1,typeof data?.talk?.[i-1]==='string'?data.talk[i-1]:'');
 }
 for(let n=1;n<=50;n++){
   if(extra&&!Object.hasOwn(key,n))continue;
   const sec=n<=10?'listening':n<=30?'grammar':n<=40?'cloze':'reading';
   row(n,sec,'choice',`${labelFor(sec)} · 第 ${n} 题`,1,key[n]||'',letterItems(sec==='cloze'?15:4));
 }
 if(!extra){
   for(let n=51;n<=55;n++)row(n,'reading','short','阅读简答 · 第 '+n+' 题',2);
   row('W','writing','writing','写作正文',20);
 }
 return rows.map(r=>r.id);
}
[...years,...older.slice(0,7)].forEach(y=>paperItems(y,null));
const realTitle=(year,extra)=>Number(year)<2016?year+' 年改编卷':year+' 年专四'+(extra?'补充卷':'真题');
const getQ=id=>bank.get(id);
function groupTitle(q){return q.year?realTitle(q.year,q.extra):groups.get(q.group)?.name||''}
function showN(q){return ({D:'听写',W:'写作'})[q.n]||String(q.n).replace(/^T/,'讲座 ')}
const normalize=s=>String(s||'').trim().toLowerCase().replace(/[\s\u00a0]+/g,' ').replace(/[.?,!]+$/,'').replace(/’/g,"'");
function mark(q,answer){
 if(!q.a||!['choice','gap'].includes(q.kind)||q.year&&q.kind==='gap')return null;
 if(q.kind==='choice')return answer===q.a;
 const gap=x=>normalize(x).replace(/three-digit/g,'three digit').replace(/roof line/g,'roofline');
 return String(q.a).split(/\s*\/\s*/).map(gap).includes(gap(answer));
}
