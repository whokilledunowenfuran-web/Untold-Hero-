async function makePublicPreview(path){

 const blob=await result(

  db.storage.from(bucket).download(path)

 );

 const url=URL.createObjectURL(blob);

 try{

  const img=new Image();

  await new Promise((resolve,reject)=>{

   img.onload=resolve;

   img.onerror=()=>reject(

    Error('画像の読み込みに失敗しました')

   );

   img.src=url;

  });

  const scale=Math.min(

   1,1000/Math.max(img.width,img.height)

  );

  const canvas=document.createElement('canvas');

  canvas.width=Math.max(

   1,Math.round(img.width*scale)

  );

  canvas.height=Math.max(

   1,Math.round(img.height*scale)

  );

  const ctx=canvas.getContext('2d');

  ctx.fillStyle='#151b24';

  ctx.fillRect(0,0,canvas.width,canvas.height);

  ctx.drawImage(

   img,0,0,canvas.width,canvas.height

  );

  for(let q=0.85;q>=0.15;q-=0.1){

   const data=canvas.toDataURL('image/jpeg',q);

   if(data.length<=490000){

    return data;

   }

  }

  throw Error('画像の圧縮に失敗しました');

 }finally{

  URL.revokeObjectURL(url);

 }

}

async function setImagePublic(i,value){

 await flush();

 note(value?'公開用画像を生成中…':'非公開に変更中…');

 const preview=value

  ?await makePublicPreview(i.storage_path)

  :null;

 await result(

  db.from('character_images')

  .update({

   is_public:value,

   public_preview:preview

  })

  .eq('id',i.id)

  .select('id').single()

 );

 i.is_public=value;

 i.public_preview=preview;

 detail();

 note(

  value

   ?'画像を限定公開に追加しました'

   :'画像を非公開にしました'

 );

}

const originalGallery=gallery;

gallery=function(p){

 originalGallery(p);

 if(!editing)return;

 const cards=p.querySelectorAll('.grid article');

 cards.forEach((card,index)=>{

  const i=images[index];

  if(!i)return;

  const c=check(

   card,

   '限定公開に含める',

   i.is_public,

   async value=>{

    c.disabled=true;

    try{

     await setImagePublic(i,value);

    }catch(e){

     error(e);

     c.checked=!!i.is_public;

    }finally{

     c.disabled=false;

    }

   }

  );

  card.append(

   el('small',

    i.is_public

     ?'公開許可済み'

     :'非公開画像'

   )

  );

 });

};

async function showSharedImages(token){

 const data=await result(

  db.rpc('get_shared_images',{token})

 );

 if(!data?.length)return;

 const panel=el('section',null,'panel');

 panel.append(el('h3','GALLERY'));

 const grid=el('div',null,'grid');

 for(const i of data){

  if(!/^data:image\/jpeg;base64,/.test(

   i.preview||''

  ))continue;

  const card=el('article');

  const img=el('img');

  img.src=i.preview;

  img.alt=i.caption||'キャラクター画像';

  img.loading='lazy';

  card.append(img);

  if(i.is_main){

   card.append(el('small','MAIN IMAGE'));

  }

  if(i.caption){

   card.append(el('p',i.caption));

  }

  grid.append(card);

 }

 if(grid.children.length){

  panel.append(grid);

  app.append(panel);

 }

}

const originalShare=share;

share=function(p){

 originalShare(p);

 for(const n of p.querySelectorAll('p')){

  if(n.textContent.includes(

   '画像はこのバージョンでは非公開です'

  )){

   n.textContent=

    'URLを知っている人が閲覧できます。'

    +'公開許可した画像も表示されます。';

  }

 }

 p.append(

  el('p',

   '画像の公開設定はGALLERYの編集画面から変更できます。'

  )

 );

};

const version=document.querySelector('header small');

if(version){

 version.textContent=

  'ORIGINAL CHARACTER DATABASE / VERSION 0.2.1';

}

const sharedToken=

 new URLSearchParams(location.search).get('share');

if(sharedToken){

 const observer=new MutationObserver(()=>{

  if(app.querySelector('h2')){

   observer.disconnect();

   showSharedImages(sharedToken).catch(error);

  }

 });

 if(app.querySelector('h2')){

  showSharedImages(sharedToken).catch(error);

 }else{

  observer.observe(app,{

   childList:true,

   subtree:true

  });

 }

}
