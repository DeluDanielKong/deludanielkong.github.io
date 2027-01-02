'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg={
 home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
 pen:'M6 20 3 21l1-11 9-6 7 7-6 9zM3 21l7-7m3-10 2-2 7 7-2 2M13 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 headphones:'M3 15v-3a9 9 0 0 1 18 0v3M3 14q0-2 2-2h3v9H6q-3 0-3-3zm18 0q0-2-2-2h-3v9h2q3 0 3-3z',
 edit:'M13 5H4v15h15v-9M9 12l9-10 4 4-10 10-4 1zM16 5l3 3',
 type:'M3 19 9 4l6 15m-10-5h8m8 5v-6c0-4-5-4-6-2m6 3c-8-1-8 8 0 4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17h7m-3.5-3.5v7',
 book:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 6v15',
 stack:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 clock:'M21 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v6l4 2M10 1h4',
 chart:'M3 3v18h18M8 16v-5m5 5V6m5 10v-7',
 right:'M4 12h16m-7-7 7 7-7 7',next:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',
 check:'m4 12 5 5L20 6',x:'m6 6 12 12M6 18 18 6',plus:'M4 12h16M12 4v16',
 save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',share:'M8 9 16 5m-8 9 8 4M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14-8a3 3 0 1 1-6 0 3 3 0 0 1 6 0m0 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 up:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',out:'M14 4h6v6m0-6L9 15M9 5H4v15h15v-5',
 sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6m3-9q6 6 0 12',list:'M9 5h12M9 12h12m-12 7h12M3 5h1m-1 7h1m-1 7h1',
 calendar:'M3 6h18v15H3zm0 5h18M8 3v5m8-5v5M8 15h1m5 0h1',
 file:'M5 2h10l5 5v15H5zM14 2v6h6M9 12h7m-7 4h5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6'
};
const icon=(s,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${svg[s]||svg.next}"/></svg>`;
const link=(to,body,cls='link')=>`<a class="${cls}" href="#${html(to)}">${body}</a>`;
const ext=(url,body,cls='link')=>`<a class="${cls}" href="${html(url)}" target="_blank" rel="noopener noreferrer">${html(body)} ${icon('out',16)}</a>`;
const btn=(act,body,cls='btn',value='',more='')=>`<button type="button" data-act="${act}" data-val="${html(value)}" class="${cls}" ${more}>${body}</button>`;
const row=(title,meta,href,info='')=>link(href,`<span><strong>${html(title)}</strong>${meta?`<small>${html(meta)}</small>`:''}</span><span class="end">${info}${icon('next',16)}</span>`,'row');
const head=(title,desc='',back='',extra='')=>`<div class="page-title"><div>${back?link(back[0],icon('back',15)+html(back[1]),'breadcrumb'):''}<h1>${html(title)}</h1>${desc?`<p>${html(desc)}</p>`:''}</div>${extra?`<div class="actions">${extra}</div>`:''}</div>`;
const sectionHead=(s,more='')=>`<div class="section-head"><h2>${html(s)}</h2>${more}</div>`;
const empty=(title,sub='',cta='')=>`<div class="empty"><h3>${html(title)}</h3>${sub?`<p>${html(sub)}</p>`:''}${cta}</div>`;
const lines=s=>html(s).split(/\n+/).filter(Boolean).map(p=>`<p>${p}</p>`).join('');
const pad=n=>String(n).padStart(2,'0');
const stamp=ms=>new Date(ms).toLocaleDateString('zh-CN',{month:'short',day:'numeric'});
const day=ms=>{const d=new Date(ms??Date.now());return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const sum=ns=>ns.reduce((a,b)=>a+b,0);
const countWords=s=>String(s||'').match(/[a-z]+(?:['’\-][a-z]+)*/ig)?.length||0;
const preview=(s,n=65)=>String(s||'').length>n?String(s).slice(0,n)+'…':s;
const clockText=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
const pct=(a,n)=>n?Math.round(100*a/n)+'%':'—';
const uniq=ids=>Array.from(new Set(ids));
const pick=(a,i=0)=>a[(Math.floor(Date.now()/86400000)+i)%a.length];
const sectionGroups=sec=>Array.from(groups.values()).filter(g=>g.sec===sec);
const allQ=()=>Array.from(bank.values()).filter(q=>!q.year);
const dateId=()=>Date.now().toString(36);
const rootKey='yutu-tem4-v2';
let S={version:2,log:[],draft:null,fav:{},notes:{},errors:{},study:{},vocab:{},plan:null,done:{},highlights:{},words:{},opened:{}};
function warn(){ $('#notice').innerHTML='<p class="warning">浏览器暂时无法保存进度。请先导出学习记录，检查可用空间和浏览器设置。</p>' }
try{const saved=JSON.parse(localStorage.getItem(rootKey));if(saved?.version===2)S={...S,...saved}}catch{warn()}
function save(){try{localStorage.setItem(rootKey,JSON.stringify(S))}catch{warn()}}
let toastTimer;
function toast(s){clearTimeout(toastTimer);const node=$('#toast');node.textContent=s;node.hidden=false;toastTimer=setTimeout(()=>node.hidden=true,3100)}
function dialog(title,body,footer=''){
 const el=$('#modal');
 el.innerHTML=`<div class="spread"><h2 id="mtitle">${html(title)}</h2>${btn('close',icon('x'),'square','','aria-label="关闭"')}</div>${body}<div class="actions">${footer}</div>`;
 if(!el.open)el.showModal();
}
function closeModal(){if($('#modal').open)$('#modal').close()}
function ask(title,copy,label,action,value=''){
 dialog(title,`<p>${html(copy)}</p>`,btn('close','取消','btn plain')+btn(action,html(label),'btn primary',value));
}
function download(name,obj){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
async function share(path){
 const url=new URL(location.href);url.hash=path||'';
 try{await navigator.clipboard.writeText(url.href);toast('链接已复制')}catch{
 dialog('分享链接',`<input aria-label="链接" readonly value="${html(url.href)}">`);$('#modal input').select();
 }
}
const shareBtn=(url,text='复制链接')=>btn('copy',icon('share',17)+text,'btn plain',url);
const importBtn=(text='导入资料包')=>btn('import',icon('up',17)+text,'btn plain');
function scores(log=S.log){
 let correct=0,n=0,answered=0;
 for(const a of log){n+=a.n;correct+=a.correct;answered+=a.done}
 return {correct,n,answered,accuracy:pct(correct,n)};
}
function hasAnswer(v){return !!String(v??'').trim()}
function savedCount(d){return d.ids.filter(id=>hasAnswer(d.answers[id])).length}
function due(){return Object.keys(S.vocab).filter(k=>S.vocab[k].due<=Date.now())}
function validIds(o){return Object.keys(o).filter(id=>bank.has(id))}
const app=$('#content');
let page='',arg='',sub='',route='',renderToken=0;
const actions={},views={};
function go(path){if(location.hash.slice(1)===path)render();else location.hash=path}
function goReplace(path){history.replaceState(null,'','#'+path);render()}
const draftLink=()=>S.draft?link('work',`继续作答 ${icon('right',16)}`,'btn primary'):'';
function summary(id){const done=S.log.filter(a=>a.ids.includes(id));return done.length?`已练 ${done.length} 次`:''}
function inList(s,li){return li.includes(s)}
