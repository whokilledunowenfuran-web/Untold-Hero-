async function archiveList(){

 await flush();

 clear();

 accent();

 note('');

 row(app,

  button('管理画面',()=>{

   location.href=location.pathname+'?admin=1';

  }),

  button('更新',archiveList)

 );

 app.append(el('h2','CHARACTER ARCHIVE'));

 const data=await result(

  db.rpc('get_archive_list')

 );

 const search=input(app,'キャラクター検索','',null,'search');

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

     c.spoiler_warning||'ネタバレが含まれます。'

    ));

   }

   card.append(button('詳細を見る',()=>{

    const u=new URL(location.href);

    u.search='';

    u.searchParams.set('character',c.id);

    location.href=u.href;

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

function archiveSpoiler(parent,title,enabled,warning,render){

 if(!enabled){

  render(parent);

  return;

 }

 const d=el('details');

 d.append(el('summary',title+' ⚠ ネタバレ注意'));

 const body=el('div');

 d.append(body);

 body.append(el('p',

  warning||'ネタバレを含む内容です。'

 ));

 let loaded=false;

 d.addEventListener('toggle',()=>{

  if(d.open&&!loaded){

   loaded=true;

   render(body);

  }

 });

 parent.append(d);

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

  location.href=location.pathname;

 }));

 if(!c){

  app.append(el('p',

   '公開されていないキャラクターです。'

  ));

  return;

 }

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

    if(k==='name'||!String(c[k]??'').trim())continue;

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

     a,f.name,f.is_spoiler,f.spoiler_warning,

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

     a,s.title,s.is_spoiler,s.spoiler_warning,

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
