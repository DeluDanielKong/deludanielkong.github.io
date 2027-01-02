'use strict';
// Study packs live only in the current browser. Archive images are never inserted as HTML.
const shelf=(()=>{
 let data=null, catalog=[], db;
 const open=()=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('yutu-tem-library',1);
  request.onupgradeneeded=()=>{for(const s of ['data','catalog'])request.result.createObjectStore(s)};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
 function read(table,id){
  return new Promise((resolve,reject)=>{
   const t=db.transaction(table).objectStore(table), r=id?t.get(id):t.getAll();
   r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
  });
 }
 async function refresh(){
  catalog=(await read('catalog')).sort((a,b)=>a.title.localeCompare(b.title,'zh-CN',{numeric:true}));
  for(const m of catalog)if(m.year>=2009){paperItems(m.year,m);paperItems(m.year,m,true)}
 }
 function change(id,x,m){
  return new Promise((resolve,reject)=>{
   const t=db.transaction(['data','catalog'],'readwrite');
   for(const [store,v] of [['data',x],['catalog',m]]){
     if(v)t.objectStore(store).put(v,id);else t.objectStore(store).delete(id);
   }
   t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error);t.onerror=()=>reject(t.error);
  });
 }
 function check(x,bytes){
  const fail=()=>{throw new Error('文件格式不符，请选择语途专四资料包')};
  const pics=a=>Array.isArray(a)&&a.every(src=>typeof src==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(src));
  const audio=s=>!s||typeof s==='string'&&/^data:audio\/(mpeg|mp3|mp4|wav|ogg|aac);base64,/.test(s);
  const safeId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9._-]{0,85}$/i.test(s);
  if(!x||typeof x!=='object')fail();
  if(x.format==='yutu-words-v1'){
   if(!Array.isArray(x.words)||!x.words.length||x.words.some(w=>!w||typeof w.word!=='string'||w.word.length>90||w.years&&!Array.isArray(w.years)))fail();
   return {id:'frequency',title:String(x.title||'历年真题词频'),section:'words',words:x.words.length,bytes};
  }
  if(!pics(x.pages)||!x.pages.length||!pics(x.solutions||[])||!pics(x.extra||[])||!audio(x.audio))fail();
  if(x.format==='yutu-book-v1'){
   if(!safeId(x.id)||!['words','guide',...sections.map(s=>s.id)].includes(x.section))fail();
   return {id:'book-'+x.id,title:String(x.title||x.id),section:x.section,pages:x.pages.length,bytes};
  }
  if(x.format!=='yutu-paper-v1'||![...years,...older].includes(x.year))fail();
  for(const k of ['key','extraKey']){
   for(const [id,val] of Object.entries(x[k]||{}))if(!/^[1-9]\d?$/.test(id)||+id>50||!(/^[A-O]$/).test(val))fail();
  }
  if(x.sectionPages&&(!Array.isArray(x.sectionPages)||x.sectionPages.some(v=>!Number.isInteger(v)||v<1||v>x.pages.length)))fail();
  return {id:'paper-'+x.year,year:x.year,title:realTitle(x.year),section:'paper',pages:x.pages.length,bytes,
   audio:!!x.audio,solutions:x.solutions?.length,extra:x.extra?.length,key:x.key,extraKey:x.extraKey,sectionPages:x.sectionPages,talk:Array.isArray(x.talk)?x.talk:[]};
 }
 let loaded='',serial=0;
 return {
  async init(){if(!db){db=await open();await refresh()}},
  all:()=>catalog, meta:id=>catalog.find(x=>x.id===id), current:()=>data,
  async load(id){
   if(loaded===id&&data)return data;
   const seq=++serial;
   const x=id&&db?await read('data',id):null;
   if(seq===serial){loaded=id;data=x}
   return x;
  },
  async put(file){
   if(file.size>155*1024*1024)throw Error('文件超过 155 MB');
   let x;
   try{x=JSON.parse(await file.text())}catch{throw Error('无法读取 JSON，请检查文件是否完整')}
   const m=check(x,file.size);
   await change(m.id,x,m);
   if(loaded===m.id){data=null;loaded=''}
   return m;
  },
  async remove(id){
   const m=catalog.find(x=>x.id===id);
   await change(id);
   if(m?.year>=2009){
    for(const key of bank.keys())if(key.startsWith('supp-'+m.year+'.'))bank.delete(key);
    paperItems(m.year,null);
   }
   data=null;loaded='';await refresh();
  },refresh
 };
})();
