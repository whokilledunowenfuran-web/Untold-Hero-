'use strict';

function archiveURL(key,value){

 const u=new URL(location.href);

 u.search='';

 u.hash='';

 if(key)u.searchParams.set(key,value);

 return u.href;

}

function archiveSpoiler(parent,title,enabled,warning,render){

 if(!enabled){

  render(parent);

  return;

 }

 const d=el('details');

 d.append(el('summary',title+' ⚠ ネタバレ注意'));

 const body=el('div');

 body.append(el('p',

  warning||'ネタバレが含まれています。'

 ));

 d.append(body);

 parent.append(d);

 let loaded=false;

 d.addEventListener('toggle',()=>{

  if(d.open&&!loaded){

   loaded=true;

   render(body);

  }

 });

}

async function archiveList(){

 await flush();

 clear();

 accent();

 note('');

 row(app,

  button('管理画面',()=>{

   location.href=archiveURL('admin','1');

  }),

  button('更新',archiveList)

 );

 app.append(el('h2','CHARACTER ARCHIVE'));

 const data=await result(

  db.rpc('get_archive_list')

 );

 const search=input(

  app,'キャラクター検索','',null,'search'

 );

 const grid=el('div',null,'grid');

 app.append(grid);

 function render(){

  grid.replaceChildren();

  for(const c of data||[]){

   const name=c.is_spoiler

    ?'ネタバレ注意'

    :c.name;

   if(!name.toLowerCase().includes(

    search.value.toLowerCase()

   ))continue;

   const card=el('article');

   card.style.setProperty(

    '--accent',color(c.theme_color)

   );

   card.append(el('h2',name));

   if(c.is_spoiler){

    card.append(el('p',

     c.spoiler_warning||

     'ネタバレが含まれます。'

    ));

   }

   card.append(button('詳細を見る',()=>{

    location.href=archiveURL('character',c.id);

   }));

   grid.append(card);

  }

  if(!grid.children.length){

   grid.append(el('p',

    '表示できるキャラクターがありません。'

   ));

  }

 }

 search.oninput=render;

 render();

}

function archiveRenderCharacter(c){

 accent(c.theme_color);

 archiveSpoiler(

  app,'キャラクター詳細',

  c.is_spoiler,c.spoiler_warning,

  root=>{

   root.append(

    el('small','CHARACTER FILE'),

    el('h2',c.name)

   );

   const p=el('section',null,'panel');

   root.append(p);

   for(const [k,label] of Object.entries(fields)){

    if(k==='name')continue;

    if(!String(c[k]??'').trim())continue;

    archiveSpoiler(

     p,label,

     c.spoiler_fields?.[k],

     '',

     target=>info(target,label,c[k])

    );

   }

   for(const f of c.forms||[]){

    const a=el('article');

    root.append(a);

    archiveSpoiler(

     a,f.is_spoiler?'形態':f.name,

     f.is_spoiler,f.spoiler_warning,

     target=>target.append(

      el('h3',f.name),

      el('p',f.appearance||'')

     )

    );

   }

   for(const s of c.sections||[]){

    const a=el('article');

    root.append(a);

    archiveSpoiler(

     a,s.is_spoiler?'設定項目':s.title,

     s.is_spoiler,s.spoiler_warning,

     target=>target.append(

      el('h3',s.title),

      el('p',s.content||'')

     )

    );

   }

   if(c.images?.length){

    root.append(el('h3','GALLERY'));

    const grid=el('div',null,'grid');

    root.append(grid);

    for(const i of c.images){

     if(!/^data:image\/jpeg;base64,/.test(

      i.preview||''

     ))continue;

     const a=el('article');

     grid.append(a);

     archiveSpoiler(

      a,'画像',i.is_spoiler,i.spoiler_warning,

      target=>{

       const img=el('img');

       img.src=i.preview;

       img.alt=i.caption||'キャラクター画像';

       img.loading='lazy';

       target.append(img);

       if(i.is_main){

        target.append(el('small','MAIN IMAGE'));

       }

       if(i.caption){

        target.append(el('p',i.caption));

       }

      }

     );

    }

   }

  }

 );

}

async function archiveCharacter(id){

 clear();

 note('');

 const c=await result(

  db.rpc('get_archive_character',{

   character_id:id

  })

 );

 row(app,button('← キャラクター一覧',()=>{

  location.href=archiveURL();

 }));

 if(!c){

  app.append(el('p',

   '公開されていないキャラクターです。'

  ));

  return;

 }

 archiveRenderCharacter(c);

}

function visibilitySelect(parent,label,value,change){

 const l=el('label',label);

 const s=el('select');

 s.style.cssText=

  'width:100%;padding:10px;'+

  'background:#202a38;color:#e5eaf2;'+

  'border:1px solid #465568;'+

  'border-radius:8px;font:inherit;'+

  'min-height:44px';

 for(const [v,t] of [

  ['public','一般公開'],

  ['unlisted','限定公開'],

  ['private','非公開']

 ]){

  const o=el('option',t);

  o.value=v;

  s.append(o);

 }

 s.value=value;

 l.append(s);

 parent.append(l);

 s.onchange=async()=>{

  s.disabled=true;

  try{

   await change(s.value);

   await flush();

  }catch(e){

   error(e);

  }finally{

   s.disabled=false;

  }

 };

 return s;

}

function visibilityOf(obj,sharedKey='is_public'){

 return obj.archive_public

  ?'public'

  :obj[sharedKey]

   ?'unlisted'

   :'private';

}

function spoilerEditor(parent,obj,table){

 check(

  parent,'ネタバレ注意',

  obj.is_spoiler,

  v=>patch(obj,table,'is_spoiler',v)

 );

 input(

  parent,'ネタバレ警告文（任意）',

  obj.spoiler_warning,

  v=>patch(obj,table,'spoiler_warning',v)

 );

}

function archiveCopyURL(parent,label,url){

 const i=input(parent,label,url);

 i.readOnly=true;

 row(parent,

  button('URLをコピー',async()=>{

   await flush();

   try{

    await navigator.clipboard.writeText(url);

    note('コピーしました');

   }catch{

    i.select();

    note('URLを長押ししてコピーしてください');

   }

  }),

  button('ページを開く',async()=>{

   await flush();

   location.href=url;

  })

 );

}

share=function(p){

 p.append(el('h3','公開範囲'));

 visibilitySelect(

  p,'キャラクターの公開範囲',

  visibilityOf(current,'is_shared'),

  async v=>{

   await flush();

   const changes={

    archive_public:v==='public',

    is_shared:v!=='private',

    share_token:current.share_token

     ||crypto.randomUUID()

   };

   await result(

    db.from('characters')

    .update(changes)

    .eq('id',current.id)

    .select('id').single()

   );

   Object.assign(current,changes);

   detail();

  }

 );

 spoilerEditor(p,current,'characters');

 p.append(el('h3','プロフィールの公開範囲'));

 for(const [k,label] of Object.entries(fields)){

  if(k==='name')continue;

  visibilitySelect(

   p,label,

   current.field_visibility?.[k]

    ||(current.public_fields?.[k]

     ?'unlisted':'private'),

   v=>{

    current.field_visibility={

     ...current.field_visibility,

     [k]:v

    };

    current.public_fields={

     ...current.public_fields,

     [k]:v!=='private'

    };

    schedule('characters',current.id,{

     field_visibility:current.field_visibility,

     public_fields:current.public_fields

    });

   }

  );

  check(

   p,label+'のネタバレ注意',

   current.spoiler_fields?.[k],

   v=>{

    current.spoiler_fields={

     ...current.spoiler_fields,

     [k]:v

    };

    schedule('characters',current.id,{

     spoiler_fields:current.spoiler_fields

    });

   }

  );

 }

 if(current.archive_public){

  archiveCopyURL(

   p,'一般公開URL',

   archiveURL('character',current.id)

  );

 }

 if(current.is_shared&&current.share_token){

  archiveCopyURL(

   p,'限定公開URL',

   archiveURL('share',current.share_token)

  );

  p.append(button('限定公開URLを再発行',async()=>{

   if(!confirm('以前のURLは無効になります。'))return;

   await flush();

   const token=crypto.randomUUID();

   await result(

    db.from('characters')

    .update({share_token:token})

    .eq('id',current.id)

    .select('id').single()

   );

   current.share_token=token;

   detail();

  }));

 }

 p.append(el('p',

  '形態・設定項目・画像の公開範囲は'+

  '各編集タブから設定できます。'

 ));

};

const archiveOriginalChildren=children;

children=function(p,arr,table){

 archiveOriginalChildren(p,arr,table);

 if(!editing)return;

 const cards=p.querySelectorAll('article');

 cards.forEach((card,index)=>{

  const obj=arr[index];

  if(!obj)return;

  for(const l of card.querySelectorAll('label')){

   if(l.querySelector('input[type=checkbox]')){

    l.remove();

   }

  }

  visibilitySelect(

   card,'公開範囲',visibilityOf(obj),

   v=>{

    obj.archive_public=v==='public';

    obj.is_public=v!=='private';

    schedule(table,obj.id,{

     archive_public:obj.archive_public,

     is_public:obj.is_public

    });

   }

  );

  spoilerEditor(card,obj,table);

 });

};

const archiveOriginalGallery=gallery;

gallery=function(p){

 archiveOriginalGallery(p);

 if(!editing)return;

 const cards=p.querySelectorAll('.grid article');

 cards.forEach((card,index)=>{

  const i=images[index];

  if(!i)return;

  for(const l of card.querySelectorAll('label')){

   if(l.querySelector('input[type=checkbox]')){

    l.remove();

   }

  }

  visibilitySelect(

   card,'画像の公開範囲',

   visibilityOf(i),

   async v=>{

    await flush();

    const preview=v==='private'

     ?null

     :(i.public_preview

       ||await makePublicPreview(i.storage_path));

    const changes={

     archive_public:v==='public',

     is_public:v!=='private',

     public_preview:preview

    };

    await result(

     db.from('character_images')

     .update(changes)

     .eq('id',i.id)

     .select('id').single()

    );

    Object.assign(i,changes);

    detail();

   }

  );

  spoilerEditor(card,i,'character_images');

 });

};

const archiveOriginalList=list;

list=async function(){

 await archiveOriginalList();

 const r=app.querySelector('.row');

 if(r){

  r.append(button('公開サイトを見る',async()=>{

   await flush();

   location.href=archiveURL();

  }));

 }

};

async function archiveInit(){

 const version=document.querySelector('header small');

 if(version){

  version.textContent=

   'ORIGINAL CHARACTER DATABASE / VERSION 0.3.0';

 }

 const params=new URLSearchParams(location.search);

 if(params.has('share'))return;

 if(params.has('admin')){

  await start();

  return;

 }

 if(params.has('character')){

  await archiveCharacter(params.get('character'));

  return;

 }

 await archiveList();

}

archiveInit().catch(error);
