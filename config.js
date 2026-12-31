const CONFIG = {

 SUPABASE_URL: "https://rmsibxxrduywlaqoaunm.supabase.co",

 SUPABASE_KEY: "sb_publishable_eu_javbMP7p7GOrFaWRhVw_dwK30GgR"

};

window.addEventListener('load',()=>{

 function loadScript(src){

  return new Promise((resolve,reject)=>{

   const script=document.createElement('script');

   script.src=src;

   script.onload=resolve;

   script.onerror=()=>reject(

    Error(src+' の読み込みに失敗しました')

   );

   document.body.append(script);

  });

 }

 async function load(){

  await loadScript('image-share.js?v=021');

  await loadScript('archive.js?v=030');

 }

 load().catch(e=>{

  console.error(e);

  const msg=document.getElementById('msg');

  if(msg){

   msg.textContent=e.message;

  }

 });

});
